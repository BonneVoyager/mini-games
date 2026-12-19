const test = require('node:test');
const assert = require('node:assert/strict');
const { statSync, readFileSync } = require('node:fs');
const { join } = require('node:path');
const labels = require('../src/labels.js');
const sound = require('../src/sound.js');
const cheers = ['cheer', 'cheer-2', 'cheer-3', 'cheer-4', 'cheer-5'];

test('both languages cover the same menus, activities and local recordings', () => {
  const games = Object.keys(labels.pl.games).sort();
  assert.equal(games.length, 24);
  for (const language of ['pl', 'en']) {
    sound.setLanguage(language);
    const menu = labels[language];
    assert.equal(menu.categories.length, 4);
    assert.equal(menu.levels.length, 3);
    assert.deepEqual(Object.keys(menu).sort(), Object.keys(labels.pl).sort());
    assert.deepEqual(Object.keys(menu.games).sort(), games);
    assert.deepEqual(Object.keys(menu.hard).sort(), ['differences', 'maze', 'odd']);
    for (const id of Object.keys(menu.hard)) assert.notEqual(menu.hard[id], menu.games[id]);
    assert.deepEqual(Object.keys(sound.prompts).sort(), [...games, ...cheers].sort());
    for (const [id, text] of Object.entries(sound.prompts)) {
      assert.ok(text.trim().length > 0);
      const file = join(__dirname, '../assets/audio', language === 'en' ? 'en' : '', id + '.mp3');
      assert.ok(statSync(file).size > 0, file);
    }
  }
});

test('wins use five different captions and recordings per language without back-to-back repeats', () => {
  const previous = {};
  for (let cycle = 0; cycle < 10; cycle++) {
    const seen = { pl: new Set(), en: new Set() };
    for (let win = 0; win < cheers.length; win++) {
      for (const language of ['pl', 'en']) {
        sound.setLanguage(language);
        const id = sound.nextCheer();
        assert.notEqual(id, previous[language]);
        previous[language] = id;
        seen[language].add(id);
      }
    }
    for (const group of Object.values(seen)) assert.deepEqual(group, new Set(cheers));
  }
  for (const language of ['pl', 'en']) {
    sound.setLanguage(language);
    const clips = cheers.map(id => sound.prompt(id));
    assert.equal(new Set(clips.map(c => c.text)).size, 5);
    const recordings = clips.map(c => readFileSync(join(__dirname, '..', c.src), 'base64'));
    assert.equal(new Set(recordings).size, 5);
  }
});

test('switching back restores the Polish instructions', () => {
  sound.setLanguage('pl');
  const polish = sound.prompts;
  sound.setLanguage('en');
  for (const id of Object.keys(polish)) {
    assert.notEqual(sound.prompts[id], polish[id]);
  }
  sound.setLanguage('pl');
  assert.deepEqual(sound.prompts, polish);
});

test('each hard instruction matches a local recording in the selected language', () => {
  for (const language of ['pl', 'en']) {
    sound.setLanguage(language);
    for (const id of Object.keys(labels[language].games)) {
      const basic = sound.prompt(id, 0);
      assert.deepEqual(sound.prompt(id, 1), basic);
      assert.equal(basic.text, sound.prompts[id]);
      const hard = sound.prompt(id, 2);
      const changed = ['signs', 'odd', 'differences', 'maze', 'jigsaw', 'turn', 'strips',
        'blocks', 'pattern', 'tangram', 'ice', 'sort', 'bridge'].includes(id);
      assert.equal(hard.text !== basic.text, changed);
      const folder = language === 'en' ? 'assets/audio/en/' : 'assets/audio/';
      assert.equal(hard.src, folder + (changed ? 'hard/' : '') + id + '.mp3');
      assert.ok(statSync(join(__dirname, '..', hard.src)).size > 0);
    }
  }
});
