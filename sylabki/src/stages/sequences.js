'use strict';

// The first walk at each level starts with the example shown to the parent.
function sequenceSteps(level, stats) {
  const firstWalk = !stats[stages[2].levels[level - 1]].stars;
  const [a, b, c, d, e, f] = firstWalk ? ['A', 'U', 'O', 'E', 'I', 'Y'] : shuffle(vowels);
  const [models, pairs, reading] = [
    [
      [a + a, a.repeat(3)],
      [
        [b + b, c + c],
        [d.repeat(3), d + d],
        [e + e, e.repeat(3)]
      ],
      [f + f, b.repeat(3)]
    ],
    [
      [a + b, b + a],
      [
        [c + d, d + c],
        [e + f, f + e],
        [b + c, c + b]
      ],
      [d + a, f + b]
    ],
    [
      [a + c + b, b + a + b],
      [
        [d + f + e, d + e + f],
        [c + a + c, a + c + c],
        [b + d + a, a + d + b]
      ],
      [e + f + e, c + b + d]
    ]
  ][level - 1];

  return practiceSteps(
    models,
    pairs.map(([target, other]) => ({ target, other })),
    reading
  );
}

function pronounceSequence(target, guide = true) {
  return speakUnits(target, [...target.toLowerCase()], guide, 190);
}

function sequencePrompt(walk) {
  const { kind, target } = currentStep(walk);
  if (kind === 'echo') {
    return {
      text: 'Powtórz od lewej do prawej.',
      sounds: [
        walk.index === 0 ? 'sequences/follow' : 'repeat',
        280,
        ...pronounceSequence(target),
        540,
        'your'
      ]
    };
  }
  if (kind === 'read') {
    return { text: 'Przeczytaj po kolei.', sounds: ['sequences/read', 1450, 'check'] };
  }
  // During recognition the sound must not point out which board to choose.
  const retry = walk.missed.length > 0;
  return {
    text: prefs.voice
      ? retry
        ? 'Spróbujmy razem.'
        : 'Wskaż tabliczkę.'
      : 'Pokaż ' + target.split('').join(' ') + '.',
    sounds: [retry ? 'retry' : 'sequences/show', 310, ...pronounceSequence(target, false)]
  };
}

Object.assign(stages[2], {
  steps: sequenceSteps,
  prompt: sequencePrompt,
  pronounce: pronounceSequence,
  render: (step) =>
    signScene(
      step,
      (value) => '<span>' + [...value].map((v) => '<i class="sound">' + v + '</i>').join(' ') + '</span>'
    )
});
