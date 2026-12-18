import {
  ANY_AFTER_MISSES,
  AppleCircle,
  Ch3AppleState,
  Point,
  crossesApple,
  enter,
  initialState,
  promptPolaroid,
  strokeAngle,
  swipe,
  tolerance,
} from './ch3-apple';

const apple: AppleCircle = { x: 200, y: 400, r: 100 };

/** A straight stroke through the apple's centre at `deg` from horizontal, 300 px long. */
function through(deg: number, centre: Point = apple): Point[] {
  const a = (deg * Math.PI) / 180;
  const dx = Math.cos(a) * 150;
  const dy = Math.sin(a) * 150;
  return [
    { x: centre.x - dx, y: centre.y - dy },
    { x: centre.x, y: centre.y },
    { x: centre.x + dx, y: centre.y + dy },
  ];
}

function missTimes(n: number): Ch3AppleState {
  let s = initialState();
  for (let i = 0; i < n; i++) s = swipe(s, through(90), apple).state;
  return s;
}

describe('ch3-apple', () => {
  it('starts with the npc line, the instruction and the gesture guide', () => {
    const s = initialState();
    expect(s.line).toBe('npc');
    expect(s.hint).toBe('instruction');
    expect(s.attempted).toBe(false);
  });

  it('measures the angle from horizontal in either direction', () => {
    expect(strokeAngle(through(0))).toBeCloseTo(0);
    expect(strokeAngle(through(25))).toBeCloseTo(25);
    expect(strokeAngle([...through(-25)].reverse())).toBeCloseTo(25);
  });

  it('a horizontal swipe across the apple cuts it', () => {
    const step = swipe(initialState(), through(10), apple);
    expect(step.event).toBe('cut');
    expect(step.state.cut).toBe(true);
    expect(step.state.line).toBe('star');
    expect(step.state.hint).toBeNull();
  });

  it('within 30° counts, steeper is a miss with the hint', () => {
    expect(swipe(initialState(), through(29), apple).event).toBe('cut');
    const step = swipe(initialState(), through(40), apple);
    expect(step.event).toBe('miss');
    expect(step.state.hint).toBe('miss');
    expect(step.state.misses).toBe(1);
    expect(step.state.attempted).toBe(true);
  });

  it('must cross the apple: a level swipe beside it is a miss', () => {
    const beside = through(0, { x: 200, y: 600 });
    expect(crossesApple(beside, apple)).toBe(false);
    expect(swipe(initialState(), beside, apple).event).toBe('miss');
  });

  it('a tap (too short to be a swipe) changes nothing', () => {
    const s = initialState();
    const step = swipe(
      s,
      [
        { x: 200, y: 400 },
        { x: 205, y: 401 },
      ],
      apple,
    );
    expect(step.event).toBe('none');
    expect(step.state).toBe(s);
  });

  it('widens to 60° after 3 misses', () => {
    expect(tolerance(2)).toBe(30);
    expect(tolerance(3)).toBe(60);
    expect(swipe(missTimes(2), through(50), apple).event).toBe('miss');
    expect(swipe(missTimes(3), through(50), apple).event).toBe('cut');
    expect(swipe(missTimes(3), through(70), apple).event).toBe('miss');
  });

  it('after 5 misses any swipe over the apple counts, with the exact hint', () => {
    const s = missTimes(ANY_AFTER_MISSES);
    expect(s.hint).toBe('after5Misses');
    expect(tolerance(ANY_AFTER_MISSES)).toBe(Infinity);
    expect(swipe(s, through(90), apple).event).toBe('cut');
    // Still has to be over the apple.
    expect(swipe(s, through(90, { x: 500, y: 400 }), apple).event).toBe('miss');
  });

  it('Enter on the focused apple always cuts', () => {
    expect(enter(initialState()).event).toBe('cut');
    const cut = enter(initialState()).state;
    expect(enter(cut).event).toBe('none');
    expect(swipe(cut, through(0), apple).event).toBe('none');
  });

  it('asks for the photo after the star line', () => {
    expect(promptPolaroid(initialState()).line).toBe('npc');
    expect(promptPolaroid(enter(initialState()).state).line).toBe('polaroidPrompt');
  });
});
