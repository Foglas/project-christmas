import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TimeOfDay } from '../../game/game-state.service';
import { TEXTS } from '../texts';

const TIMES: readonly TimeOfDay[] = ['rano', 'odpoledne', 'vecer', 'noc'];

/** Day timeline (an indicator, not navigation): past parts ticked, current one gold. */
@Component({
  selector: 'app-timeline',
  template: `
    <nav [attr.aria-label]="t.timelineLabel">
      <ol>
        @for (time of times; track time; let i = $index) {
          <li [attr.aria-current]="i === index() ? 'step' : null" [class.done]="i < index()">
            @if (i < index()) {
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>
            }
            {{ t.timeline[time] }}
          </li>
        }
      </ol>
    </nav>
  `,
  styles: `
    ol {
      display: flex;
      gap: 2px;
      margin: 0;
      padding: var(--space-1);
      list-style: none;
      border-radius: var(--radius-pill);
      background: var(--surface-glass);
      box-shadow: var(--hud-ring);
      backdrop-filter: blur(8px);
      font-size: var(--fs-label);
      line-height: var(--lh-label);
      font-weight: var(--fw-label);
    }
    li {
      display: flex;
      align-items: center;
      gap: var(--space-1);
      padding: var(--space-2) 10px;
      color: var(--hud-muted);
      white-space: nowrap;
      transition:
        background-color var(--t-ui),
        color var(--t-ui);
    }
    [aria-current] {
      padding: var(--space-2) var(--space-3);
      border-radius: var(--radius-pill);
      background: var(--accent);
      color: var(--ink);
    }
    svg {
      width: 12px;
      height: 12px;
      fill: none;
      stroke: var(--prague-mint);
      stroke-width: 3;
      stroke-linecap: round;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Timeline {
  readonly current = input.required<TimeOfDay>();
  protected readonly t = TEXTS.hud;
  protected readonly times = TIMES;
  protected readonly index = computed(() => TIMES.indexOf(this.current()));
}
