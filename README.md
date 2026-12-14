# The Hollow Manor

A browser-based horror puzzle game hosted at https://hollowmanor.radostradi-pogo.workers.dev/.

## Safe source layout

The playable game is still served from **game.js** via **index.html**, exactly as before. The source is now maintained in **46 small, ordered sections** inside `src/`:

- `src/stages/` — Stage 1–6 scenes, expansions and side quests
- `src/cycle-02/` — second-cycle rooms, cell block and reveal
- `src/maze/` — the maze, switchboard, rooms and Unwinder
- `src/puzzles/` — cross-stage interactions and puzzles
- `src/art/` — materials, architecture, rooms, characters, furniture and interface surfaces, drawn in code, plus `10-painted-data.js` to `12-painted-changes.js`, which show the pre-rendered rooms and heroine
- `assets/` — the pre-rendered pictures
- `art-source/` — the Blender and canvas scripts that make them (see below)
- `src/core/` — shared game state, UI, rendering and controls
- `src/endings/` — ending screens and checkpoints

The **exact execution order** is in [tools/game-sources.json](tools/game-sources.json).

### Editing the game

1. Edit the relevant file inside `src/` (do **not** edit `game.js` directly).
2. Run `npm run build` to regenerate the deployable `game.js`.
3. Run `npm test` to verify that the generated bundle is synchronized and JavaScript syntax is valid.
4. Commit the source file(s) **and** the updated `game.js`.

No `npm install` is necessary. Node.js 22 or newer is recommended.

### Why the browser still loads one file

The original game is wrapped in **one immediately invoked function** and shares variables and functions across every stage. Changing this to native ES modules would change lexical scope, initialization order, and event behavior. Rather than risk a regression, we first split the **editable source** by stage and use a deterministic, dependency-free concatenation build. This retains the **exact same JavaScript bytes** at the time of restructuring, and does not alter the Cloudflare deployment configuration.

**These source files are ordered build sections, not individually executable JavaScript/ES modules.** Do not import them as standalone scripts or reorder them without checking cross-stage dependencies. A later migration to native imports/exports should be a separate, thoroughly tested project.

### Validation

- `npm test` verifies that all source files reconstruct `game.js` byte-for-byte and checks JavaScript syntax.
- The GitHub workflow runs these checks automatically on pushes and pull requests.
- [docs/REGRESSION-CHECKLIST.md](docs/REGRESSION-CHECKLIST.md) provides the manual gameplay checks to perform after behavior-changing edits.

Prior-version backups are always available as ZIP archives of immutable Git commits.

### Display and sound options

The pause menu has volume, brightness, voice-over and **Reduced effects**, which turns off camera shake, flashes, flicker and film grain. Reduced effects starts switched on when the system asks for reduced motion. These choices are kept in the browser under the key `hmOpts`, apart from the saved game.

### Assets and licences

There are no third-party assets. Every picture is drawn by the code in `src/art/` and `style.css`, or modelled, lit and rendered by the scripts in `art-source/`; no downloaded models, textures or generated images are used. Blender runs those scripts and is not needed to play or build the game. If a picture in `assets/` fails to load, the game draws the old version of the room instead. Every sound effect and room tone is synthesised in the browser. Text uses fonts already installed on the player's device, so nothing is downloaded or redistributed. `audio/mara1.mp3` to `mara3.mp3` are the game's own recordings. The game also asks for `mara4.mp3`, `whisper.mp3` and `child.mp3`, which have never been in this repository; until they are added the browser's speech voice speaks those lines.

### Autosave and Continue

The game automatically saves to this browser's local storage at each room transition, at stage entrances, after interactions, about every four seconds of active play, and when the page is hidden or closed.

Continue restores the current room, position, health, collected items, notes, lighting, and stage-specific puzzle progress. Older stage-only saves remain supported: they resume from their original stage entrance.

Autosave is local to this browser/device and does not synchronize across devices. Starting a New Game replaces the previous Continue slot; ending records remain separate. Clearing browser storage or ending a private browsing session may erase progress.

The JavaScript build check and save-game regression tests run together through npm test.
