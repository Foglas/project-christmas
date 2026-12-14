// Chapter 1 puzzle: decorate the tree. Pure state machine, no Three.js, no Angular.
// The scene feeds it taps (already classified by a raycast) and renders its state.

/** The 8 ornaments in the box, in tray order (docs/2-scenario.md, ch1). */
export const ORNAMENTS = ['red', 'gold', 'heart', 'straw', 'bird', 'cane', 'cone', 'bell'] as const;
export type OrnamentId = (typeof ORNAMENTS)[number];

/** A tray cell: an ornament or the star. */
export type TrayItem = OrnamentId | 'star';
export const TRAY: readonly TrayItem[] = [...ORNAMENTS, 'star'];

/** 12 slots, 4 per tier on the three lower tiers; the upper third holds only the star. */
export const SLOT_COUNT = 12;
export const ORNAMENT_COUNT = ORNAMENTS.length;
/** Kuba's "after 4" line. */
export const AFTER_LINE_AT = 4;
/** Misses before the free slots are highlighted. */
export const HIGHLIGHT_AFTER_MISSES = 3;
/** Misses before the slots pulse, the exact hint shows and any tap on the tree counts. */
export const PULSE_AFTER_MISSES = 5;
/** A tap on the tree body snaps to the nearest free slot within this distance (metres). */
export const SNAP_RADIUS = 0.55;

/** Kuba's lines (speech bubble), keys of TEXTS.ch1. */
export type Ch1Line = 'npcArrival' | 'after4' | 'starUnlocked' | 'done' | 'polaroidPrompt';
/** Hints (hint chip), keys of TEXTS.ch1. */
export type Ch1Hint = 'instruction' | 'miss' | 'after5Misses' | 'starTooEarly';

/** Where a tap landed: outside the tree, on its body, or in its upper third (the tip). */
export type TapZone = 'outside' | 'body' | 'top';

export interface TreeTap {
  zone: TapZone;
  /** Distance from the tap's hit point to each slot (index = slot), in metres. */
  distances: readonly number[];
}

export type Easing = 'none' | 'highlight' | 'pulse';

export interface Ch1State {
  /** The ornament on each slot, or null when the slot is free. */
  readonly slots: readonly (OrnamentId | null)[];
  /** What the player holds ("sticks to the finger"). */
  readonly held: TrayItem | null;
  /** Taps that missed while holding something. Never resets, so easing only grows. */
  readonly misses: number;
  readonly starPlaced: boolean;
  readonly line: Ch1Line;
  readonly hint: Ch1Hint | null;
}

/** What a step did, so the scene can animate it. */
export type Ch1Event =
  | { type: 'none' }
  | { type: 'picked'; item: TrayItem }
  | { type: 'returned'; item: TrayItem }
  | { type: 'placed'; slot: number; ornament: OrnamentId }
  | { type: 'star' }
  | { type: 'miss' }
  | { type: 'starTooEarly' };

export interface Ch1Step {
  readonly state: Ch1State;
  readonly event: Ch1Event;
}

export function initialState(): Ch1State {
  return {
    slots: Array.from({ length: SLOT_COUNT }, () => null),
    held: null,
    misses: 0,
    starPlaced: false,
    line: 'npcArrival',
    hint: 'instruction',
  };
}

export function placedCount(state: Ch1State): number {
  return state.slots.filter((s) => s !== null).length;
}

export function starUnlocked(state: Ch1State): boolean {
  return placedCount(state) >= ORNAMENT_COUNT;
}

export function isDone(state: Ch1State): boolean {
  return state.starPlaced;
}

export function isUsed(state: Ch1State, item: TrayItem): boolean {
  return item === 'star' ? state.starPlaced : state.slots.includes(item);
}

export function freeSlots(state: Ch1State): number[] {
  return state.slots.flatMap((s, i) => (s === null ? [i] : []));
}

export function easing(state: Ch1State): Easing {
  if (state.misses >= PULSE_AFTER_MISSES) return 'pulse';
  if (state.misses >= HIGHLIGHT_AFTER_MISSES) return 'highlight';
  return 'none';
}

const none = (state: Ch1State): Ch1Step => ({ state, event: { type: 'none' } });

/**
 * A tap on a tray cell. Tapping the held item again returns it to the box.
 * The star is locked (hint) until all 8 ornaments hang on the tree.
 */
export function pick(state: Ch1State, item: TrayItem): Ch1Step {
  if (isDone(state) || isUsed(state, item)) return none(state);
  if (state.held === item) return drop(state);
  if (item === 'star' && !starUnlocked(state)) {
    return { state: { ...state, hint: 'starTooEarly' }, event: { type: 'starTooEarly' } };
  }
  let hint = state.hint === 'starTooEarly' || state.hint === 'miss' ? null : state.hint;
  // Once the slots pulse, the exact hint comes back with every ornament picked up.
  if (item !== 'star' && easing(state) === 'pulse') hint = 'after5Misses';
  return { state: { ...state, held: item, hint }, event: { type: 'picked', item } };
}

/** Returns the held item to the box (a second tap on its cell, or Escape). */
export function drop(state: Ch1State): Ch1Step {
  if (state.held === null) return none(state);
  return { state: { ...state, held: null }, event: { type: 'returned', item: state.held } };
}

/** A tap on the 3D tree (or next to it), classified by the scene's raycast. */
export function tapTree(state: Ch1State, tap: TreeTap): Ch1Step {
  if (isDone(state)) return none(state);
  const { held } = state;
  const pulse = easing(state) === 'pulse';

  if (held === null) {
    // Nothing in hand: only the tip reacts (the star, early or not).
    if (tap.zone !== 'top') return none(state);
    return starUnlocked(state) ? placeStar(state) : tooEarly(state);
  }

  if (held === 'star') {
    if (tap.zone === 'top' || (tap.zone === 'body' && pulse)) return placeStar(state);
    return miss(state);
  }

  if (tap.zone === 'outside') return miss(state);
  const slot = nearestFree(state, tap.distances, pulse ? Infinity : SNAP_RADIUS);
  // The top is the star's: with an ornament in hand it is a miss (easing counts it),
  // but the chip explains why.
  if (tap.zone === 'top' && !pulse) return topMiss(state);
  if (slot === null) return miss(state);
  return place(state, slot);
}

/** A slot button (keyboard, or a tap right on a projected slot): places the held ornament there. */
export function placeAt(state: Ch1State, slot: number): Ch1Step {
  const { held } = state;
  if (isDone(state) || held === null || held === 'star') return none(state);
  if (slot < 0 || slot >= SLOT_COUNT || state.slots[slot] !== null) return none(state);
  return place(state, slot);
}

/** The tip button: places the star once it is unlocked, else the "too early" hint. */
export function tapTip(state: Ch1State): Ch1Step {
  return tapTree(state, { zone: 'top', distances: [] });
}

/** After the "done" line: Kuba asks for the photo. */
export function promptPolaroid(state: Ch1State): Ch1State {
  return isDone(state) && state.line === 'done' ? { ...state, line: 'polaroidPrompt' } : state;
}

function nearestFree(state: Ch1State, distances: readonly number[], radius: number): number | null {
  let best: number | null = null;
  let bestDistance = radius;
  state.slots.forEach((s, i) => {
    const d = distances[i];
    if (s !== null || d === undefined || !Number.isFinite(d)) return;
    if (d <= bestDistance) {
      best = i;
      bestDistance = d;
    }
  });
  // With "any tap counts", a missing distance must still not block placement.
  if (best === null && radius === Infinity) best = freeSlots(state)[0] ?? null;
  return best;
}

function place(state: Ch1State, slot: number): Ch1Step {
  const ornament = state.held as OrnamentId;
  const slots = state.slots.map((s, i) => (i === slot ? ornament : s));
  const count = slots.filter((s) => s !== null).length;
  let line = state.line;
  if (count === ORNAMENT_COUNT) line = 'starUnlocked';
  else if (count === AFTER_LINE_AT) line = 'after4';
  return {
    state: { ...state, slots, held: null, line, hint: null },
    event: { type: 'placed', slot, ornament },
  };
}

function placeStar(state: Ch1State): Ch1Step {
  return {
    state: { ...state, held: null, starPlaced: true, line: 'done', hint: null },
    event: { type: 'star' },
  };
}

function miss(state: Ch1State): Ch1Step {
  const misses = state.misses + 1;
  const hint: Ch1Hint = misses >= PULSE_AFTER_MISSES ? 'after5Misses' : 'miss';
  return { state: { ...state, misses, hint }, event: { type: 'miss' } };
}

function topMiss(state: Ch1State): Ch1Step {
  const misses = state.misses + 1;
  const hint: Ch1Hint = misses >= PULSE_AFTER_MISSES ? 'after5Misses' : 'starTooEarly';
  return { state: { ...state, misses, hint }, event: { type: 'starTooEarly' } };
}

function tooEarly(state: Ch1State): Ch1Step {
  return { state: { ...state, hint: 'starTooEarly' }, event: { type: 'starTooEarly' } };
}
