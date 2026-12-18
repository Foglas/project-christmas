import { CORRECT_ITEMS, SIDEBOARD_ITEMS } from './ch3-table';
import type { Ch3Scene, Ch3View } from './ch3-scene.types';

type Fn = (...args: never[]) => unknown;

/**
 * Test stand-in for the Three.js evening (jsdom has no WebGL): items in a row on the
 * příborník, every spot and the apple visible, capture works. `spy` makes each
 * command (specs pass `() => vi.fn()`). Only specs import this file.
 */
export function fakeCh3Scene(spy: () => Fn = () => () => undefined): Ch3Scene {
  const view = {
    items: Object.fromEntries(
      SIDEBOARD_ITEMS.map((item, i) => [
        item,
        { x: 40 + (i % 5) * 70, y: 300 + Math.floor(i / 5) * 70, visible: true },
      ]),
    ),
    spots: Object.fromEntries(
      CORRECT_ITEMS.map((item) => [
        item,
        [
          { x: 195, y: 640, visible: true },
          { x: 195, y: 560, visible: true },
        ],
      ]),
    ),
    apple: { x: 195, y: 470, r: 110, visible: true },
  } as Ch3View;
  return {
    view: () => view,
    onViewChange: () => undefined,
    pick: spy(),
    carry: spy(),
    unpick: spy(),
    place: spy(),
    bounce: spy(),
    toApple: spy(),
    cutApple: spy(),
    pose: spy(),
    capture: () => 'data:image/jpeg;base64,CCCC',
    dispose: spy(),
  };
}
