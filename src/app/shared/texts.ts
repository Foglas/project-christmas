
import {
  DAREK_1,
  DAREK_2,
  VZKAZ,
  PODPIS,
} from './personal-texts';

// Re-export personal content so existing callers can keep importing from texts.
export {
  DAREK_1,
  DAREK_2,
  JMENO,
  PODPIS,
  VZKAZ,
} from './personal-texts';

export type { Gift } from './personal-texts';
import type { Gift } from './personal-texts';

/** The NPC's name in the speech bubble. */
export const NPC_JMENO = 'Kuba';

/** The gifts under the tree. */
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
    timeline: {
      rano: 'ráno',
      odpoledne: 'odpoledne',
      vecer: 'večer',
      noc: 'noc',
    },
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
    volunteerLantern: 'Lucerna dobrovolníka',
    nextStop: 'Další zastávka',
    goHome: 'Vejít domů',
    candle: 'Svíčka na příborníku',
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
    checklistRow: (label: string, done: boolean) =>
      `${label}: ${done ? 'hotovo' : 'chybí'}`,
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
    gifts: ['Dárek 1', 'Dárek 2', 'Dárek 3 – obálka'],
    bow: 'Mašle',
    paper: 'Papír – roztrhnout',
    next: 'Pokračovat',
    progress: (n: number) => `Dárky: ${n} ze 3 rozbaleno`,
  },

  album: {
    title: 'Náš Štědrý den',
    skip: 'Klepnutím přeskočíš',
    next: 'Další fotka',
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
