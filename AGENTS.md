# Mini-games

Before editing, identify the affected games and read each game's `AGENTS.md` in full. Read the guide for any additional game before expanding the task. Root-only documentation changes need only this file.

- [Counting Club](counting-club/AGENTS.md) covers the counting worlds, math rules, media and saved progress.
- [Dress Up Friends](dress-up-friends/AGENTS.md) covers the wardrobe, saved outfits and illustrated photos.
- [Hopki](hopki/AGENTS.md) covers the Polish and English collection of short coloring, observation, puzzle and building games.
- [Ski Stars](ski-stars/AGENTS.md) covers the trails, controls, 3D rendering and software fallback.
- [Sylabki](sylabki/AGENTS.md) covers the Polish vowel lessons, activities, speech and saved stars.
- [Tiny Tracks](tiny-tracks/AGENTS.md) covers the railway puzzles, ticket progression and Creative Island.

Reserve top-level directories for games. Each game owns its directory. Its guide takes precedence for files there. If a guide is missing, follow this file and the game's existing conventions. Keep unrelated games untouched. Give a new game its own directory and guide.

## Game folders and offline play

- Open a game's `index.html` directly to play from source. Keep that folder playable offline without a server, installation or build step.
- Edit markup and script order in `index.html`, styles in `styles.css` and behavior in focused files under `src/`. Ordered classic scripts share the page scope and work over `file://`. Load `src/main.js` last.
- Keep each game independent. Store its media in `assets/` and third-party code in `vendor/` with its license. Each game must run with just its own folder.
- Keep game rules independent of the browser so tests can run them directly. Use Node's built-in test runner. Keep each game's tests in its own `tests/` directory and the picker's checks in `fullscreen.test.mjs` beside the root `index.html`.

## GitHub Pages

Publish the repository root directly from `main` using GitHub Pages' **Deploy from a branch** option. Keep the empty `.nojekyll` file at the root so Pages serves the files as written. Games must work without a build step or a custom deployment workflow.

Keep the root game picker in a single `index.html` with inline CSS, images, fonts and their licenses. This convention applies only to the picker. When adding a local game, embed its cover as a data URL and link the whole picture and name to `<game>/index.html`. Use the explicit filename so the link also opens offline.

[Klarowanki](https://klario.pages.dev/) is hosted separately. Keep its cover embedded and mark the link with `rel="external noreferrer"` so it opens directly even from fullscreen. Only playing Klarowanki requires a connection.

Each game's `index.html` is its published entry point at `/mini-games/<game>/`. Use relative paths for scripts, styles and media. Match filename case exactly and avoid leading slashes so paths also work offline. For offline sharing, copy the complete game folder.

## Checks after edits

Run `node --test` from the repository root for all games, or follow the affected game's guide for a focused check. When changing resource paths, test both direct offline play and a local static server under the project path. Report what passed and what remains unverified.
