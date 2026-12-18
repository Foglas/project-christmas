import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * The little bell at the start of the night: a swinging bell (still under reduced
 * motion) over the handwritten "Cink cink…".
 */
@Component({
  selector: 'app-ch4-bell',
  template: `
    <svg viewBox="0 0 70 80" aria-hidden="true">
      <g class="swing">
        <path class="line" d="M35 4v8" />
        <path
          class="body"
          d="M35 12c-16 0 -20 14 -20 30c0 10 -6 16 -10 20h60c-4 -4 -10 -10 -10 -20c0 -16 -4 -30 -20 -30z"
        />
        <path class="shade" d="M44 16c6 6 6 18 6 26c0 10 5 15 8 18h-10c-2 -4 -4 -10 -4 -18z" />
        <path class="line" d="M5 62h60" />
        <circle class="clapper" cx="35" cy="68" r="5" />
        <path class="shine" d="M18 20c-2 4 -3 10 -3 16" />
      </g>
      <path class="ring" d="M8 22q-6 8 0 16M62 22q6 8 0 16" />
    </svg>
    <p role="status">{{ caption() }}</p>
  `,
  styles: `
    :host {
      position: absolute;
      z-index: 3;
      left: 0;
      right: 0;
      top: calc(var(--bell-top) + env(safe-area-inset-top, 0px));
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-1);
      pointer-events: none;
      animation: fade-in var(--t-ui) both;
    }
    svg {
      width: 70px;
      height: 80px;
      overflow: visible;
    }
    p {
      font-family: var(--font-hand);
      font-size: var(--fs-hand-lg);
      line-height: var(--lh-hand-lg);
      font-weight: var(--fw-hand-lg);
      color: var(--gold-pale);
      text-shadow: var(--bell-caption-glow);
    }
    .swing {
      transform-box: fill-box;
      transform-origin: 50% 0;
      animation: swing 1s ease-in-out infinite alternate;
    }
    .line,
    .shine,
    .ring {
      fill: none;
      stroke-width: 3;
      stroke-linecap: round;
    }
    .line {
      stroke: var(--bell-shade);
    }
    .body {
      fill: var(--bell-body);
    }
    .shade {
      fill: var(--bell-shade);
      opacity: 0.6;
    }
    .clapper {
      fill: var(--bell-shade);
    }
    .shine {
      stroke: var(--bell-shine);
      opacity: 0.7;
    }
    .ring {
      stroke: var(--candle-gold);
    }
    @keyframes swing {
      from {
        transform: rotate(-14deg);
      }
      to {
        transform: rotate(14deg);
      }
    }
    @keyframes fade-in {
      from {
        opacity: 0;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .swing {
        animation: none;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Ch4Bell {
  readonly caption = input.required<string>();
}
