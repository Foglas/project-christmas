import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Instruction or hint chip above the speech bubble. `strong`: the gold-edged exact hint.
 * `gust`: the solid gold wind warning (ch2).
 */
@Component({
  selector: 'app-hint-chip',
  template: `<p role="status" [class.strong]="strong()" [class.gust]="gust()">
    @if (strong()) {
      <span class="dot" aria-hidden="true"></span>
    }
    {{ text() }}
  </p>`,
  styles: `
    :host {
      display: block;
    }
    p {
      display: inline-block;
      padding: var(--space-2) 14px;
      border-radius: var(--radius-pill);
      background: var(--surface-glass);
      box-shadow: var(--hud-ring);
      backdrop-filter: blur(8px);
      color: var(--hud-text);
      font-size: var(--fs-small);
      line-height: var(--lh-small);
      font-weight: var(--fw-small-strong);
    }
    .strong {
      display: inline-flex;
      align-items: center;
      gap: var(--space-2);
      border: 2px solid var(--candle-gold);
      box-shadow: var(--glow);
    }
    .gust {
      background: var(--accent);
      box-shadow: none;
      color: var(--ink);
      font-size: var(--fs-chip-gust);
      font-weight: 800;
    }
    .dot {
      flex: none;
      width: 10px;
      height: 10px;
      border-radius: var(--radius-pill);
      background: var(--candle-gold);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HintChip {
  readonly text = input.required<string>();
  readonly strong = input(false);
  readonly gust = input(false);
}
