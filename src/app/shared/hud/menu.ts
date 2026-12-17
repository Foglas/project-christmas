import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { AudioService } from '../../game/audio.service';
import { GameStateService } from '../../game/game-state.service';
import { TEXTS } from '../texts';
import { ConfirmDialog } from './confirm-dialog';

/**
 * HUD menu (top right): the sound toggle and "Začít znovu", which asks for
 * confirmation before the full wipe. Esc or a tap outside closes it.
 */
@Component({
  selector: 'app-menu',
  imports: [ConfirmDialog],
  templateUrl: './menu.html',
  styleUrl: './menu.scss',
  host: { '(document:keydown.escape)': 'onEscape()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Menu {
  protected readonly audio = inject(AudioService);
  private readonly state = inject(GameStateService);
  private readonly injector = inject(Injector);

  protected readonly t = TEXTS.hud;
  protected readonly open = signal(false);
  protected readonly confirming = signal(false);
  /** True while the menu or its restart confirmation is open (timed play pauses). */
  readonly busy = computed(() => this.open() || this.confirming());

  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  private readonly firstItem = viewChild<ElementRef<HTMLButtonElement>>('firstItem');

  protected toggle(): void {
    if (this.open()) {
      this.close();
      return;
    }
    this.open.set(true);
    afterNextRender(() => this.firstItem()?.nativeElement.focus(), { injector: this.injector });
  }

  protected close(returnFocus = false): void {
    this.open.set(false);
    if (returnFocus) this.trigger().nativeElement.focus();
  }

  protected askRestart(): void {
    this.open.set(false);
    this.confirming.set(true);
  }

  protected onAnswer(yes: boolean): void {
    this.confirming.set(false);
    if (yes) {
      this.state.wipeAll();
    } else {
      this.trigger().nativeElement.focus();
    }
  }

  protected onEscape(): void {
    if (this.open()) this.close(true);
  }
}
