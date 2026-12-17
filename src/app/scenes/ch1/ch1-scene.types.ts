import { InjectionToken } from '@angular/core';
import type { OrnamentId, TrayItem, TreeTap } from './ch1-puzzle';

// The contract between the ch1 component (Angular, no Three.js) and the lazily loaded
// 3D scene (ch1-scene.ts). Only types and the loader token live here, so importing
// this file never pulls Three.js into the initial bundle.

/** A point in CSS pixels relative to the scene's host element. */
export interface ScreenPoint {
  x: number;
  y: number;
  visible: boolean;
}

export interface ScreenRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Where things are on screen right now (changes when she looks around or resizes). */
export interface Ch1View {
  /** The 12 slots (ornament centres), in slot order. */
  slots: ScreenPoint[];
  /** The upper third of the tree, where the star goes. */
  tip: ScreenRect;
}

export type Ch1Pose = 'idle' | 'talk' | 'give' | 'cheer';

export interface Ch1Scene {
  view(): Ch1View;
  /** Called after the view changed (look-around, resize). */
  onViewChange(cb: () => void): void;
  /** Classifies a tap at host-relative CSS px. */
  hitTest(x: number, y: number): TreeTap;
  /** Drag-to-look by CSS px; `release` lets go (inertia unless reduced motion). */
  look(dx: number, dy: number, dtMs: number): void;
  lookStart(): void;
  lookEnd(): void;
  placeOrnament(slot: number, ornament: OrnamentId): void;
  placeStar(): void;
  /** Mirrors the HUD tray in the 3D box Kuba holds. */
  setInBox(item: TrayItem, inBox: boolean): void;
  lightsOn(): void;
  pose(pose: Ch1Pose): void;
  /** Square JPEG data URL of the tree, or null on any failure. */
  capture(): string | null;
  dispose(): void;
}

export interface Ch1SceneOptions {
  reducedMotion: boolean;
}

export type Ch1SceneFactory = (host: HTMLElement, options: Ch1SceneOptions) => Ch1Scene;

/** Loads the 3D scene chunk (Three.js and the engine) on demand. Tests provide a fake. */
export const CH1_SCENE_LOADER = new InjectionToken<() => Promise<Ch1SceneFactory>>(
  'CH1_SCENE_LOADER',
  {
    providedIn: 'root',
    factory: () => () => import('./ch1-scene').then((m) => m.createCh1Scene),
  },
);
