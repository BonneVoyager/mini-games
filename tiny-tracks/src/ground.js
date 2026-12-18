'use strict';

// Paint once per board and size. Work in screen-facing tile coordinates so
// light comes from above left and the flowers stay upright on a rotated board.
function railGround(c, level, { left, top, unit, step, pixel, cols, rows, tall }) {
  const snow = level.world === 'snow';
  const autumn = level.world === 'autumn';
  const river = level.tunnels.length > 0;
  const [light, grass, shade, edge] = {
    clover: ['#e1f37f', '#add848', '#7ab036', '#578222'],
    bay: ['#d3ee89', '#96d76a', '#61b453', '#40833e'],
    autumn: river
      ? ['#ecf58f', '#c4d859', '#9cb344', '#63732b']
      : ['#ffee97', '#ebc75e', '#c38835', '#995c25'],
    snow: ['#ffffff', '#deefff', '#b6dafe', '#6aa5d2']
  }[level.world];
  // Keep the small details in the same square after a rotation.
  let seed;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function paint(fill) {
    c.fillStyle = fill;
    c.fill();
  }
  function round(x, y, w, h, r, color) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    paint(color);
  }
  function oval(x, y, w, h, angle, color) {
    c.beginPath();
    c.ellipse(x, y, w, h, angle, 0, Math.PI * 2);
    paint(color);
  }
  function blend(x, y, w, h, ...colors) {
    const g = c.createLinearGradient(x, y, w, h);
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
    return g;
  }
  function bank(x, y, w, h) {
    c.save();
    c.translate(x, y);
    c.shadowBlur = unit * pixel * 0.13;
    c.shadowOffsetY = unit * pixel * 0.073;
    c.shadowColor = snow ? '#25477f77' : '#3b210989';
    round(-0.02, 0.028, w + 0.04, h + 0.055, 0.13, snow ? '#5788aa' : '#8d4e22');
    c.shadowColor = 'transparent';
    round(-0.018, 0.02, w + 0.036, h + 0.048, 0.125, snow ? '#89cbf4' : '#d2873e');
    round(-0.02, -0.02, w + 0.04, h + 0.056, 0.12, edge);
    c.restore();
  }

  function flower(x, y, r) {
    oval(x + 0.005, y + r * 0.3, r, r * 0.76, 0, '#69401e4a');
    for (let n = 0; n < 6; n++) {
      const a = (n * Math.PI) / 3;
      oval(x + Math.cos(a) * r * 0.56, y + Math.sin(a) * r * 0.44, r * 0.48, r * 0.27, a, '#fffdf1');
    }
    oval(x, y, r * 0.36, r * 0.3, 0, '#ffb11a');
  }

  function sprig(x, y, size, bloom) {
    c.save();
    c.translate(x, y);
    c.scale(size, size);
    oval(0, 0.01, 0.087, 0.027, 0, '#613d1322');
    for (let n = -1; n <= 1; n++) {
      const length = 0.082 + rand() * 0.055;
      c.beginPath();
      c.moveTo(-0.013 + n * 0.016, 0);
      c.quadraticCurveTo(-0.023 + n * 0.043, -0.053, n * 0.094, -length);
      c.quadraticCurveTo(0.026 + n * 0.045, -0.068, 0.012 + n * 0.016, 0);
      paint(blend(0, 0, 0, -length, autumn && !river ? '#b96717' : '#4b8c20', '#f5ff81'));
    }
    if (bloom && !autumn) flower(0.012, -0.082, 0.061);
    c.restore();
  }

  function meadow() {
    // Brush marks and a few taller blades around the edges leave the centre
    // of each square quiet for tracks and passengers.
    for (const ink of snow ? ['#6fb3ea29', '#ffffffac'] : ['#56340f19', '#ffffbf56']) {
      c.beginPath();
      for (let k = 0; k < 78; k++) {
        const x = rand(),
          y = rand();
        c.moveTo(x, y);
        c.ellipse(
          x,
          y,
          0.009 + rand() * 0.022,
          0.004 + rand() * 0.008,
          (rand() - 0.5) * 1.85,
          0,
          2 * Math.PI
        );
      }
      paint(ink);
    }
    if (snow) return;
    const corner = rand() < 0.5 ? 0.19 : 0.81;
    const y = rand() < 0.5 ? 0.25 : 0.85;
    sprig(1 - corner, 1.11 - y, 0.45 + rand() * 0.25, false);
    if (autumn && rand() < 0.4) {
      c.save();
      c.translate(corner, y - 0.03);
      c.rotate(rand() * 2 - 1);
      c.scale(0.083, 0.074);
      oval(0, 0.31, 0.85, 0.42, 0, '#89410d45');
      c.beginPath();
      c.moveTo(-0.73, 0);
      for (const [x, v] of [
        [-0.8, -0.65],
        [-0.36, -0.45],
        [0.08, -1],
        [0.2, -0.49],
        [1, 0],
        [0.2, 0.49],
        [0.08, 1],
        [-0.36, 0.45],
        [-0.8, 0.65]
      ])
        c.lineTo(x, v);
      paint(blend(0, -0.9, 0, 0.9, '#ffa435', '#df5321'));
      oval(-0.16, 0, 1.17, 0.06, 0, '#ffce67');
      oval(-0.13, -0.28, 0.46, 0.045, -1.05, '#ffce67');
      oval(-0.13, 0.28, 0.46, 0.045, 1.05, '#ffce67');
      c.restore();
    } else if (rand() < 0.7) sprig(corner, y, 0.72 + rand() * 0.25, rand() < 0.4);
  }

  function lily(x, y, r, angle) {
    oval(x + 0.012, y + 0.035, r, r * 0.78, 0, '#04596f87');
    c.save();
    c.translate(x, y);
    c.scale(r, r * 0.78);
    c.rotate(angle);
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, 1, 0.38, 6);
    c.closePath();
    paint(blend(-0.6, -0.75, 0.6, 0.75, '#d6fa72', '#7ed338', '#3baf49'));
    c.lineWidth = 0.066;
    c.strokeStyle = '#e4ffa183';
    c.stroke();
    c.restore();
  }

  function pool(bridge) {
    // Soft intersecting reflections under the surface.
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const x = rand(),
        y = rand();
      c.moveTo(x - 0.38, y);
      c.quadraticCurveTo(x, y - 0.21, x + 0.38, y + 0.04);
    }
    c.strokeStyle = '#d1ffff35';
    c.lineWidth = 0.012;
    c.stroke();
    for (let n = 0; n < 26; n++) {
      oval(
        0.15 + rand() * 0.7,
        rand(),
        0.018 + rand() * 0.116,
        0.007 + rand() * 0.023,
        rand() * 0.2 - 0.1,
        n % 2 ? '#0a65bb21' : '#deffff37'
      );
    }
    if (bridge) {
      c.beginPath();
      c.roundRect(0.098, 0.098, 0.804, 0.804, 0.11);
      c.setLineDash([0.081, 0.067]);
      c.lineWidth = 0.028;
      c.strokeStyle = '#ebffffe6';
      c.stroke();
      c.setLineDash([]);
    } else {
      lily(0.69, 0.39, 0.175, 0.55);
      lily(0.42, 0.64, 0.131, 2.8);
      flower(0.65, 0.35, 0.089);
    }
  }

  c.save();
  c.translate(left, top);
  c.scale(unit, step);
  const middle = Math.floor(level.cols / 2);
  if (!river) bank(0, 0, cols, rows);
  else if (tall) {
    bank(0, 0, cols, middle);
    bank(0, middle + 1, cols, middle);
  } else {
    bank(0, 0, middle, rows);
    bank(middle + 1, 0, middle, rows);
  }

  for (let id = 0; id < level.cols * level.rows; id++) {
    const col = id % level.cols,
      row = Math.floor(id / level.cols);
    if (river && col === middle) continue;
    const bridge = level.water.includes(id);
    const water = bridge || level.lakes.includes(id);
    seed = (id + 1) * 117071 + level.rocks.length * 629 + (level.birds[0] ?? 0) * 25;
    c.save();
    c.translate(tall ? row : col, tall ? level.cols - 1 - col : row);
    round(0.007, 0.023, 0.986, 0.975, 0.1, water ? '#007aab' : shade);
    const face = water
      ? blend(0, 0, 0.15, 1, '#066298', '#04accf', '#1cd1d9', '#77ece1')
      : blend(0, 0, 0.33, 1.1, light, grass, grass, shade);
    round(0.007, 0.006, 0.986, 0.955, 0.1, face);
    c.clip();
    if (water) pool(bridge);
    else {
      if ((col + row) % 2) {
        c.fillStyle = snow ? '#88ccff36' : '#fff9792f';
        c.fillRect(0, 0, 1, 1);
      }
      meadow();
    }
    const bevel = c.createLinearGradient(0, 0, 0, 0.958);
    bevel.addColorStop(0, '#ffffffb0');
    bevel.addColorStop(0.065, '#ffffed00');
    bevel.addColorStop(0.9, '#00000000');
    bevel.addColorStop(1, water || snow ? '#00528128' : '#523a1230');
    c.fillStyle = bevel;
    c.fillRect(0, 0, 1, 1);
    c.beginPath();
    c.roundRect(0.007, 0.006, 0.986, 0.955, 0.1);
    c.lineWidth = 0.026;
    c.strokeStyle = blend(0.15, 0, 0.85, 0.96, '#fffde3df', '#ffffff68', '#ffffff20');
    c.stroke();
    c.restore();
  }
  c.restore();
}

// Short, slow glints follow one another across the water. Stay clear of
// solid bridges, lily pads, and the painted river between the tunnel banks.
function railRipples(c, level, { left, top, unit, step, tall }, now, pieces) {
  if (!level.water.length && !level.lakes.length) return;
  c.save();
  c.translate(left, top);
  c.scale(unit, step);
  c.lineCap = 'round';
  c.strokeStyle = '#e6ffff';
  c.lineWidth = 0.021;
  for (const cells of [level.water, level.lakes]) {
    const pond = cells === level.lakes;
    for (const id of cells) {
      const col = id % level.cols,
        row = Math.floor(id / level.cols);
      if (pieces[id] || (level.tunnels.length && col === Math.floor(level.cols / 2))) continue;
      const x = tall ? row : col,
        y = tall ? level.cols - 1 - col : row;
      for (let i = 0; i < 3; i++) {
        const t = (id * 0.349 + now * 0.00032 + i / 3) % 1;
        const f = Math.sin(Math.PI * t);
        const offset = pond ? (i === 2 ? 0.7 : 0.23) : 0.32 + ((id + i) % 3) * 0.16;
        const mid = x + offset + (t - 0.5) * 0.23;
        const h = y + 0.22 + i * 0.25 + 0.12 * t;
        const w = f * (i === 1 && !pond ? 0.12 : 0.07);
        c.globalAlpha = 0.68 * f * f;
        c.beginPath();
        c.moveTo(mid - w, h);
        c.quadraticCurveTo(mid, h - 0.029, mid + w, h);
        c.stroke();
      }
    }
  }
  c.restore();
}

// A timber-edged bed carries the approaches out over the painted scenery.
// Use the actual path so even the short curved sidings in portrait join flush.
function railBed(c, sections, tall, pixelSize) {
  c.save();
  c.lineJoin = 'round';
  c.beginPath();
  for (const section of sections) {
    for (let i = 0; i <= 16; i++) {
      const p = section.at((section.length * i) / 16);
      c.lineTo(p.x, p.y);
    }
  }
  function layer(width, color, depth = 0) {
    c.save();
    c.translate(tall ? -depth : 0, tall ? 0 : depth);
    c.lineWidth = width;
    c.strokeStyle = color;
    c.stroke();
    c.restore();
  }
  c.shadowBlur = pixelSize * 0.075;
  c.shadowOffsetY = pixelSize * 0.044;
  c.shadowColor = '#2c1b0499';
  layer(0.86, '#633318', 0.08);
  c.shadowColor = 'transparent';
  layer(0.86, '#a95826', 0.063);
  layer(0.86, '#dd873a', 0.038);
  layer(0.86, '#ffe09c');
  layer(0.81, '#b26b32');
  layer(0.76, '#8e5938');
  c.setLineDash([0.025, 0.213]);
  layer(0.76, '#613a2a82');
  c.restore();
}
