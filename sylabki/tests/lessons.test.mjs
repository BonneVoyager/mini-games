import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url));
const {
  vowels,
  initialProgress,
  restoreProgress,
  makeWalk,
  startLevel,
  canUnlock,
  currentStep,
  respond,
  advance
} = runInNewContext(
  [
    read('src/rules.js'),
    read('src/storage.js'),
    '({vowels,initialProgress,restoreProgress,makeWalk,startLevel,canUnlock,currentStep,respond,advance})'
  ].join('\n')
);

function reload(progress) {
  return restoreProgress({ getItem: () => JSON.stringify(progress) });
}
function finish(progress) {
  while (progress.walk) {
    const { target, kind } = currentStep(progress.walk);
    if (kind !== 'echo') respond(progress, target);
    assert.ok(advance(progress));
  }
}

test('A alone introduces pointing without recording a recognition result', () => {
  const p = initialProgress();
  startLevel(p, 1);
  assert.equal(p.walk.steps.map((step) => step.kind).join(','), 'echo,echo,point,read');
  assert.equal(p.walk.steps.map((step) => step.target).join(''), 'AAAA');
  assert.equal(p.walk.steps[0].story, 1);
  assert.equal(p.walk.steps[1].story, 2);
  advance(p);
  advance(p);
  assert.equal(advance(p), false);
  assert.equal(respond(p, 'A'), 'repeat');
  advance(p);
  assert.equal(advance(p), false);
  assert.equal(respond(p, 'A'), 'reveal');
  advance(p);
  assert.equal(p.stats.A.tries, 0);
  assert.equal(p.stats.A.stars, 1);
  assert.equal(advance(p), false);
  assert.equal(p.stats.A.stars, 1);
  assert.equal(p.open, 1);
});

test('each new vowel requires a finished walk and a separate adult decision', () => {
  const p = initialProgress();
  assert.equal(vowels.join(''), 'AUIOEY');
  for (let level = 1; level <= vowels.length; level++) {
    assert.ok(startLevel(p, level, true));
    assert.equal(startLevel(p, level + 1, true), false);
    finish(p);
    assert.equal(p.open, level);
    assert.equal(canUnlock(p), level < vowels.length);
    assert.equal(startLevel(p, level + 1), false);
    assert.equal(startLevel(p, level + 2, true), false);
  }
  assert.equal(startLevel(p, 7, true), false);
  assert.ok(startLevel(p, 2));
  assert.equal(p.open, 6);
  assert.ok(p.walk.steps.every((step) => ['A', 'U'].includes(step.target)));
});

test('recognition uses only introduced signs with varied locations and mixed review', () => {
  const p = initialProgress();
  p.stats.U.help = 2;
  for (let level = 2; level <= 6; level++) {
    const known = vowels.slice(0, level);
    const focus = known.at(-1);
    const { steps } = makeWalk(level, p.stats);
    assert.equal(steps.length, level === 2 ? 7 : 8);
    assert.equal(new Set(steps.slice(0, 2).map((s) => s.story)).size, 2);
    const questions = steps.filter((s) => s.kind === 'point');
    for (const { target, choices } of questions) {
      assert.equal(choices.length, Math.min(level, 3));
      assert.equal(new Set(choices).size, choices.length);
      assert.ok(choices.includes(target));
      assert.ok(choices.every((v) => known.includes(v)));
    }
    const positions = questions.filter((s) => s.target === focus).map((s) => s.choices.indexOf(focus));
    assert.equal(positions.length, 2);
    assert.notEqual(positions[0], positions[1]);
    assert.ok(questions.some((s) => s.target === 'U'));
    assert.ok(steps.slice(-2).some((s) => s.kind === 'read' && s.target === 'U'));
  }
});

test('save and resume preserve retries, the sign order and already answered questions', () => {
  const p = initialProgress();
  startLevel(p, 1);
  finish(p);
  startLevel(p, 2, true);
  advance(p);
  advance(p);
  const step = currentStep(p.walk);
  const wrong = step.choices.find((v) => v !== step.target);
  assert.equal(respond(p, wrong), 'retry');
  assert.equal(advance(p), false);
  const resumed = reload(p);
  assert.deepEqual(resumed, p);
  assert.ok(startLevel(resumed, 2));
  assert.equal(respond(resumed, wrong), undefined);
  assert.equal(respond(resumed, step.target), 'found');
  const again = reload(resumed);
  assert.equal(respond(again, step.target), undefined);
  assert.equal(again.stats[step.target].tries, 1);
  assert.equal(again.stats[step.target].first, 0);
  assert.equal(again.stats[step.target].help, 2);
  finish(again);
  assert.equal(again.stats.U.stars, 1);
  assert.equal(again.stats.U.first + again.stats.A.first, 2);
});

test('a restricted browser or a broken save cannot block a fresh start', () => {
  assert.equal(
    restoreProgress({
      getItem() {
        throw Error();
      }
    }).level,
    1
  );
  assert.equal(restoreProgress({ getItem: () => '{' }).walk, null);
  const p = initialProgress();
  startLevel(p, 1);
  p.stats.A.stars = 3;
  p.voice = false;
  p.walk.steps[2].choices = ['Y'];
  const restored = reload(p);
  assert.equal(restored.walk, null);
  assert.equal(restored.stats.A.stars, 3);
  assert.equal(restored.voice, false);
});

test('all six vowel sounds, twelve scenes, spoken instructions and illustrations are local', () => {
  const cues = [
    'repeat',
    'your',
    'listen',
    'find',
    'give',
    'trail',
    'read',
    'check',
    'retry',
    'single',
    'good',
    'good2',
    'done'
  ];
  const art = ['forest', 'fox', 'logo', 'sign'];
  for (const name of vowels.map((v) => v.toLowerCase())) {
    cues.push(name, name + 1, name + 2);
    art.push('story/' + name + 1, 'story/' + name + 2);
  }
  for (const cue of cues) assert.ok(read('assets/audio/' + cue + '.mp3').length > 3000, cue);
  for (const image of art)
    assert.equal(read('assets/art/' + image + '.webp').toString('ascii', 8, 12), 'WEBP', image);
});
