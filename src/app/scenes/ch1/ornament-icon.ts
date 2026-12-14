import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TrayItem } from './ch1-puzzle';

/**
 * Flat 2D drawing of an ornament (tray cells, the ornament in hand), from the ch1
 * design artifact. Decorative: the button around it carries the Czech name.
 */
@Component({
  selector: 'app-ornament-icon',
  template: `
    <svg viewBox="-14 -14 28 28" aria-hidden="true">
      @switch (kind()) {
        @case ('red') {
          <rect class="cap" x="-2.5" y="-12.5" width="5" height="3.5" rx="1" />
          <circle class="red" r="9" />
          <path class="red-shade" d="M3 -8 A9 9 0 0 1 3 8 A11 11 0 0 0 3 -8Z" />
          <circle class="shine" cx="-3.2" cy="-3.4" r="2.2" />
        }
        @case ('gold') {
          <rect class="cap" x="-2.5" y="-12.5" width="5" height="3.5" rx="1" />
          <circle class="gold" r="9" />
          <path class="gold-shade" d="M3 -8 A9 9 0 0 1 3 8 A11 11 0 0 0 3 -8Z" />
          <circle class="shine" cx="-3.2" cy="-3.4" r="2.2" />
        }
        @case ('heart') {
          <path
            class="ginger"
            d="M0 9 C-11 1 -10 -9 -4.5 -9 C-2 -9 0 -7 0 -5 C0 -7 2 -9 4.5 -9 C10 -9 11 1 0 9Z"
          />
          <path
            class="icing"
            d="M0 6 C-8 0 -7.4 -6.6 -4 -6.6 C-2 -6.6 0 -5 0 -3 C0 -5 2 -6.6 4 -6.6 C7.4 -6.6 8 0 0 6Z"
          />
        }
        @case ('straw') {
          <path class="straw" d="M0 -10V10M-10 0H10M-7 -7L7 7M-7 7L7 -7" />
          <circle class="red" r="2.4" />
        }
        @case ('bird') {
          <ellipse class="glass" cx="-1" cy="1" rx="8" ry="5.5" />
          <polygon class="glass-shade" points="6,0 12,-5 11,3" />
          <circle class="glass" cx="-6" cy="-2" r="4" />
          <polygon class="gold" points="-10,-2.5 -13,-1 -10,0" />
          <circle class="ink" cx="-6.5" cy="-2.8" r=".9" />
          <path class="wing" d="M-3 0 Q1 -4 5 0" />
        }
        @case ('cane') {
          <path class="cane-white" d="M3 11V-4 A5 5 0 0 0 -7 -4" />
          <path class="cane-red" d="M3 11V-4 A5 5 0 0 0 -7 -4" />
        }
        @case ('cone') {
          <ellipse class="cone" cy="1" rx="6.5" ry="10" />
          <path
            class="cone-lines"
            d="M-6 -3 Q0 0 6 -3 M-6.4 2 Q0 5 6.4 2 M-5 7 Q0 9.5 5 7 M-4 -7.5 Q0 -5 4 -7.5"
          />
          <rect class="cone-shade" x="-1.5" y="-12" width="3" height="3" />
        }
        @case ('bell') {
          <path
            class="gold"
            d="M-9 6 C-8 4 -7 2 -7 -2 C-7 -7 -4 -9.5 0 -9.5 C4 -9.5 7 -7 7 -2 C7 2 8 4 9 6Z"
          />
          <path class="gold-shade" d="M2 -9 C6 -8 7 -5 7 -2 C7 2 8 4 9 6H4Z" />
          <circle class="red" cy="8.4" r="2.4" />
          <rect class="red" x="-1.5" y="-12.5" width="3" height="3" rx="1" />
        }
        @case ('star') {
          <path
            class="gold star-edge"
            d="M0 -12 L3.5 -4 L12 -3.6 L5.5 2 L7.5 10.5 L0 6 L-7.5 10.5 L-5.5 2 L-12 -3.6 L-3.5 -4Z"
          />
          <path class="star-light" d="M0 -12 L3.5 -4 L12 -3.6 L5.5 2 L0 0Z" />
        }
      }
    </svg>
  `,
  styles: `
    :host {
      display: block;
      width: var(--icon-size, 38px);
      height: var(--icon-size, 38px);
    }
    svg {
      width: 100%;
      height: 100%;
      overflow: visible;
    }
    .red {
      fill: var(--berry-red);
    }
    .red-shade {
      fill: var(--orn-red-shade);
      opacity: 0.6;
    }
    .gold {
      fill: var(--candle-gold);
    }
    .gold-shade {
      fill: var(--orn-gold-shade);
      opacity: 0.6;
    }
    .cap {
      fill: var(--orn-cap);
    }
    .shine {
      fill: var(--paper-polaroid);
      opacity: 0.75;
    }
    .ginger {
      fill: var(--orn-gingerbread);
    }
    .icing {
      fill: none;
      stroke: var(--paper-letter);
      stroke-width: 1.2;
      stroke-dasharray: 2 1.6;
    }
    .straw {
      fill: none;
      stroke: var(--orn-straw);
      stroke-width: 2.2;
      stroke-linecap: round;
    }
    .glass {
      fill: var(--orn-glass);
    }
    .glass-shade {
      fill: var(--orn-glass-shade);
    }
    .ink {
      fill: var(--ink);
    }
    .wing {
      fill: none;
      stroke: var(--paper-polaroid);
      stroke-width: 1.2;
      opacity: 0.8;
    }
    .cane-white,
    .cane-red {
      fill: none;
      stroke-width: 4.4;
    }
    .cane-white {
      stroke: var(--snow);
      stroke-linecap: round;
    }
    .cane-red {
      stroke: var(--berry-red);
      stroke-dasharray: 2.4 2.6;
    }
    .cone {
      fill: var(--orn-cone);
    }
    .cone-shade {
      fill: var(--orn-cone-shade);
    }
    .cone-lines {
      fill: none;
      stroke: var(--orn-cone-shade);
      stroke-width: 1.3;
    }
    .star-edge {
      stroke: var(--orn-gold-shade);
      stroke-width: 1.2;
      stroke-linejoin: round;
    }
    .star-light {
      fill: var(--gold-pale);
      opacity: 0.7;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrnamentIcon {
  readonly kind = input.required<TrayItem>();
}
