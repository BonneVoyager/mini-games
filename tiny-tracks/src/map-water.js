'use strict';

const mapWater = (() => {
  // Clear spans of water, in the coordinates of the two paintings. Reflections
  // near the horizon are smaller and closer together than the ones in the bay.
  const pools = {
    wide: [
      [104, 132, 112, 52],
      [216, 92, 54, 29],
      [452, 95, 40, 28],
      [372, 214, 55, 33],
      [451, 301, 66, 26],
      [537, 355, 60, 19],
      [919, 101, 65, 24],
      [1127, 178, 59, 47],
      [1272, 103, 90, 19],
      [1122, 298, 49, 53],
      [1594, 564, 60, 39],
      [1558, 661, 44, 66],
      [867, 529, 130, 62],
      [866, 624, 47, 62],
      [676, 871, 82, 25],
      [870, 873, 140, 50],
      [1094, 912, 107, 28],
      [1380, 900, 49, 30]
    ],
    tall: [
      [52, 200, 66, 41],
      [30, 306, 30, 60],
      [575, 240, 113, 71],
      [686, 374, 143, 89],
      [596, 487, 48, 60],
      [66, 606, 75, 43],
      [134, 674, 130, 52],
      [108, 760, 88, 36],
      [339, 873, 65, 25],
      [717, 1063, 144, 78],
      [710, 1112, 119, 105],
      [774, 1285, 68, 117],
      [636, 1363, 91, 56],
      [184, 1508, 179, 69],
      [113, 1617, 100, 54],
      [380, 1720, 124, 48],
      [545, 1789, 94, 37]
    ]
  };
  // Overlapping swells focus light into moving lines on the seabed. Evaluate
  // only the open water, at one sample per four painted pixels on each axis.
  function reflections(spans, land) {
    const canvas = document.createElement('canvas');
    const width = (canvas.width = Math.ceil(land.width / 4));
    const height = (canvas.height = Math.ceil(land.height / 4));
    const g = canvas.getContext('2d');
    const field = g.createImageData(width, height);
    const cells = [];
    for (const [x, y, w, h] of spans) {
      for (let j = Math.max(0, Math.floor((y - h) / 4)); j < (y + h) / 4 && j < height; j++) {
        for (let i = Math.max(0, Math.floor((x - w) / 4)); i < (x + w) / 4 && i < width; i++) {
          const depth = 1 - ((4 * i - x) / w) ** 2 - ((4 * j - y) / h) ** 2;
          if (depth <= 0) continue;
          const n = 4 * (i + j * width);
          field.data[n] = 167;
          field.data[n + 1] = 255;
          field.data[n + 2] = 255;
          cells.push({ n, x: i * 0.285, y: j * 0.67, weight: Math.min(1, depth * 2.4) });
        }
      }
    }
    return function draw(c, t) {
      for (const { n, x, y, weight } of cells) {
        const a = Math.sin(x + y - t + 1.6 * Math.sin(x * 0.67 + t * 0.71));
        const b = Math.sin(x - y - t * 0.68 + 1.5 * Math.sin(y * 0.82 - t * 0.46));
        const line = Math.max(0, Math.abs(a + b) - 0.99);
        field.data[n + 3] = weight * line * line * 66;
      }
      g.putImageData(field, 0, 0);
      c.drawImage(canvas, 0, 0, width * 4, height * 4);
    };
  }
  function create(tall, land) {
    const water = surface(tall ? pools.tall : pools.wide, land, tall ? 480 : 200);
    return function draw(c, t) {
      water(c, t);
      drawWaterfalls(c, tall, t);
    };
  }
  function surface(spans, land, horizon = 0) {
    const shimmer = reflections(spans, land);
    const lights = [];
    // Distribute the crests once. Each one traces a short arc in a passing swell.
    for (const [x, y, w, h] of spans) {
      const size = y < horizon ? 0.56 : 1;
      const count = Math.ceil((w * h) / (485 * size));
      for (let i = 0; i < count; i++) {
        const a = i * 2.4 + x;
        const r = Math.sqrt((i + 0.5) / count);
        lights.push({
          x: x + w * r * Math.cos(a),
          y: y + h * r * Math.sin(a),
          phase: a,
          length: size * (7 + 11 * (i % 4)),
          speed: 0.22 + 0.032 * (i % 5),
          size
        });
      }
    }
    return function draw(c, t) {
      shimmer(c, t);
      c.save();
      c.lineCap = 'round';
      c.strokeStyle = '#edffff';
      c.fillStyle = '#fffef4';
      for (const light of lights) {
        const { phase, size, length, speed } = light;
        const age = (t * speed + phase) % 1;
        const x = light.x + length * (age - 0.5);
        const y = light.y + size * (Math.sin(t * 1.6 + phase) * 1.8 + 9 * age);
        const gleam = Math.sin(Math.PI * age);
        const half = length * gleam * 0.5;
        c.globalAlpha = gleam * gleam * (length < 16 ? 0.67 : 0.33);
        c.lineWidth = size * (length < 16 ? 2 : 1.55);
        c.beginPath();
        c.moveTo(x - half, y + 1);
        c.quadraticCurveTo(x, y - 2 * size, x + half, y);
        c.stroke();
        if (length <= 7 && gleam > 0.8) {
          const radius = (gleam - 0.8) * 14 * size;
          c.globalAlpha = 0.94;
          c.beginPath();
          c.ellipse(x, y, radius * 0.62, radius * 1.4, 0, 0, 2 * Math.PI);
          c.fill();
        }
      }
      c.restore();
    };
  }
  // Two broken ripples expand out from the hull and disappear into the sea.
  function wake(c, x, y, width, t) {
    c.save();
    c.translate(x, y);
    c.strokeStyle = '#f0ffff';
    for (let i = 0; i < 2; i++) {
      const u = (t * 0.43 + i * 0.5) % 1;
      c.globalAlpha = 0.68 * Math.sin(Math.PI * u);
      c.lineWidth = 2.2 - 1.6 * u;
      c.beginPath();
      c.ellipse(0, 0, width * (1 + u * 0.36), 8 + u * 12, 0.035, 0.15, 2.9);
      c.stroke();
    }
    c.restore();
  }

  function drawWaterfalls(c, tall, seconds) {
    c.save();
    c.translate(0, tall ? 1155 : 555);
    c.lineCap = 'round';
    const bend = (u) => 101 - 42 * Math.sin(3.98 * u) + 4 * Math.sin(Math.PI * u);
    c.strokeStyle = '#e0ffff';
    // Short glints follow the bend between the two falls.
    for (let i = 0; i < 21; i++) {
      const upper = i < 6;
      const t = (seconds * (upper ? 0.78 : 0.55) + i * 0.382) % 1;
      const x = upper ? 29 + 69 * t : bend(t);
      const y = upper ? (tall ? 42 : 36) + 35 * t : 103 + (tall ? 84 : 91) * t;
      const offset = Math.sin(i * 5) * (upper ? 5 : 8);
      c.lineWidth = 0.9 + (i % 3) * 0.43;
      c.globalAlpha = 0.42 * Math.sin(Math.PI * t);
      c.beginPath();
      c.moveTo(x + offset, y);
      c.lineTo((upper ? x + 4 : bend(t + 0.06)) + offset, y + (upper ? 2 : 5));
      c.stroke();
    }
    fall(c, seconds, tall ? 95 : 99, tall ? 78 : 73, 29, 24);
    fall(c, seconds, 127, tall ? 187 : 194, tall ? 48 : 52, tall ? 67 : 71);
    c.restore();
  }
  function fall(c, seconds, x, y, width, height, drift = 0.27) {
    c.save();
    c.strokeStyle = '#e0ffff';
    c.translate(x, y);
    c.scale(width, height);
    // Each thread falls in a shallow arc, accelerating toward the pool.
    for (let i = 0; i < 19; i++) {
      const t = (seconds * (1.45 + (i % 3) * 0.17) + i * 0.618) % 1;
      const lane = (i - 9) * 0.048 + 0.015 * Math.sin(seconds * 3 + i);
      const u = lane + drift * t;
      const v = t * (0.32 + t * 0.68) - lane * 0.12;
      const w = 0.02 + (i % 3) * 0.011;
      const h = 0.13 + t * 0.19;
      c.globalAlpha = 0.72 * Math.sin(Math.PI * t);
      c.fillStyle = i % 4 === 1 ? '#75edff' : '#f0ffff';
      c.beginPath();
      c.moveTo(u - 0.065, v - h);
      c.quadraticCurveTo(u + w, v - h * 0.28, u, v);
      c.quadraticCurveTo(u - w * 1.5, v - h * 0.38, u - 0.065, v - h);
      c.fill();
    }
    // Drifting bubbles and a few droplets kicked up by the current.
    c.fillStyle = 'white';
    c.translate(drift, 1);
    for (let i = 0; i < 15; i++) {
      const t = (seconds * 1.6 + i * 0.382) % 1;
      const dx = Math.sin(i * 4.65);
      const dy = i % 3 ? 0.07 : 0.23;
      c.globalAlpha = 0.75 * Math.sin(Math.PI * t);
      c.beginPath();
      const sy = t * (0.15 - dy * 4 * (1 - t)) + 0.05 * Math.sin(i);
      c.arc(dx * (0.33 + t * 0.32), sy, (1 - t) * (i % 3 ? 0.067 : 0.038), 0, Math.PI * 2);
      c.fill();
    }
    c.lineWidth = 0.027;
    for (let i = 0; i < 2; i++) {
      const t = (seconds * 0.59 + i * 0.5) % 1;
      c.globalAlpha = 0.68 * Math.sin(Math.PI * t);
      c.beginPath();
      c.ellipse(0, 0.07, 0.46 + t * 0.7, 0.09 + t * 0.29, -0.08, 0.44, 2.57);
      c.stroke();
    }
    c.restore();
  }
  return { create, wake, surface, fall };
})();
