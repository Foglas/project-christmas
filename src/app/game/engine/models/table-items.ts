import {
  BoxGeometry,
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  Group,
  IcosahedronGeometry,
  Mesh,
  SphereGeometry,
  TorusGeometry,
} from 'three';
import { SCENE_PALETTE as P, flat } from '../materials';

// Low-poly table things for the evening (ch3 · Prostírání). Every builder returns a
// group with its origin at the bottom centre, standing on y = 0, front towards +Z.

function mesh(
  geo: ConstructorParameters<typeof Mesh>[0],
  color: string,
  x = 0,
  y = 0,
  z = 0,
): Mesh {
  const m = new Mesh(geo, flat(color));
  m.position.set(x, y, z);
  return m;
}

/** A dinner plate (radius ~0.12 m) with a berry-red rim line, lying flat. */
export function plate(rim: string = P.berryRed): Group {
  const g = new Group();
  g.add(mesh(new CylinderGeometry(0.12, 0.085, 0.018, 16), P.porcelain, 0, 0.009, 0));
  const ring = mesh(new TorusGeometry(0.085, 0.005, 4, 20), rim, 0, 0.019, 0);
  ring.rotation.x = Math.PI / 2;
  g.add(ring);
  return g;
}

/** Two plates stacked. */
export function plateStack(): Group {
  const g = new Group();
  const a = plate();
  const b = plate();
  b.position.y = 0.02;
  g.add(a, b);
  return g;
}

/** A plate standing on its edge in a little wire stand (the guest's plate on the shelf). */
export function standingPlate(): Group {
  const g = new Group();
  const p = plate(P.candleGold);
  p.rotation.x = Math.PI / 2 - 0.2;
  p.position.set(0, 0.125, -0.02);
  g.add(p);
  g.add(mesh(new BoxGeometry(0.12, 0.012, 0.06), P.silverShade, 0, 0.006, 0.02));
  return g;
}

export function fork(): Group {
  const g = new Group();
  g.add(mesh(new BoxGeometry(0.012, 0.004, 0.13), P.silver, 0, 0.002, 0.03));
  for (const dx of [-0.009, -0.003, 0.003, 0.009])
    g.add(mesh(new BoxGeometry(0.003, 0.004, 0.045), P.silver, dx, 0.002, -0.06));
  g.add(mesh(new BoxGeometry(0.024, 0.004, 0.012), P.silver, 0, 0.002, -0.036));
  return g;
}

export function knife(): Group {
  const g = new Group();
  g.add(mesh(new BoxGeometry(0.014, 0.005, 0.1), P.silverShade, 0, 0.0025, 0.05));
  g.add(mesh(new BoxGeometry(0.02, 0.003, 0.11), P.silver, 0.002, 0.0015, -0.055));
  return g;
}

/** Forks and knives standing upright in a little pot (the cutlery on the příborník). */
export function cutleryPot(): Group {
  const g = new Group();
  g.add(mesh(new CylinderGeometry(0.035, 0.03, 0.07, 8), P.porcelainShade, 0, 0.035, 0));
  const pieces: [() => Group, number][] = [
    [fork, -0.03],
    [fork, -0.01],
    [knife, 0.01],
    [knife, 0.03],
  ];
  for (const [make, dx] of pieces) {
    const piece = make();
    piece.rotation.x = -Math.PI / 2;
    piece.position.set(dx, 0.13, 0);
    piece.rotation.z = dx * 3;
    g.add(piece);
  }
  return g;
}

/** A wine glass (with a little red wine). */
export function wineGlass(): Group {
  const g = new Group();
  g.add(mesh(new CylinderGeometry(0.035, 0.035, 0.005, 10), P.glassBowl, 0, 0.0025, 0));
  g.add(mesh(new CylinderGeometry(0.004, 0.004, 0.08, 6), P.glassBowl, 0, 0.045, 0));
  const bowl = mesh(new ConeGeometry(0.04, 0.07, 10, 1, true), P.glassBowl, 0, 0.12, 0);
  bowl.rotation.x = Math.PI;
  g.add(bowl);
  g.add(mesh(new CylinderGeometry(0.026, 0.012, 0.02, 10), P.wine, 0, 0.1, 0));
  return g;
}

export function glassPair(): Group {
  const g = new Group();
  const a = wineGlass();
  a.position.x = -0.04;
  const b = wineGlass();
  b.position.x = 0.04;
  g.add(a, b);
  return g;
}

/** A silvery carp scale. */
export function fishScale(): Mesh {
  const m = mesh(new CircleGeometry(0.022, 8), P.fishScale);
  m.rotation.x = -Math.PI / 2;
  m.scale.y = 0.8;
  return m;
}

/** The fish scale on a little saucer (on the shelf). */
export function scaleSaucer(): Group {
  const g = new Group();
  g.add(mesh(new CylinderGeometry(0.06, 0.045, 0.012, 12), P.porcelain, 0, 0.006, 0));
  const s = fishScale();
  s.position.y = 0.0135;
  s.rotation.z = 0.4;
  g.add(s);
  return g;
}

/** A yellow rubber duck. */
export function rubberDuck(): Group {
  const g = new Group();
  const body = mesh(new IcosahedronGeometry(0.05, 1), P.duck, 0, 0.04, 0);
  body.scale.set(1.15, 0.8, 1);
  const head = mesh(new IcosahedronGeometry(0.03, 1), P.duck, 0, 0.09, 0.025);
  const beak = mesh(new ConeGeometry(0.012, 0.03, 6), P.duckBeak, 0, 0.088, 0.06);
  beak.rotation.x = Math.PI / 2;
  const tail = mesh(new ConeGeometry(0.018, 0.035, 5), P.duck, 0, 0.065, -0.055);
  tail.rotation.x = -Math.PI / 3;
  for (const dx of [-0.012, 0.012])
    g.add(mesh(new SphereGeometry(0.004, 4, 3), P.ink, dx, 0.1, 0.05));
  g.add(body, head, beak, tail);
  return g;
}

/** A TV remote standing on its end, buttons towards the room, tipped back a little. */
export function tvRemote(): Group {
  const g = new Group();
  const body = new Group();
  body.add(mesh(new BoxGeometry(0.045, 0.16, 0.02), P.remote, 0, 0.08, 0));
  body.add(mesh(new BoxGeometry(0.012, 0.012, 0.004), P.berryRed, 0, 0.14, 0.011));
  for (let r = 0; r < 3; r++)
    for (const dx of [-0.01, 0.01])
      body.add(
        mesh(new BoxGeometry(0.008, 0.008, 0.004), P.porcelainShade, dx, 0.105 - r * 0.022, 0.011),
      );
  body.rotation.x = -0.2;
  g.add(body);
  return g;
}

/** A grey cat-shaped slipper with two ears and dark eyes. */
export function catSlipper(): Group {
  const g = new Group();
  const sole = mesh(new BoxGeometry(0.2, 0.025, 0.08), P.slipperShade, 0, 0.0125, 0);
  const body = mesh(new IcosahedronGeometry(0.06, 1), P.slipper, 0.02, 0.045, 0);
  body.scale.set(1.9, 0.7, 0.75);
  const head = mesh(new IcosahedronGeometry(0.035, 1), P.slipper, 0.08, 0.06, 0);
  g.add(sole, body, head);
  for (const dz of [-0.018, 0.018]) {
    const ear = mesh(new ConeGeometry(0.012, 0.028, 4), P.slipper, 0.085, 0.095, dz);
    g.add(ear);
    g.add(mesh(new SphereGeometry(0.005, 4, 3), P.ink, 0.11, 0.065, dz * 0.7));
  }
  return g;
}
