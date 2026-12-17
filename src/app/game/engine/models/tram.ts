import { BoxGeometry, CylinderGeometry, Group, PlaneGeometry } from 'three';
import { SCENE_PALETTE as P } from '../materials';
import { Batch } from './batch';

/** Seconds the tram takes to cross the square. */
export const TRAM_PASS_S = 4.2;

export interface Tram {
  /** Moves along local X; place and orient the group where the rails cross. */
  readonly group: Group;
  /** Starts one pass from `-span` to `+span` (once; repeated calls restart nothing). */
  pass(): void;
  update(dt: number): void;
}

/**
 * A Prague tram (about 14 m): red body, cream window band with lit windows, dark red
 * skirt, snow on the roof and a pantograph. Hidden until it passes; under reduced
 * motion it just shows crossing the frame's middle for the pass duration.
 */
export function buildTram(span: number, reducedMotion: boolean): Tram {
  const lit = new Batch();
  const glow = new Batch();
  const L = 14;
  lit.add(new BoxGeometry(L, 2.2, 2.5), P.berryRed, 0, 1.5, 0);
  lit.add(new BoxGeometry(L, 1.0, 2.52), P.cream, 0, 3.0, 0);
  lit.add(new BoxGeometry(L, 0.15, 2.54), P.tramShade, 0, 2.45, 0);
  lit.add(new BoxGeometry(L, 0.45, 2.52), P.redShade, 0, 0.55, 0);
  lit.add(new BoxGeometry(L - 0.2, 0.2, 2.3), P.snowWhite, 0, 3.6, 0);
  for (let i = 0; i < 7; i++) {
    const x = -L / 2 + 1.2 + i * 1.95;
    for (const z of [-1.27, 1.27]) {
      glow.add(new PlaneGeometry(1.5, 0.75), P.goldPale, x, 3.0, z, [0, z < 0 ? Math.PI : 0, 0]);
    }
  }
  for (const x of [-L / 2 + 2.2, L / 2 - 2.2]) {
    for (const z of [-1, 1]) {
      lit.add(new CylinderGeometry(0.35, 0.35, 0.2, 8), P.iron, x, 0.35, z, [Math.PI / 2, 0, 0]);
    }
  }
  lit.add(new BoxGeometry(0.08, 1.2, 0.08), P.iron, 0, 4.2, 0, [0, 0, 0.6]);
  lit.add(new BoxGeometry(1.6, 0.06, 0.08), P.iron, 0.35, 4.75, 0);
  const group = new Group();
  group.name = 'tram';
  group.add(lit.lit(), glow.unlit());
  group.visible = false;
  let t = -1;
  return {
    group,
    pass(): void {
      if (t >= 0) return;
      t = 0;
      group.visible = true;
      group.position.x = reducedMotion ? 0 : -span;
    },
    update(dt: number): void {
      if (t < 0 || t > TRAM_PASS_S) return;
      t += dt;
      if (!reducedMotion) {
        // Fast in, slow across the middle of the frame, fast out (it rings past her).
        const u = Math.min(t / TRAM_PASS_S, 1) * 2 - 1;
        group.position.x = span * u * u * u;
      }
      if (t > TRAM_PASS_S) group.visible = false;
    },
  };
}
