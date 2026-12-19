import { Group, Mesh, MeshBasicMaterial } from 'three';
import { buildChapel, buildFrontDoor } from './landmarks';

interface Box {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

/** Largest z and y of the mesh's vertices inside the x/y box. */
function extentIn(mesh: Mesh, box: Box): { maxZ: number; maxY: number } {
  const pos = mesh.geometry.getAttribute('position');
  let maxZ = -Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    if (x > box.x0 && x < box.x1 && y > box.y0 && y < box.y1) {
      maxZ = Math.max(maxZ, pos.getZ(i));
      maxY = Math.max(maxY, y);
    }
  }
  return { maxZ, maxY };
}

/** The lit (scene-lit) and glow (unlit MeshBasicMaterial) batches of a landmark. */
function meshes(group: Group): { lit: Mesh; glow: Mesh } {
  const all = group.children.filter((c): c is Mesh => c instanceof Mesh);
  const glow = all.find((m) => m.material instanceof MeshBasicMaterial);
  const lit = all.find((m) => !(m.material instanceof MeshBasicMaterial));
  if (!lit || !glow) throw new Error('expected a lit and a glow mesh');
  return { lit, glow };
}

describe('front door', () => {
  // The band above the door leaf: only the arch and the fanlight live here.
  const band: Box = { x0: -1.3, x1: 1.3, y0: 3.45, y1: 5 };

  it('lays the stone arch flat on the wall as an upper half-disc', () => {
    const { lit } = meshes(buildFrontDoor().group);
    const { maxZ, maxY } = extentIn(lit, band);
    // 0.16 deep at z = 0.02; further out means a fin standing into the street.
    expect(maxZ).toBeLessThan(0.15);
    expect(maxY).toBeCloseTo(3.6 + 1.15, 2);
  });

  it('lays the fanlight flat on the wall as an upper half-disc', () => {
    const { glow } = meshes(buildFrontDoor().group);
    const { maxZ, maxY } = extentIn(glow, band);
    expect(maxZ).toBeLessThan(0.15);
    expect(maxY).toBeCloseTo(3.4 + 0.85, 2);
  });
});

describe('chapel', () => {
  it('lays each window arch flat on the wall as an upper half-disc', () => {
    const { glow } = meshes(buildChapel());
    for (const [x, h] of [
      [-3.8, 2.6],
      [-1.4, 3.2],
      [1.4, 3.2],
      [3.8, 2.6],
    ]) {
      const top = 3.4 + h;
      const { maxZ, maxY } = extentIn(glow, {
        x0: x - 0.7,
        x1: x + 0.7,
        y0: top + 0.01,
        y1: top + 1,
      });
      // 0.01 deep at z = 0.02.
      expect(maxZ).toBeLessThan(0.05);
      expect(maxY).toBeCloseTo(top + 0.6, 2);
    }
  });
});
