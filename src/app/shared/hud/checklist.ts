import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export interface ChecklistRow {
  label: string;
  done: boolean;
  /** Accessible row text, e.g. "talíře: hotovo". */
  aria: string;
}

/**
 * The 3a table checklist: a glass card under the timeline, two columns, an empty
 * circle that turns into a pine-green check; done rows are muted.
 */
@Component({
  selector: 'app-checklist',
  template: `
    <ul>
      @for (row of rows(); track row.label) {
        <li [class.done]="row.done" [attr.aria-label]="row.aria">
          <svg viewBox="0 0 20 20" aria-hidden="true">
            @if (row.done) {
              <circle class="fill" cx="10" cy="10" r="10" />
              <path d="M5.5 10.5l3 3l6 -7" />
            } @else {
              <circle class="ring" cx="10" cy="10" r="8.5" />
            }
          </svg>
          <span aria-hidden="true">{{ row.label }}</span>
        </li>
      }
    </ul>
  `,
  styles: `
    :host {
      display: block;
    }
    ul {
      display: inline-grid;
      grid-template-columns: repeat(2, minmax(0, auto));
      column-gap: var(--space-4);
      row-gap: var(--checklist-row-gap);
      margin: 0;
      padding: 10px 14px;
      list-style: none;
      border-radius: var(--radius-md);
      background: var(--surface-glass);
      box-shadow: var(--hud-ring);
      backdrop-filter: blur(8px);
    }
    li {
      display: flex;
      align-items: center;
      gap: 6px;
      color: var(--hud-text);
      font-size: var(--fs-small);
      line-height: var(--lh-small);
      font-weight: var(--fw-small-strong);
      white-space: nowrap;
      transition: color var(--t-ui);
    }
    .done {
      color: var(--hud-muted);
    }
    svg {
      flex: none;
      width: 20px;
      height: 20px;
    }
    .ring {
      fill: none;
      stroke: var(--hud-muted);
      stroke-width: 2;
    }
    .fill {
      fill: var(--pine-green);
    }
    path {
      fill: none;
      stroke: var(--snow);
      stroke-width: 2.4;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Checklist {
  readonly rows = input.required<readonly ChecklistRow[]>();
}
