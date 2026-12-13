import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AudioService } from '../../game/audio.service';
import { TEXTS } from '../texts';

/**
 * Round 44px sound toggle for the screens without the HUD menu (intro, album,
 * letter, fallback). Place it with a class on the host; it sits top right by default.
 */
@Component({
  selector: 'app-mute-button',
  template: `
    <button
      type="button"
      [attr.aria-label]="audio.muted() ? t.unmute : t.mute"
      [attr.aria-pressed]="audio.muted()"
      (click)="audio.toggleMute()"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 9v6h4l5 4V5L8 9z" />
        @if (audio.muted()) {
          <path d="M16 9l5 6M21 9l-5 6" />
        } @else {
          <path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12" />
        }
      </svg>
    </button>
  `,
  styles: `
    @use '../../../styles/mixins';

    :host {
      position: absolute;
      z-index: 5;
      top: calc(var(--space-5) + env(safe-area-inset-top, 0px));
      right: calc(var(--space-5) + env(safe-area-inset-right, 0px));
    }
    button {
      @include mixins.btn-glass-icon;
    }
    svg {
      width: 20px;
      height: 20px;
      fill: none;
      stroke: currentColor;
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MuteButton {
  protected readonly audio = inject(AudioService);
  protected readonly t = TEXTS.hud;
}
