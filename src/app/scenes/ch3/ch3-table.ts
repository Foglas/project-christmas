// Chapter 3a: set the table. Pure state machine, no Three.js, no Angular.
// The component feeds it taps on the příborník items and the table spots.

/** The six things that belong on the table (the HUD checklist, in its order). */
export const CORRECT_ITEMS = [
  'plates',
  'cutlery',
  'glasses',
  'candle',
  'fishScale',
  'extraPlate',
] as const;
export type CorrectItem = (typeof CORRECT_ITEMS)[number];

/** The three that don't: they hop in place with Kuba's line. */
export const WRONG_ITEMS = ['duck', 'remote', 'slipper'] as const;
export type WrongItem = (typeof WRONG_ITEMS)[number];

export type TableItem = CorrectItem | WrongItem;

/**
 * Příborník order (keyboard Tab order): 5 on the top, then 4 on the open shelf
 * (docs/design.md, "Večer (3a)").
 */
export const SIDEBOARD_TOP: readonly TableItem[] = [
  'plates',
  'cutlery',
  'candle',
  'glasses',
  'duck',
];
export const SIDEBOARD_SHELF: readonly TableItem[] = [
  'extraPlate',
  'fishScale',
  'remote',
  'slipper',
];
export const SIDEBOARD_ITEMS: readonly TableItem[] = [...SIDEBOARD_TOP, ...SIDEBOARD_SHELF];

/** Wrong taps (in total) before the correct items glow on the příborník. */
export const GLOW_AFTER_WRONG = 3;

/** Kuba's lines (speech bubble), keys of TEXTS.ch3a. */
export type Ch3aLine =
  'npc' | 'correct' | 'fishScale' | 'extraPlate' | 'duck' | 'remote' | 'slipper' | 'tableDone';
/** Hints (hint chip), keys of TEXTS.ch3a. */
export type Ch3aHint = 'instruction' | 'after3Wrong';

export interface Ch3TableState {
  /** Placed items, in the order she placed them. */
  readonly placed: readonly CorrectItem[];
  /** The item in her hand, if any. */
  readonly held: CorrectItem | null;
  /** Wrong items tapped so far. Never resets, so the easing only grows. */
  readonly wrong: number;
  readonly line: Ch3aLine;
  readonly hint: Ch3aHint | null;
}

/** What a step did, so the scene can animate it. */
export type Ch3TableEvent =
  | { type: 'none' }
  | { type: 'picked'; item: CorrectItem; returned: CorrectItem | null }
  | { type: 'returned'; item: CorrectItem }
  | { type: 'placed'; item: CorrectItem }
  | { type: 'bounced'; item: WrongItem }
  | { type: 'done'; item: CorrectItem };

export interface Ch3TableStep {
  readonly state: Ch3TableState;
  readonly event: Ch3TableEvent;
}

export function isCorrect(item: TableItem): item is CorrectItem {
  return (CORRECT_ITEMS as readonly string[]).includes(item);
}

export function initialState(): Ch3TableState {
  return { placed: [], held: null, wrong: 0, line: 'npc', hint: 'instruction' };
}

export function isPlaced(state: Ch3TableState, item: TableItem): boolean {
  return isCorrect(item) && state.placed.includes(item);
}

export function isDone(state: Ch3TableState): boolean {
  return state.placed.length === CORRECT_ITEMS.length;
}

/** The correct items still on the příborník. */
export function remaining(state: Ch3TableState): CorrectItem[] {
  return CORRECT_ITEMS.filter((i) => !state.placed.includes(i));
}

/** After 3 wrong taps the correct items glow on the příborník. */
export function glowing(state: Ch3TableState): boolean {
  return state.wrong >= GLOW_AFTER_WRONG && !isDone(state);
}

const none = (state: Ch3TableState): Ch3TableStep => ({ state, event: { type: 'none' } });

/**
 * A tap on an item on the příborník. A correct one is picked up (tapping the held
 * one again puts it back; another one swaps). A wrong one is never picked up: it
 * hops in place and Kuba says its line; whatever she holds stays in her hand.
 */
export function tapItem(state: Ch3TableState, item: TableItem): Ch3TableStep {
  if (isDone(state) || isPlaced(state, item)) return none(state);
  if (!isCorrect(item)) {
    const wrong = state.wrong + 1;
    const hint: Ch3aHint | null =
      wrong >= GLOW_AFTER_WRONG ? 'after3Wrong' : state.hint === 'instruction' ? null : state.hint;
    return { state: { ...state, wrong, line: item, hint }, event: { type: 'bounced', item } };
  }
  if (state.held === item) return drop(state);
  return {
    state: { ...state, held: item },
    event: { type: 'picked', item, returned: state.held },
  };
}

/** Puts the held item back on the příborník (a second tap on it, or Escape). */
export function drop(state: Ch3TableState): Ch3TableStep {
  if (state.held === null) return none(state);
  return { state: { ...state, held: null }, event: { type: 'returned', item: state.held } };
}

/**
 * A tap on a table spot. Only the held item's own spot counts (and only that one
 * is shown); anything else changes nothing, so she keeps holding.
 */
export function tapSpot(state: Ch3TableState, spot: CorrectItem): Ch3TableStep {
  const item = state.held;
  if (item === null || item !== spot || isDone(state)) return none(state);
  const placed = [...state.placed, item];
  const done = placed.length === CORRECT_ITEMS.length;
  const line: Ch3aLine = done
    ? 'tableDone'
    : item === 'fishScale' || item === 'extraPlate'
      ? item
      : 'correct';
  // The instruction has done its job once something is on the table; the gold
  // "correct items glow" hint stays while they glow.
  const hint = done ? null : state.hint === 'instruction' ? null : state.hint;
  return {
    state: { ...state, placed, held: null, line, hint },
    event: done ? { type: 'done', item } : { type: 'placed', item },
  };
}
