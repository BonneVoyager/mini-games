const test = require('node:test');
const assert = require('node:assert/strict');
const { create, nextStep } = require('../src/build.js');

test('every Hopki building challenge has one correct option at each step and allows retries', () => {
  for (const game of [0, 1, 2]) {
    for (const level of [0, 1, 2]) {
      for (let round = 0; round < 60; ++round) {
        const task = create(game, level, round);
        let step = 0;
        for (const tray of task.trays) {
          assert.equal(new Set(tray).size, tray.length);
          const moves = tray.filter(id => nextStep(task, step, id) > step);
          assert.deepEqual(moves, [task.answer[step]]);
          assert.equal(nextStep(task, step, 'unavailable'), step);
          step = nextStep(task, step, moves[0]);
        }
        assert.equal(step, task.answer.length);
        assert.equal(nextStep(task, step, undefined), step);
      }
    }
  }
});

test('castles use the same pieces as the reference and omit more at each level', () => {
  for (const level of [0, 1, 2]) {
    for (let round = 0; round < 15; round++) {
      const task = create(0, level, round);
      assert.equal(task.answer.length, 1 + 2 * level);
      assert.deepEqual(task.blocks.slice(-task.answer.length).map(b => b.id), task.answer);
    }
  }
});

test('castle choices start with distinct shapes, then require matching both shape and color', () => {
  for (const level of [0, 1, 2]) {
    const positions = new Set();
    for (let round = 0; round < 30; round++) {
      const { answer, trays } = create(0, level, round);
      positions.add(trays.map((tray, i) => tray.indexOf(answer[i])).join());
      trays.forEach((tray, i) => {
        const [shape, color] = answer[i].split('-');
        const pieces = tray.map(id => id.split('-'));
        assert.equal(tray.length, 3 + level);
        assert.equal(pieces.filter(([s]) => s === shape).length, 1 + level);
        if (level > 0) assert.ok(pieces.some(([s, c]) => s !== shape && c === color));
      });
    }
    // At higher levels, changing only the starting position would give at most five orders.
    assert.ok(positions.size >= [3, 10, 15][level]);
  }
});

test('pattern gaps follow a visible rhythm and reuse a stable tray of large beads', () => {
  for (const level of [0, 1, 2]) {
    for (let round = 0; round < 12; round++) {
      const { trays, answer, sequence, holes } = create(1, level, round);
      assert.equal(answer.length, 2 + level);
      assert.equal(sequence.length, 3 * answer.length);
      assert.deepEqual(holes.map(i => sequence[i]), answer);
      assert.deepEqual(holes, [...new Set(holes)].sort((a, b) => a - b));
      const period = [2, 3, 4].find(n => sequence.every((id, i) => id === sequence[i % n]));
      assert.ok(period < holes[0]);
      assert.ok(new Set(answer).size > 1);
      assert.ok(answer.every(id => trays[0].includes(id)));
      for (const tray of trays) assert.deepEqual(tray, trays[0]);
      if (level > 0) assert.notDeepEqual(sequence.slice(0, answer.length), answer);
      if (level === 2) {
        const pieces = answer.map(id => id.split('-'));
        assert.equal(new Set(pieces.map(([s]) => s)).size, 2);
        assert.equal(new Set(pieces.map(([, c]) => c)).size, 2);
        assert.ok(new Set(answer).size >= 3);
      }
    }
  }
});

test('story cards start scrambled and reach the final scene in chronological order', () => {
  for (const level of [0, 1, 2]) {
    const layouts = new Set();
    const stories = new Set();
    for (let round = 0; round < 36; round++) {
      const { trays, answer } = create(2, level, round);
      const layout = trays[0].map(id => answer.indexOf(id));
      layouts.add(layout.join());
      stories.add(answer.join());
      assert.equal(answer.length, 3 + level);
      assert.equal(answer[0], 0);
      assert.equal(answer.at(-1), 4);
      assert.ok(layout.filter((id, i) => id === i).length <= 1);
      if (level > 0) {
        const cycle = [...answer, ...answer];
        assert.ok(!cycle.join('').includes(trays[0].join('')));
        assert.ok(!cycle.reverse().join('').includes(trays[0].join('')));
      }
      if (level === 2) {
        assert.ok(layout.slice(1).every((id, i) => id !== layout[i] + 1));
      }
      assert.deepEqual([...trays[0]].sort(), answer);
    }
    assert.ok(layouts.size >= [4, 8, 15][level]);
    if (level === 1) assert.equal(stories.size, 3);
  }
});
