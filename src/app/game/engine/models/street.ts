import {
  AdditiveBlending,
  BoxGeometry,
  BufferGeometry,
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Quaternion,
  Sprite,
  SpriteMaterial,
  Vector3,
} from 'three';
import { SCENE_PALETTE as P } from '../materials';
import { Batch } from './batch';
import { glowTexture } from './tree';

/** Street scale (docs/design.md, "3D scale (walk scene)"). */
export const STREET = {
  /** Facades at ±4.5 m. */
  halfWidth: 4.5,
  /** Snowy curb at ±3.4 m (the sidewalk is 1.1 m). */
  curb: 3.4,
  sidewalkHeight: 0.12,
  floorPitch: 3.5,
  groundFloor: 4,
  lampHeight: 3.6,
  /** Lamps stand 0.3 m in from the curb, on the sidewalk. */
  lampInset: 0.3,
} as const;

const FACADES = [P.pragueOchre, P.pragueSalmon, P.pragueMint, P.facadeCream, P.morningPink];

/** Deterministic pseudo-random in [0, 1). */
export function rand(i: number): number {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/** A gable roof prism: `w` across (x), `h` tall, `len` long (z), base at y = 0. */
export function gable(w: number, h: number, len: number): BufferGeometry {
  const a = [-w / 2, 0];
  const b = [w / 2, 0];
  const c = [0, h];
  const z0 = -len / 2;
  const z1 = len / 2;
  const v: number[] = [];
  const tri = (p: number[][]) => p.forEach((q) => v.push(q[0], q[1], q[2]));
  tri([
    [a[0], a[1], z1],
    [b[0], b[1], z1],
    [c[0], c[1], z1],
  ]);
  tri([
    [b[0], b[1], z0],
    [a[0], a[1], z0],
    [c[0], c[1], z0],
  ]);
  const quad = (p: number[], q: number[]) => {
    tri([
      [p[0], p[1], z1],
      [q[0], q[1], z1],
      [q[0], q[1], z0],
    ]);
    tri([
      [p[0], p[1], z1],
      [q[0], q[1], z0],
      [p[0], p[1], z0],
    ]);
  };
  quad(c, a);
  quad(b, c);
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(v, 3));
  geo.computeVertexNormals();
  return geo;
}

export interface FacadeRowOptions {
  /** World placement of the row's start; the row runs along local +X, facades face local +Z. */
  base: Matrix4;
  length: number;
  seed: number;
  /** Local intervals [from, to] along the row with no houses (side streets, the home facade). */
  gaps?: readonly (readonly [number, number])[];
  /** Height range in floors (3–4 by default). */
  floors?: readonly [number, number];
}

/**
 * A row of pastel Prague houses: 3–4 floors (12–17 m), lit and dark windows with snow
 * on the sills, a snowy cornice and roof, and a warm shop window now and then.
 */
export function facadeRow(lit: Batch, glow: Batch, options: FacadeRowOptions): void {
  const { base, length, seed } = options;
  const gaps = options.gaps ?? [];
  const [fMin, fMax] = options.floors ?? [3, 4];
  const m = new Matrix4();
  const put = (
    batch: Batch,
    geo: BufferGeometry,
    color: string,
    x: number,
    y: number,
    z: number,
    ry = 0,
  ) => {
    m.compose(
      new Vector3(x, y, z),
      new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), ry),
      new Vector3(1, 1, 1),
    );
    batch.addWith(geo, color, new Matrix4().multiplyMatrices(base, m));
  };
  let x = 0;
  let i = seed * 31;
  while (x < length - 1) {
    i++;
    const w = Math.min(6 + rand(i) * 3, length - x);
    const blocked = gaps.some(([a, b]) => x < b && x + w > a);
    if (blocked) {
      const gap = gaps.find(([a, b]) => x < b && x + w > a)!;
      x = Math.max(x + 0.5, gap[1]);
      continue;
    }
    const floors = fMin + Math.floor(rand(i + 7) * (fMax - fMin + 1));
    const height = STREET.groundFloor + STREET.floorPitch * (floors - 1) + 0.8;
    const color = FACADES[Math.floor(rand(i + 3) * FACADES.length)];
    const depth = 7;
    const inset = rand(i + 11) * 0.12;
    const cx = x + w / 2;
    put(lit, new BoxGeometry(w, height, depth), color, cx, height / 2, -depth / 2 - inset);
    // Cornice and a snowy roof.
    put(lit, new BoxGeometry(w + 0.1, 0.35, 0.45), P.snowWhite, cx, height + 0.1, -inset + 0.1);
    put(
      lit,
      gable(depth, 2.2 + rand(i + 5), w),
      P.snowWhite,
      cx,
      height + 0.25,
      -depth / 2 - inset,
      Math.PI / 2,
    );
    // Windows in bays.
    const bays = Math.max(2, Math.floor(w / 2.2));
    const bay = w / bays;
    for (let f = 1; f < floors; f++) {
      const y = STREET.groundFloor + STREET.floorPitch * (f - 1) + 1.55;
      for (let b = 0; b < bays; b++) {
        const wx = x + bay * (b + 0.5);
        const litWindow = rand(i * 17 + f * 5 + b) > 0.22;
        put(
          glow,
          new PlaneGeometry(0.95, 1.6),
          litWindow ? P.goldPale : P.duskViolet,
          wx,
          y,
          0.02 - inset,
        );
        put(lit, new BoxGeometry(1.2, 0.09, 0.22), P.snowWhite, wx, y - 0.86, 0.06 - inset);
      }
    }
    // Ground floor: a warm shop window, or a dark door and a small window.
    if (rand(i + 19) > 0.45) {
      put(
        glow,
        new PlaneGeometry(Math.min(2.4, w - 1.6), 1.9),
        P.candleGold,
        cx,
        1.65,
        0.02 - inset,
      );
    } else {
      put(lit, new BoxGeometry(1.1, 2.3, 0.1), P.doorWood, cx - w / 4, 1.15, -inset);
      put(glow, new PlaneGeometry(0.9, 1.2), P.goldPale, cx + w / 4, 1.9, 0.02 - inset);
    }
    x += w + 0.04;
  }
}

export interface Lamp {
  position: Vector3;
}

/**
 * A gas lamp: a 3.6 m iron post, a lit lantern head with snow on its cap, a soft
 * glow and a warm pool of light on the snow.
 */
export function addLamp(group: Group, lit: Batch, glow: Batch, at: Vector3): void {
  const { x, z } = at;
  const H = STREET.lampHeight;
  lit.add(new CylinderGeometry(0.11, 0.14, 0.3, 6), P.iron, x, 0.15, z);
  lit.add(new CylinderGeometry(0.045, 0.06, H - 0.5, 6), P.iron, x, (H - 0.5) / 2 + 0.2, z);
  lit.add(new CylinderGeometry(0.16, 0.1, 0.12, 4), P.iron, x, H - 0.3, z, [0, Math.PI / 4, 0]);
  glow.add(new CylinderGeometry(0.2, 0.13, 0.42, 4, 1, true), P.goldPale, x, H - 0.03, z, [
    0,
    Math.PI / 4,
    0,
  ]);
  lit.add(new ConeGeometry(0.26, 0.2, 4), P.iron, x, H + 0.28, z, [0, Math.PI / 4, 0]);
  lit.add(new ConeGeometry(0.2, 0.1, 8), P.snowWhite, x, H + 0.36, z);
  const halo = new Sprite(
    new SpriteMaterial({
      map: glowTexture(),
      color: P.candleGold,
      transparent: true,
      opacity: 0.7,
      blending: AdditiveBlending,
      depthWrite: false,
    }),
  );
  halo.scale.setScalar(2.4);
  halo.position.set(x, H, z);
  const pool = new Mesh(
    new CircleGeometry(1.6, 16),
    new MeshBasicMaterial({
      color: P.candleGold,
      transparent: true,
      opacity: 0.22,
      blending: AdditiveBlending,
      depthWrite: false,
    }),
  );
  pool.rotation.x = -Math.PI / 2;
  pool.scale.set(1, 0.7, 1);
  pool.position.set(x * 0.85, 0.02, z);
  pool.renderOrder = 1;
  group.add(halo, pool);
}

export interface GroundOptions {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  seed: number;
  /** Sidewalks and curb snow along the long (z) edges. */
  sidewalks: boolean;
}

/** Snowy cobbles: a pale lavender road with faint joints, scattered cobbles and snowy curbs. */
export function ground(lit: Batch, options: GroundOptions): void {
  const { x0, x1, z0, z1, seed, sidewalks } = options;
  const w = x1 - x0;
  const len = z1 - z0;
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  const flatRot: [number, number, number] = [-Math.PI / 2, 0, 0];
  lit.add(new PlaneGeometry(w, len), P.road, cx, 0, cz, flatRot);
  for (let z = z0 + 1; z < z1; z += 1.3) {
    lit.add(new PlaneGeometry(w, 0.05), P.cobbleLine, cx, 0.004, z, flatRot);
  }
  lit.add(new PlaneGeometry(0.06, len), P.cobbleLine, cx, 0.004, cz, flatRot);
  const count = Math.floor(w * len * 0.08);
  for (let i = 0; i < count; i++) {
    const r = rand(seed * 977 + i);
    const x = x0 + 0.4 + rand(seed * 131 + i * 3) * (w - 0.8);
    const z = z0 + r * len;
    lit.add(new CircleGeometry(0.16, 6), P.cobble, x, 0.006, z, flatRot, [1.6, 1, 1]);
  }
  if (!sidewalks) return;
  for (const side of [-1, 1]) {
    const inner = side * STREET.curb;
    const outer = side * STREET.halfWidth;
    const sw = Math.abs(outer - inner);
    const color = side < 0 ? P.sidewalk : P.sidewalkShade;
    lit.add(
      new BoxGeometry(sw, STREET.sidewalkHeight, len),
      color,
      (inner + outer) / 2,
      STREET.sidewalkHeight / 2,
      cz,
    );
    // Snow banked along the curb and along the house fronts: half-cylinder ridges.
    // thetaStart -PI/2 keeps the z >= 0 half and rotating -PI/2 about X lays the axis
    // along Z (the street) with that half on top, so the ridge follows the curb.
    lit.add(
      new CylinderGeometry(0.24, 0.24, len, 6, 1, false, -Math.PI / 2, Math.PI),
      P.snowWhite,
      inner,
      0.02,
      cz,
      [-Math.PI / 2, 0, 0],
    );
    lit.add(
      new CylinderGeometry(0.4, 0.4, len, 6, 1, false, -Math.PI / 2, Math.PI),
      P.snowWhite,
      outer,
      0.05,
      cz,
      [-Math.PI / 2, 0, 0],
    );
  }
}

export interface StreetSegmentOptions {
  z0: number;
  z1: number;
  seed: number;
  /** Gaps in the left (x < 0) and right rows, as world z intervals. */
  gapsLeft?: readonly (readonly [number, number])[];
  gapsRight?: readonly (readonly [number, number])[];
  /** World z of lamps; sides alternate starting on the right. */
  lamps?: readonly number[];
}

/** A straight 9 m Old Town street along +Z: cobbles, sidewalks, both house rows and gas lamps. */
export function streetSegment(
  group: Group,
  lit: Batch,
  glow: Batch,
  options: StreetSegmentOptions,
): void {
  const { z0, z1, seed } = options;
  const len = z1 - z0;
  ground(lit, { x0: -STREET.curb, x1: STREET.curb, z0, z1, seed, sidewalks: true });
  // Left row faces +X and runs towards -Z from z1; right row faces -X and runs towards +Z from z0.
  const left = new Matrix4().compose(
    new Vector3(-STREET.halfWidth, 0, z1),
    new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI / 2),
    new Vector3(1, 1, 1),
  );
  const right = new Matrix4().compose(
    new Vector3(STREET.halfWidth, 0, z0),
    new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -Math.PI / 2),
    new Vector3(1, 1, 1),
  );
  const toLeft = (g: readonly [number, number]) => [z1 - g[1], z1 - g[0]] as const;
  const toRight = (g: readonly [number, number]) => [g[0] - z0, g[1] - z0] as const;
  facadeRow(lit, glow, {
    base: left,
    length: len,
    seed,
    gaps: (options.gapsLeft ?? []).map(toLeft),
  });
  facadeRow(lit, glow, {
    base: right,
    length: len,
    seed: seed + 50,
    gaps: (options.gapsRight ?? []).map(toRight),
  });
  (options.lamps ?? []).forEach((z, i) => {
    const side = i % 2 === 0 ? 1 : -1;
    addLamp(group, lit, glow, new Vector3(side * (STREET.curb + STREET.lampInset), 0, z));
  });
}
