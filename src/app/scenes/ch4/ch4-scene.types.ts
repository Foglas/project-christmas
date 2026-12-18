import { InjectionToken } from '@angular/core';

// The contract between the ch4 component (Angular, no Three.js) and the lazily loaded
// 3D scene (ch4-scene.ts). Only types and the loader token live here, so importing
// this file never pulls Three.js into the initial bundle.

/** A thing's box on screen (CSS px relative to the scene's host). */
export interface ScreenBox {
  /** Centre. */
  x: number;
  y: number;
  width: number;
  height: number;
  visible: boolean;
}

/** Where things are on screen right now. */
export interface Ch4View {
  /** The three gifts under the tree (left to right = the order they open in). */
  gifts: ScreenBox[];
  /** The current gift's bow in the close-up (not visible under the tree). */
  bow: ScreenBox;
  /** The current gift's paper in the close-up (not visible under the tree). */
  paper: ScreenBox;
}

export type Ch4Pose = 'idle' | 'talk' | 'cheer';

export interface Ch4Scene {
  view(): Ch4View;
  /** Called after the view changed (resize, the end of a camera move). */
  onViewChange(cb: () => void): void;
  /** The camera glides to gift `index` over `ms` (a short fade cut under reduced motion). */
  toGift(index: number, ms: number): void;
  /** The camera glides back under the tree. */
  toTree(ms: number): void;
  /** The bow comes undone and the ribbon falls (a fade under reduced motion). */
  untie(): void;
  /** The paper tears off (a fade under reduced motion); an opened gift stays opened. */
  tear(): void;
  /** The envelope's seal breaks, the flap opens and the polaroids slide out. */
  openEnvelope(): void;
  pose(pose: Ch4Pose): void;
  /** Square JPEG data URL of the tree with the gifts, or null on any failure. */
  capture(): string | null;
  dispose(): void;
}

export interface Ch4SceneOptions {
  reducedMotion: boolean;
  /** Gifts already opened (a resume): they stand unwrapped under the tree. */
  opened: number;
}

export type Ch4SceneFactory = (host: HTMLElement, options: Ch4SceneOptions) => Ch4Scene;

/** Loads the 3D scene chunk (Three.js and the engine) on demand. Tests provide a fake. */
export const CH4_SCENE_LOADER = new InjectionToken<() => Promise<Ch4SceneFactory>>(
  'CH4_SCENE_LOADER',
  {
    providedIn: 'root',
    factory: () => () => import('./ch4-scene').then((m) => m.createCh4Scene),
  },
);
