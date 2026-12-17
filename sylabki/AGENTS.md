# Sylabki

These instructions apply to `sylabki/`. The game is a Polish forest adventure for a five-year-old beginning to read. Open `index.html` directly or serve this folder under `/mini-games/sylabki/`. Use relative paths and classic scripts, with no build step or external dependencies.

## Reading practice

Start with A alone. Introduce U, I, O, E and Y one at a time with a parent's decision. Model a sound in context, let the child repeat it, then have them point to a familiar sign and finally read aloud. Keep the letters uppercase, in plain dark type on matching light backgrounds. Vary positions. Avoid clues based on color or a fixed association with a picture.

Stage 2 follows a completed walk with Y and an adult's confirmation. Begin with repeated vowels (AA, AAA), then different pairs (AU), then triples (AOU, UAU). Speak each sound separately from left to right. Highlight the matching letter only during modelling and checking. Never reveal the right board while asking the child to choose. Let a child read independently before playing the answer.

The seven stages are the game's learning path. From stage 3 onward each walk has two models, three choices and two independent readings. Pictures give context during modelling and matching. Remove them for independent reading.

- Stage 3 pairs animal calls with illustrations. Read each call as one unit.
- Stage 4 introduces open syllables in groups with P, M, B, L, F, W, T and D. Play each syllable as a whole. Compare it with familiar syllables sharing its vowel.
- Stage 5 joins familiar open syllables into words. Mark each syllable as it plays, then say the whole word naturally. All current words split into two-letter syllables.
- Stage 6 starts with a vowel followed by an open syllable. Compare closed syllables with their reversals (AM and MA), then introduce DOM, UL, BUT and DYM. UL uses different clips for the syllable and the word.
- Stage 7 moves from one sentence to two. Alternate who has each object. Keep both sentences visible during comprehension questions and read only the question before the child chooses.

Use the friendly orange fox with a blue neckerchief. Keep the forest quiet, the targets large and movement gentle. Respect reduced motion. Give the child unlimited time. Wrong choices lead to a supportive repeat. An adult can judge spoken answers. Never assume that continuing means the child read correctly.

## Game flow and progress

- `src/rules.js` lists all seven stages and their vocabulary, handles attempts and decides what can be unlocked. Only choices with multiple signs or pictures count as recognition attempts. Preserve level keys when updating the curriculum.
- `src/storage.js` keeps `sylabki-1`. Old single-stage saves become stage 1. Earlier two-stage saves keep later stages locked. Save audio settings and the active stage once, then store levels, scores and one walk per stage in `prefs.stages`. Switching stages preserves every walk. Choosing a different level within one stage starts a new walk there. Update saved walk validation when changing content or exercise order.
- `src/game.js` draws the activities and sequences the prompts. `src/main.js` handles startup, navigation, parent controls and shortcuts. Use 1–3 to point, R to replay, the right arrow to continue and Escape to open or close settings.
- A star means the child finished a walk. Only the parent's checkbox and explicit confirmation in **Dla rodzica** open the next level or stage after completing the previous one. Never unlock on a score or timeout. **Graj** resumes the active stage directly.

## Media and checks

List all seven classic scripts from `src/stages/` in `index.html` before `src/media.js` and load `src/main.js` last. Each registers its walk generator, prompt, pronunciation and rendering on its entry in `stages`. Keep walk generation independent of the DOM.

Start downloading all lesson media in the welcome screen over HTTP. Keep the menu playable while the downloads finish. `src/media.js` derives the file list from the vocabulary and keeps speech clips for the page session. Use the original relative paths for local play and for clips that have not finished downloading. When adding media, update the list and the coverage test as needed.

The first stage uses `art/story/` and `art/sign.webp`. Stages 2–7 share `art/sequences/board.webp` and some instructions in `audio/sequences/`. Reuse individual vowel recordings for the sequences, `audio/open/` for building words, and `art/words/` for nouns in later exercises. Keep the remaining stage media under the matching slug in `assets/art/` and `assets/audio/`.

Keep the art, fonts and narration local under `assets/`. Each vowel has four isolated takes (`audio/a.mp3`, `a-2.mp3`, `a-3.mp3`, `a-4.mp3`) and two spoken contexts (`audio/a1.mp3`, `a2.mp3`) with matching images in `art/story/`. Use the selected calm adult narrator. Check pronunciation of each isolated vowel by ear. Preserve both Fredoka files and their license.

`src/audio.js` uses one interruptible media element for speech, including folder play, and synthesizes short effects independently. Draw from a separate shuffle for each vowel at playback time. Use all four takes before refilling and avoid immediate repeats. Manual listening works even when automatic narration is off. Stop old prompts on every exercise change.

Loop `assets/audio/forest.mp3` only on the welcome screen. Pause on leaving the menu or hiding the page. Keep the saved music preference independent of voice and effects. If autoplay is blocked, the note button starts playback with one tap.

Run `node --test tests/*.test.mjs` here or `node --test` from the root. Check older saves, retries, independent resumptions and parent-controlled progression. Verify portrait, landscape, touch and keyboard. Test offline and over HTTP under the project path. Check that a fresh HTTP page requests all stage media in the menu and that switching stages after download needs no further requests. Verify that leaving mid-prompt stops speech and highlighting.
