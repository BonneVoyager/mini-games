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
  for (let i = 0; i < tracks.levels.length; i++) {
    assert.equal(progress.tickets, i);
    assert.equal(journey.complete(progress, i + 1), false);
    progress.board = { index: i, pieces: journey.blank(tracks.levels[i]) };
    assert.equal(journey.complete(progress, i), true);
    assert.equal(progress.board, null);
    assert.equal(journey.complete(progress, i), false);
    progress = journey.restore(JSON.parse(JSON.stringify(progress)));
  }
  assert.equal(progress.tickets, 40);
  assert.equal(journey.complete(progress, 40), false);
  assert.equal(journey.rewards[3][1], 'Creative Island');
  assert.equal(journey.rewards[30][1], 'Snowbell Junction');
});

test('the original unfinished bonus waits for its board at puzzle 37 through saves and replays', () => {
  const pieces = Array(25).fill(0);
  pieces[12] = 15;
  pieces[0] = 10;
  pieces[1] = 12;
  let save = journey.restore({ tickets: 30, sound: false, lang: 'pl', board: { index: 30, pieces } });
  assert.equal(save.board, null);
  for (let index = 30; index < 36; index++) {
    save.board = { index, pieces: journey.blank(tracks.levels[index]) };
    save = journey.restore(JSON.parse(JSON.stringify(save)));
    assert.equal(save.board.index, index);
    assert.equal(journey.complete(save, 29), false);
    assert.equal(journey.complete(save, index), true);
  }
  assert.equal(save.board.index, 36);
  assert.deepEqual(save.board.pieces, pieces);
  assert.equal(save.sound, false);
  assert.equal(save.lang, 'pl');
  assert.equal(save.bonusPieces, undefined);
  assert.ok(journey.complete(save, 36));
  assert.equal(save.board, null);
  const finished = journey.restore({ tickets: 31 });
  assert.equal(finished.tickets, 31);
  assert.equal(journey.complete(finished, 30), false);
  assert.equal(journey.complete(finished, 31), true);
});

test('each winter color becomes available on Creative Island with the corresponding ticket', () => {
  for (const [tickets, color] of [
    [33, 'pink'],
    [36, 'teal'],
    [39, 'violet']
  ]) {
    assert.ok(!journey.colors(tickets - 1).includes(color));
    assert.equal(journey.colors(tickets).at(-1), color);
    assert.equal(journey.rewards[tickets][0], color);
  }
  assert.equal(journey.colors(40).length, 7);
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
  assert.equal(journey.restore({ tickets: 900 }).tickets, 40);
  for (const index of [0, 2, 5, 10, 24, 30, 34, 36, 39]) {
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

test('a replay resumes without replacing the next ticket board or earning an extra ticket', () => {
  const save = journey.restore({ tickets: 11, lang: 'pl', sound: false });
  for (const index of [11, 1, 0]) {
    const level = tracks.levels[index];
    const pieces = journey.blank(level);
    const hint = tracks.hint(pieces, level);
    pieces[hint.id] = hint.piece;
    journey.remember(save, index, pieces);
  }
  const restored = journey.restore(JSON.parse(JSON.stringify(save)));
  assert.equal(restored.replay.index, 0);
  assert.deepEqual(restored.replay.pieces, Array.from(save.replay.pieces));
  assert.equal(journey.complete(restored, 0), false);
  assert.equal(restored.tickets, 11);
  assert.equal(restored.replay, undefined);
  assert.equal(restored.board.index, 11);
  assert.deepEqual(restored.board.pieces, Array.from(save.board.pieces));
});

test('corrupted replay data cannot unlock levels or discard a good puzzle', () => {
  const pieces = journey.blank(tracks.levels[3]);
  const board = { index: 3, pieces };
  for (const index of [null, '1', -1, 1.5, 3, 5, 500]) {
    const replay = { index, pieces };
    const save = journey.restore({ tickets: 3, board, replay });
    assert.equal(save.replay, undefined);
    assert.equal(save.board, board);
  }
  for (const cells of [null, {}, Array(9), [15, 3, 3], [NaN]]) {
    const save = journey.restore({ tickets: 3, board, replay: { index: 0, pieces: cells } });
    assert.equal(save.replay, undefined);
    assert.equal(save.board, board);
  }
});
