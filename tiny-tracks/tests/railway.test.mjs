import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = (name) => readFileSync(new URL('../src/' + name + '.js', import.meta.url), 'utf8');
const { tracks, railway } = runInNewContext(
  ['levels', 'rules', 'railway'].map(source).join('\n') + '\n;({tracks, railway})'
);
const { N, E, S, W } = tracks;

function solve(level) {
  // Leave the fixed pieces out of the editable rails, including the overpass.
  const pieces = Array(level.rows * level.cols).fill(0);
  for (let n = 0; n <= pieces.length; n++) {
    const move = tracks.hint(pieces, level);
    if (!move) break;
    pieces[move.id] = move.piece;
  }
  assert.ok(tracks.trace(pieces, level).ready);
  return pieces;
}

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + ' should be close to ' + b);

test('a winter train can wait before an overpass, then continue all the way to its platform', () => {
  for (const level of tracks.levels.filter((level) => level.second)) {
    const pieces = solve(level);
    const { second } = tracks.trace(pieces, level);
    for (const tall of [true, false]) {
      const line = railway.path(pieces, second.route, tall, level, level.second);
      let progress = 0;
      const stop = level.crossing == null ? line.end : line.stops[level.crossing] - 1.12;
      for (let frame = 0; frame < 300; frame++)
        progress = railway.advance(line, progress, 0.05, frame * 50, stop);
      near(line.begin + progress * (line.end - line.begin), stop);
      if (level.crossing != null) {
        assert.ok(progress > 0 && progress < 1);
        assert.equal(railway.advance(line, progress, 0.05, 15000, stop - 0.1), progress);
      }
      for (let frame = 0; frame < 300; frame++)
        progress = railway.advance(line, progress, 0.05, 15000 + frame * 50);
      assert.equal(progress, 1);
    }
  }
});

function samePose(a, b) {
  near(a.x, b.x);
  near(a.y, b.y);
  near(Math.cos(a.angle), Math.cos(b.angle));
  near(Math.sin(a.angle), Math.sin(b.angle));
}
function smooth(path, distance) {
  samePose(path.at(distance - 1e-8), path.at(distance + 1e-8));
}

test('the drawn rail and the train share the same quarter circle in either direction', () => {
  const tile = railway.tile(16, S | W, 7);
  const reverse = railway.tile(16, S | W, 7, W);
  near(tile.length, Math.PI / 4);
  samePose(tile.at(0), { x: 2.5, y: 3, angle: -Math.PI / 2 });
  samePose(tile.at(tile.length), { x: 2, y: 2.5, angle: Math.PI });
  const point = reverse.at(reverse.length / 2);
  samePose(tile.at(tile.length / 2), { ...point, angle: point.angle + Math.PI });
});

function checkRide(level, pieces, train, route, tall) {
  const path = railway.path(pieces, route, tall, level, train);
  const { start, finish } = railway.ends(tall, level, train);
  const entrance = start.reduce((d, section) => d + section.length, 0);
  samePose(path.at(entrance), { x: 0, y: Math.floor(train.start / level.cols) + 0.5, angle: 0 });
  samePose(path.at(path.trailEnd), { x: level.cols, y: Math.floor(train.end / level.cols) + 0.5, angle: 0 });
  assert.ok(path.end > path.trailEnd);
  assert.ok(path.begin > 0.98 && path.begin < entrance);
  let d = 0;
  for (const section of start) {
    d += section.length;
    smooth(path, d);
  }
  d = path.trailEnd;
  for (const section of finish) {
    smooth(path, d);
    d += section.length;
  }
  assert.ok(path.end <= d);

  // Every incomplete route must stop at its own last connector, with
  // no jump to the station or change to the part that's already built.
  for (let i = 0; i < route.length; i++) {
    const partial = railway.path(pieces, route.slice(0, i), tall, level, train);
    assert.equal(partial.end, partial.trailEnd);
    samePose(partial.at(partial.end + 1), path.at(partial.end));
    smooth(path, partial.end);
    const id = route[i];
    const stop = path.stops[id];
    assert.ok(stop > partial.end && stop < path.trailEnd);
    const p = path.at(stop);
    assert.equal(Math.floor(p.y) * level.cols + Math.floor(p.x), id);
  }

  assert.equal(path.tunnels.length, level.tunnels.length ? 1 : 0);
  for (const { from, to, enter, leave } of path.tunnels) {
    assert.ok(level.tunnels.some((pair) => pair.includes(from) && pair.includes(to)));
    smooth(path, enter);
    smooth(path, leave);
    samePose(path.at(enter), { x: from + 0.5, y: 1, angle: -Math.PI / 2 });
    samePose(path.at(leave), { x: to + 0.5, y: 1, angle: Math.PI / 2 });
    near(path.at(enter + 0.25).alpha, 0.5);
    near(path.at(leave - 0.25).alpha, 0.5);
    for (let t = enter + 0.5; t <= leave - 0.5; t += 0.1) {
      const p = path.at(t);
      near(p.alpha, 0);
      assert.ok(p.x === from + 0.5 || p.x === to + 0.5);
    }
  }
  return path;
}

for (const tall of [false, true]) {
  const orientation = tall ? 'portrait' : 'landscape';
  test('all complete and partial routes meet the platform and tile tangents in ' + orientation, () => {
    for (const level of tracks.levels) {
      const pieces = solve(level);
      const { route, second } = tracks.trace(pieces, level);
      const star = checkRide(level, pieces, level, route, tall);
      if (!second) continue;
      const moon = checkRide(level, pieces, level.second, second.route, tall);
      const crossing = route.find((id) => level.fixed[id] === 15);
      if (crossing !== undefined) {
        const a = star.at(star.stops[crossing]),
          b = moon.at(moon.stops[crossing]);
        near(a.x, b.x);
        near(a.y, b.y);
        near(Math.cos(a.angle - b.angle), 0);
      }
      // The parked coaches and engines have their own space.
      for (const [t1, t2] of [
        [star.begin - 0.98, moon.begin - 0.98],
        [star.end, moon.end]
      ]) {
        const a = star.at(t1),
          b = moon.at(t2);
        assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > 1);
      }
    }
  });
}
