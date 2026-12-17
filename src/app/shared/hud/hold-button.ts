import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  ElementRef,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { TEXTS } from '../texts';

/**
 * "Chránit plamen" (ch2): held, not tapped. A pointer (with capture) or Space holds it;
 * Space is listened for on the document while the button exists (a Space already held
 * when it appears counts; repeats while pressed are ignored). Each finger counts:
 * the hold lasts until the last pointer lets go.
 * and keys meant for the menu. Losing window focus or hiding the tab lets go, so a
 * backgrounded tab can neither cheat nor stick. Emits `holding` on every change.
 */
@Component({
  selector: 'app-hold-button',
  template: `
    <button
      #button
      type="button"
      [class.pressed]="pressed()"
      [attr.aria-pressed]="pressed()"
      (pointerdown)="onPointerDown($event)"
      [attr.aria-describedby]="hint() ? hintId : null"
      (pointerup)="releasePointer($event)"
      (pointercancel)="releasePointer($event)"
      (pointerleave)="releasePointer($event)"
      (lostpointercapture)="releasePointer($event)"
      (contextmenu)="$event.preventDefault()"
    >
      @if (desktop()) {
        <svg viewBox="0 0 34 18" aria-hidden="true">
          <rect x="1" y="1" width="32" height="16" rx="4" />
          <path d="M9 10v3h16v-3" />
        </svg>
      }
      {{ label }}
    </button>
    @if (hint(); as h) {
      <span class="sr-only" [id]="hintId">{{ h }}</span>
    }
  `,
  styles: `
    :host {
      display: flex;
      justify-content: center;
    }
    button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      min-height: var(--hold-height);
      min-width: var(--hold-min-width);
      padding: 0 28px;
      border: 0;
      border-radius: var(--radius-pill);
      background: var(--accent);
      color: var(--ink);
      font-size: var(--fs-hold);
      font-weight: 800;
      touch-action: none;
      user-select: none;
      -webkit-user-select: none;
      -webkit-touch-callout: none;
      animation: pulse var(--t-pulse);
      transition:
        transform var(--t-tap),
        background-color var(--t-tap);
    }
    .pressed {
      background: var(--accent-pressed);
      transform: scale(0.97);
      box-shadow: var(--hold-pressed-shadow);
      animation: none;
    }
    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
    svg {
      flex: none;
      width: 34px;
      height: 18px;
      fill: none;
      stroke: currentColor;
      stroke-width: 2;
      stroke-linecap: round;
    }
    @keyframes pulse {
      0%,
      100% {
        box-shadow: 0 0 0 0 var(--pulse-gold);
      }
      50% {
        box-shadow: 0 0 0 14px var(--pulse-gold-0);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      button:not(.pressed) {
        outline: 3px dashed var(--candle-gold);
        outline-offset: 4px;
      }
    }
  `,
  host: {
    '(document:keydown)': 'onKeyDown($event)',
    '(document:keyup)': 'onKeyUp($event)',
    '(window:blur)': 'releaseAll()',
    '(document:visibilitychange)': 'onVisibility()',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HoldButton {
  /** Shows the space-bar icon (desktop / no touch). */
  readonly desktop = input(false);
  /** Extra instruction read with the button (the desktop "Space" hint). */
  readonly hint = input<string | null>(null);
  readonly holding = output<boolean>();

  protected readonly hintId = `hold-hint-${++nextId}`;
  protected readonly label = TEXTS.ch2.protectFlame;
  private readonly document = inject(DOCUMENT);
  private readonly button = viewChild.required<ElementRef<HTMLButtonElement>>('button');
  /** Pointers (fingers) currently holding the button. */
  private readonly pointers = signal<ReadonlySet<number>>(new Set());
  private readonly byKey = signal(false);
  protected readonly pressed = computed(() => this.pointers().size > 0 || this.byKey());

  focus(): void {
    this.button().nativeElement.focus({ preventScroll: true });
  }

  protected onPointerDown(event: PointerEvent): void {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    event.preventDefault();
    try {
      (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    } catch {
      // The pointer is already gone: it still counts as a press until pointerup.
    }
    const id = event.pointerId;
    this.change(() => this.pointers.update((set) => new Set(set).add(id)));
  }

  protected releasePointer(event: PointerEvent): void {
    const id = event.pointerId;
    this.change(() =>
      this.pointers.update((set) => {
        if (!set.has(id)) return set;
        const next = new Set(set);
        next.delete(id);
        return next;
      }),
    );
  }

  protected onKeyDown(event: KeyboardEvent): void {
    if (!isSpace(event) || this.ignored(event)) return;
    // Space would also scroll the page or click the focused button.
    event.preventDefault();
    // A Space already held when the button appears only sends repeats: take the first one.
    if (event.repeat && this.byKey()) return;
    this.change(() => this.byKey.set(true));
  }

  protected onKeyUp(event: KeyboardEvent): void {
    if (!isSpace(event)) return;
    if (!this.ignored(event)) event.preventDefault();
    this.change(() => this.byKey.set(false));
  }

  protected onVisibility(): void {
    if (this.document.hidden) this.releaseAll();
  }

  protected releaseAll(): void {
    this.change(() => {
      this.pointers.set(new Set());
      this.byKey.set(false);
    });
  }

  /** Keys meant for the menu or its dialog are not "Chránit plamen". */
  private ignored(event: KeyboardEvent): boolean {
    if (event.altKey || event.ctrlKey || event.metaKey) return true;
    const target = event.target as HTMLElement | null;
    return !!target?.closest?.('app-menu, [role="dialog"], [role="alertdialog"]');
  }

  /** Applies a change to the press sources and emits `holding` if the result changed. */
  private change(fn: () => void): void {
    const before = this.pressed();
    fn();
    const after = this.pressed();
    if (after !== before) this.holding.emit(after);
  }
}

let nextId = 0;

function isSpace(event: KeyboardEvent): boolean {
  return event.code === 'Space' || event.key === ' ';
}
