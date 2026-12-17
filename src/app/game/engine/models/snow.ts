import {
  BufferAttribute,
  BufferGeometry,
  Group,
  LineBasicMaterial,
  LineSegments,
  MathUtils,
  Points,
  PointsMaterial,
} from 'three';
import { SCENE_PALETTE as P } from '../materials';
import { glowTexture } from './tree';

interface Layer {
  points: Points;
  /** Box in camera space the flakes wrap around in: half-width, half-height, z range. */
  hw: number;
  hh: number;
  fall: number;
}

/** Far, mid and near flakes (camera space), like the artboard's three CSS layers. */
const LAYERS = [
  { count: 520, hw: 9, hh: 6, z0: -9, z1: -20, size: 0.11, fall: 0.9, opacity: 0.75 },
  { count: 200, hw: 3.2, hh: 2.4, z0: -3, z1: -8, size: 0.07, fall: 1.2, opacity: 0.9 },
  { count: 40, hw: 1.1, hh: 0.9, z0: -1, z1: -2.6, size: 0.05, fall: 1.6, opacity: 0.85 },
] as const;

/** Sideways speed at full gust (m/s, to the right like the artboard's streaks). */
const GUST_SPEED = 9;
const STREAKS = 10;

export interface Snow {
  /** Attach to the camera: the flakes travel with her. */
  readonly group: Group;
  /** 0 calm, ~0.6 warning, 1 gust. */
  setWind(level: number): void;
  update(dt: number, elapsed: number): void;
}

/** Deterministic pseudo-random in [0, 1). */
function rand(i: number): number {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Falling snow in three layers around the camera, plus wind streaks. In a gust the
 * snow blows sideways and the streaks show. Under reduced motion the flakes stand
 * still and the streaks appear without moving.
 */
export function buildSnow(reducedMotion: boolean): Snow {
  const group = new Group();
  group.name = 'snow';
  const map = glowTexture();
  const layers: Layer[] = LAYERS.map((cfg, li) => {
    const v = new Float32Array(cfg.count * 3);
    for (let i = 0; i < cfg.count; i++) {
      v[i * 3] = (rand(i + li * 1000) * 2 - 1) * cfg.hw;
      v[i * 3 + 1] = (rand(i * 3 + li * 7000) * 2 - 1) * cfg.hh;
      v[i * 3 + 2] = MathUtils.lerp(cfg.z0, cfg.z1, rand(i * 7 + li * 13000));
    }
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(v, 3));
    const points = new Points(
      geo,
      new PointsMaterial({
        color: P.snowWhite,
        size: cfg.size,
        map,
        transparent: true,
        opacity: cfg.opacity,
        depthWrite: false,
        fog: false,
      }),
    );
    points.frustumCulled = false;
    points.renderOrder = 5;
    group.add(points);
    return { points, hw: cfg.hw, hh: cfg.hh, fall: cfg.fall };
  });

  // Wind streaks: thin lines at ~3 m, sloping down to the right.
  const sv = new Float32Array(STREAKS * 6);
  for (let i = 0; i < STREAKS; i++) {
    const x = (rand(i + 50) * 2 - 1) * 1.6;
    const y = (rand(i + 90) * 2 - 1) * 1.4 + 0.3;
    sv.set([x, y, -3, x + 0.55, y - 0.08, -3], i * 6);
  }
  const streakGeo = new BufferGeometry();
  streakGeo.setAttribute('position', new BufferAttribute(sv, 3));
  const streakMat = new LineBasicMaterial({
    color: P.snow,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    fog: false,
  });
  const streaks = new LineSegments(streakGeo, streakMat);
  streaks.frustumCulled = false;
  streaks.renderOrder = 6;
  group.add(streaks);

  let wind = 0;
  let level = 0;
  const apply = () => {
    streakMat.opacity = 0.55 * MathUtils.clamp((level - 0.3) / 0.5, 0, 1);
    streaks.visible = streakMat.opacity > 0.01;
  };

  return {
    group,
    setWind(next: number): void {
      wind = next;
      if (reducedMotion) {
        level = next;
        apply();
      }
    },
    update(dt: number, elapsed: number): void {
      if (reducedMotion) return;
      level = MathUtils.damp(level, wind, 2.5, dt);
      apply();
      const sideways = GUST_SPEED * level * level;
      for (const layer of layers) {
        const pos = layer.points.geometry.getAttribute('position') as BufferAttribute;
        const fall = layer.fall * (1 - 0.5 * level);
        for (let i = 0; i < pos.count; i++) {
          let x = pos.getX(i) + (Math.sin(elapsed * 0.8 + i) * 0.15 + sideways) * dt;
          let y = pos.getY(i) - fall * dt;
          if (y < -layer.hh) y += 2 * layer.hh;
          if (x > layer.hw) x -= 2 * layer.hw;
          else if (x < -layer.hw) x += 2 * layer.hw;
          pos.setXY(i, x, y);
        }
        pos.needsUpdate = true;
      }
      // Streaks run left to right and wrap.
      streaks.position.x = ((elapsed * 2.2) % 1.2) - 0.6;
    },
  };
}
