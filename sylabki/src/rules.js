'use strict';

const vowels = ['A', 'U', 'I', 'O', 'E', 'Y'];

function shuffle(items) {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// A walk always models a vowel in two different situations before asking questions.
function makeWalk(level, stats) {
  const known = vowels.slice(0, level);
  const focus = known.at(-1);
  const stories = stats[focus].stars ? shuffle([1, 2]) : [1, 2];
  const steps = stories.map((story) => ({ kind: 'echo', target: focus, story }));
  if (level === 1) {
    // One sign lets the child learn the gesture. It isn't a recognition test.
    steps.push({ kind: 'point', target: focus, choices: [focus] }, { kind: 'read', target: focus });
  } else {
    // Sample two old sounds, favouring one that recently needed a second try.
    const older = shuffle(known.slice(0, -1)).sort((a, b) => stats[b].help - stats[a].help);
    const review = older.slice(0, 2);
    const targets = shuffle([focus, focus, ...review]);
    let focusPosition;
    for (const target of targets) {
      const others = shuffle(known.filter((v) => v !== target)).slice(0, 2);
      const choices = shuffle([target, ...others]);
      if (target === focus) {
        if (choices.indexOf(target) === focusPosition) choices.push(choices.shift());
        focusPosition = choices.indexOf(target);
      }
      steps.push({ kind: 'point', target, choices });
    }
    for (const target of shuffle([focus, review[0]])) steps.push({ kind: 'read', target });
  }
  return { steps, index: 0, missed: [], answered: false };
}

function currentStep(walk) {
  return walk.steps[walk.index];
}

function respond(progress, letter) {
  const walk = progress.walk;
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
  const score = progress.stats[letter];
  score.tries++;
  if (walk.missed.length) score.help = 2;
  else {
    score.first++;
    score.help = Math.max(0, score.help - 1);
  }
  return 'found';
}

function advance(progress) {
  const walk = progress.walk;
  if (!walk || (!walk.answered && currentStep(walk).kind !== 'echo')) return false;
  walk.index++;
  walk.answered = false;
  walk.missed = [];
  if (walk.index === walk.steps.length) {
    progress.stats[vowels[progress.level - 1]].stars++;
    progress.walk = null;
  }
  return true;
}

function canUnlock(progress) {
  return progress.open < vowels.length && progress.stats[vowels[progress.open - 1]].stars > 0;
}

function startLevel(progress, level, confirmed = false) {
  if (!Number.isInteger(level) || level < 1 || level > vowels.length) return false;
  if (level > progress.open) {
    if (!confirmed || !canUnlock(progress) || level !== progress.open + 1) return false;
    progress.open = level;
  }
  if (level !== progress.level || !progress.walk) progress.walk = makeWalk(level, progress.stats);
  progress.level = level;
  return true;
}
