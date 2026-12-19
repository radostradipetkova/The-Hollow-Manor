# QA report: bugs pass (branch `fix/bugs-pass`), 15 December 2026

This report covers the seven sections of the owner's bug list. All tests ran against this branch in Chromium through Playwright, from a local static server. Desktop was 1280×860. The phone test was 812×375 landscape with touch.

**Status: not a stable release.** The automated checks below pass. However, the full clean playthrough of every stage and every ending was **not** done (see "Not tested"). Do not merge until the owner has played it.

## 1. Substation tray and lag

| Bug | Cause | Fix | Test | Result |
| --- | --- | --- | --- | --- |
| A wire plugged into socket 1 stayed in the tray | The tray checked whether the socket number was truthy, and socket 1 is index 0 | Check "not plugged in" instead | All 16 sockets in all four substations; the held wire is not shown in the tray | Pass |
| The substation and master panels were slow | The room kept redrawing behind the full-screen close-up, and the panel redrew every frame | Draw the room once while a close-up covers it; redraw a panel only when its state or the held wire moves | Profiled under 4× CPU throttle | Pass. The panel went from busy most of each frame to almost idle, about 6 ms per frame |

## 2. Hazards after the master breaker

| Bug | Cause | Fix | Test | Result |
| --- | --- | --- | --- | --- |
| The plates still hurt after the breaker | Only the drawing was switched off; the hazard list stayed live | Empty the hazard list once the breaker is home | Walked every plate after the master, after taking the casing, after a reload and on a revisit | Pass: hearts 3 → 3 each time |

## 3. Vault lockbox numerals

| Change | Test | Result |
| --- | --- | --- |
| No numerals on the plates; one even groove width | Screenshot and screen-reader label | Pass |
| The lockbox traces the groove from the bolt housing to the catch, instead of checking hidden plate numbers | New unit test: all 24 orders of the straight plates are accepted; every swap of bent plates is rejected; a gap in any cell is rejected | Pass |
| Played in the game | Solved from the real scramble in 10 slides; one slide short does not open; reset works | Pass |

## 4. Doors only with E

Walking into any doorway used to move you to the next room at once. Doors now show a prompt ("Enter <room>", "Return to <room>" or the door's own label), and E goes through. Locks, lock messages, the maze's chalk marks, the shifting corridors of Stage 2 and the exit all use the same handler as before. E ignores key repeat, and a door does not respond for a moment after you arrive.

| Test | Result |
| --- | --- |
| All 72 doors in 40 rooms: walking against each door | Never changes the room. Pass |
| Each visible door shows its prompt | Pass. Two doors are hidden on purpose, behind a secret draught and a blocking statue |
| E on 57 unlocked doors | All went through. Pass |
| E on 15 locked doors | All refused with their message. Pass |
| Holding E for 0.9 s on arrival | Nothing happened. Pass |
| Going back through the arrival door | 33 doors returned correctly. 5 are locked from the other side by design (for example, the cellar from the foyer). Pass |
| New Game: walk into the first door, then press E | Stays in the foyer, then E enters the library. Pass |

## 5. Greenhouse grate and timed hazards

| Bug | Cause | Fix | Result |
| --- | --- | --- | --- |
| The greenhouse grate was never drawn | The garden puzzle replaced the room's overlay and dropped the hazard drawing | A late pass restores the hazard drawing in any room that lost it | Pass |
| Steam grates in the boiler room, greenhouse and lift B2 had almost no visible warning | — | Pale rim and wisps for the warning; a dense steam bank when live; a hiss that grows as you get nearer | Pass |
| The shaft's falling stone was nearly invisible | — | Dust column, falling grit and rubble; a rumble you can hear | Pass |

Brightness was measured in each hazard area with the player away. The numbers are dead / warning / live:

| Room | Normal | Reduced effects |
| --- | --- | --- |
| Boiler room (m2) | 5/20/68 | 3/20/72 |
| Greenhouse (m6) | 8/25/55 | 8/31/54 |
| Shaft (m9) | 10/17/38 | 9/21/43 |
| Lift B2 | about 8/26/52 | about 8/30/47 |

## 6. Visual polish

There is a new shared set of materials in `src/maze/11-closeups.js`: patinated brass, cast iron, enamel dials under glass, glazed porcelain, slate, oak, felt, wire rope, rivets, bolts and engraved tags. Static parts are painted once and cached.

**Repainted:**
- **Lift machinery.** Before, it was flat boxes and lines. Now:
  - a counterweight drops onto its sprung cradle and settles;
  - a fuse slides into porcelain clips and a hinged cover swings shut;
  - a brass relay's lever pulls the armature down, the contacts spark and a pilot lamp warms;
  - a riveted scissor gate folds open while the sheave turns.
- **Cage panel and shaft console:** brass, enamel and glass.
- **Shaft:** stone walls with depth haze.
- **Chapel balance:** stone arch, candles, turned brass pillar, an equilibrium needle over a scale, chains, carved stones and a felt tray.
- **Substations and master cabinet:** wood and Bakelite, porcelain, brass and slate.
- **Stair descent:** stone treads, worn nosing and iron handrails.
- **Lift floors:** riveted bulkheads, and steam sized to each grate.

**Checked and left as they were:** the vault's three lockboxes and door, and the name-tag machine. Both were already painted in materials at the vault's standard.

**Not repainted (honest gap):**
- the cell, radio and clock panels;
- the statues and ghosts;
- the greenhouse plant growth states;
- the B1 and B3 floor rooms. These have no Blender painting, only the older drawn room with the new riveted bulkheads. A painting would mean new Blender work in `art-source/`.
- the older maze screens (the Unwinder buttons and the timing bar).

## 7. Lift audit

| Defect | Cause | Fix | Retest |
| --- | --- | --- | --- |
| After boarding at the upper landing (or on B4) and closing the panel, she could not walk away | Boarding put her 26 px up, inside the back wall | She now stands on the gate's sill | Walked 73 px away. Pass |
| Stop worked while the cage was docking, after the panel had said the bolts were home | Escape was blocked during docking, but the Stop button was not | Stop is disabled during docking | Arrived at B4. Pass |
| Revisiting a floor repeated the first-visit text | The floor was marked as seen before the check | Check first, then mark | The second visit to B1 says you have been here before. Pass |

**Checked and found sound:**
- floors chosen in any order;
- the landing button stays locked until all four seals;
- Stop and Escape mid-trip;
- a hit on the last heart;
- climb progress kept across Stop and a reload;
- a fall costs a heart but never the last one;
- the winding key is given once (and given again on load if a reload beats its delay);
- the panel listeners are attached once;
- timers are clamped while the tab is hidden.

## Regression and performance

- `npm test`: 21 passing, 0 failing.
- Bundle rebuilt from `src/`. The credit is intact: `CREDIT_NAME` is "radostradi".
- No console errors in any run.
- Frame times on the phone-sized view, average:
  - close-ups: about 6 ms; master cabinet 12.8 ms;
  - descent: 12.3 ms (p95 18.1);
  - desktop room view: 11.4 ms.
- On the phone, every new close-up fits without scrolling, with 44 px buttons. The exception is the descent, whose help line scrolls by 13 px. That was already so before these changes, and the controls stay visible.

## Not tested

- A full clean New Game through Stages 1–6, Cycle 02, the maze and the reveal. Each part was tested from saves or set state, not in one continuous run.
- Reaching each ending (accept, rescue, remember) in play after these changes.
- Real phones and Safari or Firefox. Tests used Chromium with touch emulation.
- Audio by ear. Sound calls run without errors, but levels were not listened to.
- The fallback renderer (painted images blocked) for the new close-ups. They do not use the paintings.
