const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');
const { restore } = require('../src/session.js');
const games = Object.keys(require('../src/labels.js').pl.games);

test('a bad board number cannot erase progress in another activity or difficulty', () => {
  const rounds = { 'free.0': 14, 'free.2': 4, 'slide.1': 3 };
  const damaged = {
    ...rounds, 'free.1': -1, 'free.7': 1, 'unknown.1': 4, 'pairs.1': '5',
    'pairs.2': 0.1, 'lights.0': Number.MAX_SAFE_INTEGER
  };
  assert.deepEqual(restore({ last: 'slide', rounds: damaged }, games), { last: 'slide', rounds });
  assert.deepEqual(restore({ last: '__proto__', rounds }, games), { last: null, rounds });
  for (const invalid of [null, [], 4, { rounds: 'oops' }]) {
    assert.deepEqual(restore(invalid, games), { last: null, rounds: {} });
  }
});

test('timed activities keep their remaining delay across switches and cancel on exit', () => {
  let now = 0, pending, moves = 0;
  const source = readFileSync(join(__dirname, '../src/session.js'), 'utf8');
  const timer = runInNewContext(source + '\nHopSession.timer()', {
    performance: { now: () => now },
    setTimeout(fn, ms) { pending = { fn, ms }; return 1; },
    clearTimeout() { pending = null; }
  });
  timer.after(() => moves++, 690);
  now += 120;
  timer.pause(true);
  assert.equal(pending, null);
  now += 30000;
  timer.pause(true);
  timer.pause(false);
  assert.equal(pending.ms, 570);
  pending.fn();
  assert.equal(moves, 1);
  timer.pause(true);
  timer.after(() => moves++, 1550);
  assert.equal(pending, null);
  timer.cancel();
  timer.pause(false);
  assert.equal(pending, null);
});

test('missing pictures redirect puzzles to a working board without an endless retry', () => {
  const source = readFileSync(join(__dirname, '../src/puzzle.js'), 'utf8');
  const puzzle = runInNewContext(source + '\nHopPuzzle');
  const pictures = Array.from({ length: 12 }, (_, i) => puzzle.pictureAt(i));
  for (const picture of pictures) {
    assert.equal(puzzle.pictureAt(0).src, picture.src);
    assert.equal(puzzle.skipPicture(picture.src), true);
    assert.equal(puzzle.skipPicture(picture.src), false);
  }
  assert.equal(puzzle.pictureAt(0).src, 'assets/menu.webp');
  assert.equal(puzzle.skipPicture('assets/menu.webp'), false);
});
