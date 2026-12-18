import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = (name) => readFileSync(new URL('../src/' + name + '.js', import.meta.url), 'utf8');
const { songs, play } = runInNewContext(source('music') + '\nrailMusic');
const worlds = runInNewContext(source('levels') + '\ntrackLevels.map(level => level.world)');

test('each destination has its own tune with complete bars', () => {
  const destinations = new Set(['map', ...worlds, 'island']);
  const melodies = new Set();
  for (const name of destinations) {
    const song = songs[name];
    const width = song.bass.length;
    assert.equal(song.strings.length, width, name);
    assert.equal(song.drums.length, width, name);
    for (const phrase of song.phrases) {
      assert.equal(phrase.length, 8, name);
      for (const { chord, melody } of phrase) {
        assert.ok(chord, name);
        assert.equal(melody.length, width, name);
        assert.match(melody, /^[a-g.][a-g.-]*$/i);
        assert.ok(!melody.includes('.-'), 'A rest cannot sustain a note');
      }
    }
    melodies.add(song.phrases[0].map((bar) => bar.melody).join(' '));
  }
  assert.equal(melodies.size, destinations.size);
});

test('both arrangements stay in time and change instrumentation on the repeat', () => {
  for (const [name, song] of Object.entries(songs)) {
    const parts = [[], []];
    let time = 0;
    for (let step = 0; step < song.steps; step++) {
      const dt = play(song, step, (voice, pitch, volume, duration, delay = 0) => {
        assert.ok(Number.isInteger(pitch) && pitch >= 0 && pitch <= 127, name);
        assert.ok(volume > 0 && volume <= 1, name);
        if (pitch) assert.ok(duration > 0 && Number.isFinite(duration), name);
        assert.ok(delay >= 0 && delay < song.beat, name);
        parts[step < song.steps / 2 ? 0 : 1].push(voice);
      });
      assert.ok(dt > 0 && Number.isFinite(dt), name);
      time += dt;
      if ((step + 1) % song.bass.length === 0) {
        assert.ok(Math.abs(time - (step + 1) * song.beat) < 1e-8, name + ' drifted off the beat');
      }
    }
    assert.notDeepEqual(parts[0], parts[1], name);
  }
});
