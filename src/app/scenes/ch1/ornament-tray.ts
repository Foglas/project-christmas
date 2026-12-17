import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import { TEXTS } from '../../shared/texts';
import { Ch1State, TRAY, TrayItem, isUsed, starUnlocked } from './ch1-puzzle';
import { OrnamentIcon } from './ornament-icon';

export interface TrayPick {
  item: TrayItem;
  /** Where the pointer was (client px), or null for a keyboard press. */
  point: { x: number; y: number } | null;
}

type CellState = 'free' | 'held' | 'used' | 'locked' | 'ready';

/**
 * The ornament box as a HUD tray (5 columns on a phone, one row of 9 on desktop):
 * a used ornament leaves a dashed empty cell, the held one a dashed gold cell that
 * returns it when tapped again, and the star stays locked until 8 ornaments hang.
 */
@Component({
  selector: 'app-ornament-tray',
  imports: [OrnamentIcon],
  template: `
    <div class="tray" role="group" [attr.aria-label]="t.box">
      @for (cell of cells(); track cell.item) {
        @if (cell.state === 'used') {
          <span class="cell empty" aria-hidden="true"></span>
        } @else {
          <button
            type="button"
            class="cell"
            [class]="cell.state"
            [attr.aria-label]="t.ornaments[cell.item]"
            [attr.aria-pressed]="cell.state === 'held'"
            [attr.aria-disabled]="cell.state === 'locked' ? 'true' : null"
            (click)="onClick(cell.item, $event)"
          >
            @if (cell.state !== 'held') {
              <app-ornament-icon [kind]="cell.item" />
            }
          </button>
        }
      }
    </div>
  `,
  styleUrl: './ornament-tray.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrnamentTray {
  readonly state = input.required<Ch1State>();
  readonly pick = output<TrayPick>();

  protected readonly t = TEXTS.ch1;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected readonly cells = computed(() => {
    const s = this.state();
    const unlocked = starUnlocked(s);
    return TRAY.map((item) => {
      let state: CellState = 'free';
      if (isUsed(s, item)) state = 'used';
      else if (s.held === item) state = 'held';
      else if (item === 'star') state = unlocked ? 'ready' : 'locked';
      return { item, state };
    });
  });

  /** Focuses the first cell she can pick (after a placement, or on entry). */
  focusFirst(): void {
    const cells = [...this.host.querySelectorAll<HTMLButtonElement>('button.cell')];
    const target = cells.find((b) => !b.classList.contains('locked')) ?? cells[0];
    target?.focus();
  }

  /** Focuses one item's cell (after Escape returns it from a slot). */
  focusItem(item: TrayItem): void {
    const label = this.t.ornaments[item];
    const cells = [...this.host.querySelectorAll<HTMLButtonElement>('button.cell')];
    (cells.find((b) => b.getAttribute('aria-label') === label) ?? cells[0])?.focus();
  }

  protected onClick(item: TrayItem, event: MouseEvent): void {
    // detail = 0: a keyboard "click" (Enter/Space) has no pointer position.
    const point = event.detail > 0 ? { x: event.clientX, y: event.clientY } : null;
    this.pick.emit({ item, point });
  }
}
