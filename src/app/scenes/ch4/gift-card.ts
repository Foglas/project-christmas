import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  input,
  output,
  viewChild,
} from '@angular/core';
import { Gift, TEXTS } from '../../shared/texts';

/**
 * The card of an unwrapped gift over the dimmed scene: the picture (4:3), the gift in
 * handwriting, and a round gold arrow (icon only, "Pokračovat") back under the tree.
 */
@Component({
  selector: 'app-gift-card',
  template: `
    <section class="motion-fade" role="dialog" [attr.aria-label]="label()">
      <img [src]="gift().image" [alt]="gift().imageAlt" width="800" height="600" />
      <p>{{ gift().text }}</p>
      <button #nextBtn type="button" [attr.aria-label]="nextLabel" (click)="next.emit()">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6l-6 6" /></svg>
      </button>
    </section>
  `,
  styles: `
    section {
      position: absolute;
      z-index: 5;
      top: calc(var(--gift-card-top) + env(safe-area-inset-top, 0px));
      left: 50%;
      width: min(var(--gift-card-max), calc(100% - 2 * var(--gift-card-inset)));
      transform: translateX(-50%);
      display: flex;
      flex-direction: column;
      gap: var(--gift-card-gap);
      padding: var(--gift-card-pad);
      border-radius: var(--radius-md);
      background: var(--paper-polaroid);
      box-shadow: var(--shadow-card);
      color: var(--ink);
      --focus-color: var(--focus-color-on-light);
      animation: fade-in var(--t-ui) both;
    }
    img {
      display: block;
      width: 100%;
      height: auto;
      aspect-ratio: 4 / 3;
      object-fit: cover;
      border-radius: var(--radius-sm);
    }
    p {
      font-family: var(--font-hand);
      font-size: var(--fs-hand-card);
      line-height: var(--lh-hand-card);
      font-weight: var(--fw-hand-lg);
      text-align: center;
    }
    button {
      align-self: center;
      display: grid;
      place-items: center;
      width: var(--gift-next-size);
      height: var(--gift-next-size);
      border: 0;
      border-radius: var(--radius-pill);
      background: var(--accent);
      color: var(--ink);
      box-shadow: var(--glow);
      transition: transform var(--t-tap);
    }
    button:active {
      background: var(--accent-pressed);
      transform: scale(0.94);
    }
    svg {
      width: var(--gift-next-icon);
      height: var(--gift-next-icon);
      fill: none;
      stroke: currentColor;
      stroke-width: 2.6;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    @keyframes fade-in {
      from {
        opacity: 0;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GiftCard {
  readonly gift = input.required<Gift>();
  /** "Dárek 1" / "Dárek 2": names the dialog. */
  readonly label = input.required<string>();
  readonly next = output<void>();

  protected readonly nextLabel = TEXTS.ch4.next;
  private readonly nextBtn = viewChild.required<ElementRef<HTMLButtonElement>>('nextBtn');

  /** Moves keyboard focus to the arrow (when the card opens). */
  focus(): void {
    this.nextBtn().nativeElement.focus({ preventScroll: true });
  }
}
