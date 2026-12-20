'use strict';

const reducedSkyMotion = matchMedia('(prefers-reduced-motion: reduce)');
let animateSky;

function skyGradient(g, y, end, colors) {
  const gradient = g.createLinearGradient(0, y, 0, end);
  colors.forEach((c, i) => gradient.addColorStop(i / (colors.length - 1), c));
  return gradient;
}

function backdrop(can, level, home) {
  const valley = level === 3, aurora = level === 5;
  const night = level === 2 || aurora, evening = level === 1;
  const g = can.getContext('2d'), w = can.width, h = can.height;
  const base = h * (home ? (tall ? 0.52 : 0.439) : 0.29);
  const r = seeded(evening ? 47 : 19);
  const skyColors = [
    ['#209cf3', '#52caff', '#87e1ff', '#ebffff'],
    ['#705aca', '#e097de', '#ffb18e', '#ffeeb3'],
    ['#171248', '#2c398e', '#6057cc', '#9a8dfb'],
    ['#f35870', '#ff9556', '#ffd46d', '#fff4bd'],
    ['#137bdc', '#21c2ef', '#96fbff', '#e7fcff'],
    ['#100932', '#152669', '#1d719a', '#88ffe1']
  ][level];
  if (can === sky) {
    document.querySelector('meta[name="theme-color"]').content = skyColors[0];
    document.documentElement.style.backgroundColor = skyColors[0];
    document.body.style.backgroundColor = skyColors[0];
    animateSky = null;
  }
  g.fillStyle = skyColors[3];
  g.fillRect(0, 0, w, h);
  const skyFill = skyGradient(g, 0, base, skyColors);
  const x = w * (night ? (home ? 0.52 : 0.608) : evening ? 0.7 : 0.56),
    y = base * (night ? (home ? 0.303 : 0.414) : valley ? 0.455 : 0.51),
    rad = base * (night ? 0.342 : 0.68);
  const sun = g.createRadialGradient(x, y, 0, x, y, rad);
  sun.addColorStop(0, evening || valley ? '#fff5ab' : aurora ? '#52ffcb70' : '#fffbd897');
  sun.addColorStop(1, '#ffffdd00');
  const lights = night && northernLights(w, base, aurora);
  const clouds = Array.from({ length: night ? 0 : 10 }, (_, n) => ({
    x: (n / 9 + r() * 0.08 - 0.055) * w,
    y: (0.22 + r() * 0.51) * base,
    size: base * (0.058 + r() * 0.093),
    alpha: 0.6 + r() * 0.38
  }));

  function paintAir(t, turn) {
    g.fillStyle = skyFill;
    g.fillRect(0, 0, w, base * 1.35);
    if (lights) lights(g, t);
    g.fillStyle = sun;
    g.fillRect(0, 0, w, base + 1);
    if (evening || valley) ellipse(x, y, base * 0.195, base * 0.195, '#fffada');
    if (level === 2) {
      const R = base * 0.128;
      ellipse(x, y, R, R, '#fffbee');
      for (const [a, b, size] of [
        [-0.43, 0.26, 0.23],
        [-0.05, 0.53, 0.105],
        [0.32, -0.418, 0.149]
      ])
        ellipse(x + a * R, y + b * R, R * size, R * size, '#ebeaff');
    }
    // On the slope, let the clouds and peaks pass in front of the balloons.
    if (valley && !home) distantBalloons(g, w, base, t, turn);
    const tint = evening ? '#ffdddd' : valley ? '#fff2bd' : '#f3ffff';
    for (const cloud of clouds) {
      const { size: s, y: b } = cloud;
      const span = w + 6 * s;
      const a = (cloud.x + span + 3 * s + t * s * 0.087 + turn * 0.54) % span - 3 * s;
      g.globalAlpha = cloud.alpha;
      ellipse(a, b, s * 2.35, s * 0.28, tint);
      ellipse(a + s * 0.3, b - s * 0.32, s * 1.03, s * 0.76, tint);
      ellipse(a - s * 0.82, b - s * 0.16, s * 0.8, s * 0.52, tint);
      ellipse(a + s * 1.25, b - s * 0.12, s * 0.63, s * 0.44, tint);
      ellipse(a + s * 2.42, b + s * 0.4, s * 0.51, s * 0.063, tint);
    }
    g.globalAlpha = 1;
  }
  function ellipse(x, y, s, k, c) {
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(x, y, s, k, 0, 0, TAU);
    g.fill();
  }

  // The cover and level cards only need a still picture.
  if (can !== sky || (home && mode !== 'finish')) {
    paintAir(0, 0);
    mountains(g, w, base, level, r);
    if (valley) coverBalloons(g, w, base, 0, w > h, true);
    return;
  }

  // Cache only the strip containing the mountains and forest. The extra width
  // lets the distant peaks slip sideways a little on turns.
  const pad = home ? 0 : Math.ceil(min(base * 0.11, w * 0.036));
  const top = Math.floor(base * 0.34);
  const ridge = document.createElement('canvas');
  ridge.width = w + 2 * pad;
  ridge.height = Math.ceil(base * 1.35) - top;
  const land = ridge.getContext('2d');
  land.translate(0, -top);
  mountains(land, ridge.width, base, level, r);
  let frame = -1;
  animateSky = () => {
    const t = reducedSkyMotion.matches ? 0 : run.age + won;
    const tick = Math.floor(t * 30);
    if (frame === tick) return;
    frame = tick;
    const turn = pad * sin(camera.rotation.y) * min(1, t);
    paintAir(t, turn);
    g.drawImage(ridge, turn - pad, top);
    if (valley && home) coverBalloons(g, w, base, t, w > h, false);
  };
  animateSky();
}

function mountains(g, w, base, level, r) {
  const night = level === 2 || level === 5, valley = level === 3, evening = level === 1;
  function path(a, c) {
    g.fillStyle = c;
    g.beginPath();
    for (let [x, y] of a) g.lineTo(x, y);
    g.closePath();
    g.fill();
  }
  // successive mountain ranges
  const palette = [
    ['#9bdbff', '#60b6f2', '#c6eeff', '#fff', '#5ba8e4', '#438dcf'],
    ['#d7a4da', '#b686cb', '#ffe1ec', '#fffbec', '#816fb8', '#695aa3'],
    ['#5256a2', '#414696', '#808bde', '#becaff', '#373e91', '#2b327b'],
    ['#fa9b7e', '#cc6193', '#ffbc9b', '#fff1c8', '#b55a87', '#974984'],
    ['#72d6ec', '#329ed4', '#96eeff', '#f7ffff', '#4fa6e2', '#3a8fc8'],
    ['#2d8ab1', '#344590', '#538ad8', '#9ff2ff', '#3a5ab6', '#303383']
  ][level];
  for (let layer = 0; layer <= 1; layer++) {
    let unit = min(base * 1.03, w * 0.65);
    for (let px = -unit * 0.24; px < w + unit * 0.25;) {
      let u = unit * (0.26 + r() * 0.48) * (layer ? 0.83 : 1) * (night || valley ? 0.79 : 1);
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
    const col = valley ? ['#ec9379', '#c76b78'][i] : night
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
  g.fillStyle = skyGradient(g, base * 0.65, base * 1.04, [
    '#e2f8ff00',
    night ? '#6888eb9e' : evening || valley ? '#ffdedab0' : '#d7f4ffae'
  ]);
  g.fillRect(0, base * 0.65, w, base * 0.7);
}

// Grow two curtains of light from a bright lower rim. Each thin ray follows
// its neighbours, with small folds travelling along the much slower waves.
function northernLights(w, base, polar) {
  const veil = document.createElement('canvas');
  veil.width = min(560, w);
  veil.height = min(180, Math.ceil(base * 0.84));
  const g = veil.getContext('2d');
  const colors = [
    ['#3c0aff00', '#6038fb3a', '#b841ff96', '#ff65f9f8', '#d03efc70', '#c711fe00'],
    ['#5d51ff00', '#0963ed38', '#00ebbc99', '#43ffaeff', '#00ff956f', '#0aff7c00']
  ].map((palette) => {
    const light = g.createLinearGradient(0, 0, 0, 1);
    [0, 0.38, 0.714, 0.833, 0.922, 1].forEach((stop, i) => light.addColorStop(stop, palette[i]));
    return light;
  });
  const random = seeded(71);
  const stars = Array.from({ length: 115 }, () => ({
    x: random() * w, y: random() * base * 0.83, size: (0.002 + 0.004 * random()) * base,
    phase: random() * TAU
  }));
  const scale = veil.height / 0.84;
  return (sky, t) => {
    g.resetTransform();
    g.clearRect(0, 0, veil.width, veil.height);
    g.globalCompositeOperation = 'lighter';
    for (let j = 0; j < 2; j++) {
      g.fillStyle = colors[j];
      for (let a = 0; a < veil.width; a++) {
        const u = a / veil.width;
        const phase = u * 8.3 + j * 2.67 - t * (j ? 0.248 : 0.183);
        const fold = phase + 0.58 * sin(phase * 2.01 + t * 0.44);
        const wave = 0.139 * cos(fold) + 0.041 * sin(phase * 2.37 - t * 0.31);
        const edge = polar ? 0.392 + j * 0.154 + wave : 0.23 + j * 0.12 + wave * 0.67;
        const beam = 0.59 + 0.122 * sin(phase + t * 0.51) + 0.04 * sin(fold * 4.6);
        const rays = 0.05 * sin(137 * phase + t * 26) + 0.04 * cos(29 * fold + t * 2);
        const glow = 0.66 + 0.2 * sin(phase * 1.64 + t * 0.63) + 0.05 * sin(fold * 7.3);
        g.globalAlpha = (polar ? 1 : 0.43) * (glow + rays);
        g.setTransform(1, 0, 0, beam * scale, a, (edge - beam) * scale);
        g.fillRect(0, 0, 1, 1);
      }
    }
    sky.save();
    sky.globalCompositeOperation = 'screen';
    sky.drawImage(veil, 0, 0, w, base * 0.84);
    sky.fillStyle = '#e3faff';
    for (const { x, y, size, phase } of stars) {
      sky.globalAlpha = 0.62 + 0.35 * sin(phase + t * 1.31);
      sky.beginPath();
      sky.arc(x, y, size, 0, TAU);
      sky.fill();
    }
    if (polar) shootingStar(sky, w, base, t);
    sky.restore();
  };
}

function shootingStar(g, w, base, t) {
  const u = t % 4.7;
  if (u >= 1.22) return;
  const side = Math.floor(t / 4.7) % 2 ? 1 : -1;
  const x = w * (0.5 + side * (0.37 - 0.25 * u)), y = base * (0.026 + 0.39 * u);
  const dx = side * w * 0.105, dy = -base * 0.166;
  const streak = g.createLinearGradient(x, y, x + dx, y + dy);
  streak.addColorStop(0, '#fff');
  streak.addColorStop(1, '#bdeeff00');
  g.globalAlpha = sin(u / 1.22 * PI);
  g.fillStyle = streak;
  g.beginPath();
  g.moveTo(x, y + base * 0.008);
  g.lineTo(x + dx, y + dy);
  g.lineTo(x, y - base * 0.008);
  g.fill();
  const r = base * 0.065;
  const glow = g.createRadialGradient(x, y, 0, x, y, r);
  glow.addColorStop(0, '#fff');
  glow.addColorStop(0.25, '#8ee2ff92');
  glow.addColorStop(1, '#79e9ff00');
  g.fillStyle = glow;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}

function distantBalloons(g, w, base, t, turn) {
  const scale = min(base, w * 0.33);
  const wind = w * 0.0014 * t + 0.32 * turn;
  const y = max(base * 0.41, tall ? 78 * D : 0);
  g.save();
  g.globalAlpha = 0.68;
  balloon(g, (tall ? 0.277 : 0.218) * w + wind, y + base * 0.03 * sin(t * 0.23), scale * 0.073,
    '#cd6473', '#ffcf91', 0.027 * sin(t * 0.39), 0);
  balloon(g, 0.76 * w + wind * 0.76, y + base * (0.07 + 0.024 * cos(t * 0.19)), scale * 0.053,
    '#9770ac', '#ffe1c1', 0.024 * cos(t * 0.34), 0);
  g.restore();
}

function coverBalloons(g, w, base, t, wide, preview) {
  const scale = min(base, w * 0.33);
  const low = !wide && base < 280 * D;
  function drift(x, y, size, speed, phase, dark, light) {
    const breeze = t * speed + phase;
    const dx = w * 0.016 * sin(breeze);
    const dy = base * (0.064 * sin(breeze * 2.28) + 0.018 * sin(t * 0.82 + phase));
    const tilt = 0.064 * sin(breeze * 2.7 + 1.3) + 0.018 * sin(t * 1.68);
    const flame = pow(max(0, cos(breeze * 2.28 + 1.2)), 6);
    balloon(g, x * w + dx, y * base + dy, scale * size, dark, light, tilt, flame);
  }
  if (wide) drift(0.39, max(0.484, 42 * D / base + 0.15), 0.067, 0.137, 2.73, '#079fa9', '#fcfff3');
  // The thumbnail has tall spruces framing both sides of the sky.
  const left = preview ? 0.286 : wide ? 0.242 : 0.256;
  drift(preview ? 0.75 : 0.777, wide ? 0.35 : low ? 0.555 : 0.432, 0.118, 0.167, 0.45, '#7052dd', '#72ebff');
  drift(left, wide ? 0.359 : low ? 0.6 : 0.456, 0.151, 0.195, 0.07, '#ee244f', '#ffce32');
}

function balloon(g, x, y, r, dark, light, tilt, flame) {
  g.save();
  g.translate(x, y);
  g.scale(r, r);
  g.rotate(tilt);
  const sunward = x < g.canvas.width / 2 ? 1 : -1;
  const shade = g.createRadialGradient(0.48 * sunward, -0.6, 0, 0.36 * sunward, -0.48, 1.65);
  shade.addColorStop(0, '#fff5e0bb');
  shade.addColorStop(0.35, '#ffebd100');
  shade.addColorStop(1, '#842451a1');
  for (const [w, tint] of [[1.31, dark], [1.01, light], [0.52, dark], [1.31, shade]]) {
    g.fillStyle = tint;
    g.beginPath();
    g.moveTo(0, -1.02);
    g.bezierCurveTo(-w, -1.02, -w, 0.35, -0.22 * w, 1.16);
    g.lineTo(0.22 * w, 1.16);
    g.bezierCurveTo(w, 0.35, w, -1.02, 0, -1.02);
    g.fill();
  }
  // Thin sunlit seams follow the curve of the fabric.
  g.lineWidth = 0.028;
  g.strokeStyle = '#fff5b480';
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(s * 0.15, 0.99);
    g.bezierCurveTo(s * 0.52, 0.05, s * 0.44, -0.84, 0, -1.01);
    g.stroke();
  }
  g.translate(0, 1.12);
  g.rotate(-tilt * 1.35);
  g.fillStyle = '#793349';
  g.fillRect(-0.246, 0, 0.492, 0.09);
  for (const s of [-1, 1]) g.fillRect(s * 0.168 - 0.021, 0, 0.042, 0.36);
  g.fillRect(-0.23, 0.33, 0.46, 0.3);
  g.fillStyle = '#ffae48';
  g.fillRect(-0.26, 0.33, 0.52, 0.085);
  if (flame > 0.01) {
    const glow = g.createRadialGradient(0, 0.11, 0, 0, 0.03, 0.7);
    glow.addColorStop(0, '#fffac2');
    glow.addColorStop(0.26, '#ffb431dc');
    glow.addColorStop(1, '#ff761500');
    g.globalAlpha = flame;
    g.fillStyle = glow;
    g.fillRect(-0.7, -0.7, 1.4, 1.4);
  }
  g.restore();
}

function trailWeather() {
  const id = run.level.id;
  if (id !== 'lake' && id !== 'aurora') return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const point = v();
  function glint(r, tint) {
    if (abs(point.x) > 1 || abs(point.y) > 1) return;
    const x = (1 + point.x) * W / 2, y = (1 - point.y) * H / 2;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(r, r);
    if (tint) {
      const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 4);
      glow.addColorStop(0, tint + 'aa');
      glow.addColorStop(1, tint + '00');
      ctx.fillStyle = glow;
      ctx.fillRect(-4, -4, 8, 8);
    }
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    for (let k = 0; k < 4; k++) {
      ctx.lineTo(1, 0);
      ctx.quadraticCurveTo(0.042, 0.042, 0, 1);
      ctx.rotate(PI / 2);
    }
    ctx.fill();
    ctx.restore();
  }
  const { travel, age } = run;
  if (id === 'lake') {
    for (let d = Math.floor(travel) - 2; d < travel + 30; d++) {
      const pulse = sin(4.3 * age + d * 1.9);
      if (pulse < 0.1) continue;
      const x = (d % 2 ? 1 : -1) * (3.26 + 1.38 * sin(d * 7.72));
      point.set(pathX(d) + x, 0.028, -d).project(camera);
      if (abs(point.x) > 0.29 || point.y > -0.1)
        glint(pulse * H * 0.18 / (13 + d - travel));
    }
  } else {
    for (const { tip, d, color } of crystalTips) {
      if (d < travel - 3 || d > travel + 36) continue;
      point.copy(tip).project(camera);
      glint((0.79 + 0.21 * cos(3 * age + tip.x)) * H * 0.25 / (10 + d - travel),
        color === 'crystals' ? '#16ffcc' : '#f869ff');
    }
  }
  ctx.restore();
}
