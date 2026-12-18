import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = (name) => readFileSync(new URL('../src/' + name + '.js', import.meta.url), 'utf8');
const tracks = runInNewContext(source('levels') + '\n' + source('rules') + '\ntracks');
const { levels, blocked, trace, hint, fit, toward, N, E, W } = tracks;
const blank = (level) => Object.assign(Array(level.cols * level.rows).fill(0), level.fixed);

function lay(level, ids, exit = E, pieces = blank(level)) {
  ids.forEach((id, i) => {
    const from = i ? toward(id, ids[i - 1], level) : W;
    const to = i === ids.length - 1 ? exit : toward(id, ids[i + 1], level);
    if (!level.fixed[id]) pieces[id] = from | to;
  });
  return pieces;
}

function solve(level, pieces = blank(level)) {
  for (let n = 0; n <= pieces.length; n++) {
    const move = hint(pieces, level);
    if (!move) break;
    assert.equal(blocked(move.id, level), false);
    assert.notEqual(pieces[move.id], move.piece);
    pieces[move.id] = move.piece;
    assert.ok(level.water.filter((id) => pieces[id]).length <= level.bridges);
  }
  assert.equal(trace(pieces, level).ready, true);
  return pieces;
}

test('the adventure has ten distinct puzzles in each of four worlds', () => {
  assert.equal(levels.length, 40);
  assert.equal(new Set(levels.map((level) => JSON.stringify(level))).size, levels.length);
  levels.forEach((level, i) => {
    assert.equal(level.world, ['clover', 'bay', 'autumn', 'snow'][Math.floor(i / 10)]);
    const objects = [
      level.start,
      level.end,
      ...level.rocks,
      ...level.water,
      ...level.tunnels.flat(),
      ...level.birds,
      ...Object.keys(level.fixed).map(Number)
    ];
    if (level.second) objects.push(level.second.start, level.second.end);
    assert.equal(new Set(objects).size, objects.length);
    assert.ok(objects.every((id) => id >= 0 && id < level.cols * level.rows));
    for (const pair of level.tunnels) {
      assert.equal(pair.length, 2);
      assert.ok(pair.every((id) => id < level.cols && blocked(id, level)));
    }
  });
});

for (const [i, level] of levels.entries()) {
  test('Puzzle ' + (i + 1) + ' can be completed using one hint at a time', () => {
    const pieces = solve(level);
    const result = trace(pieces, level);
    assert.equal(result.arrived, true);
    assert.equal(result.route[0], level.start);
    assert.equal(result.route.at(-1), level.end);
    assert.ok(level.birds.every((id) => result.route.includes(id)));
    assert.ok(!result.route.some((id) => level.rocks.includes(id)));
    assert.ok(!result.route.some((id) => level.tunnels.flat().includes(id)));
    assert.equal(hint(pieces, level), undefined);
  });
}

test('hints keep a working detour and insist on collecting passengers', () => {
  const level = levels[0];
  const missed = lay(level, [12, 13, 14, 15, 11, 7, 3]);
  assert.equal(trace(missed, level).arrived, true);
  assert.equal(trace(missed, level).ready, false);
  const partial = lay(level, [12, 13, 14, 15, 11, 10], W);
  const pieces = solve(level, partial.slice());
  partial.forEach((value, i) => {
    if (value) assert.equal(pieces[i], value);
  });
});

test('rails cannot wrap between rows or pass through rocks', () => {
  const level = levels[2];
  assert.equal(tracks.neighbor(4, E, level), -1);
  assert.equal(toward(5, 4, level), undefined);
  const pieces = lay(level, [15, 10, 5, 0, 1, 2, 3, 4]);
  assert.equal(trace(pieces, level).route.at(-1), 1);
});

test('a bridge is always straight and excess bridges must be reclaimed', () => {
  const level = levels[10],
    pieces = solve(level);
  const site = level.water.find((id) => pieces[id]);
  const extra = level.water.find((id) => !pieces[id]);
  assert.equal(fit(site, W, 'curve', pieces, level), W | E);
  pieces[extra] = W | E;
  assert.equal(trace(pieces, level).ready, false);
  const move = hint(pieces, level);
  assert.equal(move.id, extra);
  assert.equal(move.piece, 0);
  pieces[extra] = 0;
  pieces[site] = W | N;
  assert.equal(trace(pieces, level).route.includes(site), false);
});

test('a connected route that visits the bakery before the orchard is incomplete', () => {
  const level = levels[21];
  const pieces = lay(level, [20, 15, 16, 11, 12, 17, 18, 19, 14, 9, 4]);
  const result = trace(pieces, level);
  assert.equal(result.arrived, true);
  assert.ok(level.birds.every((id) => result.route.includes(id)));
  assert.equal(result.ready, false);
  solve(level, pieces);
});

test('a northbound train emerges southbound under the matching tunnel', () => {
  const level = levels[24];
  const result = trace(lay(level, [21, 14, 15, 8], N), level);
  assert.equal(result.at, 12);
  assert.equal(result.into, N);
  assert.equal(fit(8, W, null, blank(level), level), W | N);
  const blockedExit = levels[25];
  const pieces = lay(blockedExit, [21, 14, 15, 16, 9], N);
  assert.equal(trace(pieces, blockedExit).at, -1);
  solve(blockedExit, pieces);
});

test('Snowbell starts with separate lines, then swaps stations and adds shared bridge budgets', () => {
  const budgets = [0, 0, 0, 0, 0, 0, 0, 2, 2, 4];
  for (const [i, level] of levels.slice(30).entries()) {
    const crossing = i >= 4;
    assert.equal(level.start, 0);
    assert.equal(level.second.start, (level.rows - 1) * level.cols);
    assert.equal(level.end, (crossing ? level.rows : 1) * level.cols - 1);
    assert.equal(level.second.end, (crossing ? 1 : level.rows) * level.cols - 1);
    const pieces = solve(level);
    const { route, second } = trace(pieces, level);
    assert.equal(second.arrived, true);
    const shared = route.filter((id) => second.route.includes(id));
    assert.equal(shared.length, crossing ? 1 : 0);
    for (const id of shared) assert.equal(level.fixed[id], 15);
    assert.equal(level.bridges, budgets[i]);
    for (const line of [route, second.route]) {
      assert.equal(line.filter((id) => level.water.includes(id)).length, level.bridges / 2);
      const partial = pieces.slice();
      partial[line[0]] = 0;
      assert.equal(trace(partial, level).ready, false);
    }
  }
});

test('both trains must reach their stations using separate decks of the crossing', () => {
  const level = levels[36];
  const swapped = lay(level, [0, 1, 2, 3, 4]);
  lay(level, [20, 21, 22, 23, 24], E, swapped);
  assert.equal(trace(swapped, level).ready, false);
  const pieces = lay(level, [0, 1, 2, 7, 12, 17, 22, 23, 24]);
  assert.equal(trace(pieces, level).arrived, true);
  assert.equal(trace(pieces, level).ready, false);
  lay(level, [20, 15, 10, 11, 12, 13, 8, 3, 4], E, pieces);
  const result = trace(pieces, level);
  assert.equal(result.ready, true);
  assert.equal(result.second.arrived, true);
  assert.equal(result.route.filter((id) => result.second.route.includes(id)).join(','), '12');
});
