import { BoxGeometry, Group, IcosahedronGeometry } from 'three';
import { SCENE_PALETTE as P } from '../materials';
import { Batch } from './batch';
import { gable } from './street';

/**
 * A wooden Christmas market stall (2.6 m wide): a booth with a dark open counter, a
 * red or green gable roof with snow on it and a string of warm lights under the eaves.
 * Built facing +Z, centred on x = 0.
 */
export function buildStall(roof: 'red' | 'green'): Group {
  const lit = new Batch();
  const glow = new Batch();
  const W = 2.6;
  const D = 1.6;
  lit.add(new BoxGeometry(W, 2.2, D), P.woodWarm, 0, 1.1, 0);
  lit.add(new BoxGeometry(W - 0.5, 0.9, 0.05), P.ink, 0, 1.45, D / 2 + 0.01);
  lit.add(new BoxGeometry(W + 0.2, 0.1, 0.4), P.sideboardTop, 0, 0.95, D / 2 + 0.1);
  const roofColor = roof === 'red' ? P.berryRed : P.pineGreen;
  lit.add(gable(D + 0.6, 0.9, W + 0.4), roofColor, 0, 2.2, 0, [0, Math.PI / 2, 0]);
  lit.add(gable(D + 0.7, 0.35, W + 0.5), P.snowWhite, 0, 2.75, 0, [0, Math.PI / 2, 0], [0.6, 1, 1]);
  for (let i = 0; i < 6; i++) {
    const x = -W / 2 + 0.2 + (i * (W - 0.4)) / 5;
    const sag = Math.sin((i / 5) * Math.PI) * 0.12;
    glow.add(new IcosahedronGeometry(0.05, 0), P.candleGold, x, 2.12 - sag, D / 2 + 0.3);
  }
  const group = new Group();
  group.name = 'stall';
  group.add(lit.lit(), glow.unlit());
  return group;
}
