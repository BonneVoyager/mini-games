const test = require('node:test');
const assert = require('node:assert/strict');
const { create, attempt, storyCard } = require('../src/build.js');

test('each difficulty cycles through twelve castle silhouettes, bead pairs and stories', () => {
  for (const level of [0, 1, 2]) {
    const castles = new Set(), pairs = new Set(), stories = new Set();
    for (let round = 0; round < 12; ++round) {
      // Ignore color, placement order and the order of the choices.
      const { blocks } = create(0, level, round);
      const outline = blocks.map(({ id, x, y, w, h }) => [id.split('-')[0], x, y, w, h].join()).sort();
      castles.add(outline.join('|'));
      const { sequence, holes } = create(1, level, round);
      const visible = sequence.filter((_, i) => !holes.includes(i));
      const shapes = new Set(visible.map(id => id.split('-')[0]));
      assert.ok(shapes.size >= 2);
      pairs.add([...shapes].sort().join());
      stories.add(create(2, level, round).scene);
    }
    assert.equal(castles.size, 12);
    assert.equal(pairs.size, 12);
    assert.equal(stories.size, 12);
    assert.deepEqual(create(0, level, 12).blocks, create(0, level, 0).blocks);
    assert.deepEqual(create(1, level, 12).sequence, create(1, level, 0).sequence);
    assert.equal(create(2, level, 12).scene, create(2, level, 0).scene);
  }
});

test('each of the sixty story frames has distinct art and a label in both languages', () => {
  const pictures = new Set();
  for (let scene = 0; scene < 12; ++scene) {
    const labels = { pl: new Set(), en: new Set() };
    for (let frame = 0; frame < 5; ++frame) {
      const pl = storyCard(scene, frame, 'pl');
      const en = storyCard(scene, frame, 'en');
      assert.equal(pl.art, en.art);
      assert.match(pl.art, /^<svg .*<\/svg>$/s);
      assert.doesNotMatch(pl.art, /undefined|NaN/);
      assert.ok(pl.label.trim() && en.label.trim());
      assert.notEqual(pl.label, en.label);
      labels.pl.add(pl.label);
      labels.en.add(en.label);
      pictures.add(pl.art);
    }
    assert.equal(labels.pl.size, 5);
    assert.equal(labels.en.size, 5);
  }
  assert.equal(pictures.size, 60);
});

test('all building challenges can be completed and lower levels still guide one step at a time', () => {
  for (const game of [0, 1, 2]) {
    for (const level of [0, 1, 2]) {
      for (let round = 0; round < 60; ++round) {
        const task = create(game, level, round);
        const state = attempt(task, level);
        for (const [step, tray] of task.trays.entries()) {
          assert.equal(new Set(tray).size, tray.length);
          assert.equal(state.choose('unavailable'), 'reject');
          if (level < 2) {
            for (const id of tray) {
              if (id !== task.answer[step]) assert.equal(state.choose(id), 'reject');
            }
          }
          assert.equal(state.active, step);
          const result = state.choose(task.answer[step]);
          assert.equal(result, step === task.answer.length - 1 ? 'win' : 'placed');
        }
        assert.deepEqual(state.picks, task.answer);
        assert.equal(state.choose(undefined), 'reject');
      }
    }
  }
});

test('hard boards accept any draft, then reopen only misplaced pieces until solved', () => {
  for (const game of [0, 1, 2]) {
    for (let round = 0; round < 12; round++) {
      const task = create(game, 2, round);
      const state = attempt(task, 2);
      const draft = task.answer.slice();
      const other = draft.findIndex(id => id !== draft[0]);
      [draft[0], draft[other]] = [draft[other], draft[0]];
      for (let i = 0; i < draft.length - 1; i++) {
        assert.equal(state.choose(draft[i]), 'placed');
        assert.equal(state.picks[i], draft[i]);
        assert.ok(state.editable(i));
        assert.equal(state.wrong.size, 0);
      }
      assert.equal(state.choose(draft.at(-1)), 'retry');
      assert.deepEqual([...state.wrong], [0, other]);
      assert.equal(state.active, 0);
      for (const [i, id] of task.answer.entries()) {
        assert.equal(state.picks[i], state.wrong.has(i) ? null : id);
        assert.equal(state.edit(i), false);
      }
      assert.equal(state.choose(draft[0]), 'placed');
      assert.equal(state.choose(draft[other]), 'retry');
      assert.equal(state.choose(task.answer[0]), 'placed');
      assert.equal(state.active, other);
      assert.equal(state.choose(task.answer[other]), 'win');
      assert.deepEqual(state.picks, task.answer);
    }
  }
});

test('editing one hard placement leaves its neighbors in place and the tray order unchanged', () => {
  for (const game of [0, 1, 2]) {
    const task = create(game, 2, 0);
    const state = attempt(task, 2);
    const { answer, trays } = task;
    for (const tray of trays) assert.deepEqual(tray, trays[0]);
    assert.ok(answer.every(id => trays[0].includes(id)));
    state.choose(answer[0]);
    state.choose(answer[1]);
    assert.equal(state.used(answer[0]), game === 2);
    if (game === 2) assert.equal(state.choose(answer[0]), 'reject');
    assert.equal(state.edit(0), true);
    assert.equal(state.active, 0);
    assert.equal(state.used(answer[0]), false);
    assert.equal(state.picks[1], answer[1]);
    assert.equal(state.choose(answer[0]), 'placed');
    assert.equal(state.active, 2);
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
        assert.equal(tray.length, [3, 4, 6][level]);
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
