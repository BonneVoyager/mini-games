Hopki plays local mono 22.05 kHz MP3 recordings without a speech engine or network connection.
Both sets were synthesized offline with Piper.

- The Polish recordings in this folder use [pl_PL-gosia-medium](https://huggingface.co/rhasspy/piper-voices/blob/main/pl/pl_PL/gosia/medium/MODEL_CARD) and its CC0 dataset.
- The English recordings in `en/` use [en_GB-cori-high](https://huggingface.co/rhasspy/piper-voices/blob/main/en/en_GB/cori/high/MODEL_CARD) and its public-domain LibriVox dataset.

The `pl` and `en` tables in [sound.js](../../src/sound.js) give the default scripts.
When the rules change on the hard level, the `hard` table selects a matching recording from `hard/` or `en/hard/`. Other activities reuse the default recording.

Each language has five end-of-round recordings, `cheer.mp3` and `cheer-2.mp3` through `cheer-5.mp3`. The same prompt supplies the caption and recording. All activities share a shuffled set per language, with no repeat between sets.
