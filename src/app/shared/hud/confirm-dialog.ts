import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  ElementRef,
  afterNextRender,
  inject,
  output,
  viewChild,
} from '@angular/core';
import { TEXTS } from '../texts';

/**
 * "Opravdu začít celý den znovu?" A modal alert dialog: `Ne` is focused by
 * default, Tab is trapped between the two buttons, Esc and the scrim answer `Ne`.
 */
@Component({
  selector: 'app-confirm-dialog',
  template: `
    <div class="scrim" (click)="answer.emit(false)"></div>
    <div
      class="card"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-title"
      (keydown)="onKey($event)"
    >
      <div class="icon" aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <path d="M4 12a8 8 0 1 0 2.4-5.7" />
          <path d="M4 4v5h5" />
        </svg>
      </div>
      <h2 id="confirm-title">{{ t.restartConfirm }}</h2>
      <div class="actions">
        <button #yes type="button" class="yes" (click)="answer.emit(true)">{{ t.yes }}</button>
        <button #no type="button" class="no" (click)="answer.emit(false)">{{ t.no }}</button>
      </div>
    </div>
  `,
  styles: `
    :host {
      position: fixed;
      inset: 0;
      z-index: 40;
      display: grid;
      place-items: center;
      padding: var(--space-5);
    }
    .scrim {
      position: absolute;
      inset: 0;
      background: var(--scrim);
    }
    .card {
      position: relative;
      width: min(100%, 360px);
      padding: var(--space-6) var(--space-5) var(--space-5);
      border-radius: var(--radius-lg);
      background: var(--surface);
      color: var(--ink);
      box-shadow: var(--shadow-card);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-5);
      text-align: center;
      --focus-color: var(--focus-color-on-light);
      animation: pop var(--t-ui) both;
    }
    @keyframes pop {
      from {
        opacity: 0;
        transform: translateY(8px);
      }
    }
    .icon {
      display: grid;
      place-items: center;
      width: 56px;
      height: 56px;
      border-radius: var(--radius-pill);
      background: var(--morning-pink);
    }
    svg {
      width: 28px;
      height: 28px;
      fill: none;
      stroke: var(--berry-red);
      stroke-width: 2.2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    h2 {
      font-size: var(--fs-title);
      line-height: var(--lh-title);
      font-weight: var(--fw-title);
    }
    .actions {
      align-self: stretch;
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: var(--space-3);
    }
    button {
      min-height: 52px;
      border-radius: var(--radius-pill);
      font-size: var(--fs-body);
      font-weight: 800;
    }
    .yes {
      border: 2px solid var(--berry-red);
      background: transparent;
      color: var(--berry-red);
    }
    .no {
      border: 0;
      background: var(--accent);
      color: var(--ink);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmDialog {
  /** true = Ano (wipe), false = Ne. */
  readonly answer = output<boolean>();

  private readonly document = inject(DOCUMENT);
  protected readonly t = TEXTS.hud;
  private readonly yes = viewChild.required<ElementRef<HTMLButtonElement>>('yes');
  private readonly no = viewChild.required<ElementRef<HTMLButtonElement>>('no');

  constructor() {
    afterNextRender(() => this.no().nativeElement.focus());
  }

  protected onKey(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      this.answer.emit(false);
    } else if (event.key === 'Tab') {
      event.preventDefault();
      const target =
        this.document.activeElement === this.no().nativeElement ? this.yes() : this.no();
      target.nativeElement.focus();
    }
  }
}
