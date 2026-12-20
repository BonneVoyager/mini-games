# Hopki

Hopki is a Polish and English collection of short games for children aged 5–7. Follow the repository guide for offline play and tests.

The six images in `assets/renders/` are design references. They show the main menu, the coloring menu and one example per category. Keep the controls separate from the artwork when implementing the game. Use large touch targets, pictures and short prompts in both languages so that beginning readers can play independently.

## Activities and controls

Each category has six activities, three difficulty levels and at least twelve boards per activity. The first three activities use the base script and the next three use its companion. Both take the game index within the category.

- `src/color.js` covers free coloring, matching symbols and symmetry. `src/color-extra.js` covers mixing paints, color memory and stained glass.
- `src/logic.js` covers odd-one-out challenges, differences and mazes. `src/logic-extra.js` covers pairs, firefly sequences and visual clues.
- `src/puzzle.js` covers jigsaws, rotating tiles and swappable strips. `src/puzzle-extra.js` covers tangrams, sliding tiles and transparent layers. Sliding tiles share the twelve pictures in the base script.
- `src/build.js` covers models, patterns and picture stories. `src/build-extra.js` covers ice cream orders, sorting and bridge building.

`src/main.js` handles menus, difficulty, sound settings and the end of each round. Each category supplies a preview and a start function. Activities with timers return a cleanup function from start. Game, level and round numbers start at zero. Keep the current board playable when the screen rotates. Make every drag optional and allow retries without a timer or penalty.

Polish is the default. The home screen offers EN and PL beside sound and highlights the current language. The home and activity menus share one three-star difficulty selector. Hide both selectors during play. Keep menu labels in `src/labels.js` and activity-specific accessible labels in the corresponding game script. Pass the language to each activity independently of its game rules.

Keep the prompts in `src/sound.js` in sync with `assets/audio/` for Polish and `assets/audio/en/` for English. Tap the title to replay the current prompt. Language, sound and difficulty settings persist when storage is available. `src/session.js` validates `hopki.progress`, which remembers the last activity and the next board per activity and difficulty. Partial moves stay in memory. Use the activity timer for delays so switching apps pauses play. The coloring page ends when the player chooses the check mark.

## Checks

Run `node --test hopki/tests/*.test.js` at the repository root. Check all four menus in both languages and complete a round with sound and with sound off. Check portrait and landscape, including a phone-sized screen. The root guide covers file and server checks for changes to asset paths.
