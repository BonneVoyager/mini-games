import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url));
const shell = [read('src/rules.js'), read('src/practice.js'), read('src/storage.js')].join('\n');
const lessons = ['vowels', 'sequences', 'sounds', 'open', 'words', 'closed', 'sentences']
  .map((slug) => read('src/stages/' + slug + '.js'))
  .join('\n');
const {
  vowels,
  stages,
  initialProgress,
  restoreProgress,
  makeWalk,
  validWalk,
  activeStage,
  startLesson,
  nextLesson,
  currentStep,
  respond,
  advance
} = runInNewContext(
  [
    shell,
    lessons,
    '({vowels,stages,initialProgress,restoreProgress,makeWalk,validWalk,activeStage,startLesson,nextLesson,currentStep,respond,advance})'
  ].join('\n')
);

function reload(progress) {
  return restoreProgress({ getItem: () => JSON.stringify(progress) });
}

function finish(progress) {
  const stage = activeStage(progress);
  while (stage.walk) {
    const { target, kind } = currentStep(stage.walk);
    if (kind !== 'echo') respond(progress, target);
    assert.ok(advance(progress));
  }
}

function completedThrough(lastStage) {
  const p = initialProgress();
  for (let id = 1; id <= lastStage; id++) {
    for (let level = 1; level <= stages[id].levels.length; level++) {
      assert.ok(startLesson(p, id, level, true));
      finish(p);
    }
  }
  return p;
}

test('A alone introduces pointing without recording a recognition result', () => {
  const p = initialProgress();
  startLesson(p, 1, 1);
  const { walk, stats } = activeStage(p);
  assert.equal(walk.steps.map((step) => step.kind).join(','), 'echo,echo,point,read');
  assert.equal(walk.steps.map((step) => step.target).join(''), 'AAAA');
  assert.equal(walk.steps[0].story, 1);
  assert.equal(walk.steps[1].story, 2);
  advance(p);
  advance(p);
  assert.equal(advance(p), false);
  assert.equal(respond(p, 'A'), 'repeat');
  advance(p);
  assert.equal(advance(p), false);
  assert.equal(respond(p, 'A'), 'reveal');
  advance(p);
  assert.equal(stats.A.tries, 0);
  assert.equal(stats.A.stars, 1);
  assert.equal(advance(p), false);
  assert.equal(stats.A.stars, 1);
  assert.equal(activeStage(p).open, 1);
});

test('each new vowel requires a finished walk and a separate adult decision', () => {
  const p = initialProgress();
  assert.equal(vowels.join(''), 'AUIOEY');
  for (let level = 1; level <= vowels.length; level++) {
    assert.ok(startLesson(p, 1, level, true));
    assert.equal(startLesson(p, 1, level + 1, true), false);
    assert.equal(startLesson(p, 2, 1, true), false);
    finish(p);
    assert.equal(activeStage(p).open, level);
    const next = nextLesson(p, 1);
    assert.equal(next.stage, level < vowels.length ? 1 : 2);
    assert.equal(next.level, level < vowels.length ? level + 1 : 1);
    assert.equal(startLesson(p, 1, level + 1), false);
    assert.equal(startLesson(p, 1, level + 2, true), false);
  }
  assert.equal(startLesson(p, 1, 7, true), false);
  assert.ok(startLesson(p, 1, 2));
  assert.equal(activeStage(p).open, 6);
  assert.ok(activeStage(p).walk.steps.every((step) => ['A', 'U'].includes(step.target)));
});

test('recognition uses only introduced signs with varied locations and mixed review', () => {
  const p = initialProgress();
  const { stats } = activeStage(p);
  stats.U.help = 2;
  for (let level = 2; level <= 6; level++) {
    const known = vowels.slice(0, level);
    const focus = known.at(-1);
    const { steps } = makeWalk(level, stats);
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
  startLesson(p, 1, 1);
  finish(p);
  startLesson(p, 1, 2, true);
  advance(p);
  advance(p);
  const step = currentStep(activeStage(p).walk);
  const wrong = step.choices.find((v) => v !== step.target);
  assert.equal(respond(p, wrong), 'retry');
  assert.equal(advance(p), false);
  const resumed = reload(p);
  assert.deepEqual(resumed, p);
  assert.ok(startLesson(resumed, 1, 2));
  assert.equal(respond(resumed, wrong), undefined);
  assert.equal(respond(resumed, step.target), 'found');
  const again = reload(resumed);
  assert.equal(respond(again, step.target), undefined);
  const { stats } = activeStage(again);
  assert.equal(stats[step.target].tries, 1);
  assert.equal(stats[step.target].first, 0);
  assert.equal(stats[step.target].help, 2);
  finish(again);
  assert.equal(stats.U.stars, 1);
  assert.equal(stats.U.first + stats.A.first, 2);
});

test('a restricted browser or a broken save cannot block a fresh start', () => {
  const blocked = restoreProgress({
    getItem() {
      throw Error();
    }
  });
  assert.equal(activeStage(blocked).level, 1);
  assert.equal(activeStage(restoreProgress({ getItem: () => '{' })).walk, null);
  const p = initialProgress();
  startLesson(p, 1, 1);
  activeStage(p).stats.A.stars = 3;
  p.voice = false;
  activeStage(p).walk.steps[2].choices = ['Y'];
  const restored = reload(p);
  assert.equal(activeStage(restored).walk, null);
  assert.equal(activeStage(restored).stats.A.stars, 3);
  assert.equal(restored.voice, false);
});

test('original single-stage saves retain settings, scores and the current walk', () => {
  const p = completedThrough(1);
  startLesson(p, 1, 3);
  advance(p);
  p.music = p.effects = false;
  const legacy = { ...activeStage(p), music: false, effects: false, voice: true };
  const migrated = reload(legacy);
  assert.deepEqual({ ...migrated }, { ...p, trip: 0 });
  assert.equal(startLesson(migrated, 2, 1), false);
  assert.ok(startLesson(migrated, 2, 1, true));
});

test('adult confirmation gates each sequence level, including the first after Y', () => {
  const p = completedThrough(1);
  for (let level = 1; level <= 3; level++) {
    assert.equal(startLesson(p, 2, level), false);
    assert.equal(startLesson(p, 2, level + 1, true), false);
    assert.ok(startLesson(p, 2, level, true));
    assert.equal(startLesson(p, 2, level + 1, true), false);
    assert.equal(nextLesson(p, 2), null);
    finish(p);
    assert.equal(activeStage(p).open, level);
    assert.deepEqual(reload(p), p);
  }
  assert.deepEqual({ ...nextLesson(p, 2) }, { stage: 3, level: 1 });
  assert.equal(startLesson(p, 3, 1), false);
  assert.equal(startLesson(p, 2, 4, true), false);
  assert.equal(p.stage, 2);
  assert.ok(startLesson(p, 3, 1, true));
});

test('sequence walks progress from repetitions to ordered pairs and triples', () => {
  const p = completedThrough(1);
  for (const [level, example] of [
    [1, 'AA'],
    [2, 'AU'],
    [3, 'AOU']
  ]) {
    assert.ok(startLesson(p, 2, level, true));
    assert.equal(currentStep(activeStage(p).walk).target, example);
    for (let round = 0; round < 2; round++) {
      assert.ok(startLesson(p, 2, level));
      const { steps } = activeStage(p).walk;
      assert.equal(steps.map((s) => s.kind).join(','), 'echo,echo,point,point,point,read,read');
      const positions = new Set();
      for (const { target, choices, source = level } of steps) {
        assert.ok(source <= level);
        for (const value of choices ?? [target]) {
          assert.match(value, /^[AUIOEY]{2,3}$/);
          assert.equal(new Set(value).size === 1, source === 1);
          if (source > 1) assert.equal(value.length, source);
        }
        if (!choices) continue;
        assert.equal(new Set(choices).size, 2);
        positions.add(choices.indexOf(target));
        if (source > 1) assert.equal([...choices[0]].sort().join(''), [...choices[1]].sort().join(''));
      }
      assert.deepEqual(positions, new Set([0, 1]));
      finish(p);
    }
    const stats = activeStage(p).stats[example];
    assert.equal(stats.stars, 2);
    assert.equal(stats.tries, 6);
    assert.equal(stats.first, 6);
  }
});

test('switching stages preserves both walks and a sequence retry without double scoring', () => {
  const p = completedThrough(1);
  startLesson(p, 1, 2);
  advance(p);
  const review = activeStage(p);
  startLesson(p, 2, 1, true);
  advance(p);
  advance(p);
  const step = currentStep(activeStage(p).walk);
  const wrong = step.choices.find((v) => v !== step.target);
  assert.equal(respond(p, wrong), 'retry');
  assert.equal(advance(p), false);
  const resumed = reload(p);
  assert.ok(startLesson(resumed, 1, 2));
  assert.deepEqual(activeStage(resumed), review);
  assert.ok(startLesson(resumed, 2, 1));
  assert.deepEqual(resumed, p);
  assert.equal(respond(resumed, wrong), undefined);
  assert.equal(respond(resumed, step.target), 'found');
  const again = reload(resumed);
  assert.equal(respond(again, step.target), undefined);
  finish(again);
  const { stars, tries, first } = activeStage(again).stats.AA;
  assert.deepEqual([stars, tries, first], [1, 3, 2]);
  assert.deepEqual(again.stages[1], review);
});

test('invalid saved sequences are discarded and cannot bypass stage one', () => {
  const p = completedThrough(1);
  startLesson(p, 2, 1, true);
  finish(p);
  startLesson(p, 2, 2, true);
  activeStage(p).walk.steps[0].target = 'AA';
  const restored = reload(p);
  assert.equal(activeStage(restored).walk, null);
  assert.equal(activeStage(restored).stats.AA.stars, 1);
  p.stages[1].stats.Y.stars = 0;
  const locked = reload(p);
  assert.equal(locked.stage, 1);
  assert.equal(locked.stages[2].open, 0);
  p.stages[1].stats.Y.stars = 1;
  p.stages[1].stats.U.stars = 0;
  const missingVowel = reload(p);
  assert.equal(missingVowel.stages[1].open, 2);
  assert.equal(missingVowel.stages[2].open, 0);
});

test('two-stage saves keep both walks and require approval to enter animal sounds', () => {
  const p = completedThrough(2);
  p.music = p.voice = false;
  for (const id of [1, 2]) {
    startLesson(p, id, 2);
    advance(p);
  }
  const migrated = reload({ ...p, stages: { 1: p.stages[1], 2: p.stages[2] } });
  assert.deepEqual(migrated, p);
  assert.equal(startLesson(migrated, 3, 1), false);
  assert.ok(startLesson(migrated, 3, 1, true));
});

test('each step from sounds through comprehension needs a completed walk and adult confirmation', () => {
  const p = completedThrough(2);
  for (let id = 3; id <= 7; id++) {
    for (const [index, key] of stages[id].levels.entries()) {
      const level = index + 1;
      assert.deepEqual({ ...nextLesson(p, p.stage) }, { stage: id, level });
      assert.equal(startLesson(p, id, level + 1, true), false);
      assert.equal(startLesson(p, id, level), false);
      assert.ok(startLesson(p, id, level, true));
      assert.equal(nextLesson(p, id), null);
      assert.equal(startLesson(p, id + 1, 1, true), false);
      const stage = activeStage(p);
      assert.ok(validWalk(stage.walk, id, level));
      assert.equal(validWalk(stage.walk, id, level === 1 ? 2 : 1), false);
      const questions = stage.walk.steps.filter((step) => step.kind === 'point');
      assert.deepEqual(new Set(questions.map((q) => q.choices.indexOf(q.target))), new Set([0, 1]));
      finish(p);
      assert.equal(stage.open, level);
      const { stars, tries, first } = stage.stats[key];
      assert.deepEqual([stars, tries, first], [1, questions.length, questions.length]);
    }
  }
  assert.equal(nextLesson(p, 7), null);
  assert.equal(startLesson(p, 8, 1, true), false);
  assert.deepEqual(reload(p), p);
});

test('open syllables build the first words before the vowel and consonant change places', () => {
  const known = new Set();
  for (const [index, group] of stages[4].groups.entries()) {
    const { steps } = makeWalk(index + 1, {}, 4);
    const models = steps.filter((s) => s.kind === 'echo').flatMap((s) => s.target.split(' '));
    assert.deepEqual(new Set(models), new Set(group));
    for (const syllable of group) {
      assert.match(syllable, /^[^AUIOEY][AUIOEY]$/);
      known.add(syllable);
    }
    for (const step of steps) {
      for (const choice of step.choices ?? []) assert.ok(known.has(choice), choice);
    }
  }
  for (const word of stages[5].groups.flat()) {
    assert.equal(word.length % 2, 0);
    for (const part of word.match(/../g)) assert.ok(known.has(part), word);
  }
  for (const group of stages[6].groups.slice(1, 5)) {
    for (const syllable of group) assert.match(syllable, /^[AUIOEY][^AUIOEY]$/);
  }
});

test('comprehension questions match each story and ask about both roles', () => {
  for (let stars = 0; stars < 20; stars++) {
    const { steps } = makeWalk(3, { KTO: { stars } }, 7);
    const roles = new Set();
    for (const { mode, target, ask, story, choices } of steps.filter((s) => s.kind === 'point')) {
      assert.equal(mode, 'question');
      const lines = story.slice(0, -1).split('. ');
      assert.deepEqual(new Set(choices), new Set(lines.map((line) => line.split(' ')[0])));
      const index = lines.findIndex((line) => line.startsWith(target + ' ') && line.endsWith(' ' + ask));
      assert.notEqual(index, -1);
      roles.add(index);
    }
    assert.deepEqual(roles, new Set([0, 1]));
  }
});

function pausedReviews() {
  const p = completedThrough(7);
  for (let id = 1; id <= 7; id++) {
    assert.ok(startLesson(p, id, stages[id].levels.length));
    const { walk } = activeStage(p);
    while (currentStep(walk).kind === 'echo') assert.ok(advance(p));
    const { target, choices } = currentStep(walk);
    assert.equal(
      respond(
        p,
        choices.find((v) => v !== target)
      ),
      'retry'
    );
    assert.equal(advance(p), false);
  }
  return p;
}

test('retries resume independently and only choices count, once per question', () => {
  const saved = pausedReviews();
  let p = reload(saved);
  assert.deepEqual(p, saved);
  for (let id = 7; id >= 3; id--) {
    const { level, stats, walk } = saved.stages[id];
    const key = stages[id].levels[level - 1];
    assert.ok(startLesson(p, id, level));
    assert.deepEqual(activeStage(p), saved.stages[id]);
    const { target } = currentStep(walk);
    assert.equal(respond(p, walk.missed[0]), undefined);
    assert.equal(respond(p, target), 'found');
    p = reload(p);
    assert.equal(respond(p, target), undefined);
    finish(p);
    const { tries, first, stars } = activeStage(p).stats[key];
    const questions = walk.steps.filter((step) => step.kind === 'point').length;
    assert.equal(stats[key].tries, questions);
    assert.equal(tries - stats[key].tries, questions);
    assert.equal(first - stats[key].first, questions - 1);
    assert.equal(stars - stats[key].stars, 1);
  }
  assert.ok(startLesson(p, 2, 1));
  assert.equal(activeStage(p).walk.index, 0);
  assert.deepEqual(p.stages[1], saved.stages[1]);
});

test('a missing star in an earlier stage locks later stages on reload', () => {
  const p = completedThrough(7);
  p.stages[4].stats[stages[4].levels[1]].stars = 0;
  const restored = reload(p);
  assert.equal(restored.stages[4].open, 2);
  assert.deepEqual(restored.stages[3], p.stages[3]);
  for (let id = 5; id <= 7; id++) {
    assert.equal(restored.stages[id].open, 0);
    assert.equal(startLesson(restored, id, 1, true), false);
  }
});

test('unknown stories, invalid questions and mismatched answers discard only the damaged walk', () => {
  const p = pausedReviews();
  const otherParent = activeStage(p).walk.missed.pop();
  const expected = reload(p);
  expected.stages[7].walk = null;
  for (const change of [
    { story: 'MAMA MA LODY. TATA MA DYM.' },
    { story: null },
    { ask: 'DYM' },
    { ask: null },
    { mode: 'picture' },
    { target: otherParent }
  ]) {
    const damaged = structuredClone(p);
    const review = damaged.stages[7].walk;
    Object.assign(currentStep(review), change);
    assert.equal(validWalk(review, 7, 3), false);
    assert.deepEqual(reload(damaged), expected);
  }
});

test('all seven stage scripts load before the menu and restore saved walks', () => {
  const p = pausedReviews();
  const localStorage = { getItem: () => JSON.stringify(p) };
  const scripts = Array.from(
    read('index.html')
      .toString()
      .matchAll(/<script src="([^"]+)"/g),
    (m) => m[1]
  );
  assert.equal(scripts.at(-1), 'src/main.js');
  const stageScripts = scripts.filter((path) => path.startsWith('src/stages/'));
  assert.deepEqual(
    stageScripts,
    Object.values(stages).map(({ slug }) => 'src/stages/' + slug + '.js')
  );
  const restored = runInNewContext([shell, ...stageScripts.map(read), 'JSON.stringify(prefs)'].join('\n'), {
    localStorage
  });
  assert.equal(restored, JSON.stringify(p));
});

test('the menu and startup downloads cover the complete picture and sound folders', () => {
  const { pictures, speech } = runInNewContext(
    [shell, lessons, read('src/media.js'), 'lessonMedia()'].join('\n')
  );
  const files = (folder, suffix) =>
    new Set(
      readdirSync(new URL('../assets/' + folder + '/', import.meta.url), { recursive: true })
        .filter((name) => name.endsWith(suffix))
        .map((name) => name.replaceAll('\\', '/').slice(0, -suffix.length))
    );
  assert.deepEqual(new Set(['forest', 'fox', 'logo', ...pictures]), files('art', '.webp'));
  assert.deepEqual(new Set(['forest', ...speech]), files('audio', '.mp3'));
});

test('menu music is independent of speech and effects and works with older saves', () => {
  const p = initialProgress();
  startLesson(p, 1, 1);
  advance(p);
  delete p.music;
  assert.equal(reload(p).music, true);
  p.music = false;
  assert.deepEqual(reload(p), p);
  p.music = true;
  p.voice = p.effects = false;
  assert.deepEqual(reload(p), p);
});

test('automatic and manual playback share a separate shuffle for each vowel', async () => {
  const played = [];
  class Audio {
    async play() {
      played.push(this.src);
      this.onended();
    }
  }
  const events = { addEventListener() {} };
  const prefs = initialProgress();
  const sound = runInNewContext(
    [read('src/rules.js'), read('src/media.js'), read('src/audio.js'), 'sound'].join('\n'),
    {
      Audio,
      document: events,
      window: events,
      prefs
    }
  );
  const letters = vowels.map((v) => v.toLowerCase());
  for (let i = 0; i < 12; i++) {
    prefs.voice = i % 2 === 0;
    await sound.say(...letters);
    if (!prefs.voice) await sound.replay(...letters);
  }
  assert.equal(played.length, letters.length * 12);
  for (const [index, letter] of letters.entries()) {
    const takes = played.filter((_, n) => n % letters.length === index);
    const expected = ['', '-2', '-3', '-4'].map((suffix) => 'assets/audio/' + letter + suffix + '.mp3');
    for (let i = 0; i < takes.length; i += 4) {
      assert.deepEqual(new Set(takes.slice(i, i + 4)), new Set(expected));
      if (i) assert.notEqual(takes[i - 1], takes[i]);
    }
  }
  await sound.replay('a1', 'your');
  assert.equal(played.at(-2), 'assets/audio/a1.mp3');
  for (let i = 0; i < 5; i++) await sound.replay('your');
  const prompts = played.slice(-6);
  for (let i = 0; i < 6; i += 3)
    assert.deepEqual(
      new Set(prompts.slice(i, i + 3)),
      new Set(['assets/audio/your.mp3', 'assets/audio/your-2.mp3', 'assets/audio/your-3.mp3'])
    );
  assert.notEqual(prompts[2], prompts[3]);
});

function checkMedia(cues, art) {
  for (const cue of cues) assert.ok(read('assets/audio/' + cue + '.mp3').length > 3000, cue);
  for (const image of art)
    assert.equal(read('assets/art/' + image + '.webp').toString('ascii', 8, 12), 'WEBP', image);
}

test('four recordings per vowel, twelve scenes, instructions and menu music are local', () => {
  const cues = [
    'forest',
    'sequences/follow',
    'sequences/show',
    'sequences/read',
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
  const art = ['forest', 'fox', 'logo', 'sign', 'sequences/board'];
  for (const name of vowels.map((v) => v.toLowerCase())) {
    const takes = ['', '-2', '-3', '-4'].map((suffix) => name + suffix);
    const recordings = takes.map((cue) => read('assets/audio/' + cue + '.mp3').toString('base64'));
    assert.equal(new Set(recordings).size, 4);
    cues.push(...takes, name + 1, name + 2);
    art.push('story/' + name + 1, 'story/' + name + 2);
  }
  checkMedia(cues, art);
});

test('all reading groups have local narration, question cues and matching illustrations', () => {
  const { prefs, stages: book } = runInNewContext(
    [shell, lessons, read('src/game.js'), '({ prefs, stages })'].join('\n'),
    { document: { querySelector: () => null } }
  );
  const cues = new Set(['join', 'pick', 'choose', 'sentences/finishbook']);
  const art = new Set();
  for (let id = 3; id <= 7; id++) {
    prefs.stage = id;
    const view = book[id];
    const state = activeStage(prefs);
    for (const [index, group] of view.groups.entries()) {
      state.level = index + 1;
      state.walk = makeWalk(state.level, state.stats, id);
      // Include all models, even the ones deferred until a repeat walk.
      for (const target of group) {
        const picture = view.picture?.(target);
        if (picture) art.add(picture.path);
        const recordings = view.pronounce(target, false).filter((part) => typeof part === 'string');
        assert.ok(recordings.length, target);
        for (const cue of recordings) cues.add(cue);
        if (id === 7 && state.level === 3) {
          for (const [, noun] of target.matchAll(/ MA ([A-Z]+)\./g)) {
            cues.add('sentences/kto-' + noun.toLowerCase());
          }
        }
      }
    }
  }
  checkMedia(cues, art);
});

test('reading prompts model the syllables but leave the answer to the child', () => {
  const { prefs, lessonPrompt } = runInNewContext(
    [shell, lessons, read('src/game.js'), '({ prefs, lessonPrompt })'].join('\n'),
    { document: { querySelector: () => ({ querySelectorAll: () => [] }) } }
  );
  function clips(walk, index) {
    walk.index = index;
    return Array.from(lessonPrompt().sounds).filter((part) => typeof part === 'string');
  }

  prefs.stage = 5;
  const words = prefs.stages[5];
  words.level = 6;
  words.walk = makeWalk(6, words.stats, 5);
  assert.deepEqual(clips(words.walk, 1), ['join', 'open/bu', 'open/do', 'open/wa', 'words/budowa', 'your']);
  assert.deepEqual(clips(words.walk, 3), ['choose']);
  assert.deepEqual(clips(words.walk, 4), ['pick']);
  assert.deepEqual(clips(words.walk, 5), ['read', 'check']);
  const target = currentStep(words.walk).target;
  assert.equal(respond(prefs, target), 'reveal');
  assert.deepEqual(clips(words.walk, 5), ['words/' + target.toLowerCase()]);

  prefs.stage = 7;
  const book = prefs.stages[7];
  book.level = 3;
  book.walk = makeWalk(3, book.stats, 7);
  for (const index of [2, 3, 4]) {
    const { ask, story } = book.walk.steps[index];
    const verb = story.includes(' LUBI ') ? 'lubi' : 'ma';
    assert.deepEqual(clips(book.walk, index), [
      'sentences/kto-' + (verb === 'lubi' ? 'lubi-' : '') + ask.toLowerCase()
    ]);
    assert.equal(lessonPrompt().text, 'Kto ' + verb + ' ' + ask.toLowerCase() + '?');
  }
});
