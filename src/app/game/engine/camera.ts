import { MathUtils, PerspectiveCamera, Vector3 } from 'three';

/** First-person eye height (docs/design.md, "3D scale"). */
export const EYE_HEIGHT = 1.6;

export interface LookLimits {
  /** Base heading in radians (0 = looking along -Z, positive = turned right). */
  yaw: number;
  /** Base pitch in radians (negative = looking down). */
  pitch: number;
  /** How far the player may turn away from the base heading, each side. */
  yawRange: number;
  pitchMin: number;
  pitchMax: number;
}

/** What must stay in frame while she looks around (e.g. the tree), as seen from the camera. */
export interface LookSubject {
  /** Bearing of its centre, in the same convention as `LookLimits.yaw`. */
  yaw: number;
  /** Angular half-width. */
  halfWidth: number;
}

/** Ráno in the flat: turned about 14° towards the tree, level (verticals stay vertical). */
export const RANO_LOOK: LookLimits = {
  yaw: MathUtils.degToRad(14),
  pitch: 0,
  yawRange: MathUtils.degToRad(28),
  // Looking up pushes the tree down behind the bottom HUD, looking down pushes the
  // tip up under the header: only a little either way.
  pitchMin: MathUtils.degToRad(-8), // deeper, the tip zone would rise under the header
  pitchMax: MathUtils.degToRad(4),
};

/** Share of the subject's half-width that may leave the frame: 0.6 keeps 80% of it visible. */
const SUBJECT_MARGIN = 0.6;

/** Horizontal half field of view (radians) for a vertical FOV in degrees and an aspect ratio. */
export function horizontalHalfFov(vfovDeg: number, aspect: number): number {
  return Math.atan(Math.tan(MathUtils.degToRad(vfovDeg) / 2) * aspect);
}

/**
 * The yaw range she may turn through: the base range, narrowed so that most of the
 * subject stays in frame at this horizontal FOV. A frame too narrow for any turning
 * pins the view on the subject.
 */
export function yawBounds(
  limits: LookLimits,
  subject: LookSubject | null,
  hHalf: number,
): [number, number] {
  let min = limits.yaw - limits.yawRange;
  let max = limits.yaw + limits.yawRange;
  if (subject) {
    const slack = Math.max(0, hHalf - SUBJECT_MARGIN * subject.halfWidth);
    min = Math.max(min, subject.yaw - slack);
    max = Math.min(max, subject.yaw + slack);
    if (min > max) min = max = subject.yaw;
  }
  return [min, max];
}

/** Degrees of turn per CSS pixel of drag. */
const DRAG_SPEED = MathUtils.degToRad(0.18);
/** Shift-lens offset, as a fraction of the frame height (the horizon sits above centre). */
const SHIFT = 0.16;
/** Inertia decay per second (0 = none). */
const DAMPING = 6;

/**
 * Eye-level camera with clamped drag-to-look. Verticals stay vertical (no roll),
 * and the yaw range keeps the tree in reach. Under reduced motion there is no inertia.
 */
export class LookCamera {
  readonly camera: PerspectiveCamera;
  private yaw: number;
  private pitch: number;
  private vYaw = 0;
  private vPitch = 0;
  private dirty = true;
  private yawMin: number;
  private yawMax: number;

  constructor(
    position: Vector3,
    private readonly limits: LookLimits,
    private readonly reducedMotion: boolean,
    private readonly subject: LookSubject | null = null,
    fov = 60,
  ) {
    this.camera = new PerspectiveCamera(fov, 1, 0.05, 80);
    this.camera.position.copy(position);
    this.camera.rotation.order = 'YXZ';
    this.yaw = limits.yaw;
    this.pitch = limits.pitch;
    [this.yawMin, this.yawMax] = yawBounds(limits, subject, horizontalHalfFov(fov, 1));
    this.apply();
  }

  /** Drag by (dx, dy) CSS pixels: dragging left turns right, like grabbing the view. */
  drag(dx: number, dy: number, dtMs = 16): void {
    const dYaw = -dx * DRAG_SPEED;
    const dPitch = dy * DRAG_SPEED;
    this.turn(dYaw, dPitch);
    if (!this.reducedMotion && dtMs > 0) {
      this.vYaw = (dYaw / dtMs) * 1000;
      this.vPitch = (dPitch / dtMs) * 1000;
    }
  }

  /** Lets go of a drag; with motion allowed, the view glides out a little. */
  release(): void {
    if (this.reducedMotion) {
      this.vYaw = 0;
      this.vPitch = 0;
    }
  }

  /** Stops any inertia (a new drag starts). */
  hold(): void {
    this.vYaw = 0;
    this.vPitch = 0;
  }

  /** Advances inertia; returns true when the view changed since the last call. */
  update(dt: number): boolean {
    if (this.vYaw !== 0 || this.vPitch !== 0) {
      this.turn(this.vYaw * dt, this.vPitch * dt);
      const k = Math.exp(-DAMPING * dt);
      this.vYaw *= k;
      this.vPitch *= k;
      if (Math.abs(this.vYaw) < 0.002 && Math.abs(this.vPitch) < 0.002) {
        this.vYaw = 0;
        this.vPitch = 0;
      }
    }
    const changed = this.dirty;
    this.dirty = false;
    return changed;
  }

  /**
   * Fits the viewport. Like a photographer's shift lens, the frame is shifted up by
   * `SHIFT` of its height instead of tilting the camera, so verticals stay vertical
   * while the scene clears the bottom HUD.
   */
  setSize(width: number, height: number): void {
    const aspect = width / height;
    this.camera.aspect = aspect;
    // Portrait phones: widen the vertical FOV a little so the tree and Kuba both fit.
    this.camera.fov = aspect < 0.75 ? 64 : 58;
    this.camera.setViewOffset(width, height, 0, height * SHIFT, width, height);
    // A narrow portrait frame allows less turning, so the subject never leaves it.
    const hHalf = horizontalHalfFov(this.camera.fov, aspect);
    [this.yawMin, this.yawMax] = yawBounds(this.limits, this.subject, hHalf);
    this.turn(0, 0);
  }

  private turn(dYaw: number, dPitch: number): void {
    const { pitchMin, pitchMax } = this.limits;
    this.yaw = MathUtils.clamp(this.yaw + dYaw, this.yawMin, this.yawMax);
    this.pitch = MathUtils.clamp(this.pitch + dPitch, pitchMin, pitchMax);
    this.apply();
  }

  private apply(): void {
    // Three.js yaw is counter-clockwise from -Z; "turned right" is negative.
    this.camera.rotation.set(this.pitch, -this.yaw, 0);
    this.camera.updateMatrixWorld();
    this.dirty = true;
  }
}
