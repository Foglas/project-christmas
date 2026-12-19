import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  input,
  output,
  viewChild,
} from '@angular/core';
import { Gift, TEXTS } from '../../shared/texts';

/** A small heart (12 × 10.6 units), used on the film strip and the stamp. */
const HEART = 'M0 3.2C0-1 5.6-1.6 6 2.4C6.4-1.6 12-1 12 3.2C12 7 6 10.6 6 10.6S0 7 0 3.2Z';

/** Film strip (viewBox 296 × 52): sprocket hole x positions and the three frames. */
const FILM_HOLES = Array.from({ length: 21 }, (_, i) => 6 + i * 14);
const FILM_FRAMES = [
  { x: 8, hearts: [{ dx: 38, tone: '--candle-gold' }] },
  {
    x: 104,
    hearts: [
      { dx: 30, tone: '--berry-red' },
      { dx: 46, tone: '--candle-gold' },
    ],
  },
  { x: 200, hearts: [{ dx: 38, tone: '--prague-salmon' }] },
] as const;

/** Clapperboard stripes: on the arm and on the top edge of the slate. */
const CLAPPER_ARM = [0, 1, 2, 3].map((i) => `M${16 + i * 16} 14l10 0l-6 16l-10 0z`);
const CLAPPER_SLATE = [0, 1, 2, 3, 4].map((i) => `M${8 + i * 16} 34h10l-6 10h-10z`);
/** Reel holes around the hub (centre 92, 58). */
const REEL_HOLES = [
  [102, 58],
  [92, 68],
  [82, 58],
  [92, 48],
] as const;

/** Barcode bars: widths with 2-unit gaps. */
const BAR_WIDTHS = [2, 1, 3, 1, 1, 2, 1, 3, 2, 1, 1, 2, 3, 1, 2, 1, 1, 3, 1, 2];
const BARCODE = BAR_WIDTHS.reduce<{ x: number; w: number }[]>((bars, w) => {
  const last = bars.at(-1);
  bars.push({ x: last ? last.x + last.w + 2 : 0, w });
  return bars;
}, []);
const BARCODE_W = BARCODE.at(-1)!.x + BARCODE.at(-1)!.w + 2;

/**
 * The card of an unwrapped gift over the dimmed scene: a drawn paper voucher (gold foil frame,
 * artwork, label, title) with a perforated stub (small print), and a round gold arrow
 * (icon only, "Pokračovat") below it, back under the tree.
 */
@Component({
  selector: 'app-gift-card',
  template: `
    <section class="motion-fade" role="dialog" [attr.aria-label]="label()">
      <div class="voucher" [class]="gift().kind">
        <div class="main">
          @if (gift().kind === 'hugs') {
            <svg
              class="film"
              viewBox="0 0 296 52"
              preserveAspectRatio="none"
              role="img"
              [attr.aria-label]="gift().imageAlt"
            >
              <rect style="fill: var(--voucher-film)" width="296" height="52" />
              @for (x of filmHoles; track x) {
                <rect
                  style="fill: var(--voucher-paper)"
                  [attr.x]="x"
                  y="4"
                  width="7"
                  height="6"
                  rx="1.5"
                />
                <rect
                  style="fill: var(--voucher-paper)"
                  [attr.x]="x"
                  y="42"
                  width="7"
                  height="6"
                  rx="1.5"
                />
              }
              @for (frame of filmFrames; track frame.x) {
                <rect
                  style="fill: var(--voucher-film-frame)"
                  [attr.x]="frame.x"
                  y="14"
                  width="88"
                  height="24"
                  rx="2"
                />
                @for (h of frame.hearts; track h.dx) {
                  <path
                    [style.fill]="'var(' + h.tone + ')'"
                    [attr.d]="heart"
                    [attr.transform]="'translate(' + (frame.x + h.dx) + ' 20.5)'"
                  />
                }
              }
            </svg>
            <p class="label">{{ gift().label }}</p>
            <h2 class="title">
              <span class="num">{{ gift().titleLines[0] }}</span>{{ ' '
              }}<span>{{ gift().titleLines[1] }}</span>
            </h2>
          } @else {
            <div class="label-row">
              <span class="rule" aria-hidden="true"></span>
              <p class="label">{{ gift().label }}</p>
              <span class="rule" aria-hidden="true"></span>
            </div>
            <svg
              class="clapper"
              viewBox="0 0 112 88"
              role="img"
              [attr.aria-label]="gift().imageAlt"
            >
              <g transform="rotate(-8 20 30)">
                <rect
                  style="fill: var(--voucher-film)"
                  x="8"
                  y="14"
                  width="78"
                  height="16"
                  rx="2"
                />
                @for (d of clapperArm; track d) {
                  <path style="fill: var(--snow)" [attr.d]="d" />
                }
              </g>
              <rect style="fill: var(--voucher-film)" x="8" y="34" width="78" height="48" rx="3" />
              @for (d of clapperSlate; track d) {
                <path style="fill: var(--snow)" [attr.d]="d" />
              }
              <rect style="fill: var(--candle-gold)" x="16" y="52" width="40" height="4" rx="2" />
              <rect style="fill: var(--text-muted)" x="16" y="62" width="58" height="4" rx="2" />
              <rect style="fill: var(--text-muted)" x="16" y="72" width="30" height="4" rx="2" />
              <circle style="fill: var(--berry-red)" cx="92" cy="58" r="18" />
              <circle style="fill: var(--voucher-paper)" cx="92" cy="58" r="4" />
              @for (p of reelHoles; track $index) {
                <circle
                  style="fill: var(--voucher-paper)"
                  [attr.cx]="p[0]"
                  [attr.cy]="p[1]"
                  r="4.2"
                />
              }
            </svg>
            <h2 class="title">
              <span>{{ gift().titleLines[0] }}</span>{{ ' '
              }}<span class="accent">{{ gift().titleLines[1] }}</span>
            </h2>
          }
        </div>
        <div class="stub">
          <div class="print">
            <p class="print-1">{{ gift().smallPrint[0] }}</p>
            <p class="print-2">{{ gift().smallPrint[1] }}</p>
          </div>
          @if (gift().kind === 'hugs') {
            <svg class="stamp" viewBox="0 0 56 56" aria-hidden="true">
              <circle cx="28" cy="28" r="25" stroke-width="2" stroke-dasharray="3 3" />
              <circle cx="28" cy="28" r="19" stroke-width="1.5" />
              <path
                style="fill: var(--berry-red)"
                [attr.d]="heart"
                stroke="none"
                transform="translate(19 23) scale(1.5)"
              />
            </svg>
          } @else {
            <svg
              class="barcode"
              [attr.width]="barcodeW"
              [attr.viewBox]="'0 0 ' + barcodeW + ' 44'"
              aria-hidden="true"
            >
              @for (bar of barcode; track bar.x) {
                <rect
                  style="fill: var(--snow)"
                  [attr.x]="bar.x"
                  y="0"
                  [attr.width]="bar.w"
                  height="44"
                />
              }
            </svg>
          }
        </div>
      </div>
      <button #nextBtn type="button" [attr.aria-label]="nextLabel" (click)="next.emit()">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.6"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M5 12h14M13 6l6 6l-6 6" />
        </svg>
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
      align-items: center;
      gap: var(--voucher-arrow-gap);
      color: var(--ink);
      animation: lift var(--t-ui) both;
    }
    .voucher {
      width: 100%;
      filter: var(--voucher-shadow);
    }

    /* Paper blocks. The notches are punched out with a mask (two half-width radial
       gradients), so the drop-shadow on the wrapper follows them. */
    .main,
    .stub {
      --notch-mask:
        radial-gradient(
            circle at 0 var(--notch-y),
            transparent var(--voucher-notch),
            black calc(var(--voucher-notch) + 0.5px)
          )
          left / 51% 100% no-repeat,
        radial-gradient(
            circle at 100% var(--notch-y),
            transparent var(--voucher-notch),
            black calc(var(--voucher-notch) + 0.5px)
          )
          right / 51% 100% no-repeat;
      -webkit-mask: var(--notch-mask);
      mask: var(--notch-mask);
      background: var(--voucher-paper);
    }
    .main {
      --notch-y: 100%;
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--voucher-gap);
      border-radius: var(--voucher-radius) var(--voucher-radius) 0 0;
      text-align: center;
    }
    .main::before {
      content: '';
      position: absolute;
      inset: var(--voucher-foil-inset);
      border: var(--voucher-foil-width) solid var(--voucher-foil);
      border-bottom: 0;
      border-radius: var(--voucher-foil-radius) var(--voucher-foil-radius) 0 0;
      pointer-events: none;
    }
    .hugs .main {
      padding: var(--voucher-pad-hugs);
    }
    .cinema .main {
      padding: var(--voucher-pad-cinema);
    }
    .stub {
      --notch-y: 0;
      display: flex;
      align-items: center;
      gap: var(--voucher-stub-gap);
      padding: var(--voucher-stub-pad);
      border-top: var(--voucher-perf-width) dashed var(--voucher-perf);
      border-radius: 0 0 var(--voucher-radius) var(--voucher-radius);
    }
    .cinema .stub {
      background: var(--voucher-stub-berry);
      border-top-color: var(--voucher-perf-on-berry);
    }

    /* Text */
    .label {
      position: relative;
      font-size: var(--fs-label);
      line-height: var(--lh-label);
      font-weight: var(--fw-label);
      letter-spacing: var(--voucher-label-tracking);
      text-transform: uppercase;
      color: var(--berry-red);
    }
    .hugs .label {
      padding-top: var(--space-1);
    }
    .label-row {
      display: flex;
      align-items: center;
      gap: var(--voucher-gap);
    }
    .rule {
      width: var(--voucher-rule);
      height: var(--voucher-foil-width);
      background: var(--voucher-foil);
    }
    .title {
      display: flex;
      flex-direction: column;
      align-items: center;
      font-family: var(--font-hand);
      font-weight: var(--fw-voucher);
      font-size: var(--fs-voucher-title);
      line-height: var(--lh-voucher-title);
      color: var(--ink);
    }
    .cinema .title {
      font-size: var(--fs-voucher-title-lg);
    }
    .num {
      font-size: var(--fs-voucher-num);
      line-height: var(--lh-voucher-num);
      color: var(--berry-red);
      white-space: nowrap;
    }
    .accent {
      color: var(--berry-red);
    }
    .print {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: var(--voucher-print-gap);
      font-weight: var(--fw-small-strong);
    }
    .print-1 {
      font-size: var(--fs-voucher-print);
      line-height: var(--lh-voucher-print);
      color: var(--ink);
    }
    .print-2 {
      font-size: var(--fs-label);
      line-height: var(--lh-label);
      color: var(--voucher-muted);
    }
    .cinema .print-1 {
      color: var(--snow);
    }
    .cinema .print-2 {
      color: var(--voucher-print-on-berry);
    }

    /* Artwork */
    .film {
      position: relative;
      width: 100%;
      height: var(--voucher-film-h);
      border-radius: var(--voucher-film-radius);
    }
    .clapper {
      position: relative;
      width: var(--voucher-clapper-w);
      height: var(--voucher-clapper-h);
    }
    .stamp {
      flex: none;
      width: var(--voucher-stamp);
      height: var(--voucher-stamp);
      transform: rotate(-10deg);
      fill: none;
      stroke: var(--voucher-foil);
    }
    .barcode {
      flex: none;
      height: var(--voucher-barcode-h);
      opacity: var(--voucher-barcode-opacity);
    }

    /* The arrow sits on the dimmed scene: gold focus ring. */
    button {
      flex: none;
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
    button:focus-visible {
      outline-offset: var(--gift-next-focus-offset);
    }
    button:active {
      background: var(--accent-pressed);
      transform: scale(0.94);
    }
    button svg {
      width: var(--gift-next-icon);
      height: var(--gift-next-icon);
    }

    @keyframes lift {
      from {
        opacity: 0;
        transform: translate(-50%, var(--voucher-lift));
      }
    }
    @keyframes fade-in {
      from {
        opacity: 0;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      section {
        animation-name: fade-in;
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
  protected readonly heart = HEART;
  protected readonly filmHoles = FILM_HOLES;
  protected readonly filmFrames = FILM_FRAMES;
  protected readonly clapperArm = CLAPPER_ARM;
  protected readonly clapperSlate = CLAPPER_SLATE;
  protected readonly reelHoles = REEL_HOLES;
  protected readonly barcode = BARCODE;
  protected readonly barcodeW = BARCODE_W;
  private readonly nextBtn = viewChild.required<ElementRef<HTMLButtonElement>>('nextBtn');

  /** Moves keyboard focus to the arrow (when the card opens). */
  focus(): void {
    this.nextBtn().nativeElement.focus({ preventScroll: true });
  }
}
