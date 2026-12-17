'use strict';

const vowels = ['A', 'U', 'I', 'O', 'E', 'Y'];

// The parent panel, exercises and save reader share the same vocabulary.
function groupsOfSyllables(consonants, closed) {
  return [...consonants].map((c) =>
    [...'AOUEIY'].filter((v) => closed || c + v !== 'LY').map((v) => (closed ? v + c : c + v))
  );
}

function groupedStage(name, slug, groups) {
  return {
    name,
    slug,
    groups,
    levels: groups.map((group) => group[0]),
    topics: groups.map((group) => group.join(' · '))
  };
}

// Each scene is also told with the roles reversed, so the child has to
// read who did what instead of learning that one character always wins.
const storyPairs = [
  ['MAMA', 'TATA', 'MA', 'LODY', 'BUTY'],
  ['MAMA', 'TATA', 'MA', 'DOM', 'UL'],
  ['PILOT', 'DAMA', 'MA', 'BILET', 'MEDAL'],
  ['LALA', 'DAMA', 'MA', 'FOTEL', 'ALBUM'],
  ['TATA', 'MAMA', 'MA', 'WAFEL', 'FILET'],
  ['MAMA', 'LALA', 'MA', 'BUTY', 'DOM'],
  ['DAMA', 'MAMA', 'LUBI', 'BALET', 'BAL'],
  ['TATA', 'PILOT', 'LUBI', 'LATO', 'LOT'],
  ['LALA', 'TATA', 'LUBI', 'LODY', 'WAFEL'],
  ['MAMA', 'DAMA', 'LUBI', 'POLE', 'DOM']
].flatMap(([a, b, verb, x, y]) =>
  [
    [a, b],
    [b, a]
  ].map(([first, second]) => first + ' ' + verb + ' ' + x + '. ' + second + ' ' + verb + ' ' + y + '.')
);

function storyFacts(story) {
  return story
    .slice(0, -1)
    .split('. ')
    .map((line) => {
      const [person, verb, object] = line.split(' ');
      return { person, verb, object };
    });
}

function callKey(value) {
  return 'sounds/' + value.toLowerCase().replace('ę', 'e');
}

const stages = {
  1: { name: 'Samogłoski', slug: 'vowels', levels: vowels },
  2: { name: 'Sekwencje', slug: 'sequences', levels: ['AA', 'AU', 'AOU'] },
  3: groupedStage('Odgłosy', 'sounds', [
    ['MU', 'BE'],
    ['HAU', 'MIAU'],
    ['KO', 'PI'],
    ['KU', 'ME'],
    ['IHA', 'KWI'],
    ['KWA', 'HU'],
    ['GĘ', 'KRA'],
    ['KUM', 'GUL'],
    ['IA', 'BZU'],
    ['CYK', 'KUKURYKU']
  ]),
  4: groupedStage('Sylaby otwarte', 'open', groupsOfSyllables('PMBLFWTD', false)),
  5: groupedStage('Wyrazy', 'words', [
    ['MAMA', 'TATA'],
    ['LAMA', 'PUMA'],
    ['LUPA', 'MAPA'],
    ['LODY', 'BUTY'],
    ['WODA', 'FALA'],
    ['BUDA', 'BUDOWA'],
    ['LALA', 'MATA'],
    ['TAMA', 'LIPA'],
    ['LATO', 'POLE'],
    ['TUBA', 'DAMA'],
    ['WATA', 'LAWA'],
    ['PALETA', 'TAPETA'],
    ['MEWA', 'PALIWO'],
    ['FETA', 'MOPY'],
    ['DOMY', 'BABA']
  ]),
  6: groupedStage('Sylaby zamknięte', 'closed', [
    ['A MA', 'O MO'],
    ...groupsOfSyllables('MPLT', true),
    ['DOM', 'UL'],
    ['BUT', 'DYM'],
    ['MOTYL', 'FOTEL'],
    ['FILET', 'PUDEL'],
    ['BILET', 'PILOT'],
    ['MEDAL', 'BALET'],
    ['PALMA', 'LAMPA'],
    ['ALBUM', 'WAFEL'],
    ['BAL', 'LOT'],
    ['POMPA', 'MAMUT']
  ]),
  7: {
    name: 'Zdania',
    slug: 'sentences',
    levels: ['TO', 'MA', 'KTO'],
    topics: ['To mama.', 'Mama ma lody.', 'Kto ma lody? Kto lubi balet?'],
    groups: [
      ['MAMA', 'TATA', 'LAMA', 'PUMA', 'DOM', 'BUT', 'UL', 'DYM'].map((word) => 'TO ' + word + '.'),
      ['MAMA MA LODY.', 'TATA MA BUTY.', 'TATA MA LODY.', 'MAMA MA BUTY.'],
      storyPairs
    ]
  }
};
const stageCount = Object.keys(stages).length;

function shuffle(items) {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function makeWalk(level, stats, stage = 1, progress) {
  const steps = stages[stage].steps(level, stats, progress);
  return { steps, index: 0, missed: [], answered: false };
}

function activeStage(progress) {
  return progress.stages[progress.stage];
}

function levelStats(progress, level = activeStage(progress).level) {
  const key = stages[progress.stage].levels[level - 1];
  return activeStage(progress).stats[key];
}

function currentStep(walk) {
  return walk.steps[walk.index];
}

function respond(progress, letter) {
  const walk = activeStage(progress).walk;
  const step = currentStep(walk);
  if (walk.answered || step.kind === 'echo' || walk.missed.includes(letter)) return;
  if (step.kind === 'point' && !step.choices.includes(letter)) return;
  if (letter !== step.target) {
    if (step.kind !== 'point') return;
    walk.missed.push(letter);
    return 'retry';
  }

  walk.answered = true;
  if (step.kind === 'read') return 'reveal';
  if (step.choices.length === 1) return 'repeat';
  const score = progress.stage === 1 ? activeStage(progress).stats[letter] : levelStats(progress);
  rememberAnswer(activeStage(progress), step, walk.missed.length > 0);
  score.tries++;
  if (walk.missed.length) score.help = 2;
  else {
    score.first++;
    score.help = Math.max(0, score.help - 1);
  }
  return 'found';
}

function advance(progress) {
  const walk = activeStage(progress).walk;
  if (!walk || (!walk.answered && currentStep(walk).kind !== 'echo')) return false;
  delete walk.picked;
  delete walk.blocked;
  walk.index++;
  walk.answered = false;
  walk.missed = [];
  if (walk.index === walk.steps.length) {
    levelStats(progress).stars++;
    activeStage(progress).walk = null;
  }
  return true;
}

// An adult can confirm only the next level on the path.
function nextLesson(progress, stage) {
  const state = progress.stages[stage];
  const levels = stages[stage].levels;
  if (!state.open || !state.stats[levels[state.open - 1]].stars) return null;
  if (state.open < levels.length) return { stage, level: state.open + 1 };
  if (stages[stage + 1] && !progress.stages[stage + 1].open) return { stage: stage + 1, level: 1 };
  return null;
}

function canStartLesson(progress, stage, level, confirmed) {
  if (!Number.isInteger(stage) || !stages[stage] || !Number.isInteger(level) || level < 1) return false;
  const state = progress.stages[stage];
  if (level <= state.open) return true;
  if (!confirmed) return false;
  const next = nextLesson(progress, state.open ? stage : stage - 1);
  return next?.stage === stage && next.level === level;
}

function startLesson(progress, stage, level, confirmed = false) {
  if (!canStartLesson(progress, stage, level, confirmed)) return false;
  const state = progress.stages[stage];
  state.open = Math.max(level, state.open);
  if (state.level !== level || !state.walk) state.walk = planWalk(progress, stage, level);
  state.level = level;
  progress.stage = stage;
  return true;
}

// Put the correct sign on both sides at least once within each walk.
function practiceSteps(models, questions, reading) {
  const positions = shuffle([0, 1, Math.floor(Math.random() * 2)]);
  return [
    ...models.map((target) => ({ kind: 'echo', target })),
    ...questions.map(({ target, other, ...task }, i) => ({
      kind: 'point',
      target,
      ...task,
      choices: positions[i] ? [other, target] : [target, other]
    })),
    ...reading.map((target) => ({ kind: 'read', target }))
  ];
}

function pictureSteps(pair) {
  const [a, b] = shuffle(pair);
  return practiceSteps(
    pair,
    [
      { target: a, other: b },
      { target: b, other: a, mode: 'picture' },
      { target: a, other: b, mode: 'label' }
    ],
    shuffle(pair)
  );
}

// Compare familiar syllables with the same vowel, then reverse the order (MA / AM).
function contrastsFor(stage, level, target) {
  const prior = stage === 4 ? stages[4].groups.slice(0, level - 1) : stages[4].groups;
  return prior.flat().filter((v) => (stage === 4 ? v[1] === target[1] : v === target[1] + target[0]));
}

function syllableSteps(stage, level) {
  const group = stages[stage].groups[level - 1];
  const [a, b, c, d, e] = shuffle(group);
  return practiceSteps(
    [group.slice(0, 3).join(' '), group.slice(3).join(' ')],
    [
      { target: a, other: b },
      { target: c, other: d },
      { target: e, other: shuffle(contrastsFor(stage, level, e))[0] ?? a }
    ],
    [b, d + ' ' + a]
  );
}
