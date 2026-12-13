# NPC: the author as her companion

> **Define in this order:** step 5 is the photo, the appearance table, the outfit and `{NPC_JMÉNO}`.

> **Status: approved (2026-12-13)** through the NPC design artifact in `docs/design.md`, which is the visual source of truth.
> **Privacy:** the photo is stored only in `docs/private/`, which must be gitignored. It is never committed and never uploaded to any service. Only the derived low-poly model goes into the repo.

## Concept

- A **stylized low-poly look-alike** of the author, matching the cozy style in `docs/1-style.md`. It is not a realistic scan.
- **Base:** a procedural low-poly model built in code (about 3–4k triangles, flat colours from `NPC_PALETTE`), as in the approved design. No external rig.
- **Animations** (procedural poses, see the 6 poses in the design):
  - `idle`;
  - `walk`;
  - `wave`;
  - `talk`, a light idle with head and hand motion;
  - `give`, holding an item out to her (a simple arm pose).
- **Speech:** short Czech lines in the HUD speech bubble, shown with the NPC's name. There is no voice acting.
- **Name in the bubble:** `{NPC_JMÉNO}` = **`Kuba`**.

## Appearance (from the approved design)

| Trait                                     | Value                                                                                                 |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Height / build                            | about 1.80 m, average build                                                                           |
| Hair: style, length, colour               | dark brown curls, volume on top, fringe onto the forehead, shorter sides                              |
| Facial hair                               | short stubble, a light moustache and chin beard                                                       |
| Glasses                                   | black rectangular frames: the main recognisable feature, even when small                              |
| Skin tone                                 | light                                                                                                 |
| Eye colour (if visible at this scale)     | not shown: eyes are dark smiling arcs                                                                 |
| Expression                                | a slight smirk                                                                                        |
| Christmas outfit (home: ráno, večer, noc) | berry-red Christmas sweater with a white patterned band, dark jeans                                   |
| Outdoor outfit (odpoledne)                | charcoal coat, green scarf with cream stripes, cream beanie with a red bobble, a lantern of their own |

Hex values: see "NPC Kuba palette" in `docs/design.md`.

## Role per chapter

| Chapter     | NPC position                          | What the NPC does                                                                |
| ----------- | ------------------------------------- | -------------------------------------------------------------------------------- |
| 1 Ráno      | by the tree, holding the ornament box | greets her, hands ornaments, cheers when the star goes on                        |
| 2 Odpoledne | walks beside her through Old Town     | carries a lantern of their own; relights hers if it goes out; points at the tram |
| 3 Večer     | at the dining table                   | comments on the items, reacts to the apple star                                  |
| 4 Noc       | sitting by the tree                   | hears the bell, hands her each gift, gives her the envelope last                 |

The full Czech lines are in `docs/2-scenario.md`.

## Notes for building

- **Fallback:** if time runs short, the NPC has no 3D body and appears only as the avatar in the speech bubble (cut-line 1 in `docs/2-scenario.md`).

- Keep the polycount low (about 3–5k triangles) and use vertex colours or one small texture.
- Animate only what's visible: the NPC is mostly seen from the waist up.
- In first person the NPC always stands within about 1–2 m of the camera, at viewpoints defined per scene.
