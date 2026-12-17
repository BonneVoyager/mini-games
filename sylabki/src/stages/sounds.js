'use strict';

const animals = {
  MU: 'Krowa',
  BE: 'Owca',
  HAU: 'Pies',
  MIAU: 'Kot',
  KO: 'Kura',
  PI: 'Kurczątko',
  KU: 'Kukułka',
  ME: 'Koza'
};

Object.assign(stages[3], {
  steps: (level) => pictureSteps(stages[3].groups[level - 1]),
  picture: (target) => ({ path: 'sounds/' + target.toLowerCase(), alt: animals[target] }),
  pronounce: (target, guide) => speakUnits(target, ['sounds/' + target.toLowerCase()], guide),
  prompt: (walk) => readingPrompt(walk),
  render: (step) => readingScene(step)
});
