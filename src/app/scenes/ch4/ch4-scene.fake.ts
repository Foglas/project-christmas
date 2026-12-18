import type { Ch4Scene, Ch4View } from './ch4-scene.types';

type Fn = (...args: never[]) => unknown;

/**
 * Test stand-in for the Three.js night (jsdom has no WebGL): three gifts in a row
 * under the tree, the bow and paper always on screen, capture works. `spy` makes each
 * command (specs pass `() => vi.fn()`). Only specs import this file.
 */
export function fakeCh4Scene(spy: () => Fn = () => () => undefined): Ch4Scene {
  const view: Ch4View = {
    gifts: [0, 1, 2].map((i) => ({
      x: 160 + i * 90,
      y: 560,
      width: 80,
      height: 80,
      visible: true,
    })),
    bow: { x: 195, y: 396, width: 120, height: 100, visible: true },
    paper: { x: 195, y: 396, width: 260, height: 230, visible: true },
  };
  return {
    view: () => view,
    onViewChange: () => undefined,
    toGift: spy(),
    toTree: spy(),
    untie: spy(),
    tear: spy(),
    openEnvelope: spy(),
    pose: spy(),
    capture: () => 'data:image/jpeg;base64,DDDD',
    dispose: spy(),
  };
}
