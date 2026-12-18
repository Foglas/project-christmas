import {
  Ch4GiftsState,
  ENVELOPE,
  MIN_SWIPE_PX,
  PAPER_SLACK,
  PaperRect,
  Point,
  bellDone,
  crossesPaper,
  enter,
  finish,
  initialState,
  next,
  swipe,
  tapBow,
  tapGift,
} from './ch4-gifts';

const PAPER: PaperRect = { x: 100, y: 300, width: 200, height: 180 };
const across = (dx: number, dy: number): Point[] => [
  { x: 200 - dx / 2, y: 390 - dy / 2 },
  { x: 200, y: 390 },
  { x: 200 + dx / 2, y: 390 + dy / 2 },
];

/** Opens the current gift by taps and a swipe, up to its reveal. */
function unwrap(state: Ch4GiftsState): Ch4GiftsState {
  let s = tapGift(state, state.gift).state;
  s = tapBow(s).state;
  return swipe(s, across(120, 0), PAPER).state;
}

describe('ch4 gifts', () => {
  describe('start and resume', () => {
    it('a fresh chapter starts with the bell, then gift 1 glows with Kuba and the instruction', () => {
      const s = initialState(0, true);
      expect(s).toEqual({ phase: 'bell', gift: 0, line: 'npc', hint: null });
      expect(bellDone(s)).toEqual({ phase: 'choose', gift: 0, line: 'npc', hint: 'instruction' });
    });

    it('resumes under the tree at the next unopened gift, without the bell', () => {
      expect(initialState(1, false)).toEqual({
        phase: 'choose',
        gift: 1,
        line: 'npc',
        hint: 'instruction',
      });
      // At the envelope, Kuba says it is the last one.
      expect(initialState(2, false)).toEqual({
        phase: 'choose',
        gift: 2,
        line: 'envelope',
        hint: 'instruction',
      });
    });

    it('clamps a broken save and treats 3 opened gifts as done', () => {
      expect(initialState(-4, false).gift).toBe(0);
      expect(initialState(Number.NaN, false).gift).toBe(0);
      expect(initialState(7, true).phase).toBe('done');
    });

    it('bellDone only acts during the bell', () => {
      const s = initialState(1, false);
      expect(bellDone(s)).toBe(s);
    });
  });

  describe('order', () => {
    it('only the glowing (next) gift opens', () => {
      const s = initialState(0, false);
      expect(tapGift(s, 1)).toEqual({ state: s, event: 'none' });
      expect(tapGift(s, 2)).toEqual({ state: s, event: 'none' });
      const step = tapGift(s, 0);
      expect(step.event).toBe('glide');
      expect(step.state.phase).toBe('bow');
    });

    it('gifts can only be chosen under the tree', () => {
      const bow = tapGift(initialState(0, false), 0).state;
      expect(tapGift(bow, 0).event).toBe('none');
      expect(tapGift(initialState(0, true), 0).event).toBe('none');
    });

    it('goes gift 1 -> card -> gift 2 -> card -> envelope -> done', () => {
      let s = initialState(0, false);
      s = unwrap(s);
      expect(s).toMatchObject({ phase: 'reveal', gift: 0, line: 'gift1', hint: null });
      let step = next(s);
      expect(step.event).toBe('back');
      s = step.state;
      // Back under the tree: Kuba's gift line stays until the next one replaces it.
      expect(s).toEqual({ phase: 'choose', gift: 1, line: 'gift1', hint: 'instruction' });
      s = unwrap(s);
      expect(s).toMatchObject({ phase: 'reveal', gift: 1, line: 'gift2' });
      s = next(s).state;
      expect(s).toEqual({ phase: 'choose', gift: ENVELOPE, line: 'envelope', hint: 'instruction' });
      s = unwrap(s);
      expect(s).toMatchObject({ phase: 'reveal', gift: ENVELOPE, line: 'envelope' });
      // No card after the envelope: it opens by itself and then finishes.
      step = next(s);
      expect(step.event).toBe('none');
      expect(finish(s).phase).toBe('done');
    });

    it('finish ignores anything but the revealed envelope', () => {
      const card = unwrap(initialState(0, false));
      expect(finish(card)).toBe(card);
    });
  });

  describe('bow first', () => {
    it('a swipe over the paper before the bow shows the hint (not a failure)', () => {
      const bow = tapGift(initialState(0, false), 0).state;
      const step = swipe(bow, across(150, 0), PAPER);
      expect(step.event).toBe('bowFirst');
      expect(step.state).toMatchObject({ phase: 'bow', hint: 'bowFirst' });
      // The bow still unties afterwards.
      const untied = tapBow(step.state);
      expect(untied.event).toBe('untie');
      expect(untied.state).toMatchObject({ phase: 'paper', hint: 'tearPaper' });
    });

    it('Enter on the paper before the bow shows the same hint', () => {
      const bow = tapGift(initialState(0, false), 0).state;
      expect(enter(bow).event).toBe('bowFirst');
      expect(enter(bow).state.hint).toBe('bowFirst');
    });

    it('a tap on the bow outside the close-up does nothing', () => {
      const s = initialState(0, false);
      expect(tapBow(s)).toEqual({ state: s, event: 'none' });
    });
  });

  describe('tearing', () => {
    const paper = () => tapBow(tapGift(initialState(0, false), 0).state).state;

    it.each([
      ['left to right', across(120, 0)],
      ['right to left', across(-120, 0)],
      ['top to bottom', across(0, 120)],
      ['bottom to top', across(0, -120)],
      ['diagonal', across(90, 90)],
    ])('a swipe in any direction tears the paper: %s', (_, stroke) => {
      const step = swipe(paper(), stroke, PAPER);
      expect(step.event).toBe('tear');
      expect(step.state.phase).toBe('reveal');
    });

    it('a swipe shorter than MIN_SWIPE_PX is a tap and changes nothing', () => {
      const s = paper();
      expect(swipe(s, across(MIN_SWIPE_PX - 2, 0), PAPER)).toEqual({ state: s, event: 'none' });
    });

    it('a swipe that misses the paper changes nothing', () => {
      const s = paper();
      const far: Point[] = [
        { x: 10, y: 100 },
        { x: 380, y: 120 },
      ];
      expect(swipe(s, far, PAPER).event).toBe('none');
    });

    it('a swipe that starts off the paper but crosses it counts', () => {
      const s = paper();
      const through: Point[] = [
        { x: 10, y: 390 },
        { x: 380, y: 390 },
      ];
      expect(swipe(s, through, PAPER).event).toBe('tear');
    });

    it('Enter on the focused paper tears it', () => {
      const step = enter(paper());
      expect(step.event).toBe('tear');
      expect(step.state).toMatchObject({ phase: 'reveal', line: 'gift1', hint: null });
    });

    it('swipes and Enter do nothing under the tree or on the card', () => {
      const under = initialState(0, false);
      expect(swipe(under, across(120, 0), PAPER).event).toBe('none');
      expect(enter(under).event).toBe('none');
      const card = unwrap(under);
      expect(enter(card).event).toBe('none');
    });
  });

  describe('crossesPaper', () => {
    it('counts a point within the slack around the paper', () => {
      expect(crossesPaper([{ x: PAPER.x - PAPER_SLACK + 1, y: 400 }], PAPER)).toBe(true);
      expect(crossesPaper([{ x: PAPER.x - PAPER_SLACK - 5, y: 400 }], PAPER)).toBe(false);
    });

    it('finds a long segment that jumps over the paper between two samples', () => {
      expect(
        crossesPaper(
          [
            { x: 0, y: 0 },
            { x: 400, y: 800 },
          ],
          PAPER,
        ),
      ).toBe(true);
    });
  });
});
