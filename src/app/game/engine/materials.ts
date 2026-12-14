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
