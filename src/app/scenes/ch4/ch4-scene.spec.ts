import { Camera, Scene, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { Engine } from '../../game/engine/engine';
import { buildCh4Scene } from './ch4-scene';

/**
 * A stand-in for the WebGL engine with the same call order: setCamera() runs the resize
 * callbacks at once, like Engine.resize(). Lets the real scene code run under jsdom.
 */
class FakeEngine {
  readonly scene = new Scene();
  private readonly resizeCbs = new Set<(w: number, h: number) => void>();
  private readonly frameCbs = new Set<(dt: number, elapsed: number) => void>();
  private elapsed = 0;
  readonly size = { width: 390, height: 844 };
  setCamera(_camera: Camera): void {
    this.resizeCbs.forEach((cb) => cb(this.size.width, this.size.height));
  }
  onResize(cb: (w: number, h: number) => void): () => void {
    this.resizeCbs.add(cb);
    return () => this.resizeCbs.delete(cb);
  }
  onFrame(cb: (dt: number, elapsed: number) => void): () => void {
    this.frameCbs.add(cb);
    return () => this.frameCbs.delete(cb);
  }
  /** Advances `seconds` of animation at 30 fps. */
  tick(seconds: number): void {
    for (let i = 0; i < seconds * 30; i++) {
      this.elapsed += 1 / 30;
      this.frameCbs.forEach((cb) => cb(1 / 30, this.elapsed));
    }
  }
  start(): void {}
  render(): void {}
  resize(): void {}
  project(_world: Vector3) {
    return { x: 195, y: 422, visible: true };
  }
  capture(): string | null {
    return null;
  }
  dispose(): void {}
}

describe('ch4 scene (real build on a fake engine)', () => {
  for (const reducedMotion of [false, true]) {
    for (const opened of [0, 1, 2]) {
      it(`builds and plays every remaining gift (reducedMotion=${reducedMotion}, opened=${opened})`, () => {
        const engine = new FakeEngine();
        const scene = buildCh4Scene(engine as unknown as Engine, { reducedMotion, opened });
        expect(scene.view().gifts).toHaveLength(3);
        scene.pose('talk');
        for (let gift = opened; gift < 3; gift++) {
          scene.toGift(gift, 1200);
          engine.tick(1.5);
          expect(scene.view().bow.visible).toBe(true);
          scene.untie();
          engine.tick(1.5);
          scene.tear();
          engine.tick(1.5);
          if (gift === 2) {
            scene.openEnvelope();
            engine.tick(4);
          }
          scene.toTree(1200);
          engine.tick(1.5);
        }
        expect(scene.capture()).toBeNull();
        scene.dispose();
      });
    }
  }
});
