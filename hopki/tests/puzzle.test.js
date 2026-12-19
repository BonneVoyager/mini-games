const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { create, ordered, swap, rotate, canTurn, jigsawRound, outline } = require('../src/puzzle.js');

test('each puzzle cycles through twelve different local pictures on every difficulty', () => {
  const pictures = Array.from({ length: 12 }, (_, i) => create(0, 0, i));
  const paths = pictures.map(p => p.src);
  assert.equal(new Set(paths).size, 12);
  for (const language of ['pl', 'en']) {
    assert.equal(new Set(pictures.map(p => p.name[language])).size, 12);
  }
  for (const src of paths) {
    const data = readFileSync(join(__dirname, '..', src));
    assert.equal(data.toString('ascii', 8, 12), 'WEBP');
  }
  for (const game of [0, 1, 2]) {
    for (const level of [0, 1, 2]) {
      const scenes = paths.map((_, round) => create(game, level, round).src);
      assert.deepEqual(new Set(scenes), new Set(paths));
      assert.equal(create(game, level, 12).src, scenes[0]);
    }
  }
});

test('each jigsaw has distinct target slots with interlocking tabs', () => {
  for (const level of [0, 1, 2]) {
    const { cols, rows, holes } = create(0, level, 0);
    assert.equal(new Set(holes).size, [2, 5, 9][level]);
    assert.ok(holes.every(i => i >= 0 && i < cols * rows));
    let tabs = 0;
    for (let i = 0; i < cols * rows; i++) {
      const d = outline(i, cols, rows);
      assert.match(d, /^M[\d. ]+[LC\d. ]+Z$/);
      tabs += d.split('C').length - 1;
    }
    assert.equal(tabs, 2 * (cols * (rows - 1) + rows * (cols - 1)));
  }
});

test('a solved board locks after its final turn on each level', () => {
  for (const level of [0, 1, 2]) {
    const { angles, group } = create(1, level, 0, () => 0);
    assert.equal(angles.filter(Boolean).length, [3, 8, 18][level]);
    let remaining = angles.reduce((count, angle) => count + (4 - angle) % 4, 0);
    assert.equal(remaining, [3, 12, 30][level]);
    angles.forEach((angle, i) => {
      for (let turn = angle; turn % 4 !== 0; turn++) {
        assert.equal(rotate(angles, i, group), --remaining === 0);
      }
    });
    const solved = angles.slice();
    assert.equal(rotate(angles, 0, group), true);
    assert.deepEqual(angles, solved);
  }
});

test('the hardest jigsaws retain a guide in every row, spread across different columns', () => {
  for (const random of [() => 0, () => .999, () => .47]) {
    const { cols, rows, holes } = create(0, 2, 0, random);
    const guides = Array.from({ length: cols * rows }, (_, i) => i).filter(i => !holes.includes(i));
    assert.equal(guides.length, rows);
    assert.equal(new Set(guides.map(i => Math.floor(i / cols))).size, rows);
    assert.equal(new Set(guides.map(i => i % cols)).size, rows);
  }
});

test('strip boards require 1, 3 or 8 swaps and hard mixes both rows', () => {
  for (const level of [0, 1, 2]) {
    for (const random of [() => 0, () => .999, () => .47]) {
      const { strips, cols, rows } = create(2, level, 0, random);
      assert.equal(ordered(strips), false);
      assert.equal(strips.length, cols * rows);
      if (level === 2) {
        assert.equal(rows, 2);
        assert.ok(strips.slice(0, cols).some(id => id >= cols));
      }
      let moves = 0;
      for (let i = 0; i < strips.length; i++) {
        const other = strips.indexOf(i);
        assert.ok(other >= i);
        if (other !== i) moves++;
        const done = swap(strips, i, other);
        assert.equal(done, strips.every((s, j) => s === j));
      }
      assert.equal(ordered(strips), true);
      assert.equal(moves, [1, 3, 8][level]);
    }
  }
});

test('hard tiles turn past their own solution until the row is correct', () => {
  const { angles, group, cols } = create(1, 2, 0);
  assert.equal(group, cols);
  const easyTile = angles.slice(0, cols).indexOf(3);
  assert.ok(easyTile >= 0);
  rotate(angles, easyTile, group);
  assert.equal(angles[easyTile], 4);
  assert.equal(canTurn(angles, easyTile, group), true);
  rotate(angles, easyTile, group);
  assert.equal(angles[easyTile], 5);
  for (let i = 0; i < cols; i++) {
    for (let n = angles[i]; n % 4; n++) rotate(angles, i, group);
  }
  angles.forEach((angle, i) => assert.equal(canTurn(angles, i, group), i >= cols && !!angle));
});

test('hard jigsaw checks triples and keeps matches while retrying the other pieces', () => {
  const game = jigsawRound([2, 5, 6, 8, 1, 3], 3);
  assert.deepEqual(game.tray, [2, 5, 6]);
  assert.equal(game.move(5, 6).checked, undefined);
  assert.equal(game.move(5, 1), undefined);
  assert.equal(game.move(2, 6).selected, 5, 'take back a placed piece');
  game.move(2, 2);
  game.move(5, 6);
  assert.equal(game.wrong.size, 0);
  assert.equal(game.move(6, 5).checked, true);
  assert.deepEqual([...game.wrong], [6, 5]);
  assert.deepEqual(game.tray, [5, 6]);
  assert.equal(game.move(5, 2), undefined);
  game.move(6, 6);
  game.move(5, 5);
  assert.deepEqual(game.tray, [8, 1, 3]);
  game.move(8, 8);
  game.move(3, 3);
  assert.equal(game.move(1, 1).done, true);
});

test('a piece placed outside its group never removes a future piece', () => {
  const game = jigsawRound([1, 4, 5, 8, 9, 2], 3);
  game.move(1, 8);
  game.move(4, 4);
  game.move(5, 5);
  assert.deepEqual(game.tray, [1]);
  assert.deepEqual(game.remaining, [1, 8, 9, 2]);
  game.move(1, 1);
  assert.deepEqual(game.tray, [8, 9, 2]);
});
