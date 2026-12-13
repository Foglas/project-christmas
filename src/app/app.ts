import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { AudioService } from './game/audio.service';
import { GameStateService, PlayChapter, isPlayChapter } from './game/game-state.service';
import { isWebGLAvailable } from './game/webgl';
import { Album } from './reward/album/album';
import { Letter } from './reward/letter/letter';
import { Fallback } from './scenes/fallback/fallback';
import { Intro } from './scenes/intro/intro';
import { Loading } from './scenes/loading/loading';
import { Stub } from './scenes/stub/stub';
import { DEV_STUBS } from './shared/config';

export type Screen = 'intro' | 'loading' | 'fallback' | 'chapter' | 'album' | 'letter';

/** `?no3d` simulates a device without WebGL while the dev stubs are on. */
function webglAvailable(doc: Document): boolean {
  const forcedOff = DEV_STUBS && new URLSearchParams(doc.location?.search).has('no3d');
  return !forcedOff && isWebGLAvailable(doc);
}

/**
 * Game root: picks the screen from the game state (no router). Playable chapters
 * go through the loading screen, or the 2D fallback when WebGL is missing.
 */
@Component({
  selector: 'app-root',
  imports: [Intro, Loading, Fallback, Stub, Album, Letter],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  host: { '[attr.data-time]': 'dataTime()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  private readonly document = inject(DOCUMENT);
  private readonly audio = inject(AudioService);
  protected readonly state = inject(GameStateService);

  private readonly webgl = webglAvailable(this.document);
  /** True while the loading screen shows (after "Začít den" or a resumed refresh). */
  protected readonly loading = signal(isPlayChapter(this.state.chapter()));

  readonly screen = computed<Screen>(() => {
    const chapter = this.state.chapter();
    if (!isPlayChapter(chapter)) return chapter;
    if (!this.webgl || !DEV_STUBS) return 'fallback';
    return this.loading() ? 'loading' : 'chapter';
  });

  /** The current chapter as a one-item list, so the stub is re-created per chapter. */
  protected readonly playChapter = computed<PlayChapter[]>(() => {
    const chapter = this.state.chapter();
    return isPlayChapter(chapter) ? [chapter] : [];
  });

  /** HUD tint: only the in-chapter screens follow the time of day. */
  protected readonly dataTime = computed(() =>
    this.screen() === 'chapter' ? this.state.timeOfDay() : null,
  );

  constructor() {
    // A resumed session skips "Začít den", so unlock audio on its first gesture.
    if (this.state.chapter() !== 'intro') {
      const unlock = () => this.audio.unlock();
      const opts = { once: true, capture: true } as const;
      this.document.addEventListener('pointerdown', unlock, opts);
      this.document.addEventListener('keydown', unlock, opts);
      inject(DestroyRef).onDestroy(() => {
        this.document.removeEventListener('pointerdown', unlock, opts);
        this.document.removeEventListener('keydown', unlock, opts);
      });
    }
  }

  protected onStart(): void {
    this.audio.unlock();
    this.state.startDay();
    this.loading.set(true);
  }
}
