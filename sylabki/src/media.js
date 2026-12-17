'use strict';

// The menu already loads the forest, fox, logo and music. Derive the rest
// from the lesson vocabulary so new words bring their pictures and voices.
const speechTakes = {
  ...Object.fromEntries(vowels.map((letter) => [letter.toLowerCase(), 4])),
  ...Object.fromEntries(
    [
      'repeat',
      'read',
      'your',
      'good',
      'good2',
      'retry',
      'choose',
      'pick',
      'check',
      'join',
      'done',
      'sequences/show'
    ].map((name) => [name, 3])
  ),
  ...Object.fromEntries(
    ['mushrooms', 'tracks', 'bridge', 'basket', 'owl', 'leaf'].map((name) => ['play/' + name, 2])
  )
};
function takeNames(cue) {
  return Array.from({ length: speechTakes[cue] ?? 1 }, (_, i) => (i ? cue + '-' + (i + 1) : cue));
}
function lessonMedia() {
  const keys = (folder, items) => items.map((item) => folder + '/' + item.toLowerCase());
  const scenes = Object.keys(stories);
  const sounds = stages[3].groups.flat().map(callKey);
  const words = keys('words', [...stages[5].groups, ...stages[6].groups.slice(5)].flat());
  const [simple, pictured, pairs] = stages[7].groups;
  const sentences = keys('sentences', pictured.map(sentenceKey));
  const pictures = [
    'sign',
    'sequences/board',
    ...keys('woods', landscapes.slice(1)),
    ...keys('play', ['owl', 'mushroom', 'basket', 'leaf']),
    ...keys('story', scenes),
    ...sounds,
    ...words,
    ...sentences
  ];
  const speech = [
    ...Object.keys(speechTakes).flatMap(takeNames),
    'listen',
    'find',
    'give',
    'trail',
    'single',
    'sequences/follow',
    'sequences/read',
    ...Object.keys(longerWords).flatMap(wordParts).map(syllableClip),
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
    for (const { person, verb, object } of storyFacts(story)) {
      speech.push(
        'sentences/' + sentenceKey(person + ' ' + verb + ' ' + object),
        'sentences/' + sentenceKey('KTO ' + verb + ' ' + object)
      );
    }
  }
  return { pictures, speech: new Set(speech) };
}

// Keep compressed files for the lifetime of the tab. Browsers can evict
// detached images mid-walk or request another byte range per spoken word.
const clips = new Map();
const artwork = new Map();
const speechSource = (cue) => clips.get(cue) ?? 'assets/audio/' + cue + '.mp3';
const pictureSource = (name) => artwork.get(name) ?? 'assets/art/' + name + '.webp';

async function keepMedia(cache, key, path) {
  try {
    const response = await fetch(path, { priority: 'low' });
    if (!response.ok) return;
    const url = URL.createObjectURL(await response.blob());
    cache.set(key, url);
    if (key === 'sign' || key === 'sequences/board') {
      document.documentElement.style.setProperty(key === 'sign' ? '--sign' : '--board', 'url("' + url + '")');
    }
  } catch {
    // When the transfer fails, keep the direct path available for a later try.
  }
}

function preloadMedia() {
  // A local copy already has every file, and file:// cannot reliably use fetch.
  if (location.protocol === 'file:') return;
  const { pictures, speech } = lessonMedia();
  for (const name of pictures) keepMedia(artwork, name, pictureSource(name));
  for (const cue of speech) keepMedia(clips, cue, speechSource(cue));
}
