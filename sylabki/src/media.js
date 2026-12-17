'use strict';

// The menu already loads the forest, fox, logo and music. Derive the rest
// from the lesson vocabulary so new words bring their pictures and voices.
function lessonMedia() {
  const keys = (folder, items) => items.map((item) => folder + '/' + item.toLowerCase());
  const scenes = Object.keys(stories);
  const sounds = keys('sounds', stages[3].groups.flat());
  const words = keys('words', [...stages[5].groups, ...stages[6].groups.slice(-2)].flat());
  const [simple, pictured, pairs] = stages[7].groups;
  const sentences = keys('sentences', pictured.map(sentenceKey));
  const pictures = ['sign', 'sequences/board', ...keys('story', scenes), ...sounds, ...words, ...sentences];
  const speech = [
    'repeat',
    'your',
    'listen',
    'find',
    'give',
    'trail',
    'read',
    'check',
    'retry',
    'single',
    'good',
    'good2',
    'done',
    'join',
    'choose',
    'pick',
    'sequences/follow',
    'sequences/show',
    'sequences/read',
    ...vowels.flatMap((v) => ['', '-2', '-3', '-4'].map((suffix) => v.toLowerCase() + suffix)),
    ...scenes,
    ...sounds,
    ...keys('open', stages[4].groups.flat()),
    ...words,
    ...keys('closed', stages[6].groups.slice(1, 5).flat()),
    ...keys('sentences', simple.map(sentenceKey)),
    ...sentences,
    'sentences/finishbook'
  ];
  for (const story of pairs) {
    for (const [person, object] of storyFacts(story)) {
      speech.push(
        'sentences/' + sentenceKey(person + ' MA ' + object),
        'sentences/kto-' + object.toLowerCase()
      );
    }
  }
  return { pictures, speech: new Set(speech) };
}

// Keep the small MP3s for this page's lifetime. Reusing the speech player
// with a new src can otherwise trigger another HTTP range request per word.
const clips = new Map();
const speechSource = (cue) => clips.get(cue) ?? 'assets/audio/' + cue + '.mp3';

function preloadMedia() {
  // A local copy already has every file, and file:// cannot reliably use fetch.
  if (location.protocol === 'file:') return;
  const { pictures, speech } = lessonMedia();
  for (const name of pictures) {
    const image = new Image();
    image.fetchPriority = 'low';
    image.src = 'assets/art/' + name + '.webp';
  }
  for (const cue of speech) {
    fetch(speechSource(cue), { priority: 'low' })
      .then(async (response) => {
        if (response.ok) clips.set(cue, URL.createObjectURL(await response.blob()));
      })
      .catch(() => {
        // The player can still use the original URL if a download fails.
      });
  }
}
