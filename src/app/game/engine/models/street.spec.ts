import { Batch } from './batch';
import { STREET, ground } from './street';

describe('ground curb snow', () => {
  it('banks the snow in ridges along the curbs and house fronts, not across the road', () => {
    const lit = new Batch();
    const z0 = -10;
    const z1 = 20;
    ground(lit, { x0: -STREET.halfWidth, x1: STREET.halfWidth, z0, z1, seed: 1, sidewalks: true });
    const pos = lit.geometry().getAttribute('position');
    // Above the sidewalk tops only the snow banks remain.
    const ridges = [
      { x: STREET.curb, r: 0.24 },
      { x: STREET.halfWidth, r: 0.4 },
    ];
    let minZ = Infinity;
    let maxZ = -Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      if (y <= STREET.sidewalkHeight + 0.01) continue;
      const x = Math.abs(pos.getX(i));
      expect(ridges.some((rd) => Math.abs(x - rd.x) <= rd.r + 1e-3)).toBe(true);
      minZ = Math.min(minZ, pos.getZ(i));
      maxZ = Math.max(maxZ, pos.getZ(i));
      maxY = Math.max(maxY, y);
    }
    expect(minZ).toBeCloseTo(z0, 2);
    expect(maxZ).toBeCloseTo(z1, 2);
    // The house-front bank: 0.4 radius at y = 0.05, upper half kept.
    expect(maxY).toBeCloseTo(0.45, 2);
  });
});
