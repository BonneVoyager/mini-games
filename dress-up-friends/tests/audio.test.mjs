import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');
const clips = runInNewContext(read('assets/audio.js') + '\nDressAudio');
const labels = runInNewContext(read('src/labels.js') + '\nDressLabels');

test('offline clips cover every category, place and prompt in both languages', () => {
  const unique = new Set();
  for (const [bank, sounds] of Object.entries(clips)) {
    if (bank !== 'fx') {
      const expected = [
        'welcome', 'pick', 'prompt', 'scenes', 'smile', 'ready0', 'ready1', 'ready2', 'backpacks',
        ...labels[bank].parts.map((_, i) => 'part' + i),
        ...labels[bank].places.map((_, i) => 'place' + i)
      ];
      assert.deepEqual(Object.keys(sounds).sort(), expected.sort());
    }
    for (const [key, encoded] of Object.entries(sounds)) {
      const bytes = Buffer.from(encoded, 'base64');
      assert.ok(bytes.length > 1000 && bytes.toString('ascii', 0, 3) === 'ID3', bank + '/' + key);
      assert.ok(!unique.has(encoded), key);
      unique.add(encoded);
    }
  }
});

// Advance pending speech explicitly, including the gap between decoding and playback.
function player(initialState = 'running') {
  const started = [], pending = new Set();
  const musicButton = { hidden: true };
  let context;
  const names = new Map(Object.entries(clips).flatMap(([bank, sounds]) =>
    Object.entries(sounds).map(([name, data]) => [data, bank + '/' + name])));
  const events = {
    getElementById: name => name === 'playMusic' ? musicButton : null,
    addEventListener(name, fn) { this[name] = fn; }
  };
  class AudioContext {
    constructor() { context = this; }
    state = initialState;
    currentTime = 0;
    async resume() {}
    async decodeAudioData(bytes) {
      return { name: names.get(Buffer.from(bytes).toString('base64')), duration: 60 };
    }
    createGain() {
      return { connect() {}, gain: {
        value: 1, cancelScheduledValues() {},
        setValueAtTime(value) { this.value = value; },
        linearRampToValueAtTime(value) { this.value = value; }
      } };
    }
    createBufferSource() {
      return {
        connect(node) { this.gain = node.gain; return node; },
        start(time, offset) { this.offset = offset; started.push(this); },
        stop() { this.stopped = true; }
      };
    }
  }
  const sound = runInNewContext(read('src/sound.js') + '\nDressSound', {
    DressAudio: clips, atob, document: events, window: { ...events, AudioContext },
    setTimeout(fn) { pending.add(fn); return fn; },
    clearTimeout(fn) { pending.delete(fn); }
  });
  async function settle() {
    for (const fn of pending) fn();
    pending.clear();
    await new Promise(resolve => setImmediate(resolve));
    return started.map(source => source.buffer.name);
  }
  return { sound, settle, started, events, musicButton, get context() { return context; } };
}

test('the picker welcomes once per language over a continuous theme, then resumes without repeating', async () => {
  const game = player();
  const { sound, settle, started } = game;
  sound.screen('home');
  assert.deepEqual(await settle(), ['fx/theme', 'en/welcome']);
  assert.equal(started[0].loop, true);
  game.context.currentTime = 65;
  sound.set(true, 'pl');
  sound.play('home');
  assert.deepEqual(await settle(), ['fx/theme', 'en/welcome', 'fx/tap', 'pl/welcome']);
  assert.ok(!started[0].stopped);
  assert.ok(started[1].stopped);
  sound.screen('closet');
  assert.ok(started[0].stopped);
  assert.ok(started[3].stopped);
  sound.play('friend');
  assert.deepEqual((await settle()).slice(4), ['fx/wardrobe', 'fx/pick', 'pl/prompt']);
  game.context.currentTime = 72;
  sound.screen('home');
  assert.deepEqual((await settle()).slice(7), ['fx/theme']);
  assert.equal(started.at(-1).offset, 5);
});

test('the theme respects mute, pending decodes, visibility and a required first tap', async () => {
  const game = player('suspended');
  const { sound, musicButton, settle, events, started } = game;
  sound.set(false, 'en');
  sound.screen('home');
  assert.ok(musicButton.hidden);
  assert.equal(game.context, undefined);
  sound.set(true, 'en');
  assert.ok(!musicButton.hidden);
  assert.deepEqual(await settle(), []);
  events.click();
  game.context.state = 'running';
  game.context.onstatechange();
  assert.ok(musicButton.hidden);
  sound.screen('album');
  assert.deepEqual(await settle(), []);
  sound.screen('home');
  assert.deepEqual(await settle(), ['fx/theme', 'en/welcome']);
  events.hidden = true;
  events.visibilitychange();
  assert.ok(started.every(source => source.stopped));
  events.hidden = false;
  events.visibilitychange();
  assert.deepEqual(await settle(), ['fx/theme', 'en/welcome', 'fx/theme']);
  sound.set(false, 'en');
  assert.ok(started.at(-1).stopped);
});

test('a first tap on a friend skips the greeting until the picker is audible', async () => {
  const game = player('suspended');
  const { sound, settle } = game;
  sound.set(true, 'pl');
  sound.screen('home');
  sound.screen('closet');
  sound.play('friend');
  game.context.state = 'running';
  game.context.onstatechange();
  assert.deepEqual(await settle(), ['fx/pick', 'fx/wardrobe', 'pl/prompt']);
  sound.screen('home');
  assert.deepEqual((await settle()).slice(3), ['fx/theme', 'pl/welcome']);
});

test('the wardrobe loop makes room for speech and resumes after the photo scene', async () => {
  const game = player();
  const { sound, settle, started } = game;
  sound.screen('closet');
  assert.deepEqual(await settle(), ['fx/wardrobe']);
  const song = started[0];
  assert.ok(song.loop);
  assert.equal(song.offset, 0);
  sound.play('part', 1);
  assert.deepEqual(await settle(), ['fx/wardrobe', 'fx/tap', 'en/part1']);
  assert.ok(song.gain.value > 0 && song.gain.value < 1);
  started.at(-1).onended();
  assert.equal(song.gain.value, 1);
  game.context.currentTime = 17;
  sound.screen('scene');
  assert.ok(song.stopped);
  sound.screen('album');
  sound.screen('scene');
  game.context.currentTime = 31;
  sound.screen('closet');
  assert.deepEqual((await settle()).slice(3), ['fx/wardrobe']);
  assert.equal(started.at(-1).offset, 17);
});

test('leaving during decoding, muting and hiding cannot start extra wardrobe loops', async () => {
  const { sound, settle, started, events } = player();
  sound.screen('closet');
  sound.screen('scene');
  assert.deepEqual(await settle(), []);
  sound.screen('closet');
  sound.set(false, 'en');
  assert.deepEqual(await settle(), []);
  sound.set(true, 'en');
  assert.deepEqual(await settle(), ['fx/wardrobe']);
  events.hidden = true;
  events.visibilitychange();
  assert.ok(started[0].stopped);
  events.hidden = false;
  events.visibilitychange();
  events.visibilitychange();
  assert.deepEqual(await settle(), ['fx/wardrobe', 'fx/wardrobe']);
});

test('fast browsing speaks just the final choice and never interrupts a sentence', async () => {
  const { sound, settle, started } = player();
  sound.play('part', 1);
  sound.play('part', 2);
  sound.play('part', 4);
  assert.deepEqual(await settle(), ['fx/tap', 'en/part4']);
  sound.play('part', 0);
  assert.deepEqual(await settle(), ['fx/tap', 'en/part4']);
  assert.ok(!started[1].stopped);
  started[1].onended();
  sound.play('part', 3);
  assert.equal((await settle()).at(-1), 'en/part3');
});

test('backpacks and hats use their own voice clips in both languages', async () => {
  for (const lang of ['en', 'pl']) {
    for (const [part, key] of [[4, 'part4'], ['backpacks', 'backpacks'], [5, 'part5']]) {
      const { sound, settle } = player();
      sound.set(true, lang);
      sound.play('part', part);
      assert.deepEqual(await settle(), ['fx/tap', lang + '/' + key]);
    }
  }
});

test('muting cancels undecoded sounds and pending words, and hiding stops playback', async () => {
  const { sound, settle, started, events } = player();
  sound.play('friend');
  sound.set(false, 'en');
  sound.play('change');
  assert.deepEqual(await settle(), []);
  sound.set(true, 'pl');
  sound.play('friend');
  assert.deepEqual(await settle(), ['fx/pick', 'pl/prompt']);
  events.hidden = true;
  events.visibilitychange();
  assert.ok(started.every(source => source.stopped));
  events.hidden = false;
  sound.play('friend');
  assert.deepEqual((await settle()).slice(2), ['fx/pick', 'pl/prompt']);
});

test('language changes discard old prompts and repeated shuffles share one strum', async () => {
  const { sound, settle } = player();
  sound.screen('home');
  sound.set(true, 'pl');
  sound.play('home');
  assert.deepEqual(await settle(), ['fx/theme', 'fx/tap', 'pl/welcome']);
  sound.screen('closet');
  sound.play('shuffle');
  sound.play('shuffle');
  assert.deepEqual((await settle()).slice(3), ['fx/wardrobe', 'fx/shuffle']);
});
