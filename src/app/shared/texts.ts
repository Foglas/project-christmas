// All player-facing Czech strings, kept in one place for proofreading.
// Source of truth: docs/2-scenario.md (story and lines) and the approved design
// artifacts in docs/design.md (UI labels and aria texts).

import { JMENO, PODPIS, VZKAZ } from './personal-texts';

// Personal placeholders (her name, gifts, letter, signature) live in
// ./personal-texts.ts; re-exported here so callers can keep importing from texts.
export { DAREK_1, DAREK_2, JMENO, PODPIS, VZKAZ } from './personal-texts';
export type { Gift } from './personal-texts';

/** The NPC's name in the speech bubble (settled, see docs/3-npc.md). */
export const NPC_JMENO = 'Kuba';

export interface Gift {
  /** What it is, shown on the gift card. */
  readonly text: string;
  /** The NPC's line after she unwraps it. */
  readonly npcLine: string;
  /** WebP, at most 800 px, in public/gifts/. */
  readonly image: string;
  /** Alt text of the image. */
  readonly imageAlt: string;
}

export const DAREK_1: Gift = {
  text: '{DÁREK_1}',
  npcLine: '{DÁREK_1: věta pro Kubu}',
  image: 'gifts/darek-1.webp',
  imageAlt: '{DÁREK_1}',
};

export const DAREK_2: Gift = {
  text: '{DÁREK_2}',
  npcLine: '{DÁREK_2: věta pro Kubu}',
  image: 'gifts/darek-2.webp',
  imageAlt: '{DÁREK_2}',
};

/** The personal letter. Separate paragraphs with a blank line. */
export const VZKAZ = '{VZKAZ}';

/** Signature under the letter. */
export const PODPIS = '{PODPIS}';

// ============================================================================
// END OF PLACEHOLDERS
// ============================================================================

/** The gifts under the tree with a card (the third one is the envelope). */
export const GIFTS: readonly Gift[] = [DAREK_1, DAREK_2];

export const TEXTS = {
  intro: {
    title: `Dobré ráno, Lei!`,
    subtitle: 'Dnes je Štědrý den. Čeká nás spousta práce… a pár překvapení.',
    start: 'Začít den',
    tip: 'Tip: hra má zvuk. Ztlumit ho můžeš kdykoli vpravo nahoře.',
    readLetter: 'Přečíst dopis',
    loading: 'Zapalujeme svíčky…',
    loadingLabel: 'Načítání',
    no3d: 'Tohle zařízení si s 3D neporadí. Dopis si ale přečíst můžeš.',
    openLetter: 'Otevřít dopis',
  },

  hud: {
    timelineLabel: 'Denní doba',
    timeline: { rano: 'ráno', odpoledne: 'odpoledne', vecer: 'večer', noc: 'noc' },
    menu: 'Menu',
    closeMenu: 'Zavřít menu',
    soundOn: 'Zvuk: zapnuto',
    soundOff: 'Zvuk: vypnuto',
    mute: 'Ztlumit zvuk',
    unmute: 'Zapnout zvuk',
    restart: 'Začít znovu',
    restartConfirm: 'Opravdu začít celý den znovu?',
    yes: 'Ano',
    no: 'Ne',
    camera: 'Vyfotit',
  },

  ch1: {
    title: 'Ráno · Zdobíme stromek',
    npcArrival: 'Dobré ráno! Pomůžeš mi nazdobit stromek?',
    instruction: 'Vezmi ozdobu z krabice a pověs ji na stromek.',
    after4: 'To vypadá krásně. Ještě pár!',
    starUnlocked: 'A teď to nejdůležitější – hvězda na špičku.',
    starTooEarly: 'Hvězda přijde až nakonec. Ještě pár ozdob!',
    miss: 'Kousek vedle – zkus to přímo na větvičku.',
    after5Misses: 'Klepni na jedno ze zlatě svítících míst na stromku.',
    done: 'Je nádherný. Nejhezčí, jaký jsme kdy měli.',
    polaroidPrompt: 'Tohle si musíš vyfotit!',
    polaroidCaption: 'Ráno · náš stromek',
    // Aria labels from the ch1 design artifact (cde61c55-2d88-4133-9760-303850731c5c).
    box: 'Krabice s ozdobami',
    ornaments: {
      red: 'Červená baňka',
      gold: 'Zlatá baňka',
      heart: 'Perníkové srdce',
      straw: 'Slaměná hvězda',
      bird: 'Skleněný ptáček',
      cane: 'Cukrová hůlka',
      cone: 'Šiška',
      bell: 'Zvoneček',
      star: 'Hvězda',
    },
    /** Free slot button, 1-based, e.g. "Místo na stromku 3". */
    slot: (n: number) => `Místo na stromku ${n}`,
    tip: 'Špička stromku',
  },

  ch2: {
    title: 'Odpoledne · Pro Betlémské světlo',
    npcStart: 'Oblékni se, jdeme pro Betlémské světlo. Do Betlémské kaple, kde jinde!',
    atChapel: 'Klepni na lucernu a zapal si plamínek.',
    lightTaken: 'Máme ho! Teď ho hlavně doneseme domů.',
    atWaypoint: 'Klepni na zářící místo a jdeme dál.',
    gustWarning: 'Fouká vítr! Drž „Chránit plamen“.',
    desktopHint: 'Drž tlačítko nebo mezerník.',
    gustSurvived: 'Uf, ustál to.',
    lostLife: 'Plamínek se zachvěl… opatrně!',
    allLivesLost: 'Nevadí, zapálím ti ho od svého. Jdeme dál.',
    tram: 'Pozor, tramvaj!',
    frontDoor: 'Jsme doma. Ještě zapálit svíčku na příborníku.',
    done: 'Teď už je to opravdu Štědrý den.',
    polaroidPrompt: 'Vyfoť si tu svíčku, než se setmí.',
    polaroidCaption: 'Odpoledne · světlo z Betléma',
    protectFlame: 'Chránit plamen',
    // Aria labels from the ch2 design artifact (3c9637ef-33a6-4f1d-8330-c0b093ad038a).
    volunteerLantern: 'Lucerna dobrovolníka',
    nextStop: 'Další zastávka',
    goHome: 'Vejít domů',
    candle: 'Svíčka na příborníku',
    /** The lives HUD, e.g. "Plamínky: 2 ze 3". */
    lives: (n: number) => `Plamínky: ${n} ze 3`,
  },

  ch3a: {
    title: 'Večer · Štědrovečerní večeře',
    npc: 'Prostřeme spolu stůl? Ať je všechno, jak má být.',
    instruction: 'Vezmi věc z příborníku a polož ji na stůl.',
    correct: 'Přesně tak.',
    fishScale: 'Šupina pod talíř – ať se drží peníze.',
    extraPlate: 'A jeden talíř navíc, kdyby přišel nečekaný host.',
    duck: 'Kachničku si necháme na vanu.',
    remote: 'Pohádky počkají až po večeři.',
    slipper: 'Bačkora na stole? To snad ne!',
    after3Wrong: 'Správné věci teď svítí.',
    tableDone: 'Krása. Ještě jedna tradice…',
    checklist: {
      plates: 'talíře',
      cutlery: 'příbory',
      glasses: 'skleničky',
      candle: 'svíčka',
      fishScale: 'šupina',
      extraPlate: 'talíř pro hosta',
    },
    // Aria labels from the ch3 design artifact (f9e63b9d-4876-4006-a1b0-5d956fc2f38f).
    items: {
      plates: 'Talíře',
      cutlery: 'Příbory',
      glasses: 'Skleničky',
      candle: 'Svíčka',
      fishScale: 'Šupina',
      extraPlate: 'Talíř pro hosta',
      duck: 'Gumová kachnička',
      remote: 'Dálkový ovladač',
      slipper: 'Bačkora s kočkou',
    },
    spot: 'Položit na stůl',
    /** A checklist row, e.g. "talíře: hotovo" / "talíře: chybí". */
    checklistRow: (label: string, done: boolean) => `${label}: ${done ? 'hotovo' : 'chybí'}`,
  },

  ch3b: {
    npc: 'Rozkrojíš jablíčko? Uvidíme, co nás čeká.',
    instruction: 'Přejeď prstem napříč jablíčkem.',
    miss: 'Napříč! Jako když kreslíš obzor.',
    after5Misses: 'Stačí přejet kamkoli přes jablíčko.',
    star: 'Hvězdička! Celý rok zdraví a štěstí.',
    polaroidPrompt: 'Tohle musí do alba.',
    polaroidCaption: 'Večer · hvězdička pro štěstí',
    apple: 'Jablíčko',
  },

  ch4: {
    title: 'Noc · Dárky',
    bell: 'Cink cink…',
    npc: 'Slyšelas to? Ježíšek byl tady!',
    instruction: 'Klepni na dárek a rozbal ho.',
    bowFirst: 'Nejdřív rozvázat mašli.',
    tearPaper: 'A teď roztrhni papír – přejeď po něm prstem.',
    envelope: 'A poslední je obálka. Ta je jen pro tebe.',
    polaroidCaption: 'Noc · Ježíšek tu byl',
    // Aria labels and the gift-progress HUD from the ch4 design artifact
    // (aa729df3-12ef-45ba-8df6-cdad3a71e7ba).
    gifts: ['Dárek 1', 'Dárek 2', 'Dárek 3 – obálka'],
    bow: 'Mašle',
    paper: 'Papír – roztrhnout',
    next: 'Pokračovat',
    /** The gift-progress HUD, e.g. "Dárky: 1 ze 3 rozbaleno". */
    progress: (n: number) => `Dárky: ${n} ze 3 rozbaleno`,
  },

  album: {
    title: 'Náš Štědrý den',
    skip: 'Klepnutím přeskočíš',
    next: 'Další fotka',
    /** Progress label, e.g. "Fotka 2 ze 4". */
    progress: (n: number, total: number) => `Fotka ${n} ze ${total}`,
  },

  letter: {
    greeting: `Milá Lei ❤️`,
    body: VZKAZ,
    signature: PODPIS,
    openWebsite: 'Otevřít opravdový dárek →',
    replay: 'Projít den znovu',
  },

  dev: {
    stubBadge: 'Vývojový zástupce kapitoly',
    finish: 'Dokončit',
  },
} as const;
