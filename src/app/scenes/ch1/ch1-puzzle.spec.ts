import {
  Ch1State,
  Ch1Step,
  ORNAMENTS,
  SLOT_COUNT,
  SNAP_RADIUS,
  TreeTap,
  drop,
  easing,
  freeSlots,
  initialState,
  isDone,
  pick,
  placeAt,
  placedCount,
  promptPolaroid,
  starUnlocked,
  tapTip,
  tapTree,
} from './ch1-puzzle';

/** A tap on the body whose hit point is `near` metres from `slot` and far from the rest. */
function bodyTap(slot: number, near = 0.1): TreeTap {
  return {
    zone: 'body',
    distances: Array.from({ length: SLOT_COUNT }, (_, i) => (i === slot ? near : 2 + i * 0.01)),
  };
}

const OUTSIDE: TreeTap = { zone: 'outside', distances: [] };

function run(state: Ch1State, ...steps: ((s: Ch1State) => Ch1Step)[]): Ch1State {
  return steps.reduce((s, step) => step(s).state, state);
}

/** Places the first `n` ornaments on slots 0..n-1. */
function withPlaced(n: number): Ch1State {
  let s = initialState();
  for (let i = 0; i < n; i++) {
    s = pick(s, ORNAMENTS[i]).state;
    s = placeAt(s, i).state;
  }
  return s;
}

function missTimes(state: Ch1State, n: number): Ch1State {
  let s = state;
  for (let i = 0; i < n; i++) s = tapTree(s, OUTSIDE).state;
  return s;
}

describe('ch1 puzzle', () => {
  it('starts with Kuba greeting, the instruction chip and a bare tree', () => {
    const s = initialState();
    expect(s.line).toBe('npcArrival');
    expect(s.hint).toBe('instruction');
    expect(freeSlots(s)).toHaveLength(12);
    expect(s.held).toBeNull();
  });

  describe('picking', () => {
    it('holds a tapped ornament', () => {
      const step = pick(initialState(), 'gold');
      expect(step.state.held).toBe('gold');
      expect(step.event).toEqual({ type: 'picked', item: 'gold' });
    });

    it('a second tap on the held cell returns it to the box', () => {
      const s = run(initialState(), (x) => pick(x, 'gold'));
      const step = pick(s, 'gold');
      expect(step.state.held).toBeNull();
      expect(step.event).toEqual({ type: 'returned', item: 'gold' });
    });

    it('Escape (drop) returns the held ornament; a no-op with empty hands', () => {
      const s = run(initialState(), (x) => pick(x, 'bird'));
      expect(drop(s).state.held).toBeNull();
      expect(drop(initialState()).event.type).toBe('none');
    });

    it('swaps to another ornament', () => {
      const s = run(
        initialState(),
        (x) => pick(x, 'gold'),
        (x) => pick(x, 'bell'),
      );
      expect(s.held).toBe('bell');
    });

    it('ignores ornaments already on the tree', () => {
      const s = withPlaced(1);
      expect(pick(s, 'red').event.type).toBe('none');
      expect(pick(s, 'red').state.held).toBeNull();
    });
  });

  describe('placing', () => {
    it('snaps to the nearest free slot within the radius and hides the instruction', () => {
      const s = run(initialState(), (x) => pick(x, 'heart'));
      const step = tapTree(s, bodyTap(7));
      expect(step.event).toEqual({ type: 'placed', slot: 7, ornament: 'heart' });
      expect(step.state.slots[7]).toBe('heart');
      expect(step.state.held).toBeNull();
      expect(step.state.hint).toBeNull();
    });

    it('skips taken slots and picks the nearest free one', () => {
      let s = withPlaced(1); // slot 0 taken
      s = pick(s, 'gold').state;
      const distances = Array.from({ length: SLOT_COUNT }, () => 3);
      distances[0] = 0.05;
      distances[1] = 0.3;
      distances[2] = 0.2;
      const step = tapTree(s, { zone: 'body', distances });
      expect(step.event).toEqual({ type: 'placed', slot: 2, ornament: 'gold' });
    });

    it('a body tap too far from any free slot is a miss', () => {
      const s = run(initialState(), (x) => pick(x, 'heart'));
      const step = tapTree(s, bodyTap(3, SNAP_RADIUS + 0.1));
      expect(step.event.type).toBe('miss');
      expect(step.state.held).toBe('heart');
      expect(step.state.hint).toBe('miss');
    });

    it('a slot button places exactly there; a taken slot is ignored', () => {
      let s = run(initialState(), (x) => pick(x, 'cone'));
      s = placeAt(s, 11).state;
      expect(s.slots[11]).toBe('cone');
      s = pick(s, 'bell').state;
      expect(placeAt(s, 11).event.type).toBe('none');
      expect(placeAt(s, 12).event.type).toBe('none');
    });

    it('a body tap with empty hands does nothing', () => {
      expect(tapTree(initialState(), bodyTap(0)).event.type).toBe('none');
      expect(placeAt(initialState(), 0).event.type).toBe('none');
    });

    it('Kuba says "after 4" at the fourth ornament', () => {
      expect(withPlaced(3).line).toBe('npcArrival');
      expect(withPlaced(4).line).toBe('after4');
    });
  });

  describe('star', () => {
    it('is locked before 8 ornaments: cell and tip show the "too early" hint', () => {
      const s = withPlaced(7);
      expect(starUnlocked(s)).toBe(false);
      const cell = pick(s, 'star');
      expect(cell.event.type).toBe('starTooEarly');
      expect(cell.state.held).toBeNull();
      expect(cell.state.hint).toBe('starTooEarly');
      const tip = tapTree(s, { zone: 'top', distances: [] });
      expect(tip.event.type).toBe('starTooEarly');
      expect(tip.state.starPlaced).toBe(false);
    });

    it('a top tap while holding an ornament hints the star and counts as a miss', () => {
      const s = run(withPlaced(2), (x) => pick(x, 'bird'));
      const step = tapTree(s, { zone: 'top', distances: bodyTap(5).distances });
      expect(step.event.type).toBe('starTooEarly');
      expect(step.state.hint).toBe('starTooEarly');
      expect(step.state.misses).toBe(1);
      expect(step.state.held).toBe('bird');
    });

    it('top taps alone reach the 3/5 easing, and the fifth shows the exact hint', () => {
      const top: TreeTap = { zone: 'top', distances: [] };
      let s = run(initialState(), (x) => pick(x, 'bird'));
      for (let i = 0; i < 3; i++) s = tapTree(s, top).state;
      expect(easing(s)).toBe('highlight');
      for (let i = 0; i < 2; i++) s = tapTree(s, top).state;
      expect(easing(s)).toBe('pulse');
      expect(s.hint).toBe('after5Misses');
    });

    it("unlocks after 8 ornaments with Kuba's line", () => {
      const s = withPlaced(8);
      expect(placedCount(s)).toBe(8);
      expect(starUnlocked(s)).toBe(true);
      expect(s.line).toBe('starUnlocked');
    });

    it('after 8, any tap on the upper third places it, held or not', () => {
      const free = tapTree(withPlaced(8), { zone: 'top', distances: [] });
      expect(free.event.type).toBe('star');
      expect(isDone(free.state)).toBe(true);
      expect(free.state.line).toBe('done');

      const held = run(withPlaced(8), (x) => pick(x, 'star'));
      expect(held.held).toBe('star');
      expect(tapTip(held).state.starPlaced).toBe(true);
    });

    it('holding the star, a tap outside the top is a miss', () => {
      const s = run(withPlaced(8), (x) => pick(x, 'star'));
      expect(tapTree(s, OUTSIDE).event.type).toBe('miss');
      expect(tapTree(s, bodyTap(0)).event.type).toBe('miss');
    });
  });

  describe('easing', () => {
    it('3 misses highlight the free slots', () => {
      const s = run(initialState(), (x) => pick(x, 'gold'));
      expect(easing(missTimes(s, 2))).toBe('none');
      expect(easing(missTimes(s, 3))).toBe('highlight');
      expect(missTimes(s, 3).hint).toBe('miss');
    });

    it('5 misses pulse the slots with the exact hint', () => {
      const s = missTimes(
        run(initialState(), (x) => pick(x, 'gold')),
        5,
      );
      expect(easing(s)).toBe('pulse');
      expect(s.hint).toBe('after5Misses');
    });

    it('keeps the exact hint on the next pick while the slots pulse', () => {
      let s = missTimes(
        run(initialState(), (x) => pick(x, 'gold')),
        5,
      );
      s = placeAt(s, 0).state;
      expect(s.hint).toBeNull();
      s = pick(s, 'red').state;
      expect(s.hint).toBe('after5Misses');
    });

    it('misses count only while holding something', () => {
      expect(tapTree(initialState(), OUTSIDE).state.misses).toBe(0);
    });

    it('after 5 misses any tap on the tree counts, however far from a slot', () => {
      const s = missTimes(
        run(initialState(), (x) => pick(x, 'gold')),
        5,
      );
      const far = tapTree(s, bodyTap(4, 1.5));
      expect(far.event).toEqual({ type: 'placed', slot: 4, ornament: 'gold' });
      const top = tapTree(
        run(far.state, (x) => pick(x, 'red')),
        {
          zone: 'top',
          distances: bodyTap(9, 0.9).distances,
        },
      );
      expect(top.event).toEqual({ type: 'placed', slot: 9, ornament: 'red' });
    });

    it('after 5 misses a tap without distances still finds a free slot', () => {
      const s = missTimes(
        run(initialState(), (x) => pick(x, 'gold')),
        5,
      );
      const step = tapTree(s, { zone: 'body', distances: [] });
      expect(step.event).toEqual({ type: 'placed', slot: 0, ornament: 'gold' });
    });

    it('after 5 misses a body tap with the star counts too', () => {
      let s = withPlaced(8);
      s = pick(s, 'star').state;
      s = missTimes(s, 5);
      expect(tapTree(s, bodyTap(0)).event.type).toBe('star');
    });

    it('outside taps still miss after 5 misses, and nothing locks', () => {
      const s = missTimes(
        run(initialState(), (x) => pick(x, 'gold')),
        9,
      );
      expect(s.held).toBe('gold');
      expect(placeAt(s, 0).state.slots[0]).toBe('gold');
    });
  });

  describe('done', () => {
    const done = () => tapTree(withPlaced(8), { zone: 'top', distances: [] }).state;

    it('cannot complete twice: every later input is a no-op', () => {
      const s = done();
      expect(tapTip(s).event.type).toBe('none');
      expect(tapTree(s, { zone: 'top', distances: [] }).state).toBe(s);
      expect(pick(s, 'star').event.type).toBe('none');
      expect(tapTree(s, OUTSIDE).state.misses).toBe(s.misses);
    });

    it('then Kuba asks for the photo, once', () => {
      const s = promptPolaroid(done());
      expect(s.line).toBe('polaroidPrompt');
      expect(promptPolaroid(s)).toBe(s);
      expect(promptPolaroid(initialState()).line).toBe('npcArrival');
    });

    it('a full play reaches done with 8 ornaments and the star', () => {
      let s = initialState();
      ORNAMENTS.forEach((o, i) => {
        s = pick(s, o).state;
        s = tapTree(s, bodyTap(i + 4)).state;
      });
      expect(placedCount(s)).toBe(8);
      s = pick(s, 'star').state;
      s = tapTip(s).state;
      expect(isDone(s)).toBe(true);
    });
  });
});
