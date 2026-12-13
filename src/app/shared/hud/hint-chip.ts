import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Instruction or hint chip above the speech bubble. */
@Component({
  selector: 'app-hint-chip',
  template: `<p role="status">{{ text() }}</p>`,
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
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HintChip {
  readonly text = input.required<string>();
}
