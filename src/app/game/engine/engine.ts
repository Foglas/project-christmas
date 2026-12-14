import {
  Camera,
  Intersection,
  Object3D,
  Raycaster,
  SRGBColorSpace,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { disposeTree } from './materials';

/** A point in CSS pixels relative to the engine's host element. */
export interface ScreenPoint {
  x: number;
  y: number;
  /** False when the point is behind the camera or off screen. */
  visible: boolean;
}

export interface CaptureOptions {
  /** Centre of the square crop in host CSS px (default: the host's centre). */
  centerX?: number;
  centerY?: number;
  /** Output edge in px. */
  size?: number;
  /** JPEG quality 0..1. */
  quality?: number;
}

export type FrameCallback = (dt: number, elapsed: number) => void;

const MAX_DPR = 2;

/**
 * Thin Three.js host: renderer sized to its element (DPR capped at 2, sRGB),
 * a render loop that pauses while the tab is hidden, raycasts and projections
 * in host CSS pixels, and a polaroid capture. Construction throws when WebGL is
 * unavailable; callers treat that as "no 3D" and fall back.
 */
export class Engine {
  readonly scene = new Scene();
  readonly renderer: WebGLRenderer;
  private camera: Camera | null = null;
  private last = 0;
  private elapsed = 0;
  private readonly raycaster = new Raycaster();
  private readonly frameCallbacks = new Set<FrameCallback>();
  private readonly resizeCallbacks = new Set<(w: number, h: number) => void>();
  private readonly resizeObserver: ResizeObserver | null = null;
  private raf = 0;
  private running = false;
  private disposed = false;
  private width = 1;
  private height = 1;
  private readonly onVisibility = () => {
    if (document.hidden) this.pause();
    else if (this.running && !this.raf) {
      this.last = performance.now(); // drop the hidden time, so animations don't jump
      this.loop();
    }
  };

  constructor(private readonly host: HTMLElement) {
    this.renderer = new WebGLRenderer({
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: false,
      powerPreference: 'default',
    });
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, MAX_DPR));
    const canvas = this.renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.setAttribute('aria-hidden', 'true');
    host.appendChild(canvas);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(host);
    }
    document.addEventListener('visibilitychange', this.onVisibility);
    this.resize();
  }

  get size(): { width: number; height: number } {
    return { width: this.width, height: this.height };
  }

  setCamera(camera: Camera): void {
    this.camera = camera;
    this.resize();
  }

  onFrame(cb: FrameCallback): () => void {
    this.frameCallbacks.add(cb);
    return () => this.frameCallbacks.delete(cb);
  }

  onResize(cb: (width: number, height: number) => void): () => void {
    this.resizeCallbacks.add(cb);
    return () => this.resizeCallbacks.delete(cb);
  }

  start(): void {
    if (this.running || this.disposed) return;
    this.running = true;
    this.last = performance.now();
    if (!document.hidden && !this.raf) this.loop();
  }

  /** Renders one frame now (also used before a capture). */
  render(): void {
    if (this.camera && !this.disposed) this.renderer.render(this.scene, this.camera);
  }

  resize(): void {
    if (this.disposed) return;
    const w = Math.max(1, this.host.clientWidth);
    const h = Math.max(1, this.host.clientHeight);
    this.width = w;
    this.height = h;
    this.renderer.setSize(w, h, false);
    this.resizeCallbacks.forEach((cb) => cb(w, h));
    this.render();
  }

  /** Objects under a host-relative point, nearest first. */
  raycast(x: number, y: number, objects: Object3D[], recursive = true): Intersection[] {
    if (!this.camera) return [];
    const ndc = new Vector2((x / this.width) * 2 - 1, -(y / this.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    return this.raycaster.intersectObjects(objects, recursive);
  }

  /** Projects a world point to host CSS px. */
  project(world: Vector3): ScreenPoint {
    if (!this.camera) return { x: 0, y: 0, visible: false };
    const v = world.clone().project(this.camera);
    const x = ((v.x + 1) / 2) * this.width;
    const y = ((1 - v.y) / 2) * this.height;
    const visible = v.z > -1 && v.z < 1 && x >= 0 && x <= this.width && y >= 0 && y <= this.height;
    return { x, y, visible };
  }

  /**
   * Renders a frame and returns a centre-square crop as a small JPEG data URL,
   * or null on any failure (the game then stores the placeholder polaroid).
   */
  capture(options: CaptureOptions = {}): string | null {
    try {
      // A lost context renders black: store the placeholder instead of a black photo.
      if (this.disposed || this.renderer.getContext().isContextLost()) return null;
      this.render();
      const source = this.renderer.domElement;
      const scale = source.width / this.width;
      const side = Math.min(source.width, source.height);
      const cx = (options.centerX ?? this.width / 2) * scale;
      const cy = (options.centerY ?? this.height / 2) * scale;
      const sx = Math.min(Math.max(cx - side / 2, 0), source.width - side);
      const sy = Math.min(Math.max(cy - side / 2, 0), source.height - side);
      const size = options.size ?? 480;
      const out = document.createElement('canvas');
      out.width = size;
      out.height = size;
      const ctx = out.getContext('2d');
      if (!ctx) return null;
      ctx.drawImage(source, sx, sy, side, side, 0, 0, size, size);
      const url = out.toDataURL('image/jpeg', options.quality ?? 0.8);
      return url.startsWith('data:image/jpeg') ? url : null;
    } catch {
      return null;
    }
  }

  dispose(): void {
    if (this.disposed) return;
    this.pause();
    this.running = false;
    this.disposed = true;
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.resizeObserver?.disconnect();
    this.frameCallbacks.clear();
    this.resizeCallbacks.clear();
    disposeTree(this.scene);
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }

  private pause(): void {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  private loop = (): void => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.loop);
    const now = performance.now();
    const dt = Math.min((now - this.last) / 1000, 0.1);
    this.last = now;
    this.elapsed += dt;
    this.frameCallbacks.forEach((cb) => cb(dt, this.elapsed));
    this.render();
  };
}
