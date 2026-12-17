import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { TEXTS } from '../texts';

/** How long the gold glow shows after the lives refill. */
export const REFILL_GLOW_MS = 1500;

/**
 * Lives HUD (ch2): three small flames under the timeline. A lost life is an outlined
 * flame; a refill (the light taken, or Kuba relighting her lantern) glows gold.
 */
@Component({
  selector: 'app-lives',
  template: `
    <div role="img" [attr.aria-label]="label()" [class.refill]="glow()">
      @for (i of slots; track i) {
        <svg viewBox="0 0 24 24" aria-hidden="true" [class.on]="i < lives()">
          <path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-7 1 2 2 3 3 3 0-3-1-5 0-8z" />
        </svg>
      }
    </div>
  `,
  styles: `
    div {
      display: flex;
      gap: var(--space-1);
      padding: var(--space-2) var(--space-3);
      border-radius: var(--radius-pill);
      background: var(--surface-glass);
      box-shadow: var(--hud-ring);
      backdrop-filter: blur(8px);
      transition: box-shadow var(--t-ui);
    }
    .refill {
      box-shadow: var(--hud-ring), var(--glow);
    }
    svg {
      width: 22px;
      height: 22px;
      fill: none;
      stroke: var(--flame-off);
      stroke-width: 2;
    }
    .on {
      fill: var(--candle-gold);
      stroke: none;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Lives {
  readonly lives = input.required<number>();
  /** Turns the gold glow on regardless of a refill (e.g. the first light). */
  readonly glowing = input(false);

  protected readonly slots = [0, 1, 2];
  protected readonly label = computed(() => TEXTS.ch2.lives(this.lives()));
  private readonly refilled = signal(false);
  protected readonly glow = computed(() => this.glowing() || this.refilled());

  constructor() {
    let previous: number | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    effect(() => {
      const n = this.lives();
      untracked(() => {
        if (previous !== null && n > previous) {
          clearTimeout(timer);
          this.refilled.set(true);
          timer = setTimeout(() => this.refilled.set(false), REFILL_GLOW_MS);
        }
        previous = n;
      });
    });
    inject(DestroyRef).onDestroy(() => clearTimeout(timer));
  }
}
