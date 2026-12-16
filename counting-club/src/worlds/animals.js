'use strict';

const animalWorld = {
  actions: [
    { verb: 'Bring over', hint: 'Tap to bring a friend', cue: 'join' },
    { verb: 'Send home', hint: 'Tap a friend', cue: 'leave' }
  ],
  duration: 490,
  enter: 'join',
  exit: 'leave',
  origin: () => [app.clientWidth / 2, app.clientHeight * 0.32],
  destination: () => [app.clientWidth / 2, app.clientHeight * 0.32]
};
