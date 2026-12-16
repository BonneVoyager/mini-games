import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url));
const { translations, labelSets, prefix, voices, voicePath } = runInNewContext(
  [
    read('src/assets.js'),
    read('src/language.js'),
    '({ translations, labelSets, prefix, voices, voicePath })'
  ].join('\n'),
  { prefs: { lang: 'en' } }
);

test('Polish covers all English screens, actions and subject names', () => {
  function compare(en, pl, path) {
    assert.equal(typeof pl, typeof en, path);
    if (typeof en === 'string') assert.ok(pl.trim(), path);
    if (typeof en === 'object') {
      assert.deepEqual(Object.keys(pl).sort(), Object.keys(en).sort(), path);
      for (const key of Object.keys(en)) compare(en[key], pl[key], path + '.' + key);
    }
  }
  compare(translations.en, translations.pl, 'screens');
  labelSets.forEach((items, world) => {
    items.forEach(({ en, pl }, i) => {
      const cue = prefix[world] + i;
      compare(en, pl, cue);
      assert.ok(voices[cue], cue);
    });
  });
});

test('every voice cue has separate local English and Polish recordings', () => {
  for (const [cue, path] of Object.entries(voices)) {
    assert.equal(voicePath(cue, 'en'), path);
    const polish = voicePath(cue, 'pl');
    assert.match(polish, /^assets\/audio\/pl\/[^/]+\.mp3$/);
    const en = read(path);
    const pl = read(polish);
    assert.ok(en.length && pl.length && !en.equals(pl), cue);
  }
});
