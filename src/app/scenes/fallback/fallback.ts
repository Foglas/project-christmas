import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { GameStateService } from '../../game/game-state.service';
import { AutoFocus } from '../../shared/autofocus';
import { MuteButton } from '../../shared/hud/mute-button';
import { TEXTS } from '../../shared/texts';

/** No WebGL (or the 3D failed): a 2D window scene with a button straight to the letter. */
@Component({
  selector: 'app-fallback',
  imports: [MuteButton, AutoFocus],
  templateUrl: './fallback.html',
  styleUrl: './fallback.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Fallback {
  protected readonly state = inject(GameStateService);
  protected readonly t = TEXTS.intro;
}
