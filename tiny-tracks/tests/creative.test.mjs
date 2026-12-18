import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = (name) => readFileSync(new URL('../src/' + name + '.js', import.meta.url), 'utf8');
const island = runInNewContext(['levels', 'rules', 'creative'].map(source).join('\n') + '\nislandRules');
const blank = () => Array(island.count).fill(null);

test('the starter train can run in a loop, reverse on a broken line and reconnect', () => {
  const cells = island.starter();
  const [loop] = island.routes(cells);
  assert.equal(loop.loop, true);
  assert.equal(loop.parts.length, 26);
  for (const id of [10, 55, 59]) {
    cells[id] = null;
    const [line] = island.routes(cells);
    assert.equal(line.loop, false);
    assert.equal(line.parts.length, 25);
    island.tapRail(cells, id);
    assert.deepEqual(cells, island.starter());
  }
});

test('each connected route gets a train, with no row wrapping or isolated trains', () => {
  const cells = blank();
  island.draw(cells, [0, 1, 11, 10, 0]);
  island.draw(cells, [6, 7, 8, 9]);
  island.tapRail(cells, 30);
  const routes = island.routes(cells);
  assert.equal(island.toward(9, 10), undefined);
  assert.equal(routes.length, 2);
  assert.equal(routes[0].loop, false);
  assert.equal(routes[1].loop, true);
  assert.deepEqual(
    Array.from(routes[0].parts, (p) => p.id),
    [6, 7, 8, 9]
  );
  assert.deepEqual(
    Array.from(routes[1].parts, (p) => p.id).sort((a, b) => a - b),
    [0, 1, 10, 11]
  );
});

test('a drag can join existing ends and a single tile cycles through all six tracks', () => {
  const cells = blank();
  island.draw(cells, [0, 1]);
  island.draw(cells, [32, 42]);
  island.draw(cells, [2, 12, 22]);
  const [line] = island.routes(cells);
  assert.deepEqual(
    Array.from(line.parts, (p) => p.id),
    [0, 1, 2, 12, 22, 32, 42]
  );
  const cycle = new Set();
  for (let i = 0; i < 6; i++) {
    island.tapRail(cells, 55);
    cycle.add(cells[55]);
  }
  assert.equal(cycle.size, 6);
  island.tapRail(cells, 55);
  assert.equal(cells[55], 10);
});

test('only full islands with recognized scenery or valid two-ended pieces are restored', () => {
  assert.ok(island.valid(JSON.parse(JSON.stringify(island.starter()))));
  const allToys = blank();
  allToys.splice(0, island.decorations.length, ...island.decorations);
  assert.ok(island.valid(allToys));
  for (const bad of [null, 'island', {}, [], Array(island.count), blank().slice(1)])
    assert.equal(island.valid(bad), false);
  for (const bad of [15, 1, 0, -1, '10', 'bogus', false, {}, []]) {
    const cells = blank();
    cells[0] = bad;
    assert.equal(island.valid(cells), false);
  }
});
