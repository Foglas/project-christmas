# Style and tech

> **Define in this order:** step 1 is Look and mood plus Time of day; step 2 is Scenes; step 6 is Palette and HUD (fine-tune only, on the design pages).

> **Status:** Look and mood, Palette, Time of day and HUD are **approved** (2026-12-12) through the style guide artifact in `docs/design.md`, which is the visual source of truth. Audio is **settled** (2026-12-18). Scenes, Camera, Polaroids, Tech and Assets are still **draft**: they are settled per feature.

## Look and mood

- **3D, first person, cozy low-poly:** soft shapes, flat-ish shading with slight gradients, and no realism.
- **Lighting carries the mood.** It comes from warm point lights: lamps, candles, tree lights and gas lamps.
  - Gentle bloom.
  - Slight fog outside.
  - Few shadow-casting lights.
  - Bake lighting where possible.
- **Snow** falls in every exterior view and behind every window. Outside it falls in three layers (far, mid, near) and blows sideways in a gust; it also lies on roofs, sills, lamp tops and in drifts along the walls.
- **Real scale, eye level.** The camera is at 1.6 m, verticals stay vertical, and buildings, rooms and lamps have real sizes (see "3D scale" in `docs/design.md`), so nothing looks like it is seen from 4 m up.
- **First-person hands.** On the walk her arm (burgundy coat sleeve, cream knitted cuff, green mitten) holds the lantern in the lower right; the lantern swings in the wind and the flame flickers.

## Palette

| Token             | Hex       | Use                                 |
| ----------------- | --------- | ----------------------------------- |
| `--night-blue`    | `#1d2a44` | evening sky, windows at night       |
| `--dusk-violet`   | `#4a3f6b` | late afternoon sky                  |
| `--morning-pink`  | `#f3d1c8` | morning light through the windows   |
| `--snow`          | `#f4f6fb` | snow, paper                         |
| `--candle-gold`   | `#ffc46b` | lights, highlights, primary buttons |
| `--berry-red`     | `#b8323a` | ornaments, accents, bows            |
| `--pine-green`    | `#2f5d46` | tree, garlands                      |
| `--wood-warm`     | `#8a5a3b` | parquet, furniture                  |
| `--prague-ochre`  | `#e3b55b` | facades                             |
| `--prague-salmon` | `#e39a7f` | facades                             |
| `--prague-mint`   | `#a9cbb7` | facades                             |
| `--ink`           | `#2b2320` | text on paper                       |

## Time of day (one scene, changing light)

| Part      | Light                                                  | Outside                        |
| --------- | ------------------------------------------------------ | ------------------------------ |
| Ráno      | soft pink-white sun through the windows, low intensity | snowy roofs, pale sky          |
| Odpoledne | Old Town street at dusk, gas lamps switching on        | violet sky, falling snow       |
| Večer     | warm interior, candle and lamp, tree lit               | dark-blue windows, city lights |
| Noc       | only tree lights and candle, deep shadows              | snow, distant lights           |

The HUD follows the time of day through `data-time` on the game root: light frosted glass in the morning, dusk-violet glass in the afternoon, dark-blue glass in the evening, near-black glass with gold text at night. Exact values are in `docs/design.md`.

## Scenes

1. **The Prague flat**, a living room in a činžák. One model serves morning, evening and night; only the lights and props change. It has:
   - high ceilings with a stucco rosette;
   - a herringbone parquet floor;
   - tall double box windows;
   - a tiled stove;
   - a dining table and a sideboard;
   - the tree in the corner;
   - a view of snowy roofs and a tram wire.
2. **Prague Old Town walk**, short and linear, with 5 waypoints (it can shrink to 3, see cut-line 4 in `docs/2-scenario.md`). It has:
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
  - a rounded sans for the UI: _Nunito_;
  - a handwriting font for the letter and the polaroid captions: _Caveat_.
  - Both are self-hosted (`@fontsource`, latin + latin-ext), so Czech diacritics always render and no font CDN is called.

## Polaroids and album

- The camera button captures the 3D canvas, rendered with `preserveDrawingBuffer` or a capture render.
- The frame is cropped to a square and gets a white polaroid frame and a handwritten caption.
- The album holds 4 photos. It is shown inside the gift-3 envelope, before the letter.

## Audio

> **Status:** settled (2026-12-18).

- **All sounds are synthesised in WebAudio** (`src/app/game/audio/synth.ts`). There are no audio files, no licences to check and nothing in the initial bundle.
- Sounds:
  - a soft music-box loop: _Tichá noc_ (Franz Xaver Gruber, 1818, public domain), slow and high, each note a sine with soft 2nd and 4th partials;
  - the shutter click: two short noise clicks (mirror slap and shutter);
  - wind: looped noise through a swept band-pass; it rises at the gust warning, peaks in the gust and fades after it;
  - the tram bell: a metallic "ding-ding" over a low rumble;
  - the little bell (zvoneček): two strikes of inharmonic partials, when chapter 4 starts;
  - paper tearing: crackly band-passed noise (for the real chapter 4).
- **The music box plays indoors only:** ch1, ch3a/3b, ch4, the album and the letter. It fades out for the ch2 street walk and fades back in at the front door.
- Levels: music box about 0.12, one-shots about 0.35–0.5, wind up to about 0.3, through a gentle compressor.
- Nothing plays before the first tap on `Začít den` (or the first tap after a resumed session). A mute toggle is always available; mute fades in about 80 ms and stops the music loop. Sound pauses while the tab is hidden.

## Tech

- **Three.js** in an Angular service and component under `src/app/game/engine/`.
  - The 3D chunk is lazy-loaded after the intro, so the initial bundle stays small.
- **Models:** GLB in `public/models/`, Draco- or meshopt-compressed. Textures are small (≤ 1024 px) or replaced by vertex colours.
- **Performance target:** 60 fps on a mid-range phone, with the device pixel ratio capped at 2.

## Asset sources (CC0 / free; verify each licence before use)

| Source                                                                              | What                                 | Licence                       |
| ----------------------------------------------------------------------------------- | ------------------------------------ | ----------------------------- |
| Kenney (kenney.nl): Furniture Kit, Holiday Kit, City kits                           | furniture, tree, gifts, street props | CC0                           |
| Quaternius (quaternius.com): Ultimate Modular characters, Christmas pack, buildings | NPC base, props, houses              | CC0                           |
| Poly Pizza (poly.pizza)                                                             | individual extra props               | check per model (CC0 / CC-BY) |
| Google Fonts: Nunito, Caveat                                                        | UI and handwriting fonts             | OFL                           |

Downloads may need these domains allowed in the sandbox network policy. I'll ask when it's needed.
