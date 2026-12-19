'use strict';

const tracks = group(course),
  puffs = group(course);
const pathX = (m) => run.level.path(m);
const tangent = (m) => (pathX(m + 2) - pathX(m - 2)) / 4;
const onTrail = (parent, model, d, x, scale = 1, angle = 0) => {
  let o = place(parent, model, pathX(d) + x, 0, -d, scale, angle);
  o.userData.d = d;
  return o;
};
const bridges = [94, 250, 402];
const onBridge = (d, margin = 0) =>
  run.level.id === 'sunset' && bridges.some((a) => d >= a - margin && d <= a + 40 + margin);
function terrain() {
  const ice = run.level.id === 'lake', polar = run.level.id === 'aurora';
  const xs = [
    -104, -34, -19, -10, -7.2, -6.1, -5.24, -4.92, -3.9, -1.69, -1.55, 0, 1.55, 1.69, 3.9, 4.92, 5.24, 6.1,
    7.2, 10, 19, 34, 104
  ];
  const verts = [],
    colors = [],
    ix = [],
    k = xs.length;
  for (let d = -18, j = 0; d < run.level.length + 128; d += 2, j++)
    for (let i = 0; i < k; i++) {
      const a = xs[i],
        b = abs(a),
        s = Math.sign(a);
      let height =
        b <= 7.2
          ? 0
          : Math.min(11, (b - 7.2) * 0.24) *
            (0.55 + 0.35 * sin(0.095 * d + s * 2.83) + 0.21 * cos(0.19 * d - s));
      let c =
        b >= 10
          ? 0xe0f3ff
          : b > 6
            ? 0xf3fcff
            : b > 5
              ? 0xc0e2ff
              : b > 4
                ? 0xc6e8fe
                : b === 1.69
                  ? 0xcde3f7
                  : b === 1.55
                    ? 0xc9dcf1
                    : 0xd9eaff;
      if (ice && b < 10) {
        c = b > 5 ? 0x67c2e9 : b > 4 ? 0xadf1ff : b === 1.55 ? 0x8feaff : 0x78d6f5;
      } else if (polar && b < 6) {
        c = b > 4 ? 0xa2f2ff : b === 1.69 ? 0xb7baff : 0xc3deff;
      } else if (onBridge(d) && b < 19) {
        height = -1.42;
        c = 0x60b5e7;
      }
      verts.push(a + pathX(d), height, -d);
      const tint = new T.Color(c);
      if (ice) tint.multiplyScalar(1 + 0.058 * sin(1.7 * d + a) + 0.054 * cos(d * 0.21 + 4 * a));
      colors.push(...tint.toArray());
      if (i && j) {
        let n = j * k + i;
        ix.push(n - k - 1, n - k, n, n - k - 1, n, n - 1);
      }
    }
  const o = make(land, surface(verts, ix, colors), null);
  o.userData.dynamic = true;
}
function woodenBridge(start) {
  // Follow the bend with a single strip of boards. Snow banks leave the wood visible at the edges.
  const verts = [], colors = [], ix = [];
  for (let d = start - 2; d < start + 42; d++) {
    const plank = d % 2 ? 0xb96338 : 0xcd7640;
    for (const z of [d, d + 0.91, d + 1]) {
      const width = 3.65 + 0.16 * sin(z);
      const xs = [-5.34, -4.18, -width, width, 4.18, 5.34];
      for (const [i, x] of xs.entries()) {
        const n = verts.length / 3;
        verts.push(pathX(z) + x, 0.004, -z);
        const color = abs(x) < 4 ? 0xd8eaff : z === d + 1 ? 0x773824 : plank;
        colors.push(...new T.Color(color).toArray());
        if (i && z !== d) ix.push(n - 7, n - 6, n, n - 7, n, n - 1);
      }
    }
  }
  make(land, surface(verts, ix, colors), null).userData.dynamic = true;
  for (let d = start + 2; d < start + 40; d += 4) {
    const angle = -Math.atan(tangent(d));
    for (const side of [-1, 1]) {
      const rail = onTrail(land, 'bridgeRail', d, side * 4.98, 1, angle);
      rail.scale.z = 1 / cos(angle);
    }
  }
  for (const side of [-1, 1]) onTrail(land, lantern, start, side * 4.98, 0.94);
}
function ramp() {
  const p = group();
  const pts = [
    [-1.95, 0],
    [0.15, 0.297],
    [0.47, 0.226],
    [0.75, 0.05],
    [1.41, 0]
  ];
  make(p, poly(pts, 2.44, 0.093), 0xc0e8ff, 0, -0.013, 0).rotation.y = PI / 2;
  for (let z of [0.6, 1.36])
    for (let s of [-1, 1]) {
      const m = box(p, 0x24afd8, s * 0.351, 0.324 - z * 0.14, z, 0.171, 0.051, 0.966);
      m.rotation.set(0.144, -s * -0.89, 0);
    }
  return bake(p);
}
const rampModel = ramp(),
  starShade = shade(group(), 0, 0, 0.84, 0.661, 0.023, 0x8db8e4, 0xd4e8fb);
const bumps = [0, 1, 2].map((j) => {
  let a = group();
  for (let i = 0; i < 4; i++)
    lump(a, 0xeaf6ff, (i - 1) * 0.52, 0.012, i % 2, 1.11, 0.467 + 0.263 * sin(i * 1.983 + j), 1.25);
  return bake(a);
});
const ribbon = group();
for (let s of [-1, 1]) {
  cyl(ribbon, 0x735460, 5.76 * s, 2.718, 0, 0.078, 5.436);
  lump(ribbon, 0xffd72e, 5.76 * s, 5.47, 0, 0.182);
}
for (let j = 0; j < 20; j++) {
  let q = (5.76 * (j - 10)) / 10;
  let y = (x) => 4.74 + 0.021 * x * x + 0.016;
  stick(ribbon, 0x915960, [q, y(q), 0], [q + 0.576, y(q + 0.576), 0], 0.021);
  make(
    ribbon,
    poly(
      [
        [-0.234, 0],
        [0, -0.505],
        [0.234, 0]
      ],
      0.02,
      0.01
    ),
    [pink, lemon, teal, 0x9d50ee][j % 4],
    q + 0.288,
    y(q + 0.288),
    0
  ).rotation.z = q * 0.041;
}
bake(ribbon);
const pathFlags = group();
cyl(pathFlags, pink, 0, 0.592, 0, 0.049, 1.184);
cyl(pathFlags, white, 0, 0.591, 0, 0.051, 0.277);
lump(pathFlags, lemon, 0, 1.186, 0, 0.089);
make(
  pathFlags,
  poly(
    [
      [0, 0],
      [0, -0.342],
      [0.571, -0.172]
    ],
    0.022,
    0.025
  ),
  pink,
  0,
  1.115,
  0
);
bake(pathFlags);
const lantern = group();
cyl(lantern, navy, 0, 0.82, 0, 0.081, 1.64);
cyl(lantern, 0x443473, 0, 0.153, 0, 0.192, 0.301);
for (let y of [0.37, 1.36]) cyl(lantern, gold, 0, y, 0, 0.114, 0.104);
cyl(lantern, navy, 0, 1.577, 0, 0.311, 0.135);
cyl(lantern, 0xffe738, 0, 1.933, 0, 0.234, 0.588);
for (let s of [-1, 1])
  for (let q of [-1, 1]) box(lantern, navy, 0.17 * s, 1.933, 0.17 * q, 0.043, 0.6, 0.043);
make(lantern, new T.ConeGeometry(0.431, 0.44, 8), 0x642965, 0, 2.38, 0);
lump(lantern, white, 0, 2.442, 0, 0.293, 0.165, 0.293);
lump(lantern, lemon, 0, 2.664, 0, 0.088);
bake(lantern);
const lightString = group();
for (let s of [-1, 1]) cyl(lightString, navy, 5.75 * s, 3.33, 0, 0.084, 6.66);
for (let i = 0; i < 24; i++) {
  const x = (i - 12) * 0.48,
    h = (x) => 5.45 + x * x * 0.035;
  stick(lightString, navy, [x, h(x), 0], [x + 0.48, h(x + 0.48), 0], 0.026);
  const a = x + 0.24;
  cyl(lightString, navy, a, h(a) - 0.078, 0, 0.036, 0.16);
  lump(lightString, [0xffd535, 0xff7289, 0x66ffde, 0xffe535][i % 4], a, h(a) - 0.25, 0, 0.122, 0.163, 0.122);
}
bake(lightString);

function forest(level) {
  const night = level.id === 'moon', valley = level.id === 'sunset';
  const runLength = level.length;
  let r = seeded(level.seed);
  if (valley) bridges.forEach(woodenBridge);
  for (let side of [-1, 1]) {
    // Keep the outside of each bend open for the little houses.
    let houses = level.houses[side === 1 ? 1 : 0];
    for (let d of houses)
      onTrail(
        land,
        r() > 0.52 ? 'cottage' : 'house',
        d,
        side * (stage ? 8.39 : 8.83),
        0.954 + 0.171 * r(),
        side * (-0.63 + r() * 0.265)
      );
    for (let d = 0; d < runLength + 76; d += 3.8 + r() * 4.4) {
      if (onBridge(d, 1)) {
        onTrail(land, 'tree', d, side * (18 + 3 * r()), 1.21 + 0.47 * r());
        continue;
      }
      let gap = houses.some((m) => abs(d - m) < 7.4);
      if (!gap)
        onTrail(
          land,
          r() > 0.5 ? 'tree' : 'spruce',
          d,
          side * (6.76 + r() * 1.95),
          valley ? 0.63 + r() * 0.42 : 0.83 + r() * 0.84,
          r() * PI
        );
      onTrail(land, 'tree', d + r() * 2, side * (11 + r() * 12), valley ? 1 + r() : 1.09 + r() * 1.54, r() * PI);
      if (r() < 0.7 && !gap)
        onTrail(land, bumps[~~(r() * 3)], d + 2.7, side * (6.42 + r() * 1.374), 0.67 + r() * 0.55, r() * 3);
    }
    for (let d = 10; d < runLength; d += 33) {
      if (!onBridge(d, 7) && !houses.some((m) => abs(d - m) < 5))
        onTrail(land, 'fence', d, side * 5.96, 0.795, -Math.atan(tangent(d - 2.9)));
    }
    for (let d = 6; d < runLength - 3; d += night ? 13 : 17)
      if (!onBridge(d)) onTrail(land, night ? lantern : pathFlags, d, side * 5.29, 1, side < 0 ? PI : 0);
  }
  for (let d = 36, i = 0; d < runLength; d += 52, i++)
    if (!onBridge(d, 2)) onTrail(land, 'man', d, i % 2 ? 4.7 : -4.7, 1, i % 2 ? -0.69 : 0.69);
  for (let d = night ? 32 : 59; d < runLength - 30; d += night ? 68 : 94)
    onTrail(
      land,
      night ? lightString : ribbon,
      d,
      0,
      night ? 1.09 : 1.21,
      -Math.atan(tangent(d))
    ).userData.banner = true;
}

const crystalTips = [];
function polarTrail(level) {
  const ice = level.id === 'lake', r = seeded(level.seed);
  const caves = [68, 203, 352, 471];
  const inside = (d) => caves.some((a) => d > a - 2 && d < a + 23);
  const flock = [];
  if (ice) {
    for (const start of caves) {
      for (let d = start; d < start + 21; d += 2.8)
        onTrail(land, 'iceArch', d, 0, 1 + r() * 0.065).userData.banner = true;
    }
    for (let d = 12, i = 0; d < level.length - 7; d += 35, i++) {
      if (inside(d)) continue;
      const side = i % 2 ? 1 : -1;
      flock.push(d);
      onTrail(land, 'penguin', d, side * 5.18, 1.16, -side * 0.44);
      onTrail(land, 'penguin', d + 0.55, side * 6.87, 0.86, -side * 0.62);
    }
  }
  for (const side of [-1, 1]) {
    for (let d = 0; d < level.length + 60; d += 6 + r() * 6) {
      onTrail(land, 'tree', d, side * (12 + r() * 9), 0.8 + r() * 0.96, r() * PI);
      if (ice && (inside(d) || flock.some((x) => abs(x - d) < 4))) continue;
      onTrail(land, bumps[~~(r() * 3)], d, side * (8.5 + 2 * r()), 1.25 + r() * 0.84, -Math.atan(tangent(d)));
      if (!ice && r() > 0.54)
        onTrail(land, 'spruce', d, side * (8.3 + r()), 0.86 + r() * 0.59, r() * PI);
    }
    for (let d = 5; d < level.length - 6; d += ice ? 16 : 11) {
      if (ice) {
        if (!inside(d) && !flock.some((x) => abs(x - d) < 2))
          onTrail(land, pathFlags, d, side * 5.39, 1, side < 0 ? PI : 0);
      } else {
        const color = r() > 0.5 ? 'crystals' : 'amethyst';
        const size = 0.47 + r() * 0.82;
        const stone = onTrail(land, color, d, side * 6.03, size, r() * PI);
        stone.updateMatrixWorld();
        crystalTips.push({ d, tip: stone.localToWorld(v(0.09, 3.04, 0)), color });
      }
    }
  }
}

const snowShadow = shadow.geometry, snowStarShade = starShade.geometry;
const iceShadow = shade(group(), 0, 0, 1, 1, 0, 0x327bcf, 0x78d6f5).geometry;

function prepare() {
  const level = run.level, runLength = level.length;
  land.children.forEach((o) => {
    if (o.userData.dynamic) o.geometry.dispose();
  });
  land.clear();
  crystalTips.length = 0;
  collectibles.clear();
  shadow.geometry = level.id === 'lake' ? iceShadow : snowShadow;
  starShade.geometry = level.id === 'lake' ? iceShadow : snowStarShade;
  terrain();
  if (level.id === 'lake' || level.id === 'aurora') polarTrail(level);
  else forest(level);
  onTrail(land, 'gate', runLength, 0, 1.128, -Math.atan(tangent(runLength))).userData.banner = true;
  for (let side of [-1, 1]) onTrail(land, 'man', runLength - 1.6, side * 4.85, 1.14, -side * 0.82);

  for (const star of run.stars) {
    const d = star.distance,
      x = star.lane * laneWidth;
    star.mesh = onTrail(collectibles, bonusModels[star.kind], d, x, pickupScale(star));
    star.shadow = onTrail(collectibles, starShade, d, x);
    star.shadow.position.y = 0.018;
    if (star.raised) onTrail(land, rampModel, d - 3.1, x, 1, -Math.atan(tangent(d - 3.1)));
  }
  lighting(stage);
}

let lastTrack = -1,
  trailIndex = 0,
  trailPos = null;
const trackGeometry = new T.BoxGeometry(1, 1, 1);
for (let i = 0; i < 60; i++) make(tracks, trackGeometry, 0xa9d2f3, 0, 0, 0, 0.098, 0.014, 0.3).visible = false;
const powderR = seeded(10);
const powder = Array.from({ length: 64 }, () => ({
  o: make(puffs, dotG, white),
  seed: powderR(),
  vx: 0,
  vy: 0,
  life: 0
}));
function powderTick(dt) {
  const { travel, offset, lift, lean, bounce } = run;
  const speed = run.level.speed;
  const x = pathX(travel) + offset;
  if (travel - lastTrack > 0.39) {
    if (trailPos && lift < 0.075) {
      let dx = x - trailPos.x,
        dz = travel - trailPos.d;
      for (let s of [-1, 1]) {
        let m = tracks.children[trailIndex++ % 60];
        m.visible = true;
        m.position.set(x - dx / 2 + s * 0.285, 0.017, -travel + dz / 2);
        m.rotation.y = -Math.atan2(dx, dz);
        m.scale.z = Math.hypot(dx, dz) + 0.068;
      }
    }
    lastTrack = travel;
    trailPos = lift < 0.075 ? { x, d: travel } : null;
  }
  powder.forEach((p, i) => {
    p.life -= dt;
    if (p.life <= 0 && lift < 0.085 && speed > 0) {
      let s = i % 2 ? 1 : -1;
      p.o.position.set(x + 0.29 * s, 0.061, -travel + 0.762);
      p.life = 0.191 + p.seed * 0.358;
      p.vx = s * (0.25 + Math.random() * 1.447) - lean * 2;
      p.vy = 0.23 + Math.random() * (1.71 + bounce * 2 + abs(lean) * 0.641);
    }
    p.o.visible = p.life > 0;
    if (p.o.visible) {
      p.o.position.x += p.vx * dt;
      p.o.position.y = max(0.048, p.o.position.y + p.vy * dt);
      p.vy -= 6.9 * dt;
      p.o.scale.setScalar((0.024 + 0.103 * p.seed) * clamp(p.life * 4));
    }
  });
}
function worldPose() {
  const { travel, offset, lift, lean, bounce } = run;
  const forward = tangent(travel),
    angle = Math.atan(forward);
  const cx = pathX(travel),
    pitch = tall ? 0.273 : 0.234;
  let fov = tall ? clamp(54 + (1 - W / H) * 26, 56, 74) : 53;
  const dist = tall ? 9.14 : 9.48,
    camH = tall ? 5.64 : 5.31;
  const ahead = (pathX(travel + 8) - pathX(travel - 3)) / 11;
  const camYaw = -Math.atan(ahead) * 0.8;
  setCam(
    fov,
    cx + offset * (tall ? 0.759 : 0.417) + dist * sin(camYaw),
    camH + 0.25 * lift,
    -travel + dist * cos(camYaw),
    pitch,
    camYaw
  );
  girl.root.position.set(cx + offset, lift + 0.024, -travel);
  girl.root.scale.setScalar(1);
  girl.root.rotation.set(lift * 0.054, PI - angle - 0.462 * lean, -0.047 * lean);
  girl.pose(time, lift / 1.948, lean, bounce, false, run.trick, run.hop / jumpDuration);
  rainbowTrail.update(cx + offset);
  magneticField(cx + offset);
  shadow.position.set(cx + offset, 0.031, -travel);
  shadow.scale.set(1.05 - 0.142 * lift, 1, 1.32 - 0.174 * lift);
  land.children.forEach((o) => {
    let d = o.userData.d;
    o.visible =
      d === undefined ||
      (d - travel < (renderer ? 83 : 54) && d - travel > (o.userData.banner ? -1.35 : -6.7));
  });
  for (let s of run.stars) {
    let dz = s.distance - travel;
    s.mesh.visible = s.shadow.visible = !s.got && dz >= -2 && dz < 73;
    if (!s.mesh.visible) continue;
    const special = s.kind !== 'star';
    s.mesh.rotation.set(
      -0.14,
      sin(time * 3 + s.distance) * (special ? 0.31 : 0.584) + camYaw,
      0.171 * sin(time * 2.71 + s.distance)
    );
    s.mesh.position.y = (s.raised ? 3.11 : special ? 1.38 : 1.04) + sin(time * 2.95 + s.distance) * 0.159;
    if (!special && dz < pullRange) pullStar(s, dz);
  }
}

function initCourse() {
  prepare();
  lastTrack = -1;
  trailPos = null;
  tracks.children.forEach((o) => (o.visible = false));
  powder.forEach((p) => {
    p.life = 0;
    p.o.visible = false;
  });
  cover.visible = false;
  shadow.visible = course.visible = land.visible = true;
  backdrop(sky, stage, false);
  worldPose();
}
