// ============================================================================
// PERSONAL TEXTS: the author fills these in before 22 Dec 2026.
// ============================================================================
//
// How to fill in:
// - Replace each `{…}` value with the real Czech text. Keep the quotes.
// - Use proper Czech diacritics and typography: `…` (not "..."), `–` (not "-"),
//   „uvozovky“ (not "quotes").
// - A value still in `{…}` shows up in the game as-is, so nothing is missing silently.
//
// Not here:
// - The website link is `REWARD_URL` in `src/app/shared/config.ts` (the only place it may live).
// - Kuba's name (`NPC_JMENO`) and all other game texts are in `src/app/shared/texts.ts`.

/**
 * Her name or nickname in the VOCATIVE (5th case).
 * Shown in: `Dobré ráno, {JMÉNO}!` (intro) and `Milá {JMÉNO},` (letter).
 */
export const JMENO = '{JMÉNO}';

export interface Gift {
  /** What it is, shown on the gift card under the image. One short sentence. */
  readonly text: string;
  /** Kuba's speech-bubble line after she unwraps it. One short sentence. */
  readonly npcLine: string;
  /** Image path inside `public/`: WebP, at most 800 px on the longer side. */
  readonly image: string;
  /** Describes the image for screen readers, e.g. "Kožená brašna na foťák". */
  readonly imageAlt: string;
}

/** Gift 1 (chapter 4, first box under the tree). */
export const DAREK_1: Gift = {
  text: '{DÁREK_1}',
  npcLine: '{DÁREK_1: věta pro Kubu}',
  image: 'gifts/darek-1.webp',
  imageAlt: '{DÁREK_1: popis obrázku}',
};

/** Gift 2 (chapter 4, second box under the tree). */
export const DAREK_2: Gift = {
  text: '{DÁREK_2}',
  npcLine: '{DÁREK_2: věta pro Kubu}',
  image: 'gifts/darek-2.webp',
  imageAlt: '{DÁREK_2: popis obrázku}',
};

/**
 * The personal letter (the reward screen), between `Milá {JMÉNO},` and the signature.
 * Any length, ideally 4–10 sentences. Separate paragraphs with an empty line.
 */
export const VZKAZ = `
{VZKAZ: první odstavec}

{VZKAZ: druhý odstavec}
`;

/** Signature under the letter, e.g. "Tvůj Kuba". */
export const PODPIS = '{PODPIS}';
