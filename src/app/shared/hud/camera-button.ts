import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { TEXTS } from '../texts';

/** Flash: 80 ms in + 420 ms out (a 30% brighten under reduced motion). */
const FLASH_MS = 500;

/** HUD camera button. Pulses while a photo is wanted; a tap emits `shoot` and flashes. */
@Component({
  selector: 'app-camera-button',
  template: `
    <button
      #button
      type="button"
      [class.pulse]="pulse()"
      [attr.aria-label]="label"
      (click)="onClick()"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
        <circle cx="12" cy="13" r="3.5" />
      </svg>
    </button>
    @if (flashing()) {
      <div class="flash motion-fade" aria-hidden="true"></div>
    }
  `,
  styles: `
    button {
      display: grid;
      place-items: center;
      width: 64px;
      height: 64px;
      border: 0;
      border-radius: var(--radius-pill);
      background: var(--surface);
      color: var(--ink);
      box-shadow: var(--shadow-bubble);
      transition: transform var(--t-tap);
      &:active {
        transform: scale(0.94);
      }
    }
    svg {
      width: 30px;
      height: 30px;
      fill: none;
      stroke: currentColor;
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .pulse {
      animation: pulse var(--t-pulse);
    }
    @keyframes pulse {
      0%,
      100% {
        box-shadow: 0 0 0 0 var(--pulse-red);
      }
      50% {
        box-shadow: 0 0 0 14px var(--pulse-red-0);
      }
    }
    .flash {
      position: fixed;
      inset: 0;
      z-index: 50;
      background: var(--snow);
      pointer-events: none;
      opacity: 0;
      animation: flash 500ms linear both;
    }
    @keyframes flash {
      0% {
        opacity: 0;
        animation-timing-function: ease-out;
      }
      16% {
        opacity: 1;
        animation-timing-function: ease-in;
      }
      100% {
        opacity: 0;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .pulse {
        outline: 3px dashed var(--focus-color);
        outline-offset: 4px;
      }
      .flash {
        animation: soft-flash 300ms ease-out both;
      }
      @keyframes soft-flash {
        30% {
          opacity: 0.3;
        }
        100% {
          opacity: 0;
        }
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CameraButton {
  readonly pulse = input(false);
  readonly shoot = output<void>();

  protected readonly label = TEXTS.hud.camera;
  protected readonly flashing = signal(false);
  private timer: ReturnType<typeof setTimeout> | undefined;
  private readonly button = viewChild.required<ElementRef<HTMLButtonElement>>('button');

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  /** Moves keyboard focus to the button (after a scene change). */
  focus(): void {
    this.button().nativeElement.focus();
  }

  protected onClick(): void {
    this.shoot.emit();
    clearTimeout(this.timer);
    this.flashing.set(true);
    this.timer = setTimeout(() => this.flashing.set(false), FLASH_MS);
  }
}
