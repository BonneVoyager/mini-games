const test = require('node:test');
const assert = require('node:assert/strict');
const { pictureAt } = require('../src/puzzle.js');
const { tangram, fits, adjacent, sliding, layers, compose } = require('../src/puzzle-extra.js');

function area(points) {
  return Math.abs(points.reduce((sum, [x, y], i) => {
    const [u,v] = points[(i+1) % points.length];
    return sum + x*v - y*u;
  }, 0)) / 2;
}

// Convex parts can touch, but none may cover another touch target.
function separated(a, b) {
  return [a,b].some(poly => poly.some(([x,y],i) => {
    const [u,v] = poly[(i+1) % poly.length];
    const project = ([px,py]) => px*(v-y) - py*(u-x);
    const p = a.map(project), q = b.map(project);
    return Math.max(...p) <= Math.min(...q) + 1e-8 || Math.max(...q) <= Math.min(...p) + 1e-8;
  }));
}

test('all twelve tangram silhouettes split into 3, 5 and 7 playable pieces', () => {
  const silhouettes = new Set();
  for (let round = 0; round < 12; round++) {
    const original = tangram(0, round);
    silhouettes.add(JSON.stringify(original.slots));
    for (const level of [0,1,2]) {
      const t = tangram(level, round);
      assert.deepEqual(t, tangram(level, round + 12));
      assert.equal(t.slots.length, [3,5,7][level]);
      assert.deepEqual(t.tray.slice().sort(), t.slots.map((_,i) => i));
      assert.ok(Math.abs(t.slots.map(area).reduce((a,b) => a+b) - original.slots.map(area).reduce((a,b) => a+b)) < 1e-8);
      let needsRotation = false;
      for (const i of t.tray) {
        assert.ok(area(t.slots[i]) > 0);
        for (let j = 0; j < i; j++) assert.ok(separated(t.slots[i], t.slots[j]), t.name.en);
        if (!fits(t,i,i)) needsRotation = true;
        for (let j = 0; j < 3 && !fits(t,i,i); j++) t.turns[i]++;
        assert.ok(fits(t,i,i));
      }
      assert.equal(needsRotation, level === 2);
    }
  }
  assert.equal(silhouettes.size, 12);
});

test('a tangram accepts identical pieces in either slot and rejects a different shape', () => {
  const t = tangram(0, 7);
  assert.ok(!fits(t, 0, 1));
  assert.ok(!fits(t, 1, 2));
  t.turns[1] = 2;
  assert.ok(fits(t, 1, 2));
});

test('every slide board has a route to the goal and only side neighbours can move', () => {
  const pictures = new Set();
  for (let round = 0; round < 12; round++) {
    pictures.add(pictureAt(round + 3).src);
    for (const level of [0,1,2]) {
      const t = sliding(level, round);
      const original = t.cells.slice();
      const blank = t.cells.indexOf(original.length - 1);
      assert.equal(adjacent(t.cols - 1, t.cols, t.cols), false);
      assert.ok(!t.move(blank));
      assert.ok(!t.move(-1));
      assert.ok(!t.move(t.cells.length));
      assert.deepEqual(t.cells, original);
      const detour = t.cells.findIndex((_, i) => adjacent(i, blank, t.cols) && i !== t.hint);
      assert.ok(t.move(detour));
      assert.equal(t.hint, blank);
      assert.ok(t.move(t.hint));
      assert.deepEqual(t.cells, original);
      for (let i = 0; i < [3,7,12][level]; i++) {
        assert.equal(t.done, false);
        assert.ok(t.move(t.hint));
      }
      assert.ok(t.done);
      assert.deepEqual(sliding(level, round + 12).cells, original);
    }
  }
  assert.equal(pictures.size, 12);
});

test('slide hints do not send a child back through a loop after exploring the board', () => {
  for (const level of [0,1,2]) {
    const t = sliding(level, 4);
    let previous;
    for (let k = 0; k < 60; k++) {
      const options = t.cells.map((_,i) => i).filter(i => i !== previous && adjacent(t.hole, i, t.cols));
      previous = t.hole;
      assert.ok(t.move(options[k % options.length]));
    }
    const visited = new Set();
    while (!t.done) {
      const key = t.cells.join();
      assert.ok(!visited.has(key));
      visited.add(key);
      assert.ok(t.move(t.hint));
      assert.ok(visited.size <= 60 + [3,7,12][level]);
    }
  }
});

test('each layer board has a distinct picture and can be solved and corrected in any order', () => {
  for (const level of [0,1,2]) {
    const pictures = new Set();
    for (let round = 0; round < 12; round++) {
      const t = layers(level, round);
      const image = cards => compose(cards, t.target[0].variant === 1);
      pictures.add(image(t.target));
      assert.equal(t.cards.length, [3,5,7][level]);
      assert.equal(t.target.length, level + 2);
      assert.equal(new Set(t.cards.map(c => c.part + ':' + c.variant)).size, t.cards.length);
      t.cards.forEach((card, i) => { if (!t.target.includes(card)) t.toggle(i); });
      assert.ok(!t.done);
      for (const card of t.target.slice().reverse()) t.toggle(t.cards.indexOf(card));
      assert.ok(t.done);
      assert.equal(image(Array.from(t.selected, i => t.cards[i])), image(t.target));
      t.toggle(t.cards.indexOf(t.target[0]));
      assert.ok(!t.done);
      assert.equal(image(layers(level, round + 12).target), image(t.target));
    }
    assert.equal(pictures.size, 12);
  }
});
