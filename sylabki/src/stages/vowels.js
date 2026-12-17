'use strict';

// A walk always models a vowel in two different situations before asking questions.
function vowelSteps(level, stats, progress) {
  const known = vowels.slice(0, level);
  const focus = known.at(-1);
  const stories = stats[focus].stars ? shuffle([1, 2]) : [1, 2];
  const steps = stories.map((story) => ({ kind: 'echo', target: focus, story }));
  if (level === 1) {
    // One sign lets the child learn the gesture. It isn't a recognition test.
    steps.push({ kind: 'point', target: focus, choices: [focus] }, { kind: 'read', target: focus });
  } else {
    const recent = progress?.stages[1].recent ?? [];
    const older = shuffle(known.slice(0, -1)).sort((a, b) => recent.indexOf(a) - recent.indexOf(b));
    const difficult = older.filter((v) => stats[v].help);
    const review = difficult[0] ?? older[0];
    const roles = practiceRoles(stats, level === 2 ? 3 : 4, 1);
    // Reserve the difficult sound for its own turn when another review is possible.
    if (roles.includes('hard') && older.length > 1 && difficult.length)
      older.splice(older.indexOf(review), 1);
    const targets = shuffle(
      roles.map((role) => {
        if (role === 'current') return focus;
        if (role === 'hard' && difficult.length) return review;
        return older.shift() ?? review;
      })
    );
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
    for (const target of shuffle([focus, review])) steps.push({ kind: 'read', target });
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
      <img class="story" src="${pictureSource('story/' + scene)}" alt="${stories[scene]}">
      <button class="bubble" aria-label="Posłuchaj, ${step.target}">${step.target}</button>`;
  }
});
