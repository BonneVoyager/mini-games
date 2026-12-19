const test = require('node:test');
const assert = require('node:assert/strict');
const { shoal, picturePair, sceneParts, choose, maze, walk, moveMouse } = require('../src/logic.js');

test('all levels visit twelve shoals and twelve illustrated scenes before repeating', () => {
  for (let level = 0; level < 3; level++) {
    const rounds = Array.from({ length: 12 }, (_, i) => i);
    const palettes = rounds.map(i => shoal(level, i).palette);
    const scenes = rounds.map(i => picturePair(level, i).scene);
    assert.equal(new Set(palettes).size, 12);
    assert.equal(new Set(scenes).size, 12);
    assert.equal(shoal(level, 12).palette, palettes[0]);
    assert.equal(picturePair(level, 12).scene, scenes[0]);
    const art = scenes.map(scene => sceneParts(scene, Array(9).fill(false), level));
    assert.equal(new Set(art.map(picture => picture.backdrop)).size, 12);
    assert.equal(new Set(art.map(picture => picture.features[4])).size, 12);
  }
});

test('every one of the nine tappable spots has an independent drawing change on every scene', () => {
  for (let level = 0; level < 3; level++) {
    for (let scene = 0; scene < 12; scene++) {
      const blank = Array(9).fill(false);
      const baseline = sceneParts(scene, blank, level);
      assert.equal(baseline.features.length, 9);
      for (let i = 0; i < 9; i++) {
        const parts = sceneParts(scene, blank.map((_, j) => i === j), level);
        assert.equal(parts.backdrop, baseline.backdrop);
        for (const drawing of [parts.features[i], baseline.features[i]]) {
          assert.match(drawing, /^</);
          assert.doesNotMatch(drawing, /undefined|NaN/);
        }
        const changed = parts.features.flatMap((drawing, j) => drawing === baseline.features[j] ? [] : [j]);
        assert.deepEqual(changed, [i], `scene ${scene}, level ${level}, spot ${i}`);
      }
    }
  }
});

test('easy and medium shoals have one valid target that varies across rounds', () => {
  for (const [level, count] of [5, 8].entries()) {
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
    assert.equal(shoal(2, round).directions.filter(Boolean).length, 6);
  }
});

test('each hard shoal has nine matching fish plus three unique shape changes', () => {
  for (let round = 0; round < 40; round++) {
    const { targets, count, traits, spotted } = shoal(2, round);
    assert.equal(count, 12);
    assert.equal(traits.filter(t => t === '').length, 9);
    assert.equal(targets.length, 3);
    const unique = new Set(targets.map(i => traits[i]));
    assert.equal(unique.size, 3);
    assert.ok(unique.has('tail') && (unique.has('fin') || unique.has('lowerFin')));
    assert.ok(unique.has(spotted ? 'spotsPair' : 'stripe'));
  }
});

test('picture pairs have two, four or five differences at the exact named spots', () => {
  for (let level = 0; level <= 2; level++) {
    const changedSpots = new Set();
    for (let round = 0; round < 40; round++) {
      const { original, other, differences } = picturePair(level, round);
      const changed = original.flatMap((v, i) => v !== other[i] ? [i] : []);
      assert.equal(changed.length, [2, 4, 5][level]);
      if (level < 2) assert.equal(changed.filter(i => [3, 4, 6, 8].includes(i)).length, 2 * level);
      changed.forEach(i => changedSpots.add(i));
      assert.deepEqual(changed, differences.sort());
    }
    if (level === 2) assert.equal(changedSpots.size, 9);
  }
});

test('fish and picture choices stay reversible and reveal no answers before a full check', () => {
  for (const answers of [shoal(2, 0).targets, picturePair(2, 0).differences]) {
    const [a, b] = [0, 1, 2, 3, 4, 5, 6].filter(i => !answers.includes(i));
    let picks = choose(answers, {}, a);
    picks = choose(answers, picks, a);
    assert.deepEqual(picks, { pending: [], right: [], wrong: [] });
    const kept = answers.slice(2);
    for (const i of [...kept, a]) picks = choose(answers, picks, i);
    assert.deepEqual(picks, { pending: [...kept, a], right: [], wrong: [] });
    picks = choose(answers, picks, b);
    assert.deepEqual(picks, { pending: [], right: kept, wrong: [a, b] });
    for (const i of [...kept, a, b]) assert.deepEqual(choose(answers, picks, i), picks);
    picks = choose(answers, picks, answers[0]);
    assert.deepEqual(picks, { pending: [answers[0]], right: kept, wrong: [a, b] });
    picks = choose(answers, picks, answers[1]);
    assert.deepEqual(picks, { pending: [], right: [...kept, ...answers.slice(0, 2)], wrong: [] });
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

function solution(paths, goal, current, previous) {
  if (current === goal) return [goal];
  for (const neighbor of paths[current]) {
    if (neighbor === previous) continue;
    const rest = solution(paths, goal, neighbor, current);
    if (rest) return [current, ...rest];
  }
}

test('each maze level adds decisions and turns without long detours or smaller cells', () => {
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

test('two different side branches unlock the hard cheese with just eight extra steps', () => {
  for (let round = 0; round < 24; round++) {
    for (const level of [0, 1]) assert.deepEqual(maze(level, round).stars, []);
    const board = maze(2, round);
    const { paths, start, goal, stars } = board;
    const direct = solution(paths, goal, start);
    assert.equal(stars.length, 2);
    const forks = stars.map(star => {
      const branch = solution(paths, start, star);
      assert.equal(branch.findIndex(v => direct.includes(v)), 2);
      return direct.indexOf(branch[2]);
    });
    assert.ok(forks[0] > 0 && forks[0] < forks[1] && forks[1] < direct.length - 1);
    let state = { trail: [start], collected: [] };
    const go = dest => {
      const route = solution(paths, dest, state.trail.at(-1)).slice(1);
      for (const cell of route) state = moveMouse(board, state, cell);
      return route.length;
    };
    go(goal);
    assert.equal(state.trail.at(-1), direct.at(-2), 'the goal is locked');
    go(stars[1]);
    go(goal);
    assert.deepEqual(state.collected, [stars[1]]);
    assert.equal(state.trail.at(-1), direct.at(-2));
    go(stars[0]);
    go(goal);
    assert.equal(state.trail.at(-1), goal, 'stars can be collected in either order');
    state = { trail: [start], collected: [] };
    const steps = go(stars[0]) + go(stars[1]) + go(goal);
    assert.equal(steps, direct.length - 1 + 8);
    assert.ok(steps <= 29);
    assert.equal(state.trail.at(-1), goal);
  }
});

test('one tap down a corridor collects a star even when passing over it', () => {
  const board = { cols: 5, paths: [[1], [0, 2], [1, 3], [2, 4], [3]], stars: [1, 3], goal: 4 };
  const initial = { trail: [0], collected: [] };
  const halfway = moveMouse(board, initial, 2);
  assert.deepEqual(halfway.collected, [1]);
  assert.deepEqual(moveMouse(board, halfway, 0).collected, [1]);
  assert.deepEqual(moveMouse(board, halfway, 4), { trail: [0, 1, 2, 3, 4], collected: [1, 3] });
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
