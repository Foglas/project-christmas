// Lazy chunk: the only ch1 file that imports Three.js (with the engine and models).
import {
  AdditiveBlending,
  Color,
  Group,
  MathUtils,
  Object3D,
  Sprite,
  SpriteMaterial,
  Vector3,
} from 'three';
import { EYE_HEIGHT, LookCamera, RANO_LOOK } from '../../game/engine/camera';
import { Engine } from '../../game/engine/engine';
import { SCENE_PALETTE } from '../../game/engine/materials';
import { buildFlat } from '../../game/engine/models/flat';
import { buildKuba } from '../../game/engine/models/npc-kuba';
import { buildOrnament, buildOrnamentBox } from '../../game/engine/models/ornaments';
import {
  TOP_ZONE_Y,
  TREE_HEIGHT,
  TREE_RADIUS,
  buildTree,
  glowTexture,
  worldOf,
} from '../../game/engine/models/tree';
import { OrnamentId, TRAY, TrayItem, TreeTap } from './ch1-puzzle';
import { Ch1Pose, Ch1Scene, Ch1SceneOptions, Ch1View, ScreenPoint } from './ch1-scene.types';

/** Ráno layout (metres): camera by the front wall, tree in the back-right corner. */
const CAMERA_POS = new Vector3(0.45, EYE_HEIGHT, 2.45);
const TREE_POS = new Vector3(1.9, 0, -1.95);
const KUBA_POS = new Vector3(0.66, 0, -1.45);
/** An ornament's visual centre hangs this far below its slot anchor. */
const HANG = 0.1;
/** Ornament "snap" pop (--t-ui). */
const POP_S = 0.24;
/** A talk pose relaxes back to idle after this long. */
const TALK_S = 2.2;

interface Hanging {
  obj: Object3D;
  born: number;
  phase: number;
}

export const createCh1Scene = (host: HTMLElement, options: Ch1SceneOptions): Ch1Scene => {
  const { reducedMotion } = options;
  const engine = new Engine(host);
  try {
    return build(engine, reducedMotion);
  } catch (e) {
    engine.dispose();
    throw e;
  }
};

function build(engine: Engine, reducedMotion: boolean): Ch1Scene {
  const scene = engine.scene;
  scene.background = new Color(SCENE_PALETTE.wall);

  // Keep the tree in frame while she looks around (bearing: positive = to the right).
  const treeDistance = Math.hypot(TREE_POS.x - CAMERA_POS.x, TREE_POS.z - CAMERA_POS.z);
  const look = new LookCamera(CAMERA_POS, RANO_LOOK, reducedMotion, {
    yaw: Math.atan2(TREE_POS.x - CAMERA_POS.x, CAMERA_POS.z - TREE_POS.z),
    halfWidth: Math.atan(TREE_RADIUS / treeDistance),
  });
  engine.onResize((w, h) => look.setSize(w, h));
  engine.setCamera(look.camera);

  const flat = buildFlat('rano', reducedMotion);
  scene.add(flat.group);

  const facing = Math.atan2(CAMERA_POS.x - TREE_POS.x, CAMERA_POS.z - TREE_POS.z);
  const tree = buildTree(facing, reducedMotion);
  tree.group.position.copy(TREE_POS);
  scene.add(tree.group);
  scene.updateMatrixWorld(true);

  const kuba = buildKuba('home', reducedMotion);
  kuba.group.position.copy(KUBA_POS);
  kuba.group.rotation.y = Math.atan2(CAMERA_POS.x - KUBA_POS.x, CAMERA_POS.z - KUBA_POS.z) + 0.2;
  scene.add(kuba.group);
  const box = buildOrnamentBox(TRAY);
  kuba.hold(box.group);

  const slotCentres = tree.slots.map((a) => worldOf(a).add(new Vector3(0, -HANG, 0)));
  const treeAxis = new Vector3(TREE_POS.x, 0, TREE_POS.z);
  const toCamera = new Vector3().subVectors(CAMERA_POS, treeAxis).setY(0).normalize();
  const right = new Vector3(0, 1, 0).cross(toCamera).normalize();

  const hanging: Hanging[] = [];
  const hangingGroup = new Group();
  scene.add(hangingGroup);
  let clock = 0;
  let talkUntil = -1;
  let starGlow: Sprite | null = null;
  const listeners: (() => void)[] = [];

  engine.onFrame((dt, elapsed) => {
    clock = elapsed;
    flat.update(dt);
    tree.update(elapsed);
    if (talkUntil > 0 && elapsed > talkUntil) {
      talkUntil = -1;
      kuba.setPose('idle');
    }
    kuba.update(dt, elapsed);
    for (const h of hanging) {
      const age = elapsed - h.born;
      const k = reducedMotion ? 1 : Math.min(age / POP_S, 1);
      // Snap: an ease-out-back pop and a small drop onto the branch.
      const s = k >= 1 ? 1 : 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2);
      h.obj.scale.setScalar(Math.max(s, 0.001));
      h.obj.rotation.z = reducedMotion ? 0 : Math.sin(elapsed * 1.4 + h.phase) * 0.06;
    }
    if (starGlow && !reducedMotion) {
      starGlow.material.opacity = 0.8 + 0.2 * Math.sin(elapsed * 2.4);
    }
    if (look.update(dt)) listeners.forEach((cb) => cb());
  });
  engine.start();

  const project = (p: Vector3): ScreenPoint => engine.project(p);

  const hang = (obj: Object3D, at: Vector3, phase: number) => {
    obj.position.copy(at);
    obj.rotation.y = facing;
    if (!reducedMotion) obj.scale.setScalar(0.001);
    hangingGroup.add(obj);
    hanging.push({ obj, born: clock, phase });
  };

  return {
    view(): Ch1View {
      const base = project(new Vector3(TREE_POS.x, TOP_ZONE_Y, TREE_POS.z));
      const top = project(new Vector3(TREE_POS.x, TREE_HEIGHT + 0.12, TREE_POS.z));
      const edge = project(
        new Vector3(TREE_POS.x, TOP_ZONE_Y, TREE_POS.z).addScaledVector(right, 0.42),
      );
      const width = Math.max(120, Math.abs(edge.x - base.x) * 2);
      return {
        slots: slotCentres.map(project),
        tip: { x: base.x - width / 2, y: top.y, width, height: Math.max(44, base.y - top.y) },
      };
    },
    onViewChange(cb: () => void): void {
      listeners.push(cb);
    },
    hitTest(x: number, y: number): TreeTap {
      const hits = engine.raycast(x, y, [tree.hitTop, tree.hitBody], false);
      const hit = hits[0];
      if (!hit) return { zone: 'outside', distances: [] };
      const zone = hit.object === tree.hitTop || hit.point.y >= TOP_ZONE_Y ? 'top' : 'body';
      return { zone, distances: slotCentres.map((c) => c.distanceTo(hit.point)) };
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
    placeOrnament(slot: number, ornament: OrnamentId): void {
      const anchor = tree.slots[slot];
      if (!anchor) return;
      hang(buildOrnament(ornament), worldOf(anchor), slot * 1.7);
    },
    placeStar(): void {
      const star = buildOrnament('star');
      hang(star, worldOf(tree.starAnchor), 0);
      const glow = new Sprite(
        new SpriteMaterial({
          map: glowTexture(),
          color: SCENE_PALETTE.candleGold,
          transparent: true,
          opacity: 0,
          blending: AdditiveBlending,
          depthWrite: false,
        }),
      );
      glow.scale.setScalar(0.75);
      glow.position.copy(worldOf(tree.starAnchor)).add(new Vector3(0, 0.1, 0));
      scene.add(glow);
      starGlow = glow;
    },
    setInBox(item: TrayItem, inBox: boolean): void {
      box.setInBox(item, inBox);
    },
    lightsOn(): void {
      tree.lightsOn();
      if (starGlow) starGlow.material.opacity = 1;
    },
    pose(pose: Ch1Pose): void {
      kuba.setPose(pose);
      talkUntil = pose === 'talk' ? clock + TALK_S : -1;
    },
    capture(): string | null {
      const centre = project(
        new Vector3(TREE_POS.x, MathUtils.lerp(0.2, TREE_HEIGHT, 0.5), TREE_POS.z),
      );
      return engine.capture({ centerX: centre.x, centerY: centre.y });
    },
    dispose(): void {
      listeners.length = 0;
      engine.dispose();
    },
  };
}
