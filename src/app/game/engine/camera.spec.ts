import { MathUtils, Vector3 } from 'three';
import {
  LookCamera,
  LookLimits,
  RANO_LOOK,
  easeInOut,
  horizontalHalfFov,
  shortestTurn,
  yawBounds,
} from './camera';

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

describe('look camera glide', () => {
  const LEVEL: LookLimits = { yaw: 0, pitch: 0, yawRange: deg(20), pitchMin: 0, pitchMax: 0 };
  const BACK: LookLimits = { ...LEVEL, yaw: Math.PI };

  it('eases in and out', () => {
    expect(easeInOut(0)).toBe(0);
    expect(easeInOut(1)).toBe(1);
    expect(easeInOut(0.5)).toBeCloseTo(0.5);
    expect(easeInOut(0.1)).toBeLessThan(0.1); // slow start
    expect(easeInOut(0.9)).toBeGreaterThan(0.9); // slow arrival
    expect(easeInOut(2)).toBe(1);
  });

  it('turns the short way round', () => {
    expect(toDeg(shortestTurn(deg(170), deg(-170)))).toBeCloseTo(20);
    expect(toDeg(shortestTurn(deg(-170), deg(170)))).toBeCloseTo(-20);
    expect(toDeg(shortestTurn(0, Math.PI))).toBeCloseTo(180);
    expect(shortestTurn(1, 1)).toBeCloseTo(0);
  });

  it('glides to a new viewpoint over its duration, then takes its limits', () => {
    const cam = new LookCamera(new Vector3(0, 1.6, 0), LEVEL, false);
    cam.glideTo(new Vector3(0, 1.6, 10), BACK, null, 1.2);
    expect(cam.gliding).toBe(true);
    cam.update(0.6);
    expect(cam.camera.position.z).toBeCloseTo(5);
    cam.drag(500, 0); // ignored while gliding
    cam.update(0.6);
    expect(cam.gliding).toBe(false);
    expect(cam.camera.position.z).toBeCloseTo(10);
    // Facing +Z now: the camera's forward (-Z local) points along world +Z.
    const forward = new Vector3(0, 0, -1).applyQuaternion(cam.camera.quaternion);
    expect(forward.z).toBeCloseTo(1);
    // The new limits apply: a big drag stops at 20° from the new heading.
    cam.drag(-10000, 0);
    const turned = new Vector3(0, 0, -1).applyQuaternion(cam.camera.quaternion);
    expect(toDeg(Math.acos(turned.z))).toBeCloseTo(20, 0);
  });

  it('cuts when the glide has no duration (reduced motion)', () => {
    const cam = new LookCamera(new Vector3(0, 1.6, 0), LEVEL, true);
    cam.glideTo(new Vector3(3, 1.6, 0), LEVEL, null, 0);
    expect(cam.gliding).toBe(false);
    expect(cam.camera.position.x).toBe(3);
  });
});
