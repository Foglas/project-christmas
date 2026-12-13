import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import {
  PLACEHOLDER_POLAROID,
  Polaroid as PolaroidSrc,
  TimeOfDay,
} from '../../game/game-state.service';

/**
 * A polaroid: square photo, paper frame, handwritten caption. The figcaption names
 * the figure, so the photo itself is decorative (alt=""). A missing or placeholder
 * photo shows a drawn stand-in tinted for its time of day.
 * Width comes from `--polaroid-w` on the host (default 240px).
 */
@Component({
  selector: 'app-polaroid',
  template: `
    <figure [attr.data-time]="time()">
      @if (photo(); as src) {
        <img [src]="src" alt="" />
      } @else {
        <svg viewBox="0 0 216 216" aria-hidden="true">
          <rect class="bg" width="216" height="216" />
          <rect class="win" x="18" y="20" width="70" height="120" />
          <path class="frame" d="M53 20v120M18 80h70" />
          <rect class="floor" y="160" width="216" height="56" />
          <path class="tree" d="M140 40 L104 112 H124 L94 160 H186 L156 112 H176 Z" />
          <rect class="red" x="130" y="160" width="20" height="14" />
          <circle class="red" cx="128" cy="100" r="5" />
          <circle class="gold" cx="154" cy="128" r="5" />
          <circle class="gold" cx="118" cy="146" r="5" />
          <circle class="red" cx="164" cy="150" r="5" />
          <path class="gold" d="M140 26l4 9 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z" />
        </svg>
      }
      <figcaption>{{ caption() }}</figcaption>
    </figure>
  `,
  styles: `
    :host {
      display: block;
      width: var(--polaroid-w, 240px);
    }
    figure {
      padding: 5% 5% 0;
      background: var(--paper-polaroid);
      border-radius: var(--radius-polaroid);
      box-shadow: var(--shadow-card);
      color: var(--ink);
    }
    img,
    svg {
      display: block;
      width: 100%;
      aspect-ratio: 1;
      object-fit: cover;
    }
    figcaption {
      padding: var(--space-2) 0 var(--space-3);
      font-family: var(--font-hand);
      font-size: var(--polaroid-fs, var(--fs-hand));
      line-height: 1.3;
      font-weight: var(--fw-hand);
      text-align: center;
    }
    .bg {
      fill: var(--scene-photo);
    }
    .win {
      fill: var(--paper-letter);
      stroke: var(--wood-warm);
      stroke-width: 4;
    }
    .frame {
      stroke: var(--wood-warm);
      stroke-width: 3;
    }
    .floor {
      fill: var(--wood-warm);
    }
    .tree {
      fill: var(--pine-green);
    }
    .red {
      fill: var(--berry-red);
    }
    .gold {
      fill: var(--candle-gold);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Polaroid {
  readonly src = input<PolaroidSrc>(null);
  readonly caption = input.required<string>();
  readonly time = input<TimeOfDay | null>(null);

  protected readonly photo = computed(() => {
    const src = this.src();
    return src && src !== PLACEHOLDER_POLAROID ? src : null;
  });
}
