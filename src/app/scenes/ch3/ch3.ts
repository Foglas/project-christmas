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
  viewChildren,
} from '@angular/core';
import { AudioService } from '../../game/audio.service';
import {
  GameStateService,
  POLAROID_SLOT,
  Polaroid as PolaroidSrc,
} from '../../game/game-state.service';
import { CameraButton } from '../../shared/hud/camera-button';
import { Checklist, ChecklistRow } from '../../shared/hud/checklist';
import { HintChip } from '../../shared/hud/hint-chip';
import { Menu } from '../../shared/hud/menu';
import { SpeechBubble } from '../../shared/hud/speech-bubble';
import { Timeline } from '../../shared/hud/timeline';
import { TitleCard } from '../../shared/hud/title-card';
import { Polaroid } from '../../shared/polaroid/polaroid';
import { TEXTS } from '../../shared/texts';
import {
  ANY_AFTER_MISSES,
  Ch3AppleState,
  Ch3AppleStep,
  Point,
  enter,
  initialState as initialApple,
  promptPolaroid,
  swipe,
} from './ch3-apple';
import {
  CORRECT_ITEMS,
  Ch3TableState,
  Ch3TableStep,
  SIDEBOARD_ITEMS,
  TableItem,
  drop,
  glowing,
  initialState as initialTable,
  isCorrect,
  isDone,
  isPlaced,
  remaining,
  tapItem,
  tapSpot,
} from './ch3-table';
import { CH3_SCENE_LOADER, Ch3Scene, Ch3View } from './ch3-scene.types';

/** How long "Krása. Ještě jedna tradice…" shows before the camera moves to the apple. */
export const TABLE_DONE_MS = 2500;
/** The fade from the table to the apple (150 ms under reduced motion). */
export const APPLE_FADE_MS = 900;
const APPLE_FADE_REDUCED_MS = 150;
/** How long the star line shows before Kuba asks for the photo. */
export const STAR_LINE_MS = 2500;
/** How long the polaroid shows before the day moves on to the night. */
export const POLAROID_HOLD_MS = 2600;
/** The camera's flash (80 + 420 ms) plays before the bottom HUD clears. */
const FLASH_MS = 500;
/** The finger trail lingers this long after a swipe. */
const TRAIL_MS = 450;
/** A second tap on the item just picked up, this soon, is the same tap (not "put it back"). */
export const DOUBLE_TAP_MS = 300;
/** The safe area a table spot is kept inside (CSS px from the edges): clear of the HUD. */
const SPOT_SAFE = { side: 44, top: 200, bottom: 220 };
const PHOTO_SLOT = POLAROID_SLOT.ch3b as number;

type Phase = 'table' | 'moving' | 'apple';

interface ItemButton {
  item: TableItem;
  label: string;
  x: number;
  y: number;
  held: boolean;
  glow: boolean;
}

interface SpotButton {
  x: number;
  y: number;
  /** Only the first (her place) is in the Tab order; the rest are pointer targets. */
  primary: boolean;
}

/**
 * Chapter 3 · Večer: 3a set the table, then 3b cut the apple. One lazily loaded 3D
 * evening flat (Three.js) for both halves, driven by the pure table and apple machines
 * (ch3-table.ts, ch3-apple.ts): item buttons over the příborník, the held item's own
 * table spot, the checklist HUD, the swipe over the apple and the polaroid. A refresh
 * after 3a (chapter `ch3b`) starts straight at the apple. If the 3D fails to load it
 * emits `failed` so the game falls back to the letter (no softlock).
 */
@Component({
  selector: 'app-ch3',
  imports: [TitleCard, Timeline, Menu, SpeechBubble, HintChip, CameraButton, Polaroid, Checklist],
  templateUrl: './ch3.html',
  styleUrl: './ch3.scss',
  host: { '(document:keydown.escape)': 'onEscape($event)' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Ch3 {
  readonly failed = output<void>();

  protected readonly state = inject(GameStateService);
  private readonly document = inject(DOCUMENT);
  private readonly audio = inject(AudioService);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly loader = inject(CH3_SCENE_LOADER);
  protected readonly ta = TEXTS.ch3a;
  protected readonly tb = TEXTS.ch3b;
  private readonly reducedMotion =
    globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly stage = viewChild.required<ElementRef<HTMLElement>>('stage');
  private readonly talk = viewChild<ElementRef<HTMLElement>>('talk');
  private readonly itemEls = viewChildren<ElementRef<HTMLButtonElement>>('item');
  private readonly spotEl = viewChild<ElementRef<HTMLButtonElement>>('spot');
  private readonly appleEl = viewChild<ElementRef<HTMLButtonElement>>('appleBtn');
  private readonly camera = viewChild(CameraButton);

  /** A refresh after 3a resumes at the apple, with no title card. */
  private readonly startAtApple = this.state.chapter() === 'ch3b';
  protected readonly phase = signal<Phase>(this.startAtApple ? 'apple' : 'table');
  protected readonly table = signal<Ch3TableState>(initialTable());
  protected readonly apple = signal<Ch3AppleState>(initialApple());
  protected readonly ready = signal(false);
  protected readonly view = signal<Ch3View | null>(null);
  protected readonly showTitle = signal(!this.startAtApple);
  protected readonly photo = signal<PolaroidSrc>(null);
  protected readonly hudCleared = signal(false);
  protected readonly trail = signal<Point[] | null>(null);
  protected readonly trailFading = signal(false);

  protected readonly atTable = computed(() => this.phase() !== 'apple');
  protected readonly line = computed(() =>
    this.atTable() ? this.ta[this.table().line] : this.tb[this.apple().line],
  );
  protected readonly hint = computed(() => {
    if (this.atTable()) {
      const h = this.table().hint;
      return h ? this.ta[h] : null;
    }
    const h = this.apple().hint;
    return h ? this.tb[h] : null;
  });
  /** The gold "correct items glow" chip (solid gold, like the design's important hint). */
  protected readonly goldHint = computed(
    () => this.atTable() && this.table().hint === 'after3Wrong',
  );
  protected readonly strongHint = computed(
    () => !this.atTable() && this.apple().hint === 'after5Misses',
  );

  protected readonly rows = computed<ChecklistRow[]>(() => {
    const s = this.table();
    return CORRECT_ITEMS.map((item) => {
      const label = this.ta.checklist[item];
      const done = s.placed.includes(item);
      return { label, done, aria: this.ta.checklistRow(label, done) };
    });
  });

  protected readonly itemButtons = computed<ItemButton[]>(() => {
    const v = this.view();
    const s = this.table();
    if (!v || this.phase() !== 'table' || isDone(s)) return [];
    const glow = glowing(s);
    return SIDEBOARD_ITEMS.flatMap((item) => {
      const p = v.items[item];
      if (isPlaced(s, item) || !p?.visible) return [];
      return [
        {
          item,
          label: this.ta.items[item],
          x: p.x,
          y: p.y,
          held: s.held === item,
          glow: glow && isCorrect(item) && s.held !== item,
        },
      ];
    });
  });

  /** Only the held item's own spot(s) on the table. */
  protected readonly spotButtons = computed<SpotButton[]>(() => {
    const held = this.table().held;
    const v = this.view();
    if (!held || !v || this.phase() !== 'table') return [];
    const visible = v.spots[held].filter((p) => p.visible);
    if (visible.length > 0) return visible.map((p, i) => ({ x: p.x, y: p.y, primary: i === 0 }));
    // Softlock guard: never zero spots. A spot projected off screen (an unusual frame)
    // is pulled inside the safe area, the whole target on screen.
    const first = v.spots[held][0];
    if (!first) return [];
    const { width, height } = this.stageSize();
    const clamp = (n: number, lo: number, hi: number) =>
      Math.min(Math.max(Number.isFinite(n) ? n : (lo + hi) / 2, lo), Math.max(lo, hi));
    return [
      {
        x: clamp(first.x, SPOT_SAFE.side, width - SPOT_SAFE.side),
        y: clamp(first.y, SPOT_SAFE.top, height - SPOT_SAFE.bottom),
        primary: true,
      },
    ];
  });

  protected readonly appleTarget = computed(() => {
    const v = this.view();
    if (this.phase() !== 'apple' || !v?.apple.visible) return null;
    return v.apple;
  });
  /** The apple's button follows the apple on screen, so its focus ring hugs it. */
  protected readonly appleSize = computed(() => {
    const a = this.appleTarget();
    return a ? Math.max(Math.round(a.r * 2 + 24), 88) : 0;
  });
  protected readonly guide = computed(() => !this.apple().attempted && !this.apple().cut);
  protected readonly applePulse = computed(() => this.apple().misses >= ANY_AFTER_MISSES);
  protected readonly trailPoints = computed(() =>
    (this.trail() ?? []).map((p) => `${Math.round(p.x)},${Math.round(p.y)}`).join(' '),
  );
  protected readonly prompted = computed(
    () => this.phase() === 'apple' && this.apple().line === 'polaroidPrompt',
  );

  /** The stage size (CSS px), for keeping a spot on screen. */
  private readonly stageSize = signal({ width: 0, height: 0 });

  private scene: Ch3Scene | null = null;
  private destroyed = false;
  /** The last item picked up, and when: a quick double tap must not put it straight back. */
  private lastPick: { item: TableItem; at: number } | null = null;
  private appleFocused = false;
  private stroke: { id: number; points: Point[] } | null = null;
  private readonly timers = new Set<ReturnType<typeof setTimeout>>();

  constructor() {
    afterNextRender(() => void this.loadScene());

    // Keyboard focus goes to the apple as soon as it is on screen (the scene reaches
    // the close-up in its own frame loop, so not on a timer).
    effect(() => {
      if (this.appleFocused || !this.appleTarget() || this.apple().cut) return;
      this.appleFocused = true;
      this.focusLater(() => this.appleEl());
    });
    this.destroyRef.onDestroy(() => {
      this.destroyed = true;
      this.timers.forEach(clearTimeout);
      this.scene?.dispose();
      this.scene = null;
    });
  }

  private async loadScene(): Promise<void> {
    try {
      const factory = await this.loader();
      if (this.destroyed) return;
      const scene = factory(this.stage().nativeElement, {
        reducedMotion: this.reducedMotion,
        start: this.startAtApple ? 'apple' : 'table',
      });
      if (this.destroyed) {
        scene.dispose();
        return;
      }
      this.scene = scene;
      const update = () => {
        this.measure();
        this.view.set(scene.view());
      };
      scene.onViewChange(update);
      update();
      scene.pose('talk');
      this.ready.set(true);
    } catch (error) {
      console.warn('Chapter 3: the 3D scene could not start.', error);
      if (!this.destroyed) this.failed.emit();
    }
  }

  protected onTitleDone(): void {
    this.showTitle.set(false);
    this.focusLater(() => this.itemEls()[0]);
  }

  // --- 3a: items, spots, Escape --------------------------------------------------------

  protected onItem(item: TableItem, event: MouseEvent): void {
    const now = Date.now();
    const last = this.lastPick;
    if (last?.item === item && now - last.at < DOUBLE_TAP_MS) return;
    // A real pointer tap (detail > 0): the lifted item starts under the finger.
    const point = event.detail > 0 ? this.local(event) : null;
    const step = tapItem(this.table(), item);
    this.lastPick = step.event.type === 'picked' ? { item, at: now } : null;
    this.applyTable(step, point);
  }

  protected onSpot(): void {
    const held = this.table().held;
    if (held) this.applyTable(tapSpot(this.table(), held), null);
  }

  /** Keyboard focus on the spot: the held item hovers over it. */
  protected onSpotFocus(): void {
    const p = this.spotButtons()[0];
    if (p) this.scene?.carry(p);
  }

  protected onEscape(event: Event): void {
    // The menu (and its dialog) handle their own Escape.
    if ((event.target as HTMLElement | null)?.closest?.('app-menu')) return;
    const held = this.table().held;
    if (!held || this.phase() !== 'table') return;
    this.applyTable(drop(this.table()), null);
  }

  /** While she holds something, it follows her finger or mouse. */
  protected onPointerMove(event: PointerEvent): void {
    if (this.table().held && this.phase() === 'table') this.scene?.carry(this.local(event));
  }

  private applyTable(step: Ch3TableStep, point: Point | null): void {
    const before = this.table();
    if (step.state === before) return;
    this.table.set(step.state);
    const scene = this.scene;
    const { event } = step;
    switch (event.type) {
      case 'picked':
        if (event.returned) scene?.unpick(event.returned);
        scene?.pick(event.item);
        scene?.carry(point);
        this.focusLater(() => this.spotEl());
        break;
      case 'returned': {
        scene?.unpick(event.item);
        const item = event.item;
        this.focusLater(() =>
          this.itemEls().find((el) => el.nativeElement.dataset['item'] === item),
        );
        break;
      }
      case 'placed':
        scene?.place(event.item);
        scene?.pose('talk');
        this.focusLater(() => this.firstRemaining());
        break;
      case 'bounced':
        scene?.bounce(event.item);
        scene?.pose('talk');
        break;
      case 'done':
        scene?.place(event.item);
        scene?.pose('cheer');
        this.focusLater(() => this.talk());
        // The save after 3a: a refresh from here resumes at the apple.
        this.state.completeChapter('ch3a');
        this.later(() => this.toApple(), TABLE_DONE_MS);
        break;
      case 'none':
        break;
    }
  }

  private firstRemaining(): ElementRef<HTMLElement> | undefined {
    const next = remaining(this.table())[0];
    return this.itemEls().find((el) => el.nativeElement.dataset['item'] === next);
  }

  private toApple(): void {
    const ms = this.reducedMotion ? APPLE_FADE_REDUCED_MS : APPLE_FADE_MS;
    this.phase.set('moving');
    this.scene?.toApple(ms);
    this.later(() => {
      this.phase.set('apple');
      if (this.scene) this.view.set(this.scene.view());
      this.scene?.pose('talk');
    }, ms / 2);
  }

  // --- 3b: the apple ----------------------------------------------------------------------

  /** Enter (or a screen reader's activation) on the focused apple cuts it. */
  protected onAppleClick(event: MouseEvent): void {
    if (event.detail > 0) return; // pointer taps don't cut: only a swipe does
    this.applyApple(enter(this.apple()));
  }

  protected onSwipeDown(event: PointerEvent): void {
    if (!event.isPrimary || this.apple().cut || this.phase() !== 'apple') return;
    const p = this.local(event);
    this.stroke = { id: event.pointerId, points: [p] };
    this.trailFading.set(false);
    this.trail.set([p]);
    try {
      (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    } catch {
      // The pointer is already gone; the stroke still works without capture.
    }
  }

  protected onSwipeMove(event: PointerEvent): void {
    const stroke = this.stroke;
    if (!stroke || stroke.id !== event.pointerId) return;
    stroke.points.push(this.local(event));
    this.trail.set([...stroke.points]);
  }

  protected onSwipeUp(event: PointerEvent): void {
    const stroke = this.stroke;
    if (!stroke || stroke.id !== event.pointerId) return;
    this.stroke = null;
    stroke.points.push(this.local(event));
    this.trailFading.set(true);
    this.later(() => {
      if (!this.stroke) this.trail.set(null);
    }, TRAIL_MS);
    const apple = this.appleTarget();
    if (apple) this.applyApple(swipe(this.apple(), stroke.points, apple));
  }

  protected onSwipeCancel(): void {
    this.stroke = null;
    this.trail.set(null);
  }

  private applyApple(step: Ch3AppleStep): void {
    if (step.state === this.apple()) return;
    this.apple.set(step.state);
    if (step.event !== 'cut') return;
    this.scene?.cutApple();
    this.scene?.pose('cheer');
    this.focusLater(() => this.talk());
    this.later(() => {
      this.apple.update(promptPolaroid);
      this.focusLater(() => this.camera());
    }, STAR_LINE_MS);
  }

  protected takePhoto(): void {
    if (this.photo() !== null || !this.prompted()) return;
    this.audio.play('shutter');
    const shot = this.scene?.capture() ?? null;
    this.state.takePolaroid(PHOTO_SLOT, shot);
    this.photo.set(this.state.polaroids()[PHOTO_SLOT]);
    this.later(() => this.hudCleared.set(true), FLASH_MS);
    this.later(() => this.state.completeChapter('ch3b'), POLAROID_HOLD_MS);
  }

  // --- Helpers -------------------------------------------------------------------------------

  private measure(): void {
    const el = this.stage().nativeElement;
    // jsdom has no layout: fall back to the window.
    this.stageSize.set({
      width: el.clientWidth || globalThis.innerWidth || 0,
      height: el.clientHeight || globalThis.innerHeight || 0,
    });
  }

  private local(event: MouseEvent): Point {
    const r = this.stage().nativeElement.getBoundingClientRect();
    return { x: event.clientX - r.left, y: event.clientY - r.top };
  }

  /**
   * Moves keyboard focus after the next render, unless the player is elsewhere
   * (the menu, or outside the chapter).
   */
  private focusLater(
    target: () => ElementRef<HTMLElement> | CameraButton | undefined | null,
  ): void {
    afterNextRender(
      () => {
        const active = this.document.activeElement as HTMLElement | null;
        const ours = !active || active === this.document.body || this.host.contains(active);
        if (!ours || active?.closest('app-menu')) return;
        const t = target();
        if (t instanceof CameraButton) t.focus();
        else t?.nativeElement.focus({ preventScroll: true });
      },
      { injector: this.injector },
    );
  }

  private later(fn: () => void, ms: number): void {
    const timer = setTimeout(() => {
      this.timers.delete(timer);
      fn();
    }, ms);
    this.timers.add(timer);
  }
}
