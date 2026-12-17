import {
  BoxGeometry,
  CatmullRomCurve3,
  Color,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  LatheGeometry,
  Mesh,
  Object3D,
  Shape,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three';
import { SCENE_PALETTE as P, flat, unlit, vertexColored } from '../materials';

/** Every ornament the models can build (ch1's box: 8 ornaments and the star). */
export type OrnamentKind =
  'red' | 'gold' | 'heart' | 'straw' | 'bird' | 'cane' | 'cone' | 'bell' | 'star';

/**
 * Builds one ornament with its origin at the hang point, so it dangles below a slot
 * anchor. Sizes are exaggerated (~14 cm) so they read on a phone across the room.
 */
export function buildOrnament(item: OrnamentKind): Group {
  const g = new Group();
  g.name = `ornament-${item}`;
  const body = BUILDERS[item]();
  g.add(body);
  if (item !== 'star') {
    const hook = new Mesh(new CylinderGeometry(0.003, 0.003, 0.05, 3), flat(P.trunk));
    hook.position.y = -0.02;
    g.add(hook);
  }
  return g;
}

const BUILDERS: Record<OrnamentKind, () => Object3D> = {
  red: () => bauble(P.berryRed, P.redShade),
  gold: () => bauble(P.candleGold, P.goldShade),
  heart,
  straw,
  bird,
  cane,
  cone,
  bell,
  star,
};

function at<T extends Object3D>(o: T, x: number, y: number, z = 0): T {
  o.position.set(x, y, z);
  return o;
}

function bauble(color: string, shade: string): Object3D {
  const g = new Group();
  const ball = at(new Mesh(new IcosahedronGeometry(0.068, 1), flat(color)), 0, -0.115);
  const band = at(new Mesh(new CylinderGeometry(0.069, 0.069, 0.014, 12), flat(shade)), 0, -0.115);
  const cap = at(new Mesh(new CylinderGeometry(0.016, 0.02, 0.025, 6), flat(P.cap)), 0, -0.045);
  const shine = at(new Mesh(new IcosahedronGeometry(0.014, 0), unlit(P.snow)), -0.03, -0.09, 0.055);
  g.add(ball, band, cap, shine);
  return g;
}

function heartShape(s: number): Shape {
  const h = new Shape();
  h.moveTo(0, -0.9 * s);
  h.bezierCurveTo(-1.1 * s, -0.1 * s, -1.0 * s, 0.9 * s, -0.45 * s, 0.9 * s);
  h.bezierCurveTo(-0.2 * s, 0.9 * s, 0, 0.7 * s, 0, 0.5 * s);
  h.bezierCurveTo(0, 0.7 * s, 0.2 * s, 0.9 * s, 0.45 * s, 0.9 * s);
  h.bezierCurveTo(1.0 * s, 0.9 * s, 1.1 * s, -0.1 * s, 0, -0.9 * s);
  return h;
}

function heart(): Object3D {
  const g = new Group();
  const geo = new ExtrudeGeometry(heartShape(0.075), {
    depth: 0.018,
    bevelEnabled: false,
    curveSegments: 4,
  });
  const cookie = at(new Mesh(geo, flat(P.gingerbread)), 0, -0.1, -0.009);
  // Icing: an outline ring in front.
  const ring = heartShape(0.066);
  ring.holes.push(heartShape(0.052));
  const icing = new ExtrudeGeometry(ring, { depth: 0.004, bevelEnabled: false, curveSegments: 4 });
  g.add(cookie, at(new Mesh(icing, flat(P.icing)), 0, -0.1, 0.01));
  return g;
}

function straw(): Object3D {
  const g = new Group();
  for (let i = 0; i < 4; i++) {
    const stick = new Mesh(new BoxGeometry(0.17, 0.012, 0.008), flat(P.straw));
    stick.rotation.z = (i * Math.PI) / 4;
    g.add(at(stick, 0, -0.1));
  }
  g.add(at(new Mesh(new IcosahedronGeometry(0.016, 0), flat(P.berryRed)), 0, -0.1, 0.008));
  return g;
}

function bird(): Object3D {
  const g = new Group();
  const body = at(new Mesh(new IcosahedronGeometry(0.05, 1), flat(P.glass)), 0, -0.1);
  body.scale.set(1.5, 1, 1);
  const head = at(new Mesh(new IcosahedronGeometry(0.032, 1), flat(P.glass)), -0.065, -0.075);
  const tail = new Mesh(new ConeGeometry(0.03, 0.07, 4), flat(P.glassShade));
  tail.rotation.z = -Math.PI / 2 - 0.5;
  const beak = new Mesh(new ConeGeometry(0.009, 0.025, 4), flat(P.candleGold));
  beak.rotation.z = Math.PI / 2;
  const eye = at(new Mesh(new IcosahedronGeometry(0.006, 0), unlit(P.ink)), -0.075, -0.068, 0.027);
  g.add(body, head, at(tail, 0.085, -0.085), at(beak, -0.1, -0.075), eye);
  return g;
}

function cane(): Object3D {
  const curve = new CatmullRomCurve3([
    new Vector3(0.03, -0.2, 0),
    new Vector3(0.03, -0.09, 0),
    new Vector3(0.025, -0.045, 0),
    new Vector3(0, -0.02, 0),
    new Vector3(-0.03, -0.035, 0),
    new Vector3(-0.04, -0.06, 0),
  ]);
  const tubular = 28;
  const radial = 6;
  const geo = new TubeGeometry(curve, tubular, 0.013, radial, false);
  const red = new Color(P.berryRed);
  const white = new Color(P.snow);
  const colors: number[] = [];
  for (let i = 0; i <= tubular; i++) {
    const c = Math.floor(i / 2) % 2 ? red : white;
    for (let j = 0; j <= radial; j++) colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new Float32BufferAttribute(colors, 3));
  return new Mesh(geo, vertexColored());
}

function cone(): Object3D {
  const pts: Vector2[] = [];
  const n = 9;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const r = Math.sin(u * Math.PI) * 0.045 * (i % 2 ? 1 : 0.8) + 0.002;
    pts.push(new Vector2(r, -0.04 - u * 0.13));
  }
  const lathe = new Mesh(new LatheGeometry(pts.reverse(), 7), flat(P.cone));
  const stem = at(
    new Mesh(new CylinderGeometry(0.008, 0.01, 0.02, 5), flat(P.coneShade)),
    0,
    -0.035,
  );
  return new Group().add(lathe, stem);
}

function bell(): Object3D {
  const pts = [
    new Vector2(0.0, -0.035),
    new Vector2(0.025, -0.04),
    new Vector2(0.038, -0.07),
    new Vector2(0.045, -0.11),
    new Vector2(0.065, -0.135),
    new Vector2(0.06, -0.145),
    new Vector2(0.0, -0.13),
  ];
  const shell = new Mesh(new LatheGeometry(pts, 9), flat(P.candleGold));
  const clapper = at(new Mesh(new IcosahedronGeometry(0.017, 0), flat(P.berryRed)), 0, -0.15);
  const loop = at(
    new Mesh(new CylinderGeometry(0.008, 0.008, 0.02, 5), flat(P.berryRed)),
    0,
    -0.03,
  );
  return new Group().add(shell, clapper, loop);
}

function star(): Object3D {
  const s = new Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.055 : 0.13;
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  const geo = new ExtrudeGeometry(s, {
    depth: 0.025,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 1,
  });
  geo.translate(0, 0.1, -0.0125);
  return new Mesh(geo, flat(P.candleGold));
}

export interface OrnamentBox {
  readonly group: Group;
  /** Shows or hides an item's mini copy in the box (used or held items leave it). */
  setInBox(item: OrnamentKind, inBox: boolean): void;
}

/** The wooden ornament box Kuba holds: 3 × 3 compartments with mini ornaments. */
export function buildOrnamentBox(items: readonly OrnamentKind[]): OrnamentBox {
  const group = new Group();
  group.name = 'ornament-box';
  const W = 0.42;
  const D = 0.3;
  const H = 0.09;
  group.add(at(new Mesh(new BoxGeometry(W, 0.015, D), flat(P.woodWarm)), 0, 0));
  const wall = (w: number, d: number, x: number, z: number) =>
    group.add(at(new Mesh(new BoxGeometry(w, H, d), flat(P.woodLight)), x, H / 2, z));
  wall(W, 0.015, 0, D / 2);
  wall(W, 0.015, 0, -D / 2);
  wall(0.015, D, W / 2, 0);
  wall(0.015, D, -W / 2, 0);
  // Red paper lining and dividers.
  group.add(at(new Mesh(new BoxGeometry(W - 0.03, 0.005, D - 0.03), flat(P.berryRed)), 0, 0.01));
  const minis = new Map<OrnamentKind, Object3D>();
  items.forEach((item, i) => {
    const mini = buildOrnament(item);
    mini.scale.setScalar(0.55);
    mini.rotation.x = -Math.PI / 2.4;
    const col = i % 3;
    const row = Math.floor(i / 3);
    mini.position.set((col - 1) * 0.13, 0.03, (row - 1) * 0.09 - 0.05);
    group.add(mini);
    minis.set(item, mini);
  });
  return {
    group,
    setInBox(item: OrnamentKind, inBox: boolean): void {
      const m = minis.get(item);
      if (m) m.visible = inBox;
    },
  };
}
