# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Non-negotiable rules

1. **Never deploy to `main` without the owner's explicit approval.** This covers pushing to `main`, merging a PR into it, enabling auto-merge, and any direct Cloudflare deploy. Approval applies to the one change it was given for, not to later ones. Treat every update to `main` as a production release.
2. **Always preserve the creator credit `radostradi`**, spelled exactly like that, lowercase. It is `CREDIT_NAME` in `src/stages/06-heart-of-the-manor.js`, drawn by `drawEnding()` as "A game by radostradi" in the ending credits. Never remove, rename, hide, shorten or replace it, and keep it on screen if the credits are redesigned. Add other credits beside it, never instead of it.
3. **Never edit `game.js` by hand.** It is generated from `src/`.

## Project

The Hollow Manor is a top-down browser horror puzzle game in plain JavaScript, Canvas 2D and CSS. It has no dependencies and no framework.

- Live: https://hollowmanor.radostradi-pogo.workers.dev/ (Cloudflare builds it from `main`; settings are in `wrangler.jsonc`, and `.assetsignore` lists what is not published)
- Repo: https://github.com/radostradipetkova/The-Hollow-Manor (default branch `main`)

If the working folder contains only `The-Hollow-Manor.zip`, that is a source snapshot without Git history. Clone the repo to make changes; do not develop inside the zip.

## Commands

No `npm install` is needed. Use Node 22 or newer (CI uses 22).

```bash
npm run build    # regenerate game.js from src/
npm run check    # fail if game.js differs from the concatenated sources
npm test         # check + syntax check + autosave and puzzle tests (exactly what CI runs)
node --test --test-name-pattern="legacy" tools/autosave.test.mjs   # single test, by name
```

There is no linter, formatter or dev server. To play, serve the repo root with any static file server and open `index.html`.

The automated tests cover bundle sync, syntax, autosave and the logic of some puzzles (`tools/puzzles.test.mjs`). Rendering, input, doors and room flow have no automated coverage, so behavior changes need a browser playtest.

## Architecture

### One IIFE split across ordered files

`tools/build-game.mjs` concatenates the files listed in `tools/game-sources.json`, byte for byte, into `game.js`. The first section opens `(()=>{ 'use strict';` and the last closes it, so **all sections share one lexical scope**. They are not modules: no `import`/`export`, no standalone loading, and top-level names must be unique across all of `src/`. Converting to ES modules would be a separate, thoroughly tested project.

**Manifest order is execution order, and it matters.** It does not follow folder or filename order. A new file must be added to the manifest, with a lowercase path matching `src/[a-z0-9/_-]+.js`.

### Later sections patch earlier ones

`src/stages/01-manor.js` creates `ROOMS`, stage 2–6 rooms are merged in at the end of `06-heart-of-the-manor.js`, and later puzzle, cycle and maze sections then modify existing rooms: pushing objects, wrapping `lights`, or replacing an object's `act`. The definition in a stage file is therefore often **not** the final behavior. Before changing a room, search all of `src/` for `ROOMS.<id>`.

Patches find objects by label text, such as `ROOMS.machine.objs.find(o=>o.label==='Use the memory console')`. **Renaming a `label` can crash the whole game at load**, so search for the string first.

### Rooms and objects

A room is `{name, paint, lights, objs}`. `paint` is rendered once into a cached background by `buildBG()`; `lights()` runs every frame. Objects are plain data:

- `x,y,w,h`, `solid` (blocks movement and sorts by depth), `label` (string or function), `draw(c,o)`, `act()`
- `when()` controls visibility, checked through `visO()`
- doors come from `D(x,y,w,h,to,sx,sy,lock,lockMsg)`, where `lock()` returning true means locked

Doors open only on a fresh E press (`useDoor()` in `src/core/03-gameplay.js`), never by walking into them. `update()` picks the nearest usable object or door as `near`. A locked door is picked only when nothing else is in reach, so it cannot hide a puzzle beside it, such as the Stage 6 seals. After moving an object or door, check that its prompt can still be reached.

### State

- `mode` is the top-level state machine: `title`, `intro`, `play`, `modal`, `reveal`, `end`, `fin`, `over`, `win`. Movement, ghosts and room logic run only in `play`.
- `chapter`: 1–6 are the stages, 7 is Cycle 02, 8 is the maze.
- `S` holds Stage 1 progress. `T` holds progress for the current chapter and is replaced on each chapter entry.
- Chapter-specific behavior is spread over `hint()`, `updateHUD()`, `caught()`, `restartStage()`, `cpLabel()`, `continueGame()` and `validSnapshot()`. Rooms with a ghost are listed in `GH`. Check all of these when adding a chapter or room.

### Story flow

Stages 1–6 lead to the final choice. Accepting, destroying or rescuing all lead into Cycle 02; destroying or rescuing also wipes the journal (kept in `JB` until it is recovered). Cycle 02 leads to the maze, the Unwinder and the reveal. In the reveal, five or more journal fragments give `remember`; fewer give `rescue`.

The title screen counts endings "of 5", but only `accept`, `rescue` and `remember` can currently be reached. `destroy` now redirects to Cycle 02, and `together` sits behind `openFinal5()`, whose only caller is overridden in `src/cycle-02/04-restructured-route.js`. Do not delete or rewire this without the owner's decision.

### Saves

| localStorage key | Contents |
| --- | --- |
| `hm` | autosave and Continue slot (`SAVE_KEY`, version 2) |
| `hmCP` | final-choice checkpoint |
| `hmEnd` | endings found |
| `hmJB` | journal wiped on entering Cycle 02 |

`S` and `T` are saved as JSON, so store only plain data in them: no functions, DOM nodes, `Map`/`Set`, or meaningful `Infinity`/`undefined`.

`tools/autosave.test.mjs` extracts the code between the `/* ===== AUTOSAVE V2:` comment and `function openMenu(`, then runs it against a fake state object. Keep both markers, and add any new global used there to the test harness.

## Coding conventions

- Match the existing compact style: two-space indent, single quotes, semicolons, little whitespace, short names, data-driven object literals.
- Reuse the shared helpers: `say`, `addNote`, `showNote`, `openModal`/`closeModal`, `openDial`, `heal`, `sfx`, `tone`, `noise`, `rect`, `changeRoom`.
- Open dialogs through `openModal(id,keyHandler)` so movement stops and keys route correctly. Text inputs inside dialogs must stop key events from reaching the game.
- Scale movement and timers by `dt`.
- Wrap `localStorage`, audio and speech calls so that a failure never stops the game.
- Keep diffs focused. Do not reformat, reorder or rename code you are not otherwise changing.
- Do not add dependencies, frameworks or a bundler without approval.

## Gameplay preservation

Unless the owner asks for a gameplay change, refactors and visual work must leave these unchanged:

- Puzzle solutions, clues, item requirements, room connections and stage order. A solution also appears in notes, dialogue and `hintN()` text, so an approved change must update all of them together.
- Story text, character names, the endings and how each is reached.
- Balance: three hearts, where `heal()` is granted, movement speed, ghost speed and timing, hiding and lure behavior.
- Controls: WASD/arrows, E, H, J/Tab, Esc/P, M, R (Stage 3), plus the touch buttons.
- Mara's recorded voicemails in `audio/`, with browser speech as the fallback.
- Existing players' saves. Keep the storage keys, keep old version 2 saves and legacy stage-only checkpoints loading, and give any new saved field a default on restore. Renaming a room id breaks saves made in that room.

Easily broken behavior to recheck:

- Stage 3: bottles A and B are visible immediately; bottle C appears only under emergency lighting (R); the correct mix is A + C.
- Cycle 02: Cell A accepts **105**; **104** gives ACCESS DENIED.

After any behavior change, play the affected parts of `docs/REGRESSION-CHECKLIST.md` in a browser, including save, reload and Continue, and confirm the console has no errors. Report what was and was not played.

## Visual quality standards

- **Mood:** dark, restrained gothic horror. Near-black scenes, warm lantern light, cold accents for laboratory and machine areas. Avoid bright flat fills, cartoonish styling and emoji.
- **Painted rooms:** every room and the reveal use original paintings in `assets/`, rendered from the Blender models in `art-source/` (see its README). Use no downloaded or AI-generated art, and keep all images under about 6 MB. The old Canvas 2D drawings remain as the fallback when a picture fails to load, so keep them working. Icons are SVG.
- **Canvas:** the logical size is 640×384, drawn at 2× into a 1280×768 canvas with a 5:3 aspect ratio. Use logical coordinates and keep output sharp at 2×.
- **Lighting:** darkness is an overlay cut away by lights. Objects the player needs must be findable by lantern or have a room light or glint. Judge visuals in the running game with the darkness on.
- **UI:** use the CSS variables in `style.css` (`--bg`, `--panel`, `--ink`, `--muted`, `--blood`, `--gold`, `--line`, `--paper`) and the `.card`, `.btn`, `.screen`, `.chip` classes. Story text and headings use `--serif`; controls use `--ui`.
- **Responsive and accessible:** check desktop and a phone-sized touch viewport. Nothing may overflow, be clipped, or sit under the touch controls. Keep visible focus outlines, ARIA labels, 44px touch buttons and `prefers-reduced-motion` support.
- **Performance:** put static detail in `paint` (cached), not in per-frame `draw` functions.

For visual changes, compare before and after screenshots and show them to the owner.

## Safe GitHub workflow

1. Start from a clean, current `main`: `git switch main`, then `git pull --ff-only`.
2. Create a branch such as `feature/<topic>` or `fix/<topic>`. Never commit directly to `main`.
3. Edit `src/`, `index.html` or `style.css`. After a `src/` change, run `npm run build`.
4. Run `npm test`, then playtest as described above.
5. Review `git diff`. Confirm that only intended files changed and the `radostradi` credit is intact. Commit changed sources **together with** the regenerated `game.js`.
6. Push the branch and open a PR that says what changed, what was tested and what was not. CI ("Verify game bundle") runs `npm test` on every PR.
7. **Stop and ask the owner for approval.** Passing CI is not approval.
8. After an approved merge, check that the live site serves the new `game.js` and that the game starts.

Never force-push `main`, rewrite published history, or bypass a failing check. To undo a bad release, prepare a `git revert` on a branch; merging it needs approval too.

If `game.js` has a merge conflict, resolve the conflict in `src/` and rebuild instead of merging the generated file by hand.
