import {
  AdditiveBlending,
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  Group,
  IcosahedronGeometry,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PointLight,
  Sprite,
  SpriteMaterial,
  TorusGeometry,
} from 'three';
import { NPC_PALETTE as K, SCENE_PALETTE as P, flat, unlit } from '../materials';
import { glowTexture } from './tree';

/** How her flame looks (mirrors FlameState in the ch2 walk; no import from scenes). */
export type LanternFlame = 'unlit' | 'lit' | 'steady' | 'flicker';

export interface Lantern {
  /** Origin at the top of the handle (where a hand holds it), hanging down -Y. */
  readonly group: Group;
  /** The flame's centre, for hotspots and the relight. */
  readonly flameAnchor: Object3D;
  setFlame(flame: LanternFlame): void;
  update(dt: number, elapsed: number): void;
}

export interface LanternOptions {
  /** Adds a small warm point light (only for lanterns near the camera). */
  light?: boolean;
  reducedMotion: boolean;
  /** Start lit (Kuba's, the volunteer's) or unlit (hers at the chapel). */
  lit?: boolean;
}

/**
 * A black candle lantern (about 0.16 m tall): handle ring, cap with a snowy top,
 * pale glass, a candle and a flame with a soft glow. The flame flickers, steadies
 * while she protects it, shrinks and trembles when the wind gets it.
 */
export function buildLantern(options: LanternOptions): Lantern {
  const { reducedMotion } = options;
  const group = new Group();
  group.name = 'lantern';
  const iron = flat(P.iron);
  const handle = new Mesh(new TorusGeometry(0.022, 0.004, 4, 10, Math.PI), iron);
  handle.position.y = -0.022;
  const cap = new Mesh(new ConeGeometry(0.042, 0.03, 4), iron);
  cap.rotation.y = Math.PI / 4;
  cap.position.y = -0.04;
  const snowCap = new Mesh(new CylinderGeometry(0.02, 0.028, 0.008, 8), unlit(P.snow));
  snowCap.position.y = -0.026;
  const body = new Group();
  body.position.y = -0.105;
  const H = 0.09;
  const W = 0.058;
  for (const [x, z] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ]) {
    const post = new Mesh(new BoxGeometry(0.006, H, 0.006), iron);
    post.position.set((x * W) / 2, 0, (z * W) / 2);
    body.add(post);
  }
  const glassMat = new MeshBasicMaterial({
    color: P.goldPale,
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
  });
  const glass = new Mesh(new BoxGeometry(W * 0.96, H * 0.96, W * 0.96), glassMat);
  body.add(glass);
  const base = new Mesh(new BoxGeometry(W + 0.012, 0.012, W + 0.012), iron);
  base.position.y = -H / 2 - 0.006;
  const top = new Mesh(new BoxGeometry(W + 0.006, 0.008, W + 0.006), iron);
  top.position.y = H / 2 + 0.004;
  body.add(base, top);
  const candle = new Mesh(new CylinderGeometry(0.009, 0.009, 0.03, 8), flat(P.icing));
  candle.position.y = -H / 2 + 0.015;
  body.add(candle);

  const flame = new Group();
  flame.position.y = -H / 2 + 0.032;
  const outer = new Mesh(new IcosahedronGeometry(0.011, 1), unlit(K.flame));
  outer.scale.set(0.8, 1.7, 0.8);
  outer.position.y = 0.014;
  const core = new Mesh(new IcosahedronGeometry(0.006, 0), unlit(P.flameCore));
  core.scale.set(0.8, 1.5, 0.8);
  core.position.y = 0.01;
  flame.add(outer, core);
  body.add(flame);

  const glowMat = new SpriteMaterial({
    map: glowTexture(),
    color: P.candleGold,
    transparent: true,
    opacity: 0.8,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const glow = new Sprite(glowMat);
  glow.scale.setScalar(0.3);
  glow.position.y = -H / 2 + 0.05;
  body.add(glow);
  group.add(handle, cap, snowCap, body);

  const light = options.light ? new PointLight(P.candleGold, 0, 2.2, 1.6) : null;
  if (light) {
    light.position.copy(flame.position);
    body.add(light);
  }

  const flameAnchor = new Object3D();
  flameAnchor.position.y = flame.position.y + 0.014;
  body.add(flameAnchor);

  let state: LanternFlame = options.lit ? 'lit' : 'unlit';
  /** Smoothed brightness 0..1 (the relight fades up, a gust dims). */
  let level = state === 'unlit' ? 0 : 1;

  const targetLevel = () => (state === 'unlit' ? 0 : state === 'flicker' ? 0.5 : 1);

  const apply = (elapsed: number) => {
    flame.visible = level > 0.02;
    const shrink = state === 'flicker' ? 0.6 : 1;
    let sx = 1;
    let sy = 1;
    let lean = 0.17; // skewX(10deg) under reduced motion
    if (!reducedMotion) {
      const speed = state === 'flicker' ? 34 : state === 'steady' ? 5 : 14;
      const amp = state === 'flicker' ? 0.28 : state === 'steady' ? 0.04 : 0.1;
      sy = 1 + Math.sin(elapsed * speed) * amp + Math.sin(elapsed * speed * 1.7) * amp * 0.5;
      sx = 1 - (sy - 1) * 0.5;
      lean = state === 'steady' ? 0.05 : 0.1 + Math.sin(elapsed * speed * 0.6) * 0.18;
    }
    flame.scale.set(sx * shrink * level, sy * shrink * level, sx * shrink * level);
    flame.rotation.z = -lean;
    glowMat.opacity = 0.8 * level * (state === 'flicker' ? 0.6 : 1);
    glow.scale.setScalar(0.3 * (0.6 + 0.4 * level));
    glassMat.opacity = 0.2 + 0.2 * level;
    if (light) light.intensity = 1.2 * level;
  };
  apply(0);

  return {
    group,
    flameAnchor,
    setFlame(next: LanternFlame): void {
      state = next;
      if (reducedMotion) level = targetLevel();
    },
    update(dt: number, elapsed: number): void {
      const target = targetLevel();
      level = reducedMotion ? target : MathUtils.damp(level, target, 6, dt);
      apply(elapsed);
    },
  };
}

export interface Arm {
  /** Attach to the camera; place with `place()`. */
  readonly group: Group;
  readonly lantern: Lantern;
  /** 0 calm .. 1 gust: how hard the lantern swings. */
  setWind(level: number): void;
  update(dt: number, elapsed: number): void;
}

/**
 * Her first-person arm, lower right: a berry sleeve with a cream cuff and a green
 * mitten holding the lantern, which swings around its handle in the wind
 * (a fixed 6° tilt under reduced motion).
 */
export function buildArm(reducedMotion: boolean): Arm {
  const group = new Group();
  group.name = 'arm';
  // The hand is the group origin; the sleeve runs down and to the right, out of frame.
  const sleeve = new Group();
  const upper = new Mesh(new CylinderGeometry(0.05, 0.075, 0.5, 7), flat(P.sleeve));
  upper.position.y = -0.25;
  const seam = new Mesh(
    new CylinderGeometry(0.051, 0.076, 0.5, 7, 1, true, 0, 0.5),
    flat(P.sleeveDark),
  );
  seam.position.y = -0.25;
  const cuff = new Mesh(new CylinderGeometry(0.052, 0.052, 0.04, 8), flat(P.cream));
  cuff.position.y = -0.005;
  sleeve.add(upper, seam, cuff);
  sleeve.rotation.set(-0.5, 0, 0.95);
  sleeve.position.set(0.02, -0.02, 0.02);
  const mitten = new Mesh(new IcosahedronGeometry(0.042, 1), flat(P.pineGreen));
  mitten.scale.set(1.1, 0.85, 0.9);
  const thumb = new Mesh(new IcosahedronGeometry(0.018, 0), flat(P.mittenShade));
  thumb.position.set(-0.035, 0.006, 0.01);
  group.add(sleeve, mitten, thumb);

  const lantern = buildLantern({ reducedMotion, light: true });
  const pivot = new Group();
  pivot.position.y = -0.012;
  pivot.add(lantern.group);
  group.add(pivot);

  let wind = 0;
  let windLevel = 0;
  return {
    group,
    lantern,
    setWind(level: number): void {
      wind = level;
      if (reducedMotion) windLevel = level;
    },
    update(dt: number, elapsed: number): void {
      windLevel = reducedMotion ? wind : MathUtils.damp(windLevel, wind, 3, dt);
      if (reducedMotion) {
        pivot.rotation.z = MathUtils.degToRad(-6);
      } else {
        // A gentle sway, and a stronger irregular swing in a gust (like the artboard's keyframes).
        const calm = Math.sin(elapsed * 1.3) * 0.05;
        const gust =
          (Math.sin(elapsed * 3.3) * 0.12 + Math.sin(elapsed * 5.1 + 1) * 0.06 - 0.1) * windLevel;
        pivot.rotation.z = calm + gust;
        pivot.rotation.x = Math.sin(elapsed * 0.9) * 0.03;
      }
      lantern.update(dt, elapsed);
    },
  };
}
