'use strict';

// Distances are in world units. Jump and hint timers are in seconds.
const laneWidth = 2.86;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const mix = (a, b, t) => a + (b - a) * t;
const queueAfter = 1.006;
const pickupReach = 2.92;
const jumpDuration = 1.29;
const levels = [
  {
    id: 'pine',
    speed: 9.52,
    length: 385,
    spacing: 22.2,
    reach: 1.86,
    seed: 119,
    path: (m) => 5.6 * Math.sin(m / 27) - 2.5 * Math.sin(m / 14),
    houses: [
      [96, 267, 387],
      [29, 182, 368]
    ],
    lanes: [0, 0, -1, -1, 0, 1, 1, 0, 0, -1, 0, 1, 0, -1, 0, 0],
    jumps: [1, 4, 7, 10, 13, 15]
  },
  {
    id: 'village',
    speed: 10.8,
    length: 465,
    spacing: 22.2,
    reach: 1.74,
    seed: 661,
    path: (m) => 6.8 * Math.sin(m / 22) - 3.4 * Math.sin(m / 11) + 2.4 * Math.sin(m / 37),
    houses: [
      [47, 101, 149, 190, 235, 260, 307, 356, 399, 451],
      [18, 82, 125, 158, 214, 278, 324, 374, 418, 463]
    ],
    lanes: [0, 1, 1, 0, -1, 0, 0, 1, 0, -1, 0, 1, 1, 0, -1, 0, 1, 0, -1, 0],
    jumps: [2, 5, 7, 9, 10, 13, 15, 18, 19]
  },
  {
    id: 'moon',
    speed: 11.85,
    length: 534,
    spacing: 20.55,
    reach: 1.6,
    seed: 402,
    path: (m) => 5.7 * Math.sin(m / 16) - 2.25 * Math.sin(m / 8.5) + 3.6 * Math.sin(m / 33),
    houses: [
      [56, 215, 308, 388, 488],
      [21, 137, 264, 352, 426, 535]
    ],
    lanes: [0, -1, 0, 1, 0, -1, 0, 1, 0, -1, -1, 0, 1, 0, -1, 0, 1, 0, -1, 0, 1, 1, 0, -1, 0],
    jumps: [1, 2, 4, 6, 7, 10, 11, 13, 15, 16, 18, 20, 22, 24]
  },
  {
    id: 'sunset',
    speed: 11.25,
    length: 512,
    spacing: 21.3,
    reach: 1.74,
    seed: 356,
    bonuses: { 3: 'diamond', 10: 'rainbow', 17: 'magnet' },
    path: (m) => 7.3 * Math.sin(m / 29) + 2.65 * Math.sin(m / 12),
    houses: [[53, 206, 382, 495], [37, 196, 334, 466]],
    lanes: [0, -1, 0, 1, 1, 0, -1, -1, 0, 1, 0, -1, 0, 1, 1, 0, -1, -1, 0, 1, 0, -1, 0],
    jumps: [1, 3, 5, 6, 9, 11, 13, 15, 18, 19, 22]
  },
  {
    id: 'lake',
    speed: 11.9,
    length: 565,
    spacing: 20.8,
    reach: 1.66,
    seed: 841,
    bonuses: { 4: 'magnet', 11: 'diamond', 19: 'rainbow' },
    path: (m) => 7.6 * Math.sin(m / 23) - 2.3 * Math.sin(m / 9.5),
    houses: [[], []],
    lanes: [0, 1, 0, -1, 0, 1, 1, 0, -1, -1, 0, 1, 0, -1, -1, 0, 1, 0, -1, 0, 1, 1, 0, -1, -1, 0],
    jumps: [1, 3, 5, 6, 8, 10, 12, 14, 16, 17, 20, 21, 23, 25]
  },
  {
    id: 'aurora',
    speed: 12.35,
    length: 596,
    spacing: 20.2,
    reach: 1.6,
    seed: 937,
    bonuses: { 5: 'rainbow', 13: 'magnet', 22: 'diamond' },
    path: (m) => 6.5 * Math.sin(m / 18) + 2.8 * Math.sin(m / 11) - 1.7 * Math.sin(m / 37),
    houses: [[], []],
    lanes: [0, -1, 0, 1, 1, 0, -1, 0, 1, 0, -1, -1, 0, 1, 0, -1, 0, 1, 1, 0, -1, 0, 1, 0, -1, -1, 0, 1],
    jumps: [1, 2, 4, 6, 8, 9, 11, 12, 15, 16, 18, 20, 21, 23, 25, 27]
  }
];

function starsFor(level) {
  const stars = [];
  function place(distance, lane, raised = false, kind = 'star') {
    const points = kind === 'diamond' ? 5 : kind === 'magnet' ? 0 : 1;
    stars.push({ distance, lane, raised, kind, points, got: false });
  }
  level.lanes.forEach((lane, i) => {
    const d = 14 + i * level.spacing;
    place(d, lane);
    if (i === 0) place(d + 5, lane);
    const bonus = level.bonuses?.[i];
    if (bonus) place(d + 5, lane, false, bonus);
    place(d + 10, lane, level.jumps.includes(i));
  });
  return stars;
}

function scoreLimit(stars) {
  return stars.reduce((sum, item) => sum + item.points, 0);
}

class Run {
  constructor(level) {
    this.level = level;
    this.stars = starsFor(level);
    this.maxScore = scoreLimit(this.stars);
    this.collected = 0;
    this.magnet = this.rainbow = 0;
    this.rampJumps = 0;
    this.trick = '';
    this.age = 0;
    this.travel = 0;
    this.lane = 0;
    this.offset = 0;
    this.lean = 0;
    this.hop = 0;
    this.lift = 0;
    this.bounce = 0;
    this.queuedUntil = 0;
  }

  steer(direction) {
    this.lane = clamp(this.lane + direction, -1, 1);
  }

  // A tap near landing queues one takeoff. Only a new takeoff plays a sound.
  jump() {
    if (this.hop) {
      if (this.hop > queueAfter) this.queuedUntil = this.age + 0.315;
      return false;
    }
    this.hop = 0.001;
    this.queuedUntil = 0;
    // Alternate playful tricks with ordinary jumps, only on the approach to a ramp.
    const ramp = this.stars.some((s) => s.raised && !s.got && s.lane === this.lane &&
      s.distance >= this.travel - 2.35 && s.distance <= this.travel + this.level.speed * 1.38);
    if (ramp) this.trick = ['spread', '', 'spin', ''][this.rampJumps++ % 4];
    return true;
  }

  // Return true on the landing frame, even when a queued jump immediately starts.
  move(dt) {
    this.age += dt;
    this.rainbow = Math.max(0, this.rainbow - dt);
    this.magnet = Math.max(0, this.magnet - dt);
    this.travel += this.level.speed * dt;
    const target = this.lane * laneWidth;
    const old = this.offset;
    this.offset = mix(old, target, 1 - Math.exp(-5.65 * dt));
    const turn = clamp(((this.offset - old) / dt) * 0.156, -1, 1);
    this.lean = mix(this.lean, turn, 1 - Math.exp(-10 * dt));
    this.bounce = Math.max(0, this.bounce - dt * 3.23);
    if (!this.hop) return false;
    this.hop += dt;
    const f = clamp(this.hop / jumpDuration);
    this.lift = 7.8 * f * (1 - f);
    if (f < 1) return false;
    this.lift = this.hop = 0;
    this.trick = '';
    this.bounce = 1;
    if (this.queuedUntil > this.age) this.jump();
    return true;
  }

  // Only pull stars that will reach the skier before the magnet wears off.
  attracts(star) {
    return star.kind === 'star' && this.magnet > 0 &&
      star.distance - this.travel < pickupReach + this.magnet * this.level.speed;
  }

  collect(onStar) {
    let jumpSoon = false;
    for (const star of this.stars) {
      const dz = star.distance - this.travel;
      if (star.got || dz > 24 || dz < -3) continue;
      const pulled = this.attracts(star);
      if (!pulled && Math.abs(star.lane * laneWidth - this.offset) >= this.level.reach) continue;

      const canJump = !this.hop || (this.hop > queueAfter && this.queuedUntil <= this.age && dz > 3);
      if (!pulled && star.raised && dz > -2.35 && dz < this.level.speed * 1.38 && canJump) jumpSoon = true;
      if (dz < pickupReach && (pulled || !star.raised || (this.hop > 0.003 && this.lift > 0.12))) {
        star.got = true;
        this.collected += star.points;
        if (star.kind === 'rainbow') this.rainbow = 5;
        if (star.kind === 'magnet') this.magnet = 5;
        onStar(star);
      }
    }
    return jumpSoon;
  }

  get finished() {
    return this.travel > this.level.length + 2;
  }
}
