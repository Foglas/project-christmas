import {
  CORRECT_ITEMS,
  Ch3TableState,
  CorrectItem,
  GLOW_AFTER_WRONG,
  SIDEBOARD_ITEMS,
  WRONG_ITEMS,
  drop,
  glowing,
  initialState,
  isDone,
  remaining,
  tapItem,
  tapSpot,
} from './ch3-table';

function place(state: Ch3TableState, item: CorrectItem): Ch3TableState {
  return tapSpot(tapItem(state, item).state, item).state;
}

describe('ch3-table', () => {
  it('starts with Kuba asking, the instruction chip and nothing placed', () => {
    const s = initialState();
    expect(s.line).toBe('npc');
    expect(s.hint).toBe('instruction');
    expect(remaining(s)).toEqual([...CORRECT_ITEMS]);
    expect(s.held).toBeNull();
  });

  it('has 9 items on the příborník: 6 correct, 3 wrong', () => {
    expect(SIDEBOARD_ITEMS).toHaveLength(9);
    expect(new Set(SIDEBOARD_ITEMS)).toEqual(new Set([...CORRECT_ITEMS, ...WRONG_ITEMS]));
  });

  it('picking a correct item holds it and lights only its own spot', () => {
    const step = tapItem(initialState(), 'glasses');
    expect(step.event).toEqual({ type: 'picked', item: 'glasses', returned: null });
    expect(step.state.held).toBe('glasses');
  });

  it('a tap on another spot changes nothing and she keeps holding', () => {
    const held = tapItem(initialState(), 'glasses').state;
    const step = tapSpot(held, 'plates');
    expect(step.event.type).toBe('none');
    expect(step.state).toBe(held);
  });

  it('a spot tap with nothing in hand does nothing', () => {
    const s = initialState();
    expect(tapSpot(s, 'plates').state).toBe(s);
  });

  it('places on its own spot, ticks it off and says "Přesně tak."', () => {
    const step = tapSpot(tapItem(initialState(), 'plates').state, 'plates');
    expect(step.event).toEqual({ type: 'placed', item: 'plates' });
    expect(step.state.placed).toEqual(['plates']);
    expect(step.state.held).toBeNull();
    expect(step.state.line).toBe('correct');
    expect(step.state.hint).toBeNull();
  });

  it('has special lines for the fish scale and the extra plate', () => {
    expect(place(initialState(), 'fishScale').line).toBe('fishScale');
    expect(place(initialState(), 'extraPlate').line).toBe('extraPlate');
  });

  it('allows any order and ends with "tableDone"', () => {
    for (const order of [[...CORRECT_ITEMS], [...CORRECT_ITEMS].reverse()]) {
      let s = initialState();
      order.slice(0, -1).forEach((i) => (s = place(s, i)));
      expect(isDone(s)).toBe(false);
      const last = order[order.length - 1];
      const step = tapSpot(tapItem(s, last).state, last);
      expect(step.event).toEqual({ type: 'done', item: last });
      expect(isDone(step.state)).toBe(true);
      expect(step.state.line).toBe('tableDone');
      expect(step.state.hint).toBeNull();
    }
  });

  it('tapping the held item again, or Escape, puts it back', () => {
    const held = tapItem(initialState(), 'candle').state;
    expect(tapItem(held, 'candle').event).toEqual({ type: 'returned', item: 'candle' });
    expect(tapItem(held, 'candle').state.held).toBeNull();
    expect(drop(held).state.held).toBeNull();
    expect(drop(initialState()).event.type).toBe('none');
  });

  it('tapping another item while holding swaps them', () => {
    const held = tapItem(initialState(), 'candle').state;
    const step = tapItem(held, 'cutlery');
    expect(step.event).toEqual({ type: 'picked', item: 'cutlery', returned: 'candle' });
    expect(step.state.held).toBe('cutlery');
  });

  it('placed items cannot be picked again', () => {
    const s = place(initialState(), 'plates');
    expect(tapItem(s, 'plates').state).toBe(s);
  });

  it.each(WRONG_ITEMS)('a wrong item (%s) is not picked up: it bounces with its line', (item) => {
    const held = tapItem(initialState(), 'plates').state;
    const step = tapItem(held, item);
    expect(step.event).toEqual({ type: 'bounced', item });
    expect(step.state.line).toBe(item);
    expect(step.state.held).toBe('plates'); // still in her hand
    expect(step.state.wrong).toBe(1);
  });

  it('after 3 wrong taps the correct items glow and the gold hint shows', () => {
    let s = initialState();
    s = tapItem(s, 'duck').state;
    s = tapItem(s, 'remote').state;
    expect(glowing(s)).toBe(false);
    expect(s.hint).toBeNull();
    s = tapItem(s, 'duck').state;
    expect(s.wrong).toBe(GLOW_AFTER_WRONG);
    expect(glowing(s)).toBe(true);
    expect(s.hint).toBe('after3Wrong');
    // The hint stays through placements, and the glow ends with the table.
    s = place(s, 'plates');
    expect(s.hint).toBe('after3Wrong');
    CORRECT_ITEMS.filter((i) => i !== 'plates').forEach((i) => (s = place(s, i)));
    expect(glowing(s)).toBe(false);
  });

  it('ignores every tap once the table is done', () => {
    let s = initialState();
    CORRECT_ITEMS.forEach((i) => (s = place(s, i)));
    expect(tapItem(s, 'duck').state).toBe(s);
    expect(tapSpot(s, 'plates').state).toBe(s);
  });
});
