const test = require('node:test');
const assert = require('node:assert/strict');
const { statSync } = require('node:fs');
const { join } = require('node:path');
const labels = require('../src/labels.js');
const sound = require('../src/sound.js');

test('both languages cover the same menus, activities and local recordings', () => {
  const games = Object.keys(labels.pl.games).sort();
  assert.equal(games.length, 12);
  for (const language of ['pl', 'en']) {
    sound.setLanguage(language);
    const menu = labels[language];
    assert.equal(menu.categories.length, 4);
    assert.equal(menu.levels.length, 3);
    assert.deepEqual(Object.keys(menu).sort(), Object.keys(labels.pl).sort());
    assert.deepEqual(Object.keys(menu.games).sort(), games);
    assert.deepEqual(Object.keys(sound.prompts).sort(), [...games, 'cheer'].sort());
    assert.equal(sound.prompts.cheer, menu.cheer);
    for (const [id, text] of Object.entries(sound.prompts)) {
      assert.ok(text.trim().length > 0);
      const file = join(__dirname, '../assets/audio', language === 'en' ? 'en' : '', id + '.mp3');
      assert.ok(statSync(file).size > 0, file);
    }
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
