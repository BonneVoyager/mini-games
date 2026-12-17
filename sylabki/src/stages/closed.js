'use strict';

Object.assign(stages[6], {
  steps(level) {
    const group = stages[6].groups[level - 1];
    if (level > 5) return pictureSteps(group);
    if (level > 1) return syllableSteps(6, level);
    const [a, b] = shuffle(group);
    return practiceSteps(
      group,
      [
        { target: a, other: b },
        { target: b, other: a },
        { target: a, other: b }
      ],
      shuffle(group)
    );
  },
  picture(target) {
    const state = activeStage(prefs);
    const source = currentStep(state.walk).source ?? state.level;
    return source > 5 ? wordPicture(target) : null;
  },
  pronounce(target, guide) {
    if (longerWords[target]) return pronounceWord(target, guide);
    if (this.picture(target)) return speakUnits(target, ['words/' + target.toLowerCase()], guide);
    return speakSyllables(target, guide);
  },
  prompt: (walk) => readingPrompt(walk),
  render: (step) => readingScene(step)
});
