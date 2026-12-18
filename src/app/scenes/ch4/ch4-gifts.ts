// Chapter 4: the gifts under the tree. Pure state and swipe check, no Three.js, no Angular.
import { GIFT_COUNT } from '../../game/game-state.service';
import { MIN_SWIPE_PX, Point, strokeLength } from '../ch3/ch3-apple';

export { MIN_SWIPE_PX };
export type { Point };

/** The paper of the gift in the close-up: its box on screen, CSS px. */
export interface PaperRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The envelope is the last gift (0-based index). */
export const ENVELOPE = GIFT_COUNT - 1;
/** A stroke that passes this close to the paper still counts as over it (CSS px). */
export const PAPER_SLACK = 24;

/**
 * - `bell`: the little bell and the automatic photo (skipped on a resume).
 * - `choose`: under the tree, the next gift glows.
 * - `bow`: the close-up, the bow glows.
 * - `paper`: the bow is untied, a swipe (or Enter) tears the paper.
 * - `reveal`: the gift card (gifts 1 and 2) or the envelope opening (gift 3).
 * - `done`: the envelope is open; the album takes over.
 */
export type Ch4Phase = 'bell' | 'choose' | 'bow' | 'paper' | 'reveal' | 'done';

/** Kuba's lines: keys of TEXTS.ch4, or `giftN` = GIFTS[N - 1].npcLine. */
export type Ch4Line = 'npc' | 'envelope' | 'gift1' | 'gift2';
/** Hints, keys of TEXTS.ch4. */
export type Ch4Hint = 'instruction' | 'bowFirst' | 'tearPaper';

export interface Ch4GiftsState {
  readonly phase: Ch4Phase;
  /** The gift being opened, or the next one to open (0-based). */
  readonly gift: number;
  readonly line: Ch4Line;
  readonly hint: Ch4Hint | null;
}

/**
 * - `glide`: the camera moves to the gift.
 * - `bowFirst`: a swipe (or Enter) before the bow is untied: only the hint shows.
 * - `untie`: the bow comes undone and the ribbon falls.
 * - `tear`: the paper tears; the gift is revealed.
 * - `back`: from the card back under the tree, to the next gift.
 */
export type Ch4Event = 'none' | 'glide' | 'bowFirst' | 'untie' | 'tear' | 'back';

export interface Ch4Step {
  readonly state: Ch4GiftsState;
  readonly event: Ch4Event;
}

const none = (state: Ch4GiftsState): Ch4Step => ({ state, event: 'none' });

/** Under the tree at gift `gift`, its own line (the envelope has one). */
function underTree(gift: number, line: Ch4Line): Ch4GiftsState {
  if (gift >= GIFT_COUNT) return { phase: 'done', gift: ENVELOPE, line: 'envelope', hint: null };
  return {
    phase: 'choose',
    gift,
    line: gift === ENVELOPE ? 'envelope' : line,
    hint: 'instruction',
  };
}

/**
 * The chapter's start. `giftsOpened` comes from the save, so a refresh resumes under
 * the tree at the next unopened gift. `bell`: the bell and the photo come first
 * (only when the chapter's polaroid has not been taken yet).
 */
export function initialState(giftsOpened: number, bell: boolean): Ch4GiftsState {
  const gift = Math.min(Math.max(Math.trunc(giftsOpened) || 0, 0), GIFT_COUNT);
  if (bell && gift < GIFT_COUNT) return { phase: 'bell', gift, line: 'npc', hint: null };
  return underTree(gift, 'npc');
}

/** After the bell and the photo: Kuba speaks and the first gift glows. */
export function bellDone(state: Ch4GiftsState): Ch4GiftsState {
  return state.phase === 'bell' ? underTree(state.gift, 'npc') : state;
}

/** A tap on a gift. Only the glowing one (the next in order) opens. */
export function tapGift(state: Ch4GiftsState, index: number): Ch4Step {
  if (state.phase !== 'choose' || index !== state.gift) return none(state);
  return { state: { ...state, phase: 'bow' }, event: 'glide' };
}

/** A tap (or Enter) on the glowing bow unties it; the tear instruction shows. */
export function tapBow(state: Ch4GiftsState): Ch4Step {
  if (state.phase !== 'bow') return none(state);
  return { state: { ...state, phase: 'paper', hint: 'tearPaper' }, event: 'untie' };
}

/** True when some part of the stroke passes over the paper (with `PAPER_SLACK`). */
export function crossesPaper(stroke: readonly Point[], paper: PaperRect): boolean {
  const left = paper.x - PAPER_SLACK;
  const top = paper.y - PAPER_SLACK;
  const right = paper.x + paper.width + PAPER_SLACK;
  const bottom = paper.y + paper.height + PAPER_SLACK;
  const inside = (p: Point) => p.x >= left && p.x <= right && p.y >= top && p.y <= bottom;
  if (stroke.length === 1) return inside(stroke[0]);
  for (let i = 1; i < stroke.length; i++) {
    const a = stroke[i - 1];
    const b = stroke[i];
    // Walk the segment in small steps: simple, and exact enough for a finger.
    const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 4));
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      if (inside({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })) return true;
    }
  }
  return false;
}

/**
 * A finished stroke. Any direction counts once it is a swipe (at least `MIN_SWIPE_PX`)
 * over the paper. Before the bow is untied it only shows the bow-first hint (not a miss).
 * Shorter strokes are taps and change nothing.
 */
export function swipe(state: Ch4GiftsState, stroke: readonly Point[], paper: PaperRect): Ch4Step {
  if (state.phase !== 'bow' && state.phase !== 'paper') return none(state);
  if (strokeLength(stroke) < MIN_SWIPE_PX || !crossesPaper(stroke, paper)) return none(state);
  return state.phase === 'bow' ? bowFirst(state) : tear(state);
}

/** `Enter` on the focused paper: the same as a swipe over it. */
export function enter(state: Ch4GiftsState): Ch4Step {
  if (state.phase === 'bow') return bowFirst(state);
  if (state.phase === 'paper') return tear(state);
  return none(state);
}

function bowFirst(state: Ch4GiftsState): Ch4Step {
  return { state: { ...state, hint: 'bowFirst' }, event: 'bowFirst' };
}

function tear(state: Ch4GiftsState): Ch4Step {
  const line: Ch4Line = state.gift === 0 ? 'gift1' : state.gift === 1 ? 'gift2' : state.line;
  return { state: { ...state, phase: 'reveal', hint: null, line }, event: 'tear' };
}

/** The arrow on a gift card: back under the tree, the next gift glows. */
export function next(state: Ch4GiftsState): Ch4Step {
  if (state.phase !== 'reveal' || state.gift >= ENVELOPE) return none(state);
  return { state: underTree(state.gift + 1, state.line), event: 'back' };
}

/** The envelope has opened: the chapter is over (the album follows). */
export function finish(state: Ch4GiftsState): Ch4GiftsState {
  return state.phase === 'reveal' && state.gift === ENVELOPE ? { ...state, phase: 'done' } : state;
}
