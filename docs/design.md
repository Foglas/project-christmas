# Design artifacts

This file indexes the design artifacts, which are the visual source of truth for the game. The `/design-mockup` skill maintains it.
Only rows with status `approved` may be implemented.

| Feature                                                    | Artifact URL                                      | Slug                                 | Version         | Date       | Status   | Summary                                                                                                                                                                                                                              |
| ---------------------------------------------------------- | ------------------------------------------------- | ------------------------------------ | --------------- | ---------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Style guide (tokens, components, HUD, intro, letter)       | https://claude.ai/artifact/BnfQ3m7EVVgK3HJEtkXFRR | 575b84fc-12f1-4343-9ddb-98c387a53680 | 1797111725-36f3 | 2026-12-12 | approved | Style guide canvas: tokens, time-of-day HUD tints, components with states, 7 phone screens, desktop HUD, motion/reduced-motion table.                                                                                                |
| NPC Kuba (character, poses, avatar, in-game)               | https://claude.ai/artifact/TF2GqzmE6cFWkbCkHZdmvq | d482cd75-1b03-4bfc-9393-b8fed1cd6c42 | 1797126254-07af | 2026-12-13 | approved | Low-poly Kuba: front/¾/side/outdoor views, palette, 6 poses, bubble avatar in 4 HUD tints, 4 chapter phone screens, desktop ráno.                                                                                                    |
| Walking skeleton (title card, stub, menu, album, fallback) | https://claude.ai/artifact/6vyYaNErtjxSY1i8YbNDst | 3006f5b7-c5e6-4f9f-bf14-2a42b0fca53f | 1797181880-4a81 | 2026-12-13 | approved | Screens missing from the style guide: chapter title card, dev chapter stub with polaroid, menu open, restart confirm, album flip, no-3D fallback, desktop album.                                                                     |
| Chapter 1 · Ráno (tree decorating)                         | https://claude.ai/artifact/SRfcKy6NoajziKdWTZWyBq | cde61c55-2d88-4133-9760-303850731c5c | 1797201807-7947 | 2026-12-14 | approved | Ch1 flow: arrival, ornament held + snap, star too early, 3/5-miss easing, star unlocked, lights + camera, flash + polaroid; desktop keyboard focus; ornament-box tray.                                                               |
| Chapter 2 · Odpoledne (Betlémské světlo walk)              | https://claude.ai/artifact/8UvpQND5ABpWqSnQ6t6pGq | 3c9637ef-33a6-4f1d-8330-c0b093ad038a | 1797265917-1cc7 | 2026-12-14 | approved | Ch2 route: chapel lantern, street waypoint, gust warning/hold/survived/life lost/relight, square + tram, Týn corner, front door, příborník candle, photo; desktop Space hold.                                                        |
| Chapter 3 · Večer (3a table setting, 3b apple)             | https://claude.ai/artifact/XroTLVtZdYzENNNvGDACtn | f9e63b9d-4876-4006-a1b0-5d956fc2f38f | 1797548154-ec4c | 2026-12-17 | approved | Ch3 flow: title card, příborník with 9 items on two levels, held item + own spot glow, checklist HUD, special lines, wrong-item hop, 3-wrong glow, table done; apple swipe guide, miss, 5-miss, star, photo; desktop keyboard focus. |
| Chapter 4 · Noc (gifts, envelope, album handoff)           | https://claude.ai/artifact/N3mAZkB6y8z76L7c8Xn4hw | aa729df3-12ef-45ba-8df6-cdad3a71e7ba | 1797585569-43f9 | 2026-12-18 | approved | Ch4 flow: title card, bell, auto flash + polaroid, tree with 3 gifts (next glows), gift progress HUD, bow glow, bow-first hint, swipe guide, tearing, gift card, envelope opening, album; desktop focus.                             |
| Gift vouchers (ch4 gifts 1 & 2 as vouchers)                | https://claude.ai/artifact/WaGjVczN9UfGAm9urqWYxD | ef7e42d9-e265-454f-849d-11bb27edbc06 | 1797675235-bf20 | 2026-12-19 | approved | Gift cards 1 and 2 redrawn as paper vouchers with a perforated stub and gold foil: 10 000 objetí (film strip, stamp), cinema ticket (clapperboard, berry stub, barcode); Kuba lines; tokens; desktop with arrow focus.               |
| App icon (desktop builds: Windows .exe, macOS .dmg)        | https://claude.ai/artifact/F5t1sEgrKspwTFLZL9pGJV | 720e5afa-d048-4011-9b13-0c5bae35cb4a | 1797615111-6cc3 | 2026-12-18 | approved | Polaroid with the tree under fairy lights on night blue; 1024 master, real sizes 256–16 (simplified ≤32), macOS dock and Windows taskbar/desktop in dark and light; ico/png export notes.                                            |

## Tokens

Copied from the latest approved artifact, so agents without artifact access still have them.
Mirror them in `src/styles/_tokens.scss`.

### Palette

| Token             | Value     | Use                                               |
| ----------------- | --------- | ------------------------------------------------- |
| `--night-blue`    | `#1d2a44` | evening sky, dark backgrounds                     |
| `--dusk-violet`   | `#4a3f6b` | late afternoon sky                                |
| `--morning-pink`  | `#f3d1c8` | morning light                                     |
| `--snow`          | `#f4f6fb` | snow, paper, cards                                |
| `--candle-gold`   | `#ffc46b` | lights, primary buttons, active state             |
| `--berry-red`     | `#b8323a` | ornaments, accents, NPC name, destructive confirm |
| `--pine-green`    | `#2f5d46` | tree, done checks                                 |
| `--wood-warm`     | `#8a5a3b` | parquet, window frames                            |
| `--prague-ochre`  | `#e3b55b` | facades                                           |
| `--prague-salmon` | `#e39a7f` | facades                                           |
| `--prague-mint`   | `#a9cbb7` | facades                                           |
| `--ink`           | `#2b2320` | text on paper / light glass                       |

### Semantic

| Token              | Value                                                 |
| ------------------ | ----------------------------------------------------- |
| `--surface`        | `var(--snow)`                                         |
| `--surface-glass`  | per time of day (below)                               |
| `--text`           | `var(--ink)`                                          |
| `--text-on-dark`   | `var(--snow)`                                         |
| `--text-muted`     | `#c9cfdd` on dark, `#5b514c` on light                 |
| `--accent`         | `var(--candle-gold)`                                  |
| `--accent-pressed` | `#e8a94d`                                             |
| `--danger-soft`    | `var(--berry-red)`                                    |
| `--focus`          | `3px solid #ffc46b`, offset 2px (on light: `#b8323a`) |
| `--glow`           | `0 0 24px rgba(255,196,107,.55)`                      |
| `--shadow-card`    | `0 8px 24px rgba(10,14,26,.35)`                       |
| `--paper`          | `#fbf6ea` (letter), `#fbfaf6` (polaroid)              |

### Time of day (`data-time` on the game root)

| `data-time` | `--surface-glass`                                        | HUD text  | Muted     |
| ----------- | -------------------------------------------------------- | --------- | --------- |
| `rano`      | `rgba(244,246,251,.72)`                                  | `--ink`   | `#5b514c` |
| `odpoledne` | `rgba(74,63,107,.72)`                                    | `--snow`  | `#d6d0e6` |
| `vecer`     | `rgba(29,42,68,.72)` + 1px inset `rgba(244,246,251,.18)` | `--snow`  | `#c9cfdd` |
| `noc`       | `rgba(13,19,34,.78)` + 1px inset `rgba(255,196,107,.3)`  | `#ffe3b3` | `#b9a98a` |

### Type (Nunito UI, Caveat handwriting, both latin-ext)

| Token          | Font   | Size / line | Weight  |
| -------------- | ------ | ----------- | ------- |
| `--fs-display` | Nunito | 36 / 42     | 800     |
| `--fs-title`   | Nunito | 24 / 30     | 800     |
| `--fs-body`    | Nunito | 17 / 24     | 600     |
| `--fs-small`   | Nunito | 14 / 20     | 600–700 |
| `--fs-label`   | Nunito | 13 / 18     | 800     |
| `--fs-hand-lg` | Caveat | 34 / 38     | 700     |
| `--fs-hand`    | Caveat | 24–26 / 34  | 500     |

### Spacing, radius, size

- Spacing (4pt): `--space-1..7` = 4, 8, 12, 16, 24, 32, 48 px. Screen edge 16 px plus safe-area.
- Radius: `--radius-sm` 6, `--radius-md` 12, `--radius-lg` 20, `--radius-pill` 999. Polaroid 2.
- Tap target ≥ 44 px; primary button height 52–56 px; `Chránit plamen` 56–60 px.

### Motion

| Token       | Value                          | Reduced motion              |
| ----------- | ------------------------------ | --------------------------- |
| `--t-tap`   | 120ms ease-out                 | same                        |
| `--t-ui`    | 240ms cubic-bezier(.2,.8,.2,1) | fade only                   |
| `--t-glide` | 1200ms ease-in-out (camera)    | cut / 150ms fade            |
| `--t-flash` | 80ms in, 420ms out             | 30% brighten                |
| `--t-pulse` | 1200ms infinite                | dashed gold outline, static |

Easings chosen in code: flash in `ease-out`, flash out `ease-in`, pulse `ease-in-out`.
Under reduced motion a global rule stops all transitions and animations; an element that implements its own reduced-motion fade (the table above) opts out with the `.motion-fade` class.
Focus ring: gold on dark surfaces, berry red (`--focus-color-on-light`) on light ones; `data-time="rano"` switches it automatically, paper surfaces (letter, polaroid) must set it themselves.

### NPC Kuba palette (from the NPC design)

Hex values for the procedural model (`NPC_PALETTE`); clothing reuses game tokens where noted.

| Part           | Value                                      | Token           |
| -------------- | ------------------------------------------ | --------------- |
| Hair           | `#3b2619` (light `#5e3f2a`)                | –               |
| Skin           | `#f2c9a9` (shade `#dcaa88`)                | –               |
| Glasses frame  | `#17161a`                                  | –               |
| Sweater        | `#b8323a` (shade `#962a33`, rib `#7e2229`) | `--berry-red`   |
| Sweater band   | `#f4f6fb`                                  | `--snow`        |
| Jeans          | `#2c3242`                                  | –               |
| Coat (outdoor) | `#3b4150`                                  | –               |
| Scarf          | `#2f5d46`, cream stripes `#efe6d6`         | `--pine-green`  |
| Beanie         | `#efe6d6`, bobble `#b8323a`                | –               |
| Lantern flame  | `#ffc46b`                                  | `--candle-gold` |

Avatar: a 48 px circle crop of the head on `--berry-red` with a 2.6-unit `--candle-gold` ring; the name `Kuba` in `--berry-red`.

### 3D scale (walk scene, from the mockup)

- Camera eye height 1.6 m, looking straight along the street; horizon at about half the screen height.
- Street about 9 m wide: facades at ±4.5 m, sidewalk 1.1 m, snowy curb at ±3.4 m.
- Houses 12–17 m tall (3–4 floors, floor pitch 3.5 m), so near rooftops leave the frame.
- Gas lamps on posts 3.6 m tall, 0.3 m in from the curb, about every 8–15 m on alternating sides.
- First-person arm and lantern sit in the lower right; the lantern swings around its handle in the wind.

### 3D scale (flat, from the mockup)

- Same camera: eye 1.6 m, verticals kept vertical (horizon around half the screen).
- Living room about 6 m wide and 6 m deep, ceiling 3.4 m with a stucco rosette and a cornice; herringbone parquet in 0.5 m strips.
- Two tall box windows on the back wall (sill at 0.85 m, top at 3.0 m, 0.38 m deep, inner and outer sash).
- Tree in the back-right corner, about 2.6 m to the star top, in a red stand.
- Ráno: camera turned about 14° towards the tree, morning light falls from the windows onto the floor.
- Večer: camera straight at the dining table (1.7 × 1.1 m, white cloth), sideboard between the windows, lamp lit.
- Noc: camera turned about 16° towards the tree; only the tree lights glow; gifts under the tree.
- Večer (3a): příborník widened in frame (about the screen width), items on two levels: 5 on the top (talíře, příbory, svíčka, skleničky, kachnička) and 4 on an open shelf (talíř pro hosta, šupina, ovladač, bačkora); tap targets 60×56.
- Večer table: her place on the near side (camera), Kuba's on the far side, the extra plate at the left end, the candle in the middle; Kuba stands at the right end of the table.
- Apple close-up (3b): the apple on a wooden board with the knife below it, the lit candle above; the camera fades from the table.

### Gift vouchers (from the gift-voucher design)

| Token                | Value                                                                                                         |
| -------------------- | ------------------------------------------------------------------------------------------------------------- |
| `--voucher-paper`    | `#fbf6ea` (= `--paper` letter)                                                                                |
| `--voucher-foil`     | `#c9a14a` (1.5 px frame, 8 px inset)                                                                          |
| `--voucher-perf`     | `#d9c9a6` (2 px dashed perforation)                                                                           |
| `--voucher-film`     | `#2b2320` (= `--ink`), frames `--dusk-violet`                                                                 |
| `--fs-voucher-num`   | Caveat 84 / 70, 700, `--berry-red`                                                                            |
| `--fs-voucher-title` | Caveat 38–40 / 40, 700                                                                                        |
| Label                | Nunito 13 / 18, 800, `.12em`, uppercase                                                                       |
| Small print          | Nunito 15 / 20 and 13 / 18, 700; `#5b514c` on paper, `#ffe3b3` on berry                                       |
| Shape                | radius 12, perforation notches r 11 at both sides, stub padding 14/22/16, 18 px to the arrow, card top 136 px |
| Motion               | fade + 12 px lift, `--t-ui`; reduced motion: fade only                                                        |
