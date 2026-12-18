# Tiny Tracks

Open `index.html` directly to play. Keep local assets, relative paths and classic scripts in their current dependency order, with `src/main.js` last. No server, build step or other game is required.

## Railway puzzles

- `src/levels.js` stores the board layouts in landscape order. Clover Valley, Puffin Bay, Autumn Forest and Snowbell Junction have ten puzzles each. A portrait screen rotates the view counterclockwise, keeping square IDs and saved pieces unchanged.
- Snowbell Junction opens at 30 tickets. The star and moon trains have separate routes on 31–34. On 35–37 the stations swap sides and a fixed overpass lets both routes cross. On 38–40 both trains share a bridge budget. Keep the two station symbols visible in either orientation. `src/winter.js` draws snowfall, snow caps, station greeters and connection marks.
- `src/rules.js` owns connections, bridge budgets, deliveries and hints. Keep it independent of the browser. The four bit flags represent the edges of a tile. A movable piece links two edges. Only an overpass has all four, and each train continues straight across its own deck. A tunnel pair opens toward the row below it. Cargo visits the apples before the bakery.
- `src/controls.js` handles rail placement by tapping, drawing and dragging. Keep the same puzzles solvable with taps and swipes. Hints show one possible next move, then apply it on a second tap. No time limits or penalties.
- `src/railway.js` supplies continuous paths for rails and moving cars. Both trains accelerate independently. Only at the overpass does the blue train wait for the red carriage to clear. `src/scene.js` projects and paints the puzzle. `src/train.js` selects angles and colors from the two local train sheets. `src/music.js` holds the six scores and their rhythms. `src/audio.js` synthesizes the instruments and effects through Web Audio after a user gesture.
- `src/ground.js` paints the cached terrain, siding beds and water surfaces. `src/landscape.js` positions the backgrounds, scenery and ambient motion behind the puzzle. Match the anchors to both image sizes when changing a background, and keep the river in the tunnel gap. Check moving parts with reduced motion on and off.
- `src/story.js` selects the mission, guidance and arrival lines and the pastry for each delivery. Keep mission icons, cargo and the final treat in sync. `src/friends.js` handles passenger greetings and boarding. `src/arrivals.js` handles baking and station celebrations. Keep the next puzzle playable immediately, including with reduced motion.
- `assets/voice.js` and `assets/voice-pl.js` hold English and Polish MP3s as base64 with a transcript above each clip. Keep the same cue keys in both files. `src/narrator.js` decodes one line at a time for offline play and lowers the music and effects beneath it. Cancel stale prompts when the player moves on and respect the existing sound switch.

## Map and saves

- `src/map.js` places the stops and runs the map animation only while the map is visible, the route picker is closed and reduced motion is off. Keep the buttons in `styles.css` aligned with each illustration.
- The map's EN / PL switch changes labels and narration together. `src/language.js` owns the switch, names and control feedback. Use `data-pl` for static labels in `index.html` and `railText(en, pl)` for dynamic text. Include both languages in accessibility labels.
- `src/map-scenery.js` and `src/map-water.js` use the original pixel coordinates of `map.webp` and `map-tall.webp`. Update both sets of anchors if you change the artwork. The clean tower in `mill.webp` covers the painted windmill blades behind the rotating sails.
- `src/progress.js` defines sequential unlocks and validates saves. `src/main.js` awards a golden ticket on the first arrival only, after both trains arrive in winter. Replaying a completed puzzle must preserve the current unfinished board. Sound, language, tickets and that board use `tiny-tracks.progress.v1`. Saves without a valid `lang` default to English. The original bonus layout moved to puzzle 37. Preserve its unfinished tracks in `bonusPieces` until the player reaches it.
- `src/creative.js` owns Creative Island, which opens at three tickets. Keep its palette in sync with the rewards for every third ticket. It saves the layout and train color separately in `tiny-tracks.island.v1`. Both modes should remain playable in memory when storage fails.

## Checks

Run `node --test` from the repository root. Check touch and mouse in portrait and landscape, including a rotation during a ride. Try dragging a track from the engine, undo, hints, bridge removal, an ordered delivery, a tunnel and both trains at the crossing. Check replay, reload, sound and editing the island. Switch languages on the map and verify narration and saved progress after reloading. Test offline and on a local server at `/mini-games/tiny-tracks/` when resource paths change.
