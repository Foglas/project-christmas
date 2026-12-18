import {
  BoxGeometry,
  CircleGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  MathUtils,
  Mesh,
  MeshLambertMaterial,
  Object3D,
  PlaneGeometry,
  Shape,
  ShapeGeometry,
  TorusGeometry,
} from 'three';
import { easeInOut } from '../camera';
import { SCENE_PALETTE as P, flat } from '../materials';

/** Untying: the bow shrinks away, the ribbon slides down and fades. */
const UNTIE_S = 0.6;
/** Tearing: the paper pieces fly off and fade (--t-ui-ish, slower to read). */
const TEAR_S = 0.7;
/** Reduced motion: every change is a short fade instead. */
const FADE_S = 0.3;
/** The envelope: lift and tilt, then the seal and the flap, then the polaroids. */
const LIFT_S = 0.6;
const FLAP_S = 0.6;
const SLIDE_S = 1.0;

export interface GiftLook {
  /** Width (x), height (y) and depth (z) in metres. */
  w: number;
  h: number;
  d: number;
  paper: string;
  paperShade: string;
  ribbon: string;
}

/** Gift 1 (red, gold ribbon), gift 2 (green, white ribbon), gift 3 (flat ochre package). */
export const GIFT_LOOKS: readonly GiftLook[] = [
  { w: 0.36, h: 0.27, d: 0.3, paper: P.berryRed, paperShade: P.redShade, ribbon: P.candleGold },
  { w: 0.28, h: 0.34, d: 0.26, paper: P.pineGreen, paperShade: P.pineShade, ribbon: P.snow },
  {
    w: 0.44,
    h: 0.1,
    d: 0.32,
    paper: P.pragueOchre,
    paperShade: P.ochreShade,
    ribbon: P.berryRed,
  },
];

export interface Gift {
  /** Origin at the bottom centre, the front facing +Z. */
  readonly group: Group;
  /** The bow (the tap target in the close-up). */
  readonly bow: Object3D;
  /** The wrapped volume (the swipe target), hidden once torn. */
  readonly paper: Object3D;
  untie(): void;
  tear(): void;
  /** Jumps to the opened state (a resume): no paper, no ribbon, the box open. */
  setOpened(): void;
  /** Gift 3 only: the seal breaks, the flap opens, the polaroids slide out. */
  openEnvelope(): void;
  update(dt: number): void;
}

/** A per-gift fading material (the shared cache can't fade one gift alone). */
function fading(color: string): MeshLambertMaterial {
  return new MeshLambertMaterial({ color, flatShading: true, transparent: true });
}

function mesh(geo: BoxGeometry | PlaneGeometry, mat: MeshLambertMaterial, x = 0, y = 0, z = 0) {
  const m = new Mesh(geo, mat);
  m.position.set(x, y, z);
  return m;
}

interface Piece {
  obj: Object3D;
  /** Fly direction (local), and spin. */
  dir: [number, number, number];
  spin: number;
}

/**
 * A wrapped gift: paper on five sides, a ribbon cross and a bow on top. Gifts 1 and 2
 * hold a cream box whose flaps open once the paper is off; gift 3 (`index` 2) is a flat
 * package holding an envelope with a red wax seal and two polaroids.
 */
export function buildGift(index: number, reducedMotion: boolean): Gift {
  const look = GIFT_LOOKS[index];
  const { w, h, d } = look;
  const envelopeGift = index === 2;
  const group = new Group();
  group.name = `gift-${index + 1}`;

  // --- What is inside ---------------------------------------------------------------
  const flaps: Group[] = [];
  let envelope: ReturnType<typeof buildEnvelope> | null = null;
  if (envelopeGift) {
    envelope = buildEnvelope(w * 0.82, d * 0.78, reducedMotion);
    envelope.group.position.y = 0.012;
    group.add(envelope.group);
  } else {
    const inner = new Mesh(new BoxGeometry(w - 0.012, h - 0.02, d - 0.012), flat(P.giftInside));
    inner.position.y = (h - 0.02) / 2;
    // The open top: a darker inside, just under the rim.
    const hollow = new Mesh(new PlaneGeometry(w - 0.03, d - 0.03), flat(P.giftInsideShade));
    hollow.rotation.x = -Math.PI / 2;
    hollow.position.y = h - 0.019;
    group.add(inner, hollow);
    // Two flaps hinged on the front and back rims, in the paper's colour (torn leftovers).
    for (const side of [1, -1]) {
      const hinge = new Group();
      hinge.position.set(0, h - 0.02, (side * (d - 0.012)) / 2);
      const flap = mesh(new BoxGeometry(w * 0.7, 0.004, d * 0.32), fading(look.paper));
      flap.position.z = (-side * d * 0.32) / 2;
      hinge.add(flap);
      hinge.visible = false;
      group.add(hinge);
      flaps.push(hinge);
    }
  }

  // --- Paper ------------------------------------------------------------------------
  const paper = new Group();
  paper.name = 'paper';
  const paperMat = fading(look.paper);
  const shadeMat = fading(look.paperShade);
  const t = 0.004;
  const pieces: Piece[] = [
    { obj: mesh(new BoxGeometry(w, h, t), paperMat, 0, h / 2, d / 2), dir: [0, 0.4, 1], spin: 1 },
    {
      obj: mesh(new BoxGeometry(w, h, t), paperMat, 0, h / 2, -d / 2),
      dir: [0, 0.4, -1],
      spin: -1,
    },
    {
      obj: mesh(new BoxGeometry(t, h, d), paperMat, -w / 2, h / 2, 0),
      dir: [-1, 0.5, 0.3],
      spin: 1,
    },
    {
      obj: mesh(new BoxGeometry(t, h, d), shadeMat, w / 2, h / 2, 0),
      dir: [1, 0.5, 0.3],
      spin: -1,
    },
    { obj: mesh(new BoxGeometry(w + t, t, d + t), paperMat, 0, h, 0), dir: [0.2, 1, 0.4], spin: 1 },
  ];
  pieces.forEach((p) => paper.add(p.obj));
  group.add(paper);

  // --- Ribbon and bow -----------------------------------------------------------------
  const ribbon = new Group();
  const ribbonMat = fading(look.ribbon);
  const band = Math.min(w, d) * 0.13;
  const e = t * 2;
  ribbon.add(
    mesh(new BoxGeometry(band, e, d + e), ribbonMat, 0, h + e / 2, 0),
    mesh(new BoxGeometry(w + e, e, band), ribbonMat, 0, h + e / 2, 0),
    mesh(new BoxGeometry(band, h, e), ribbonMat, 0, h / 2, d / 2 + e / 2),
    mesh(new BoxGeometry(band, h, e), ribbonMat, 0, h / 2, -d / 2 - e / 2),
    mesh(new BoxGeometry(e, h, band), ribbonMat, -w / 2 - e / 2, h / 2, 0),
    mesh(new BoxGeometry(e, h, band), ribbonMat, w / 2 + e / 2, h / 2, 0),
  );
  group.add(ribbon);

  const bow = new Group();
  bow.name = 'bow';
  bow.position.y = h + 0.012;
  const loopR = Math.min(w, d) * 0.17;
  for (const side of [-1, 1]) {
    const loop = new Mesh(new TorusGeometry(loopR, loopR * 0.3, 5, 10), ribbonMat);
    loop.scale.set(1, 0.62, 1);
    loop.rotation.set(-0.5, side * 0.35, side * 0.25);
    loop.position.set(side * loopR * 0.95, loopR * 0.45, 0);
    bow.add(loop);
  }
  const knot = new Mesh(new IcosahedronGeometry(loopR * 0.42, 0), ribbonMat);
  knot.position.y = loopR * 0.25;
  bow.add(knot);
  group.add(bow);

  // --- Animation --------------------------------------------------------------------
  let untieT = -1;
  let tearT = -1;
  let openT = -1;
  const setOpacity = (mat: MeshLambertMaterial, o: number) => {
    mat.opacity = o;
    mat.depthWrite = o >= 0.99;
  };
  const untiePose = (k: number) => {
    if (reducedMotion) {
      setOpacity(ribbonMat, 1 - k);
    } else {
      const s = Math.max(1 - easeInOut(k), 0.001);
      bow.scale.setScalar(s);
      bow.position.y = h + 0.012 + 0.05 * k;
      ribbon.position.y = -0.03 * k;
      setOpacity(ribbonMat, 1 - k);
    }
    bow.visible = ribbon.visible = k < 1;
  };
  const tearPose = (k: number) => {
    setOpacity(paperMat, 1 - k);
    setOpacity(shadeMat, 1 - k);
    if (!reducedMotion) {
      const e2 = easeInOut(k);
      for (const p of pieces) {
        const base = p.obj.userData['base'] as [number, number, number] | undefined;
        const [bx, by, bz] = base ?? [p.obj.position.x, p.obj.position.y, p.obj.position.z];
        p.obj.userData['base'] = [bx, by, bz];
        p.obj.position.set(
          bx + p.dir[0] * 0.25 * e2,
          by + p.dir[1] * 0.2 * e2,
          bz + p.dir[2] * 0.25 * e2,
        );
        p.obj.rotation.set(p.spin * 0.9 * e2, 0, p.spin * 0.6 * e2);
      }
    }
    paper.visible = k < 1;
    // The box opens as the paper goes.
    flaps.forEach((hinge, i) => {
      hinge.visible = true;
      const side = i === 0 ? 1 : -1;
      hinge.rotation.x = side * MathUtils.degToRad(125) * (reducedMotion ? 1 : easeInOut(k));
    });
  };

  return {
    group,
    bow,
    paper,
    untie(): void {
      if (untieT < 0) untieT = 0;
    },
    tear(): void {
      if (untieT < 0) untieT = UNTIE_S; // never torn with the bow on
      if (tearT < 0) tearT = 0;
    },
    setOpened(): void {
      untieT = tearT = 999;
      untiePose(1);
      tearPose(1);
    },
    openEnvelope(): void {
      if (envelope && openT < 0) openT = 0;
    },
    update(dt: number): void {
      if (untieT >= 0 && untieT < 999) {
        untieT += dt;
        const k = Math.min(untieT / (reducedMotion ? FADE_S : UNTIE_S), 1);
        untiePose(k);
        if (k >= 1) untieT = 999;
      }
      if (tearT >= 0 && tearT < 999) {
        tearT += dt;
        const k = Math.min(tearT / (reducedMotion ? FADE_S : TEAR_S), 1);
        tearPose(k);
        if (k >= 1) tearT = 999;
      }
      if (envelope && openT >= 0) {
        openT += dt;
        envelope.pose(openT);
      }
    },
  };
}

/**
 * The envelope: cream paper lying flat, its flap (hinged on the far edge) closed with a
 * red wax seal, two polaroids inside. `pose(t)` plays the opening at `t` seconds: it
 * lifts and tilts towards the viewer, the seal breaks, the flap opens and the polaroids
 * slide out. Under reduced motion it stands open at once and the polaroids fade in.
 */
function buildEnvelope(W: number, D: number, reducedMotion: boolean) {
  const group = new Group();
  group.name = 'envelope';
  const tilt = new Group(); // the envelope rotates about its near edge
  tilt.position.z = D / 2;
  group.add(tilt);
  const body = new Group();
  body.position.z = -D / 2;
  tilt.add(body);
  const paper = new Mesh(new BoxGeometry(W, 0.008, D), flat(P.paperLetter));
  paper.position.y = 0.004;
  body.add(paper);
  // The folds on the front: two pale diagonals.
  for (const side of [-1, 1]) {
    const fold = new Mesh(
      new BoxGeometry(Math.hypot(W / 2, D / 2), 0.001, 0.004),
      flat(P.envelopeShade),
    );
    fold.position.set((side * W) / 4, 0.0085, D / 4);
    fold.rotation.y = side * Math.atan2(D / 2, W / 2);
    body.add(fold);
  }

  // The polaroids, inside until they slide out over the far edge.
  const polaroids: { g: Group; mats: MeshLambertMaterial[]; side: number }[] = [];
  for (const side of [-1, 1]) {
    const g = new Group();
    const mats = [fading(P.polaroidPaper), fading(P.nightDeep), fading(P.candleGold)];
    const frame = new Mesh(new BoxGeometry(0.11, 0.003, 0.13), mats[0]);
    const photo = new Mesh(new PlaneGeometry(0.092, 0.092), mats[1]);
    photo.rotation.x = -Math.PI / 2;
    photo.position.set(0, 0.0016, -0.012);
    const sun = new Mesh(new CircleGeometry(0.016, 10), mats[2]);
    sun.rotation.x = -Math.PI / 2;
    sun.position.set(0, 0.0018, -0.012);
    g.add(frame, photo, sun);
    g.position.set(side * 0.03, 0.01 + (side + 1) * 0.002, 0);
    g.visible = false;
    body.add(g);
    polaroids.push({ g, mats, side });
  }

  // The flap: a triangle hinged on the far edge, pointing at the viewer, with the seal.
  const hinge = new Group();
  hinge.position.set(0, 0.0095, -D / 2);
  body.add(hinge);
  const tri = new Shape();
  tri.moveTo(-W / 2, 0);
  tri.lineTo(W / 2, 0);
  tri.lineTo(0, -D * 0.58);
  tri.closePath();
  // Its own double-sided material: it is seen from behind once open.
  const flapMat = new MeshLambertMaterial({
    color: P.envelopeShade,
    flatShading: true,
    side: DoubleSide,
  });
  const flapMesh = new Mesh(new ShapeGeometry(tri), flapMat);
  flapMesh.rotation.x = -Math.PI / 2;
  hinge.add(flapMesh);
  const seal = new Group();
  seal.position.set(0, 0.003, D * 0.5);
  const wax = new Mesh(new CylinderGeometry(0.028, 0.03, 0.006, 12), flat(P.sealLight));
  const ring = new Mesh(new CylinderGeometry(0.019, 0.019, 0.007, 12), flat(P.sealDark));
  seal.add(wax, ring);
  hinge.add(seal);

  const ends = { lift: LIFT_S, flap: LIFT_S + FLAP_S, slide: LIFT_S + FLAP_S + SLIDE_S };
  const pose = (t: number) => {
    const k = (from: number, to: number) =>
      reducedMotion ? 1 : easeInOut(MathUtils.clamp((t - from) / (to - from), 0, 1));
    const lift = k(0, ends.lift);
    group.position.y = 0.012 + 0.1 * lift;
    tilt.rotation.x = -MathUtils.degToRad(55) * lift;
    const flap = k(ends.lift, ends.flap);
    seal.scale.setScalar(Math.max(1 - flap * 2, 0.001));
    seal.visible = flap < 0.5;
    hinge.rotation.x = -MathUtils.degToRad(165) * flap;
    const slide = k(ends.flap, ends.slide);
    const fade = reducedMotion ? MathUtils.clamp(t / FADE_S, 0, 1) : 1;
    for (const p of polaroids) {
      p.g.visible = t >= (reducedMotion ? 0 : ends.flap);
      p.g.position.z = -(D / 2 + 0.03) * slide - (p.side + 1) * 0.02 * slide;
      p.g.position.x = p.side * (0.03 + 0.03 * slide);
      p.g.rotation.y = p.side * -0.12 * slide;
      p.mats.forEach((m) => (m.opacity = fade));
    }
  };
  return { group, pose };
}
