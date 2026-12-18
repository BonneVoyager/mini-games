import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../src/narrator.js', import.meta.url), 'utf8');

function recording() {
  let timer;
  const clips = { en: { bunny: 'YQ==', hint: 'Yg==', go: 'Yw==' }, pl: { bunny: 'cGw=' } };
  const save = { lang: 'en' };
  const create = runInNewContext(source + '\ncreateNarrator', {
    atob,
    setTimeout: (callback) => (timer = callback),
    clearTimeout: () => (timer = undefined)
  });
  const played = [];
  const gain = { setTargetAtTime() {} };
  const context = {
    currentTime: 0,
    decodeAudioData: async (bytes) => bytes,
    createGain: () => ({ connect() {}, gain }),
    createBufferSource: () => ({
      connect() {},
      start() {
        played.push(this);
      },
      stop() {
        this.stopped = true;
      }
    })
  };
  return {
    narrator: create(context, {}, { gain }, () => clips[save.lang]),
    save,
    played,
    flush: () => timer?.()
  };
}

test('switching languages on the map reuses the narrator with the new voice', async () => {
  const { narrator, save, played, flush } = recording();
  narrator.speak('bunny');
  await flush();
  narrator.stop();
  save.lang = 'pl';
  narrator.speak('bunny');
  await flush();
  assert.deepEqual(
    played.map((source) => Buffer.from(source.buffer).toString()),
    ['a', 'pl']
  );
});

test('returning to the map cancels a line even while its audio is decoding', async () => {
  const { narrator, played, flush } = recording();
  narrator.speak('bunny');
  const decoding = flush();
  narrator.stop();
  await decoding;
  assert.equal(played.length, 0);
});

test('only the latest request follows a playing line and mute cancels a departure', async () => {
  const { narrator, played, flush } = recording();
  for (const key of ['bunny', 'hint', 'go']) {
    narrator.speak(key);
    await flush();
  }
  assert.equal(played.length, 1);
  played[0].onended();
  assert.equal(played.length, 2);
  assert.equal(Buffer.from(played[1].buffer).toString(), 'c');
  narrator.stop({ departing: true });
  assert.ok(!played[1].stopped);
  narrator.stop();
  assert.ok(played[1].stopped);
});
