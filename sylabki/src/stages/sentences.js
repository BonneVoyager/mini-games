'use strict';

function sentenceSteps(level, stats) {
  const { groups, levels } = stages[7];
  const group = groups[level - 1];
  if (level < 3) {
    // Revisit each pair before repeating, including less familiar nouns.
    const start = (stats[levels[level - 1]].stars * 2) % group.length;
    return pictureSteps(group.slice(start, start + 2));
  }
  const stories = shuffle(group);
  const people = shuffle(['MAMA', 'TATA', shuffle(['MAMA', 'TATA'])[0]]);
  const questions = people.map((target, i) => {
    const story = stories[i];
    const [, ask] = storyFacts(story).find(([person]) => person === target);
    return {
      mode: 'question',
      story,
      ask,
      target,
      other: target === 'MAMA' ? 'TATA' : 'MAMA'
    };
  });
  return practiceSteps([group[0], group[2]], questions, [stories[3], stories[0]]);
}

function sentenceKey(line) {
  return line.toLowerCase().replace('.', '').replace(' ma ', '-').replace(' ', '-');
}

Object.assign(stages[7], {
  steps: sentenceSteps,
  picture(value) {
    if (!value.includes(' ')) return wordPicture(value);
    if (value.includes('. ')) return null;
    if (value.startsWith('TO ')) return wordPicture(value.slice(3, -1));
    return { path: 'sentences/' + sentenceKey(value), alt: value };
  },
  pronounce(target, guide) {
    if (!target.includes(' ')) return ['words/' + target.toLowerCase()];
    const cues = target.split('. ').map((line) => 'sentences/' + sentenceKey(line));
    return speakUnits(target, cues, guide, 450);
  },
  prompt: (walk) => readingPrompt(walk),
  render: (step) => readingScene(step)
});
