import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { GIFT_COUNT } from '../../game/game-state.service';
import { TEXTS } from '../../shared/texts';

/** Each gift's paper and ribbon, as the 3D gifts under the tree. */
const ICONS = [
  { paper: 'var(--berry-red)', ribbon: 'var(--candle-gold)' },
  { paper: 'var(--pine-green)', ribbon: 'var(--snow)' },
  { paper: 'var(--prague-ochre)', ribbon: 'var(--berry-red)' },
] as const;

/**
 * The ch4 HUD marker under the timeline: three small gifts; opened ones are dimmed
 * with a green check. One image for assistive tech: "Dárky: n ze 3 rozbaleno".
 */
@Component({
  selector: 'app-gift-progress',
  template: `
    <div role="img" [attr.aria-label]="label()">
      @for (g of gifts(); track $index) {
        <span [class.done]="g.done">
          <svg viewBox="0 0 18 18" aria-hidden="true">
            <rect x="2" y="6" width="14" height="10" rx="1.5" [style.fill]="g.paper" />
            <rect x="1" y="4" width="16" height="4" rx="1" [style.fill]="g.paper" />
            <rect x="8" y="4" width="2.4" height="12" [style.fill]="g.ribbon" />
          </svg>
          @if (g.done) {
            <svg class="check" viewBox="0 0 12 12" aria-hidden="true">
              <circle cx="6" cy="6" r="6" />
              <path d="M3 6.2l2 2l4 -4.4" />
            </svg>
          }
        </span>
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
    }
    div {
      display: inline-flex;
      gap: var(--space-1);
      padding: var(--space-1) var(--space-2);
      border-radius: var(--radius-pill);
      background: var(--surface-glass);
      box-shadow: var(--hud-ring);
      backdrop-filter: blur(8px);
    }
    span {
      position: relative;
      display: grid;
      place-items: center;
      width: var(--gift-icon-cell);
      height: var(--gift-icon-cell);
      transition: opacity var(--t-ui);
    }
    .done {
      opacity: var(--gift-done-opacity);
    }
    svg {
      width: var(--gift-icon);
      height: var(--gift-icon);
    }
    .check {
      position: absolute;
      right: var(--gift-check-offset);
      bottom: var(--gift-check-offset);
      width: var(--gift-check);
      height: var(--gift-check);
    }
    .check circle {
      fill: var(--pine-green);
    }
    .check path {
      fill: none;
      stroke: var(--snow);
      stroke-width: 1.8;
      stroke-linecap: round;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GiftProgress {
  /** Gifts opened so far (0–3). */
  readonly opened = input.required<number>();

  protected readonly label = computed(() => TEXTS.ch4.progress(this.opened()));
  protected readonly gifts = computed(() =>
    ICONS.slice(0, GIFT_COUNT).map((icon, i) => ({ ...icon, done: i < this.opened() })),
  );
}
