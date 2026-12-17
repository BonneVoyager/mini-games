'use strict';

const animals = {
  MU: 'Krowa',
  BE: 'Owca',
  HAU: 'Pies',
  MIAU: 'Kot',
  KO: 'Kura',
  PI: 'Kurczątko',
  KU: 'Kukułka',
  ME: 'Koza',
  IHA: 'Koń',
  KWI: 'Świnka',
  KUKURYKU: 'Kogut',
  KWA: 'Kaczka',
  GĘ: 'Gęś',
  HU: 'Sowa',
  BZU: 'Pszczoła',
  KUM: 'Żaba',
  GUL: 'Indyk',
  KRA: 'Wrona',
  IA: 'Osioł',
  CYK: 'Świerszcz'
};

Object.assign(stages[3], {
  steps: (level) => pictureSteps(stages[3].groups[level - 1]),
  picture: (target) => ({ path: callKey(target), alt: animals[target] }),
  pronounce: (target, guide) => speakUnits(target, [callKey(target)], guide),
  prompt: (walk) => readingPrompt(walk),
  render: (step) => readingScene(step)
});
