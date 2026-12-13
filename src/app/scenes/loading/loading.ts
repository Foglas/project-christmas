import { ChangeDetectionStrategy, Component, DestroyRef, inject, output } from '@angular/core';
import { TEXTS } from '../../shared/texts';

/** How long the loading screen shows while there is no 3D to load yet. */
export const LOADING_MS = 1200;

/** "Zapalujeme svíčky…" with a flickering candle. Emits `done` when ready. */
@Component({
  selector: 'app-loading',
  template: `
    <div class="candle" aria-hidden="true">
      <div class="glow"></div>
      <svg class="flame" viewBox="0 0 30 48">
        <path class="outer" d="M15 0c5 10 12 16 12 28a12 12 0 0 1-24 0C3 16 10 10 15 0z" />
        <path class="inner" d="M15 18c2 5 5 8 5 13a5 5 0 0 1-10 0c0-5 3-8 5-13z" />
      </svg>
      <div class="wick"></div>
      <div class="wax"></div>
    </div>
    <p role="status">{{ t.loading }}</p>
    <div class="bar" role="progressbar" [attr.aria-label]="t.loadingLabel">
      <div class="fill"></div>
    </div>
  `,
  styleUrl: './loading.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Loading {
  readonly done = output<void>();
  protected readonly t = TEXTS.intro;

  constructor() {
    // Step 2 replaces this with the real 3D load (and its failure -> fallback).
    const timer = setTimeout(() => this.done.emit(), LOADING_MS);
    inject(DestroyRef).onDestroy(() => clearTimeout(timer));
  }
}
