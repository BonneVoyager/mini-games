const test = require('node:test');
const assert = require('node:assert/strict');
const { create, ordered, swap, rotate, outline } = require('../src/puzzle.js');

test('each mode visits all three scenes before repeating', () => {
  for (const game of [0, 1, 2]) {
    const scenes = [0, 1, 2].map(round => create(game, 0, round).src);
    assert.equal(new Set(scenes).size, 3);
    assert.equal(create(game, 0, 3).src, scenes[0]);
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

test('turns stop once each tile reaches the correct orientation', () => {
  for (const level of [0, 1, 2]) {
    const { angles } = create(1, level, 0, () => 0);
    assert.equal(angles.filter(Boolean).length, [3, 8, 18][level]);
    let remaining = angles.reduce((count, angle) => count + (4 - angle) % 4, 0);
    assert.equal(remaining, [3, 12, 30][level]);
    angles.forEach((angle, i) => {
      for (let turn = angle; turn % 4 !== 0; turn++) {
        assert.equal(rotate(angles, i), --remaining === 0);
      }
    });
    const solved = angles.slice();
    assert.equal(rotate(angles, 0), true);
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

test('each step in difficulty requires two more swaps even after a lucky shuffle', () => {
  for (const level of [0, 1, 2]) {
    for (const random of [() => 0, () => .999, () => .47]) {
      const { strips, cols } = create(2, level, 0, random);
      assert.equal(ordered(strips), false);
      let moves = 0;
      for (let i = 0; i < cols; i++) {
        const other = strips.indexOf(i);
        assert.ok(other >= i);
        if (other !== i) moves++;
        const done = swap(strips, i, other);
        assert.equal(done, strips.every((s, j) => s === j));
      }
      assert.equal(ordered(strips), true);
      assert.equal(moves, [1, 3, 5][level]);
    }
  }
});
