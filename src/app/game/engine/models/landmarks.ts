import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  Group,
  IcosahedronGeometry,
  Mesh,
  Object3D,
  PlaneGeometry,
  TorusGeometry,
} from 'three';
import { SCENE_PALETTE as P } from '../materials';
import { Batch } from './batch';
import { gable } from './street';

/**
 * Betlémská kaple: the cream twin-gabled front (about 11 m wide, gables to 15 m) with
 * dark trim and snow on the gable edges, four tall lit windows and an arched door.
 * Built facing +Z, centred on x = 0, front face at z = 0.
 */
export function buildChapel(): Group {
  const group = new Group();
  group.name = 'chapel';
  const lit = new Batch();
  const glow = new Batch();
  const W = 11;
  const eaves = 8.5;
  lit.add(new BoxGeometry(W, eaves, 8), P.chapelWall, 0, eaves / 2, -4);
  for (const cx of [-W / 4, W / 4]) {
    // Gable: a triangular wall with a shaded side, dark trim and a snow line.
    lit.add(gable(W / 2, 6.5, 8), P.chapelShade, cx, eaves, -4);
    lit.add(gable(W / 2 - 0.3, 6.2, 0.2), P.chapelWall, cx, eaves, 0.05);
    for (const s of [-1, 1]) {
      const len = Math.hypot(W / 4, 6.5);
      const angle = Math.atan2(6.5, W / 4);
      lit.add(
        new BoxGeometry(len + 0.4, 0.32, 0.4),
        P.chapelTrim,
        cx + (s * W) / 8,
        eaves + 3.25,
        0.1,
        [0, 0, -s * angle],
      );
      lit.add(new BoxGeometry(len, 0.14, 0.42), P.snowWhite, cx + (s * W) / 8, eaves + 3.45, 0.12, [
        0,
        0,
        -s * angle,
      ]);
    }
  }
  // Four tall arched windows (dark violet with a warm inner glow).
  const windows: [number, number][] = [
    [-3.8, 2.6],
    [-1.4, 3.2],
    [1.4, 3.2],
    [3.8, 2.6],
  ];
  for (const [x, h] of windows) {
    const y = 3.4 + h / 2;
    glow.add(new PlaneGeometry(1.2, h), P.duskViolet, x, y, 0.02);
    // Upper half-disc flat on the wall (see the front door's arch for the rotation).
    glow.add(
      new CylinderGeometry(0.6, 0.6, 0.01, 10, 1, false, -Math.PI / 2, Math.PI),
      P.duskViolet,
      x,
      y + h / 2,
      0.02,
      [-Math.PI / 2, 0, 0],
    );
    glow.add(new PlaneGeometry(0.85, h - 0.3), P.candleGold, x, y - 0.1, 0.04);
  }
  // The arched door with warm light behind it.
  lit.add(new BoxGeometry(1.9, 3.2, 0.1), P.chapelTrim, 0, 1.6, 0.03);
  glow.add(new PlaneGeometry(1.4, 2.9), P.goldPale, 0, 1.5, 0.1);
  lit.add(new BoxGeometry(W + 0.4, 0.4, 0.6), P.snowWhite, 0, 0.2, 0.2);
  group.add(lit.lit(), glow.unlit());
  return group;
}

/**
 * The Týn towers, a crisp dark silhouette (unlit, no fog) with gold spire tips and a
 * few lit windows: two shafts with tall spires and corner pinnacles, the nave gable
 * between them, low roofs around. About 30 m tall, centred on x = 0 (symmetric).
 */
export function buildTyn(): Group {
  const sil = new Batch();
  const gold = new Batch();
  const shaft = 3.2;
  for (const x of [-3.2, 3.2]) {
    sil.add(new BoxGeometry(shaft, 18, shaft), P.silhouette, x, 9, 0);
    sil.add(new ConeGeometry(2.4, 12, 4), P.silhouette, x, 24, 0, [0, Math.PI / 4, 0]);
    for (const [dx, dz] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      sil.add(new ConeGeometry(0.5, 3.2, 4), P.silhouette, x + dx * 1.4, 19.6, dz * 1.4);
    }
    gold.add(new IcosahedronGeometry(0.45, 0), P.candleGold, x, 30.3, 0);
    gold.add(new PlaneGeometry(0.6, 1.4), P.candleGold, x, 14, shaft / 2 + 0.05);
  }
  sil.add(new BoxGeometry(3.6, 14, 6), P.silhouette, 0, 7, -1);
  sil.add(new ConeGeometry(2.6, 6, 4), P.silhouette, 0, 17, 0, [0, Math.PI / 4, 0]);
  gold.add(new PlaneGeometry(0.8, 1.8), P.candleGold, 0, 9, 2.1);
  // Low houses around the church.
  sil.add(new BoxGeometry(34, 8, 4), P.skyline, 0, 4, -3);
  const group = new Group();
  group.name = 'tyn';
  group.add(sil.unlit(false), gold.unlit(false));
  return group;
}

/**
 * Prague Castle on the far skyline: a long palace front on its hill and the cathedral's
 * spires, one flat dusky silhouette (unlit, no fog).
 */
export function buildCastle(): Group {
  const sil = new Batch();
  sil.add(new BoxGeometry(160, 14, 6), P.skyline, 0, 7, 0);
  sil.add(new BoxGeometry(110, 12, 6), P.skyline, -10, 20, 0);
  sil.add(new BoxGeometry(26, 20, 6), P.skyline, 20, 36, 0);
  sil.add(new ConeGeometry(4, 22, 4), P.skyline, 28, 56, 0, [0, Math.PI / 4, 0]);
  sil.add(new ConeGeometry(3, 18, 4), P.skyline, 13, 54, 0, [0, Math.PI / 4, 0]);
  sil.add(new ConeGeometry(3, 18, 4), P.skyline, 20, 54, 0, [0, Math.PI / 4, 0]);
  sil.add(new BoxGeometry(6, 16, 6), P.skyline, 40, 33, 0);
  const group = new Group();
  group.name = 'castle';
  group.add(sil.unlit(false));
  return group;
}

export interface FrontDoor {
  readonly group: Group;
  /** On the ground in front of the step: the "Vejít domů" hotspot. */
  readonly step: Object3D;
}

/**
 * Their činžák's front: an ochre facade (9 m along the street, 14 m tall) with a
 * stone-framed arched door, a wreath with a red bow, a lit fanlight, a wall lantern
 * and stone steps. Built facing +Z, centred on x = 0, front face at z = 0.
 */
export function buildFrontDoor(): FrontDoor {
  const group = new Group();
  group.name = 'front-door';
  const lit = new Batch();
  const glow = new Batch();
  const W = 9;
  const H = 14;
  lit.add(new BoxGeometry(W, H, 7), P.pragueOchre, 0, H / 2, -3.5);
  lit.add(new BoxGeometry(W + 0.1, 0.35, 0.45), P.snowWhite, 0, H + 0.1, 0.1);
  lit.add(gable(7, 2.8, W), P.snowWhite, 0, H + 0.25, -3.5, [0, Math.PI / 2, 0]);
  for (const x of [-3, 3]) {
    for (const y of [5.6, 9.1, 12.4]) {
      glow.add(new PlaneGeometry(1, 1.6), P.goldPale, x, y, 0.02);
      lit.add(new BoxGeometry(1.25, 0.09, 0.22), P.snowWhite, x, y - 0.86, 0.06);
    }
  }
  // Stone frame, the arched door, panels and the lit fanlight.
  lit.add(new BoxGeometry(2.3, 3.3, 0.16), P.cream, 0, 1.95, 0.02);
  // Arch and fanlight are half-cylinders. thetaStart -PI/2 keeps the z >= 0 half, and
  // rotating -PI/2 about X turns that half upwards and the axis onto Z, so each lies
  // flat on the wall as an upper half-disc instead of a fin sticking into the street.
  lit.add(
    new CylinderGeometry(1.15, 1.15, 0.16, 12, 1, false, -Math.PI / 2, Math.PI),
    P.cream,
    0,
    3.6,
    0.02,
    [-Math.PI / 2, 0, 0],
  );
  lit.add(new BoxGeometry(1.8, 3.0, 0.1), P.doorWood, 0, 1.85, 0.12);
  glow.add(
    new CylinderGeometry(0.85, 0.85, 0.01, 10, 1, false, -Math.PI / 2, Math.PI),
    P.candleGold,
    0,
    3.4,
    0.13,
    [-Math.PI / 2, 0, 0],
  );
  lit.add(new BoxGeometry(1.8, 0.08, 0.06), P.doorDark, 0, 3.38, 0.18);
  lit.add(new BoxGeometry(0.05, 3.0, 0.06), P.doorDark, 0, 1.85, 0.18);
  for (const x of [-0.45, 0.45]) {
    lit.add(new BoxGeometry(0.55, 1.1, 0.04), P.doorDark, x, 2.55, 0.17);
    lit.add(new BoxGeometry(0.55, 1.3, 0.04), P.doorDark, x, 1.0, 0.17);
  }
  lit.add(new IcosahedronGeometry(0.05, 0), P.brass, -0.12, 1.5, 0.2);
  lit.add(new IcosahedronGeometry(0.05, 0), P.brass, 0.12, 1.5, 0.2);
  // Wreath with a red bow and a few gold lights.
  lit.add(new TorusGeometry(0.34, 0.09, 5, 12), P.pineGreen, 0, 2.55, 0.24);
  lit.add(new ConeGeometry(0.12, 0.18, 3), P.berryRed, 0, 2.95, 0.3, [0, 0, Math.PI]);
  for (const a of [0.6, 2.2, 4.1]) {
    glow.add(
      new IcosahedronGeometry(0.035, 0),
      P.candleGold,
      Math.cos(a) * 0.34,
      2.55 + Math.sin(a) * 0.34,
      0.34,
    );
  }
  // Wall lantern to the right of the door.
  lit.add(new BoxGeometry(0.06, 0.06, 0.4), P.iron, 1.9, 2.9, 0.2);
  lit.add(new CylinderGeometry(0.16, 0.12, 0.4, 4), P.iron, 1.9, 2.6, 0.38, [0, Math.PI / 4, 0]);
  glow.add(new BoxGeometry(0.16, 0.3, 0.16), P.candleGold, 1.9, 2.6, 0.38);
  // Stone steps with snow on the edge.
  lit.add(new BoxGeometry(2.6, 0.16, 0.5), P.step, 0, 0.08, 0.3);
  lit.add(new BoxGeometry(3.0, 0.16, 0.6), P.stoneShade, 0, 0.0, 0.7);
  lit.add(new BoxGeometry(3.0, 0.06, 0.12), P.snowWhite, 0, 0.1, 0.98);
  group.add(lit.lit(), glow.unlit());
  const step = new Object3D();
  step.position.set(0, 0, 1.4);
  group.add(step);
  return { group, step };
}
