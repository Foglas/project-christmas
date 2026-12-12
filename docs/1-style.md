# Style and tech (DRAFT)

> **Define in this order:** step 1 is Look and mood plus Time of day; step 2 is Scenes; step 6 is Palette and HUD (fine-tune only, on the design pages).

> **Status: DRAFT.** It is waiting for the author's review. The final visual source of truth will be the approved design artifact in `docs/design.md`.

## Look and mood

- **3D, first person, cozy low-poly:** soft shapes, flat-ish shading with slight gradients, and no realism.
- **Lighting carries the mood.** It comes from warm point lights: lamps, candles, tree lights and gas lamps.
  - Gentle bloom.
  - Slight fog outside.
  - Few shadow-casting lights.
  - Bake lighting where possible.
- **Snow** falls in every exterior view and behind every window.

## Palette (draft)

| Token | Hex | Use |
| --- | --- | --- |
| `--night-blue` | `#1d2a44` | evening sky, windows at night |
| `--dusk-violet` | `#4a3f6b` | late afternoon sky |
| `--morning-pink` | `#f3d1c8` | morning light through the windows |
| `--snow` | `#f4f6fb` | snow, paper |
| `--candle-gold` | `#ffc46b` | lights, highlights, primary buttons |
| `--berry-red` | `#b8323a` | ornaments, accents, bows |
| `--pine-green` | `#2f5d46` | tree, garlands |
| `--wood-warm` | `#8a5a3b` | parquet, furniture |
| `--prague-ochre` | `#e3b55b` | facades |
| `--prague-salmon` | `#e39a7f` | facades |
| `--prague-mint` | `#a9cbb7` | facades |
| `--ink` | `#2b2320` | text on paper |

## Time of day (one scene, changing light)

| Part | Light | Outside |
| --- | --- | --- |
| Ráno | soft pink-white sun through the windows, low intensity | snowy roofs, pale sky |
| Odpoledne | Old Town street at dusk, gas lamps switching on | violet sky, falling snow |
| Večer | warm interior, candle and lamp, tree lit | dark-blue windows, city lights |
| Noc | only tree lights and candle, deep shadows | snow, distant lights |

## Scenes

1. **The Prague flat**, a living room in a činžák. One model serves morning, evening and night; only the lights and props change. It has:
   - high ceilings with a stucco rosette;
   - a herringbone parquet floor;
   - tall double box windows;
   - a tiled stove;
   - a dining table and a sideboard;
   - the tree in the corner;
   - a view of snowy roofs and a tram wire.
2. **Prague Old Town walk**, short and linear, with 5 waypoints. It has:
   - Betlémská kaple (a simplified gabled facade);
   - a street with gas lamps;
   - a small square with Christmas stalls;
   - a corner with the **Týn towers** behind;
   - the front door of the činžák.

   The **Prague Castle** silhouette appears on the skyline, and a tram passes on the square.

**Landmarks** (Betlémská kaple, the Týn towers, the Castle) are custom, simple low-poly silhouettes made in code. They only need to be recognisable, not detailed. The facades are modular houses recoloured in Prague pastels.

## Camera and controls

- **First person**, eye height about 1.6 m.
- **Looking around:** drag (touch or mouse) within a limited yaw and pitch range per viewpoint, so she can't get lost.
- **Moving:** tap a glowing hotspot, and the camera glides there over about 1.2 s with ease-in-out.
- **Interaction:** tap objects and swipe gestures. Everything is reachable by touch with tap targets of at least 44 px, and it also works with a mouse.
- **Reduced motion:** the camera cuts instead of gliding, the snow stops, and the bloom stays.

## HUD (2D Angular overlay)

- **Top:** the day timeline `ráno · odpoledne · večer · noc`, and the menu (sound, start again).
- **Bottom:** the NPC speech bubble (with the name and a small avatar), hint chips and a context button (`Chránit plamen`, the camera).
- **Checklist** while setting the table, and **flame lives** in chapter 2.
- **Fonts:**
  - a rounded sans for the UI (e.g. *Nunito*);
  - a handwriting font for the letter and the polaroid captions (e.g. *Caveat*).
  - Both need full Czech diacritics.

## Polaroids and album

- The camera button captures the 3D canvas, rendered with `preserveDrawingBuffer` or a capture render.
- The frame is cropped to a square and gets a white polaroid frame and a handwritten caption.
- The album holds 4 photos. It is shown inside the gift-3 envelope, before the letter.

## Audio (optional, small)

- Sounds:
  - a soft music-box loop;
  - the shutter click;
  - wind;
  - the tram bell;
  - the little bell (zvoneček);
  - paper tearing.
- Nothing plays before the first tap on `Začít den`. A mute toggle is always available.

## Tech

- **Three.js** in an Angular service and component under `src/app/game/engine/`.
  - The 3D chunk is lazy-loaded after the intro, so the initial bundle stays small.
- **Models:** GLB in `public/models/`, Draco- or meshopt-compressed. Textures are small (≤ 1024 px) or replaced by vertex colours.
- **Performance target:** 60 fps on a mid-range phone, with the device pixel ratio capped at 2.

## Asset sources (CC0 / free; verify each licence before use)

| Source | What | Licence |
| --- | --- | --- |
| Kenney (kenney.nl): Furniture Kit, Holiday Kit, City kits | furniture, tree, gifts, street props | CC0 |
| Quaternius (quaternius.com): Ultimate Modular characters, Christmas pack, buildings | NPC base, props, houses | CC0 |
| Poly Pizza (poly.pizza) | individual extra props | check per model (CC0 / CC-BY) |
| Google Fonts: Nunito, Caveat | UI and handwriting fonts | OFL |

Downloads may need these domains allowed in the sandbox network policy. I'll ask when it's needed.
