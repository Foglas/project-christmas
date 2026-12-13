import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import { TimeOfDay } from '../../game/game-state.service';
import { Timeline } from './timeline';

/** Fade in + hold ~1.8 s + fade out. Reduced motion: 150 ms fades. */
export const TITLE_CARD_MS = 2280;
export const TITLE_CARD_REDUCED_MS = 2100;

/**
 * Chapter title card: fades in over the scene with the timeline on the new part
 * of the day, holds, fades out, then emits `done`.
 * `title` is the scenario's chapter title, "Part · Name".
 */
@Component({
  selector: 'app-title-card',
  imports: [Timeline],
  template: `
    <div class="stars" aria-hidden="true"></div>
    <svg
      class="roofs"
      viewBox="0 0 390 230"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
    >
      <path
        class="roof"
        d="M0 150 L30 150 L30 120 L55 100 L80 120 L80 150 L105 150 L105 110 L120 70 L135 110 L135 150 L160 150 L160 95 L190 95 L190 150 L230 150 L230 125 L262 104 L294 125 L294 150 L316 150 L316 60 L324 40 L332 60 L332 150 L344 150 L344 52 L352 30 L360 52 L360 150 L390 150 L390 230 L0 230 Z"
      />
      <path class="drift" d="M0 190 Q100 170 200 186 T390 180 L390 230 L0 230 Z" />
      <circle class="lamp" cx="68" cy="128" r="4" />
      <circle class="lamp" cx="176" cy="118" r="4" />
      <circle class="lamp" cx="262" cy="134" r="4" />
    </svg>
    <div class="top"><app-timeline [current]="time()" /></div>
    <div class="frame" role="status">
      <svg class="corners" viewBox="0 0 310 214" preserveAspectRatio="none" aria-hidden="true">
        <path d="M2 26V2h24M284 2h24v24M308 188v24h-24M26 212H2v-24" />
      </svg>
      <h1>{{ part() }}</h1>
      <p>{{ name() }}</p>
    </div>
  `,
  styleUrl: './title-card.scss',
  host: { class: 'motion-fade' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TitleCard {
  readonly title = input.required<string>();
  readonly time = input.required<TimeOfDay>();
  readonly done = output<void>();

  protected readonly part = computed(() => this.title().split(' · ')[0]);
  protected readonly name = computed(() => this.title().split(' · ').slice(1).join(' · '));

  constructor() {
    const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const timer = setTimeout(
      () => this.done.emit(),
      reduced ? TITLE_CARD_REDUCED_MS : TITLE_CARD_MS,
    );
    inject(DestroyRef).onDestroy(() => clearTimeout(timer));
  }
}
