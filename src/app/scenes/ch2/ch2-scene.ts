// Lazy chunk: the only ch2 file that imports Three.js (with the engine and models).
import {
  BackSide,
  Color,
  DirectionalLight,
  Float32BufferAttribute,
  Fog,
  Group,
  HemisphereLight,
  MathUtils,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Quaternion,
  SphereGeometry,
  Vector3,
} from 'three';
import { EYE_HEIGHT, LookCamera, LookLimits, LookSubject } from '../../game/engine/camera';
import { Engine } from '../../game/engine/engine';
import { SCENE_PALETTE as P } from '../../game/engine/materials';
import { Batch } from '../../game/engine/models/batch';
import { SIDEBOARD_X, buildFlat } from '../../game/engine/models/flat';
import {
  buildCastle,
  buildChapel,
  buildFrontDoor,
  buildTyn,
} from '../../game/engine/models/landmarks';
import { buildKuba } from '../../game/engine/models/npc-kuba';
import { buildArm, buildLantern } from '../../game/engine/models/lantern';
import { buildSnow } from '../../game/engine/models/snow';
import { buildStall } from '../../game/engine/models/stalls';
import { STREET, facadeRow, ground, streetSegment } from '../../game/engine/models/street';
import { buildTram } from '../../game/engine/models/tram';
import { buildVolunteer } from '../../game/engine/models/volunteer';
import type { ScreenPoint } from '../ch1/ch1-scene.types';
import type { FlameState } from './ch2-walk';
import {
  Ch2Pose,
  Ch2Scene,
  Ch2SceneOptions,
  Ch2View,
  Ch2Viewpoint,
  WindLevel,
} from './ch2-scene.types';

const deg = MathUtils.degToRad;

/** The flat sits far off the street; the walk fades into it. */
const FLAT_OFFSET = new Vector3(200, 0, 0);
/** Kuba walks this far ahead of her, hugging the left edge of the frame. */
const KUBA_AHEAD = 2.6;
/** Where her lantern hand sits in the frame (NDC) and how far in front of the eye. */
const HAND_NDC = { x: 0.55, y: -0.14, depth: 0.85 };
const WIND: Record<WindLevel, number> = { calm: 0, warning: 0.6, gust: 1 };
/** A talk pose relaxes back to idle after this long. */
const TALK_S = 2.2;

// World layout (metres). The street runs along +Z from the chapel to the Old Town Square.
const CHAPEL_Z = -30;
const SQUARE = { z0: 30, z1: 47, half: 13, rails: 43.5 } as const;
const STREET2 = { z0: 47, z1: 70 } as const;
const HOME_DOOR_Z = 62.5;
const TYN_Z = 128;
const VOLUNTEER = new Vector3(0.2, 0, -6.2);

interface ViewpointDef {
  position: Vector3;
  /** Base heading (0 = -Z, positive = to the right). */
  yaw: number;
  /** The hotspot kept in frame here (world). */
  subject: Vector3 | null;
}

const at = (x: number, z: number) => new Vector3(x, EYE_HEIGHT, z);

export const createCh2Scene = (host: HTMLElement, options: Ch2SceneOptions): Ch2Scene => {
  const engine = new Engine(host);
  try {
    return build(engine, options.reducedMotion);
  } catch (e) {
    engine.dispose();
    throw e;
  }
};

/** A gradient sky dome by elevation: violet night overhead, mauve at the horizon. */
function skyDome(): Mesh {
  const geo = new SphereGeometry(450, 24, 16);
  const pos = geo.getAttribute('position');
  const stops: [number, Color][] = [
    [0, new Color(P.duskHorizon)],
    [deg(3), new Color(P.duskMauve)],
    [deg(14), new Color(P.duskViolet)],
    [deg(40), new Color(P.duskVioletDeep)],
  ];
  const colors: number[] = [];
  for (let i = 0; i < pos.count; i++) {
    const el = Math.asin(MathUtils.clamp(pos.getY(i) / 450, -1, 1));
    let c = stops[0][1];
    for (let s = 1; s < stops.length; s++) {
      const [a, ca] = stops[s - 1];
      const [b, cb] = stops[s];
      if (el >= a) c = el >= b ? cb : ca.clone().lerp(cb, (el - a) / (b - a));
    }
    colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new Float32BufferAttribute(colors, 3));
  const dome = new Mesh(
    geo,
    new MeshBasicMaterial({ vertexColors: true, side: BackSide, fog: false, depthWrite: false }),
  );
  dome.renderOrder = -1;
  return dome;
}

/** Old Town from the chapel to the Týn: streets, the square with stalls and the tram. */
function buildOldTown(world: Group) {
  const lit = new Batch();
  const glow = new Batch();
  streetSegment(world, lit, glow, {
    z0: CHAPEL_Z,
    z1: SQUARE.z0,
    seed: 1,
    lamps: [-22, -11, -1, 9, 20, 28],
  });
  // The little square: wider cobbles, houses set back, a side street for the tram.
  ground(lit, {
    x0: -SQUARE.half,
    x1: SQUARE.half,
    z0: SQUARE.z0,
    z1: SQUARE.z1,
    seed: 3,
    sidewalks: false,
  });
  const rot = (x: number, z: number, ry: number) =>
    new Matrix4().compose(
      new Vector3(x, 0, z),
      new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), ry),
      new Vector3(1, 1, 1),
    );
  const len = SQUARE.z1 - SQUARE.z0;
  const railGap = [SQUARE.rails - SQUARE.z0 - 2.5, SQUARE.rails - SQUARE.z0 + 2.5] as const;
  facadeRow(lit, glow, {
    base: rot(-SQUARE.half, SQUARE.z1, Math.PI / 2),
    length: len,
    seed: 7,
    gaps: [[len - railGap[1], len - railGap[0]]],
  });
  facadeRow(lit, glow, {
    base: rot(SQUARE.half, SQUARE.z0, -Math.PI / 2),
    length: len,
    seed: 8,
    gaps: [railGap],
  });
  const side = SQUARE.half - STREET.halfWidth;
  facadeRow(lit, glow, { base: rot(-SQUARE.half, SQUARE.z0, 0), length: side, seed: 9 });
  facadeRow(lit, glow, { base: rot(STREET.halfWidth, SQUARE.z0, 0), length: side, seed: 10 });
  facadeRow(lit, glow, {
    base: rot(-STREET.halfWidth, SQUARE.z1, Math.PI),
    length: side,
    seed: 11,
  });
  facadeRow(lit, glow, { base: rot(SQUARE.half, SQUARE.z1, Math.PI), length: side, seed: 12 });
  for (const dz of [-0.7, 0.7]) {
    lit.add(new PlaneGeometry(SQUARE.half * 2 + 10, 0.08), P.iron, 0, 0.008, SQUARE.rails + dz, [
      -Math.PI / 2,
      0,
      0,
    ]);
  }
  // Second street, with a gap on the right for their house.
  streetSegment(world, lit, glow, {
    z0: STREET2.z0,
    z1: STREET2.z1,
    seed: 4,
    gapsRight: [[HOME_DOOR_Z - 4.5, HOME_DOOR_Z + 4.5]],
    lamps: [49, 55, 68],
  });
  // The Old Town Square opening out towards the Týn.
  ground(lit, { x0: -32, x1: 32, z0: STREET2.z1, z1: 150, seed: 6, sidewalks: false });
  facadeRow(lit, glow, { base: rot(-32, 150, Math.PI / 2), length: 80, seed: 13, floors: [4, 4] });
  facadeRow(lit, glow, {
    base: rot(32, STREET2.z1, -Math.PI / 2),
    length: 80,
    seed: 14,
    floors: [4, 4],
  });
  facadeRow(lit, glow, { base: rot(-32, STREET2.z1, 0), length: 32 - STREET.halfWidth, seed: 15 });
  facadeRow(lit, glow, {
    base: rot(STREET.halfWidth, STREET2.z1, 0),
    length: 32 - STREET.halfWidth,
    seed: 16,
  });
  world.add(lit.lit(), glow.unlit());

  const chapel = buildChapel();
  chapel.position.z = CHAPEL_Z;
  const tyn = buildTyn();
  tyn.position.z = TYN_Z;
  const castle = buildCastle();
  castle.position.set(-70, 0, 340);
  castle.rotation.y = Math.PI;
  const door = buildFrontDoor();
  door.group.position.set(STREET.halfWidth, 0, HOME_DOOR_Z);
  door.group.rotation.y = -Math.PI / 2;
  world.add(chapel, tyn, castle, door.group);

  const stalls: [number, number, number, 'red' | 'green'][] = [
    [-7.5, 35, Math.PI / 2, 'red'],
    [7.5, 35.5, -Math.PI / 2, 'green'],
    [-8, 39, Math.PI / 2, 'green'],
    [8, 39.5, -Math.PI / 2, 'red'],
  ];
  for (const [x, z, ry, roof] of stalls) {
    const stall = buildStall(roof);
    stall.position.set(x, 0, z);
    stall.rotation.y = ry;
    world.add(stall);
  }
  return { door };
}

function build(engine: Engine, reducedMotion: boolean): Ch2Scene {
  const scene = engine.scene;
  scene.background = new Color(P.duskViolet);
  scene.fog = new Fog(P.duskMauve, 45, 230);

  const world = new Group();
  world.name = 'old-town';
  scene.add(world);
  const streetLights = new Group();
  streetLights.add(new HemisphereLight('#f1eaf7', '#9a8cb0', 2.5));
  const dusk = new DirectionalLight('#ffd9c8', 0.7);
  dusk.position.set(-20, 30, 40);
  streetLights.add(dusk, dusk.target);
  world.add(streetLights);
  const { door } = buildOldTown(world);
  scene.updateMatrixWorld(true);

  const volunteer = buildVolunteer(reducedMotion);
  volunteer.group.position.copy(VOLUNTEER);
  volunteer.group.rotation.y = Math.atan2(-VOLUNTEER.x, -VOLUNTEER.z);
  world.add(volunteer.group);

  const tram = buildTram(SQUARE.half + 9, reducedMotion);
  tram.group.position.z = SQUARE.rails;
  world.add(tram.group);

  const flat = buildFlat('odpoledne', reducedMotion);
  flat.group.position.copy(FLAT_OFFSET);
  flat.group.visible = false;
  scene.add(flat.group);
  const homeKuba = buildKuba('home', reducedMotion);
  homeKuba.group.position.copy(FLAT_OFFSET).add(new Vector3(SIDEBOARD_X - 0.95, 0, -0.9));
  homeKuba.group.rotation.y = 0.7;
  scene.add(homeKuba.group);
  homeKuba.group.visible = false;

  const kuba = buildKuba('outdoor', reducedMotion);
  const kubaLantern = buildLantern({ reducedMotion, lit: true });
  kubaLantern.group.scale.setScalar(1.5);
  kuba.hold(kubaLantern.group);
  kuba.setPose('idle');
  scene.add(kuba.group);

  scene.updateMatrixWorld(true);
  const lanternWorld = volunteer.lantern.flameAnchor.getWorldPosition(new Vector3());
  const doorStep = door.step.getWorldPosition(new Vector3());
  const candleWorld = () => flat.sideboard!.candleTop.getWorldPosition(new Vector3());

  const VIEWPOINTS: Record<Ch2Viewpoint, ViewpointDef> = {
    chapel: { position: at(0, 0), yaw: 0, subject: lanternWorld },
    chapelOut: { position: at(0, 0), yaw: Math.PI, subject: new Vector3(0, 0, 9) },
    street: { position: at(0, 14), yaw: Math.PI, subject: new Vector3(0, 0, 23) },
    square: { position: at(0, 31), yaw: Math.PI, subject: new Vector3(0, 0, 40) },
    tyn: { position: at(0, 54), yaw: Math.PI, subject: new Vector3(-0.8, 0, 61) },
    door: { position: at(-3.2, HOME_DOOR_Z), yaw: Math.PI / 2, subject: doorStep },
    home: {
      position: new Vector3(SIDEBOARD_X, EYE_HEIGHT, 2.4).add(FLAT_OFFSET),
      yaw: 0,
      subject: candleWorld(),
    },
  };

  const limitsFor = (v: ViewpointDef): LookLimits => ({
    yaw: v.yaw,
    pitch: 0,
    yawRange: deg(18),
    pitchMin: deg(-4),
    pitchMax: deg(4),
  });
  const subjectFor = (v: ViewpointDef): LookSubject | null => {
    if (!v.subject) return null;
    const dx = v.subject.x - v.position.x;
    const dz = v.subject.z - v.position.z;
    let yaw = Math.atan2(dx, -dz);
    // Keep the bearing on the same turn as the base heading.
    while (yaw - v.yaw > Math.PI) yaw -= 2 * Math.PI;
    while (yaw - v.yaw < -Math.PI) yaw += 2 * Math.PI;
    return { yaw, halfWidth: Math.atan(0.6 / Math.hypot(dx, dz)) };
  };

  let current: Ch2Viewpoint = 'chapel';
  const start = VIEWPOINTS.chapel;
  const look = new LookCamera(
    start.position,
    limitsFor(start),
    reducedMotion,
    subjectFor(start),
    60,
    {
      shift: 0.02,
      far: 700,
    },
  );
  const camera = look.camera;
  scene.add(camera);
  engine.setCamera(camera);

  const sky = skyDome();
  scene.add(sky);

  // Her arm and lantern, and the snow, travel with the camera.
  const arm = buildArm(reducedMotion);
  camera.add(arm.group);
  const snow = buildSnow(reducedMotion);
  camera.add(snow.group);
  const fadeMat = new MeshBasicMaterial({
    color: P.duskVioletDeep,
    transparent: true,
    opacity: 0,
    depthTest: false,
    depthWrite: false,
    fog: false,
  });
  const fade = new Mesh(new PlaneGeometry(4, 4), fadeMat);
  fade.position.z = -0.12;
  fade.renderOrder = 999;
  fade.visible = false;
  camera.add(fade);
  // Keeps Kuba's stride consistent and the hand at the same place in any frame shape.
  let kubaLateral = -0.8;
  const placeHand = () => {
    const p = new Vector3(HAND_NDC.x, HAND_NDC.y, 0.5).applyMatrix4(camera.projectionMatrixInverse);
    p.multiplyScalar(HAND_NDC.depth / -p.z);
    arm.group.position.copy(p);
    const hHalf = Math.atan(Math.tan(deg(camera.fov) / 2) * camera.aspect);
    kubaLateral = -Math.tan(hHalf) * KUBA_AHEAD + 0.1;
  };
  engine.onResize((w, h) => {
    look.setSize(w, h);
    placeHand();
  });
  placeHand();

  let heading = start.yaw;
  let kubaFacing = 0;
  let inFlat = false;
  let clock = 0;
  let talkUntil = -1;
  let pose: Ch2Pose = 'idle';
  /** A fade move: half out, cut, half in (seconds). */
  let fading: { t: number; half: number; to: Ch2Viewpoint; cut: boolean } | null = null;
  const listeners: (() => void)[] = [];
  const notify = () => listeners.forEach((cb) => cb());

  const setHome = (home: boolean) => {
    inFlat = home;
    world.visible = !home;
    flat.group.visible = home;
    homeKuba.group.visible = home;
    kuba.group.visible = !home;
    snow.group.visible = !home;
    scene.fog = home ? null : new Fog(P.duskMauve, 45, 230);
  };

  const cutTo = (to: Ch2Viewpoint) => {
    const v = VIEWPOINTS[to];
    if (to === 'home') setHome(true);
    look.setView(v.position, limitsFor(v), subjectFor(v));
    heading = v.yaw;
    notify();
  };

  const placeKuba = (dt: number) => {
    // He follows her heading through a glide, and her stop's heading otherwise (not her looking around).
    if (look.gliding) {
      const q = camera.getWorldDirection(new Vector3());
      heading = Math.atan2(q.x, -q.z);
    } else {
      heading = VIEWPOINTS[current].yaw;
    }
    const f = new Vector3(Math.sin(heading), 0, -Math.cos(heading));
    const r = new Vector3(Math.cos(heading), 0, Math.sin(heading));
    const pos = camera.position
      .clone()
      .setY(0)
      .addScaledVector(f, KUBA_AHEAD)
      .addScaledVector(r, kubaLateral);
    kuba.group.position.x = pos.x;
    kuba.group.position.z = pos.z;
    const walking = pose === 'walk';
    const toCam = camera.position.clone().sub(pos);
    const want = walking ? Math.atan2(f.x, f.z) : Math.atan2(toCam.x, toCam.z) + 0.35;
    const diff = Math.atan2(Math.sin(want - kubaFacing), Math.cos(want - kubaFacing));
    kubaFacing += reducedMotion ? diff : diff * Math.min(1, dt * 5);
    kuba.group.rotation.y = kubaFacing;
  };

  engine.onFrame((dt, elapsed) => {
    clock = elapsed;
    if (fading) {
      fading.t += dt;
      const k = fading.t / fading.half;
      if (!fading.cut && k >= 1) {
        fading.cut = true;
        cutTo(fading.to);
      }
      fadeMat.opacity = fading.cut ? Math.max(0, 2 - k) : Math.min(1, k);
      if (fading.cut && k >= 2) {
        fading = null;
        fade.visible = false;
      }
    }
    if (talkUntil > 0 && elapsed > talkUntil) {
      talkUntil = -1;
      pose = 'idle';
      kuba.setPose('idle');
      homeKuba.setPose('idle');
    }
    const moved = look.update(dt);
    sky.position.copy(camera.position);
    if (!inFlat) {
      placeKuba(dt);
      kuba.update(dt, elapsed);
      kubaLantern.update(dt, elapsed);
      volunteer.lantern.update(dt, elapsed);
      tram.update(dt);
      snow.update(dt, elapsed);
    } else {
      homeKuba.update(dt, elapsed);
      flat.update(dt);
    }
    arm.update(dt, elapsed);
    if (moved) notify();
  });
  placeKuba(1);
  engine.start();

  const project = (p: Vector3): ScreenPoint => engine.project(p);
  const hidden: ScreenPoint = { x: 0, y: 0, visible: false };
  const groundAhead = (v: ViewpointDef) => (v.subject ? project(v.subject) : hidden);

  return {
    view(): Ch2View {
      const v = VIEWPOINTS[current];
      return {
        lantern: current === 'chapel' ? project(lanternWorld) : hidden,
        waypoint:
          current !== 'chapel' && current !== 'door' && current !== 'home'
            ? groundAhead(v)
            : hidden,
        door: current === 'door' ? project(doorStep) : hidden,
        candle: current === 'home' ? project(candleWorld()) : hidden,
      };
    },
    onViewChange(cb: () => void): void {
      listeners.push(cb);
    },
    look(dx: number, dy: number, dtMs: number): void {
      look.drag(dx, dy, dtMs);
    },
    lookStart(): void {
      look.hold();
    },
    lookEnd(): void {
      look.release();
    },
    moveTo(to: Ch2Viewpoint, ms: number): void {
      current = to;
      const v = VIEWPOINTS[to];
      if (reducedMotion || to === 'home') {
        // A cut behind a short fade: 150 ms under reduced motion, longer into the flat.
        const total = reducedMotion ? 150 : Math.max(ms, 700);
        fading = { t: 0, half: total / 2000, to, cut: false };
        fade.visible = true;
        return;
      }
      look.glideTo(v.position, limitsFor(v), subjectFor(v), ms / 1000);
    },
    setFlame(flame: FlameState): void {
      arm.lantern.setFlame(flame);
    },
    setWind(level: WindLevel): void {
      snow.setWind(WIND[level]);
      arm.setWind(WIND[level]);
    },
    passTram(): void {
      tram.pass();
    },
    pose(next: Ch2Pose): void {
      pose = next;
      kuba.setPose(next);
      homeKuba.setPose(next === 'walk' ? 'idle' : next);
      talkUntil = next === 'talk' ? clock + TALK_S : -1;
    },
    lightCandle(): void {
      flat.sideboard?.lightCandle();
    },
    capture(): string | null {
      const c = inFlat ? project(candleWorld()) : null;
      return engine.capture(c ? { centerX: c.x, centerY: c.y } : {});
    },
    dispose(): void {
      listeners.length = 0;
      engine.dispose();
    },
  };
}
