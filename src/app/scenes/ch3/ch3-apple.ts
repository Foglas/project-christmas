// Chapter 3b: cut the apple. Pure swipe classifier and state, no Three.js, no Angular.

export interface Point {
  x: number;
  y: number;
}

/** The apple on screen: centre and radius in CSS px. */
export interface AppleCircle {
  x: number;
  y: number;
  r: number;
}

/** Misses before the angle widens to 60°. */
export const WIDEN_AFTER_MISSES = 3;
/** Misses before any swipe over the apple counts (and the exact hint shows). */
export const ANY_AFTER_MISSES = 5;
/** Angle tolerance from horizontal, in degrees. */
export const ANGLE_STRICT = 30;
export const ANGLE_WIDE = 60;
/** Shorter strokes are taps, not swipes: they change nothing. */
export const MIN_SWIPE_PX = 24;

/** Kuba's lines, keys of TEXTS.ch3b. */
export type Ch3bLine = 'npc' | 'star' | 'polaroidPrompt';
/** Hints, keys of TEXTS.ch3b. */
export type Ch3bHint = 'instruction' | 'miss' | 'after5Misses';

export interface Ch3AppleState {
  readonly misses: number;
  /** True after the first swipe: the dotted gesture guide goes away. */
  readonly attempted: boolean;
  readonly cut: boolean;
  readonly line: Ch3bLine;
  readonly hint: Ch3bHint | null;
}

export type Ch3AppleEvent = 'none' | 'miss' | 'cut';

export interface Ch3AppleStep {
  readonly state: Ch3AppleState;
  readonly event: Ch3AppleEvent;
}

export function initialState(): Ch3AppleState {
  return { misses: 0, attempted: false, cut: false, line: 'npc', hint: 'instruction' };
}

/** The allowed angle from horizontal (degrees) after `misses` misses; Infinity = anything. */
export function tolerance(misses: number): number {
  if (misses >= ANY_AFTER_MISSES) return Infinity;
  if (misses >= WIDEN_AFTER_MISSES) return ANGLE_WIDE;
  return ANGLE_STRICT;
}

/** Angle of the stroke (first to last point) from horizontal, 0–90°. */
export function strokeAngle(stroke: readonly Point[]): number {
  const a = stroke[0];
  const b = stroke[stroke.length - 1];
  if (!a || !b) return 90;
  return (Math.atan2(Math.abs(b.y - a.y), Math.abs(b.x - a.x)) * 180) / Math.PI;
}

export function strokeLength(stroke: readonly Point[]): number {
  let length = 0;
  for (let i = 1; i < stroke.length; i++) {
    length += Math.hypot(stroke[i].x - stroke[i - 1].x, stroke[i].y - stroke[i - 1].y);
  }
  return length;
}

/** Distance from point p to segment ab. */
function segmentDistance(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

/** True when the stroke passes over the apple (some part of it is on the apple). */
export function crossesApple(stroke: readonly Point[], apple: AppleCircle): boolean {
  if (stroke.length === 1)
    return Math.hypot(stroke[0].x - apple.x, stroke[0].y - apple.y) <= apple.r;
  for (let i = 1; i < stroke.length; i++) {
    if (segmentDistance(apple, stroke[i - 1], stroke[i]) <= apple.r) return true;
  }
  return false;
}

/**
 * Classifies a finished stroke. It must cross the apple and, until 5 misses, lie
 * within the angle tolerance of horizontal. Strokes shorter than a swipe are taps
 * and change nothing. A miss only shows a hint; after 5 any swipe over the apple counts.
 */
export function swipe(
  state: Ch3AppleState,
  stroke: readonly Point[],
  apple: AppleCircle,
): Ch3AppleStep {
  if (state.cut || strokeLength(stroke) < MIN_SWIPE_PX) return { state, event: 'none' };
  const ok = crossesApple(stroke, apple) && strokeAngle(stroke) <= tolerance(state.misses);
  if (ok) return cut({ ...state, attempted: true });
  const misses = state.misses + 1;
  const hint: Ch3bHint = misses >= ANY_AFTER_MISSES ? 'after5Misses' : 'miss';
  return { state: { ...state, misses, attempted: true, hint }, event: 'miss' };
}

/** `Enter` on the focused apple: always a clean cut. */
export function enter(state: Ch3AppleState): Ch3AppleStep {
  if (state.cut) return { state, event: 'none' };
  return cut({ ...state, attempted: true });
}

function cut(state: Ch3AppleState): Ch3AppleStep {
  return { state: { ...state, cut: true, line: 'star', hint: null }, event: 'cut' };
}

/** After the star line: Kuba asks for the photo. */
export function promptPolaroid(state: Ch3AppleState): Ch3AppleState {
  return state.cut && state.line === 'star' ? { ...state, line: 'polaroidPrompt' } : state;
}
