'use strict';

const animalWorld = {
  actions: [{ cue: 'join' }, { cue: 'leave' }],
  duration: 490,
  enter: 'join',
  exit: 'leave',
  origin: () => [app.clientWidth / 2, app.clientHeight * 0.32],
  destination: () => [app.clientWidth / 2, app.clientHeight * 0.32]
};
