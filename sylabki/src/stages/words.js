'use strict';

// These first words consist entirely of familiar, two-letter open syllables.
Object.assign(stages[5], {
  steps: (level) => pictureSteps(stages[5].groups[level - 1]),
  picture: (target) => wordPicture(target),
  pronounce: (target, guide) => pronounceWord(target, guide),
  prompt: (walk) => readingPrompt(walk),
  render: (step) => readingScene(step)
});
