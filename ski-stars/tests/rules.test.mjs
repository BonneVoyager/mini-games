import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

// Evaluate the same classic script used by the offline page, without a DOM.
const source = readFileSync(new URL('../src/rules.js', import.meta.url), 'utf8');
const { levels, Run, laneWidth } = runInNewContext(source + '\n({ levels, Run, laneWidth })');

const trails = [
  { id: 'pine', total: 33, raised: 6, unattended: 14 },
  { id: 'village', total: 41, raised: 9, unattended: 16 },
  { id: 'moon', total: 51, raised: 14, unattended: 17 },
  { id: 'sunset', total: 47, raised: 11, unattended: 18 },
  { id: 'lake', total: 53, raised: 14, unattended: 24 },
  { id: 'aurora', total: 57, raised: 16, unattended: 20 }
];

for (const [index, trail] of trails.entries()) {
  const level = levels[index];

  test(`${trail.id} finishes with no input and counts each pickup once`, () => {
    assert.equal(level.id, trail.id);
    const run = new Run(level);
    assert.equal(run.stars.filter((s) => s.kind === 'star').length, trail.total);
    assert.equal(run.stars.filter((star) => star.raised).length, trail.raised);
    const extras = run.stars.filter((s) => s.kind !== 'star');
    const expectedExtras = index < 3 ? [] : ['diamond', 'magnet', 'rainbow'];
    assert.deepEqual(Array.from(extras, (s) => s.kind).sort(), expectedExtras);
    assert.equal(run.maxScore, trail.total + (index < 3 ? 0 : 6));
    const pickups = new Set();
    while (!run.finished && run.age < 60) {
      run.move(1 / 60);
      run.collect((star) => {
        assert.ok(!pickups.has(star));
        assert.ok(run.attracts(star) || (star.lane === 0 && !star.raised));
        pickups.add(star);
      });
    }
    assert.ok(run.finished);
    assert.equal(run.collected, trail.unattended);
    assert.equal([...pickups].reduce((sum, item) => sum + item.points, 0), run.collected);
  });

  test(`${trail.id} allows collecting every star by following the jump hints`, () => {
    for (const dt of [1 / 60, 0.137]) {
      const run = new Run(level);
      const tricks = new Set();
      let index = 0;
      while (!run.finished && run.age < 60) {
        const next = run.stars[index];
        if (next && next.lane !== run.lane) run.steer(Math.sign(next.lane - run.lane));
        run.move(dt);
        const jumpSoon = run.collect((star) => assert.equal(star, run.stars[index++]));
        if (jumpSoon) run.jump();
        if (run.trick) tricks.add(run.trick);
      }
      assert.equal(index, run.stars.length);
      assert.equal(run.collected, run.maxScore);
      assert.deepEqual([...tricks], ['spread', 'spin']);
    }
    const replay = new Run(level);
    assert.equal(replay.collected, 0);
    assert.equal(replay.magnet + replay.rainbow, 0);
    assert.ok(replay.stars.every((star) => !star.got));
  });
}

test('rainbow and magnet last five seconds of play and the diamond adds five points', () => {
  for (const key of ['rainbow', 'magnet', 'diamond']) {
    const run = new Run(levels[3]);
    const bonus = run.stars.find((s) => s.kind === key);
    run.travel = bonus.distance;
    run.offset = bonus.lane * laneWidth;
    run.collect((item) => assert.equal(item, bonus));
    run.collect(() => assert.fail('duplicate pickup'));
    assert.equal(run.collected, { rainbow: 1, magnet: 0, diamond: 5 }[key]);
    if (key === 'diamond') continue;
    assert.equal(run[key], 5);
    run.move(4.75);
    assert.equal(run[key], 0.25);
    run.move(0.3);
    assert.equal(run[key], 0);
  }
});

test('a magnet draws raised stars across lanes without jump prompts and leaves bonuses alone', () => {
  const run = new Run(levels[3]);
  const high = run.stars.find((s) => s.raised && s.lane !== 0);
  run.magnet = 5;
  run.travel = high.distance - 6;
  assert.equal(run.collect(() => assert.fail('out of range')), false);
  run.travel = high.distance;
  assert.equal(run.collect((s) => assert.equal(s, high)), false);
  assert.ok(high.got);
  run.travel = run.stars.find((s) => s.kind === 'diamond').distance;
  run.collect(() => assert.fail('diamond in another lane'));
});

test('tricks require a ramp and return to the ordinary pose on landing', () => {
  const run = new Run(levels[0]);
  run.jump();
  assert.equal(run.trick, '');
  run.move(1.3);
  run.travel = run.stars.find((s) => s.raised).distance - 8;
  run.jump();
  assert.equal(run.trick, 'spread');
  run.move(1.3);
  assert.equal(run.trick, '');
});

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
