import { InjectionToken } from '@angular/core';
import type { ScreenPoint } from '../ch1/ch1-scene.types';
import type { FlameState, StopId } from './ch2-walk';

// The contract between the ch2 component (Angular, no Three.js) and the lazily loaded
// 3D scene (ch2-scene.ts). Only types and the loader token live here, so importing
// this file never pulls Three.js into the initial bundle.

/** Where the hotspots are on screen right now (CSS px relative to the scene's host). */
export interface Ch2View {
  /** The volunteer's lantern at the chapel. */
  lantern: ScreenPoint;
  /** The glowing spot on the ground towards the next stop. */
  waypoint: ScreenPoint;
  /** The front step ("Vejít domů"). */
  door: ScreenPoint;
  /** The candle on the příborník. */
  candle: ScreenPoint;
}

/** Where the camera stands: a route stop, or the chapel turned towards the street. */
export type Ch2Viewpoint = StopId | 'chapelOut';

export type Ch2Pose = 'idle' | 'talk' | 'walk' | 'give';

export type WindLevel = 'calm' | 'warning' | 'gust';

export interface Ch2Scene {
  view(): Ch2View;
  /** Called after the view changed (look-around, glide, resize). */
  onViewChange(cb: () => void): void;
  /** Drag-to-look by CSS px (ignored while gliding). */
  look(dx: number, dy: number, dtMs: number): void;
  lookStart(): void;
  lookEnd(): void;
  /** Glides (or, under reduced motion and into the flat, fades) to a viewpoint over `ms`. */
  moveTo(viewpoint: Ch2Viewpoint, ms: number): void;
  setFlame(flame: FlameState): void;
  setWind(level: WindLevel): void;
  /** The tram rings past on the square, once. */
  passTram(): void;
  pose(pose: Ch2Pose): void;
  lightCandle(): void;
  /** Square JPEG data URL around the candle, or null on any failure. */
  capture(): string | null;
  dispose(): void;
}

export interface Ch2SceneOptions {
  reducedMotion: boolean;
}

export type Ch2SceneFactory = (host: HTMLElement, options: Ch2SceneOptions) => Ch2Scene;

/** Loads the 3D scene chunk (Three.js and the engine) on demand. Tests provide a fake. */
export const CH2_SCENE_LOADER = new InjectionToken<() => Promise<Ch2SceneFactory>>(
  'CH2_SCENE_LOADER',
  {
    providedIn: 'root',
    factory: () => () => import('./ch2-scene').then((m) => m.createCh2Scene),
  },
);
