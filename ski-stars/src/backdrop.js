'use strict';

function backdrop(can, level, home) {
  const night = level === 2,
    evening = level === 1;
  let g = can.getContext('2d'),
    w = can.width,
    h = can.height,
    r = seeded(evening ? 47 : 19),
    ir = tall && home;
  let horizon = home ? (ir ? 0.52 : 0.439) : 0.29,
    base = h * horizon;
  function gradient(y, end, colors) {
    let p = g.createLinearGradient(0, y, 0, end);
    colors.forEach((c, i) => p.addColorStop(i / (colors.length - 1), c));
    return p;
  }
  function path(a, c) {
    g.fillStyle = c;
    g.beginPath();
    for (let [x, y] of a) g.lineTo(x, y);
    g.closePath();
    g.fill();
  }
  function ellipse(x, y, s, k, c) {
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(x, y, s, k, 0, 0, TAU);
    g.fill();
  }
  const skyColors = night
    ? ['#171248', '#2c398e', '#6057cc', '#9a8dfb']
    : evening
      ? ['#705aca', '#e097de', '#ffb18e', '#ffeeb3']
      : ['#209cf3', '#52caff', '#87e1ff', '#ebffff'];
  if (can === sky) {
    document.querySelector('meta[name="theme-color"]').content = skyColors[0];
    document.documentElement.style.backgroundColor = skyColors[0];
    document.body.style.backgroundColor = skyColors[0];
  }
  g.fillStyle = gradient(0, base, skyColors);
  g.fillRect(0, 0, w, h);
  if (night) {
    const rng = seeded(71);
    g.save();
    g.globalCompositeOperation = 'screen';
    for (let j = 0; j < 2; j++)
      for (let a = 0; a < w; a += 2) {
        const u = a / w,
          edge = base * (0.24 + j * 0.16 + 0.12 * cos(9 * u + 1.4 * j) + 0.046 * sin(18 * u + 2 * j));
        const fade = edge - base * (0.33 + 0.21 * abs(cos(8 * u)) + 0.04 * rng());
        g.globalAlpha = 0.55 + 0.3 * sin(13 * u + j) + rng() * 0.13;
        g.fillStyle = gradient(
          fade,
          edge,
          j
            ? ['#45ffdc00', '#37e5cc25', '#4bffc57e', '#05edcf00']
            : ['#ae5dfc00', '#ae5dfc22', '#bb72ff96', '#d366ff00']
        );
        g.fillRect(a, fade, 2, edge - fade);
      }
    for (let i = 0; i < 115; i++) {
      let size = (0.002 + 0.004 * rng()) * base;
      g.globalAlpha = 0.5 + 0.5 * rng();
      ellipse(rng() * w, rng() * 0.83 * base, size, size, '#edfaff');
    }
    g.restore();
  }
  let x = w * (night ? (home ? 0.52 : 0.608) : evening ? 0.7 : 0.56),
    y = base * (night ? (home ? 0.303 : 0.414) : 0.51),
    rad = base * (night ? 0.342 : 0.68);
  let sun = g.createRadialGradient(x, y, 0, x, y, rad);
  sun.addColorStop(0, evening ? '#fff5ab' : '#fffbd897');
  sun.addColorStop(1, '#ffffdd00');
  g.fillStyle = sun;
  g.fillRect(0, 0, w, h);
  if (evening) ellipse(x, y, base * 0.195, base * 0.195, '#fffada');
  if (night) {
    let R = base * 0.128;
    ellipse(x, y, R, R, '#fffbee');
    for (const [a, b, size] of [
      [-0.43, 0.26, 0.23],
      [-0.05, 0.53, 0.105],
      [0.32, -0.418, 0.149]
    ])
      ellipse(x + a * R, y + b * R, R * size, R * size, '#ebeaff');
  }
  for (let n = 0; n < (night ? 0 : 10); n++) {
    let a = (n / 9 + r() * 0.08 - 0.055) * w,
      b = (0.22 + r() * 0.51) * base,
      s = base * (0.058 + r() * 0.093);
    g.save();
    g.globalAlpha = 0.6 + r() * 0.38;
    let tint = evening ? '#ffdddd' : '#f3ffff';
    ellipse(a, b, s * 2.35, s * 0.28, tint);
    ellipse(a + s * 0.3, b - s * 0.32, s * 1.03, s * 0.76, tint);
    ellipse(a - s * 0.82, b - s * 0.16, s * 0.8, s * 0.52, tint);
    ellipse(a + s * 1.25, b - s * 0.12, s * 0.63, s * 0.44, tint);
    ellipse(a + s * 2.42, b + s * 0.4, s * 0.51, s * 0.063, tint);
    g.restore();
  }
  // successive mountain ranges
  let palette = night
    ? ['#5256a2', '#414696', '#808bde', '#becaff', '#373e91', '#2b327b']
    : evening
      ? ['#d7a4da', '#b686cb', '#ffe1ec', '#fffbec', '#816fb8', '#695aa3', '#ffbeca']
      : ['#9bdbff', '#60b6f2', '#c6eeff', '#fff', '#5ba8e4', '#438dcf', '#c4e8ff'];
  for (let layer = 0; layer <= 1; layer++) {
    let unit = min(base * 1.03, w * 0.65);
    for (let px = -unit * 0.24; px < w + unit * 0.25;) {
      let u = unit * (0.26 + r() * 0.48) * (layer ? 0.83 : 1) * (night ? 0.79 : 1);
      let a = px,
        b = base - u * (layer ? 0.66 : 0.83),
        p = (i, j) => [a + u * i, b + u * j];
      path(
        [
          p(-1.28, 1),
          p(-0.58, 0.4),
          p(-0.42, 0.34),
          p(-0.09, 0.017),
          p(0.01, 0),
          p(0.47, 0.415),
          p(0.561, 0.414),
          p(1.37, 1)
        ],
        palette[layer ? 4 : 0]
      );
      path(
        [
          p(0.01, 0),
          p(0.47, 0.415),
          p(0.561, 0.414),
          p(1.37, 1),
          p(0.13, 1),
          p(-0.086, 0.57),
          p(0.05, 0.301)
        ],
        palette[layer ? 5 : 1]
      );
      path(
        [
          p(-0.68, 0.48),
          p(-0.58, 0.4),
          p(-0.42, 0.34),
          p(-0.09, 0.017),
          p(0.01, 0),
          p(0.31, 0.292),
          p(0.135, 0.26),
          p(0.095, 0.198),
          p(-0.041, 0.41),
          p(-0.061, 0.235),
          p(-0.354, 0.52),
          p(-0.322, 0.368),
          p(-0.45, 0.447),
          p(-0.46, 0.395)
        ],
        palette[3]
      );
      path(
        [
          p(0.01, 0),
          p(0.47, 0.415),
          p(0.561, 0.414),
          p(0.78, 0.576),
          p(0.5, 0.498),
          p(0.355, 0.386),
          p(0.26, 0.372),
          p(0.095, 0.198),
          p(-0.041, 0.41),
          p(0.047, 0.14)
        ],
        palette[2]
      );
      path([p(-0.354, 0.52), p(-0.061, 0.235), p(-0.041, 0.41), p(-0.095, 0.348)], palette[2]);
      px += unit * (0.337 + r() * 0.443);
    }
  }
  for (let i = 0; i < 2; i++) {
    const col = night
      ? ['#313a8d', '#242c72'][i]
      : evening
        ? ['#a790d4', '#8478bd'][i]
        : ['#93d1ef', '#71bade'][i];
    const ridge = (x) =>
      base * (0.883 + i * 0.09 + 0.044 * sin((x * 0.016) / D + 1.5 * i) + 0.052 * cos((x * 0.021) / D + 5));
    g.fillStyle = col;
    for (let a = 0; a < w; a += max(1, base / 78)) {
      const b = ridge(a),
        s = base * (0.023 + 0.085 * r());
      g.fillRect(a, b, base * 0.017, base * 0.28);
      path(
        [
          [a - s * 0.21, b + 3],
          [a, b - s],
          [a + s * 0.21, b + 3]
        ],
        col
      );
    }
  }
  g.fillStyle = gradient(base * 0.65, base * 1.04, [
    '#e2f8ff00',
    night ? '#6888eb9e' : evening ? '#ffdedab0' : '#d7f4ffae'
  ]);
  g.fillRect(0, base * 0.65, w, base * 0.7);
}
