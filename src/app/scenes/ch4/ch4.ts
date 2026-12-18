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
import {
  GameStateService,
  POLAROID_SLOT,
  Polaroid as PolaroidSrc,
} from '../../game/game-state.service';
import { HintChip } from '../../shared/hud/hint-chip';
import { Menu } from '../../shared/hud/menu';
import { SpeechBubble } from '../../shared/hud/speech-bubble';
import { Timeline } from '../../shared/hud/timeline';
import { TitleCard } from '../../shared/hud/title-card';
import { Polaroid } from '../../shared/polaroid/polaroid';
import { GIFTS, TEXTS } from '../../shared/texts';
import {
  Ch4GiftsState,
  Ch4Step,
  ENVELOPE,
  Point,
  bellDone,
  enter,
  finish,
  initialState,
  next,
  swipe,
  tapBow,
  tapGift,
} from './ch4-gifts';
import { CH4_SCENE_LOADER, Ch4Scene, Ch4View, ScreenBox } from './ch4-scene.types';
import { Ch4Bell } from './bell';
import { GiftCard } from './gift-card';
import { GiftProgress } from './gift-progress';

/** "Cink cink…" with the swinging bell, before the automatic photo. */
export const BELL_MS = 2000;
/**
 * After the bell the photo waits for the 3D to be ready, at most this long; then it is
 * taken anyway (a placeholder if the scene is still missing), so it never blocks.
 */
export const PHOTO_WAIT_MS = 4000;
/** The flash (80 + 420 ms); the polaroid develops as it fades. */
export const FLASH_MS = 500;
/** How long the polaroid shows before Kuba speaks and the first gift glows. */
export const POLAROID_HOLD_MS = 2600;
/** The camera glide to a gift and back (--t-glide; a 150 ms fade under reduced motion). */
export const GLIDE_MS = 1200;
const GLIDE_REDUCED_MS = 150;
/** The paper tears off before the card (or the envelope) shows. */
export const TEAR_MS = 700;
/** The envelope opens and the polaroids slide out, then the album starts. */
export const ENVELOPE_MS = 2600;
/** Projected targets get this much room around the thing (CSS px); CSS sets the minimum. */
const TARGET_PAD = 16;
/** The finger trail lingers this long after a swipe. */
const TRAIL_MS = 450;
const PHOTO_SLOT = POLAROID_SLOT.ch4 as number;

/**
 * Chapter 4 · Noc: the bell, the automatic polaroid of the tree, then three gifts
 * opened in order (glide to the gift, untie the bow, swipe the paper off). Gifts 1 and
 * 2 show a card; the third is the envelope, which opens by itself and hands over to the
 * album. One lazily loaded 3D night flat (Three.js), driven by the pure machine in
 * ch4-gifts.ts. A refresh resumes under the tree at the next unopened gift, with no bell
 * and no new photo once the chapter's polaroid exists. If the 3D fails to load it emits
 * `failed` so the game falls back to the letter (no softlock).
 */
@Component({
  selector: 'app-ch4',
  imports: [
    TitleCard,
    Timeline,
    Menu,
    SpeechBubble,
    HintChip,
    Polaroid,
    GiftProgress,
    GiftCard,
    Ch4Bell,
  ],
  templateUrl: './ch4.html',
  styleUrl: './ch4.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Ch4 {
  readonly failed = output<void>();

  protected readonly state = inject(GameStateService);
  private readonly document = inject(DOCUMENT);
  private readonly audio = inject(AudioService);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly loader = inject(CH4_SCENE_LOADER);
  protected readonly t = TEXTS.ch4;
  private readonly reducedMotion =
    globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  private readonly glideMs = this.reducedMotion ? GLIDE_REDUCED_MS : GLIDE_MS;

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly stage = viewChild.required<ElementRef<HTMLElement>>('stage');
  private readonly talk = viewChild<ElementRef<HTMLElement>>('talk');
  private readonly giftEl = viewChild<ElementRef<HTMLButtonElement>>('giftBtn');
  private readonly bowEl = viewChild<ElementRef<HTMLButtonElement>>('bowBtn');
  private readonly paperEl = viewChild<ElementRef<HTMLButtonElement>>('paperBtn');
  private readonly cardEl = viewChild(GiftCard);

  /** Opened gifts from the save: a refresh resumes at the next one. */
  private readonly opened = this.state.giftsOpened();
  /** The bell and the photo play once: not again when the polaroid already exists. */
  private readonly withBell = this.state.polaroids()[PHOTO_SLOT] === null;

  protected readonly gifts = signal<Ch4GiftsState>(initialState(this.opened, this.withBell));
  /** A refresh mid-chapter (a gift already opened) skips the title card. */
  protected readonly showTitle = signal(this.opened === 0);
  protected readonly ready = signal(false);
  protected readonly view = signal<Ch4View | null>(null);
  protected readonly ringing = signal(false);
  protected readonly flashing = signal(false);
  protected readonly photo = signal<PolaroidSrc>(null);
  /** The camera is gliding (to a gift or back): no targets meanwhile. */
  protected readonly moving = signal(false);
  /** The paper is off: the card (gifts 1 and 2) shows. */
  protected readonly cardOpen = signal(false);
  protected readonly trail = signal<Point[] | null>(null);
  protected readonly trailFading = signal(false);

  protected readonly phase = computed(() => this.gifts().phase);
  protected readonly line = computed(() => {
    const line = this.gifts().line;
    if (line === 'gift1') return GIFTS[0].npcLine;
    if (line === 'gift2') return GIFTS[1].npcLine;
    return this.t[line];
  });
  protected readonly hint = computed(() => {
    const h = this.gifts().hint;
    return h ? this.t[h] : null;
  });
  /** "Nejdřív rozvázat mašli." is the solid gold chip. */
  protected readonly goldHint = computed(() => this.gifts().hint === 'bowFirst');
  /** The gift marker: the envelope counts as opened while it opens (saved when done). */
  protected readonly openedShown = computed(() => {
    const s = this.gifts();
    const opening = s.gift === ENVELOPE && (s.phase === 'reveal' || s.phase === 'done');
    return Math.min(this.state.giftsOpened() + (opening ? 1 : 0), ENVELOPE + 1);
  });
  /** The bottom HUD and the gift marker stay hidden through the bell and the photo. */
  protected readonly hudShown = computed(() => this.phase() !== 'bell');

  /** The one gift that can be opened now (the next in order), on screen. */
  protected readonly giftTarget = computed(() => {
    const v = this.view();
    const s = this.gifts();
    if (!v || s.phase !== 'choose' || this.moving()) return null;
    const box = v.gifts[s.gift];
    return box?.visible ? this.target(box) : null;
  });
  protected readonly bowTarget = computed(() => {
    const v = this.view();
    if (!v || this.phase() !== 'bow' || this.moving() || !v.bow.visible) return null;
    return this.target(v.bow);
  });
  protected readonly paper = computed(() => {
    const v = this.view();
    const phase = this.phase();
    if (!v || (phase !== 'bow' && phase !== 'paper') || this.moving() || !v.paper.visible) {
      return null;
    }
    return v.paper;
  });
  protected readonly card = computed(() => {
    const s = this.gifts();
    if (s.phase !== 'reveal' || s.gift >= ENVELOPE || !this.cardOpen()) return null;
    return { gift: GIFTS[s.gift], label: this.t.gifts[s.gift] };
  });
  protected readonly trailPoints = computed(() =>
    (this.trail() ?? []).map((p) => `${Math.round(p.x)},${Math.round(p.y)}`).join(' '),
  );

  private scene: Ch4Scene | null = null;
  private destroyed = false;
  private stroke: { id: number; points: Point[] } | null = null;
  /** The last target keyboard focus moved to (each gets it once, when it first shows). */
  private focusedTarget = '';
  /** The bell is over and the photo is due (it waits for the scene, see PHOTO_WAIT_MS). */
  private photoDue = false;
  private photoTaken = false;
  private readonly timers = new Set<ReturnType<typeof setTimeout>>();

  constructor() {
    afterNextRender(() => void this.loadScene());

    // Keyboard focus follows the step: the glowing gift, the bow, the paper. Each moves
    // when its target first shows (the scene may still be loading, or ending a glide).
    effect(() => {
      const gift = this.gifts().gift;
      const key = this.giftTarget()
        ? `gift${gift}`
        : this.bowTarget()
          ? `bow${gift}`
          : this.phase() === 'paper' && this.paper()
            ? `paper${gift}`
            : '';
      if (!key || key === this.focusedTarget) return;
      this.focusedTarget = key;
      const el = key.startsWith('gift')
        ? () => this.giftEl()
        : key.startsWith('bow')
          ? () => this.bowEl()
          : () => this.paperEl();
      this.focusLater(el);
    });
    if (!this.showTitle()) this.afterTitle();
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
        opened: this.opened,
      });
      if (this.destroyed) {
        scene.dispose();
        return;
      }
      this.scene = scene;
      const update = () => this.view.set(scene.view());
      scene.onViewChange(update);
      update();
      this.ready.set(true);
      if (this.photoDue) this.takePhoto();
    } catch (error) {
      console.warn('Chapter 4: the 3D scene could not start.', error);
      if (!this.destroyed) this.failed.emit();
    }
  }

  protected onTitleDone(): void {
    this.showTitle.set(false);
    this.afterTitle();
  }

  /** After the title card (or straight away on a resume): the bell, or the gifts. */
  private afterTitle(): void {
    if (this.phase() !== 'bell') {
      this.underTree();
      return;
    }
    this.ringing.set(true);
    this.audio.play('bell');
    this.later(() => {
      this.photoDue = true;
      if (this.scene) this.takePhoto();
      else this.later(() => this.takePhoto(), PHOTO_WAIT_MS);
    }, BELL_MS);
  }

  /** The automatic polaroid: no camera button, and it cannot fail (null = placeholder). */
  private takePhoto(): void {
    if (this.photoTaken) return;
    this.photoTaken = true;
    this.ringing.set(false);
    this.flashing.set(true);
    this.audio.play('shutter');
    const shot = this.scene?.capture() ?? null;
    this.state.takePolaroid(PHOTO_SLOT, shot);
    this.photo.set(this.state.polaroids()[PHOTO_SLOT]);
    this.later(() => this.flashing.set(false), FLASH_MS);
    this.later(() => {
      this.photo.set(null);
      this.gifts.update(bellDone);
      this.underTree();
    }, POLAROID_HOLD_MS);
  }

  /** Under the tree: Kuba speaks (focus goes to the glowing gift once it shows). */
  private underTree(): void {
    this.scene?.pose('talk');
  }

  // --- Gifts, bow, paper ------------------------------------------------------------------

  protected onGift(): void {
    this.apply(tapGift(this.gifts(), this.gifts().gift));
  }

  protected onBow(): void {
    this.apply(tapBow(this.gifts()));
  }

  /**
   * A held key repeats onto the paper once focus moves there from the bow: ignore the
   * repeats, so holding Enter on the bow doesn't also tear the paper.
   */
  protected onPaperKey(event: KeyboardEvent): void {
    if (event.repeat) event.preventDefault();
  }

  /** Enter (or a screen reader's activation) on the focused paper tears it. */
  protected onPaperClick(event: MouseEvent): void {
    if (event.detail > 0) return; // pointer taps don't tear: only a swipe does
    this.apply(enter(this.gifts()));
  }

  protected onNext(): void {
    this.apply(next(this.gifts()));
  }

  protected onSwipeDown(event: PointerEvent): void {
    if (!event.isPrimary || !this.paper()) return;
    // A press on the bow is a tap on it: no stroke, no pointer capture (it would steal
    // the bow's click on touch and mouse).
    if ((event.target as Element | null)?.closest?.('.bow')) return;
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
    const paper = this.paper();
    if (!paper) return;
    const rect = {
      x: paper.x - paper.width / 2,
      y: paper.y - paper.height / 2,
      width: paper.width,
      height: paper.height,
    };
    this.apply(swipe(this.gifts(), stroke.points, rect));
  }

  protected onSwipeCancel(): void {
    this.stroke = null;
    this.trail.set(null);
  }

  private apply(step: Ch4Step): void {
    if (step.state === this.gifts()) return;
    const index = this.gifts().gift;
    this.gifts.set(step.state);
    const scene = this.scene;
    switch (step.event) {
      case 'glide':
        this.glide(() => scene?.toGift(index, this.glideMs));
        break;
      case 'untie':
        scene?.untie();
        break;
      case 'tear':
        this.audio.play('paperTear');
        scene?.tear();
        this.trail.set(null);
        this.later(() => this.reveal(index), TEAR_MS);
        break;
      case 'back':
        this.cardOpen.set(false);
        this.glide(() => scene?.toTree(this.glideMs));
        scene?.pose('talk');
        break;
      case 'bowFirst':
      case 'none':
        break;
    }
  }

  /** The paper is off: a card for gifts 1 and 2 (saved now), the envelope opens for 3. */
  private reveal(index: number): void {
    this.scene?.pose('cheer');
    if (index < ENVELOPE) {
      this.state.openGift(index);
      this.cardOpen.set(true);
      this.focusLater(() => this.cardEl());
      return;
    }
    this.scene?.openEnvelope();
    this.focusLater(() => this.talk());
    this.later(() => {
      this.gifts.update(finish);
      // The last save of the chapter: the album takes over from here.
      this.state.openGift(ENVELOPE);
    }, ENVELOPE_MS);
  }

  /** A camera move: targets hide until it ends (the focus effect then moves focus on). */
  private glide(start: () => void): void {
    this.moving.set(true);
    start();
    this.later(() => {
      this.moving.set(false);
      if (this.scene) this.view.set(this.scene.view());
    }, this.glideMs);
  }

  // --- Helpers -------------------------------------------------------------------------------

  /**
   * A button over a projected thing, centred on it with a little room around. Its
   * minimum size comes from the CSS tokens (--gift-target-min, --bow-target-w/-h).
   */
  private target(box: ScreenBox): ScreenBox {
    return {
      ...box,
      width: Math.round(box.width + TARGET_PAD),
      height: Math.round(box.height + TARGET_PAD),
    };
  }

  private local(event: MouseEvent): Point {
    const r = this.stage().nativeElement.getBoundingClientRect();
    return { x: event.clientX - r.left, y: event.clientY - r.top };
  }

  /**
   * Moves keyboard focus after the next render, unless the player is elsewhere
   * (the menu, or outside the chapter).
   */
  private focusLater(target: () => ElementRef<HTMLElement> | GiftCard | undefined | null): void {
    afterNextRender(
      () => {
        const active = this.document.activeElement as HTMLElement | null;
        const ours = !active || active === this.document.body || this.host.contains(active);
        if (!ours || active?.closest('app-menu')) return;
        const t = target();
        if (t instanceof GiftCard) t.focus();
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
