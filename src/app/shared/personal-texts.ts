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

/**
 * A gift under the tree, shown as a drawn voucher (no image file): a paper block with the
 * artwork, the label and the title, and a perforated stub with two lines of small print.
 */
export interface Gift {
  /** Which voucher artwork is drawn: a film strip with hearts, or a clapperboard and reel. */
  readonly kind: 'hugs' | 'cinema';
  /** Small uppercase label on the voucher, e.g. "Poukaz № 0001". */
  readonly label: string;
  /** The full title in one string (what the voucher is). Must equal `titleLines` joined by a space. */
  readonly title: string;
  /**
   * The title as drawn, in two lines. `hugs`: [big berry number, line under it];
   * `cinema`: [ink line, berry line under it].
   */
  readonly titleLines: readonly [string, string];
  /** The stub: [primary line (larger), secondary line (smaller)]. */
  readonly smallPrint: readonly [string, string];
  /** Kuba's speech-bubble line after she unwraps it. One short sentence. */
  readonly npcLine: string;
  /** Describes the drawn artwork for screen readers. */
  readonly imageAlt: string;
}

/** Gift 1 (chapter 4, first box under the tree). */
export const DAREK_1: Gift = {
  kind: 'hugs',
  label: 'Poukaz № 0001',
  title: '10\u00a0000 objetí zdarma',
  titleLines: ['10\u00a0000', 'objetí zdarma'],
  smallPrint: ['Platnost: navždy', 'Nevyčerpatelné · lze uplatnit opakovaně'],
  npcLine: 'Uplatnit můžeš kdykoli, i hned teď.',
  imageAlt: 'Filmový pás se srdíčky',
};

/** Gift 2 (chapter 4, second box under the tree). */
export const DAREK_2: Gift = {
  kind: 'cinema',
  label: 'Vstupenka pro 2',
  title: 'Poukázka do kina dle výběru',
  titleLines: ['Poukázka do kina', 'dle výběru'],
  smallPrint: ['Film, kino i čas dle tvého výběru', 'Platnost: kdykoli v roce 2027'],
  npcLine: 'Film vybíráš ty, popcorn platím já.',
  imageAlt: 'Filmová klapka a cívka',
};

/**
 * The personal letter (the reward screen), between `Milá {JMÉNO},` and the signature.
 * Any length, ideally 4–10 sentences. Separate paragraphs with an empty line.
 */
export const VZKAZ = `
Dnes jsou to naše druhé společné Vánoce a já si neskutečně vážím toho, že je můžu strávit právě s tebou. To, že budeme letos každý na Vánoce doma, mě přivedlo k nápadu vytvořit tuhle minihru. Chtěl jsem v ní zachytit náš běžný Štědrý den a alespoň takhle ho prožít společně, i když tentokrát nebudeme vedle sebe.

Chci ti říct, že jsi pro mě každý den obrovskou oporou a někdy ani nevím, jak bych to bez tebe zvládal. Vím, že to není vždycky jednoduché ani pro tebe, a o to víc ti chci říct jedno velké **DĚKUJU**.

Jsi strašně skvělá holka a já mám obrovské štěstí, že tě mám právě já. Přeju ti ty nejkrásnější a nejpohodovější svátky plné odpočinku, pohádek a všeho, co ti udělá radost. Jsi moje zlato, které naprosto zbožňuju.

Ať už přijdu s čímkoliv, i když si kolikrát sám říkám, že už je to fakt moc, ty vždycky přijdeš s odpovědí ve stylu: „Tak pojď, jen do toho!“ Ať je ten nápad sebevíc bláznivý. A víš co? Uvědomuju si, jak nádherné to vlastně je. Nedělat si pořád starosti s tím, co bude, ale jednoduše žít, zkoušet nové věci a užívat si všechno, co nám život přináší.

Naučila jsi mě spoustu věcí a jednou z těch nejkrásnějších je, že vedle tebe můžu úplně vypnout, na nic si nehrát a být prostě sám sebou. A toho si vážím víc, než dokážu popsat.

I když se občas dokážeme na bytě navzájem přivádět k šílenství, stejně se k sobě každý večer zase najdeme. A já v tobě cítím takovou jistotu, jakou jsem snad nikdy v ničem jiném neměl.

Slibuju ti, že tu pro tebe budu každý den. Že budu každý den stát při tobě, podporovat tě a dělat všechno pro to, abychom byli šťastní. Protože jsme v tom spolu. **MY DVA. A já bych to tak nechtěl s nikým jiným.**

Užij si ty nejkrásnější Vánoce, moje lásko. Miluju tě! 🫶🏻

A asi si říkáš, co je tady ten poslední dárek. Tak šup, klikni na něj. 🥰
`;

/** Signature under the letter, e.g. "Tvůj Kuba". */
export const PODPIS = 'Tvůj Kuba';
