# Sylabki

These instructions apply to `sylabki/`. The game is a Polish forest adventure for a five-year-old beginning to read. Open `index.html` directly or serve this folder under `/mini-games/sylabki/`. Use relative paths and classic scripts, with no build step or external dependencies.

## Reading practice

Start with A alone. Introduce U, I, O, E and Y one at a time with a parent's decision. Model a sound in context, let the child repeat it, then have them point to a familiar sign and finally read aloud. Keep the letters uppercase, in plain dark type on matching light backgrounds. Vary positions. Avoid clues based on color or a fixed association with a picture.

Use the friendly orange fox with a blue neckerchief. Keep the forest quiet, the targets large and movement gentle. Respect reduced motion. Give the child unlimited time. Wrong choices lead to a supportive repeat. An adult can judge spoken answers. Never assume that continuing means the child read correctly.

## Game flow and progress

- `src/rules.js` owns the walk and the parent's decision to open the next vowel. Two short scenes lead into pointing and reading. Only choices with multiple signs count as recognition attempts. A missed vowel gets priority in later reviews.
- `src/storage.js` saves settings, per-vowel stars and recognition counts, the highest open level and one current walk under `sylabki-1`. Returning from the menu resumes the same exercise with the same positions and missed signs. Selecting a different level starts another walk. Check saved walks when changing exercise order or length.
- `src/game.js` draws the activities and sequences the prompts. `src/main.js` handles startup, navigation, parent controls and shortcuts. Use 1–3 to point, R to replay, the right arrow to continue and Escape to open or close settings.
- A star means the child finished a walk. Only the parent's checkbox and explicit confirmation in **Dla rodzica** open the next vowel, after at least one walk at the current highest level. Never unlock on a score or timeout.

## Media and checks

Keep the art, fonts and narration local under `assets/`. Each vowel has an isolated recording like `audio/a.mp3` and two spoken contexts like `audio/a1.mp3` with matching images in `art/story/`. Use the selected calm adult narrator. Check pronunciation of each isolated vowel by ear. Preserve both Fredoka files and their license.

`src/audio.js` uses one interruptible media element for speech, including folder play, and synthesizes short effects independently. Manual listening works even when automatic narration is off. Stop old prompts on every exercise change.

Run `node --test tests/*.test.mjs` here or `node --test` from the root. Check the first session, retries, returning to a saved lesson, parent-controlled progression and review. For interface or media changes, verify portrait, landscape, touch and keyboard, and test playback both offline and over HTTP under the project path.
