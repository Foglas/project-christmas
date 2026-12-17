import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Float32BufferAttribute,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
  Points,
  PointsMaterial,
  TorusGeometry,
} from 'three';
import type { TimeOfDay } from '../../game-state.service';
import { SCENE_PALETTE as P, flat, unlit, vertexColored } from '../materials';

/** Room size (docs/design.md, "3D scale (flat)"). The floor is y = 0, the back wall z = -3. */
export const ROOM = { width: 6, depth: 6, height: 3.4 } as const;
const HALF = ROOM.width / 2;
const WALL_DEPTH = 0.38; // box-window reveal
const SILL = 0.85;
const WINDOW_TOP = 3.0;
const WINDOW_W = 1.1;
/** Centres (x) of the two box windows on the back wall. */
export const WINDOW_X = [-1.55, 0.35] as const;

export interface Flat {
  readonly group: Group;
  /** Advances ambient motion (snow behind the windows). */
  update(dt: number): void;
}

/**
 * The Prague flat's living room: herringbone parquet, cornice and rosette, two tall
 * box windows with snowy roofs outside. One model for every part of the day; only
 * `rano` (morning light) is built so far.
 */
export function buildFlat(time: TimeOfDay, reducedMotion: boolean): Flat {
  const group = new Group();
  group.name = 'flat';
  group.add(parquet());
  group.add(walls());
  group.add(ceiling());
  WINDOW_X.forEach((x) => group.add(boxWindow(x)));
  group.add(outside());
  const snow = snowfall();
  group.add(snow);
  lights(group, time);

  const positions = snow.geometry.getAttribute('position') as BufferAttribute;
  return {
    group,
    update(dt: number): void {
      if (reducedMotion) return;
      for (let i = 0; i < positions.count; i++) {
        let y = positions.getY(i) - dt * (0.35 + (i % 5) * 0.06);
        if (y < -1) y += 7;
        positions.setY(i, y);
        positions.setX(i, positions.getX(i) + Math.sin(y * 1.3 + i) * dt * 0.05);
      }
      positions.needsUpdate = true;
    },
  };
}

function box(
  w: number,
  h: number,
  d: number,
  color: string,
  x: number,
  y: number,
  z: number,
): Mesh {
  const m = new Mesh(new BoxGeometry(w, h, d), flat(color));
  m.position.set(x, y, z);
  return m;
}

/** Herringbone parquet in 0.5 × 0.1 m strips, laid at 45°, one merged mesh. */
function parquet(): Mesh {
  const L = 0.5;
  const W = 0.1;
  const positions: number[] = [];
  const colors: number[] = [];
  const base = [new Color(P.parquet), new Color(P.parquetDark), new Color(P.woodLight)];
  const cos = Math.SQRT1_2;
  const rot = (x: number, z: number): [number, number] => [(x - z) * cos, (x + z) * cos];
  const quad = (x0: number, z0: number, w: number, d: number, c: Color) => {
    const corners = [rot(x0, z0), rot(x0 + w, z0), rot(x0 + w, z0 + d), rot(x0, z0 + d)];
    const cx = (corners[0][0] + corners[2][0]) / 2;
    const cz = (corners[0][1] + corners[2][1]) / 2;
    if (Math.abs(cx) > HALF + 0.4 || Math.abs(cz) > HALF + 0.4) return;
    for (const i of [0, 2, 1, 0, 3, 2]) {
      positions.push(corners[i][0], 0, corners[i][1]);
      colors.push(c.r, c.g, c.b);
    }
  };
  // Lattice: (W, W) steps along a staircase, (L, -L) between staircases.
  let n = 0;
  for (let m = -12; m <= 12; m++) {
    for (let k = -60; k <= 60; k++) {
      const ox = k * W + m * L;
      const oz = k * W - m * L;
      const shade = base[(n++ * 7) % 3]
        .clone()
        .multiplyScalar(0.94 + ((k * 13 + m * 7) % 5) * 0.03);
      quad(ox, oz, L, W, shade);
      quad(ox, oz + W, W, L, shade.clone().multiplyScalar(0.96));
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mesh = new Mesh(geo, vertexColored());
  mesh.name = 'parquet';
  return mesh;
}

function walls(): Group {
  const g = new Group();
  const H = ROOM.height;
  const backZ = -HALF - WALL_DEPTH / 2;
  // Back wall: solid pieces around the two openings (their sides form the reveals).
  const edges = [-HALF, ...WINDOW_X.flatMap((x) => [x - WINDOW_W / 2, x + WINDOW_W / 2]), HALF];
  for (let i = 0; i < edges.length; i += 2) {
    const w = edges[i + 1] - edges[i];
    g.add(box(w, H, WALL_DEPTH, P.wallShade, edges[i] + w / 2, H / 2, backZ));
  }
  WINDOW_X.forEach((x) => {
    g.add(box(WINDOW_W, SILL, WALL_DEPTH, P.wallShade, x, SILL / 2, backZ));
    const top = H - WINDOW_TOP;
    g.add(box(WINDOW_W, top, WALL_DEPTH, P.wallShade, x, WINDOW_TOP + top / 2, backZ));
  });
  // Side and front walls.
  g.add(box(0.1, H, ROOM.depth, P.wall, -HALF - 0.05, H / 2, 0));
  g.add(box(0.1, H, ROOM.depth, P.wall, HALF + 0.05, H / 2, 0));
  g.add(box(ROOM.width, H, 0.1, P.wall, 0, H / 2, HALF + 0.05));
  // Skirting boards.
  const s = 0.12;
  g.add(box(ROOM.width, s, 0.03, P.skirting, 0, s / 2, -HALF + 0.015));
  g.add(box(0.03, s, ROOM.depth, P.skirting, -HALF + 0.015, s / 2, 0));
  g.add(box(0.03, s, ROOM.depth, P.skirting, HALF - 0.015, s / 2, 0));
  g.name = 'walls';
  return g;
}

function ceiling(): Group {
  const g = new Group();
  const H = ROOM.height;
  const plane = new Mesh(new PlaneGeometry(ROOM.width, ROOM.depth), flat(P.ceiling));
  plane.rotation.x = Math.PI / 2;
  plane.position.y = H;
  g.add(plane);
  // Cornice: two stepped mouldings around the room.
  const steps: [number, number, string][] = [
    [0.2, 0.1, P.cornice],
    [0.09, 0.2, P.corniceShade],
  ];
  let y = H;
  for (const [h, d, c] of steps) {
    y -= h;
    const cy = y + h / 2;
    g.add(box(ROOM.width, h, d, c, 0, cy, -HALF + d / 2));
    g.add(box(ROOM.width, h, d, c, 0, cy, HALF - d / 2));
    g.add(box(d, h, ROOM.depth, c, -HALF + d / 2, cy, 0));
    g.add(box(d, h, ROOM.depth, c, HALF - d / 2, cy, 0));
  }
  // Stucco rosette.
  const disc = new Mesh(new CylinderGeometry(0.5, 0.55, 0.04, 16), flat(P.cornice));
  disc.position.set(0, H - 0.02, 0);
  const ring = new Mesh(new TorusGeometry(0.36, 0.04, 6, 16), flat(P.ceiling));
  ring.rotation.x = Math.PI / 2;
  ring.position.set(0, H - 0.05, 0);
  const boss = new Mesh(new CylinderGeometry(0.1, 0.16, 0.09, 10), flat(P.corniceShade));
  boss.position.set(0, H - 0.07, 0);
  g.add(disc, ring, boss);
  g.name = 'ceiling';
  return g;
}

/** A double box window: cream inner sash, wooden outer sash, deep sill. */
function boxWindow(x: number): Group {
  const g = new Group();
  const h = WINDOW_TOP - SILL;
  const cy = SILL + h / 2;
  const bar = 0.05;
  const sash = (z: number, color: string, mullion: string) => {
    g.add(box(WINDOW_W, bar, bar, color, x, SILL + bar / 2, z));
    g.add(box(WINDOW_W, bar, bar, color, x, WINDOW_TOP - bar / 2, z));
    g.add(box(bar, h, bar, color, x - WINDOW_W / 2 + bar / 2, cy, z));
    g.add(box(bar, h, bar, color, x + WINDOW_W / 2 - bar / 2, cy, z));
    g.add(box(0.06, h, 0.06, mullion, x, cy, z));
    g.add(box(WINDOW_W, 0.06, 0.06, mullion, x, SILL + h * 0.6, z));
  };
  sash(-HALF - 0.03, P.skirting, P.woodWarm);
  sash(-HALF - WALL_DEPTH + 0.04, P.woodWarm, P.woodWarm);
  // Inner sill (a shelf) and its little snow-white top.
  g.add(box(WINDOW_W + 0.24, 0.05, 0.16, P.skirting, x, SILL + 0.01, -HALF + 0.04));
  // Morning light falling on the floor in front of the window.
  g.add(lightPatch(x));
  g.name = 'window';
  return g;
}

function lightPatch(x: number): Mesh {
  const geo = new BufferGeometry();
  const z0 = -HALF + 0.02;
  // A parallelogram stretched into the room and slightly to the right (sun from the left).
  const pts = [
    [x - WINDOW_W / 2, z0],
    [x + WINDOW_W / 2, z0],
    [x + WINDOW_W / 2 + 0.7, z0 + 1.9],
    [x - WINDOW_W / 2 + 0.5, z0 + 1.9],
  ];
  const v: number[] = [];
  for (const i of [0, 2, 1, 0, 3, 2]) v.push(pts[i][0], 0.004, pts[i][1]);
  geo.setAttribute('position', new Float32BufferAttribute(v, 3));
  const m = new MeshBasicMaterial({
    color: P.morningPink,
    transparent: true,
    opacity: 0.28,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const mesh = new Mesh(geo, m);
  mesh.renderOrder = 1;
  return mesh;
}

/** Pale sky and snowy Prague roofs, unlit, seen through the windows. */
function outside(): Group {
  const g = new Group();
  const sky = new PlaneGeometry(40, 16, 1, 4);
  const pos = sky.getAttribute('position');
  const top = new Color(P.skyTop);
  const bottom = new Color(P.skyBottom);
  const colors: number[] = [];
  for (let i = 0; i < pos.count; i++) {
    const c = bottom.clone().lerp(top, (pos.getY(i) + 8) / 16);
    colors.push(c.r, c.g, c.b);
  }
  sky.setAttribute('color', new Float32BufferAttribute(colors, 3));
  const skyMesh = new Mesh(sky, new MeshBasicMaterial({ vertexColors: true }));
  skyMesh.position.set(0, 4, -26);
  g.add(skyMesh);

  // Houses across the street: facades in Prague pastels with snow on the roofs.
  const haze = new Color(P.skyBottom);
  const tint = (c: string, k: number) => `#${new Color(c).lerp(haze, k).getHexString()}`;
  const facades = [P.pragueOchre, P.pragueSalmon, P.pragueMint, P.cornice, P.pragueOchre];
  let x = -9;
  let i = 0;
  while (x < 9) {
    const w = 2.6 + ((i * 37) % 10) / 10;
    const h = 2.2 + ((i * 53) % 7) / 5;
    const z = -14 - (i % 2) * 2;
    const k = 0.35 + (i % 2) * 0.15;
    const y = -1.2;
    const facade = new Mesh(
      new BoxGeometry(w, h, 0.4),
      unlit(tint(facades[i % facades.length], k)),
    );
    facade.position.set(x + w / 2, y + h / 2, z);
    const roof = new Mesh(
      new CylinderGeometry(0.01, w * 0.62, 1.1, 4, 1),
      unlit(tint(P.snow, 0.15)),
    );
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1, 1, 0.5);
    roof.position.set(x + w / 2, y + h + 0.55, z);
    g.add(facade, roof);
    // A lit window or two.
    const win = new Mesh(new PlaneGeometry(0.28, 0.4), unlit(tint(P.candleGold, 0.3)));
    win.position.set(x + w * 0.35, y + h * 0.55, z + 0.21);
    g.add(win);
    x += w + 0.15;
    i++;
  }
  g.name = 'outside';
  return g;
}

/** Snowflakes falling between the window and the houses. */
function snowfall(): Points {
  const count = 260;
  const v = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    v[i * 3] = -4 + ((i * 7919) % 800) / 100;
    v[i * 3 + 1] = -1 + ((i * 104729) % 700) / 100;
    v[i * 3 + 2] = -4.2 - ((i * 1301) % 600) / 100;
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(v, 3));
  const pts = new Points(
    geo,
    new PointsMaterial({ color: P.snow, size: 0.05, transparent: true, opacity: 0.9 }),
  );
  pts.name = 'snow';
  return pts;
}

function lights(parent: Object3D, time: TimeOfDay): void {
  if (time !== 'rano') {
    // Later chapters add their own light rigs (večer lamp, noc tree lights).
    parent.add(new HemisphereLight(P.goldPale, P.woodWarm, 0.6));
    return;
  }
  // Soft pink-white morning: sky fill plus a low sun through the windows.
  parent.add(new HemisphereLight('#fff6f0', '#e8cdb8', 2.2));
  const sun = new DirectionalLight('#ffe9e0', 1.6);
  sun.position.set(-2.5, 4.5, -7);
  sun.target.position.set(1, 0, 1);
  parent.add(sun, sun.target);
}
