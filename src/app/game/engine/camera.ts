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

/** Ease-in-out for camera glides (--t-glide): slow start, slow arrival. */
export function easeInOut(t: number): number {
  const k = MathUtils.clamp(t, 0, 1);
  return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
}

/** The signed turn from `from` to `to` the short way round, in (-π, π]. */
export function shortestTurn(from: number, to: number): number {
  const d = (((to - from) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI);
  return d - Math.PI === -Math.PI ? Math.PI : d - Math.PI;
}

export interface LookCameraOptions {
  /** Shift-lens offset as a fraction of the frame height (default 0.16: horizon above centre). */
  shift?: number;
  /** Far plane in metres (default 80). */
  far?: number;
}

interface Glide {
  fromPos: Vector3;
  toPos: Vector3;
  fromYaw: number;
  turn: number;
  fromPitch: number;
  toPitch: number;
  duration: number;
  t: number;
  limits: LookLimits;
  subject: LookSubject | null;
}

/** Degrees of turn per CSS pixel of drag. */
const DRAG_SPEED = MathUtils.degToRad(0.18);
/** Default shift-lens offset, as a fraction of the frame height (the horizon sits above centre). */
const SHIFT = 0.16;
/** Inertia decay per second (0 = none). */
const DAMPING = 6;

/**
 * Eye-level camera with clamped drag-to-look. Verticals stay vertical (no roll),
 * and the yaw range keeps the subject (the tree, the next hotspot) in reach. It can
 * glide to a new viewpoint with its own limits. Under reduced motion there is no inertia.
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
  private hHalf: number;
  private readonly shift: number;
  private glide: Glide | null = null;

  constructor(
    position: Vector3,
    private limits: LookLimits,
    private readonly reducedMotion: boolean,
    private subject: LookSubject | null = null,
    fov = 60,
    options: LookCameraOptions = {},
  ) {
    this.camera = new PerspectiveCamera(fov, 1, 0.05, options.far ?? 80);
    this.camera.position.copy(position);
    this.camera.rotation.order = 'YXZ';
    this.shift = options.shift ?? SHIFT;
    this.yaw = limits.yaw;
    this.pitch = limits.pitch;
    this.hHalf = horizontalHalfFov(fov, 1);
    [this.yawMin, this.yawMax] = yawBounds(limits, subject, this.hHalf);
    this.apply();
  }

  /** True while a glide between viewpoints runs (dragging is ignored meanwhile). */
  get gliding(): boolean {
    return this.glide !== null;
  }

  /** Cuts to a viewpoint: new position, limits and subject, looking at its base heading. */
  setView(position: Vector3, limits: LookLimits, subject: LookSubject | null = null): void {
    this.glide = null;
    this.hold();
    this.camera.position.copy(position);
    this.limits = limits;
    this.subject = subject;
    this.yaw = limits.yaw;
    this.pitch = limits.pitch;
    [this.yawMin, this.yawMax] = yawBounds(limits, subject, this.hHalf);
    this.turn(0, 0);
  }

  /** Glides (ease-in-out) to a viewpoint over `seconds`; 0 or less cuts. */
  glideTo(
    position: Vector3,
    limits: LookLimits,
    subject: LookSubject | null,
    seconds: number,
  ): void {
    if (seconds <= 0) {
      this.setView(position, limits, subject);
      return;
    }
    this.hold();
    this.glide = {
      fromPos: this.camera.position.clone(),
      toPos: position.clone(),
      fromYaw: this.yaw,
      turn: shortestTurn(this.yaw, limits.yaw),
      fromPitch: this.pitch,
      toPitch: limits.pitch,
      duration: seconds,
      t: 0,
      limits,
      subject,
    };
  }

  /** Drag by (dx, dy) CSS pixels: dragging left turns right, like grabbing the view. */
  drag(dx: number, dy: number, dtMs = 16): void {
    if (this.glide) return;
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
    if (this.glide) this.advanceGlide(dt);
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
    this.camera.setViewOffset(width, height, 0, height * this.shift, width, height);
    // A narrow portrait frame allows less turning, so the subject never leaves it.
    this.hHalf = horizontalHalfFov(this.camera.fov, aspect);
    [this.yawMin, this.yawMax] = yawBounds(this.limits, this.subject, this.hHalf);
    if (this.glide) this.apply();
    else this.turn(0, 0);
  }

  private advanceGlide(dt: number): void {
    const g = this.glide;
    if (!g) return;
    g.t = Math.min(g.t + dt / g.duration, 1);
    const k = easeInOut(g.t);
    this.camera.position.lerpVectors(g.fromPos, g.toPos, k);
    this.yaw = g.fromYaw + g.turn * k;
    this.pitch = MathUtils.lerp(g.fromPitch, g.toPitch, k);
    this.apply();
    if (g.t >= 1) this.setView(g.toPos, g.limits, g.subject);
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
