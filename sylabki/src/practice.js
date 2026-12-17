'use strict';

// Across twenty recognition prompts: twelve on the current skill,
// five on an earlier one, three on items which needed a second try.
// A short walk always starts its choices with something just modelled.
const practiceCycle = [
  'current',
  'review',
  'current',
  'current',
  'hard',
  'current',
  'review',
  'current',
  'current',
  'review',
  'current',
  'hard',
  'current',
  'current',
  'review',
  'current',
  'review',
  'current',
  'hard',
  'current'
];
const landscapes = ['forest', 'stream', 'path', 'cottage', 'autumn'];

function taskKey(step) {
  return step.mode === 'question' ? step.story + step.ask : step.target;
}

function rememberAnswer(state, step, missed) {
  const key = taskKey(step);
  state.recent = [...state.recent.filter((item) => item !== key), key].slice(-10);
  state.hard = state.hard.filter((item) => taskKey(item) !== key);
  if (!missed) return;
  const { target, choices, mode, ask, story } = step;
  const item = { kind: 'point', source: step.source ?? state.level, target, choices };
  if (mode) item.mode = mode;
  if (mode === 'question') Object.assign(item, { ask, story });
  state.hard.push(item);
  if (state.hard.length > 10) state.hard.shift();
}

function practiceRoles(stats, count, start = 0) {
  const offset = Object.values(stats).reduce((n, item) => n + item.tries, start);
  return Array.from({ length: count }, (_, i) => practiceCycle[(offset + i) % practiceCycle.length]);
}

function reviewQuestions(stage, level, state, walk) {
  const { stats, hard, recent } = state;
  const earlier = stages[stage].levels.slice(0, level - 1).flatMap((key, i) =>
    stats[key].stars
      ? stages[stage]
          .steps(i + 1, stats)
          .filter((step) => step.kind === 'point')
          .map((step) => ({ ...step, source: i + 1 }))
      : []
  );
  const difficult = hard.filter((item) => item.source <= level);
  const seen = new Set();
  const rotation = practiceRoles(stats, 3);
  const first = rotation.indexOf('current');
  [rotation[0], rotation[first]] = [rotation[first], rotation[0]];
  for (const [i, role] of rotation.entries()) {
    const index = i + 2;
    const step = walk.steps[index];
    const pick = (items) =>
      shuffle(items)
        .filter((task) => !seen.has(taskKey(task)))
        .sort((a, b) => recent.indexOf(taskKey(a)) - recent.indexOf(taskKey(b)))[0];
    const replacement = role === 'current' ? null : (role === 'hard' && pick(difficult)) || pick(earlier);
    if (replacement) {
      // Keep the correct answer on the side assigned by the walk generator.
      const position = step.choices.indexOf(step.target);
      const other = replacement.choices.find((v) => v !== replacement.target);
      walk.steps[index] = {
        ...replacement,
        choices: position ? [other, replacement.target] : [replacement.target, other]
      };
    }
    seen.add(taskKey(walk.steps[index]));
  }
}

// Tiles always represent a complete spoken unit. Only the adult decides
// when a new set of syllables or words becomes available.
const longerWords = {
  MOTYL: 'MO TYL',
  FOTEL: 'FO TEL',
  FILET: 'FI LET',
  PUDEL: 'PU DEL',
  BILET: 'BI LET',
  PILOT: 'PI LOT',
  MEDAL: 'ME DAL',
  BALET: 'BA LET',
  PALMA: 'PAL MA',
  LAMPA: 'LAM PA',
  ALBUM: 'AL BUM',
  WAFEL: 'WA FEL',
  POMPA: 'POM PA',
  MAMUT: 'MA MUT'
};
function wordParts(word) {
  return longerWords[word]?.split(' ') ?? word.match(/../g);
}
function syllableClip(part) {
  if (part === 'LOT') return 'words/lot';
  const key = part.toLowerCase();
  if (part.length === 1) return key;
  return (vowels.includes(part[0]) || part.length === 3 ? 'closed/' : 'open/') + key;
}

function trackParts(stage, target) {
  return stage === 2 ? [...target] : target.split(' ');
}

function decorateWalk(walk, stage, level, round) {
  const questions = walk.steps.filter((step) => step.kind === 'point');
  let special = false;
  for (const [i, step] of questions.entries()) {
    const source = step.source ?? level;
    const { target, choices, mode } = step;
    const other = choices.find((v) => v !== target);
    if (!other) continue;
    if (mode === 'picture' && (round + source) % 2 === 1) {
      step.game = 'basket';
    } else if (stage === 5 && !special && mode !== 'picture') {
      const parts = wordParts(target);
      const extra = shuffle(wordParts(other).filter((v) => !parts.includes(v)))[0];
      if ((source + round) % 2 === 1 && new Set(parts).size > 1 && (parts.length === 3 || extra)) {
        step.game = 'bridge';
        // With only two reversed tiles, always tapping right then left works.
        step.tiles = shuffle(parts.length === 2 ? [...parts, extra] : parts);
      } else {
        step.game = 'leaf';
        step.gap = Math.floor(Math.random() * parts.length);
        const answer = parts[step.gap];
        const distractor = shuffle([...parts, ...wordParts(other)].filter((v) => v !== answer))[0];
        step.tiles = shuffle([answer, distractor]);
      }
      special = true;
    } else if (
      !special &&
      !mode &&
      i === (round + level) % questions.length &&
      (stage === 1 ||
        (stage === 3 && Math.max(target.length, other.length) <= 4) ||
        stage === 4 ||
        (stage === 6 && source >= 2 && source <= 5))
    ) {
      const owl = (stage === 4 || stage === 6) && (round + source) % 2 === 0;
      step.game = owl ? 'owl' : 'mushrooms';
      step.tiles = shuffle([target, other, owl ? other : target]);
      special = true;
    }
  }
  const last = walk.steps.at(-1);
  if ((stage === 2 || stage === 4 || (stage === 6 && level <= 5)) && (round + level) % 2 === 1) {
    last.game = 'tracks';
    last.tiles = trackParts(stage, last.target);
  }
}

function planWalk(progress, stage, level) {
  const state = progress.stages[stage];
  const round = state.stats[stages[stage].levels[level - 1]].stars;
  const walk = makeWalk(level, state.stats, stage, progress);
  if (stage > 1) reviewQuestions(stage, level, state, walk);
  if (round && [3, 5, 6].includes(stage) && stages[stage].groups[level - 1].length === 2 && round % 2) {
    [walk.steps[0], walk.steps[1]] = [walk.steps[1], walk.steps[0]];
  }
  decorateWalk(walk, stage, level, round);
  walk.scene = landscapes[progress.trip % landscapes.length];
  progress.trip = (progress.trip + 1) % landscapes.length;
  return walk;
}

function tileMatches(step, index, count) {
  const value = step.tiles[index];
  if (step.game === 'tracks') return index === count;
  if (step.game === 'bridge') return value === wordParts(step.target)[count];
  if (step.game === 'leaf') return value === wordParts(step.target)[step.gap];
  return value === step.target;
}

function requiredTiles(step) {
  if (step.game === 'mushrooms') return 2;
  if (step.game === 'bridge') return wordParts(step.target).length;
  if (step.game === 'tracks') return step.tiles.length;
  return 1;
}

// A multi-tap puzzle is a single recognition attempt. A check along the
// tracks is independent reading, never a scored answer.
function chooseTile(progress, index) {
  const { walk } = activeStage(progress);
  const step = currentStep(walk);
  if (
    walk.answered ||
    !Number.isInteger(index) ||
    !step.tiles?.[index] ||
    walk.picked?.includes(index) ||
    walk.blocked?.includes(index)
  )
    return;
  const count = walk.picked?.length ?? 0;
  if (!tileMatches(step, index, count)) {
    if (step.game === 'tracks') return;
    (walk.blocked ??= []).push(index);
    const wrong = step.choices.find((v) => v !== step.target);
    respond(progress, wrong);
    return 'retry';
  }
  (walk.picked ??= []).push(index);
  delete walk.blocked;
  if (walk.picked.length < requiredTiles(step)) return 'part';
  return respond(progress, step.target);
}
