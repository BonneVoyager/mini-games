'use strict';

// These first words consist entirely of familiar, two-letter open syllables.
Object.assign(stages[5], {
  steps: (level) => pictureSteps(stages[5].groups[level - 1]),
  picture: (target) => wordPicture(target),
  pronounce(target, guide) {
    const word = 'words/' + target.toLowerCase();
    if (currentStep(activeStage(prefs).walk).kind !== 'echo') return [word];
    const parts = target
      .toLowerCase()
      .match(/../g)
      .map((part) => 'open/' + part);
    return [...speakUnits(target, parts, guide), 410, word];
  },
  prompt: (walk) => readingPrompt(walk),
  render: (step) => readingScene(step)
});
