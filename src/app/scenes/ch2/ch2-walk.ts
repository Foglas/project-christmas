// Chapter 2 walk: carry the Betlémské světlo home. Pure state machine, no Three.js,
// no Angular, no timers: time comes in through `tick(dtMs)`, taps and the
// "Chránit plamen" hold through the other functions. The component renders it.

/** The six stops of the route (docs/2-scenario.md, ch2), in order. */
export const STOPS = ['chapel', 'street', 'square', 'tyn', 'door', 'home'] as const;
export type StopId = (typeof STOPS)[number];

/** Stops where a gust comes while she stands still. */
export const GUST_STOPS: readonly StopId[] = ['street', 'square', 'tyn'];

export const MAX_LIVES = 3;
/** Lives lost in total before the gusts ease (longer warning, shorter gust). */
export const EASE_AFTER_LOST = 3;

/** Phase lengths in ms. */
export const TIMING = {
  /** "Máme ho!": the light is taken, the view turns to the street. */
  lit: 1800,
  /** A breath after arriving, before the warning. */
  settle: 700,
  /** The tram rings past on the square. */
  tram: 3200,
  warning: 1500,
  gust: 2000,
  easedWarning: 2500,
  easedGust: 1200,
  /** Kuba relights her lantern; then the same gust comes again. */
  relight: 2400,
  /** Kuba's "done" line before he asks for the photo. */
  done: 2500,
  /** Camera move between stops (--t-glide). */
  glide: 1200,
  /** Reduced motion: a 150 ms fade instead of the glide. */
  glideReduced: 150,
} as const;

/** Kuba's lines (speech bubble), keys of TEXTS.ch2. */
export type Ch2Line =
  | 'npcStart'
  | 'lightTaken'
  | 'gustSurvived'
  | 'lostLife'
  | 'allLivesLost'
  | 'tram'
  | 'frontDoor'
  | 'done'
  | 'polaroidPrompt';

/** Hints (hint chip), keys of TEXTS.ch2. `gustWarning` is the gold chip. */
export type Ch2Hint = 'atChapel' | 'atWaypoint' | 'gustWarning';

export type Ch2Phase =
  /** At the chapel, waiting for her to tap the volunteer's lantern. */
  | 'chapel'
  /** The light is taken; the view turns towards the street. */
  | 'lit'
  /** Standing at a stop; the next waypoint (or the front door) glows. */
  | 'ready'
  /** Gliding to the next stop. */
  | 'walking'
  | 'settle'
  | 'tram'
  | 'warning'
  | 'gust'
  | 'relight'
  /** Home: waiting for her to tap the candle on the příborník. */
  | 'candle'
  | 'done'
  /** Kuba asks for the photo; the camera button pulses. */
  | 'photo';

/** What a hotspot button is for, if any is shown. */
export type Ch2Hotspot = 'lantern' | 'waypoint' | 'door' | 'candle';

/** Her lantern's flame, for the 3D lantern. */
export type FlameState = 'unlit' | 'lit' | 'steady' | 'flicker';

export interface Ch2State {
  /** Index into STOPS: where she stands (or, while walking, where she left from). */
  readonly stop: number;
  readonly phase: Ch2Phase;
  /** Time spent in the current phase (ms). */
  readonly elapsed: number;
  /** Length of the current timed phase (ms); 0 for phases that wait for her. */
  readonly phaseMs: number;
  readonly lives: number;
  /** Lives lost in total. Never resets, so the easing only grows. */
  readonly lost: number;
  /** Whether this gust already cost a life (once per gust). */
  readonly lostThisGust: boolean;
  /** Whether "Chránit plamen" is held (pointer or Space). */
  readonly holding: boolean;
  readonly line: Ch2Line;
  readonly hint: Ch2Hint | null;
  readonly glideMs: number;
}

export type Ch2Event =
  | { type: 'lit' }
  | { type: 'walk'; to: StopId }
  | { type: 'arrived'; at: StopId }
  | { type: 'tram' }
  | { type: 'warning' }
  | { type: 'gust' }
  | { type: 'survived' }
  | { type: 'lostLife'; lives: number }
  | { type: 'relight' }
  | { type: 'gustEnd' }
  | { type: 'candle' }
  | { type: 'photo' };

export interface Ch2Step {
  readonly state: Ch2State;
  readonly events: readonly Ch2Event[];
}

export interface Ch2Options {
  reducedMotion?: boolean;
}

export function initialState(options: Ch2Options = {}): Ch2State {
  return {
    stop: 0,
    phase: 'chapel',
    elapsed: 0,
    phaseMs: 0,
    lives: MAX_LIVES,
    lost: 0,
    lostThisGust: false,
    holding: false,
    line: 'npcStart',
    hint: 'atChapel',
    glideMs: options.reducedMotion ? TIMING.glideReduced : TIMING.glide,
  };
}

export function stopId(state: Ch2State): StopId {
  return STOPS[state.stop];
}

export function eased(state: Ch2State): boolean {
  return state.lost >= EASE_AFTER_LOST;
}

/** The warning and gust lengths for the next gust. */
export function gustTiming(state: Ch2State): { warning: number; gust: number } {
  return eased(state)
    ? { warning: TIMING.easedWarning, gust: TIMING.easedGust }
    : { warning: TIMING.warning, gust: TIMING.gust };
}

/** The hotspot button to show, if any. */
export function hotspot(state: Ch2State): Ch2Hotspot | null {
  if (state.phase === 'chapel') return 'lantern';
  if (state.phase === 'candle') return 'candle';
  if (state.phase !== 'ready') return null;
  return stopId(state) === 'door' ? 'door' : 'waypoint';
}

/** The lives HUD shows from the light taken until she is home. */
export function showLives(state: Ch2State): boolean {
  if (state.phase === 'chapel') return false;
  const home = STOPS.indexOf('home');
  const leavingDoor = state.phase === 'walking' && state.stop === home - 1;
  return state.stop < home && !leavingDoor;
}

/** "Chránit plamen" shows while a gust is announced, blowing, or being retried. */
export function windUp(state: Ch2State): boolean {
  return state.phase === 'warning' || state.phase === 'gust' || state.phase === 'relight';
}

export function isComplete(state: Ch2State): boolean {
  return state.phase === 'done' || state.phase === 'photo';
}

export function flame(state: Ch2State): FlameState {
  if (state.phase === 'chapel') return 'unlit';
  if (state.phase === 'gust' && state.lostThisGust) return 'flicker';
  if ((state.phase === 'warning' || state.phase === 'gust') && state.holding) return 'steady';
  return 'lit';
}

const same = (state: Ch2State): Ch2Step => ({ state, events: [] });

function enter(state: Ch2State, phase: Ch2Phase, phaseMs = 0): Ch2State {
  return { ...state, phase, elapsed: 0, phaseMs };
}

/** Taps the volunteer's lantern at the chapel: her lantern is lit. */
export function tapLantern(state: Ch2State): Ch2Step {
  if (state.phase !== 'chapel') return same(state);
  const next = { ...enter(state, 'lit', TIMING.lit), line: 'lightTaken' as const, hint: null };
  return { state: next, events: [{ type: 'lit' }] };
}

/** Taps the glowing waypoint (or the front door): glide to the next stop. */
export function tapWaypoint(state: Ch2State): Ch2Step {
  if (state.phase !== 'ready' || state.stop >= STOPS.length - 1) return same(state);
  const next = { ...enter(state, 'walking', state.glideMs), hint: null };
  return { state: next, events: [{ type: 'walk', to: STOPS[state.stop + 1] }] };
}

/** Taps the candle on the příborník at home: the chapter is done (once). */
export function tapCandle(state: Ch2State): Ch2Step {
  if (state.phase !== 'candle') return same(state);
  const next = { ...enter(state, 'done', TIMING.done), line: 'done' as const, hint: null };
  return { state: next, events: [{ type: 'candle' }] };
}

/** "Chránit plamen" pressed or released. Letting go during a gust costs a life (once). */
export function setHolding(state: Ch2State, holding: boolean): Ch2Step {
  if (state.holding === holding) return same(state);
  const next = { ...state, holding };
  if (!holding && next.phase === 'gust') return loseLife(next);
  return same(next);
}

function loseLife(state: Ch2State): Ch2Step {
  if (state.phase !== 'gust' || state.lostThisGust) return same(state);
  const lives = state.lives - 1;
  const hit: Ch2State = {
    ...state,
    lives,
    lost: state.lost + 1,
    lostThisGust: true,
    line: 'lostLife',
  };
  const events: Ch2Event[] = [{ type: 'lostLife', lives }];
  if (lives > 0) return { state: hit, events };
  // All lives gone: Kuba relights her lantern, the lives refill, and this gust repeats.
  const relit: Ch2State = {
    ...enter(hit, 'relight', TIMING.relight),
    lives: MAX_LIVES,
    line: 'allLivesLost',
    hint: null,
  };
  return { state: relit, events: [...events, { type: 'relight' }] };
}

function startWarning(state: Ch2State): Ch2Step {
  const { warning } = gustTiming(state);
  const next = {
    ...enter(state, 'warning', warning),
    lostThisGust: false,
    hint: 'gustWarning' as const,
  };
  return { state: next, events: [{ type: 'warning' }] };
}

function startGust(state: Ch2State): Ch2Step {
  const { gust } = gustTiming(state);
  const blowing = enter(state, 'gust', gust);
  const events: Ch2Event[] = [{ type: 'gust' }];
  // Not holding when the gust hits counts straight away.
  if (blowing.holding) return { state: blowing, events };
  const hit = loseLife(blowing);
  return { state: hit.state, events: [...events, ...hit.events] };
}

function endGust(state: Ch2State): Ch2Step {
  const survived = !state.lostThisGust;
  const next: Ch2State = {
    ...enter(state, 'ready'),
    line: survived ? 'gustSurvived' : state.line,
    hint: 'atWaypoint',
  };
  const events: Ch2Event[] = survived
    ? [{ type: 'survived' }, { type: 'gustEnd' }]
    : [{ type: 'gustEnd' }];
  return { state: next, events };
}

function arrive(state: Ch2State): Ch2Step {
  const stop = state.stop + 1;
  const at = STOPS[stop];
  const here = { ...state, stop };
  const events: Ch2Event[] = [{ type: 'arrived', at }];
  let next: Ch2State;
  if (at === 'square') {
    next = { ...enter(here, 'tram', TIMING.tram), line: 'tram' };
    events.push({ type: 'tram' });
  } else if (GUST_STOPS.includes(at)) {
    next = enter(here, 'settle', TIMING.settle);
  } else if (at === 'door') {
    next = { ...enter(here, 'ready'), line: 'frontDoor', hint: null };
  } else {
    next = { ...enter(here, 'candle'), hint: null };
  }
  return { state: next, events };
}

/** What happens when the current timed phase runs out. */
function expire(state: Ch2State): Ch2Step {
  switch (state.phase) {
    case 'lit':
      return { state: { ...enter(state, 'ready'), hint: 'atWaypoint' }, events: [] };
    case 'walking':
      return arrive(state);
    case 'settle':
    case 'tram':
    case 'relight':
      return startWarning(state);
    case 'warning':
      return startGust(state);
    case 'gust':
      return endGust(state);
    case 'done':
      return {
        state: { ...enter(state, 'photo'), line: 'polaroidPrompt' },
        events: [{ type: 'photo' }],
      };
    default:
      return same(state);
  }
}

/** Advances time. Long steps run through every phase boundary they cross. */
export function tick(state: Ch2State, dtMs: number): Ch2Step {
  if (!(dtMs > 0)) return same(state);
  let s = state;
  let left = dtMs;
  const events: Ch2Event[] = [];
  // Bounded: every timed phase lasts > 0 ms, waiting phases stop the loop.
  for (let guard = 0; guard < 64; guard++) {
    if (s.phaseMs <= 0) break;
    const remaining = s.phaseMs - s.elapsed;
    if (left < remaining) {
      s = { ...s, elapsed: s.elapsed + left };
      break;
    }
    left -= remaining;
    const step = expire({ ...s, elapsed: s.phaseMs });
    events.push(...step.events);
    s = step.state;
  }
  return { state: s, events };
}
