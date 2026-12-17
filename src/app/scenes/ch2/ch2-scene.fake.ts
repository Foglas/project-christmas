import type { Ch2Scene } from './ch2-scene.types';

type Fn = (...args: never[]) => unknown;

/**
 * Test stand-in for the Three.js walk (jsdom has no WebGL): every hotspot visible
 * mid-screen, capture works. `spy` makes each command (specs pass `() => vi.fn()`).
 * Only specs import this file, so it never reaches the bundle.
 */
export function fakeCh2Scene(spy: () => Fn = () => () => undefined): Ch2Scene {
  const p = { x: 195, y: 500, visible: true };
  return {
    view: () => ({ lantern: p, waypoint: p, door: p, candle: p }),
    onViewChange: () => undefined,
    look: () => undefined,
    lookStart: () => undefined,
    lookEnd: () => undefined,
    moveTo: spy(),
    setFlame: spy(),
    setWind: spy(),
    passTram: spy(),
    pose: spy(),
    lightCandle: spy(),
    capture: () => 'data:image/jpeg;base64,BBBB',
    dispose: spy(),
  };
}
