# Counting Club

These instructions apply to `counting-club/`. Open `index.html` directly to play offline. GitHub Pages serves the same folder at `/mini-games/counting-club/`. Keep file references relative so both work without a build step.

## Design for preschoolers

Keep the playable files, including media, under 10 MB in total. Keep the bright, warm cartoon scenes, rounded Fredoka lettering and big cream buttons with raised edges. Green marks Play and the next step. Leave room around each object so a child can count by pointing. Keep captions, repeatable soft English and Polish voice prompts and reduced motion support.

## How to play

Pick a starting item, animal or place, or tap Surprise Me! Each addition and its matching subtraction use the same subject. The next pair introduces a new one automatically.

The home screen and Settings offer the same EN / PL and one-to-three-star difficulty controls. English is the default for new players and older saves. Keep the choice in `prefs.lang`. Switch text and speech together and preserve the current exercise when changing language.

Tap the action button once per move. In Bunny’s Kitchen and Animal Adventures, children can also tap individual pieces. To add food, they can drag from Add onto the play area. In Magic Jumps, tap the highlighted pad. Choose one of three answers. A mistake triggers a recount and another try without losing progress.

Space or Enter activates a focused button or advances play. Use the right arrow for addition and the left arrow for subtraction. Type the answer digit (0 selects 10 when offered). R repeats instructions with Voice on. The speaker button also replays one prompt when Voice is off. Escape opens Settings during play.

## Where to make changes

Edit the page shell and ordered script tags in `index.html`. Keep responsive layout and CSS animations in `styles.css`. The classic scripts in `src/` share page scope. Load `main.js` last for keyboard controls, resizing and startup.

- **Rules** live in `rules.js` and run without the DOM. `makeDeck()` creates five additions. `makeTask()` pairs each with its inverse subtraction for ten rounds. Level 1 changes by one within 0–5. Level 2 varies the step within 0–5. Level 3 goes up to 10.
- **Progress** lives in `storage.js`. Preserve the `counting-club-1` local storage key and saved deck and round for each combination of world and level. Changing the character or item keeps progress. `drawSubject()` in `rules.js` uses one shuffle bag per world across sessions and levels. Manual picks override the shuffle. Automatic picks exhaust each collection and avoid an immediate repeat across refills.
- **Round flow** lives in `game.js`. It handles instructions, moves, retries, answers and completion. `ui.js` owns navigation, pickers and settings. `effects.js` has shared animation and placement helpers.
- **Worlds** have their own files in `worlds/`. `kitchen.js` handles food and dragging. `animals.js` defines animal prompts and motion. Both use `pieces.js` for object layout and movement. `jumps.js` owns the number line, jump path and character.
- **Languages** live in `language.js`. Keep both sets of captions, button text and accessibility labels in sync. Use the same cue keys across languages. Keep localized subject names in `assets.js`.
- **Media** is cataloged in `assets.js`. Keep each pair of labels, picture and pronunciation together. Append new entries to preserve saved indexes. Store English MP3s under `assets/audio/` and Polish MP3s with matching filenames under `assets/audio/pl/`. Preserve both title images, the Fredoka font, its Polish supplement and `assets/fonts/OFL.txt`.
- **Audio** lives in `audio.js`. Folder play uses a media element for local MP3s because browsers restrict file access through `fetch()`. Hosted play uses Web Audio for voice. Keep speech interruptible and the Voice, Sounds and Music settings independent.

## Checks after edits

Run `node --test tests/*.test.mjs` from this directory. Open `index.html` offline. For changes to media or audio, also check playback at the hosted path. Run the browser checks relevant to the change and report what remains unverified.

1. Test each world, both operations, a wrong answer, Finish and Play again.
2. Check touch, dragging and keyboard controls. Rotate between portrait and landscape. Check 0, 10 and the full jump path.
3. Toggle Voice, Sounds and Music separately. Replay a prompt. Reload mid-session and check progress across games and levels.
4. Test Surprise Me! and manual picks. Check the spoken name and artwork after each pair, retries, and a shuffle refill across Play again.
5. Switch between English and Polski mid-round and after a mistake. Check the prompt and replay language, remaining moves, disabled answers and saved language after reloading.
