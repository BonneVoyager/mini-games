'use strict';

const models = (() => {
  function fir(seed) {
    let p = group(),
      r = seeded(seed);
    shade(p, 0.36, 0.25, 2.1, 1.56);
    cyl(p, 0x844938, 0, 0.62, 0, 0.239, 1.25);
    for (let i = 0; i < 3; i++) {
      let y = 0.46 + i * 1.035,
        sz = 1.44 - i * 0.286;
      for (let snow = 0; snow < 2; snow++) {
        const k = 16,
          base = y + 0.223 * snow,
          verts = [],
          colors = [],
          ix = [];
        for (let [j, [radius, h]] of [
          [0.11, -0.19],
          [0.94, -0.149],
          [1, 0],
          [0.965, 0.185],
          [0.5, 0.9],
          [0.16, 1.46],
          [0.05, 1.552]
        ].entries()) {
          for (let n = 0; n < k; n++) {
            let a = (n * TAU) / k + i * 3,
              rr = sz * radius * (1 + r() * 0.07),
              height =
                base + h * (1 + 0.13 * i) + (j > 0 && j < 4 ? 0.074 * cos(5 * a) + 0.055 * sin(3 * a) : 0);
            verts.push(rr * cos(a), height, rr * sin(a));
            const c = snow
              ? [0x83aadc, 0xb0ccf2, 0xd4eaff, 0xf4fbff, 0xfbffff, 0xffffff, 0xffffff][j]
              : [0x075065, 0x046369, 0x00877d, 0x149481, 0x0b947d, 0x30a686, 0x008071][j];
            colors.push(...new T.Color(c).toArray());
            if (j) {
              let b = (j - 1) * k + n,
                d = (j - 1) * k + ((n + 1) % k);
              ix.push(b, b + k, d, d, b + k, d + k);
            }
          }
        }
        make(p, surface(verts, ix, colors), null);
        if (snow) lump(p, white, 0, base + 1.49 * (1 + 0.13 * i), 0, 0.152, 0.156, 0.154);
      }
    }
    return bake(p);
  }
  function cabin(accent) {
    let p = group(),
      wood = 0xb55732,
      trim = 0x6a2a27,
      w = 4.7;
    shade(p, 0, 0, 4.4, 3.8, 0.012, 0x89abdb);
    box(p, wood, 0, 1.35, 0, w, 2.7, 3.92);
    for (let i = 0; i < 7; i++)
      box(p, i % 2 ? 0xc76636 : 0xd77942, 0, 0.2 + i * 0.38, 0, w + 0.12, 0.356, 4.06);
    make(
      p,
      poly(
        [
          [-2.35, 0],
          [0, 1.82],
          [2.35, 0]
        ],
        4.03,
        0.01
      ),
      0xe4864c,
      0,
      2.633,
      0
    );
    for (let s of [-1, 1]) {
      for (let z of [-1.94, 1.94]) box(p, trim, s * 2.246, 1.365, z, 0.341, 2.73, 0.311);
      let o = group(p, s * 1.446, 3.54, 0);
      o.rotation.z = -s * 0.618;
      box(o, trim, 0, 0, 0, 3.731, 0.374, 5.08);
      box(o, accent, 0, 0.126, 0, 3.764, 0.15, 5.128);
      box(o, 0xf6fdff, 0, 0.36, 0, 3.85, 0.405, 5.22);
      for (let zz = -2.36; zz < 2.61; zz += 0.575) lump(o, white, 1.84 * s, 0.271, zz, 0.258, 0.302, 0.366);
      for (let q = -1.52; q < 1.92; q += 0.436) lump(o, white, q, 0.33, 2.5, 0.371, 0.244, 0.25);
      for (let j = 0; j < 2; j++) {
        let f = j ? group(p, s * 2.43, 1.47, 0) : group(p, s * 1.436, 1.47, 2.06);
        if (j) f.rotation.y = (s * PI) / 2;
        box(f, trim, 0, 0, 0, 1.03, 1.168, 0.14);
        box(f, 0xffdb66, 0, 0, 0.082, 0.823, 0.942, 0.111);
        box(f, trim, 0, 0, 0.152, 0.073, 1, 0.05);
        box(f, trim, 0, 0, 0.152, 0.864, 0.064, 0.05);
        box(f, accent, 0, -0.565, 0.068, 1.19, 0.165, 0.31);
        lump(f, white, 0, -0.512, 0.178, 0.59, 0.109, 0.137);
        for (let k of [-1, 1]) box(f, accent, k * 0.649, 0, 0.046, 0.255, 1.05, 0.142);
      }
    }
    box(p, trim, 0, 1.036, 2.051, 1.19, 2.206, 0.201);
    box(p, accent, 0, 1.02, 2.187, 0.934, 2.064, 0.102);
    ball(p, lemon, 0.32, 0.94, 2.278, 0.08);
    box(p, white, 0, 0.096, 2.433, 1.762, 0.211, 0.654);
    cyl(p, trim, 0, 3.094, 2.059, 0.417, 0.135).rotation.x = PI / 2;
    cyl(p, 0xffcf3c, 0, 3.094, 2.141, 0.307, 0.083).rotation.x = PI / 2;
    box(p, trim, 0, 3.094, 2.201, 0.623, 0.075, 0.05);
    box(p, trim, 0, 3.094, 2.201, 0.075, 0.623, 0.05);
    box(p, 0x98422e, 1.42, 4, -0.79, 0.672, 1.98, 0.624);
    box(p, trim, 1.42, 4.945, -0.79, 0.85, 0.247, 0.846);
    box(p, white, 1.42, 5.111, -0.79, 0.914, 0.126, 0.896);
    return bake(p);
  }
  function snowman() {
    let o = group();
    shade(o, 0, 0, 1, 0.7);
    lump(o, 0xe3f6ff, 0, 0.515, 0, 0.663, 0.704, 0.631);
    ball(o, white, 0, 1.368, 0, 0.519);
    for (let s of [-1, 1]) {
      lump(o, navy, s * 0.18, 1.435, 0.468, 0.055);
      lump(o, 0xff9990, s * 0.278, 1.305, 0.419, 0.072, 0.054, 0.03);
      stick(o, 0x652c32, [s * 0.426, 0.81, 0], [s * 0.974, 1.25, 0], 0.04);
      lump(o, pink, s * 0.964, 1.23, 0, 0.136, 0.178, 0.13);
    }
    for (let i = 0; i < 3; i++) lump(o, navy, 0, 0.341 + 0.202 * i, 0.624, 0.061);
    cyl(o, teal, 0, 1.774, 0, 0.491, 0.161);
    lump(o, teal, 0, 1.803, 0, 0.455, 0.338, 0.455);
    lump(o, pink, 0, 2.144, 0, 0.149);
    cyl(o, pink, 0, 1.017, 0, 0.497, 0.2);
    box(o, pink, 0.236, 0.84, 0.547, 0.198, 0.55, 0.13).rotation.z = 0.24;
    make(o, new T.ConeGeometry(0.091, 0.407, 12), 0xff8815, 0, 1.322, 0.63).rotation.x = 1.382;
    return bake(o);
  }
  function fence() {
    let p = group();
    for (let i = 0; i < 4; i++) {
      let z = i * 2.4;
      box(p, 0xa4563e, 0, 0.62, z, 0.216, 1.28, 0.222);
      lump(p, white, 0, 1.269, z, 0.163, 0.098, 0.152);
    }
    for (let y of [0.404, 0.943]) {
      box(p, 0xcc7745, 0, y, 3.6, 0.15, 0.197, 7.372);
      box(p, white, 0, y + 0.105, 3.6, 0.17, 0.061, 7.4);
    }
    return bake(p);
  }
  function bridgeRail() {
    const p = group();
    box(p, 0x7d3929, 0, 0.63, -2, 0.35, 1.56, 0.35);
    box(p, 0xf6be57, 0, 1.21, -2, 0.4, 0.15, 0.4);
    lump(p, white, 0, 1.43, -2, 0.28, 0.14, 0.28);
    for (const y of [0.2, 1.09]) box(p, 0xc06331, 0, y, 0, 0.23, 0.22, 4.1);
    for (const s of [-1, 1])
      box(p, 0x94452c, s * 0.055, 0.65, 0, 0.11, 0.17, 4).rotation.x = s * 0.225;
    box(p, white, 0, 1.23, 0, 0.24, 0.11, 4.08);
    return bake(p);
  }
  function penguin() {
    const p = group();
    shade(p, 0, 0, 0.83, 0.58, 0.012, 0x528ccf, 0x9aeaff);
    lump(p, navy, 0, 0.72, 0, 0.54, 0.68, 0.49);
    lump(p, white, 0, 0.66, 0.19, 0.445, 0.54, 0.392);
    lump(p, navy, 0, 1.31, 0, 0.56, 0.512, 0.537);
    for (const s of [-1, 1]) {
      lump(p, gold, s * 0.248, 0.103, 0.15, 0.214, 0.102, 0.353).rotation.y = s * 0.29;
      lump(p, navy, s * 0.567, 0.892 + s * 0.195, 0, 0.12, 0.431, 0.203).rotation.z = -1.02;
      lump(p, white, s * 0.166, 1.293, 0.26, 0.301, 0.341, 0.312);
      lump(p, navy, s * 0.191, 1.36, 0.548, 0.059, 0.085, 0.051);
      lump(p, white, s * 0.191 - 0.012, 1.391, 0.592, 0.018);
      lump(p, 0xff92a1, s * 0.311, 1.255, 0.529, 0.077, 0.038, 0.022);
      lump(p, pink, s * 0.527, 1.38, 0, 0.111, 0.176, 0.18);
    }
    lump(p, gold, 0, 1.241, 0.589, 0.122, 0.078, 0.126);
    cyl(p, pink, 0, 0.995, 0.024, 0.555, 0.151);
    box(p, pink, -0.216, 0.787, 0.547, 0.185, 0.419, 0.1).rotation.z = -0.21;
    return bake(p);
  }
  function iceArch() {
    const p = group();
    // Both sides of the tunnel are faceted, so they also catch the light overhead.
    const opening = [[-5.3, -1], [-5.4, 3.9], [-4.6, 6.2], [-2.2, 7.26], [0, 7.55],
      [2.4, 7.22], [4.67, 6.1], [5.45, 3.6], [5.3, -1]];
    const outline = [[-8.5, -1], [-8.32, 4.3], [-6.91, 7.4], [-3.83, 8.86], [0, 9.02],
      [4.1, 8.86], [6.8, 7.59], [8.6, 3.98], [8.78, -1]];
    const verts = [], colors = [], ix = [];
    for (const [section, z, tint] of [
      [opening, -1.65, 0x4871cc], [opening, 1.65, 0x4cd4fc],
      [outline, 1.65, 0xd5ffff], [outline, -1.65, 0xa2e9ff]
    ]) {
      for (const [i, [x, y]] of section.entries()) {
        const n = verts.length / 3, prev = n - section.length;
        verts.push(x, y, z);
        colors.push(...new T.Color(tint).multiplyScalar(i % 2 ? 0.83 : 1.09).toArray());
        if (i && prev > 0) ix.push(n, prev, prev - 1, n, prev - 1, n - 1);
      }
    }
    make(p, surface(verts, ix, colors), null);
    for (let i = -4; i <= 4; i++) {
      const drop = 0.68 + 0.31 * sin(i * 1.72);
      make(p, new T.ConeGeometry(0.25, drop, 5), 0x96edff, i, 7.74 - 0.049 * i * i - drop * 0.5, 1.6)
        .rotation.z = PI;
    }
    for (const s of [-1, 1]) {
      lump(p, white, s * 2.45, 9.02, 0, 3.12, 0.491, 2.09);
      lump(p, 0xe9fdff, s * 6.82, 0, 0, 1.93, 1.1, 2.23);
    }
    return bake(p);
  }
  function crystals(hue, tip) {
    const p = group();
    const verts = [], ix = [], colors = [];
    for (const [x, h, radius, tilt] of [[0, 3.04, 0.59, 0.03], [-0.39, 1.91, 0.41, -0.33], [0.47, 1.46, 0.41, 0.425]]) {
      for (const [rise, scale, color] of [[-0.18, 0.84, 0x3645af], [0.72, 1, hue], [1, 0, tip]]) {
        for (let i = 0; i < 6; i++) {
          const angle = TAU * i / 6, n = verts.length / 3;
          verts.push(x + radius * scale * sin(angle) + tilt * rise * h, h * rise, radius * scale * cos(angle));
          colors.push(...new T.Color(color).multiplyScalar(i % 2 ? 1.6 : 1.02).toArray());
          if (rise > 0) {
            const next = i === 5 ? n - 5 : n + 1;
            ix.push(n - 6, next - 6, n);
            if (scale) ix.push(next - 6, next, n);
          }
        }
      }
    }
    make(p, surface(verts, ix, colors), null);
    for (let s of [-1, 1]) lump(p, 0xebfbff, s * 0.57, 0, 0.22, 0.948, 0.358, 0.845);
    return bake(p);
  }
  function gate() {
    let p = group();
    for (let s of [-1, 1]) {
      cyl(p, 0xff3652, s * 5, 2.552, 0, 0.137, 5.107);
      for (let i = 1; i < 7; i++) cyl(p, white, 5 * s, i * 0.735, 0, 0.148, 0.334);
      lump(p, lemon, s * 5, 5.19, 0, 0.233);
    }
    for (let i = 0; i < 24; i++)
      for (let j = 0; j < 3; j++)
        box(p, (i + j) % 2 ? navy : white, -4.79 + i * 0.4166, 3.91 + j * 0.413, 0, 0.419, 0.417, 0.085);
    return bake(p);
  }
  return {
    tree: fir(27),
    spruce: fir(10),
    house: cabin(0xe73c40),
    cottage: cabin(0x0e9ca2),
    man: snowman(),
    fence: fence(),
    bridgeRail: bridgeRail(),
    penguin: penguin(),
    iceArch: iceArch(),
    crystals: crystals(0x20fac9, 0xcaffff),
    amethyst: crystals(0xc456ff, 0xffe6ff),
    gate: gate()
  };
})();
function place(parent, model, x, y, z, size = 1, angle = 0) {
  let o = (models[model] || model).clone();
  o.position.set(x, y, z);
  o.rotation.y = angle;
  o.scale.setScalar(size);
  parent.add(o);
  return o;
}
const cover = group(scene),
  course = group(scene),
  decor = group(cover),
  collectibles = group(course),
  land = group(course);
const shadow = shade(scene, 0, 0, 1.24, 1.31, 0.016, 0x84a8dc, 0xcbdff6);
