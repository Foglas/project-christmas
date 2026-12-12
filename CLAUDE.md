# Christmas Gift Game

## Project

A small web game given as a Christmas present to a photographer on **24 Dec 2026**. It must be finished and deployed by **~22 Dec 2026**.

- **Mood:** Christmas and cosy: falling snow, warm fairy lights, a winter evening. Use photography motifs too (camera, film strip, polaroids, viewfinder, flash).
- **Reward:** the game ends on a reward screen that reveals a link to her new photography website. Keep the URL in **one config constant** (`src/app/shared/config.ts`, `REWARD_URL`). It is a placeholder until the real URL is known. Never hardcode it anywhere else.
- **Scenario:** `docs/2-scenario.md` holds the story, levels and puzzles. Do not invent story, levels or text beyond it. If something is missing, ask.
- **Design:** the visual source of truth is the design artifact(s) listed in `docs/design.md`.

## Workflow

Every new screen or feature goes through these steps in order:

1. **Plan:** agree on the scope in plan mode.
2. **Design:** run `/design-mockup`. It publishes a claude.ai artifact with phone mockups and records it in `docs/design.md`. Iterate until the user marks it `approved`.
3. **Implement:** brief the `implementer` subagent with the scope and the artifact slug.
4. **Review:** run the `code-reviewer` subagent on the diff. Send `important` findings back to the implementer. Repeat until there are none.
5. **Ship:** commit on a feature branch, push, and open a PR. Never push to `main` directly. Never commit secrets.

If the code must differ from the approved design, either update the design or state the reason in the PR.

## Stack and commands

Angular 22: standalone components, signals, SCSS, Vitest + jsdom, no SSR. Node 24, npm 12 (see `packageManager`).

```bash
npm start                    # dev server on :4200 (add -- --host 0.0.0.0 inside the sandbox)
npm run build                # production build; budgets enforced
npm test -- --watch=false    # unit tests, single run
```

## Conventions

- **Angular style:** standalone components, OnPush, `signal`/`computed`, `input()`/`output()`, `inject()`, built-in control flow (`@if`, `@for`). No NgModules.
- **Structure:** feature folders under `src/app/`: `game/` (state and engine), `scenes/` (one folder per scene or level), `reward/`, `shared/` (texts, config, UI bits).
- **State:** one signal-based game-state service. No NgRx and no heavy game engine unless the scenario truly needs one. Prefer plain DOM, CSS and Canvas.
- **Design tokens:** colours, fonts and spacing from the approved artifact live in `src/styles/_tokens.scss` as CSS custom properties. Components use the tokens, not raw values.
- **Text:**
  - All player-facing strings are **Czech**, kept in `src/app/shared/texts.ts` so they can be proofread in one place.
  - Code, identifiers and comments are in English.
- **Phone-first:**
  - Portrait layout, tested at about 390×844.
  - Tap targets of at least 44px. No hover-only interactions.
  - It must still look good and work with mouse and keyboard on desktop.
- **Audio:** never autoplay. Start sound only after the first user interaction, and always offer a mute toggle.
- **Accessibility:** controls work from the keyboard, images have alt text, and `prefers-reduced-motion` turns off or reduces snow and other animations.
- **Assets:** put them in `public/`. Optimise images (WebP/AVIF, sensible sizes). Stay under the initial budget (500 kB warning).
- **Formatting:** Prettier (`.prettierrc`).

## Definition of done

- `npm run build` passes with no budget errors.
- `npm test -- --watch=false` passes, and the logic (state, puzzles, progression) has specs.
- The feature was checked in the browser at phone size and on desktop, and it matches the approved design artifact.
- Czech text was checked for typos and diacritics.
- The reward is always reachable: there are no softlocks.
