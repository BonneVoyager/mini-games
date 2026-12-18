import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const game = new URL('../', import.meta.url);
const script = (path) => readFileSync(new URL(path + '.js', game), 'utf8');
const { railStory, tracks, journey, railClips, railClipsPL } = runInNewContext(
  ['src/levels', 'src/rules', 'src/progress', 'src/story', 'assets/voice', 'assets/voice-pl']
    .map(script)
    .join('\n') + '\n({railStory, tracks, journey, railClips, railClipsPL})'
);

test('every English cue has its own offline Polish recording', () => {
  assert.deepEqual(Object.keys(railClipsPL).sort(), Object.keys(railClips).sort());
  for (const [cue, data] of Object.entries(railClipsPL)) {
    assert.notEqual(data, railClips[cue], cue);
    assert.ok(Buffer.from(data, 'base64').length > 1000, cue);
    assert.equal(Buffer.from(data, 'base64').toString('base64'), data, cue);
  }
});

function puzzle(index) {
  const level = tracks.levels[index];
  return {
    index,
    level,
    mascot: journey.worlds[Math.floor(index / 10)].mascot,
    delivery: railStory.delivery(index),
    pieces: journey.blank(level),
    check: { at: level.start, route: [], second: level.second && { arrived: false } }
  };
}

test('each mission, replay and first-time reward has a local spoken line', () => {
  function recorded(cue) {
    const data = railClips[cue];
    assert.ok(data, 'Missing voice clip for ' + cue);
    assert.equal(Buffer.from(data, 'base64').toString('base64'), data, cue);
  }
  for (const index of tracks.levels.keys()) {
    const state = puzzle(index);
    recorded(railStory.opening(state));
    assert.equal(railStory.guidance(state), undefined);
    state.check.ready = true;
    recorded(railStory.guidance(state));
    for (let celebration = 0; celebration < 3; celebration++) {
      recorded(railStory.arrival({ ...state, celebration, first: true, reward: journey.rewards[index + 1] }));
      recorded(railStory.arrival({ ...state, celebration, first: false }));
    }
    if (state.delivery) {
      recorded(state.delivery);
      assert.ok(existsSync(new URL('assets/' + state.delivery + '.webp', game)));
    }
  }
});

test('the intended pastry follows the mission, including after a tunnel or reload', () => {
  const names = Array.from(tracks.levels.keys(), railStory.delivery).filter(Boolean);
  assert.deepEqual(names, ['pie', 'bun', 'muffin', 'bread', 'pie', 'bun', 'muffin']);
  assert.equal(railStory.delivery(20), 'pie');
});

test('a connected route that missed a passenger names the right friend', () => {
  for (const [index, cue] of [
    [0, 'missBunny'],
    [10, 'missPuffin'],
    [24, 'missFox']
  ]) {
    const state = puzzle(index);
    state.check.arrived = true;
    assert.equal(railStory.guidance(state), cue);
    state.hint = { piece: 10 };
    assert.equal(railStory.guidance(state), 'hint');
  }
});

test('the narrator catches a reversed delivery and explains both halves of the journey', () => {
  const state = puzzle(20);
  const [basket, bakery] = state.level.birds;
  for (const [route, cue] of [
    [[bakery], 'first'],
    [[bakery, basket], 'first'],
    [[basket], 'bakery'],
    [[basket, bakery], 'station']
  ]) {
    state.check.route = route;
    assert.equal(railStory.guidance(state), cue);
  }
});

test('one finished route at Snowbell calls for the other train', () => {
  const state = puzzle(30);
  state.check.arrived = true;
  assert.equal(railStory.guidance(state), 'blue');
  state.check.arrived = false;
  state.check.second.arrived = true;
  assert.equal(railStory.guidance(state), 'red');
});

test('winter introduces matching, crossings and bridges, then celebrates the fortieth ticket once', () => {
  assert.equal(railStory.opening(puzzle(30)), 'stars');
  assert.equal(railStory.opening(puzzle(34)), 'crossing');
  assert.equal(railStory.opening(puzzle(37)), 'bridge');
  const wrong = puzzle(36);
  for (let id = 0; id < wrong.level.cols; id++) wrong.pieces[id] = 10;
  wrong.check = tracks.trace(wrong.pieces, wrong.level);
  assert.ok(!wrong.check.ready && wrong.check.wrongStation);
  assert.equal(railStory.guidance(wrong), 'stars');
  const final = { ...puzzle(39), first: true, celebration: 0 };
  assert.equal(railStory.arrival(final), 'finale');
  assert.equal(railStory.arrival({ ...final, first: false }), 'both');
});
