import { MathUtils } from 'three';
import { LookLimits, RANO_LOOK, horizontalHalfFov, yawBounds } from './camera';

const deg = MathUtils.degToRad;
const toDeg = MathUtils.radToDeg;

/** The ráno tree as seen from the camera: ~18° to the right, ~10.7° half-width. */
const TREE = { yaw: deg(18.2), halfWidth: deg(10.7) };

describe('look camera limits', () => {
  it('computes the horizontal half FOV', () => {
    expect(toDeg(horizontalHalfFov(90, 1))).toBeCloseTo(45);
    // A 390×844 phone at 64° vertical: about 16.5° each side.
    expect(toDeg(horizontalHalfFov(64, 390 / 844))).toBeCloseTo(16.1, 0);
  });

  it('without a subject keeps the base range', () => {
    const [min, max] = yawBounds(RANO_LOOK, null, deg(16));
    expect(toDeg(min)).toBeCloseTo(-14);
    expect(toDeg(max)).toBeCloseTo(42);
  });

  it('on a portrait phone keeps most of the tree in frame at both ends', () => {
    const hHalf = horizontalHalfFov(64, 390 / 844);
    const [min, max] = yawBounds(RANO_LOOK, TREE, hHalf);
    for (const yaw of [min, max]) {
      // Tree edges relative to the frame centre; at least 80% must be inside ±hHalf.
      const left = TREE.yaw - TREE.halfWidth - yaw;
      const right = TREE.yaw + TREE.halfWidth - yaw;
      const visible = Math.min(right, hHalf) - Math.max(left, -hHalf);
      expect(visible / (2 * TREE.halfWidth)).toBeGreaterThanOrEqual(0.8 - 1e-9);
    }
    expect(min).toBeLessThanOrEqual(RANO_LOOK.yaw);
    expect(max).toBeGreaterThanOrEqual(RANO_LOOK.yaw);
  });

  it('on a wide desktop frame the base range still applies', () => {
    const [min, max] = yawBounds(RANO_LOOK, TREE, horizontalHalfFov(58, 1280 / 800));
    expect(toDeg(max)).toBeCloseTo(42);
    expect(toDeg(min)).toBeGreaterThan(-14 - 1e-9);
  });

  it('pins the view on the subject when the frame is too narrow to turn', () => {
    const limits: LookLimits = { ...RANO_LOOK, yawRange: deg(5), yaw: deg(40) };
    const [min, max] = yawBounds(limits, TREE, deg(2));
    expect(min).toBe(TREE.yaw);
    expect(max).toBe(TREE.yaw);
  });
});
