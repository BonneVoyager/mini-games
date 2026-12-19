const test = require('node:test');
const assert = require('node:assert/strict');
const { create, attempt, crossing, preview } = require('../src/build-extra.js');

function boards(game, level) {
  const tasks = Array.from({ length: 12 }, (_, round) => create(game, level, round));
  for (const [round, task] of tasks.entries()) assert.deepEqual(create(game, level, round + 12), task);
  const signatures = tasks.map(t => JSON.stringify(t.boxes || t.gaps || t.answer));
  assert.equal(new Set(signatures).size, 12);
  return tasks;
}

function complete(task) {
  const state = attempt(task);
  for (const [i, id] of task.answer.entries()) {
    assert.equal(state.put(i, id), i === task.answer.length - 1 ? 'win' : 'placed');
  }
  assert.deepEqual(state.picks, task.answer);
}

test('all ice cream orders can be made from their trays, bottom first', () => {
  for (const level of [0, 1, 2]) {
    for (const task of boards(3, level)) {
      assert.equal(task.answer.length, 2 + level * 2);
      const state = attempt(task);
      assert.equal(state.put(1, task.answer[1]), 'reject');
      assert.equal(state.put(0, 'unavailable'), 'reject');
      if (level < 2) {
        const other = task.trays[0].find(x => x !== task.answer[0]);
        assert.equal(state.put(0, other), 'reject');
        assert.equal(state.canUndo, false);
      }
      complete(task);
    }
  }
});

test('each toy matches just one box and every box takes two toys', () => {
  for (const level of [0, 1, 2]) {
    for (const task of boards(4, level)) {
      const { boxes, toys, answer } = task;
      assert.equal(boxes.length, level + 2);
      assert.equal(toys.length, boxes.length * 2);
      for (const [i, toy] of toys.entries()) {
        const candidates = boxes.filter(box => (box.color === null || box.color === toy.color)
          && (box.shape === null || box.shape === toy.shape));
        assert.deepEqual(candidates, [boxes[answer[i]]]);
      }
      for (const i of boxes.keys()) assert.equal(answer.filter(id => id === i).length, 2);
      complete(task);
    }
  }
});

test('hard orders and shelves reopen only mistakes after the final move', () => {
  for (const game of [3, 4]) {
    for (const task of boards(game, 2)) {
      const state = attempt(task);
      const draft = task.answer.slice();
      const other = draft.findIndex(id => id !== draft[0]);
      const errors = game === 3 ? [0] : [0, other];
      if (game === 3) draft[0] = task.trays[0].find(id => id !== draft[0]);
      else [draft[0], draft[other]] = [draft[other], draft[0]];
      for (const [i, choice] of draft.entries()) {
        assert.equal(state.wrong.size, 0);
        assert.equal(state.put(i, choice), i === draft.length - 1 ? 'retry' : 'placed');
      }
      assert.deepEqual([...state.wrong], errors);
      assert.deepEqual(state.picks, task.answer.map((id, i) => errors.includes(i) ? null : id));
      assert.equal(state.canUndo, false);
      for (const i of errors) {
        assert.equal(state.put(i, task.answer[i]), i === errors.at(-1) ? 'win' : 'placed');
      }
    }
  }
});

test('shelves permit undo and reject duplicate toys or a full box', () => {
  const state = attempt(create(4, 2, 0));
  assert.equal(state.put(0, 0), 'placed');
  assert.equal(state.put(0, 1), 'reject');
  assert.equal(state.put(1, 0), 'placed');
  assert.equal(state.put(2, 0), 'reject');
  state.undo();
  assert.equal(state.put(2, 0), 'placed');
  assert.deepEqual(state.picks.slice(0, 3), [0, null, 0]);
});

// Find a partition without using the generator's own solution.
function solve(task, left = task.gaps, available = [...task.planks.keys()]) {
  const gap = left.findIndex(n => n > 0);
  if (gap < 0) return available.length ? null : [];
  for (const i of available) {
    const n = task.planks[i];
    if (n > left[gap] || (task.level === 0 && n !== left[gap])) continue;
    const next = left.slice();
    next[gap] -= n;
    const rest = solve(task, next, available.filter(j => i !== j));
    if (rest) return [i, ...rest];
  }
}

test('each bridge can be completed using every plank exactly once', () => {
  for (const level of [0, 1, 2]) {
    for (const task of boards(5, level)) {
      const state = crossing(task);
      const path = solve(task);
      assert.equal(path.length, task.planks.length);
      for (const [step, i] of path.entries()) {
        assert.equal(state.put(i), step === path.length - 1 ? 'win' : 'placed');
        assert.equal(state.put(i), 'reject');
      }
      assert.deepEqual(state.remaining(), [0, 0, 0]);
    }
  }
});

test('a blocked bridge can be undone and a different partition wins', () => {
  const task = create(5, 2, 0);
  const state = crossing(task);
  const place = length => state.put(task.planks.findIndex((n, i) => n === length && !state.placed.includes(i)));
  assert.equal(place(1), 'placed');
  assert.equal(place(1), 'blocked');
  assert.equal(place(2), 'reject');
  state.undo();
  assert.deepEqual(state.remaining(), [2, 4, 5]);
  state.undo();
  for (const size of [3, 2, 2, 1, 1]) assert.equal(place(size), 'placed');
  assert.equal(place(3), 'win');
});

test('each activity has a self-contained menu illustration', () => {
  for (const game of [3, 4, 5]) {
    assert.match(preview(game), /^<svg viewBox="0 0 200 200"/);
    assert.doesNotMatch(preview(game), /undefined|NaN|href|<button/);
  }
});
