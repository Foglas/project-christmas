import {
  AdditiveBlending,
  BoxGeometry,
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshLambertMaterial,
  Object3D,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
} from 'three';
import { easeInOut } from '../camera';
import { SCENE_PALETTE as P, flat } from '../materials';
import { glowTexture } from './tree';

/** Apple radius (m). */
export const APPLE_R = 0.06;
/** The split: halves turn face-up and part (--t-ui-ish, a little slower to read). */
const SPLIT_S = 0.6;
const SPARKLE_S = 1.2;

export interface AppleBoard {
  /** The board on y = 0, the apple on it, the knife in front (+Z). */
  readonly group: Group;
  /** The apple's centre: the swipe target and the photo's centre. */
  readonly centre: Object3D;
  /** Splits the apple: halves face up showing the star of seeds (no flight under reduced motion). */
  cut(): void;
  update(dt: number): void;
}

/** One half of the apple, split at x = 0, its cut face showing the star of seeds. */
function half(side: -1 | 1): Group {
  const g = new Group();
  // phi in [π/2, 3π/2] is the x ≥ 0 half of a three.js sphere; [-π/2, π/2] the other.
  const skin = new Mesh(
    new SphereGeometry(APPLE_R, 14, 10, side > 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI),
    new MeshLambertMaterial({ color: P.apple, flatShading: true, side: DoubleSide }),
  );
  g.add(skin);
  const face = new Group();
  face.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2; // faces the cut (-x for the right half)
  face.position.x = side * 0.0005;
  const flesh = new Mesh(new CircleGeometry(APPLE_R * 0.97, 18), flat(P.appleFlesh));
  face.add(flesh);
  // The star: five seeds around the core and a pale five-pointed outline.
  const rim = new Mesh(new CircleGeometry(APPLE_R * 0.97, 18), flat(P.apple));
  rim.position.z = -0.0003;
  rim.scale.setScalar(1.04);
  face.add(rim);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + Math.PI / 2;
    const seed = new Mesh(new SphereGeometry(0.0055, 5, 4), flat(P.seed));
    seed.scale.set(1, 2.2, 0.5);
    seed.position.set(Math.cos(a) * 0.018, Math.sin(a) * 0.018, 0.001);
    seed.rotation.z = a - Math.PI / 2;
    face.add(seed);
    const arm = new Mesh(new BoxGeometry(0.003, 0.016, 0.001), flat(P.straw));
    arm.position.set(Math.cos(a) * 0.03, Math.sin(a) * 0.03, 0.0012);
    arm.rotation.z = a - Math.PI / 2;
    face.add(arm);
  }
  g.add(face);
  return g;
}

/**
 * The 3b close-up: a wooden board with a red apple (stem, leaf) and a knife below it.
 * The apple is two halves that `cut()` turns face-up and parts, with gold sparkles.
 */
export function buildAppleBoard(reducedMotion: boolean): AppleBoard {
  const group = new Group();
  group.name = 'apple-board';
  group.add(new Mesh(new BoxGeometry(0.27, 0.02, 0.2), flat(P.board)));
  group.children[0].position.y = 0.01;
  const edge = new Mesh(new BoxGeometry(0.27, 0.008, 0.01), flat(P.boardShade));
  edge.position.set(0, 0.016, 0.1);
  group.add(edge);
  const hole = new Mesh(new CylinderGeometry(0.006, 0.006, 0.021, 8), flat(P.boardShade));
  hole.position.set(0.115, 0.011, -0.08);
  group.add(hole);

  const apple = new Group();
  apple.position.y = 0.02 + APPLE_R * 0.9;
  apple.scale.y = 0.9;
  const halves = ([-1, 1] as const).map((side) => {
    const h = half(side);
    apple.add(h);
    return { side, h };
  });
  const stem = new Mesh(new CylinderGeometry(0.0025, 0.003, 0.02, 5), flat(P.seed));
  stem.position.y = APPLE_R + 0.006;
  stem.rotation.z = 0.2;
  const leaf = new Mesh(new ConeGeometry(0.008, 0.035, 4), flat(P.leaf));
  leaf.rotation.z = -1.2;
  leaf.scale.z = 0.3;
  leaf.position.set(0.018, APPLE_R + 0.01, 0);
  const top = new Group();
  top.add(stem, leaf);
  apple.add(top);
  group.add(apple);
  const centre = new Object3D();
  centre.position.y = apple.position.y;
  group.add(centre);

  // The knife lies in front of the board, pointing left.
  const knife = new Group();
  const blade = new Mesh(new BoxGeometry(0.1, 0.003, 0.02), flat(P.blade));
  blade.position.x = -0.05;
  const handle = new Mesh(new BoxGeometry(0.06, 0.01, 0.016), flat(P.knifeHandle));
  handle.position.x = 0.03;
  knife.add(blade, handle);
  knife.position.set(0.04, 0.006, 0.14);
  knife.rotation.y = 0.25;
  group.add(knife);

  const sparkles: Sprite[] = [];
  const spots = [
    [-0.09, 0.05, -0.05],
    [0.0, 0.08, -0.07],
    [0.09, 0.05, -0.03],
    [-0.07, 0.03, 0.05],
    [0.07, 0.03, 0.05],
  ];
  for (const [x, y, z] of spots) {
    const s = new Sprite(
      new SpriteMaterial({
        map: glowTexture(),
        color: P.candleGold,
        transparent: true,
        opacity: 0,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
    );
    s.scale.setScalar(0.035);
    s.position.set(x, y, z);
    s.visible = false;
    group.add(s);
    sparkles.push(s);
  }

  let split = -1; // seconds since the cut, -1 = whole
  const pose = (k: number) => {
    const e = easeInOut(k);
    for (const { side, h } of halves) {
      // Face-up: the right half (face -x) turns by -90° about z, the left by +90°.
      h.rotation.z = -side * (Math.PI / 2) * e;
      h.position.x = side * (APPLE_R + 0.004) * e;
    }
    // Lying halves: undo the whole apple's squash and sit the domes on the board.
    apple.scale.y = 0.9 + 0.1 * e;
    apple.position.y = 0.02 + APPLE_R * (0.9 + 0.1 * e);
    top.visible = e < 0.5;
  };

  return {
    group,
    centre,
    cut(): void {
      if (split >= 0) return;
      split = 0;
      if (reducedMotion) {
        pose(1);
        sparkles.forEach((s) => {
          s.visible = true;
          s.material.opacity = 0.8;
        });
      }
    },
    update(dt: number): void {
      if (split < 0 || reducedMotion) return;
      split += dt;
      pose(Math.min(split / SPLIT_S, 1));
      const t = split - SPLIT_S * 0.5;
      sparkles.forEach((s, i) => {
        s.visible = t > 0;
        const k = Math.max(0, t - i * 0.08) / SPARKLE_S;
        s.material.opacity = k <= 0 ? 0 : 0.85 * (0.6 + 0.4 * Math.sin(k * Math.PI * 4 + i));
        s.scale.setScalar(0.035 * (0.8 + 0.4 * Math.min(k, 1)));
      });
    },
  };
}
