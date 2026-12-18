// Lazy chunk: the only ch3 file that imports Three.js (with the engine and models).
import {
  Color,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  Sprite,
  Raycaster,
  Vector2,
  Vector3,
} from 'three';
import { EYE_HEIGHT, LookCamera, LookLimits } from '../../game/engine/camera';
import { Engine } from '../../game/engine/engine';
import { SCENE_PALETTE as P } from '../../game/engine/materials';
import { APPLE_R, buildAppleBoard } from '../../game/engine/models/apple';
import { DINING_TABLE, SIDEBOARD_X, buildFlat } from '../../game/engine/models/flat';
import { buildKuba } from '../../game/engine/models/npc-kuba';
import {
  catSlipper,
  cutleryPot,
  fishScale,
  fork,
  glassPair,
  knife,
  plate,
  plateStack,
  rubberDuck,
  scaleSaucer,
  standingPlate,
  tvRemote,
  wineGlass,
} from '../../game/engine/models/table-items';
import { buildTree } from '../../game/engine/models/tree';
import type { ScreenPoint } from '../ch1/ch1-scene.types';
import {
  CORRECT_ITEMS,
  CorrectItem,
  SIDEBOARD_SHELF,
  SIDEBOARD_TOP,
  TableItem,
  WrongItem,
} from './ch3-table';
import { Ch3Pose, Ch3Scene, Ch3SceneOptions, Ch3View } from './ch3-scene.types';

const deg = MathUtils.degToRad;
const T = DINING_TABLE;

/** Večer layout (metres): camera straight at the table and the příborník behind it. */
const CAMERA_POS = new Vector3(SIDEBOARD_X, EYE_HEIGHT, 0.75);
const TABLE_LOOK: LookLimits = {
  yaw: 0,
  pitch: deg(-9),
  yawRange: 0,
  pitchMin: deg(-9),
  pitchMax: deg(-9),
};
const TREE_POS = new Vector3(SIDEBOARD_X + 1.4, 0, -2.45);
const TREE_SCALE = 0.9;
/**
 * Kuba stands at the right end of the table. A narrow portrait frame is filled by the
 * příborník, so there he is only partly in frame (he never covers the things on it).
 */
const KUBA_POS = new Vector3(T.x + T.width / 2 + 0.2, 0, T.z - 0.15);
/** Place settings (table top): hers on the near side, Kuba's on the far side. */
const HER = new Vector3(T.x, T.top, T.z + 0.3);
const HIS = new Vector3(T.x, T.top, T.z - 0.3);
/** The guest's plate, towards the left end (kept inside a portrait phone's frame). */
const GUEST = new Vector3(T.x - 0.45, T.top, T.z);
const CENTRE = new Vector3(T.x, T.top, T.z);
/** Where a held item floats: this high above the table top. */
const CARRY_LIFT = 0.12;
/** A picked item lifts this much off its slot. */
const PICK_LIFT = 0.08;
const DROP_S = 0.24;
const HOP_S = 0.9;
const HOP_H = 0.1;
const BLINK_S = 0.3;
const TALK_S = 2.2;
/** The board stands at her place, near the edge, in the close-up (her place things are hidden). */
const BOARD_POS = new Vector3(T.x, T.top, T.z + T.depth / 2 - 0.13);
/** Where the candle stands while the close-up shows (its table spot is out of shot). */
const CLOSE_CANDLE = new Vector3(T.x, T.top, T.z - 0.15);
/**
 * Close-up direction: from in front and above, looking down at the board. Tuned at
 * 390×844 so the flame clears the timeline and the apple is ~200 px wide.
 */
const CLOSE_PITCH = deg(26);
/** What must fit in the close-up frame (m): the board's width and the board to the candle. */
const CLOSE_FIT = { width: 0.285, height: 0.5 };

interface Piece {
  obj: Object3D;
  /** Rest position (world). */
  at: Vector3;
  born: number;
}

export const createCh3Scene = (host: HTMLElement, options: Ch3SceneOptions): Ch3Scene => {
  const engine = new Engine(host);
  try {
    return build(engine, options);
  } catch (e) {
    engine.dispose();
    throw e;
  }
};

function build(engine: Engine, { reducedMotion, start }: Ch3SceneOptions): Ch3Scene {
  const scene = engine.scene;
  scene.background = new Color(P.nightBlue);

  const look = new LookCamera(CAMERA_POS, TABLE_LOOK, reducedMotion, null, 60, { shift: 0.1 });
  const tableCam = look.camera;
  // The close-up camera (placeAppleCam fits the board to the frame).
  const appleCam = new PerspectiveCamera(50, 1, 0.02, 30);
  scene.add(tableCam, appleCam);

  const flat = buildFlat('vecer', reducedMotion);
  scene.add(flat.group);
  const sb = flat.sideboard!;
  sb.lightCandle(0.25);

  const tree = buildTree(
    Math.atan2(CAMERA_POS.x - TREE_POS.x, CAMERA_POS.z - TREE_POS.z),
    reducedMotion,
  );
  tree.group.position.copy(TREE_POS);
  tree.group.scale.setScalar(TREE_SCALE);
  tree.lightsOn();
  scene.add(tree.group);

  const kuba = buildKuba('home', reducedMotion);
  kuba.group.position.copy(KUBA_POS);
  kuba.group.rotation.y = Math.atan2(CAMERA_POS.x - KUBA_POS.x, CAMERA_POS.z - KUBA_POS.z) - 0.35;
  scene.add(kuba.group);
  scene.updateMatrixWorld(true);

  // --- Things on the příborník ----------------------------------------------------
  const sideboardW = 1.6;
  const slotAt = (row: readonly TableItem[], i: number, y: number, z: number) =>
    new Vector3(SIDEBOARD_X + (i - (row.length - 1) / 2) * (sideboardW / row.length), y, z);
  const slots = new Map<TableItem, Vector3>();
  SIDEBOARD_TOP.forEach((item, i) =>
    slots.set(item, slotAt(SIDEBOARD_TOP, i, sb.topY, sb.z + 0.04)),
  );
  SIDEBOARD_SHELF.forEach((item, i) =>
    slots.set(item, slotAt(SIDEBOARD_SHELF, i, sb.shelfY ?? sb.topY, sb.z + 0.06)),
  );
  // The candle is the lit Betlémské světlo candle the flat already has: move it to its slot.
  sb.candle.position.copy(slots.get('candle')!);

  const builders: Record<Exclude<TableItem, 'candle'>, () => Object3D> = {
    plates: plateStack,
    cutlery: cutleryPot,
    glasses: glassPair,
    fishScale: scaleSaucer,
    extraPlate: standingPlate,
    duck: rubberDuck,
    remote: tvRemote,
    slipper: catSlipper,
  };
  const stored = new Map<TableItem, Object3D>([['candle', sb.candle]]);
  for (const [item, make] of Object.entries(builders) as [TableItem, () => Object3D][]) {
    const obj = make();
    obj.position.copy(slots.get(item)!);
    if (item === 'duck') obj.rotation.y = -0.6;
    scene.add(obj);
    stored.set(item, obj);
  }
  // The candle now lives in world space (it travels to the table).
  scene.attach(sb.candle);

  // --- The set table ------------------------------------------------------------------
  const placeSet = (
    at: Vector3,
    flip: boolean,
  ): Record<'plates' | 'cutlery' | 'glasses', [Object3D, Vector3][]> => {
    const s = flip ? -1 : 1;
    const f = fork();
    const k = knife();
    if (flip) {
      f.rotation.y = Math.PI;
      k.rotation.y = Math.PI;
    }
    return {
      plates: [[plate(), at.clone()]],
      cutlery: [
        [f, at.clone().add(new Vector3(-0.19 * s, 0, 0))],
        [k, at.clone().add(new Vector3(0.19 * s, 0, 0))],
      ],
      glasses: [[wineGlass(), at.clone().add(new Vector3(0.2 * s, 0, -0.15 * s))]],
    };
  };
  const her = placeSet(HER, false);
  const his = placeSet(HIS, true);
  const scale = fishScale();
  const placedParts: Record<CorrectItem, [Object3D, Vector3][]> = {
    plates: [...her.plates, ...his.plates],
    cutlery: [...her.cutlery, ...his.cutlery],
    glasses: [...her.glasses, ...his.glasses],
    candle: [[sb.candle, CENTRE.clone()]],
    // Peeking out from under her plate.
    fishScale: [[scale, HER.clone().add(new Vector3(0.1, 0.0015, 0.08))]],
    extraPlate: [[plate(P.candleGold), GUEST.clone()]],
  };
  /** Her own place things, hidden under the board in the close-up. */
  const herPlace = new Set<Object3D>([
    ...her.plates.map(([o]) => o),
    ...her.cutlery.map(([o]) => o),
    ...her.glasses.map(([o]) => o),
    scale,
  ]);
  for (const item of CORRECT_ITEMS) {
    if (item === 'candle') continue;
    for (const [obj] of placedParts[item]) {
      obj.visible = false;
      scene.add(obj);
    }
  }
  const spotsWorld: Record<CorrectItem, Vector3[]> = {
    plates: [HER, HIS].map((p) => p.clone()),
    cutlery: placedParts.cutlery.filter((_, i) => i % 2 === 1).map(([, at]) => at.clone()),
    glasses: placedParts.glasses.map(([, at]) => at.clone()),
    candle: [CENTRE.clone()],
    fishScale: [HER.clone()],
    extraPlate: [GUEST.clone()],
  };

  // --- The apple close-up --------------------------------------------------------------
  const board = buildAppleBoard(reducedMotion);
  board.group.position.copy(BOARD_POS);
  board.group.visible = false;
  scene.add(board.group);
  scene.updateMatrixWorld(true);
  const appleCentre = () => board.centre.getWorldPosition(new Vector3());
  const placeAppleCam = () => {
    // Back off until the board's width and the board-to-candle depth both fit.
    const vHalf = deg(appleCam.fov) / 2;
    const hHalf = Math.atan(Math.tan(vHalf) * appleCam.aspect);
    const d = Math.max(
      CLOSE_FIT.width / 2 / Math.tan(hHalf),
      CLOSE_FIT.height / 2 / Math.tan(vHalf),
      0.3,
    );
    // Aim a little beyond the apple so the candle shows at the top, the knife at the bottom.
    const target = BOARD_POS.clone().add(new Vector3(0, 0.03, -0.08));
    appleCam.position
      .copy(target)
      .add(new Vector3(0, Math.sin(CLOSE_PITCH) * d, Math.cos(CLOSE_PITCH) * d));
    appleCam.lookAt(target);
    appleCam.updateMatrixWorld();
  };

  // --- Fade overlay (moves with the active camera) ------------------------------------
  const fadeMat = new MeshBasicMaterial({
    color: P.nightBlue,
    transparent: true,
    opacity: 0,
    depthTest: false,
    depthWrite: false,
  });
  const fade = new Mesh(new PlaneGeometry(4, 4), fadeMat);
  fade.position.z = -0.06; // beyond both near planes (0.05 and 0.02)
  fade.renderOrder = 999;
  fade.visible = false;
  tableCam.add(fade);

  let inApple = false;
  const listeners: (() => void)[] = [];
  const notify = () => listeners.forEach((cb) => cb());

  const cutToApple = () => {
    inApple = true;
    board.group.visible = true;
    herPlace.forEach((o) => (o.visible = false));
    kuba.group.visible = false;
    // The candle's room-sized halo would wash out the close-up: a smaller one here.
    // It also stands a little further back, so it reads small at the top of the frame.
    sb.candle.traverse((o) => {
      if ((o as Sprite).isSprite) o.scale.setScalar(0.18);
    });
    sb.candle.position.copy(CLOSE_CANDLE);
    appleCam.add(fade);
    engine.setCamera(appleCam);
    notify();
  };

  /**
   * Narrow frames: widen the lens until the whole příborník and every table spot (the
   * guest plate at the left end included) fit, with a margin for the 56 px targets.
   */
  const mustFit = [
    new Vector3(SIDEBOARD_X - sideboardW / 2 - 0.05, sb.topY, sb.z + 0.2),
    new Vector3(SIDEBOARD_X + sideboardW / 2 + 0.05, sb.topY, sb.z + 0.2),
    GUEST.clone().add(new Vector3(-0.16, 0, 0)),
    HER.clone().add(new Vector3(0.25, 0, 0)),
  ];
  const fitTable = (aspect: number) => {
    const need = Math.max(
      ...mustFit.map((p) => Math.abs(p.x - CAMERA_POS.x) / Math.max(CAMERA_POS.z - p.z, 0.1)),
    );
    const have = Math.tan(deg(tableCam.fov) / 2) * aspect;
    if (need <= have) return;
    tableCam.fov = 2 * MathUtils.radToDeg(Math.atan(need / aspect));
    tableCam.updateProjectionMatrix(); // keeps the shift-lens view offset
  };
  engine.onResize((w, h) => {
    look.setSize(w, h);
    fitTable(w / h);
    appleCam.aspect = w / h;
    appleCam.updateProjectionMatrix();
    placeAppleCam();
    notify();
  });
  engine.setCamera(tableCam);

  // --- Animation state ------------------------------------------------------------------
  let clock = 0;
  let talkUntil = -1;
  let held: CorrectItem | null = null;
  const drops: Piece[] = [];
  const hops = new Map<WrongItem, number>();
  let fading: { t: number; half: number; cut: boolean } | null = null;

  engine.onFrame((dt, elapsed) => {
    clock = elapsed;
    flat.update(dt);
    tree.update(elapsed);
    if (talkUntil > 0 && elapsed > talkUntil) {
      talkUntil = -1;
      kuba.setPose('idle');
    }
    kuba.update(dt, elapsed);
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i];
      const k = Math.min((elapsed - d.born) / DROP_S, 1);
      d.obj.position.copy(d.at).add(new Vector3(0, 0.08 * (1 - k) * (1 - k), 0));
      if (k >= 1) drops.splice(i, 1);
    }
    hops.forEach((born, item) => {
      const obj = stored.get(item)!;
      const t = elapsed - born;
      const rest = slots.get(item)!;
      if (reducedMotion) {
        obj.visible = t >= BLINK_S || Math.floor(t / 0.075) % 2 === 1;
        if (t >= BLINK_S) hops.delete(item);
        return;
      }
      const k = Math.min(t / HOP_S, 1);
      // Up fast, down with a little landing bounce.
      const y =
        k < 0.4 ? Math.sin((k / 0.4) * (Math.PI / 2)) : Math.cos(((k - 0.4) / 0.6) * (Math.PI / 2));
      obj.position.copy(rest).add(new Vector3(0, HOP_H * Math.max(0, y), 0));
      if (k >= 1) {
        obj.position.copy(rest);
        hops.delete(item);
      }
    });
    if (fading) {
      fading.t += dt;
      const k = fading.t / fading.half;
      if (!fading.cut && k >= 1) {
        fading.cut = true;
        cutToApple();
      }
      fadeMat.opacity = fading.cut ? Math.max(0, 2 - k) : Math.min(1, k);
      if (fading.cut && k >= 2) {
        fading = null;
        fade.visible = false;
      }
    }
    board.update(dt);
    look.update(dt);
  });

  const project = (p: Vector3): ScreenPoint => engine.project(p);
  const hidden: ScreenPoint = { x: 0, y: 0, visible: false };
  const ray = new Raycaster();
  const carryPlane = new Plane(new Vector3(0, 1, 0), -(T.top + CARRY_LIFT));

  const placeNow = (item: CorrectItem, animate: boolean) => {
    const obj = stored.get(item)!;
    if (item !== 'candle') obj.visible = false;
    for (const [part, at] of placedParts[item]) {
      part.visible = !(inApple && herPlace.has(part));
      part.position.copy(at);
      if (animate && !reducedMotion) drops.push({ obj: part, at, born: clock });
    }
  };

  if (start === 'apple') {
    CORRECT_ITEMS.forEach((item) => placeNow(item, false));
    placeAppleCam();
    cutToApple();
  }
  engine.start();

  const appleScreen = (): Ch3View['apple'] => {
    if (!inApple) return { x: 0, y: 0, r: 0, visible: false };
    const c = appleCentre();
    const p = project(c);
    const right = new Vector3().setFromMatrixColumn(appleCam.matrixWorld, 0).normalize();
    const edge = project(c.clone().addScaledVector(right, APPLE_R));
    return {
      x: p.x,
      y: p.y,
      r: Math.max(Math.hypot(edge.x - p.x, edge.y - p.y), 24),
      visible: p.visible,
    };
  };

  return {
    view(): Ch3View {
      const items = {} as Record<TableItem, ScreenPoint>;
      for (const [item, at] of slots) {
        items[item] = inApple ? hidden : project(at.clone().add(new Vector3(0, 0.06, 0)));
      }
      const spots = {} as Record<CorrectItem, ScreenPoint[]>;
      for (const item of CORRECT_ITEMS) {
        spots[item] = inApple
          ? []
          : spotsWorld[item].map((p) => project(p.clone().add(new Vector3(0, 0.01, 0))));
      }
      return { items, spots, apple: appleScreen() };
    },
    onViewChange(cb: () => void): void {
      listeners.push(cb);
    },
    pick(item: CorrectItem): void {
      held = item;
      stored
        .get(item)!
        .position.copy(slots.get(item)!)
        .add(new Vector3(0, PICK_LIFT, 0));
    },
    carry(point: { x: number; y: number } | null): void {
      if (!held) return;
      const obj = stored.get(held)!;
      if (!point) {
        obj.position.copy(slots.get(held)!).add(new Vector3(0, PICK_LIFT, 0));
        return;
      }
      const { width, height } = engine.size;
      ray.setFromCamera(
        new Vector2((point.x / width) * 2 - 1, -(point.y / height) * 2 + 1),
        tableCam,
      );
      const hit = ray.ray.intersectPlane(carryPlane, new Vector3());
      if (!hit) return;
      hit.x = MathUtils.clamp(hit.x, -2.6, 2.6);
      hit.z = MathUtils.clamp(hit.z, -2.4, 0.2);
      obj.position.copy(hit);
    },
    unpick(item: CorrectItem): void {
      if (held === item) held = null;
      stored.get(item)!.position.copy(slots.get(item)!);
    },
    place(item: CorrectItem): void {
      if (held === item) held = null;
      placeNow(item, true);
    },
    bounce(item: WrongItem): void {
      hops.set(item, clock);
    },
    toApple(ms: number): void {
      if (inApple || fading) return;
      placeAppleCam();
      const total = reducedMotion ? 150 : Math.max(ms, 300);
      fading = { t: 0, half: total / 2000, cut: false };
      fade.visible = true;
    },
    cutApple(): void {
      board.cut();
    },
    pose(pose: Ch3Pose): void {
      kuba.setPose(pose);
      talkUntil = pose === 'talk' ? clock + TALK_S : -1;
    },
    capture(): string | null {
      if (!inApple) return engine.capture();
      const c = project(appleCentre());
      return engine.capture({ centerX: c.x, centerY: c.y });
    },
    dispose(): void {
      listeners.length = 0;
      engine.dispose();
    },
  };
}
