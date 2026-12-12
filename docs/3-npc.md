# NPC: the author as her companion (DRAFT)

> **Define in this order:** step 5 is the photo, the appearance table, the outfit and `{NPC_JMÉNO}`.

> **Status: DRAFT.** The appearance section is filled in after the author sends the reference photo.
> **Privacy:** the photo is stored only in `docs/private/`, which must be gitignored. It is never committed and never uploaded to any service. Only the derived low-poly model goes into the repo.

## Concept

- A **stylized low-poly look-alike** of the author, matching the cozy style in `docs/1-style.md`. It is not a realistic scan.
- **Base:** a CC0 rigged character (Quaternius modular characters), customized to match the photo.
- **Animations** from the base rig:
  - `idle`;
  - `walk`;
  - `wave`;
  - `talk`, a light idle with head and hand motion;
  - `give`, holding an item out to her (if the rig lacks it, a simple arm pose instead).
- **Speech:** short Czech lines in the HUD speech bubble, shown with the NPC's name. There is no voice acting.
- **Name in the bubble:** `{NPC_JMÉNO}` (the author's name or nickname, as she uses it).

## Appearance (to fill in from the photo)

| Trait                                  | Value                                                                                     |
| -------------------------------------- | ----------------------------------------------------------------------------------------- |
| Height / build                         | _tbd_                                                                                     |
| Hair: style, length, colour            | _tbd_                                                                                     |
| Facial hair                            | _tbd_                                                                                     |
| Glasses                                | _tbd_                                                                                     |
| Skin tone                              | _tbd_                                                                                     |
| Eye colour (if visible at this scale)  | _tbd_                                                                                     |
| Typical clothes                        | _tbd_                                                                                     |
| Christmas outfit                       | a Christmas sweater (colour and pattern _tbd_); a coat, scarf and hat for the Prague walk |
| Distinctive detail (watch, earring, …) | _tbd_                                                                                     |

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
