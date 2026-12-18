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
  IcosahedronGeometry,
  PlaneGeometry,
  PointLight,
  Points,
  PointsMaterial,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  TorusGeometry,
} from 'three';
import type { TimeOfDay } from '../../game-state.service';
import { SCENE_PALETTE as P, flat, unlit, vertexColored } from '../materials';
import { glowTexture } from './tree';

/** Room size (docs/design.md, "3D scale (flat)"). The floor is y = 0, the back wall z = -3. */
export const ROOM = { width: 6, depth: 6, height: 3.4 } as const;
const HALF = ROOM.width / 2;
const WALL_DEPTH = 0.38; // box-window reveal
const SILL = 0.85;
const WINDOW_TOP = 3.0;
const WINDOW_W = 1.1;
/** Centres (x) of the two box windows on the back wall. */
export const WINDOW_X = [-1.55, 0.35] as const;

/** The příborník (sideboard) between the windows, with the Betlémské světlo candle on it. */
export interface Sideboard {
  readonly group: Group;
  /** Just above the wick: the candle hotspot and the photo's centre (moves with the candle). */
  readonly candleTop: Object3D;
  /** The candle in its brass holder, origin at its foot (ch3 carries it to the table). */
  readonly candle: Group;
  /** Surfaces items stand on (local to the flat): the top, and the open shelf (večer only). */
  readonly topY: number;
  readonly shelfY: number | null;
  /** Centre line (z) of the top and the shelf. */
  readonly z: number;
  /** Lights the flame; `intensity` scales its light (the evening room needs less). */
  lightCandle(intensity?: number): void;
}

export interface Flat {
  readonly group: Group;
  /** Built for every time of day except ráno (the morning camera never sees it). */
  readonly sideboard: Sideboard | null;
  /** Advances ambient motion (snow behind the windows, the candle flame). */
  update(dt: number): void;
}

/** Centre (x) of the příborník: between the two windows. */
export const SIDEBOARD_X = (WINDOW_X[0] + WINDOW_X[1]) / 2;

/**
 * Večer: the dining table (docs/design.md, "Večer table"), 1.7 × 1.1 m with a white
 * cloth, in front of the příborník. Her place is on the near side, Kuba's on the far side.
 */
export const DINING_TABLE = { x: SIDEBOARD_X, z: -1.2, width: 1.7, depth: 1.1, top: 0.76 } as const;

/**
 * The Prague flat's living room: herringbone parquet, cornice and rosette, two tall
 * box windows with snowy roofs outside. One model for every part of the day: `rano`
 * (morning light), `odpoledne` (dusk-violet light, the příborník with its candle) and
 * `vecer` (dark-blue windows with city lights, the lit floor lamp, the dining table and
 * a wider příborník with an open shelf); `noc` is the same room with the lamp off, lit
 * only by a faint moonlit fill (the tree lights and the candle come from the scene).
 */
export function buildFlat(time: TimeOfDay, reducedMotion: boolean): Flat {
  const group = new Group();
  group.name = 'flat';
  group.add(parquet());
  group.add(walls());
  group.add(ceiling());
  WINDOW_X.forEach((x) => group.add(boxWindow(x, time)));
  group.add(outside(time));
  const snow = snowfall();
  group.add(snow);
  lights(group, time);
  const evening = time === 'vecer' || time === 'noc';
  const sideboard = time === 'rano' ? null : buildSideboard(reducedMotion, evening);
  if (sideboard) group.add(sideboard.group);
  if (evening) group.add(diningTable());
  // At night the lamp is off: only the tree lights and the candle glow.
  if (time === 'vecer') group.add(floorLamp());

  const positions = snow.geometry.getAttribute('position') as BufferAttribute;
  let elapsed = 0;
  return {
    group,
    sideboard,
    update(dt: number): void {
      elapsed += dt;
      sideboard?.update(elapsed);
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
function boxWindow(x: number, time: TimeOfDay): Group {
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
  if (time === 'rano') g.add(lightPatch(x));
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

/** The sky and snowy Prague roofs, unlit, seen through the windows (pale or dusky). */
function outside(time: TimeOfDay): Group {
  const g = new Group();
  const sky = new PlaneGeometry(40, 16, 1, 4);
  const pos = sky.getAttribute('position');
  const dusk = time !== 'rano';
  const night = time === 'vecer' || time === 'noc';
  const top = new Color(night ? P.nightWindowTop : dusk ? P.duskWindowTop : P.skyTop);
  const bottom = new Color(night ? P.nightWindowBottom : dusk ? P.duskWindowBottom : P.skyBottom);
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
  const haze = bottom.clone();
  const tint = (c: string, k: number) => `#${new Color(c).lerp(haze, k).getHexString()}`;
  const facades = [P.pragueOchre, P.pragueSalmon, P.pragueMint, P.cornice, P.pragueOchre];
  let x = -9;
  let i = 0;
  while (x < 9) {
    const w = 2.6 + ((i * 37) % 10) / 10;
    const h = 2.2 + ((i * 53) % 7) / 5;
    const z = -14 - (i % 2) * 2;
    const k = night ? 0.7 + (i % 2) * 0.1 : 0.35 + (i % 2) * 0.15;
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
    // A lit window or two (city lights in the evening).
    const winColor = night ? P.candleGold : tint(P.candleGold, 0.3);
    const win = new Mesh(new PlaneGeometry(0.28, 0.4), unlit(winColor));
    win.position.set(x + w * 0.35, y + h * 0.55, z + 0.21);
    g.add(win);
    if (night && i % 2 === 0) {
      const win2 = new Mesh(new PlaneGeometry(0.28, 0.4), unlit(winColor));
      win2.position.set(x + w * 0.7, y + h * 0.3, z + 0.21);
      g.add(win2);
    }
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
  if (time === 'odpoledne') {
    // Late afternoon: a dusk-violet fill and cool light from the windows.
    parent.add(new HemisphereLight('#d9cce8', '#7a6688', 1.9));
    const dusk = new DirectionalLight('#c7b6e0', 0.7);
    dusk.position.set(-1, 3.5, -7);
    dusk.target.position.set(0, 0, 1);
    parent.add(dusk, dusk.target);
    return;
  }
  if (time === 'vecer') {
    // Evening: a dim blue fill from the dark windows, the warm floor lamp (floorLamp())
    // and a soft warm key on the table from the ceiling side.
    parent.add(new HemisphereLight('#6f7aa3', '#3a2a24', 0.75));
    const key = new DirectionalLight('#ffd9a8', 0.45);
    key.position.set(-1, 3.2, 1.5);
    key.target.position.set(DINING_TABLE.x, 0.7, DINING_TABLE.z);
    parent.add(key, key.target);
    return;
  }
  if (time === 'noc') {
    // Night: only a faint moonlit fill from the windows; the warm light comes from the
    // tree lights and the candle (the scene adds them).
    parent.add(new HemisphereLight(P.nightFillSky, P.nightFillGround, 0.45));
    const moon = new DirectionalLight(P.nightWindowBottom, 0.25);
    moon.position.set(-1, 3.5, -7);
    moon.target.position.set(0, 0, 1);
    parent.add(moon, moon.target);
    return;
  }
  // Soft pink-white morning: sky fill plus a low sun through the windows.
  parent.add(new HemisphereLight('#fff6f0', '#e8cdb8', 2.2));
  const sun = new DirectionalLight('#ffe9e0', 1.6);
  sun.position.set(-2.5, 4.5, -7);
  sun.target.position.set(1, 0, 1);
  parent.add(sun, sun.target);
}

/** The večer floor lamp left of the příborník: brass pole, cream shade, warm light. */
function floorLamp(): Group {
  const g = new Group();
  g.name = 'floor-lamp';
  const x = SIDEBOARD_X - 1.3;
  const z = -2.45;
  const base = new Mesh(new CylinderGeometry(0.16, 0.18, 0.03, 12), flat(P.sideboardGroove));
  base.position.set(x, 0.015, z);
  const pole = new Mesh(new CylinderGeometry(0.015, 0.015, 1.5, 6), flat(P.brass));
  pole.position.set(x, 0.77, z);
  const shade = new Mesh(new CylinderGeometry(0.16, 0.26, 0.3, 12, 1, true), unlit(P.lampShade));
  shade.position.set(x, 1.6, z);
  const glow = new Sprite(
    new SpriteMaterial({
      map: glowTexture(),
      color: P.candleGold,
      transparent: true,
      opacity: 0.55,
      blending: AdditiveBlending,
      depthWrite: false,
    }),
  );
  glow.scale.setScalar(1.6);
  glow.position.set(x, 1.55, z);
  const light = new PointLight(P.candleGold, 3, 8, 1.2);
  light.position.set(x, 1.5, z + 0.1);
  g.add(base, pole, shade, glow, light);
  return g;
}

/** The večer dining table: white cloth hanging over the edges, four wooden legs. */
function diningTable(): Group {
  const g = new Group();
  g.name = 'dining-table';
  const { x, z, width, depth, top } = DINING_TABLE;
  const drop = 0.2;
  g.add(box(width, 0.03, depth, P.tablecloth, x, top - 0.015, z));
  // The cloth hangs down on all four sides.
  g.add(box(width + 0.02, drop, 0.01, P.tableclothShade, x, top - drop / 2, z + depth / 2 + 0.005));
  g.add(box(width + 0.02, drop, 0.01, P.tableclothShade, x, top - drop / 2, z - depth / 2 - 0.005));
  g.add(box(0.01, drop, depth, P.tableclothShade, x - width / 2 - 0.005, top - drop / 2, z));
  g.add(box(0.01, drop, depth, P.tableclothShade, x + width / 2 + 0.005, top - drop / 2, z));
  const legH = top - drop;
  for (const dx of [-1, 1])
    for (const dz of [-1, 1])
      g.add(
        box(
          0.06,
          legH,
          0.06,
          P.woodWarm,
          x + dx * (width / 2 - 0.1),
          legH / 2,
          z + dz * (depth / 2 - 0.1),
        ),
      );
  return g;
}

/**
 * The příborník: a wooden sideboard with gold knobs and little feet and a white
 * candle in a brass holder. Afternoon: 1.2 m, two drawers over a wide one, with a plate
 * of cukroví and a framed photo. Evening (`shelf`): 1.6 m, an open shelf over two
 * drawers, the top left free for the table things. `lightCandle()` lights the flame.
 */
function buildSideboard(
  reducedMotion: boolean,
  shelf: boolean,
): Sideboard & { update(elapsed: number): void } {
  const g = new Group();
  g.name = 'sideboard';
  const W = shelf ? 1.6 : 1.2;
  const H = 0.85;
  const D = 0.45;
  const z = -HALF + D / 2 + 0.02;
  const x = SIDEBOARD_X;
  const front = z + D / 2 + 0.005;
  const top = H + 0.05;
  let shelfY: number | null = null;
  if (shelf) {
    // Carcass: back, sides, bottom block with drawers, the open shelf between.
    const bottomH = 0.42;
    g.add(box(W, bottomH - 0.08, D, P.woodWarm, x, 0.08 + (bottomH - 0.08) / 2, z));
    g.add(
      box(
        W,
        H - bottomH,
        0.02,
        P.sideboardGroove,
        x,
        bottomH + (H - bottomH) / 2,
        z - D / 2 + 0.01,
      ),
    );
    for (const sx of [-1, 1])
      g.add(
        box(
          0.04,
          H - bottomH,
          D,
          P.woodWarm,
          x + sx * (W / 2 - 0.02),
          bottomH + (H - bottomH) / 2,
          z,
        ),
      );
    g.add(box(W, 0.03, D, P.sideboardTop, x, bottomH + 0.015, z));
    shelfY = bottomH + 0.03;
    for (const dx of [-W / 4, W / 4]) {
      g.add(box(W / 2 - 0.08, 0.28, 0.01, P.sideboardGroove, x + dx, 0.25, front));
      g.add(box(W / 2 - 0.12, 0.24, 0.012, P.woodWarm, x + dx, 0.25, front + 0.002));
      const knob = new Mesh(new SphereGeometry(0.015, 6, 4), flat(P.candleGold));
      knob.position.set(x + dx, 0.25, front + 0.015);
      g.add(knob);
    }
  } else {
    g.add(box(W, H - 0.08, D, P.woodWarm, x, 0.08 + (H - 0.08) / 2, z));
    for (const dx of [-W / 4, W / 4]) {
      g.add(box(W / 2 - 0.08, 0.3, 0.01, P.sideboardGroove, x + dx, H - 0.22, front));
      g.add(box(W / 2 - 0.12, 0.26, 0.012, P.woodWarm, x + dx, H - 0.22, front + 0.002));
    }
    g.add(box(W - 0.1, 0.36, 0.01, P.sideboardGroove, x, 0.32, front));
    g.add(box(W - 0.14, 0.32, 0.012, P.woodWarm, x, 0.32, front + 0.002));
    for (const [kx, ky] of [
      [-0.06, H - 0.22],
      [0.06, H - 0.22],
      [0, 0.32],
    ]) {
      const knob = new Mesh(new SphereGeometry(0.015, 6, 4), flat(P.candleGold));
      knob.position.set(x + kx, ky, front + 0.015);
      g.add(knob);
    }
    // Cukroví on a plate, a framed photo.
    const plate = new Mesh(new CylinderGeometry(0.12, 0.09, 0.02, 12), flat(P.cream));
    plate.position.set(x - 0.36, top + 0.01, z);
    g.add(plate);
    for (const [cx, c] of [
      [-0.03, P.berryRed],
      [0.03, P.pineGreen],
      [0, P.gingerbread],
    ] as const) {
      const cookie = new Mesh(new SphereGeometry(0.025, 6, 4), flat(c));
      cookie.scale.y = 0.5;
      cookie.position.set(x - 0.36 + cx, top + 0.03, z + (cx === 0 ? 0.03 : 0));
      g.add(cookie);
    }
    g.add(box(0.16, 0.18, 0.02, P.snow, x + 0.36, top + 0.09, z - 0.08));
    g.add(box(0.11, 0.12, 0.022, P.pragueOchre, x + 0.36, top + 0.09, z - 0.078));
  }
  g.add(box(W + 0.08, 0.05, D + 0.05, P.sideboardTop, x, H + 0.025, z));
  for (const fx of [-W / 2 + 0.06, W / 2 - 0.06])
    g.add(box(0.06, 0.08, 0.06, P.sideboardGroove, x + fx, 0.04, front - 0.05));

  // Brass holder and the candle, in their own group so ch3 can carry them.
  const candle = new Group();
  candle.name = 'candle';
  candle.position.set(x, top, z);
  const holder = new Mesh(new CylinderGeometry(0.03, 0.07, 0.04, 8), flat(P.brass));
  holder.position.y = 0.02;
  const body = new Mesh(new CylinderGeometry(0.025, 0.025, 0.12, 8), flat(P.icing));
  body.position.y = 0.1;
  const wick = box(0.004, 0.02, 0.004, P.ink, 0, 0.17, 0);
  candle.add(holder, body, wick);
  g.add(candle);
  const flame = new Group();
  flame.position.y = 0.19;
  const outer = new Mesh(new IcosahedronGeometry(0.018, 1), unlit(P.candleGold));
  outer.scale.set(0.8, 1.8, 0.8);
  const core = new Mesh(new IcosahedronGeometry(0.009, 0), unlit(P.flameCore));
  core.scale.set(0.8, 1.6, 0.8);
  core.position.y = -0.006;
  flame.add(outer, core);
  const glowMat = new SpriteMaterial({
    map: glowTexture(),
    color: P.candleGold,
    transparent: true,
    opacity: 0.85,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const halo = new Sprite(glowMat);
  halo.scale.setScalar(0.7);
  flame.add(halo);
  const light = new PointLight(P.candleGold, 0, 3, 1.5);
  flame.add(light);
  flame.visible = false;
  candle.add(flame);
  const candleTop = new Object3D();
  candleTop.position.y = 0.18;
  candle.add(candleTop);
  let lit = false;
  let base = 1;
  return {
    group: g,
    candleTop,
    candle,
    topY: top,
    shelfY,
    z,
    lightCandle(intensity = 1): void {
      lit = true;
      base = intensity;
      flame.visible = true;
      light.intensity = 1.4 * base;
    },
    update(elapsed: number): void {
      if (!lit || reducedMotion) return;
      const s = 1 + Math.sin(elapsed * 9) * 0.08 + Math.sin(elapsed * 15.3) * 0.04;
      outer.scale.set(0.8, 1.8 * s, 0.8);
      light.intensity = (1.3 + (s - 1) * 2) * base;
    },
  };
}
