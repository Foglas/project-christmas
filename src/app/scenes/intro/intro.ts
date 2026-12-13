import { ChangeDetectionStrategy, Component, inject, output } from '@angular/core';
import { GameStateService } from '../../game/game-state.service';
import { AutoFocus } from '../../shared/autofocus';
import { MuteButton } from '../../shared/hud/mute-button';
import { Snow } from '../../shared/snow/snow';
import { TEXTS } from '../../shared/texts';

/** Intro: a frosted window with falling snow, "Začít den", and the letter once read. */
@Component({
  selector: 'app-intro',
  imports: [Snow, MuteButton, AutoFocus],
  templateUrl: './intro.html',
  styleUrl: './intro.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Intro {
  protected readonly state = inject(GameStateService);
  protected readonly t = TEXTS.intro;

  /** "Začít den" was tapped (the app unlocks audio and starts loading). */
  readonly start = output<void>();
}
