const test = require('node:test');
const assert = require('node:assert/strict');
const { board, play, recipes, mix } = require('../src/color-extra.js');

test('each new coloring game cycles through twelve boards on each level', () => {
  for (const game of [3,4,5]) {
    for (const level of [0,1,2]) {
      const pages = Array.from({length:12}, (_, i) => board(game, level, i));
      assert.equal(new Set(pages.map(page => page.id)).size, 12);
      assert.deepEqual(board(game, level, 12), pages[0]);
    }
  }
});

test('paint pairs work in either order and all color dots are achievable', () => {
  for (const level of [0,1,2]) {
    for (let round = 0; round < 12; round++) {
      const page = board(3, level, round);
      const state = play(page);
      assert.equal(page.count, [3,5,8][level]);
      assert.equal(state.paint(0), false);
      for (const color of page.palette) assert.equal(mix(color, color), null);
      page.targets.forEach((target,i) => {
        const [a,b] = recipes[target];
        assert.equal(mix(a,b), target);
        assert.equal(mix(b,a), target);
        state.choose(b);
        assert.equal(state.selected(), null);
        state.choose(a);
        assert.equal(state.selected(), target);
        assert.equal(state.paint(i), true);
        assert.equal(state.locked(i), true);
      });
      assert.equal(state.solved(), true);
      state.undo();
      assert.equal(state.solved(), false);
    }
  }
});

test('mixing never paints a mismatched field and a repeated paint cancels the first pick', () => {
  const page = board(3, 0, 0);
  const state = play(page);
  state.choose('red');
  state.choose('red');
  assert.deepEqual(state.pair(), []);
  state.choose('red');
  state.choose('yellow');
  assert.equal(state.paint(page.targets.indexOf('green')), false);
  assert.equal(state.canUndo(), false);
});

test('memory models are self-paced and peeking preserves every choice', () => {
  for (const level of [0,1,2]) {
    for (let round = 0; round < 12; round++) {
      const page = board(4,level,round);
      const state = play(page);
      assert.equal(page.count, [3,5,8][level]);
      assert.equal(state.showing(), true);
      assert.equal(state.paint(0), false);
      state.peek();
      for (const [i,color] of page.targets.entries()) {
        state.choose(color);
        assert.ok(state.paint(i));
        state.peek();
        state.undo();
        assert.equal(state.colors[i], color);
        state.peek();
      }
      assert.equal(state.solved(), true);
    }
  }
});

test('memory mistakes are reviewed together and correct answers survive retry', () => {
  const page = board(4, 2, 0);
  const state = play(page);
  state.peek();
  page.targets.forEach((color, i) => {
    assert.equal(state.marked(0), false);
    state.choose(i > 1 ? color : page.palette.find(other => other !== color));
    state.paint(i);
  });
  assert.ok(state.marked(0) && state.marked(1));
  assert.equal(state.paint(2), false);
  state.choose(page.targets[0]);
  state.paint(0);
  assert.equal(state.locked(0), false);
  state.choose(page.targets[1]);
  state.paint(1);
  assert.ok(state.solved());
});

function glassSolution({edges, count, palette}) {
  const result = [];
  function visit(index) {
    if (index === count) return true;
    for (const color of palette) {
      if (edges.some(([a,b]) => b === index && result[a] === color)) continue;
      result.push(color);
      if (visit(index + 1)) return true;
      result.pop();
    }
    return false;
  }
  assert.ok(visit(0));
  return result;
}

test('every stained-glass silhouette is connected and solvable with the available paints', () => {
  for (const level of [0,1,2]) {
    for (let round = 0; round < 12; round++) {
      const page = board(5, level, round);
      const state = play(page);
      const reached = new Set([0]);
      for (const i of reached) {
        for (const [a,b] of page.edges) {
          if (a === i || b === i) reached.add(a === i ? b : a);
        }
      }
      assert.equal(reached.size, page.count, 'disconnected round ' + round);
      const answer = glassSolution(page);
      for (const [i,color] of answer.entries()) {
        state.choose(color);
        state.paint(i);
      }
      assert.equal(state.solved(), true);
      const [a,b] = page.edges[0];
      state.choose(state.colors[a]);
      state.paint(b);
      assert.equal(state.solved(), false);
      assert.ok(state.conflicts().includes(page.edges[0]));
      state.undo();
      assert.equal(state.solved(), true);
    }
  }
});

test('touching at a single corner is permitted in a stained-glass window', () => {
  const state = play(board(5,0,0));
  state.paint(2);
  state.paint(5);
  assert.deepEqual(state.conflicts(), []);
  state.paint(4);
  assert.equal(state.conflicts().length, 2);
});
