# Scénář: Štědrý den (DRAFT)

> **Define in this order:** step 2 is chapter 2 (the Prague route); step 3 is the mechanics of chapters 1–4; step 4 is gifts 1 and 2; step 7 is the Czech text tables; step 8 is the placeholders (name, letter, signature, link).

> **Status: DRAFT.** It is waiting for the author's review. Nothing here gets implemented until it is marked `approved`.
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
- **Day timeline** (HUD, top): `ráno · odpoledne · večer · noc`. The current part is highlighted.
- **Polaroid** at the end of chapters 1–3:
  - she taps the camera button in the HUD, which plays a flash;
  - the current 3D frame is saved into the album of the day;
  - one extra polaroid of the tree under the lights is taken automatically at the start of chapter 4.
- **No failing:**
  - A miss only shows a hint.
  - After **3 misses** the tolerance widens. After **5**, the hint says exactly what to do.
  - The reward must always be reachable.
- **Save:**
  - Progress is saved to `localStorage` after every chapter and every opened gift.
  - A refresh resumes at the start of the current chapter.
  - Once the letter has been read, opening the game goes straight to the letter.
- **Menu** (top right):
  - `Zvuk: zapnuto / vypnuto`;
  - `Začít znovu`, which asks to confirm: `Opravdu začít celý den znovu?` with the buttons `Ano` / `Ne`.

## Placeholders (the author fills these in)

| Key | What |
| --- | --- |
| `{JMÉNO}` | Her name or nickname, used in greetings |
| `{DÁREK_1}` | Gift 1: what it is (text and/or image) and a line for the NPC |
| `{DÁREK_2}` | Gift 2: same |
| `{VZKAZ}` | The personal letter text (any length, ideally 4–10 sentences) |
| `{PODPIS}` | Signature under the letter |
| `REWARD_URL` | The link to her website (`src/app/shared/config.ts`) |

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
- **Start:** tapping the button starts the audio and the 3D loading.
- **Loading screen:** `Zapalujeme svíčky…`, with a small animated candle.

## 1. Ráno – Stromek

- **Scene:** the Prague flat, morning light through the tall windows.
  - The tree stands bare in its stand.
  - A box of ornaments sits next to it.
  - The NPC stands by the tree holding the box.
- **Mechanic:**
  1. She taps an ornament in the box, and it "sticks" to the cursor or finger.
  2. She taps a spot on the tree, and the ornament snaps to the nearest free branch slot.
  3. After **8 ornaments** the **star** lights up in the box. She places it on the top: she taps the tip, and any tap on the upper third of the tree counts.
- **Ornaments:** baubles (red, gold), a gingerbread heart, a straw star, a glass bird, a candy cane, a pine cone, a small bell.
- **Success:** the star is on the top. The lights come on, and the NPC is happy.
- **Easing:**
  - Tapping outside the tree 3 times highlights the free slots.
  - A tap on the top before 8 ornaments shows a hint.

| Moment | Text |
| --- | --- |
| Chapter title | `Ráno · Zdobíme stromek` |
| NPC on arrival | `Dobré ráno! Pomůžeš mi nazdobit stromek?` |
| Instruction | `Vezmi ozdobu z krabice a pověs ji na stromek.` |
| After 4 ornaments | `To vypadá krásně. Ještě pár!` |
| Star unlocked | `A teď to nejdůležitější – hvězda na špičku.` |
| Star tapped too early | `Hvězda přijde až nakonec. Ještě pár ozdob!` |
| Miss (tapped outside the tree) | `Kousek vedle – zkus to přímo na větvičku.` |
| Done | `Je nádherný. Nejhezčí, jaký jsme kdy měli.` |
| Polaroid prompt | `Tohle si musíš vyfotit!` |
| Polaroid caption | `Ráno · náš stromek` |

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
  6. **Home, the flat:** she taps the candle on the table to light it from the lantern.
- **Wind mechanic:**
  - Each gust is announced about 1.5 s ahead: snow starts blowing sideways, the wind sound rises, and the button `Chránit plamen` pulses.
  - She must **hold** the button for the whole gust (about 2 s).
  - Not holding makes the flame flicker and costs 1 of 3 lives, shown as small flames in the HUD.
  - **Losing all 3 lives:**
    - the NPC relights her lantern from their own;
    - the lives refill;
    - she continues from the last waypoint.
  - This never sends her back further.
- **Easing:** after 3 lost lives in total, the gusts get shorter and the warning longer.
- **Success:** the candle on the table at home is lit.

| Moment | Text |
| --- | --- |
| Chapter title | `Odpoledne · Pro Betlémské světlo` |
| NPC at the start | `Oblékni se, jdeme pro Betlémské světlo. Do Betlémské kaple, kde jinde!` |
| At the chapel | `Klepni na lucernu a zapal si plamínek.` |
| Light taken | `Máme ho! Teď ho hlavně doneseme domů.` |
| Gust warning | `Fouká vítr! Drž „Chránit plamen“.` |
| Gust survived | `Uf, ustál to.` |
| Lost a life | `Plamínek se zachvěl… opatrně!` |
| All lives lost | `Nevadí, připálím ti ho od svého. Jdeme dál.` |
| Tram | `Pozor, tramvaj!` |
| Front door | `Jsme doma. Ještě zapálit svíčku na stole.` |
| Done | `Teď už je to opravdu Štědrý den.` |
| Polaroid prompt | `Vyfoť si tu svíčku, než se setmí.` |
| Polaroid caption | `Odpoledne · světlo z Betléma` |

## 3. Večer – Večeře

- **Scene:** the Prague flat in the evening. The windows are dark blue with city lights, and the tree is lit.
  - An empty dining table.
  - A sideboard with items on it.
  - The NPC is at the table.

### 3a. Prostírání

- **Mechanic:**
  1. She taps an item on the sideboard.
  2. She taps a glowing spot on the table.
- **Correct items** (checklist in the HUD):
  - a plate;
  - cutlery;
  - a wine glass;
  - a candle (already lit from chapter 2, it moves to the middle of the table);
  - a **fish scale under the plate**;
  - an **extra plate for the unexpected guest**.
- **Wrong items** bounce back with a friendly line: a rubber duck, a TV remote, a cat-shaped slipper.
- **Easing:** after 3 wrong items, the correct ones glow on the sideboard.

| Moment | Text |
| --- | --- |
| Chapter title | `Večer · Štědrovečerní večeře` |
| NPC | `Prostřeme spolu stůl? Ať je všechno, jak má být.` |
| Instruction | `Vezmi věc z příborníku a polož ji na stůl.` |
| Fish scale placed | `Šupina pod talíř – ať se drží peníze.` |
| Extra plate placed | `A jeden talíř navíc, kdyby přišel nečekaný host.` |
| Duck (wrong) | `Kachničku si necháme na vanu.` |
| Remote (wrong) | `Pohádky počkají až po večeři.` |
| Slipper (wrong) | `Bačkora na stole? To snad ne!` |
| Table done | `Krása. Ještě jedna tradice…` |

### 3b. Jablíčko

- **Scene:** a close-up of an apple on a board, with a knife.
- **Mechanic:** a **horizontal swipe** across the apple (angle within about 30° of horizontal).
- **Success:** the apple splits, and there is always a **star** inside.
- **Miss** (too vertical): the hint shows. Easing widens the angle to 60°, and after 5 misses anything counts.

| Moment | Text |
| --- | --- |
| NPC | `Rozkrojíš jablíčko? Uvidíme, co nás čeká.` |
| Instruction | `Přejeď prstem napříč jablíčkem.` |
| Miss | `Napříč! Jako když kreslíš obzor.` |
| Star | `Hvězdička! Celý rok zdraví a štěstí.` |
| Polaroid prompt | `Tohle musí do alba.` |
| Polaroid caption | `Večer · hvězdička pro štěstí` |

## 4. Noc – Dárky

- **Scene:** the Prague flat at night, lit only by the tree lights and the candle. Snow falls outside.
- **Start:**
  - a **little bell** rings;
  - an automatic polaroid of the tree with the gifts is taken (caption `Noc · Ježíšek tu byl`);
  - three wrapped gifts sit under the tree.
- **Mechanic** (one gift after another, in order):
  1. She taps the gift, and the camera glides to it.
  2. She taps the **bow** to untie it.
  3. She **swipes** across the paper to tear it off.
  4. She sees what is inside.
- **Gift 1 and 2:**
  - the content is `{DÁREK_1}` and `{DÁREK_2}`;
  - each is shown as a card with an image and text;
  - each gets its own NPC line.
- **Gift 3 (the envelope):**
  - opening it starts the **album of the day**: the 4 polaroids flip past one by one, about 2.5 s each, or she can tap to skip;
  - after the album comes the **letter**.
- **Easing:**
  - If she swipes before untying the bow, a hint shows.
  - A swipe in any direction counts.

| Moment | Text |
| --- | --- |
| Chapter title | `Noc · Dárky` |
| Bell | `Cink cink…` |
| NPC | `Slyšelas to? Ježíšek byl tady!` |
| Instruction | `Klepni na dárek a rozbal ho.` |
| Bow first | `Nejdřív rozvázat mašli.` |
| After gift 1 | *(line from `{DÁREK_1}`)* |
| After gift 2 | *(line from `{DÁREK_2}`)* |
| Envelope | `A poslední je obálka. Ta je jen pro tebe.` |
| Album title | `Náš Štědrý den` |

## 5. Dopis (2D, the reward)

- **Look:** paper with a deckled edge and a small wax seal, in a handwriting-style font, over the dimmed 3D scene.
- **Content:**
  - `Milá {JMÉNO},`
  - `{VZKAZ}`
  - `{PODPIS}`
  - Button: `Otevřít tvůj web →`. It opens `REWARD_URL` in a new tab.
  - Small link: `Projít den znovu`.
- **Effect:** a gentle snow burst plays when the letter opens. Under reduced motion it is a still image.
- **Return:** if she comes back after reading it, the game goes straight to the letter.

## Paths with no dead end (check for review)

- Intro → 1 → 2 → 3a → 3b → 4 (gifts 1, 2, 3) → album → letter.
- Every step has an easing that ends in automatic success, at the latest after 5 misses.
- A refresh anywhere resumes at the start of the current chapter, or at the letter once it has been read.
