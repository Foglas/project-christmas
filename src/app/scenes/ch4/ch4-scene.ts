// Lazy chunk: the only ch4 file that imports Three.js (with the engine and models).
import {
  AdditiveBlending,
  Box3,
  Color,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  Sprite,
  SpriteMaterial,
  Vector3,
} from 'three';
import { EYE_HEIGHT, easeInOut } from '../../game/engine/camera';
import { Engine } from '../../game/engine/engine';
import { SCENE_PALETTE as P } from '../../game/engine/materials';
import { DINING_TABLE, buildFlat } from '../../game/engine/models/flat';
import { Gift, GIFT_LOOKS, buildGift } from '../../game/engine/models/gifts';
import { buildKuba } from '../../game/engine/models/npc-kuba';
import { OrnamentKind, buildOrnament } from '../../game/engine/models/ornaments';
import { TREE_HEIGHT, buildTree, glowTexture, worldOf } from '../../game/engine/models/tree';
import { Ch4Pose, Ch4Scene, Ch4SceneOptions, Ch4View, ScreenBox } from './ch4-scene.types';

const deg = MathUtils.degToRad;

/** Noc layout (metres): camera by the front wall, turned ~16° towards the tree. */
const CAMERA_POS = new Vector3(0.2, EYE_HEIGHT, 2.4);
const TREE_YAW = deg(16);
const TREE_PITCH = deg(-9);
const TREE_POS = new Vector3(1.75, 0, -1.9);
/** Ornaments on the tree (decorated in ch1): slot index -> ornament. */
const DECOR: readonly [number, OrnamentKind][] = [
  [0, 'red'],
  [2, 'gold'],
  [3, 'heart'],
  [5, 'straw'],
  [6, 'bird'],
  [8, 'cane'],
  [9, 'cone'],
  [11, 'bell'],
];
/** Gifts in front of the tree, left to right (the order they open in), metres from it. */
const GIFT_SPREAD = [-0.5, 0.0, 0.52];
const GIFT_FORWARD = [0.72, 0.62, 0.7];
/** Kuba stands left of the tree, a little in front of it. */
const KUBA_SIDE = -1.05;
const KUBA_FORWARD = 0.45;
/** Shift-lens offset (share of the frame height): the tree view, the close-up. */
const SHIFT_TREE = 0.1;
const SHIFT_CLOSE = 0.03;
/** Close-up: looking down at the gift from in front; the gift fills this share of the width. */
const CLOSE_PITCH = deg(32);
const CLOSE_FILL = 0.66;
const TALK_S = 2.2;

interface View {
  pos: Vector3;
  target: Vector3;
  shift: number;
}

export const createCh4Scene = (host: HTMLElement, options: Ch4SceneOptions): Ch4Scene => {
  const engine = new Engine(host);
  try {
    return buildCh4Scene(engine, options);
  } catch (e) {
    engine.dispose();
    throw e;
  }
};

/** Builds the scene on an engine. Exported so a spec can run it on a fake engine (no WebGL). */
export function buildCh4Scene(engine: Engine, { reducedMotion, opened }: Ch4SceneOptions): Ch4Scene {
  const scene = engine.scene;
  scene.background = new Color(P.nightBlue);
  const camera = new PerspectiveCamera(60, 1, 0.03, 60);
  scene.add(camera);

  const flat = buildFlat('noc', reducedMotion);
  scene.add(flat.group);
  // The Betlémské světlo candle stands lit in the middle of the table.
  const sb = flat.sideboard!;
  scene.attach(sb.candle);
  sb.candle.position.set(DINING_TABLE.x, DINING_TABLE.top, DINING_TABLE.z);
  sb.lightCandle(0.6);

  // The decorated, lit tree.
  const facing = Math.atan2(CAMERA_POS.x - TREE_POS.x, CAMERA_POS.z - TREE_POS.z);
  const tree = buildTree(facing, reducedMotion);
  tree.group.position.copy(TREE_POS);
  scene.add(tree.group);
  scene.updateMatrixWorld(true);
  for (const [slot, kind] of DECOR) {
    const o = buildOrnament(kind);
    o.position.copy(worldOf(tree.slots[slot]));
    o.rotation.y = facing;
    scene.add(o);
  }
  const star = buildOrnament('star');
  star.position.copy(worldOf(tree.starAnchor));
  star.rotation.y = facing;
  scene.add(star);
  const starGlow = new Sprite(
    new SpriteMaterial({
      map: glowTexture(),
      color: P.candleGold,
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
    }),
  );
  starGlow.scale.setScalar(0.75);
  starGlow.position.copy(worldOf(tree.starAnchor)).add(new Vector3(0, 0.1, 0));
  scene.add(starGlow);
  tree.lightsOn();

  const toCamera = new Vector3().subVectors(CAMERA_POS, TREE_POS).setY(0).normalize();
  const right = new Vector3(0, 1, 0).cross(toCamera).normalize();
  const around = (side: number, forward: number) =>
    TREE_POS.clone().addScaledVector(right, side).addScaledVector(toCamera, forward);

  // The tree lights' warm glow on the gifts under it.
  const under = new PointLight(P.candleGold, 1.6, 2.6, 1.5);
  under.position.copy(around(0, 0.5)).setY(0.7);
  scene.add(under);

  const kuba = buildKuba('home', reducedMotion);
  kuba.group.position.copy(around(KUBA_SIDE, KUBA_FORWARD));
  kuba.group.rotation.y =
    Math.atan2(CAMERA_POS.x - kuba.group.position.x, CAMERA_POS.z - kuba.group.position.z) + 0.2;
  scene.add(kuba.group);

  // The three gifts, facing the camera; already opened ones stand unwrapped (a resume).
  const gifts: Gift[] = GIFT_LOOKS.map((_, i) => {
    const g = buildGift(i, reducedMotion);
    g.group.position.copy(around(GIFT_SPREAD[i], GIFT_FORWARD[i]));
    g.group.rotation.y =
      Math.atan2(CAMERA_POS.x - g.group.position.x, CAMERA_POS.z - g.group.position.z) +
      (i - 1) * 0.15;
    if (i < opened) g.setOpened();
    scene.add(g.group);
    return g;
  });
  scene.updateMatrixWorld(true);

  // --- Views ----------------------------------------------------------------------------
  const treeView = (): View => {
    const dir = new Vector3(
      Math.sin(TREE_YAW) * Math.cos(TREE_PITCH),
      Math.sin(TREE_PITCH),
      -Math.cos(TREE_YAW) * Math.cos(TREE_PITCH),
    );
    return { pos: CAMERA_POS.clone(), target: CAMERA_POS.clone().add(dir), shift: SHIFT_TREE };
  };
  /** Backs off from gift `i` until it fills CLOSE_FILL of the frame's width. */
  const giftView = (i: number): View => {
    const look = GIFT_LOOKS[i];
    const g = gifts[i].group;
    const target = g.position.clone().setY(look.h * 0.6);
    const hHalf = Math.atan(Math.tan(deg(camera.fov) / 2) * camera.aspect);
    const vHalf = deg(camera.fov) / 2;
    const size = Math.max(look.w, look.d) / CLOSE_FILL;
    const dist = Math.max(size / 2 / Math.tan(hHalf), (look.h + 0.25) / 2 / Math.tan(vHalf), 0.45);
    const toCam = new Vector3().subVectors(CAMERA_POS, g.position).setY(0).normalize();
    const pos = target
      .clone()
      .addScaledVector(toCam, Math.cos(CLOSE_PITCH) * dist)
      .add(new Vector3(0, Math.sin(CLOSE_PITCH) * dist, 0));
    return { pos, target, shift: SHIFT_CLOSE };
  };

  let at: { kind: 'tree' } | { kind: 'gift'; index: number } = { kind: 'tree' };
  // Declared before engine.setCamera(): it runs the resize callback (which reads `move`) at once.
  let clock = 0;
  let talkUntil = -1;
  let move: { from: View; to: View; t: number; s: number; cut: boolean } | null = null;
  let current = treeView();
  const place = (v: View) => {
    camera.position.copy(v.pos);
    camera.lookAt(v.target);
    const { width, height } = engine.size;
    camera.setViewOffset(width, height, 0, height * v.shift, width, height);
    camera.updateMatrixWorld();
  };
  const viewFor = () => (at.kind === 'tree' ? treeView() : giftView(at.index));

  // --- Fade overlay (reduced motion: a cut through a short fade) -------------------------
  const fadeMat = new MeshBasicMaterial({
    color: P.nightBlue,
    transparent: true,
    opacity: 0,
    depthTest: false,
    depthWrite: false,
  });
  const fade = new Mesh(new PlaneGeometry(4, 4), fadeMat);
  fade.position.z = -0.05;
  fade.renderOrder = 999;
  fade.visible = false;
  camera.add(fade);

  const listeners: (() => void)[] = [];
  const notify = () => listeners.forEach((cb) => cb());

  engine.onResize((w, h) => {
    camera.aspect = w / h;
    // Portrait phones: a slightly wider lens so the tree, Kuba and the gifts all fit.
    camera.fov = w / h < 0.75 ? 64 : 56;
    camera.updateProjectionMatrix();
    if (!move) {
      current = viewFor();
      place(current);
    }
    notify();
  });
  engine.setCamera(camera);

  // --- Animation ------------------------------------------------------------------------

  const startMove = (ms: number) => {
    const to = viewFor();
    move = { from: current, to, t: 0, s: Math.max(ms, 100) / 1000, cut: false };
    if (reducedMotion) fade.visible = true;
  };

  engine.onFrame((dt, elapsed) => {
    clock = elapsed;
    flat.update(dt);
    tree.update(elapsed);
    if (!reducedMotion) starGlow.material.opacity = 0.8 + 0.2 * Math.sin(elapsed * 2.4);
    if (talkUntil > 0 && elapsed > talkUntil) {
      talkUntil = -1;
      kuba.setPose('idle');
    }
    kuba.update(dt, elapsed);
    gifts.forEach((g) => g.update(dt));
    if (move) {
      move.t = Math.min(move.t + dt / move.s, 1);
      if (reducedMotion) {
        // Fade out, cut, fade in.
        if (!move.cut && move.t >= 0.5) {
          move.cut = true;
          place(move.to);
        }
        fadeMat.opacity = move.t < 0.5 ? move.t * 2 : (1 - move.t) * 2;
      } else {
        const k = easeInOut(move.t);
        place({
          pos: move.from.pos.clone().lerp(move.to.pos, k),
          target: move.from.target.clone().lerp(move.to.target, k),
          shift: MathUtils.lerp(move.from.shift, move.to.shift, k),
        });
      }
      if (move.t >= 1) {
        current = move.to;
        place(current);
        move = null;
        fade.visible = false;
        notify();
      }
    }
  });
  place(current);
  engine.start();

  const hidden: ScreenBox = { x: 0, y: 0, width: 0, height: 0, visible: false };
  const box = new Box3();
  /** The on-screen bounding box of an object (from its 8 world-box corners). */
  const screenBox = (obj: Object3D): ScreenBox => {
    box.setFromObject(obj);
    if (box.isEmpty()) return hidden;
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    for (let i = 0; i < 8; i++) {
      const p = engine.project(
        new Vector3(
          i & 1 ? box.max.x : box.min.x,
          i & 2 ? box.max.y : box.min.y,
          i & 4 ? box.max.z : box.min.z,
        ),
      );
      x0 = Math.min(x0, p.x);
      y0 = Math.min(y0, p.y);
      x1 = Math.max(x1, p.x);
      y1 = Math.max(y1, p.y);
    }
    const centre = engine.project(box.getCenter(new Vector3()));
    return {
      x: (x0 + x1) / 2,
      y: (y0 + y1) / 2,
      width: x1 - x0,
      height: y1 - y0,
      visible: centre.visible,
    };
  };

  return {
    view(): Ch4View {
      // Mid-move the boxes are approximate; the component hides targets meanwhile and
      // the end of the move notifies again.
      const close = at.kind === 'gift' ? gifts[at.index] : null;
      return {
        gifts: gifts.map((g) => (at.kind === 'tree' ? screenBox(g.group) : hidden)),
        bow: close?.bow.visible ? screenBox(close.bow) : hidden,
        paper: close ? screenBox(close.group) : hidden,
      };
    },
    onViewChange(cb: () => void): void {
      listeners.push(cb);
    },
    toGift(index: number, ms: number): void {
      if (!gifts[index]) return;
      at = { kind: 'gift', index };
      startMove(ms);
    },
    toTree(ms: number): void {
      at = { kind: 'tree' };
      startMove(ms);
    },
    untie(): void {
      if (at.kind === 'gift') gifts[at.index].untie();
    },
    tear(): void {
      if (at.kind === 'gift') gifts[at.index].tear();
    },
    openEnvelope(): void {
      gifts[gifts.length - 1].openEnvelope();
    },
    pose(pose: Ch4Pose): void {
      kuba.setPose(pose);
      talkUntil = pose === 'talk' ? clock + TALK_S : -1;
    },
    capture(): string | null {
      // The tree with the gifts: centred between the lower branches and the gifts.
      const c = engine.project(new Vector3(TREE_POS.x, TREE_HEIGHT * 0.35, TREE_POS.z));
      return engine.capture({ centerX: c.x, centerY: c.y });
    },
    dispose(): void {
      listeners.length = 0;
      engine.dispose();
    },
  };
}
