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
import { Menu } from '../../shared/hud/menu';
import { SpeechBubble } from '../../shared/hud/speech-bubble';
import { Timeline } from '../../shared/hud/timeline';
import { TitleCard } from '../../shared/hud/title-card';
import { Polaroid } from '../../shared/polaroid/polaroid';
import { TEXTS } from '../../shared/texts';
import {
  Ch1State,
  Ch1Step,
  ORNAMENT_COUNT,
  TRAY,
  drop,
  easing,
  freeSlots,
  initialState,
  isDone,
  isUsed,
  pick,
  placeAt,
  placedCount,
  promptPolaroid,
  starUnlocked,
  tapTip,
  tapTree,
} from './ch1-puzzle';
import { CH1_SCENE_LOADER, Ch1Scene, Ch1View } from './ch1-scene.types';
import { OrnamentIcon } from './ornament-icon';
import { OrnamentTray, TrayPick } from './ornament-tray';

/** How long Kuba's "done" line shows before he asks for the photo. */
export const DONE_LINE_MS = 2500;
/** How long the polaroid shows before the day moves on to the afternoon. */
export const POLAROID_HOLD_MS = 2600;
/** The camera's flash (80 + 420 ms) plays before the bottom HUD clears. */
const FLASH_MS = 500;
/** A pointer that moves further than this is a drag (look around), not a tap. */
const DRAG_PX = 10;
const RIPPLE_MS = 600;
/** The snap preview line only shows when a free slot is this close to the ornament. */
const SNAP_PREVIEW_PX = 200;
/** The ornament floats this far above the finger, so the finger doesn't hide it. */
const HELD_LIFT_PX = 30;

interface Point {
  x: number;
  y: number;
}

interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Half a slot button: a slot this close to a HUD panel would sit under it. */
const SLOT_HALF_PX = 22;

interface Press {
  id: number;
  start: Point;
  last: Point;
  time: number;
  dragging: boolean;
}

/**
 * Chapter 1 · Ráno: decorate the tree. A lazily loaded 3D flat (Three.js) with Kuba
 * by the tree, a 2D HUD ornament tray, invisible 44 px slot buttons over the 3D
 * slots, and the polaroid at the end. If the 3D fails to load it emits `failed`
 * so the game falls back to the letter (no softlock).
 */
@Component({
  selector: 'app-ch1',
  imports: [
    TitleCard,
    Timeline,
    Menu,
    SpeechBubble,
    HintChip,
    CameraButton,
    Polaroid,
    OrnamentTray,
    OrnamentIcon,
  ],
  templateUrl: './ch1.html',
  styleUrl: './ch1.scss',
  host: { '(document:keydown.escape)': 'onEscape($event)' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Ch1 {
  readonly failed = output<void>();

  protected readonly state = inject(GameStateService);
  private readonly document = inject(DOCUMENT);
  private readonly audio = inject(AudioService);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly loader = inject(CH1_SCENE_LOADER);
  protected readonly t = TEXTS.ch1;
  private readonly reducedMotion =
    globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly stage = viewChild.required<ElementRef<HTMLElement>>('stage');
  private readonly slotLayer = viewChild<ElementRef<HTMLElement>>('slotLayer');
  private readonly bottom = viewChild<ElementRef<HTMLElement>>('bottom');
  private readonly talk = viewChild<ElementRef<HTMLElement>>('talk');
  private readonly tray = viewChild(OrnamentTray);
  private readonly trayEl = viewChild(OrnamentTray, { read: ElementRef<HTMLElement> });
  private readonly camera = viewChild(CameraButton);

  /** The puzzle (pure state machine). */
  protected readonly puzzle = signal<Ch1State>(initialState());
  protected readonly ready = signal(false);
  protected readonly view = signal<Ch1View | null>(null);
  protected readonly showTitle = signal(true);
  protected readonly photo = signal<PolaroidSrc>(null);
  protected readonly hudCleared = signal(false);
  /** Where the held ornament floats (client px relative to the stage), if anywhere. */
  protected readonly pointer = signal<Point | null>(null);
  protected readonly focusedSlot = signal<number | null>(null);
  protected readonly ripple = signal<(Point & { id: number }) | null>(null);
  /** The bottom HUD panels (stage px): slots under them get no button. */
  private readonly hudRects = signal<Rect[]>([]);

  protected readonly done = computed(() => isDone(this.puzzle()));
  protected readonly prompted = computed(() => this.puzzle().line === 'polaroidPrompt');
  protected readonly line = computed(() => this.t[this.puzzle().line]);
  protected readonly hint = computed(() => {
    const h = this.puzzle().hint;
    return h ? this.t[h] : null;
  });
  protected readonly strongHint = computed(() => this.puzzle().hint === 'after5Misses');
  protected readonly easing = computed(() => easing(this.puzzle()));
  protected readonly held = computed(() => this.puzzle().held);
  protected readonly holdingOrnament = computed(() => {
    const h = this.held();
    return h !== null && h !== 'star';
  });

  /** Free slot buttons, only while an ornament is in hand. */
  protected readonly slotButtons = computed(() => {
    const v = this.view();
    if (!v || !this.holdingOrnament()) return [];
    const s = this.puzzle();
    const onScreen = freeSlots(s).flatMap((i) => {
      const p = v.slots[i];
      if (!p?.visible) return [];
      return [{ index: i, x: p.x, y: p.y, label: this.t.slot(i + 1), covered: this.underHud(p) }];
    });
    const usable = onScreen.filter((b) => !b.covered);
    // Softlock guard: the keyboard can't turn the camera, so if hiding the covered
    // slots would leave fewer buttons than ornaments still to hang, keep them all.
    const remaining = ORNAMENT_COUNT - placedCount(s);
    return usable.length >= remaining ? usable : onScreen;
  });

  /** The tip zone (dashed gold) once the star is unlocked. */
  protected readonly tipZone = computed(() => {
    const s = this.puzzle();
    return starUnlocked(s) && !isDone(s) ? (this.view()?.tip ?? null) : null;
  });

  /** Where the held ornament is drawn: the focused slot (keyboard) or the pointer. */
  protected readonly heldAt = computed<Point | null>(() => {
    if (this.held() === null) return null;
    const focused = this.focusedSlot();
    const slot = focused === null ? null : this.view()?.slots[focused];
    if (slot) return { x: slot.x, y: slot.y };
    const p = this.pointer();
    return p ? { x: p.x, y: p.y - HELD_LIFT_PX } : null;
  });

  /** The nearest free slot to the held ornament: snap preview ring and line. */
  protected readonly snap = computed(() => {
    const at = this.heldAt();
    if (!at || !this.holdingOrnament() || this.focusedSlot() !== null) return null;
    let best: { index: number; x: number; y: number; d: number } | null = null;
    for (const b of this.slotButtons()) {
      const d = Math.hypot(b.x - at.x, b.y - at.y);
      if (d < SNAP_PREVIEW_PX && (!best || d < best.d)) best = { ...b, d };
    }
    return best;
  });

  private scene: Ch1Scene | null = null;
  private press: Press | null = null;
  private destroyed = false;
  private readonly timers = new Set<ReturnType<typeof setTimeout>>();
  private rippleId = 0;

  constructor() {
    afterNextRender(() => {
      void this.loadScene();
      this.watchHud();
    });

    // Mirror the tray in the 3D box Kuba holds.
    effect(() => {
      const s = this.puzzle();
      if (!this.ready()) return;
      for (const item of TRAY) this.scene?.setInBox(item, !isUsed(s, item) && s.held !== item);
    });

    this.destroyRef.onDestroy(() => {
      this.destroyed = true;
      this.timers.forEach(clearTimeout);
      this.scene?.dispose();
      this.scene = null;
    });
  }

  /** Tracks where the bottom HUD panels are, so no slot button hides under them. */
  private watchHud(): void {
    const bottom = this.bottom()?.nativeElement;
    if (!bottom || typeof ResizeObserver === 'undefined') return;
    const measure = () => {
      const stage = this.stage().nativeElement.getBoundingClientRect();
      const panels = [this.talk()?.nativeElement, this.trayEl()?.nativeElement];
      this.hudRects.set(
        panels.flatMap((el) => {
          const r = el?.getBoundingClientRect();
          if (!r || r.width === 0 || r.height === 0) return [];
          return [
            {
              left: r.left - stage.left,
              top: r.top - stage.top,
              right: r.right - stage.left,
              bottom: r.bottom - stage.top,
            },
          ];
        }),
      );
    };
    const observer = new ResizeObserver(measure);
    // The panels themselves too: on desktop they resize without .bottom changing.
    const watched = [bottom, this.stage(), this.talk(), this.trayEl()];
    for (const el of watched) {
      const node = el instanceof ElementRef ? el.nativeElement : el;
      if (node) observer.observe(node);
    }
    this.destroyRef.onDestroy(() => observer.disconnect());
  }

  private underHud(p: Point): boolean {
    const m = SLOT_HALF_PX;
    return this.hudRects().some(
      (r) => p.x > r.left - m && p.x < r.right + m && p.y > r.top - m && p.y < r.bottom + m,
    );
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
      this.ready.set(true);
      scene.pose('talk');
    } catch (error) {
      console.warn('Chapter 1: the 3D scene could not start.', error);
      if (!this.destroyed) this.failed.emit();
    }
  }

  protected onTitleDone(): void {
    this.showTitle.set(false);
    afterNextRender(() => this.tray()?.focusFirst(), { injector: this.injector });
  }

  // --- Tray, slots, tip -------------------------------------------------------

  protected onPick({ item, point }: TrayPick): void {
    const stage = this.stage().nativeElement.getBoundingClientRect();
    this.pointer.set(point ? { x: point.x - stage.left, y: point.y - stage.top } : null);
    this.apply(pick(this.puzzle(), item));
  }

  protected onSlot(slot: number): void {
    this.apply(placeAt(this.puzzle(), slot));
  }

  protected onTip(): void {
    this.apply(tapTip(this.puzzle()));
  }

  protected onEscape(event: Event): void {
    // The menu (and its dialog) handle their own Escape.
    if ((event.target as HTMLElement | null)?.closest?.('app-menu')) return;
    const held = this.held();
    if (held === null) return;
    const slotHadFocus = this.slotHasFocus();
    this.apply(drop(this.puzzle()));
    // Its slot button vanished: put focus back on the ornament's cell in the box.
    if (slotHadFocus) {
      afterNextRender(() => this.tray()?.focusItem(held), { injector: this.injector });
    }
  }

  // --- Pointer on the 3D stage --------------------------------------------------

  protected onPointerDown(event: PointerEvent): void {
    if (!event.isPrimary || this.done()) return;
    const p = this.local(event);
    this.press = { id: event.pointerId, start: p, last: p, time: event.timeStamp, dragging: false };
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    this.scene?.lookStart();
    if (this.held() !== null) this.pointer.set(p);
  }

  protected onPointerMove(event: PointerEvent): void {
    const p = this.local(event);
    if (this.held() !== null) this.pointer.set(p);
    const press = this.press;
    if (!press || press.id !== event.pointerId) return;
    const moved = Math.hypot(p.x - press.start.x, p.y - press.start.y) > DRAG_PX;
    // With something in hand a drag carries it (and drops it on release); otherwise it looks around.
    if (moved && this.held() === null) press.dragging = true;
    if (press.dragging) {
      this.scene?.look(p.x - press.last.x, p.y - press.last.y, event.timeStamp - press.time);
    }
    press.last = p;
    press.time = event.timeStamp;
  }

  protected onPointerUp(event: PointerEvent): void {
    const press = this.press;
    if (!press || press.id !== event.pointerId) return;
    this.press = null;
    this.scene?.lookEnd();
    if (press.dragging || !this.scene) return;
    // Carried back over the box: put it back, rather than counting a miss.
    if (this.held() !== null && this.overTray(event)) {
      this.apply(drop(this.puzzle()));
      return;
    }
    const p = this.local(event);
    const step = tapTree(this.puzzle(), this.scene.hitTest(p.x, p.y));
    if (step.event.type === 'miss' || step.event.type === 'starTooEarly') this.showRipple(p);
    this.apply(step);
  }

  protected onPointerCancel(): void {
    this.press = null;
    this.scene?.lookEnd();
  }

  private overTray(event: PointerEvent): boolean {
    const r = this.trayEl()?.nativeElement.getBoundingClientRect();
    return (
      !!r &&
      r.width > 0 &&
      event.clientX >= r.left &&
      event.clientX <= r.right &&
      event.clientY >= r.top &&
      event.clientY <= r.bottom
    );
  }

  private slotHasFocus(): boolean {
    return !!this.slotLayer()?.nativeElement.contains(this.document.activeElement);
  }

  private local(event: PointerEvent): Point {
    const r = this.stage().nativeElement.getBoundingClientRect();
    return { x: event.clientX - r.left, y: event.clientY - r.top };
  }

  // --- Applying puzzle steps ----------------------------------------------------

  private apply(step: Ch1Step): void {
    const before = this.puzzle();
    if (step.state === before) return;
    const slotHadFocus = this.slotHasFocus();
    const hadFocus = this.host.contains(this.document.activeElement);
    this.puzzle.set(step.state);
    const { event } = step;
    // Nothing in hand: no slot buttons, so no slot can still count as focused
    // (removal does not fire blur in every browser).
    if (step.state.held === null) this.focusedSlot.set(null);

    if (event.type === 'placed') {
      this.scene?.placeOrnament(event.slot, event.ornament);
    } else if (event.type === 'star') {
      // The box and the tip button go away: hold focus on Kuba's line until the camera comes.
      if (hadFocus) {
        afterNextRender(() => this.talk()?.nativeElement.focus({ preventScroll: true }), {
          injector: this.injector,
        });
      }
      this.scene?.placeStar();
      this.scene?.lightsOn();
      this.scene?.pose('cheer');
      this.later(() => this.askForPhoto(), DONE_LINE_MS);
    } else if (event.type === 'picked' && event.item === 'star') {
      this.scene?.pose('give');
    }
    if (step.state.line !== before.line && step.state.line !== 'done') {
      this.scene?.pose(step.state.line === 'starUnlocked' ? 'give' : 'talk');
    }
    // A placed slot button vanishes: keep keyboard focus in the box.
    if (slotHadFocus && event.type === 'placed') {
      afterNextRender(() => this.tray()?.focusFirst(), { injector: this.injector });
    }
  }

  private askForPhoto(): void {
    this.puzzle.update(promptPolaroid);
    this.scene?.pose('talk');
    afterNextRender(() => this.camera()?.focus(), { injector: this.injector });
  }

  protected takePhoto(): void {
    if (this.photo() !== null || !this.prompted()) return;
    this.audio.play('shutter');
    const shot = this.scene?.capture() ?? null;
    this.state.takePolaroid(0, shot);
    this.photo.set(this.state.polaroids()[0]);
    this.later(() => this.hudCleared.set(true), FLASH_MS);
    this.later(() => this.state.completeChapter('ch1'), POLAROID_HOLD_MS);
  }

  private showRipple(p: Point): void {
    const id = ++this.rippleId;
    this.ripple.set({ ...p, id });
    this.later(() => {
      if (this.ripple()?.id === id) this.ripple.set(null);
    }, RIPPLE_MS);
  }

  private later(fn: () => void, ms: number): void {
    const timer = setTimeout(() => {
      this.timers.delete(timer);
      fn();
    }, ms);
    this.timers.add(timer);
  }
}
