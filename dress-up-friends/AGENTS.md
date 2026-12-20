# Dress Up Friends

Open `index.html` directly for offline play. Keep this folder independent, including its art, sound and fonts. Keep the scripts classic, with `src/main.js` last. The game also opens from the fullscreen Mini Games picker.

Design for a child aged five to seven. Use large picture buttons, a full outfit at all times and no time pressure. Keep English and Polish controls and accessible labels in sync. Each of the four friends has a separate wardrobe and remembers a separate look. Offer twelve choices per category and twelve settings for the finished outfit.

Keep the friends and clothing separate from the controls. Both the wardrobe and the photo must show the selected clothes on the chosen friend. The photo is a local illustration of the toy, with no camera or network access.

The classic scripts in `src/` share the game page. `rules.js` validates the independent looks and album in `dress-up-friends.v1`. Each album entry stores the friend, item numbers, pose and location. Keep item indexes stable. Five-item photos still use the original six shared choices and six heads per friend. New looks store hair, top, trousers, shoes, bag and hat in that order. Use `Dress.piece` to map a friend's choices to matching art and labels.

Leo and Max hold backpacks by the top handle. Mia and Emi carry handbags. Hats are independent of hair. Selecting the current bag or hat again takes it off.

All friends change clothes in the same dressing room. Offer the twelve photo locations only after Done. Keep the last photo location in `place` when switching friends or returning to the wardrobe.

`doll.js` fits the layers to the character. `scenes.js` draws the backgrounds and prints. `assets/clothes.js` and `assets/scenery.js` store WebP data URLs so canvas exports work from disk.

The hand sprite sheet has one column per friend, with relaxed hands above grips. Keep the shoe opening measurements in `shoeFit` aligned with shoe artwork IDs. Check that stitched hems, socks and boot rims meet in all three poses.

`assets/audio.js` stores original synthesized music, effects and English and Polish voice clips as base64 MP3s. Keep each spoken category and place in the same order as `labels.js`. The backpacks category has its own clip. `sound.js` decodes clips on demand. The friend picker loops `fx.theme` and the wardrobe loops `fx.wardrobe` (The Little Button Waltz). Resume each piece from its own position and soften the waltz during speech. Keep both loops silent in the photo scene and album. Show the play music button when the browser requires a tap. Keep rapid taps quiet, avoid overlapping sentences and respect the saved sound toggle for every clip.

Run `node --test` from the repository root. Check touch, keyboard, portrait and landscape, direct folder play and the hosted picker under `/mini-games/`. Check changing and shuffling clothes, switching friends, returning from a scene, sound, language, saving photos and fallback when storage is disabled.
