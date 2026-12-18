import { InjectionToken } from '@angular/core';
import type { ScreenPoint } from '../ch1/ch1-scene.types';
import type { AppleCircle } from './ch3-apple';
import type { CorrectItem, TableItem, WrongItem } from './ch3-table';

// The contract between the ch3 component (Angular, no Three.js) and the lazily loaded
// 3D scene (ch3-scene.ts). Only types and the loader token live here, so importing
// this file never pulls Three.js into the initial bundle.

/** Where things are on screen right now (CSS px relative to the scene's host). */
export interface Ch3View {
  /** Each item's place on the příborník. */
  items: Record<TableItem, ScreenPoint>;
  /** Each correct item's spot(s) on the table: her place first, then Kuba's, if any. */
  spots: Record<CorrectItem, ScreenPoint[]>;
  /** The apple in the close-up (not visible at the table). */
  apple: AppleCircle & { visible: boolean };
}

export type Ch3Pose = 'idle' | 'talk' | 'give' | 'cheer';

export interface Ch3Scene {
  view(): Ch3View;
  /** Called after the view changed (resize, the move to the apple). */
  onViewChange(cb: () => void): void;
  /** Lifts a correct item off the příborník. */
  pick(item: CorrectItem): void;
  /** Moves the held item under a host point (the finger), or back above its slot (null). */
  carry(point: { x: number; y: number } | null): void;
  /** Puts the held item back on the příborník. */
  unpick(item: CorrectItem): void;
  /** Sets the item on the table (both places for a set). */
  place(item: CorrectItem): void;
  /** A wrong item hops in place and lands back (a brief blink under reduced motion). */
  bounce(item: WrongItem): void;
  /** Fades from the table to the apple close-up over `ms`. */
  toApple(ms: number): void;
  /** The apple splits into halves with the star of seeds. */
  cutApple(): void;
  pose(pose: Ch3Pose): void;
  /** Square JPEG data URL around the apple, or null on any failure. */
  capture(): string | null;
  dispose(): void;
}

export interface Ch3SceneOptions {
  reducedMotion: boolean;
  /** `apple`: a refresh after 3a, the table is already set and the camera at the apple. */
  start: 'table' | 'apple';
}

export type Ch3SceneFactory = (host: HTMLElement, options: Ch3SceneOptions) => Ch3Scene;

/** Loads the 3D scene chunk (Three.js and the engine) on demand. Tests provide a fake. */
export const CH3_SCENE_LOADER = new InjectionToken<() => Promise<Ch3SceneFactory>>(
  'CH3_SCENE_LOADER',
  {
    providedIn: 'root',
    factory: () => () => import('./ch3-scene').then((m) => m.createCh3Scene),
  },
);
