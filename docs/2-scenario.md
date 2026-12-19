# Scénář: Štědrý den

> **Status: approved (2026-12-12).** Structure, mechanics and Czech texts are final. The **placeholders** (below) are still open: the author fills them in before 22 Dec.
> Structure and rules are in English; player-facing texts are in **Czech** (final wording).

## Story in one paragraph

She spends one Štědrý den, from morning to night, in a cozy Prague flat with the NPC (the author, see `docs/3-npc.md`) as her companion:

1. In the morning they decorate the tree.
2. In the afternoon they walk through snowy Old Town Prague to fetch the Betlémské světlo from Betlémská kaple.
3. In the evening they set the table for dinner and cut the apple.
4. At night Ježíšek comes, and there are three gifts under the tree. The last one is an envelope with the album of the day and a letter. The letter holds the link to her new website.

## Global rules

- **View:** 3D first person, cozy low-poly (see `docs/1-style.md`).
- **Controls:** tap-to-move. She drags to look around and taps glowing hotspots. There is no joystick.
- **Keyboard:** every gesture has a keyboard equivalent:
  - hotspots and items are focusable, and `Enter` activates them;
  - holding `Space` = holding `Chránit plamen`;
  - `Enter` on the focused apple or gift paper = the swipe.
- **Day timeline** (HUD, top): `ráno · odpoledne · večer · noc`. The current part is highlighted.
- **Dialogue:** an NPC line stays in the speech bubble until the next line replaces it. It never needs a tap to continue, so it can never block play.
- **Chapter transition:** a fade to a title card with the chapter title, and the timeline advances.
- **Polaroid** at the end of chapters 1–3:
  - she taps the camera button in the HUD, which pulses and plays a flash;
  - the current 3D frame is saved into the album of the day;
  - taking the photo is the only way forward, and it cannot fail;
  - one extra polaroid of the tree under the lights is taken automatically at the start of chapter 4.
- **No failing:**
  - A miss only shows a hint.
  - After **3 misses** the tolerance widens. After **5**, the hint says exactly what to do.
  - The reward must always be reachable.
- **No-softlock fallbacks:**
  - If WebGL is unavailable or the 3D fails to load, a 2D screen offers a button that opens the letter.
  - If a polaroid capture fails, a placeholder polaroid is used instead.
- **Save:**
  - Progress is saved to `localStorage` after every chapter, after 3a, and after every opened gift.
  - The 4 polaroids are saved with the progress as small square JPEGs.
  - A refresh resumes at the start of the current chapter (or at the apple, once 3a is done).
  - Once the letter has been read, opening the game goes straight to the letter.
- **Menu** (top right):
  - `Zvuk: zapnuto / vypnuto`;
  - `Začít znovu`, which asks to confirm: `Opravdu začít celý den znovu?` with the buttons `Ano` / `Ne`. This is the full wipe, the letter included.

## Placeholders (the author fills these in)

Fill them in `src/app/shared/personal-texts.ts` (except `REWARD_URL`, which stays in `config.ts`).

| Key           | What                                                                                                  |
| ------------- | ----------------------------------------------------------------------------------------------------- |
| `{JMÉNO}`     | Her name or nickname, in the **vocative** (used in `Dobré ráno, {JMÉNO}!` and `Milá {JMÉNO},`)        |
| `{NPC_JMÉNO}` | The author's name in the speech bubble: **`Kuba`** (settled, see `docs/3-npc.md`)                     |
| `{DÁREK_1}`   | Gift 1: what it is (a drawn voucher: label, title, small print; no image file) and a line for the NPC |
| `{DÁREK_2}`   | Gift 2: same                                                                                          |
| `{VZKAZ}`     | The personal letter text (any length, ideally 4–10 sentences)                                         |
| `{PODPIS}`    | Signature under the letter                                                                            |
| `REWARD_URL`  | The link to her website (`src/app/shared/config.ts`)                                                  |

---

## 0. Intro (2D screen)

- **Background:**
  - a frosted window with snow falling;
  - a faint silhouette of Prague roofs.
- **Texts:**
  - Title: `Dobré ráno, {JMÉNO}!`
  - Subtitle: `Dnes je Štědrý den. Čeká nás spousta práce… a pár překvapení.`
  - Button: `Začít den`
  - Small text: `Tip: hra má zvuk. Ztlumit ho můžeš kdykoli vpravo nahoře.`
  - Only once the letter has been read: a small link `Přečíst dopis`, which opens the letter.
- **Start:** tapping the button starts the audio and the 3D loading.
- **Loading screen:** `Zapalujeme svíčky…`, with a small animated candle.
- **3D unavailable** (see the fallbacks): `Tohle zařízení si s 3D neporadí. Dopis si ale přečíst můžeš.` with the button `Otevřít dopis`.

## 1. Ráno – Stromek

- **Scene:** the Prague flat, morning light through the tall windows.
  - The tree stands bare in its stand.
  - A box of ornaments sits next to it.
  - The NPC stands by the tree holding the box.
- **Mechanic:**
  1. She taps an ornament in the box, and it "sticks" to the cursor or finger.
  2. She taps a spot on the tree, and the ornament snaps to the nearest free branch slot. The tree has **12 slots**, so she chooses where the 8 ornaments go.
  3. After **8 ornaments** the **star** lights up in the box. She places it on the top: she taps the tip, and any tap on the upper third of the tree counts.
- **Ornaments:** baubles (red, gold), a gingerbread heart, a straw star, a glass bird, a candy cane, a pine cone, a small bell.
- **Success:** the star is on the top. The lights come on, and the NPC is happy.
- **Easing:**
  - Tapping outside the tree 3 times highlights the free slots.
  - After 5 misses the free slots pulse, the exact hint shows, and a tap anywhere on the tree counts.
  - A tap on the top before 8 ornaments shows a hint.

| Moment                         | Text                                                  |
| ------------------------------ | ----------------------------------------------------- |
| Chapter title                  | `Ráno · Zdobíme stromek`                              |
| NPC on arrival                 | `Dobré ráno! Pomůžeš mi nazdobit stromek?`            |
| Instruction                    | `Vezmi ozdobu z krabice a pověs ji na stromek.`       |
| After 4 ornaments              | `To vypadá krásně. Ještě pár!`                        |
| Star unlocked                  | `A teď to nejdůležitější – hvězda na špičku.`         |
| Star tapped too early          | `Hvězda přijde až nakonec. Ještě pár ozdob!`          |
| Miss (tapped outside the tree) | `Kousek vedle – zkus to přímo na větvičku.`           |
| After 5 misses                 | `Klepni na jedno ze zlatě svítících míst na stromku.` |
| Done                           | `Je nádherný. Nejhezčí, jaký jsme kdy měli.`          |
| Polaroid prompt                | `Tohle si musíš vyfotit!`                             |
| Polaroid caption               | `Ráno · náš stromek`                                  |

## 2. Odpoledne – Betlémské světlo

- **Scene:** Prague Old Town, a snowy late afternoon.
  - Gas lamps are coming on, the facades are pastel, the cobbles are under snow.
  - Christmas stalls stand around, with the Týn towers in the background and the Castle silhouette in the distance.
- **Route** (tap-to-move waypoints, with the NPC walking beside her):
  1. **Betlémská kaple:** she taps the lantern held by a volunteer to light hers.
  2. **Street with gas lamps:** the first gust of wind.
  3. **Small square with stalls:** a tram rings past, and the second gust comes.
  4. **Corner by the Týn towers:** the third gust.
  5. **Front door of the činžák:** the walk home ends.
  6. **Home, the flat:** she taps the candle on the **příborník** (sideboard) to light it from the lantern.
- **Flow:**
  - She taps the next glowing waypoint, and the camera glides there.
  - At waypoints 2, 3 and 4 the gust comes while she stands still. The next hotspot appears only after the gust.
  - The tram is only a passing effect: it rings past on the square with the NPC line. She does nothing.
- **Wind mechanic:**
  - Each gust is announced about 1.5 s ahead: snow starts blowing sideways, the wind sound rises, and the button `Chránit plamen` pulses.
  - She must **hold** the button (or `Space`) for the whole gust (about 2 s).
  - Not holding makes the flame flicker and costs 1 of 3 lives, shown as small flames in the HUD.
  - **Losing all 3 lives:**
    - the NPC relights her lantern from their own;
    - the lives refill;
    - she repeats only the current gust.
  - This never sends her back further.
- **Easing:** after 3 lost lives in total, the gusts get shorter and the warning longer.
- **Success:** the candle on the příborník at home is lit.

| Moment           | Text                                                                     |
| ---------------- | ------------------------------------------------------------------------ |
| Chapter title    | `Odpoledne · Pro Betlémské světlo`                                       |
| NPC at the start | `Oblékni se, jdeme pro Betlémské světlo. Do Betlémské kaple, kde jinde!` |
| At the chapel    | `Klepni na lucernu a zapal si plamínek.`                                 |
| Light taken      | `Máme ho! Teď ho hlavně doneseme domů.`                                  |
| At a waypoint    | `Klepni na zářící místo a jdeme dál.`                                    |
| Gust warning     | `Fouká vítr! Drž „Chránit plamen“.`                                      |
| Desktop hint     | `Drž tlačítko nebo mezerník.`                                            |
| Gust survived    | `Uf, ustál to.`                                                          |
| Lost a life      | `Plamínek se zachvěl… opatrně!`                                          |
| All lives lost   | `Nevadí, zapálím ti ho od svého. Jdeme dál.`                             |
| Tram             | `Pozor, tramvaj!`                                                        |
| Front door       | `Jsme doma. Ještě zapálit svíčku na příborníku.`                         |
| Done             | `Teď už je to opravdu Štědrý den.`                                       |
| Polaroid prompt  | `Vyfoť si tu svíčku, než se setmí.`                                      |
| Polaroid caption | `Odpoledne · světlo z Betléma`                                           |

## 3. Večer – Večeře

- **Scene:** the Prague flat in the evening. The windows are dark blue with city lights, and the tree is lit.
  - An empty dining table.
  - A příborník (sideboard) with items on it, the lit candle among them.
  - The NPC is at the table.

### 3a. Prostírání

- **Mechanic:**
  1. She taps an item on the příborník.
  2. She taps the glowing spot on the table. While she holds an item, only that item's own spot glows.
  - Items can be placed in any order.
- **Correct items** (checklist in the HUD). Each is a set for two, her and the NPC, so one placement sets both places:
  - plates (`talíře`);
  - cutlery (`příbory`);
  - wine glasses (`skleničky`);
  - the candle (lit in chapter 2, it moves from the příborník to the middle of the table);
  - a **fish scale under her plate**;
  - an **extra plate for the unexpected guest**.
- **Wrong items** bounce back with a friendly line: a rubber duck, a TV remote, a cat-shaped slipper.
- **Easing:** after 3 wrong items, the correct ones glow on the příborník.

| Moment              | Text                                               |
| ------------------- | -------------------------------------------------- |
| Chapter title       | `Večer · Štědrovečerní večeře`                     |
| NPC                 | `Prostřeme spolu stůl? Ať je všechno, jak má být.` |
| Instruction         | `Vezmi věc z příborníku a polož ji na stůl.`       |
| Other correct item  | `Přesně tak.`                                      |
| Fish scale placed   | `Šupina pod talíř – ať se drží peníze.`            |
| Extra plate placed  | `A jeden talíř navíc, kdyby přišel nečekaný host.` |
| Duck (wrong)        | `Kachničku si necháme na vanu.`                    |
| Remote (wrong)      | `Pohádky počkají až po večeři.`                    |
| Slipper (wrong)     | `Bačkora na stole? To snad ne!`                    |
| After 3 wrong items | `Správné věci teď svítí.`                          |
| Table done          | `Krása. Ještě jedna tradice…`                      |

### 3b. Jablíčko

- **Scene:** a close-up of an apple on a board, with a knife.
- **Mechanic:** a **horizontal swipe** across the apple (angle within about 30° of horizontal). From the keyboard, `Enter` on the focused apple cuts it.
- **Success:** the apple splits, and there is always a **star** inside.
- **Miss** (too vertical): the hint shows. Easing widens the angle to 60°, and after 5 misses anything counts.

| Moment           | Text                                        |
| ---------------- | ------------------------------------------- |
| NPC              | `Rozkrojíš jablíčko? Uvidíme, co nás čeká.` |
| Instruction      | `Přejeď prstem napříč jablíčkem.`           |
| Miss             | `Napříč! Jako když kreslíš obzor.`          |
| After 5 misses   | `Stačí přejet kamkoli přes jablíčko.`       |
| Star             | `Hvězdička! Celý rok zdraví a štěstí.`      |
| Polaroid prompt  | `Tohle musí do alba.`                       |
| Polaroid caption | `Večer · hvězdička pro štěstí`              |

## 4. Noc – Dárky

- **Scene:** the Prague flat at night, lit only by the tree lights and the candle. Snow falls outside.
- **Start:**
  - a **little bell** rings;
  - an automatic polaroid of the tree with the gifts is taken (caption `Noc · Ježíšek tu byl`);
  - three wrapped gifts sit under the tree.
- **Mechanic** (one gift after another, in order):
  1. She taps the gift, and the camera glides to it.
  2. She taps the **bow** to untie it.
  3. She **swipes** across the paper to tear it off (the instruction shows once the bow is untied).
  4. She sees what is inside.
- **Gift 1 and 2:**
  - the content is `{DÁREK_1}` and `{DÁREK_2}`;
  - each is shown as a voucher card with drawn artwork and text;
  - each gets its own NPC line.
- **Gift 3 (the envelope):**
  - opening it starts the **album of the day**: the 4 polaroids flip past one by one, about 2.5 s each, or she can tap to skip;
  - after the last polaroid the **letter** opens.
- **Easing:**
  - If she swipes before untying the bow, a hint shows.
  - A swipe in any direction counts.

| Moment         | Text                                           |
| -------------- | ---------------------------------------------- |
| Chapter title  | `Noc · Dárky`                                  |
| Bell           | `Cink cink…`                                   |
| NPC            | `Slyšelas to? Ježíšek byl tady!`               |
| Instruction    | `Klepni na dárek a rozbal ho.`                 |
| Bow first      | `Nejdřív rozvázat mašli.`                      |
| Tear the paper | `A teď roztrhni papír – přejeď po něm prstem.` |
| After gift 1   | _(line from `{DÁREK_1}`)_                      |
| After gift 2   | _(line from `{DÁREK_2}`)_                      |
| Envelope       | `A poslední je obálka. Ta je jen pro tebe.`    |
| Album title    | `Náš Štědrý den`                               |
| Album skip     | `Klepnutím přeskočíš`                          |

## 5. Dopis (2D, the reward)

- **Look:** paper with a deckled edge and a small wax seal, in a handwriting-style font, over the dimmed 3D scene.
- **Content:**
  - `Milá {JMÉNO},`
  - `{VZKAZ}`
  - `{PODPIS}`
  - Button: `Otevřít tvůj web →`. It opens `REWARD_URL` in a new tab.
  - Small link: `Projít den znovu`. It starts a fresh day from the intro with a new album. The letter stays unlocked and reachable through `Přečíst dopis` on the intro.
- **Effect:** a gentle snow burst plays when the letter opens. Under reduced motion it is a still image.
- **Return:** if she comes back after reading it, the game goes straight to the letter.

## HUD and accessibility texts

| Where                | Text      |
| -------------------- | --------- |
| Camera button (aria) | `Vyfotit` |

## Paths with no dead end

- Intro → 1 → 2 → 3a → 3b → 4 (gifts 1, 2, 3) → album → letter.
- Every step has an easing that ends in automatic success, at the latest after 5 misses.
- A refresh anywhere resumes at the start of the current chapter (or at the apple after 3a), or at the letter once it has been read.
- Without WebGL, the intro offers the letter directly.
- `Projít den znovu` never locks the letter again; only the confirmed `Začít znovu` does.

## Cut-lines (if time runs short)

**Checkpoint:** if chapter 2 is not playable by **18 Dec 2026**, apply cuts 1–4. Cut in this order:

1. **NPC body:** the NPC has no 3D body and appears only as the avatar in the speech bubble. In chapter 2 the relight is shown through the line and the refilled lives.
2. **Tram:** reduced to its sound and line.
3. **Castle:** the silhouette on the skyline is dropped.
4. **Walk:** shrinks to 3 waypoints (Betlémská kaple, the square with the Týn towers, the front door) with 2 gusts.
5. **Close-ups:** the apple and the gift unwrapping become 2D overlays on the dimmed 3D scene.
6. **Audio:** only the shutter and the little bell.

The reward path (intro → … → letter) is never cut.
