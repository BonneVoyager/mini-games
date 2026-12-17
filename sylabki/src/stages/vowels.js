'use strict';

// A walk always models a vowel in two different situations before asking questions.
function vowelSteps(level, stats) {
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
  return steps;
}

const stories = {
  a1: 'Lisek ziewa.',
  a2: 'Lisek kołysze misia.',
  u1: 'Tak huczy sowa.',
  u2: 'Wiatr szumi w lesie.',
  i1: 'Tak piszczy myszka.',
  i2: 'Lisek uśmiecha się szeroko.',
  o1: 'Ojej, co za niespodzianka!',
  o2: 'Spójrz, jaki piękny motyl!',
  e1: 'Lisek nie chce już jeść.',
  e2: 'Coś tu liskowi nie pasuje.',
  y1: 'Lisek podnosi ciężki kamień.',
  y2: 'Zaspany lisek się przeciąga.'
};

function vowelPrompt(walk) {
  const { index, missed } = walk;
  const { kind, target, story, choices } = currentStep(walk);
  const clip = target.toLowerCase();
  if (kind === 'echo') {
    const scene = clip + story;
    return {
      text: stories[scene] + ' Powtórz.',
      sounds: [index === 0 ? 'repeat' : 'listen', 240, scene, 240, clip, 480, 'your']
    };
  }
  if (kind === 'read') {
    return { text: 'Przeczytaj na głos.', sounds: ['read', 1250, 'check'] };
  }
  if (choices.length === 1) {
    return { text: 'Dotknij i powtórz.', sounds: ['single', 270, clip] };
  }
  const cue = missed.length ? 'retry' : ['give', 'trail', 'find'][index % 3];
  const text = cue === 'retry' ? 'Spróbujmy razem.' : 'Pokaż tabliczkę.';
  return { text: prefs.voice ? text : 'Pokaż ' + target + '.', sounds: [cue, 205, clip] };
}

Object.assign(stages[1], {
  steps: vowelSteps,
  prompt: vowelPrompt,
  pronounce: (target) => [target.toLowerCase()],
  render(step) {
    if (step.kind !== 'echo') return signScene(step, (value) => '<span>' + value + '</span>');
    const scene = step.target.toLowerCase() + step.story;
    return `
      <img class="story" src="assets/art/story/${scene}.webp" alt="${stories[scene]}">
      <button class="bubble" aria-label="Posłuchaj, ${step.target}">${step.target}</button>`;
  }
});
