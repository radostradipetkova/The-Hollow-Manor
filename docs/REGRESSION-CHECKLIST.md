# Gameplay regression checklist

Use these checks after any change to gameplay, rendering or the interface. Passing `npm test` does not replace them.

- [ ] Title, Start, Continue, options and saved progress work
- [ ] Intro cards advance and Mara's voice-over plays (or falls back cleanly)
- [ ] Stage 1: library puzzle, safe, candles and the exit work
- [ ] Stage 2: corridors, carried candle, paranoia and portrait logic work
- [ ] Stage 3: bottle A and decoy B appear immediately; bottle C only appears with emergency lighting (R)
- [ ] Stage 3: red-light board, correct A+C combination and pressure/experiment puzzles work
- [ ] Stage 4: nursery, music box, seance and hide-and-seek dolls work, with the two side quests in either order
- [ ] Stage 5: mirror-realm logic and letter side quest work
- [ ] Stage 6: at the great door the prompt reads "Place the seals" and E opens the four-seal panel; a wrong code flares red and can be retried; Esc closes it and E reopens it; the right code opens the door and E goes through. A locked door never takes the E prompt from something usable beside it
- [ ] Stage 6: memory shards, final confrontation, choices and ending screens work
- [ ] Cycle 02: Cell A accepts **105**; **104** gives ACCESS DENIED
- [ ] Cycle 02: other cell codes, radio knobs, tape locker and recording order work
- [ ] Cycle 02: no recording timestamp or radio frequency appears in the journal or hints; the control-room screens still show each letter and time after the puzzle
- [ ] Cycle 02: Cells A to D give 80, +15, -4 and +0.7; the radio accepts 91.7
- [ ] Cycle 02: the name-tag panel rejects a wrong order without losing tags, keeps placements after Step back and reload, and accepts only the right order before the lever
- [ ] Maze route: room traversal, all ten parts, the descent, Unwinder assembly and finale work
- [ ] Maze, switchboard (m1): each live plate (two strips, seven panels) shows three states, also outside the lantern and with Reduced effects: dead (dark lamps, no arcs), warning (amber pulses and sparks), live (blue-white arcs, lit floor, buzzing); the drawing matches when it hurts and when its wire can be taken
- [ ] Maze, switchboard (m1): each substation has four sockets, one per wire, tagged with its code; a substation accepts only its own four wires; a wrong batch, a wrong or unfinished repair, Step back and reload all send the wires back to the floor; a wire on a plate is taken only standing on the plate while it is dead; the master cabinet opens only with all four substations live and the bus in the right order; the casing is taken by hand, once
- [ ] Maze, statues (m7), five ghosts (m10), garden (m6), chapel (m4) and vault (m8): each part is taken by hand, once, and survives a reload; the five ghosts reset when you leave the room
- [ ] Maze, elevator (m9): the lift needs the counterweight and the fuse before Repair; Repair opens the gate but gives no part; B1 to B4 can be visited in any order, each trip is steered with the brake, and careful driving gets through without a hit
- [ ] Maze, elevator floors: B1 shutters, B2 steam rows (one dry plate per row), B3 shadow (alcove hides you, the pipe draws it off, four screws) and B4 hatch each give one seal by hand; seals and part-done floors survive a reload
- [ ] Maze, failing ascent: the upper-landing button is locked until all four seals; a needle left in a hatched zone fails the stretch and restarts it; the last heart is never taken; the cabinet then opens and the winding key is taken by hand, once
- [ ] Maze, the last staircase: needs all ten parts; a fall costs one heart and returns her to the last landing; Esc and reload resume at that landing; after the descent the stairs lead straight down
- [ ] Doors, everywhere: walking against a doorway never changes the room; standing at it shows "E Enter <room>" or "Return to <room>"; E goes through; locked doors refuse with their message; holding E on arrival does nothing; touch E works
- [ ] Maze, switchboard (m1): a wire plugged into socket 1 leaves the tray; after the master breaker no plate hurts, also after a reload and a revisit
- [ ] Maze, vault (m8): the banded lockbox shows no numerals; any arrangement with one unbroken groove from bolt to catch opens it
- [ ] Maze, timed hazards (m2, m6, m9, lift B1 and B2): each shows a clear warning and a clear live state in the dark and with Reduced effects; damage only while live
- [ ] Maze, lift: after boarding at the upper landing or on B4 and stepping back, she can walk away; Stop is disabled while the cage docks; a revisited floor says you have been here before
- [ ] Close-ups (lift machinery, cage, shaft, balance, substations, master cabinet, descent) fit a phone held sideways with 44 px buttons and no errors
- [ ] Sound/music toggles, touch controls, keyboard input and pause/menu behavior work
- [ ] No console errors; latest deployment serves the new `game.js` and audio assets

## Visual remaster, December 2026

Compared with production commit `13a34c8e0a68fb8eec55af54341a23a4389030dd`.

### Played

An automated player ran the local build in Chrome on Windows. It walked with the real movement keys, so collision and locks applied, and it worked the puzzle screens through their own keys and buttons.

- New Game to the "remember" ending, through every stage, Cycle 02 and all ten maze rooms. The run was done in parts, each continuing the save from the part before.
- Both Stage 4 side quests, the Stage 5 letter, and the journal being wiped and recovered.
- Reload and Continue at least once in every stage.
- The "accept" ending from the final choice, and the "rescue" ending from the last scene with fewer than five fragments.
- Stage 3: A and B visible at first, C only with R, A+B rejected, A+C accepted. Cell A: 104 denied, 105 accepted.
- Saves written by the production version, one per chapter, and the older stage-only saves.
- Game over and retry, brightness, and the thumb pad on an emulated phone, including sliding between arrows.
- Every room and puzzle screen was looked at on desktop, and a selection in portrait and landscape phone sizes.

### Not played

- A real phone or tablet, Safari or Firefox.
- A complete playthrough by touch.
- The sound was not judged by ear. It was only checked to run without errors.
- Screen readers.
- Endings `destroy` and `together`, which cannot be reached in the current story route.

### Known limits

- `audio/mara4.mp3`, `audio/whisper.mp3` and `audio/child.mp3` are requested but do not exist in the repository, so the console shows a 404 and the browser's voice reads those lines. Production does the same.
- The title counts endings "of 5", but three can be reached.

Before and after pictures are in [docs/remaster](remaster).

## Painted rooms

- [ ] In every room, the things that change do change: opened drawers, moved rocks, lit lamps, placed dolls, grown plants, filled seals
- [ ] The heroine passes behind and in front of furniture without being cut wrongly
- [ ] Stage 3: the third bottle and the hidden writing show only under emergency light; Stage 4: hidden writing still adds its journal note
- [ ] The maze warns before every danger: rails spark, steam gathers, dust falls; chalk crosses mark used doors
- [ ] The reveal plays through: the glass cracks and breaks, she walks over, and the hand prompt appears

## Painted Entrance Hall

- [ ] Portraits, rocking chair, roses and the loose board respond; all four doors open or refuse as before
- [ ] The heroine faces and walks correctly in four directions and passes behind and in front of the chair and table
- [ ] Brightness and Reduced effects change the room; with a file from `assets/` blocked, the older drawn room appears and nothing crashes
