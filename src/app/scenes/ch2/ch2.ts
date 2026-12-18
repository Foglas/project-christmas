import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { AudioService } from '../../game/audio.service';
import { GameStateService, Polaroid as PolaroidSrc } from '../../game/game-state.service';
import { CameraButton } from '../../shared/hud/camera-button';
import { HintChip } from '../../shared/hud/hint-chip';
import { HoldButton } from '../../shared/hud/hold-button';
import { Lives } from '../../shared/hud/lives';
import { Menu } from '../../shared/hud/menu';
import { SpeechBubble } from '../../shared/hud/speech-bubble';
import { Timeline } from '../../shared/hud/timeline';
import { TitleCard } from '../../shared/hud/title-card';
import { Polaroid } from '../../shared/polaroid/polaroid';
import { TEXTS } from '../../shared/texts';
import {
  Ch2Event,
  Ch2Hotspot,
  Ch2State,
  Ch2Step,
  flame,
  hotspot,
  initialState,
  setHolding,
  showLives,
  tapCandle,
  tapLantern,
  tapWaypoint,
  tick,
  windUp,
} from './ch2-walk';
import { CH2_SCENE_LOADER, Ch2Scene, Ch2View } from './ch2-scene.types';

/** The walk's clock: the state machine advances in fixed steps of this many ms. */
export const TICK_MS = 50;
/** How long the polaroid shows before the day moves on to the evening. */
export const POLAROID_HOLD_MS = 2600;
/** The camera's flash (80 + 420 ms) plays before the bottom HUD clears. */
const FLASH_MS = 500;
/** A pointer that moves further than this is a drag (look around). */
const DRAG_PX = 10;

interface Press {
  id: number;
  last: { x: number; y: number };
  time: number;
  dragging: boolean;
  start: { x: number; y: number };
}

/** The hotspot button shown now: what it is, its label and where. */
interface Spot {
  kind: Ch2Hotspot;
  label: string;
  x: number;
  y: number;
  ring: boolean;
}

/** The control that should hold keyboard focus. */
type Primary = Ch2Hotspot | 'hold' | 'camera' | null;

/**
 * Chapter 2 · Odpoledne: carry the Betlémské světlo home. A lazily loaded 3D walk
 * through snowy Old Town (Three.js), driven by the pure walk machine (ch2-walk.ts):
 * glowing hotspot buttons over the 3D, three gusts with the "Chránit plamen" hold
 * button and the lives HUD, the candle at home and the polaroid. If the 3D fails to
 * load it emits `failed` so the game falls back to the letter (no softlock).
 */
@Component({
  selector: 'app-ch2',
  imports: [
    TitleCard,
    Timeline,
    Menu,
    SpeechBubble,
    HintChip,
    HoldButton,
    Lives,
    CameraButton,
    Polaroid,
  ],
  templateUrl: './ch2.html',
  styleUrl: './ch2.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Ch2 {
  readonly failed = output<void>();

  protected readonly state = inject(GameStateService);
  private readonly document = inject(DOCUMENT);
  private readonly audio = inject(AudioService);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly loader = inject(CH2_SCENE_LOADER);
  protected readonly t = TEXTS.ch2;
  private readonly reducedMotion =
    globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  /** Desktop / no touch: the hint about Space and the space-bar icon. */
  protected readonly desktop = !(globalThis.matchMedia?.('(pointer: coarse)').matches ?? false);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly stage = viewChild.required<ElementRef<HTMLElement>>('stage');
  private readonly talk = viewChild<ElementRef<HTMLElement>>('talk');
  private readonly spotButton = viewChild<ElementRef<HTMLButtonElement>>('spot');
  private readonly holdButton = viewChild(HoldButton);
  private readonly camera = viewChild(CameraButton);
  private readonly menu = viewChild(Menu);

  /** The walk (pure state machine). */
  protected readonly walk = signal<Ch2State>(initialState({ reducedMotion: this.reducedMotion }));
  protected readonly ready = signal(false);
  protected readonly view = signal<Ch2View | null>(null);
  protected readonly showTitle = signal(true);
  protected readonly photo = signal<PolaroidSrc>(null);
  protected readonly hudCleared = signal(false);

  protected readonly line = computed(() => this.t[this.walk().line]);
  protected readonly hint = computed(() => {
    const h = this.walk().hint;
    return h ? this.t[h] : null;
  });
  protected readonly gustHint = computed(() => this.walk().hint === 'gustWarning');
  protected readonly lives = computed(() => this.walk().lives);
  protected readonly livesShown = computed(() => showLives(this.walk()));
  protected readonly firstLight = computed(() => this.walk().phase === 'lit');
  protected readonly windUp = computed(() => windUp(this.walk()));
  protected readonly prompted = computed(() => this.walk().phase === 'photo');

  protected readonly spot = computed<Spot | null>(() => {
    const kind = hotspot(this.walk());
    const v = this.view();
    if (!kind || !v) return null;
    const p = v[kind];
    if (!p.visible) return null;
    const labels: Record<Ch2Hotspot, string> = {
      lantern: this.t.volunteerLantern,
      waypoint: this.t.nextStop,
      door: this.t.goHome,
      candle: this.t.candle,
    };
    return {
      kind,
      label: labels[kind],
      x: p.x,
      y: p.y,
      ring: kind === 'waypoint' || kind === 'door',
    };
  });

  private readonly primary = computed<Primary>(() => {
    if (this.prompted() && this.photo() === null) return 'camera';
    if (this.windUp()) return 'hold';
    return this.spot()?.kind ?? null;
  });

  private scene: Ch2Scene | null = null;
  private press: Press | null = null;
  private destroyed = false;
  private clock: ReturnType<typeof setInterval> | undefined;
  private readonly timers = new Set<ReturnType<typeof setTimeout>>();

  constructor() {
    // The street walk is outdoors: the music box fades out until she is at the door.
    this.audio.setOutdoors(true);
    afterNextRender(() => void this.loadScene());

    // Her flame follows the walk (lit, steadied while held, trembling after a lost life).
    effect(() => {
      const f = flame(this.walk());
      if (this.ready()) this.scene?.setFlame(f);
    });

    // Keyboard focus follows the one control that matters now.
    let lastPrimary: Primary = null;
    effect(() => {
      const next = this.primary();
      if (next === lastPrimary) return;
      lastPrimary = next;
      if (!this.showTitle()) this.refocus(next);
    });

    this.destroyRef.onDestroy(() => {
      this.destroyed = true;
      clearInterval(this.clock);
      this.audio.wind('calm');
      this.audio.setOutdoors(false);
      this.timers.forEach(clearTimeout);
      this.scene?.dispose();
      this.scene = null;
    });
  }

  private async loadScene(): Promise<void> {
    try {
      const factory = await this.loader();
      if (this.destroyed) return;
      const scene = factory(this.stage().nativeElement, { reducedMotion: this.reducedMotion });
      if (this.destroyed) {
        scene.dispose();
        return;
      }
      this.scene = scene;
      scene.onViewChange(() => this.view.set(scene.view()));
      this.view.set(scene.view());
      scene.setFlame(flame(this.walk()));
      scene.pose('talk');
      this.ready.set(true);
    } catch (error) {
      console.warn('Chapter 2: the 3D scene could not start.', error);
      if (!this.destroyed) this.failed.emit();
    }
  }

  protected onTitleDone(): void {
    this.showTitle.set(false);
    // The walk's clock starts once the title card is gone.
    this.clock = setInterval(() => {
      // Paused while the tab is hidden or she reads the menu: no gust behind her back.
      if (this.document.hidden || this.menu()?.busy()) return;
      this.apply(tick(this.walk(), TICK_MS));
    }, TICK_MS);
    this.refocus(this.primary(), true);
  }

  // --- Taps and the hold ------------------------------------------------------

  protected onSpot(kind: Ch2Hotspot): void {
    const s = this.walk();
    if (kind === 'lantern') this.apply(tapLantern(s));
    else if (kind === 'candle') this.apply(tapCandle(s));
    else this.apply(tapWaypoint(s));
  }

  protected onHolding(holding: boolean): void {
    this.apply(setHolding(this.walk(), holding));
  }

  // --- Drag to look --------------------------------------------------------------

  protected onPointerDown(event: PointerEvent): void {
    if (!event.isPrimary) return;
    const p = this.local(event);
    this.press = { id: event.pointerId, start: p, last: p, time: event.timeStamp, dragging: false };
    try {
      (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    } catch {
      // The pointer is already gone; dragging still works without capture.
    }
    this.scene?.lookStart();
  }

  protected onPointerMove(event: PointerEvent): void {
    const press = this.press;
    if (!press || press.id !== event.pointerId) return;
    const p = this.local(event);
    if (Math.hypot(p.x - press.start.x, p.y - press.start.y) > DRAG_PX) press.dragging = true;
    if (press.dragging) {
      this.scene?.look(p.x - press.last.x, p.y - press.last.y, event.timeStamp - press.time);
    }
    press.last = p;
    press.time = event.timeStamp;
  }

  protected onPointerUp(): void {
    if (!this.press) return;
    this.press = null;
    this.scene?.lookEnd();
  }

  private local(event: PointerEvent): { x: number; y: number } {
    const r = this.stage().nativeElement.getBoundingClientRect();
    return { x: event.clientX - r.left, y: event.clientY - r.top };
  }

  // --- Applying walk steps -----------------------------------------------------------

  private apply(step: Ch2Step): void {
    let next = step.state;
    const events = [...step.events];
    // The hold button goes away with the wind: nothing can still be holding it.
    if (!windUp(next) && next.holding) {
      const released = setHolding(next, false);
      next = released.state;
      events.push(...released.events);
    }
    if (next === this.walk()) return;
    this.walk.set(next);
    for (const event of events) this.react(event, next);
  }

  private react(event: Ch2Event, s: Ch2State): void {
    const scene = this.scene;
    switch (event.type) {
      case 'lit':
        scene?.moveTo('chapelOut', s.glideMs);
        scene?.pose('talk');
        break;
      case 'walk':
        scene?.moveTo(event.to, s.glideMs);
        scene?.pose('walk');
        break;
      case 'arrived':
        scene?.pose(event.at === 'door' || event.at === 'home' ? 'talk' : 'idle');
        // The music box comes back as they reach the front door.
        if (event.at === 'door') this.audio.setOutdoors(false);
        break;
      case 'tram':
        scene?.passTram();
        scene?.pose('give'); // he points at the tram
        this.audio.play('tram');
        break;
      case 'warning':
        scene?.setWind('warning');
        this.audio.wind('warning');
        break;
      case 'gust':
        scene?.setWind('gust');
        this.audio.wind('gust');
        break;
      case 'relight':
        scene?.setWind('calm');
        this.audio.wind('calm');
        scene?.pose('give');
        break;
      case 'gustEnd':
        scene?.setWind('calm');
        this.audio.wind('calm');
        scene?.pose('talk');
        break;
      case 'lostLife':
        scene?.pose('talk');
        break;
      case 'candle':
        scene?.lightCandle();
        scene?.pose('talk');
        break;
      case 'photo':
        scene?.pose('talk');
        break;
      case 'survived':
        break;
    }
  }

  /**
   * Moves keyboard focus to the control that matters now, unless the player is
   * elsewhere (the menu). With no control (walking, the tram), focus waits on Kuba's line.
   */
  private refocus(primary: Primary, initial = false): void {
    const active = this.document.activeElement as HTMLElement | null;
    const ours = !active || active === this.document.body || this.host.contains(active);
    if (!ours || active?.closest('app-menu')) return;
    if (!initial && !primary && !this.host.contains(active)) return;
    afterNextRender(
      () => {
        if (primary === 'camera') this.camera()?.focus();
        else if (primary === 'hold') this.holdButton()?.focus();
        else if (primary) this.spotButton()?.nativeElement.focus({ preventScroll: true });
        else this.talk()?.nativeElement.focus({ preventScroll: true });
      },
      { injector: this.injector },
    );
  }

  protected takePhoto(): void {
    if (this.photo() !== null || !this.prompted()) return;
    this.audio.play('shutter');
    const shot = this.scene?.capture() ?? null;
    this.state.takePolaroid(1, shot);
    this.photo.set(this.state.polaroids()[1]);
    this.later(() => this.hudCleared.set(true), FLASH_MS);
    this.later(() => this.state.completeChapter('ch2'), POLAROID_HOLD_MS);
  }

  private later(fn: () => void, ms: number): void {
    const timer = setTimeout(() => {
      this.timers.delete(timer);
      fn();
    }, ms);
    this.timers.add(timer);
  }
}
