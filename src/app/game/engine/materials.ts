import {
  BufferGeometry,
  Color,
  ColorRepresentation,
  Material,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Object3D,
} from 'three';

/**
 * Scene colours for the 3D world. GL materials cannot read CSS custom properties,
 * so this mirrors `src/styles/_tokens.scss` (palette) and the approved ch1 artifact
 * (cde61c55-2d88-4133-9760-303850731c5c) for the flat. Keep the two in sync.
 */
export const SCENE_PALETTE = {
  // Tokens
  nightBlue: '#1d2a44',
  morningPink: '#f3d1c8',
  snow: '#f4f6fb',
  candleGold: '#ffc46b',
  goldPale: '#ffe3b3',
  berryRed: '#b8323a',
  pineGreen: '#2f5d46',
  woodWarm: '#8a5a3b',
  woodLight: '#9a6644',
  pragueOchre: '#e3b55b',
  pragueSalmon: '#e39a7f',
  pragueMint: '#a9cbb7',
  ink: '#2b2320',
  // Flat (ch1 artifact)
  wall: '#f2e2d4',
  wallShade: '#ead8c9',
  ceiling: '#fbf3ec',
  cornice: '#e8d6c6',
  corniceShade: '#d8c3b0',
  skirting: '#f8efe6',
  parquet: '#b98a62',
  parquetDark: '#a47853',
  skyTop: '#dfe6f2',
  skyBottom: '#f6d9cf',
  // Tree
  pineLight: '#3a6e53',
  pineDark: '#244a37',
  trunk: '#6b4630',
  standShade: '#7e2229',
  bulbOff: '#d9c7a0',
  // Ornaments
  redShade: '#7e2229',
  goldShade: '#d99a3e',
  cap: '#c9b27a',
  gingerbread: '#b7773f',
  icing: '#fbf6ea',
  straw: '#e3c27a',
  glass: '#bfe3ee',
  glassShade: '#9fd0e0',
  cone: '#7a4e2d',
  coneShade: '#4f311b',
  // Walk (ch2 artifact 3c9637ef-33a6-4f1d-8330-c0b093ad038a): dusk sky, snowy Old Town.
  duskVioletDeep: '#221f40',
  duskViolet: '#4a3f6b',
  duskMauve: '#8a6a8a',
  duskHorizon: '#b48a8a',
  road: '#dcd7e8',
  roadShade: '#c9c3d9',
  sidewalk: '#eeecf4',
  sidewalkShade: '#e4e0ee',
  cobble: '#a79dbd',
  cobbleLine: '#b9b0cc',
  snowWhite: '#ffffff',
  facadeCream: '#d9c7a7',
  facadeFar: '#c9a98a',
  iron: '#1b1a26',
  silhouette: '#2a2440',
  skyline: '#3a3358',
  chapelWall: '#efe6d6',
  chapelShade: '#cfc2bf',
  chapelTrim: '#5b3a2e',
  doorWood: '#6b4630',
  doorDark: '#4f311b',
  step: '#d8d0cc',
  stoneShade: '#cfc6c2',
  tramShade: '#962a33',
  sleeve: '#9a3a4b',
  sleeveDark: '#5e1f2c',
  mittenShade: '#28503c',
  cream: '#efe6d6',
  coatDark: '#2c3242',
  // Flat at dusk (ch2 home) and the příborník.
  duskWindowTop: '#2a2550',
  duskWindowBottom: '#8a6a8a',
  sideboardTop: '#74492f',
  sideboardGroove: '#5e3b26',
  brass: '#d99a3e',
  flameCore: '#fff3da',
  // Flat in the evening (ch3 artifact f9e63b9d-4876-4006-a1b0-5d956fc2f38f): night
  // windows, the lamp, the table and the things on the příborník.
  nightWindowTop: '#0d1630',
  nightWindowBottom: '#24365e',
  lampShade: '#f6e6c4',
  tablecloth: '#f4f6fb',
  tableclothShade: '#dfe3ee',
  porcelain: '#f4f6fb',
  porcelainShade: '#c9cfdd',
  silver: '#c9cfdd',
  silverShade: '#9aa3b5',
  glassBowl: '#e8eef6',
  wine: '#8e2430',
  duck: '#ffd23f',
  duckBeak: '#f08a24',
  remote: '#1b1a24',
  slipper: '#9aa0ad',
  slipperShade: '#7c8290',
  fishScale: '#b9c4cf',
  apple: '#c8323a',
  appleShade: '#8e1f2a',
  appleFlesh: '#f7eccd',
  seed: '#4f311b',
  leaf: '#2f5d46',
  board: '#c48a55',
  boardShade: '#8e5f37',
  blade: '#dfe3ee',
  knifeHandle: '#5e3b26',
  // Night (ch4 artifact aa729df3-12ef-45ba-8df6-cdad3a71e7ba): the gifts, the envelope.
  nightDeep: '#141c30',
  nightFillSky: '#3a4a78',
  nightFillGround: '#1a120e',
  giftInside: '#f4ead6',
  giftInsideShade: '#d9c9a6',
  pineShade: '#1f4334',
  ochreShade: '#b9802f',
  paperLetter: '#fbf6ea',
  envelopeShade: '#e6dac4',
  polaroidPaper: '#fbfaf6',
  sealLight: '#d04a52',
  sealDark: '#8f2730',
} as const;

/** NPC Kuba palette (docs/design.md, "NPC Kuba palette"). */
export const NPC_PALETTE = {
  hair: '#3b2619',
  hairLight: '#5e3f2a',
  skin: '#f2c9a9',
  skinShade: '#dcaa88',
  glasses: '#17161a',
  sweater: '#b8323a',
  sweaterShade: '#962a33',
  sweaterRib: '#7e2229',
  sweaterBand: '#f4f6fb',
  jeans: '#2c3242',
  coat: '#3b4150',
  scarf: '#2f5d46',
  scarfStripe: '#efe6d6',
  beanie: '#efe6d6',
  bobble: '#b8323a',
  flame: '#ffc46b',
  shoes: '#4a3226',
} as const;

const lambertCache = new Map<string, MeshLambertMaterial>();
const basicCache = new Map<string, MeshBasicMaterial>();

/** Shared flat-shaded low-poly material for one colour (lit by the scene lights). */
export function flat(color: ColorRepresentation): MeshLambertMaterial {
  const key = new Color(color).getHexString();
  let m = lambertCache.get(key);
  if (!m) {
    m = new MeshLambertMaterial({ color, flatShading: true });
    lambertCache.set(key, m);
  }
  return m;
}

/** Shared unlit material (sky, glow, bulbs that are on). */
export function unlit(color: ColorRepresentation): MeshBasicMaterial {
  const key = new Color(color).getHexString();
  let m = basicCache.get(key);
  if (!m) {
    m = new MeshBasicMaterial({ color });
    basicCache.set(key, m);
  }
  return m;
}

/** Flat-shaded material that takes per-vertex colours (parquet, merged props). */
export function vertexColored(): MeshLambertMaterial {
  return new MeshLambertMaterial({ vertexColors: true, flatShading: true });
}

/** Disposes every geometry and material under `root`, plus the shared caches. */
export function disposeTree(root: Object3D): void {
  const materials = new Set<Material>();
  root.traverse((obj) => {
    const mesh = obj as Object3D & { geometry?: BufferGeometry; material?: Material | Material[] };
    mesh.geometry?.dispose();
    const m = mesh.material;
    if (Array.isArray(m)) m.forEach((x) => materials.add(x));
    else if (m) materials.add(m);
  });
  materials.forEach((m) => {
    const map = (m as Material & { map?: { dispose(): void } | null }).map;
    map?.dispose();
    m.dispose();
  });
  lambertCache.forEach((m) => m.dispose());
  basicCache.forEach((m) => m.dispose());
  lambertCache.clear();
  basicCache.clear();
}
