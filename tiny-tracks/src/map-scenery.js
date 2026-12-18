'use strict';

const mapScenery = (() => {
  // All anchors are measured on the map art, before fitting it to the screen.
  const landscapes = [
    {
      file: 'map',
      width: 1672,
      height: 941,
      mill: [82, 200],
      flag: [997, 124, 1],
      openWater: [1136, 145],
      light: [684, 57],
      chimney: [1496, 184],
      leaves: [1243, 177],
      yacht: [1088, 208, 57, 72],
      tug: [854, 749, 84, 72],
      trees: [
        [370, 345, 112, 81],
        [83, 455, 118, 86],
        [1272, 187, 104, 75],
        [1499, 114, 106, 65],
        [1392, 131, 46, 61],
        [1626, 252, 58, 68]
      ],
      tail: [1398, 404, 21, 30],
      paw: [441, 554, 14, 15],
      bird: [729, 225, 33, 26]
    },
    {
      file: 'map-tall',
      width: 852,
      height: 1846,
      mill: [44, 825],
      flag: [781, 647, 1.08],
      openWater: [794, 600],
      light: [529, 565],
      chimney: [339, 256],
      leaves: [115, 248],
      yacht: [708, 534, 70, 78],
      tug: [305, 1608, 72, 65],
      trees: [
        [320, 968, 105, 73],
        [89, 1079, 112, 82],
        [144, 263, 107, 73],
        [354, 187, 96, 63],
        [248, 214, 44, 67],
        [449, 314, 57, 65]
      ],
      tail: [264, 441, 20, 30],
      paw: [348, 1168, 14, 16],
      bird: [529, 748, 33, 26]
    }
  ];
  const tower = new Image();

  // A soft edge keeps the moving parts joined to the original painting.
  // Cache only small pieces. No pixel readback, so this also works over file://.
  function part(image, x, y, rx, ry, edge = 0.77) {
    const canvas = document.createElement('canvas');
    canvas.width = 2 * rx;
    canvas.height = 2 * ry;
    const c = canvas.getContext('2d');
    c.drawImage(image, rx - x, ry - y);
    c.globalCompositeOperation = 'destination-in';
    c.translate(rx, ry);
    c.scale(rx, ry);
    const mask = c.createRadialGradient(0, 0, edge, 0, 0, 1);
    mask.addColorStop(0, 'black');
    mask.addColorStop(1, 'transparent');
    c.fillStyle = mask;
    c.fillRect(-1, -1, 2, 2);
    return function draw(c, angle, px = 0, py = 0, bob = 0) {
      c.save();
      c.translate(x + px, y + py + bob);
      c.rotate(angle);
      c.drawImage(canvas, -rx - px, -ry - py);
      c.restore();
    };
  }
  function breeze(t, x) {
    const gust = t * 1.52 - x * 0.006;
    return 0.66 * Math.sin(gust) + 0.3 * Math.sin(gust * 1.9 + 0.71) + 0.16 * Math.sin(0.63 * t);
  }

  function windmill(c, place, t) {
    c.save();
    c.translate(...place);
    c.translate(127, 121);
    // Fade the clean tower into the hillside behind the four moving sails.
    c.drawImage(towerPatch, -127, -121, 248, 248);
    sails(c, t);
    c.restore();
  }

  function sails(c, t) {
    c.save();
    const angle = 0.66 + t * 0.47 - 0.11 * Math.cos(1.52 * t - 1.2) - 0.08 * Math.cos(t * 0.63);
    c.rotate(angle);
    const linen = c.createLinearGradient(0, -14, 0, 14);
    linen.addColorStop(0, '#ffecbc');
    linen.addColorStop(0.52, '#fff8df');
    linen.addColorStop(1, '#ffdfaa');
    for (let i = 0; i < 4; i++) {
      c.rotate(Math.PI / 2);
      c.fillStyle = linen;
      c.strokeStyle = '#ad4e19';
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(20, -9);
      c.lineTo(82, -15);
      c.lineTo(82, 15);
      c.lineTo(20, 9);
      c.closePath();
      c.fill();
      c.lineWidth = 1.6;
      c.stroke();
      c.beginPath();
      for (let x = 20; x < 82; x += 15.5) {
        const half = 9 + ((x - 20) * 6) / 62;
        c.moveTo(x, -half);
        c.lineTo(x, half);
      }
      c.stroke();
      c.fillStyle = '#8c3d17';
      c.fillRect(0, -1.7, 83, 4.4);
      c.fillStyle = '#df8534';
      c.fillRect(0, -1.8, 83, 2.4);
      c.fillStyle = '#ffd786';
      c.fillRect(0, -1.8, 82, 0.85);
    }
    c.rotate(-angle);
    const brass = c.createRadialGradient(-3, -3, 1, 0, 0, 8);
    brass.addColorStop(0, '#fff8a0');
    brass.addColorStop(0.4, '#ffa81b');
    brass.addColorStop(1, '#954010');
    c.fillStyle = brass;
    c.beginPath();
    c.arc(0, 0, 7.8, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  function flag(c, place, t) {
    c.save();
    const [x, y, scale] = place;
    c.translate(x, y);
    c.scale(scale, scale);
    const gust = breeze(t, x);
    const width = 45 + 3 * gust;
    // The hem moves more freely than the fabric sewn to the pole.
    function seam(i, v) {
      const u = i / 16;
      const ripple = u * (5 * Math.sin(5.5 * t - u * 6) + gust * 4);
      return [u * width, v * 43 + u * (20 - 25 * v) + ripple + 2.8 * Math.sin(u * 6 - t * 2.7) * u];
    }

    const shade = c.createLinearGradient(0, 0, width, 0);
    shade.addColorStop(0, '#15145166');
    shade.addColorStop(0.28 + 0.09 * gust, '#b2fcff66');
    shade.addColorStop(0.61 + 0.09 * gust, '#00063566');
    shade.addColorStop(1, '#bfe5ff5c');
    for (const [a, b, color] of [
      [0, 1, '#085ebc'],
      [0.36, 0.67, '#fff1c1'],
      [0, 1, shade]
    ]) {
      c.fillStyle = color;
      c.beginPath();
      for (let i = 0; i <= 16; i++) c.lineTo(...seam(i, a));
      for (let i = 16; i >= 0; i--) c.lineTo(...seam(i, b));
      c.fill();
    }
    c.restore();
  }

  function drift(c, x, y, size, t, direction) {
    c.save();
    c.translate(x, y);
    c.scale(size, size);
    const cloud = c.createRadialGradient(0, 0, 0.1, 0, 0, 1);
    cloud.addColorStop(0, '#fffef9');
    cloud.addColorStop(0.65, '#fff6f1ee');
    cloud.addColorStop(1, '#ffecdb00');
    c.fillStyle = cloud;
    for (let i = 0; i < 5; i++) {
      const u = (t * 0.42 + i / 5) % 1;
      const dx = direction * (0.25 * u + 0.2 * u * u) + 0.04 * Math.sin(t * 2 + i) * u;
      c.globalAlpha = 0.83 * Math.sin(Math.PI * u ** 0.66) * (1 - u * 0.77);
      c.save();
      c.translate(dx, -(0.045 + 0.61 * u));
      const radius = 0.058 + 0.168 * u;
      c.scale(radius, radius);
      c.fillRect(-1, -1, 2, 2);
      c.restore();
    }
    c.restore();
  }
  function fallingLeaves(c, place, t) {
    c.save();
    c.translate(...place);
    for (let i = 0; i < 5; i++) {
      const u = (t * (0.105 + i * 0.008) + i * 0.384) % 1;
      const x = -60 + 43 * i + 42 * u + 15 * Math.sin(12 * u + 2 * i);
      const y = 20 + u * 192 + 10 * Math.cos(14 * u + i);
      c.save();
      c.translate(x, y);
      c.rotate(u * 6 + Math.sin(17 * u + i));
      c.scale(1, 0.66 + 0.34 * Math.sin(24 * u));
      c.globalAlpha = Math.min(1, u * 7, (1 - u) * 7);
      c.fillStyle = i % 2 ? '#f27318' : '#ffce32';
      c.beginPath();
      c.moveTo(-7, 1);
      c.quadraticCurveTo(-3, -6, 7, -1);
      c.quadraticCurveTo(2, 7, -7, 1);
      c.fill();
      c.fillStyle = '#b5420b';
      c.beginPath();
      c.moveTo(-7, 1);
      c.lineTo(4, -1);
      c.quadraticCurveTo(0, 5, -7, 1);
      c.fill();
      c.restore();
    }
    c.restore();
  }
  function beacon(c, place, t) {
    const glow = 0.5 + 0.5 * Math.sin(1.21 * t);
    c.save();
    c.translate(...place);
    const light = c.createRadialGradient(0, 0, 5, 0, 0, 34 + glow * 23);
    light.addColorStop(0, '#ffffe8');
    light.addColorStop(0.32, '#ffce4d9e');
    light.addColorStop(1, '#ffb50000');
    c.fillStyle = light;
    c.globalAlpha = 0.13 + 0.87 * glow ** 3;
    c.fillRect(-58, -58, 116, 116);
    c.restore();
  }

  let towerPatch;
  function create(tall) {
    const land = landscapes[+tall];
    const sea = mapWater.create(tall, land);
    const image = new Image();
    let trees, yacht, tug, tail, paw, bird, sky;
    image.onload = () => {
      trees = land.trees.map((coords) => part(image, ...coords, 0.63));
      yacht = part(image, ...land.yacht);
      tug = part(image, ...land.tug);
      tail = part(image, ...land.tail, 0.64);
      paw = part(image, ...land.paw, 0.65);
      bird = part(image, ...land.bird, 0.64);
      // A sliver of open sea behind the fluttering flag.
      sky = part(image, ...land.openWater, 43, 41, 0.79);
    };
    image.src = 'assets/' + land.file + '.webp';
    return {
      tall,
      width: land.width,
      height: land.height,
      draw(c, t) {
        sea(c, t);
        if (towerPatch) windmill(c, land.mill, t);
        if (trees) {
          trees.forEach((tree, i) => {
            const [x, , , ry] = land.trees[i];
            tree(c, breeze(t, x) * 0.055, 0, ry * 1.13);
          });
          const [sx, sy] = land.yacht;
          const [tx, ty] = land.tug;
          const bob = Math.sin(t * 1.83);
          yacht(c, 0.048 * Math.sin(t * 1.83 + 0.8), 0, 32, bob * 2.35);
          tug(c, 0.021 * Math.sin(t * 1.72), tall ? 41 : 50, 25, Math.sin(t * 1.72 - 0.8) * 1.76);
          mapWater.wake(c, sx, sy + (tall ? 44 : 37), tall ? 50 : 40, t);
          mapWater.wake(c, tx, ty + (tall ? 39 : 45), tall ? 52 : 60, t + 0.7);
          c.save();
          const [fx, fy] = land.flag;
          c.beginPath();
          c.rect(fx, fy - 20, 72, 90);
          c.clip();
          c.translate(fx + 24 - land.openWater[0], fy + 23 - land.openWater[1]);
          sky(c, 0);
          c.restore();
          flag(c, land.flag, t);
          // The friends move briefly and at different times.
          tail(c, 0.19 * Math.sin(t * 5) * Math.max(0, Math.sin(t * 1.18)), -14, 10);
          paw(c, 0.21 * Math.sin(t * 7) * Math.max(0, Math.cos(t * 1.07)) ** 3, 10, 9);
          bird(c, 0.14 * Math.max(0, Math.sin(t * 1.3 - 1.2)) ** 3, -3, 16);
        }
        fallingLeaves(c, land.leaves, t);
        beacon(c, land.light, t);
        drift(c, ...land.chimney, 118, t, 1);
      }
    };
  }
  tower.onload = () => {
    towerPatch = document.createElement('canvas');
    towerPatch.width = towerPatch.height = tower.width;
    const c = towerPatch.getContext('2d');
    c.drawImage(tower, 0, 0);
    c.scale(tower.width / 248, tower.height / 248);
    c.globalCompositeOperation = 'destination-in';
    const mask = c.createRadialGradient(127, 121, 88, 127, 121, 105);
    mask.addColorStop(0, 'black');
    mask.addColorStop(1, 'transparent');
    c.fillStyle = mask;
    c.fillRect(0, 0, 248, 248);
  };
  tower.src = 'assets/mill.webp';
  return { create, drift, sails, fallingLeaves, beacon, breeze, part };
})();
