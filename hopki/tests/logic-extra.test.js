const test = require('node:test');
const assert = require('node:assert/strict');
const { deck, flip, lights, echo, detective } = require('../src/logic-extra.js');

test('each memory level has twelve different decks with a partner for every card', () => {
  for (const [level, count] of [3, 6, 10].entries()) {
    const sets = new Set();
    const seen = new Set();
    for (let round = 0; round < 12; round++) {
      const cards = deck(level, round);
      const ids = new Set(cards);
      assert.equal(cards.length, count * 2);
      assert.equal(ids.size, count);
      sets.add([...ids].sort().join());
      let state = { open: [], matched: [] };
      for (const id of ids) {
        seen.add(id);
        const pair = cards.flatMap((picture, i) => picture === id ? [i] : []);
        assert.equal(pair.length, 2);
        state = flip(cards, state, pair[0]);
        assert.deepEqual(state.open, [pair[0]]);
        assert.equal(flip(cards, state, pair[0]), state);
        state = flip(cards, state, pair[1]);
        assert.equal(flip(cards, state, pair[1]), state);
      }
      assert.equal(state.matched.length, count * 2);
      assert.equal(state.open.length, 0);
    }
    assert.equal(sets.size, 12);
    assert.equal(seen.size, 36);
  }
});

test('a mismatch keeps previous matches and the next tap starts a fresh comparison', () => {
  const cards = [0, 1, 2, 1, 0, 2];
  let state = { open: [], matched: [] };
  for (const i of [1, 3, 2, 0]) state = flip(cards, state, i);
  assert.deepEqual(state, { open: [2, 0], matched: [1, 3] });
  state = flip(cards, state, 0);
  assert.deepEqual(state, { open: [0], matched: [1, 3] });
  state = flip(cards, state, 4);
  assert.deepEqual(state, { open: [], matched: [1, 3, 0, 4] });
});

test('twelve distinct firefly sequences per difficulty accept only the next light', () => {
  for (const [level, length] of [3, 5, 7].entries()) {
    const songs = new Set();
    for (let round = 0; round < 12; round++) {
      const { count, sequence } = lights(level, round);
      assert.equal(count, [3, 4, 6][level]);
      assert.equal(sequence.length, length);
      songs.add(sequence.join());
      let step = 0;
      for (const index of sequence) {
        assert.ok(index >= 0 && index < count);
        assert.notEqual(index, sequence[step - 1]);
        const wrong = (index + 1) % count;
        assert.equal(echo(sequence, step, wrong), step);
        step = echo(sequence, step, index);
      }
      assert.equal(step, length);
      assert.equal(echo(sequence, step, 0), length);
    }
    assert.equal(songs.size, 12);
    assert.deepEqual(lights(level, 12), lights(level, 0));
  }
});

test('each detective case has one solution and needs every displayed clue', () => {
  for (const [level, expected] of [1, 2, 4].entries()) {
    const targets = new Set();
    const positions = new Set();
    for (let round = 0; round < 12; round++) {
      const { animals, clues, target, answer } = detective(level, round);
      assert.equal(animals.length, [3, 6, 8][level]);
      assert.equal(new Set(animals.map(a => a.join())).size, animals.length);
      assert.equal(clues.length, expected);
      assert.equal(new Set(clues).size, expected);
      targets.add(target[0]);
      positions.add(answer);
      const matches = indices => animals.filter(animal => indices.every(i => animal[i] === target[i]));
      assert.deepEqual(matches(clues), [animals[answer]]);
      for (const omit of clues) assert.ok(matches(clues.filter(i => i !== omit)).length > 1);
    }
    assert.equal(targets.size, 12);
    assert.ok(positions.size >= 3);
  }
});
