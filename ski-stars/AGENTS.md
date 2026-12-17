# Ski Stars

These instructions apply only to `mini-games/ski-stars/`. Keep Ski Stars changes here. Other games have their own instructions.

## Working in this folder

Open `index.html` directly to play offline. Keep the source files together. No install, build or server is required.

- Edit the markup and inline SVG artwork in `index.html` and responsive styles in `styles.css`.
- `index.html` loads classic scripts in dependency order. They share a page scope so the game works over `file://`. Keep `src/main.js` last. It handles resizing, starts the game and runs the frame loop.
- Preserve `vendor/three.min.js` and its embedded Three.js r146 MIT license. Keep it out of formatting passes.
- GitHub Pages serves this folder at `/mini-games/ski-stars/`. Keep paths to the stylesheet, scripts and Three.js relative to `index.html`.

## Gameplay to preserve

Design for a five-year-old. Keep the cartoon skier’s helmet, poles and playful movements. Use large touch targets, a simple Play and Levels menu, and separate music and sound controls.

The skier follows the slope automatically. Each press or swipe moves one lane. Tap the slope or Jump to jump. Keyboard controls are Left/Right or A/D to steer, Space/Up/W to jump, and P/Escape to pause or resume. A child can finish every trail without steering. Missing stars never ends a run.

## Changing the game

All game scripts below live in `src/`.

- **Rules.** Keep `rules.js` independent of the DOM, Three.js and audio. `levels` sets speed, path, lane sequence and pickup tolerance. `starsFor()` places two stars per lane entry plus one extra at the start. `jumps` contains zero-based lane-entry indexes. `Run.jump()` and `Run.collect()` share the timing threshold for queuing another jump near landing.
- **Scoring.** `Run.collect()` checks proximity and lift and counts each star once. `game.js` connects the simulation to the scene and controls the hints. Its `points()` hides the star and shadow. `effects.js` animates the pickup toward the center of `#scoreStar`. Keep the icon and `#score` in one centered, non-wrapping row inside `#count`.
- **Rendering.** `geometry.js` provides shapes for `skier.js` and `scenery.js`. In `course.js`, `prepare()` builds the trail and `worldPose()` positions the camera. `renderer.js` handles lighting, WebGL and the `softDraw()` software fallback.
- **Menus and input.** `ui.js` owns screen transitions, touch and keyboard controls. `menu.js` draws the cover and level previews. When adding a level, check the picker, number keys, previews, lighting, `backdrop.js`, music and finish flow.
- **Sound.** `audio.js` generates music and effects locally. `menu()` fades the Snowfall theme in and out on the title screen. `roll()` controls trail music. Both follow the music button. `glide()` makes the snow swish stronger on turns and quiet in the air.

## Checks after edits

Run `node --test tests/*.test.mjs` from this directory. Run the browser checks relevant to your changes. Report what you tested and which checks remain open.

1. Open the local HTML offline. Try Play, each level card, pause, replay and Next. The final trail loops to Level 1. Replay starts at zero.
2. Check both steering and jumping with touch and keyboard. Try consecutive jumps on Moonlit Pass and a run without input.
3. Check portrait and landscape layouts at scores 9, 10 and 22. The number previously slipped below the badge. Make sure both digits stay beside the icon and clear of the progress bar.
4. Toggle music and sound separately. If autoplay is blocked, tap the snowy background or music button to start the theme. Check that it fades on Play and Levels and returns on Home. Listen for a soft landing and the return of the ski swish.

| Trail | Total stars | Raised stars |
| --- | ---: | ---: |
| Pine Peak | 33 | 6 |
| Cozy Village | 41 | 9 |
| Moonlit Pass | 51 | 14 |

Update these counts and the expectations in `tests/rules.test.mjs` if you change the courses.
