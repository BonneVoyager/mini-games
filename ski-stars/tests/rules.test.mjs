import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

// Evaluate the same classic script used by the offline page, without a DOM.
const source = readFileSync(new URL('../src/rules.js', import.meta.url), 'utf8');
const { levels, Run } = runInNewContext(source + '\n({ levels, Run })');

const trails = [
  { id: 'pine', total: 33, raised: 6, unattended: 14 },
  { id: 'village', total: 41, raised: 9, unattended: 16 },
  { id: 'moon', total: 51, raised: 14, unattended: 17 }
];

for (const [index, trail] of trails.entries()) {
  const level = levels[index];

  test(`${trail.id} finishes with no input and gives one point per reachable star`, () => {
    assert.equal(level.id, trail.id);
    const run = new Run(level);
    assert.equal(run.stars.length, trail.total);
    assert.equal(run.stars.filter((star) => star.raised).length, trail.raised);
    const pickups = new Set();
    while (!run.finished && run.age < 60) {
      run.move(1 / 60);
      run.collect((star) => pickups.add(star));
    }
    assert.ok(run.finished);
    assert.equal(run.collected, trail.unattended);
    assert.equal(pickups.size, run.collected);
    assert.ok([...pickups].every((star) => star.lane === 0 && !star.raised));
  });

  test(`${trail.id} allows collecting every star by following the jump hints`, () => {
    const run = new Run(level);
    while (!run.finished && run.age < 60) {
      const next = run.stars[run.collected];
      if (next && next.lane !== run.lane) run.steer(Math.sign(next.lane - run.lane));
      run.move(1 / 60);
      const jumpSoon = run.collect((star) => assert.equal(star, next));
      if (jumpSoon) run.jump();
    }
    assert.equal(run.collected, trail.total);
    const replay = new Run(level);
    assert.equal(replay.collected, 0);
    assert.ok(replay.stars.every((star) => !star.got));
  });
}

test('steering stays in the three lanes and moves one lane per press', () => {
  const run = new Run(levels[0]);
  for (const [dir, expected] of [
    [-1, -1],
    [-1, -1],
    [1, 0],
    [1, 1],
    [1, 1]
  ]) {
    run.steer(dir);
    assert.equal(run.lane, expected);
  }
});

test('early taps are ignored and a near-landing tap queues just one more jump', () => {
  const run = new Run(levels[2]);
  assert.ok(run.jump());
  run.move(0.8);
  assert.equal(run.jump(), false);
  assert.ok(run.move(0.5));
  assert.equal(run.hop, 0);

  run.jump();
  run.move(1.05);
  assert.equal(run.jump(), false);
  assert.ok(run.move(0.25));
  assert.ok(run.hop > 0);
  assert.ok(run.move(1.3));
  assert.equal(run.hop, 0);
  assert.equal(run.lift, 0);
});
