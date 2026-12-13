import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { GameStateService } from '../../game/game-state.service';
import { REWARD_URL } from '../../shared/config';
import { AutoFocus } from '../../shared/autofocus';
import { MuteButton } from '../../shared/hud/mute-button';
import { Snow } from '../../shared/snow/snow';
import { TEXTS } from '../../shared/texts';

/** The reward: the letter on deckled paper with a wax seal, and the link to her website. */
@Component({
  selector: 'app-letter',
  imports: [Snow, MuteButton, AutoFocus],
  templateUrl: './letter.html',
  styleUrl: './letter.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Letter {
  protected readonly state = inject(GameStateService);
  protected readonly t = TEXTS.letter;
  protected readonly rewardUrl = REWARD_URL;
  /** The letter text split into paragraphs at blank lines. */
  protected readonly paragraphs = TEXTS.letter.body
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}
