const test = require('node:test');
const assert = require('node:assert/strict');
const { shoal, picturePair, maze, walk } = require('../src/logic.js');

test('each shoal has one valid target and the fish and location change across rounds', () => {
  for (const [level, count] of [5, 8, 11].entries()) {
    const targets = new Set();
    const traits = new Set();
    for (let round = 0; round < 40; round++) {
      const fish = shoal(level, round);
      assert.equal(fish.count, count);
      assert.ok(Number.isInteger(fish.different) && fish.different >= 0 && fish.different < count);
      targets.add(fish.different);
      traits.add(fish.trait);
    }
    assert.ok(targets.size >= count - 1);
    assert.ok(traits.size >= 3);
  }
});

test('only easy fish can stand out by direction, hard fish share both directions', () => {
  for (let round = 0; round < 40; round++) {
    const easy = shoal(0, round);
    if (easy.trait === 'reverse') {
      assert.equal(easy.directions.filter(d => d !== easy.flip).length, 1);
      assert.notEqual(easy.directions[easy.different], easy.flip);
    }
    const medium = shoal(1, round);
    assert.ok(['stripe', 'tail', 'fin'].includes(medium.trait));
    assert.ok(medium.directions.every(d => d === medium.flip));
    const hard = shoal(2, round);
    assert.ok(['stripe', 'tail', 'fin', 'spotsPair'].includes(hard.trait));
    const others = hard.directions.filter((_, i) => i !== hard.different);
    assert.ok(others.filter(Boolean).length >= 4);
    assert.ok(others.filter(d => !d).length >= 4);
  }
});

test('picture pairs progress from two obvious changes to four details and one whole object', () => {
  for (let level = 0; level <= 2; level++) {
    const details = level === 2 ? [0, 3, 4, 5, 6, 8] : [3, 4, 6, 8];
    for (let round = 0; round < 40; round++) {
      const { original, other, differences } = picturePair(level, round);
      const changed = original.flatMap((v, i) => v !== other[i] ? [i] : []);
      assert.equal(changed.length, [2, 4, 5][level]);
      assert.equal(changed.filter(i => details.includes(i)).length, 2 * level);
      assert.deepEqual(changed, differences.sort());
    }
  }
});

test('mazes have one connected solution and all paths can be walked both ways', () => {
  for (let level = 0; level <= 2; level++) {
    for (let round = 0; round < 40; round++) {
      const board = maze(level, round);
      const { start, paths, cols, rows, goal } = board;
      const seen = new Set();
      function visit(i, previous) {
        assert.ok(!seen.has(i), 'no loops');
        seen.add(i);
        for (const n of paths[i]) {
          const dx = Math.abs(i % cols - n % cols);
          const dy = Math.abs(Math.floor(i / cols) - Math.floor(n / cols));
          assert.equal(dx + dy, 1, 'neighboring cells');
          assert.ok(paths[n].includes(i), 'two-way passage');
          if (i !== goal) assert.deepEqual(walk(board, [i], n), [i, n]);
          if (n !== previous) visit(n, i);
        }
      }
      visit(start, null);
      assert.equal(seen.size, cols * rows);
      assert.ok(seen.has(goal));
    }
  }
});

test('each maze level adds decisions and turns without long detours or smaller cells', () => {
  function solution(paths, goal, current, previous) {
    if (current === goal) return [goal];
    for (const neighbor of paths[current]) {
      if (neighbor === previous) continue;
      const rest = solution(paths, goal, neighbor, current);
      if (rest) return [current, ...rest];
    }
  }

  for (let level = 0; level <= 2; level++) {
    const boards = new Set();
    for (let round = 0; round < 24; round++) {
      const { paths, start, goal, rows, cols } = maze(level, round);
      assert.ok(rows <= 6 && cols <= 9);
      boards.add(JSON.stringify(paths));
      const route = solution(paths, goal, start, null);
      const steps = route.length - 1;
      const middle = route.slice(1, -1);
      const turns = middle.filter((v, i) => v - route[i] !== route[i + 2] - v).length;
      const forks = middle.filter(v => paths[v].length > 2);
      const longerBranches = forks.filter(v => paths[v].some(n => !route.includes(n) && paths[n].length > 1));
      assert.equal(paths[start].length, 1, 'one clear first step');
      assert.ok(steps >= [7, 10, 15][level] && steps <= [9, 14, 21][level]);
      assert.ok(turns >= [2, 5, 8][level] && turns <= [4, 7, 11][level]);
      assert.ok(forks.length >= [1, 3, 5][level] && forks.length <= [2, 4, 7][level]);
      assert.ok(longerBranches.length >= [1, 2, 4][level], 'real choices beyond one-square dead ends');
    }
    assert.equal(boards.size, 24);
  }
});

test('the mouse follows straight corridors, retraces its steps and never skips walls', () => {
  const board = {
    cols: 4, rows: 2, start: 0, goal: 7,
    paths: [[1], [0, 2], [1, 6], [7], [5], [4, 6], [5, 2, 7], [6, 3]]
  };
  const trail = walk(board, [0], 2);
  assert.deepEqual(trail, [0, 1, 2]);
  assert.deepEqual(walk(board, [0], 3), [0], 'cannot cross a wall at the end of a corridor');
  assert.deepEqual(walk(board, trail, 0), [0]);
  for (const invalid of [-1, 3, 5, 8]) {
    assert.equal(walk(board, trail, invalid), trail);
  }
  const done = walk(board, walk(board, trail, 6), 7);
  assert.deepEqual(done, [0, 1, 2, 6, 7]);
  assert.equal(walk(board, done, 3), done);
});
