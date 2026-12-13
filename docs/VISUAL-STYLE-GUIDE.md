# The Hollow Manor: visual style guide

Status: draft for the owner's approval. The Entrance Hall is the reference room. No other room changes until it is approved.

## The idea

**The manor is a family portrait that has been left in the dark.** Every room should look like an interior painted in oils around 1890, then neglected: brown-black varnish, one honest light source, and something in the composition that should not be there.

The fear comes from what a careful painter chose to include. It does not come from glow, fog, blood or noise.

## What is wrong with the current art

| Problem | Where it shows | Rule that replaces it |
| --- | --- | --- |
| Texture is louder than objects | The herringbone floor is the strongest contrast in the hall | Floors are the quietest surface in a room |
| Mirrored, computed ornament | Rug medallions, wallpaper repeats, rows of identical studs | Ornament is worn, interrupted and never perfectly symmetrical |
| Several viewpoints at once | Floor from above, furniture from the front, side walls in false perspective | One camera for everything, including characters |
| Light without a cause | Blue window wedge, halos, sparkles, an orange pool with no lamp in it | Every light has a visible, believable source |
| Doll-like people | Round eyes, flat faces, identical busts | Faces are mostly shadow; posture carries character |
| Saturated reds and blues | Rugs, armchair, oversized books | One muted accent in each room |
| Effects stacked on effects | Fog, dust, grain, vignette and glow together | At most one atmospheric effect, and only with a reason |

## Camera and scale

- One parallel (orthographic) camera, looking down from the front. No vanishing points.
- The floor keeps the game's exact 640 x 384 coordinates, so collision, doors and puzzle positions do not move.
- Only the back wall is seen face on. Side walls and the near wall are cut through like a doll's house, and show as thick, dark masonry.
- A person is about 52 units tall. Doors are 72 to 78 units, chair seats 15, tables 24. Check every prop against the heroine.

## Colour

| Name | Value | Use |
| --- | --- | --- |
| Varnish | `#0E0B09` | Deepest shadow. Never pure black |
| Bog oak | `#2B2019` | Panelling, doors, heavy furniture |
| Tallow | `#C9A872` | Candlelit highlights |
| Verdigris | `#3C4A43` | Wallpaper, aged metal |
| Slate dusk | `#56616B` | Window light, the laboratory |
| Madder | `#5E2A25` | The one accent: rug, wax, ribbon |

- Shadows lean warm brown, moonlight leans grey. Neither is orange or blue.
- About 70% of a frame is dark, 25% middle tones and 5% light. The light goes where the player should look.
- Nothing in the world is as bright as a flame.

## Light

- Allowed sources: windows, candles, fires, oil lamps, the player's lantern and laboratory lamps. Each one is visible in the room.
- Each room has one key light. Any other light is at most a third as strong.
- Fixed light and its shadows are rendered into the artwork. The lantern stays live, because the player carries it.
- No halos wider than the flame's own height. No drawn beams of light.
- Objects the player needs are found by composition: light falls on them, or other things point to them. The star-shaped sparkle goes.

## Materials

- Wear tells where people were: the floor is pale along the path between doors, and brass is bright only where hands touch it.
- Nothing is perfectly straight or evenly spaced. Frames hang slightly off, boards differ in width, a drawer does not close.
- Texture is visible at close range and disappears at normal viewing size.

## Furniture and storytelling

- A prop model is used once in a room. A second chair is a different chair, or the same chair broken.
- Large empty areas are deliberate. A room has one main group, one quiet counterweight and one wrong detail.
- The wrong detail is never pointed out in text. Examples: one chair facing the wall, one lit candle that nobody lit. It must never suggest a false clue: the hall has exactly three portraits because a puzzle counts them.
- No random scatter of papers, cobwebs, skulls or bloodstains.

## People

- The heroine: long dark travelling coat, hair tied back, brass lantern held low. She reads as a silhouette first. No visible eyes at game scale.
- She is animated from the same camera as the rooms, in four directions, with a weighted walk, a slower idle breath and the lantern arm lagging behind the step.
- The ghost is recognisably a person seen wrongly: correct clothes, wrong stillness. No glowing eyes.
- Portraits share one painter: dark ground, three-quarter pose, light from the upper left, detail only in face and hands.

## Type and interface

- One serif family for story and headings, one plain face for controls.
- Text sits on darkness, without boxes, where it can. No textured or distressed lettering except the title.
- The interface shows only what the player needs at that moment.

## How artwork is made

- Rooms and props are original models, built by scripts in `art-source/` and rendered with Blender. No downloaded models, textures or generated images.
- A light painterly pass removes the clean computer-rendered edge. It must not look like a filter.
- The game loads compressed WebP files from `assets/`. Budget: 250 KB for a room, 6 MB for the whole game. If a picture fails to load, the room must still be playable.
- Blender is needed only to change the artwork, never to build or play the game.

## Is it finished?

1. In a small greyscale thumbnail, can you tell which room it is and where to look?
2. Can you point to the source of every light?
3. Does anything repeat exactly?
4. Would removing an object make the picture better? Then remove it.
5. Are the exits and puzzle objects still findable with the lantern, at default brightness, on a phone?
6. Do collision, labels, clues and saves behave exactly as before?
