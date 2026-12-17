import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const lessons = ['vowels', 'sequences', 'sounds', 'open', 'words', 'closed', 'sentences'];
const scripts = ['rules', 'practice', 'storage', ...lessons.map((name) => 'stages/' + name)];
const {
  stages,
  initialProgress,
  restoreProgress,
  activeStage,
  startLesson,
  currentStep,
  advance,
  respond,
  chooseTile,
  levelStats,
  makeWalk,
  wordParts
} = runInNewContext(
  [
    ...scripts.map((name) => readFileSync(new URL('../src/' + name + '.js', import.meta.url), 'utf8')),
    '({stages,initialProgress,restoreProgress,activeStage,startLesson,currentStep,advance,respond,chooseTile,levelStats,makeWalk,wordParts})'
  ].join('\n')
);

const reload = (p) => restoreProgress({ getItem: () => JSON.stringify(p) });
const stepIn = (p) => currentStep(activeStage(p).walk);

// Model completed prerequisite levels, then use the same parent gate as the menu.
function start(stage, level) {
  const p = initialProgress();
  for (let id = 1; id <= stage; id++) {
    const state = p.stages[id];
    const count = id === stage ? level - 1 : stages[id].levels.length;
    state.open = Math.max(count, state.open);
    for (const key of stages[id].levels.slice(0, count)) state.stats[key].stars = 1;
  }
  assert.ok(startLesson(p, stage, level, true));
  return p;
}

function finishStep(p) {
  const { kind, target, game, tiles, gap } = stepIn(p);
  if (tiles) {
    let sequence = [target];
    if (game === 'bridge') sequence = wordParts(target);
    if (game === 'tracks') sequence = tiles;
    if (game === 'leaf') sequence = [wordParts(target)[gap]];
    if (game === 'mushrooms') sequence = [target, target];
    const used = new Set();
    for (const unit of sequence) {
      const index = tiles.findIndex((value, i) => value === unit && !used.has(i));
      assert.ok(index >= 0, game + ' missing ' + unit);
      used.add(index);
      chooseTile(p, index);
    }
  } else if (kind !== 'echo') respond(p, target);
  assert.ok(advance(p));
}

function reach(p, game) {
  while (stepIn(p).game !== game) finishStep(p);
  return stepIn(p);
}

test('all eight activities and five scenes are reachable through the parent-approved course', () => {
  const p = initialProgress();
  const activities = new Set();
  const scenes = new Set();
  const animals = new Set();
  const words = new Set();
  const stories = new Set();
  for (let id = 1; id <= 7; id++) {
    for (let level = 1; level <= stages[id].levels.length; level++) {
      // Revisit the final level to cycle through all twenty stories.
      const rounds = id === 7 && level === 3 ? 20 : 1;
      for (let round = 0; round < rounds; round++) {
        assert.ok(startLesson(p, id, level, true));
        const state = activeStage(p);
        scenes.add(state.walk.scene);
        assert.deepEqual(reload(p).stages[id].walk, state.walk);
        while (state.walk) {
          const { kind, target, game, mode, story, source } = stepIn(p);
          if (game) activities.add(game);
          else if (kind === 'point' && !mode) activities.add('signs');
          else if (mode === 'question') activities.add('question');
          if (source !== undefined) assert.ok(source <= level && source <= state.open);
          if (kind === 'echo' && id === 3) animals.add(target);
          if (kind === 'echo' && (id === 5 || (id === 6 && level > 5))) words.add(target);
          if (id === 7 && level === 3 && !source) stories.add(story ?? target);
          finishStep(p);
        }
      }
    }
  }
  assert.deepEqual(
    activities,
    new Set(['signs', 'mushrooms', 'tracks', 'bridge', 'basket', 'owl', 'leaf', 'question'])
  );
  assert.deepEqual(scenes, new Set(['forest', 'stream', 'path', 'cottage', 'autumn']));
  assert.deepEqual([animals.size, words.size, stories.size], [20, 50, 20]);
});

for (const [game, stage, level] of [
  ['mushrooms', 4, 1],
  ['bridge', 5, 3]
]) {
  test(game + ' resumes a retry and partial solution, then scores exactly once', () => {
    let p = start(stage, level);
    const { tiles, target } = reach(p, game);
    const before = { ...levelStats(p) };
    const first = game === 'bridge' ? target.slice(0, 2) : target;
    const wrong = tiles.findIndex((v) => v !== first);
    const right = tiles.indexOf(first);
    assert.equal(chooseTile(p, wrong), 'retry');
    p = reload(p);
    assert.equal(chooseTile(p, wrong), undefined);
    assert.equal(chooseTile(p, right), 'part');
    assert.equal(advance(p), false);
    p = reload(p);
    assert.equal(chooseTile(p, right), undefined);
    assert.equal(levelStats(p).tries, before.tries);
    const last = tiles.findIndex(
      (v, i) => i !== right && v === (game === 'bridge' ? target.slice(2) : target)
    );
    assert.equal(chooseTile(p, last), 'found');
    p = reload(p);
    assert.equal(chooseTile(p, last), undefined);
    const { tries, first: unassisted } = levelStats(p);
    assert.deepEqual([tries, unassisted], [before.tries + 1, before.first]);
    assert.equal(activeStage(p).hard[0].target, target);
    assert.equal(activeStage(p).recent.at(-1), target);
    assert.ok(advance(p));
    assert.equal(activeStage(p).walk.picked, undefined);
  });
}

test('tracks enforce left-to-right checking even for equal vowels and never award a recognition', () => {
  let p = start(2, 1);
  const { tiles } = reach(p, 'tracks');
  const tries = levelStats(p).tries;
  assert.equal(chooseTile(p, 1), undefined);
  assert.equal(chooseTile(p, 0), 'part');
  p = reload(p);
  for (let i = 1; i < tiles.length; i++) {
    assert.equal(chooseTile(p, i), i === tiles.length - 1 ? 'reveal' : 'part');
  }
  assert.ok(advance(p));
  assert.equal(levelStats(p).tries, tries);
  assert.equal(activeStage(p).hard.length, 0);
});

test('twenty eligible choices give twelve current, five earlier and three difficult prompts', () => {
  const p = start(4, 3);
  const state = activeStage(p);
  const targets = stages[4].groups[2];
  const mix = [];
  state.walk = null;
  for (let turn = 0; turn < 7; turn++) {
    // Keep difficult items eligible and distinct from earlier-level reviews.
    state.hard = targets.map((target, i) => ({
      kind: 'point',
      source: 3,
      target,
      choices: [target, targets[(i + 1) % targets.length]]
    }));
    assert.ok(startLesson(p, 4, 3));
    while (state.walk) {
      const { kind, source, target } = stepIn(p);
      if (kind === 'point') {
        assert.ok(stages[4].groups[(source ?? 3) - 1].includes(target));
        mix.push(source === undefined ? 'current' : source === 3 ? 'hard' : 'earlier');
      }
      finishStep(p);
    }
  }
  const count = (role) => mix.slice(0, 20).filter((value) => value === role).length;
  assert.deepEqual(['current', 'earlier', 'hard'].map(count), [12, 5, 3]);
  assert.ok(state.recent.length <= 10);
  assert.deepEqual(reload(p).stages[4].recent, state.recent);
});

test('returning to an easier level skips later difficulties and favours the less recent call', () => {
  const p = start(3, 3);
  const state = activeStage(p);
  state.stats.MU.tries = 3;
  state.recent = ['MU'];
  state.hard = [{ kind: 'point', source: 3, target: 'KO', choices: ['KO', 'PI'] }];
  const restored = reload(p);
  assert.ok(startLesson(restored, 3, 2));
  const { walk, hard } = activeStage(restored);
  assert.equal(hard[0].target, 'KO');
  const reviews = walk.steps.filter((step) => step.source);
  assert.deepEqual(
    Array.from(reviews, (step) => step.target),
    ['BE']
  );
});

test('old approvals survive a longer course without opening any of the new pairs', () => {
  const old = initialProgress();
  delete old.trip;
  old.stage = 7;
  for (const [i, count] of [6, 3, 4, 8, 6, 7, 2].entries()) {
    const state = old.stages[i + 1];
    state.level = state.open = count;
    for (const key of stages[i + 1].levels.slice(0, count)) state.stats[key].stars = 1;
    for (const key of stages[i + 1].levels.slice(count)) delete state.stats[key];
    delete state.recent;
    delete state.hard;
  }
  const walk = makeWalk(2, old.stages[7].stats, 7);
  walk.index = 3;
  old.stages[7].walk = walk;
  const p = reload(reload(old));
  assert.equal(p.stage, 7);
  assert.deepEqual(activeStage(p).walk, walk);
  for (const [id, end] of [
    [3, 4],
    [5, 6],
    [6, 7]
  ]) {
    assert.equal(p.stages[id].open, end);
    assert.equal(startLesson(p, id, end + 1), false);
    assert.equal(startLesson(p, id, end + 2, true), false);
  }
});

test('invalid tiles, sources and moves discard the affected walk but keep earlier stars', () => {
  const p = start(5, 3);
  const { tiles, target } = reach(p, 'bridge');
  const first = tiles.indexOf(target.slice(0, 2));
  for (const corrupt of [
    (step) => (step.tiles[1] = 'ZZ'),
    (step) => (step.source = 4),
    (step) => (step.source = 0),
    (_, walk) => (walk.picked = [first, first]),
    (_, walk) => (walk.picked = [1 - first]),
    (_, walk) => (walk.blocked = [first]),
    (_, walk) => (walk.picked = [tiles.length])
  ]) {
    const copy = structuredClone(p);
    corrupt(stepIn(copy), activeStage(copy).walk);
    const restored = reload(copy);
    assert.equal(activeStage(restored).walk, null);
    assert.equal(activeStage(restored).stats.MAMA.stars, 1);
    assert.equal(restored.stage, 5);
  }
});
