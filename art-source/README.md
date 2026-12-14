# Art source

The scripts here make the files in `assets/`. They need Blender 5.2 and, for the two drawn textures, Chrome driven by Playwright. Nothing is downloaded: every shape, pattern and face is built by the scripts.

Set `HM_OUT` to a scratch folder for the large intermediate pictures, then run in this order:

```bash
node art-source/textures/make.mjs                                              # carpet, wallpaper, floor wear
blender -b --factory-startup -P art-source/portraits.py                        # the three sitters, three gazes each
HM_SPP=420 blender -b --factory-startup -P art-source/foyer.py -- all          # the hall, by night and by lantern
HM_SPP=128 blender -b --factory-startup -P art-source/heroine.py -- sheet      # every frame of the heroine
blender -b --factory-startup -P art-source/pack.py                             # grade, pack and write assets/*.webp
```

Every other room is a function in `rooms_1.py` to `rooms_7.py`, built from the shared helpers in `kit.py`:

```bash
blender -b --factory-startup -P art-source/room.py -- library look             # quick preview
blender -b --factory-startup -P art-source/room.py -- library all              # night, lantern, outlines and every changing piece
blender -b --factory-startup -P art-source/pack_rooms.py -- library            # write assets/library-*.webp and its entry in 10-painted-data.js
```

A room is painted twice, by night and by lantern. `solid` marks furniture the heroine can walk behind, `state` a piece that appears or changes with the story, and `sprite` a piece the game moves. `src/art/12-painted-changes.js` says when each piece is shown. Run `npm run build` after packing.

The last scene is seen closer and has its own script: `blender -b --factory-startup -P art-source/reveal.py -- reveal all` writes `assets/reveal-*.webp`.

`foyer.py -- look night` and `heroine.py -- look` give quick previews. `HM_SPP` sets the number of samples.

The rooms keep the game's exact layout: one metre is 40 units wide, and the camera looks down at 45 degrees. `P(x, y, z)` in `lib.py` turns a position in the game into a position in the scene.
