import {
  BoxGeometry,
  BufferGeometry,
  CircleGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  Group,
  IcosahedronGeometry,
  Material,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  Vector3,
} from 'three';
import { NPC_PALETTE as K, flat, unlit } from '../materials';

/** Procedural poses (docs/3-npc.md). `walk` carries a prop in one hand at his side. */
export type KubaPose = 'idle' | 'talk' | 'give' | 'cheer' | 'walk';
export type KubaOutfit = 'home' | 'outdoor';

export interface Kuba {
  /** Feet at y = 0, facing +Z. */
  readonly group: Group;
  /** Attaches a held prop (the ornament box): it follows the hands per pose. */
  hold(prop: Object3D | null): void;
  setPose(pose: KubaPose): void;
  update(dt: number, elapsed: number): void;
}

interface PoseTarget {
  /** Shoulder forward rotation (negative = forward/up) and outward spread. */
  shoulderX: number;
  shoulderZ: number;
  elbowX: number;
  /** Where the held prop sits, relative to the feet. */
  prop: Vector3;
  propTilt: number;
}

const HOLD: PoseTarget = {
  shoulderX: -0.42,
  shoulderZ: 0.16,
  elbowX: -1.15,
  prop: new Vector3(0, 0.97, 0.36),
  propTilt: 0.25,
};

const POSES: Record<KubaPose, PoseTarget> = {
  idle: HOLD,
  talk: HOLD,
  give: {
    shoulderX: -1.05,
    shoulderZ: 0.14,
    elbowX: -0.55,
    prop: new Vector3(0, 1.17, 0.56),
    propTilt: 0.45,
  },
  cheer: {
    shoulderX: -2.75,
    shoulderZ: 0.38,
    elbowX: -0.35,
    // The box rests on the floor beside him.
    prop: new Vector3(0.48, 0.0, 0.2),
    propTilt: 0,
  },
  walk: {
    shoulderX: -0.12,
    shoulderZ: 0.1,
    elbowX: -0.25,
    // A lantern hangs from his right hand.
    prop: new Vector3(-0.27, 0.84, 0.1),
    propTilt: 0,
  },
};

/** Hip swing while walking (radians) and steps per second. */
const STRIDE = 0.32;
const STEP_HZ = 1.7;

/** Seconds a pose blend takes (cut under reduced motion). */
const BLEND_S = 0.35;

function part(geo: BufferGeometry, color: string, x = 0, y = 0, z = 0): Mesh {
  const m = new Mesh(geo, flat(color));
  m.position.set(x, y, z);
  return m;
}

function dark(geo: BufferGeometry, mat: Material, x: number, y: number, z: number): Mesh {
  const m = new Mesh(geo, mat);
  m.position.set(x, y, z);
  return m;
}

/**
 * Kuba, the companion NPC: a ~1.80 m low-poly figure built from primitives in the
 * NPC palette. Dark brown curls, black rectangular glasses, stubble, a slight smirk;
 * at home a berry-red sweater with a white patterned band and dark jeans.
 */
export function buildKuba(outfit: KubaOutfit, reducedMotion: boolean): Kuba {
  const group = new Group();
  group.name = 'kuba';
  const top = outfit === 'home' ? K.sweater : K.coat;
  const topShade = outfit === 'home' ? K.sweaterShade : K.coat;

  // Legs and shoes, pivoting at the hip so he can walk.
  const hips = [-1, 1].map((side) => {
    const hip = new Group();
    hip.position.set(side * 0.095, 0.9, 0);
    const leg = part(new CylinderGeometry(0.075, 0.062, 0.82, 6), K.jeans, 0, -0.41, 0);
    const shoe = part(new BoxGeometry(0.11, 0.08, 0.24), K.shoes, side * 0.005, -0.86, 0.04);
    hip.add(leg, shoe);
    group.add(hip);
    return { side, hip };
  });
  group.add(part(new CylinderGeometry(0.17, 0.17, 0.12, 8), K.jeans, 0, 0.9, 0));

  // Torso (pivot at the waist, sways a little).
  const torso = new Group();
  torso.position.y = 0.92;
  group.add(torso);
  const chest = part(new CylinderGeometry(0.205, 0.18, 0.56, 8), top, 0, 0.28, 0);
  chest.scale.z = 0.62;
  const hem = part(new CylinderGeometry(0.183, 0.183, 0.05, 8), K.sweaterRib, 0, 0.025, 0);
  hem.scale.z = 0.64;
  const collar = part(new CylinderGeometry(0.075, 0.09, 0.05, 8), K.sweaterRib, 0, 0.57, 0);
  torso.add(chest, hem, collar);
  if (outfit === 'home') {
    const band = part(new CylinderGeometry(0.207, 0.2, 0.1, 8), K.sweaterBand, 0, 0.2, 0);
    band.scale.z = 0.64;
    torso.add(band);
    // Red diamonds across the front of the band.
    for (let i = -3; i <= 3; i++) {
      const a = i * 0.32;
      const d = part(new BoxGeometry(0.035, 0.035, 0.01), K.sweater);
      d.position.set(Math.sin(a) * 0.205, 0.2, Math.cos(a) * 0.205 * 0.64 + 0.004);
      d.rotation.set(0, a, Math.PI / 4);
      torso.add(d);
    }
  } else {
    const scarf = part(new CylinderGeometry(0.1, 0.12, 0.09, 8), K.scarf, 0, 0.55, 0.01);
    const end = part(new BoxGeometry(0.07, 0.26, 0.02), K.scarf, 0.06, 0.38, 0.13);
    const stripe = part(new BoxGeometry(0.072, 0.02, 0.022), K.scarfStripe, 0.06, 0.3, 0.13);
    torso.add(scarf, end, stripe);
  }

  // Arms: shoulder and elbow pivots.
  const arms = [-1, 1].map((side) => {
    const shoulder = new Group();
    shoulder.position.set(side * 0.235, 0.5, 0);
    const upper = part(new CylinderGeometry(0.055, 0.05, 0.3, 6), top, 0, -0.15, 0);
    const elbow = new Group();
    elbow.position.y = -0.3;
    const fore = part(new CylinderGeometry(0.05, 0.045, 0.26, 6), topShade, 0, -0.13, 0);
    const cuff = part(new CylinderGeometry(0.048, 0.048, 0.04, 6), K.sweaterRib, 0, -0.255, 0);
    const hand = part(new IcosahedronGeometry(0.045, 0), K.skin, 0, -0.3, 0);
    hand.scale.set(0.9, 1.1, 0.7);
    elbow.add(fore, cuff, hand);
    shoulder.add(upper, elbow);
    torso.add(shoulder);
    return { side, shoulder, elbow };
  });

  // Neck and head.
  torso.add(part(new CylinderGeometry(0.05, 0.055, 0.08, 6), K.skin, 0, 0.6, 0));
  const head = new Group();
  head.position.y = 0.63;
  torso.add(head);
  const skull = part(new IcosahedronGeometry(0.115, 1), K.skin, 0, 0.13, 0);
  skull.scale.set(0.92, 1.12, 0.98);
  const jaw = part(new IcosahedronGeometry(0.09, 1), K.skinShade, 0, 0.07, 0.02);
  jaw.scale.set(0.95, 0.75, 0.95);
  const ears = [-1, 1].map((s) =>
    part(new IcosahedronGeometry(0.025, 0), K.skinShade, s * 0.105, 0.13, 0),
  );
  head.add(skull, jaw, ...ears);

  // Hair: curls with volume on top, fringe on the forehead, shorter sides.
  const curls: [number, number, number, number, string][] = [
    [0, 0.255, -0.01, 0.08, K.hair],
    [-0.06, 0.245, 0.03, 0.06, K.hairLight],
    [0.06, 0.25, 0.02, 0.062, K.hair],
    [-0.03, 0.235, 0.075, 0.05, K.hair],
    [0.035, 0.23, 0.08, 0.048, K.hairLight],
    [0, 0.23, -0.07, 0.07, K.hair],
    [-0.085, 0.2, -0.03, 0.05, K.hair],
    [0.085, 0.2, -0.03, 0.05, K.hair],
    [-0.01, 0.205, 0.1, 0.035, K.hair],
  ];
  for (const [x, y, z, r, c] of curls) head.add(part(new DodecahedronGeometry(r, 0), c, x, y, z));
  // Stubble, moustache, chin beard.
  const beard = part(new IcosahedronGeometry(0.075, 1), K.hair, 0, 0.055, 0.035);
  beard.scale.set(1.05, 0.6, 0.9);
  head.add(beard);
  head.add(part(new BoxGeometry(0.06, 0.012, 0.02), K.hair, 0, 0.083, 0.105));

  // Face: smiling eye arcs, a smirk, and the black rectangular glasses.
  const ink = unlit(K.glasses);
  const eyeGeo = new BoxGeometry(0.026, 0.006, 0.004);
  for (const s of [-1, 1]) {
    const eye = dark(eyeGeo, ink, s * 0.042, 0.142, 0.113);
    eye.rotation.z = s * -0.25;
    head.add(eye);
  }
  const smile = dark(new BoxGeometry(0.04, 0.006, 0.004), ink, 0.008, 0.062, 0.112);
  smile.rotation.z = -0.18;
  head.add(smile);
  const frame = new MeshBasicMaterial({ color: K.glasses });
  for (const s of [-1, 1]) {
    const cx = s * 0.045;
    head.add(dark(new BoxGeometry(0.06, 0.007, 0.006), frame, cx, 0.168, 0.118));
    head.add(dark(new BoxGeometry(0.06, 0.007, 0.006), frame, cx, 0.12, 0.118));
    head.add(dark(new BoxGeometry(0.007, 0.05, 0.006), frame, cx - 0.03, 0.144, 0.118));
    head.add(dark(new BoxGeometry(0.007, 0.05, 0.006), frame, cx + 0.03, 0.144, 0.118));
    head.add(dark(new BoxGeometry(0.006, 0.006, 0.11), frame, s * 0.1, 0.16, 0.065));
  }
  head.add(dark(new BoxGeometry(0.03, 0.006, 0.006), frame, 0, 0.16, 0.118));

  if (outfit === 'outdoor') {
    const beanie = part(new CylinderGeometry(0.1, 0.125, 0.12, 8), K.beanie, 0, 0.255, -0.005);
    const bobble = part(new IcosahedronGeometry(0.035, 0), K.bobble, 0, 0.34, -0.005);
    head.add(beanie, bobble);
  }

  // A soft contact shadow.
  const shadow = new Mesh(
    new CircleGeometry(0.32, 12),
    new MeshBasicMaterial({ color: K.jeans, transparent: true, opacity: 0.18, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.003;
  group.add(shadow);

  // Pose state: current values blend towards the target.
  let pose: KubaPose = 'idle';
  let poseTime = 0;
  const current = { ...HOLD, prop: HOLD.prop.clone() };
  let prop: Object3D | null = null;

  const apply = (elapsed: number) => {
    for (const { side, shoulder, elbow } of arms) {
      shoulder.rotation.set(current.shoulderX, 0, side * current.shoulderZ);
      elbow.rotation.set(current.elbowX, 0, 0);
    }
    if (prop) {
      prop.position.copy(current.prop);
      prop.rotation.set(current.propTilt, 0, 0);
    }
    const walking = pose === 'walk' && !reducedMotion;
    for (const { side, hip } of hips) {
      hip.rotation.x = walking ? Math.sin(poseTime * STEP_HZ * Math.PI * 2) * STRIDE * side : 0;
    }
    if (reducedMotion) {
      head.rotation.set(0, 0, 0);
      torso.position.y = 0.92;
      return;
    }
    const breathe = Math.sin(elapsed * 1.6) * 0.006;
    const talking = pose === 'talk' || pose === 'give';
    head.rotation.set(
      talking ? Math.sin(elapsed * 5.2) * 0.05 : Math.sin(elapsed * 0.7) * 0.02,
      Math.sin(elapsed * 0.45) * 0.08,
      talking ? Math.sin(elapsed * 2.3) * 0.05 : 0,
    );
    const hop = pose === 'cheer' && poseTime < 1.8 ? Math.abs(Math.sin(poseTime * 7)) * 0.05 : 0;
    const bob = walking ? Math.abs(Math.sin(poseTime * STEP_HZ * Math.PI * 2)) * 0.025 : 0;
    torso.position.y = 0.92 + breathe;
    group.position.y = hop + bob;
  };

  return {
    group,
    hold(next: Object3D | null): void {
      if (prop) group.remove(prop);
      prop = next;
      if (prop) group.add(prop);
      apply(0);
    },
    setPose(next: KubaPose): void {
      if (next === pose) return;
      pose = next;
      poseTime = 0;
    },
    update(dt: number, elapsed: number): void {
      poseTime += dt;
      const target = POSES[pose];
      const k = reducedMotion ? 1 : 1 - Math.exp(-dt / (BLEND_S / 4));
      current.shoulderX = MathUtils.lerp(current.shoulderX, target.shoulderX, k);
      current.shoulderZ = MathUtils.lerp(current.shoulderZ, target.shoulderZ, k);
      current.elbowX = MathUtils.lerp(current.elbowX, target.elbowX, k);
      current.propTilt = MathUtils.lerp(current.propTilt, target.propTilt, k);
      current.prop.lerp(target.prop, k);
      apply(elapsed);
    },
  };
}
