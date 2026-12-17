'use strict';

Object.assign(stages[4], {
  steps: (level) => syllableSteps(4, level),
  pronounce: (target, guide) => speakSyllables(target, guide),
  prompt: (walk) => readingPrompt(walk),
  render: (step) => readingScene(step)
});
