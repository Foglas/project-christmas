---
name: design-mockup
description: Turn the current plan or scenario into a visual design artifact (phone-first mockups of every screen) before implementation; use after a plan is agreed and before invoking the implementer.
---

# Design mockup

This skill creates or updates a claude.ai artifact that shows how the planned screens will look. The `implementer` builds against it and the `code-reviewer` checks the result against it.

## Steps

1. **Gather context.** Read:
   - `CLAUDE.md`, for the mood, phone-first rules and Czech text;
   - `docs/2-scenario.md`, if it exists;
   - `docs/design.md`, for existing artifacts and tokens;
   - the plan agreed in this conversation.

   Ask the user if anything about the screens is unclear. Do not invent story beyond the scenario.

2. **Load the artifact rules.** Call the claude-artifacts `guide` tool with `intent: "design"`, then read the `design` and `pages` topics. Follow them.

3. **Build one self-contained HTML page** containing:
   - **Every screen of the plan:**
     - each in its own phone frame (390×844, portrait), labelled with its name and number;
     - laid out in flow order, with arrows or numbering showing how the player moves between screens;
     - interactive states where they matter (pressed button, correct or wrong answer).
   - **A desktop preview** (about 1280×800) of at least one representative screen, so the desktop behaviour is clear.
   - **A design-tokens panel:**
     - colour palette, as named CSS custom properties with hex values;
     - fonts (web-safe or Google Fonts, with fallbacks) and the type scale;
     - spacing and radius;
     - button, card and dialog styles.
   - **Motion and mood notes:**
     - snow, lights and transitions, each with its `prefers-reduced-motion` fallback;
     - Christmas and photography motifs (polaroid frames, film strip, viewfinder, flash).
   - **Real Czech copy** taken from the scenario, never lorem ipsum.
   - **The reward screen** whenever it is in scope, showing `REWARD_URL` as a placeholder.

4. **Publish it.**
   - If `docs/design.md` already has a row for this feature, update that artifact. Call `read_artifact` to get the live version, then `edit_version` for small changes or `publish_version` with `base_version` for larger ones.
   - Otherwise create a new artifact with `publish_version`. It starts private. Give it a title like `Vánoční hra – <feature> – design` and `icon: "design"`.

5. **Record it in `docs/design.md`.**
   - Add or update the feature's row: artifact URL, slug, version id, today's date, status `draft`, and a one-line summary.
   - Replace the **Tokens** section with the token values from this design.

6. **Iterate with the user.**
   - Give the user the link and ask for feedback.
   - Republish for each round of changes and update the version id in the row.
   - When the user approves, set the status to `approved`. Only approved designs may be handed to the `implementer`.

## Notes

- Keep the mockup visual. Do not include Angular code.
- One artifact per feature or scene group. The whole game can share one artifact if it is small.
- Never put real personal data or the real website URL into the artifact unless the user says so.
