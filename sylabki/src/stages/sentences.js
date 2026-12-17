'use strict';

function sentenceSteps(level, stats, progress) {
  const { groups, levels } = stages[7];
  const group = groups[level - 1];
  if (level < 3) {
    // Revisit each pair before repeating, including less familiar nouns.
    const start = (stats[levels[level - 1]].stars * 2) % group.length;
    return pictureSteps(group.slice(start, start + 2));
  }
  // Walk the twenty stories in a cycle. Keep the two versions of any
  // given scene apart, including the boundary between two walks.
  const turn = stats.KTO?.stars ?? 0;
  const order = [0, 6, 2, 4, 8, 1, 7, 3, 5, 9];
  // A child who opened sentences in the shorter course can still play.
  // Reserve stories about newly added words until those levels are open.
  const known =
    progress &&
    new Set([
      ...stages[5].groups.slice(0, progress.stages[5].open).flat(),
      ...stages[6].groups.slice(5, progress.stages[6].open).flat()
    ]);
  const deck = [0, 1]
    .flatMap((side) => order.map((pair) => group[2 * pair + side]))
    .filter(
      (story) =>
        !known || storyFacts(story).every(({ person, object }) => known.has(person) && known.has(object))
    );
  const storyAt = (offset) => deck[(turn * 7 + offset) % deck.length];
  const roles = shuffle([0, 1, turn % 2]);
  const questions = roles.map((role, i) => {
    const story = storyAt(2 + i);
    const facts = storyFacts(story);
    const { person, object } = facts[role];
    return { mode: 'question', story, ask: object, target: person, other: facts[1 - role].person };
  });
  return practiceSteps([storyAt(0), storyAt(1)], questions, [storyAt(5), storyAt(6)]);
}

function questionFor(step) {
  const { verb } = storyFacts(step.story)[0];
  const words = (verb + ' ' + step.ask).toLowerCase();
  return { text: 'Kto ' + words + '?', cue: 'sentences/' + sentenceKey('KTO ' + verb + ' ' + step.ask) };
}

function sentenceKey(line) {
  return line.toLowerCase().replace('.', '').replace(' ma ', '-').replaceAll(' ', '-');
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
