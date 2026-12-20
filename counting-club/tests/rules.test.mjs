import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const read = (name) => readFileSync(new URL('../src/' + name + '.js', import.meta.url), 'utf8');
const rules = read('rules');
const assets = read('assets');
const { makeDeck, makeTask, drawSubject, TOTAL } = runInNewContext(
  rules + '\n({ makeDeck, makeTask, drawSubject, TOTAL })'
);

for (const level of [1, 2, 3]) {
  test('level ' + level + ' teaches five additions and their inverse subtractions', () => {
    assert.equal(TOTAL, 10);
    const max = level === 3 ? 10 : 5;
    for (let run = 0; run < 50; run++) {
      const deck = makeDeck(level);
      assert.equal(deck.length, TOTAL / 2);
      const tasks = Array.from({ length: TOTAL }, (_, i) => makeTask(level, i, deck));
      for (const [i, task] of tasks.entries()) {
        const { a, step, sign, options, result } = task;
        assert.ok(a >= 0 && a <= max);
        assert.ok(step >= 1 && step <= (level === 1 ? 1 : 5));
        assert.equal(sign, i % 2 ? -1 : 1);
        assert.equal(result, a + step * sign);
        assert.notEqual(result, tasks[i - 1]?.result);
        assert.equal(options.length, 3);
        assert.equal(new Set(options).size, 3);
        assert.ok(options.includes(result) && options.every((n) => n >= 0 && n <= max));
        if (sign < 0) {
          assert.equal(a, tasks[i - 1].result);
          assert.equal(result, tasks[i - 1].a);
        }
      }
      assert.ok(tasks.some((task) => task.result === (level === 3 ? 10 : 0)));
    }
  });
}

test('automatic picks use every subject once and avoid repeats across refills', () => {
  const { labelSets } = runInNewContext(assets + '\n({ labelSets })');
  for (const labels of labelSets) {
    const bag = { remaining: [] };
    for (let cycle = 0; cycle < 10; cycle++) {
      const last = bag.last;
      const choices = Array.from(labels, () => drawSubject(bag, labels.length));
      assert.notEqual(choices[0], last);
      assert.equal(new Set(choices).size, labels.length);
      assert.ok(choices.every((id) => labels[id]));
    }
  }
});

test('manual picks take priority without putting used subjects back', () => {
  const bag = { last: 2, remaining: [1, 0] };
  assert.equal(drawSubject(bag, 3, 0), 0);
  assert.equal(drawSubject(bag, 3, 0), 0);
  assert.equal(drawSubject(bag, 3), 1);
  assert.equal(bag.remaining.length, 0);
});

function load(storage) {
  return runInNewContext([assets, rules, read('storage'), '({ prefs, save })'].join('\n'), {
    localStorage: storage
  });
}

test('progress, preferences and shuffle bags survive a reload under the original key', () => {
  const data = new Map();
  const storage = { getItem: (key) => data.get(key), setItem: (key, value) => data.set(key, value) };
  const { prefs, save } = load(storage);
  assert.equal(prefs.lang, 'en');
  prefs.lang = 'pl';
  prefs.level = 3;
  prefs.voice = false;
  prefs.played['0-1'] = { deck: makeDeck(1), round: 7 };
  prefs.played['2-3'] = { deck: makeDeck(3), round: 1 };
  prefs.bags[0] = { last: 2, remaining: [0, 1] };
  save();
  assert.ok(data.has('counting-club-1'));
  assert.deepEqual(structuredClone(load(storage).prefs), structuredClone(prefs));
});

test('older saves and unknown languages keep their progress and use English', () => {
  const played = { '1-2': { deck: makeDeck(2), round: 5 } };
  for (const lang of [undefined, 'unknown']) {
    const { prefs } = load({ getItem: () => JSON.stringify({ level: 2, lang, played }) });
    assert.equal(prefs.lang, 'en');
    assert.deepEqual(structuredClone(prefs.played), structuredClone(played));
  }
});

test('partial moves survive reload and bad fields do not erase healthy worlds or preferences', () => {
  const deck = makeDeck(3);
  const played = {
    '0-3': { deck, round: 0, moves: 1 },
    '1-3': { deck, round: 1, moves: 2 },
    '2-3': { deck, round: 1, moves: 50 },
    '0-1': { deck: [[0, 4], ...makeDeck(1).slice(1)], round: 0 }
  };
  const saved = { lang: 'pl', music: false, level: -1, played };
  const { prefs } = load({ getItem: () => JSON.stringify(saved) });
  assert.equal(prefs.level, 1);
  assert.equal(prefs.lang, 'pl');
  assert.equal(prefs.music, false);
  assert.equal(prefs.played['0-3'].moves, 1);
  assert.equal(prefs.played['1-3'].moves, 2);
  assert.equal(prefs.played['2-3'].moves, undefined);
  assert.equal(prefs.played['2-3'].round, 1);
  assert.equal(prefs.played['0-1'], undefined);
});

test('invalid progress is skipped and blocked storage does not prevent play', () => {
  const { prefs } = load({
    getItem: () =>
      JSON.stringify({
        level: 2,
        played: { '0-2': { round: TOTAL, deck: makeDeck(2) } },
        bags: [{ last: 1, remaining: [1] }]
      })
  });
  assert.equal(prefs.level, 2);
  assert.equal(prefs.bags.length, 0);
  assert.equal(Object.keys(prefs.played).length, 0);
  const blocked = () => {
    throw new Error('Storage disabled');
  };
  const game = load({ getItem: blocked, setItem: blocked });
  assert.equal(game.prefs.level, 1);
  assert.doesNotThrow(game.save);
});
