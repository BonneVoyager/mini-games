import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = (name) => readFileSync(new URL('../src/' + name + '.js', import.meta.url), 'utf8');
const state = {};
const scene = {
  locate(x, y) {
    const { cols, rows } = state.level;
    if (x < 0 || y < 0 || x >= 40 * cols || y >= 40 * rows) return -1;
    return Math.floor(y / 40) * cols + Math.floor(x / 40);
  },
  trainAt(x, y) {
    return x < 0 ? this.locate(0, y) : -1;
  }
};
const context = {
  state,
  scene,
  boardTime: () => performance.now(),
  gesture: null,
  notice: '',
  tools: ['straight', 'curve'],
  railAudio: { play() {} },
  update() {},
  say(text) {
    context.notice = text;
  },
  edit(pieces) {
    state.pieces = pieces;
    state.hint = null;
    state.check = tracks.trace(pieces, state.level);
  },
  ride() {
    state.phase = 'riding';
  }
};
const { tracks, controls } = runInNewContext(
  ['levels', 'rules', 'controls'].map(source).join('\n') + '\n;({tracks, controls})',
  context
);

function load(level) {
  controls.cancel();
  Object.assign(state, { level, phase: 'building', tool: null });
  context.edit(Array(level.rows * level.cols).fill(0));
}
function pointer(id, origin) {
  const { cols } = state.level;
  const tool = context.tools.includes(origin);
  const x = origin === 'train' ? -20 : tool ? -80 : (id % cols) * 40 + 20;
  return {
    clientX: x,
    clientY: Math.floor(id / cols) * 40 + 20,
    button: 0,
    isPrimary: true,
    pointerId: 7,
    target: {
      closest() {
        return tool ? { id: origin } : null;
      }
    }
  };
}
function swipe(...ids) {
  controls.begin(pointer(ids[0]));
  for (const id of ids.slice(1, -1)) controls.move(pointer(id));
  controls.release(pointer(ids.at(-1)));
}

test('all adventures can be drawn from the engines or built a tap at a time', () => {
  for (const level of tracks.levels) {
    load(level);
    const solution = state.pieces.slice();
    for (let i = 0; i < solution.length; i++) {
      const hint = tracks.hint(solution, level);
      if (!hint) break;
      solution[hint.id] = hint.piece;
    }
    const check = tracks.trace(solution, level);
    const trains = [check, check.second].filter(Boolean);
    for (const { route } of trains) {
      controls.begin(pointer(route[0], 'train'));
      route.forEach((id, i) => {
        if (i && !tracks.toward(route[i - 1], id, level)) {
          controls.move(pointer(route[i - 1] - level.cols));
          controls.move(pointer(id - level.cols));
        }
        controls.move(pointer(id));
      });
      controls.release(pointer(route.at(-1)));
    }
    assert.ok(state.check.ready, 'Puzzle ' + (tracks.levels.indexOf(level) + 1));
    for (const id of Object.keys(level.fixed)) assert.equal(state.pieces[id], 0);
    controls.begin(pointer(level.start, 'train'));
    controls.release(pointer(level.start, 'train'));
    assert.equal(state.phase, 'riding');

    load(level);
    for (const { route } of trains) {
      for (const id of route) if (!level.fixed[id]) controls.tap(id);
    }
    assert.ok(state.check.ready, 'Tap puzzle ' + (tracks.levels.indexOf(level) + 1));
  }
});

test('quick swipes fill skipped squares and backtracking restores earlier pieces', () => {
  load(tracks.levels[0]);
  swipe(12, 15);
  assert.equal(state.check.route.join(','), '12,13,14,15');
  const previous = state.pieces;
  swipe(13, 9, 5, 9, 13);
  assert.deepEqual(state.pieces, previous);
  swipe(13, 9, 5);
  assert.equal(state.check.route.join(','), '12,13,9,5');
});

test('taps bend free rails, tray tools place and rotate, and cancelling a drag places nothing', () => {
  load(tracks.levels[0]);
  swipe(12);
  swipe(8);
  assert.equal(state.check.route.join(','), '12,8');
  controls.begin(pointer(0, 'curve'));
  controls.release(pointer(0, 'curve'));
  assert.equal(state.tool, 'curve');
  controls.tap(2);
  const piece = state.pieces[2];
  assert.ok(piece && !tracks.straight(piece));
  controls.tap(2);
  assert.equal(state.pieces[2], tracks.turn(piece));
  controls.begin(pointer(0, 'straight'));
  controls.move(pointer(2));
  assert.equal(state.dragIcon.kind, 'straight');
  controls.release(pointer(2));
  assert.ok(tracks.straight(state.pieces[2]));
  controls.begin(pointer(0, 'straight'));
  controls.move(pointer(1));
  controls.cancel();
  controls.release(pointer(1));
  assert.equal(state.pieces[1], 0);
  assert.equal(state.dragIcon, null);
});

test('bridges stay straight and can be reclaimed by tapping or accepting a removal hint', () => {
  load(tracks.levels[10]);
  swipe(15, 17, 12);
  assert.equal(state.pieces[17], tracks.W | tracks.E);
  assert.equal(state.pieces[12], 0);
  controls.tap(7);
  assert.equal(state.pieces[7], 0);
  controls.tap(17);
  assert.equal(state.pieces[17], 0);
  swipe(7, 8);
  assert.equal(state.pieces[7], tracks.W | tracks.E);
  state.hint = { id: 7, piece: 0 };
  controls.tap(7);
  assert.equal(state.pieces[7], 0);
  load(tracks.levels[11]);
  controls.tap(12);
  assert.equal(state.pieces[12], tracks.N | tracks.S);
});

test('swiping from a locked rail must follow its direction, and rocks cannot be crossed', () => {
  load(tracks.levels[5]);
  swipe(11, 12);
  assert.equal(state.pieces[12], 0);
  swipe(11, 16);
  assert.ok(state.pieces[16] & tracks.N);
  controls.tap(11);
  assert.equal(state.pieces[11], 0);
  load(tracks.levels[2]);
  swipe(1, 3);
  assert.ok(state.pieces.every((p) => p === 0));
});

test('a short swipe from the cab that grazes a neighbor still lays a starting rail', () => {
  load(tracks.levels[0]);
  controls.begin(pointer(12, 'train'));
  controls.move(pointer(8));
  controls.release(pointer(12));
  assert.equal(state.check.route[0], 12);
  assert.equal(state.pieces[8], 0);
});
