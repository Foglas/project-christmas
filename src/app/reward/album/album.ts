import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import {
  GameStateService,
  Polaroid as PolaroidSrc,
  TimeOfDay,
} from '../../game/game-state.service';
import { MuteButton } from '../../shared/hud/mute-button';
import { Polaroid } from '../../shared/polaroid/polaroid';
import { TEXTS } from '../../shared/texts';

/** How long each polaroid shows before the next one. */
export const ALBUM_PHOTO_MS = 2500;

interface Page {
  src: PolaroidSrc;
  caption: string;
  time: TimeOfDay;
}

const PAGES: readonly Omit<Page, 'src'>[] = [
  { caption: TEXTS.ch1.polaroidCaption, time: 'rano' },
  { caption: TEXTS.ch2.polaroidCaption, time: 'odpoledne' },
  { caption: TEXTS.ch3b.polaroidCaption, time: 'vecer' },
  { caption: TEXTS.ch4.polaroidCaption, time: 'noc' },
];

/**
 * "Náš Štědrý den": the 4 polaroids of the day, about 2.5 s each. A tap, Enter or
 * Space skips to the next one; after the last one the letter opens.
 */
@Component({
  selector: 'app-album',
  imports: [Polaroid, MuteButton],
  templateUrl: './album.html',
  styleUrl: './album.scss',
  host: { 'data-time': 'noc' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Album {
  private readonly state = inject(GameStateService);
  protected readonly t = TEXTS.album;

  protected readonly index = signal(0);
  protected readonly pages = computed<Page[]>(() =>
    PAGES.map((p, i) => ({ ...p, src: this.state.polaroids()[i] ?? null })),
  );
  protected readonly current = computed(() => this.pages()[this.index()]);
  protected readonly prev = computed(() => this.pages()[this.index() - 1] ?? null);
  protected readonly next = computed(() => this.pages()[this.index() + 1] ?? null);
  protected readonly progress = computed(() => this.t.progress(this.index() + 1, PAGES.length));

  private readonly skip = viewChild.required<ElementRef<HTMLButtonElement>>('skip');
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    this.schedule();
    afterNextRender(() => this.skip().nativeElement.focus());
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  /** Next polaroid, or the letter after the last one. */
  protected advance(): void {
    if (this.index() < PAGES.length - 1) {
      this.index.update((i) => i + 1);
      this.schedule();
    } else {
      clearTimeout(this.timer);
      this.state.openLetter();
    }
  }

  private schedule(): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.advance(), ALBUM_PHOTO_MS);
  }
}
