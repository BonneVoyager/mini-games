# Tiny Tracks

Open `index.html` directly to play. Keep local assets, relative paths and classic scripts in their current dependency order, with `src/main.js` last. No server, build step or other game is required.

## Railway puzzles

- `src/levels.js` stores the board layouts in landscape order. Clover Valley, Puffin Bay and Autumn Forest have ten puzzles each. Snowbell Junction is a bonus after all 30. A portrait screen rotates the view counterclockwise, keeping square IDs and saved pieces unchanged.
- `src/rules.js` owns connections, bridge budgets, deliveries and hints. Keep it independent of the browser. The four bit flags represent the edges of a tile. A movable piece links two edges. Only an overpass has all four, and each train continues straight across its own deck. A tunnel pair opens toward the row below it. Cargo visits the apples before the bakery.
- `src/controls.js` handles rail placement by tapping, drawing and dragging. Keep the same puzzles solvable with taps and swipes. Hints show one possible next move, then apply it on a second tap. No time limits or penalties.
- `src/railway.js` supplies continuous paths for rails and moving cars. `src/scene.js` projects and paints the puzzle. `src/train.js` selects angles and colors from the two local train sheets. `src/music.js` holds the six scores and their rhythms. `src/audio.js` synthesizes the instruments and effects through Web Audio after a user gesture.

## Map and saves

- `src/map.js` places the stops on the two world maps. Match the positions in `styles.css` to the illustration in each orientation.
- `src/progress.js` defines sequential unlocks and validates saves. `src/main.js` awards a golden ticket on the first arrival only, after both trains arrive in the bonus. Replaying a completed puzzle must preserve the current unfinished board. Sound, tickets and that board use `tiny-tracks.progress.v1`.
- `src/creative.js` owns Creative Island, which opens at three tickets. Keep its palette in sync with the rewards for every third ticket. It saves the layout and train color separately in `tiny-tracks.island.v1`. Both modes should remain playable in memory when storage fails.

## Checks

Run `node --test` from the repository root. Check touch and mouse in portrait and landscape, including a rotation during a ride. Try dragging a track from the engine, undo, hints, bridge removal, an ordered delivery, a tunnel and both trains at the crossing. Check replay, reload, sound and editing the island. Test offline and on a local server at `/mini-games/tiny-tracks/` when resource paths change.
