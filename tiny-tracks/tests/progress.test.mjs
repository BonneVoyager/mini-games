import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = (name) => readFileSync(new URL('../src/' + name + '.js', import.meta.url), 'utf8');
const { journey, tracks } = runInNewContext(
  ['levels', 'rules', 'progress'].map(source).join('\n') + '\n({journey,tracks})'
);

test('language uses English for old saves and preserves a muted, unfinished journey', () => {
  const board = { index: 4, pieces: journey.blank(tracks.levels[4]) };
  const old = { tickets: 4, board, sound: false };
  assert.equal(journey.restore(null).lang, 'en');
  assert.equal(journey.restore(old).lang, 'en');
  assert.equal(journey.restore({ ...old, lang: 'unknown' }).lang, 'en');
  const polish = { ...old, lang: 'pl' };
  assert.deepEqual({ ...journey.restore(polish) }, polish);
});

test('only the next unfinished puzzle earns a ticket, including Snowbell Junction', () => {
  let progress = journey.restore(null);
  assert.equal(progress.sound, true);
  for (let i = 0; i < 31; i++) {
    assert.equal(progress.tickets, i);
    assert.equal(journey.complete(progress, i + 1), false);
    progress.board = { index: i, pieces: journey.blank(tracks.levels[i]) };
    assert.equal(journey.complete(progress, i), true);
    assert.equal(progress.board, null);
    assert.equal(journey.complete(progress, i), false);
    progress = journey.restore(JSON.parse(JSON.stringify(progress)));
  }
  assert.equal(progress.tickets, 31);
  assert.equal(journey.complete(progress, 31), false);
  assert.equal(journey.rewards[3][1], 'Creative Island');
  assert.equal(journey.rewards[30][1], 'Snowbell Junction');
});

test('returning to a puzzle preserves sound and the current railway, even after replaying earlier levels', () => {
  for (const [index, level] of tracks.levels.entries()) {
    const pieces = journey.blank(level);
    const first = tracks.hint(pieces, level);
    pieces[first.id] = first.piece;
    const save = journey.restore({ tickets: index, sound: false, board: { index, pieces } });
    assert.equal(save.sound, false);
    journey.complete(save, index - 1);
    assert.deepEqual(save.board.pieces, pieces);
  }
});

test('an invalid or obsolete board is dropped without losing tickets', () => {
  for (const tickets of [null, '9', -1, 2.5, NaN]) assert.equal(journey.restore({ tickets }).tickets, 0);
  assert.equal(journey.restore({ tickets: 900 }).tickets, 31);
  for (const index of [0, 2, 5, 10, 24, 30]) {
    const level = tracks.levels[index];
    const pieces = journey.blank(level);
    const restore = () => journey.restore({ tickets: index, board: { index, pieces } });
    assert.equal(journey.restore({ tickets: index + 1, board: { index, pieces } }).board, null);
    assert.ok(restore().board);
    if (level.water.length) level.water.forEach((id) => (pieces[id] = 10));
    else if (level.tunnels.length) pieces[level.tunnels[0][0]] = 5;
    else if (Object.keys(level.fixed).length) pieces[Object.keys(level.fixed)[0]] = 0;
    else if (level.rocks.length) pieces[level.rocks[0]] = 5;
    else pieces[0] = 15;
    assert.equal(restore().board, null);
    assert.equal(restore().tickets, index);
  }
});
