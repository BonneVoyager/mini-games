# Ski Stars

These instructions apply only to `mini-games/ski-stars/`. Keep Ski Stars changes here. Other games have their own instructions.

## Working in this folder

Edit `index.html` directly. It is the complete, playable source. Open it in a browser to play offline. No install, build or server is required.

- The style block and HTML define the responsive menus, controls, score badge and inline SVG artwork.
- The first script contains minified Three.js r146 and its MIT license. Preserve both when editing the game.
- The second script contains the game. Search for the function names below to avoid reformatting the bundled library.
- Keep the game self-contained. If you send a player ZIP, put only `index.html` at its root. Keep this guide with the development copy.

## Gameplay to preserve

Design for a five-year-old. Keep the cartoon skier’s helmet, poles and playful movements. Use large touch targets, a simple Play and Levels menu, and separate music and sound controls.

The skier follows the slope automatically. Each press or swipe moves one lane. Tap the slope or Jump to jump. Keyboard controls are Left/Right or A/D to steer, Space/Up/W to jump, and P/Escape to pause or resume. A child can finish every trail without steering. Missing stars never ends a run.

## Changing the game

- **Courses.** `levels` sets speed, path, lane sequence and pickup tolerance. `prepare()` places two stars per lane entry plus one extra at the start. `jumps` contains zero-based lane-entry indexes. When adding a level, also check the picker, number keys, `preview()`, `lighting()`, `backdrop()`, music and finish flow.
- **Scoring.** `update()` tests proximity and lift. `points()` counts each star once and hides it and its shadow. `effects()` targets the center of `#scoreStar`. Keep the icon and `#score` in one centered, non-wrapping row inside `#count`.
- **Jump timing.** Keep `canJump` in `update()` aligned with `jump()`. A tap near landing queues the next takeoff so children can collect consecutive raised stars.
- **Graphics and sound.** `skier()` builds the rider, `worldPose()` positions the camera and `softDraw()` provides the software fallback. The `sound` module generates music and effects. `glide()` makes the snow swish stronger on turns and quiet in the air.

## Checks after edits

Run the checks relevant to your changes. Report what you tested and which device or browser checks remain open.

1. Open the local HTML offline. Try Play, each level card, pause, replay and Next. The final trail loops to Level 1. Replay starts at zero.
2. Check both steering and jumping with touch and keyboard. Try consecutive jumps on Moonlit Pass and a run without input.
3. Check portrait and landscape layouts at scores 9, 10 and 22. The number previously slipped below the badge. Make sure both digits stay beside the icon and clear of the progress bar.
4. Toggle music and sound separately. Listen for a soft landing and the return of the ski swish.

| Trail | Total stars | Raised stars |
| --- | ---: | ---: |
| Pine Peak | 33 | 6 |
| Cozy Village | 41 | 9 |
| Moonlit Pass | 51 | 14 |

Update these counts if you change the courses.
