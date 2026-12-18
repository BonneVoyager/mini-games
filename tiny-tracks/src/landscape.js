'use strict';

// The sky, shore and river use coordinates in the background painting.
// Nearer scenery follows the board, so the two approaches always stay open.
function railLandscape(board, sheet, geometry) {
  const { w, h, unit: u, step, left, top, rows, tall } = geometry;
  const world = board.dataset.world;
  const portrait = world === 'falls' ? tall : w / h < 0.9;
  const file = !portrait ? world : world === 'bay' ? 'cove' : world + '-tall';
  const picture = new Image();
  let animate;
  picture.onload = () => {
    animate = railBackdrop(picture, world, portrait);
  };
  picture.src = 'assets/' + file + '.webp';
  // Keep the mill clear of the board and the stream centred in the tunnel gap.
  const shift = file === 'clover' ? Math.min(0.074 * w, Math.max(0, 0.31 * w - left)) : 0;
  const width = w + shift;
  const height = file === 'falls-tall' ? ((top + (rows * step) / 2) * 1853) / 875 : h;
  board.style.backgroundImage = 'url(assets/' + file + '.webp)';
  board.style.backgroundSize = width + 'px ' + height + 'px';

  const garden = [];
  function plant(name, x, y, size, sway = 0) {
    garden.push({ name, x, y, size: size * u, sway });
  }
  const right = w - left;
  const bottom = top + rows * step;
  if (tall) {
    if (world !== 'snow') {
      const [a, b] = {
        clover: ['apple', 'pink'],
        bay: ['posts', 'shells'],
        autumn: ['maple', 'caps'],
        falls: ['maple', 'daisies']
      }[world];
      plant(a, right - 0.35 * u, top - 0.53 * u, 1.03, world === 'bay' ? 0 : 0.05);
      plant(b, right - 0.78 * u, top - 0.33 * u, 0.56, world === 'bay' ? 0 : 0.065);
      plant(b, left + 0.26 * u, bottom + 1.16 * u, 0.76);
    } else {
      plant('berries', left + 0.1 * u, bottom + 1.57 * u, 0.68);
      plant('berries', right - 0.04 * u, top - 1.23 * u, 0.7);
    }
  } else {
    const mid = top + (rows * step) / 2;
    const west = left * 0.53,
      east = w - west;
    if (world === 'clover') {
      plant('pink', west + 0.17 * u, mid - 0.1 * u, 0.62, 0.06);
      plant('fence', east - 0.08 * u, mid + 0.81 * u, 1.4);
      plant('apple', east + 0.45 * u, mid + 0.68 * u, 1.45, 0.044);
      plant('daisies', east + 0.12 * u, mid + 0.96 * u, 0.68, 0.085);
    } else if (world === 'bay') {
      plant('posts', west, mid + 0.14 * u, 0.83);
      plant('shells', west + 0.35 * u, mid + 0.26 * u, 0.52);
      plant('shells', east - 0.31 * u, mid + 0.04 * u, 0.58);
    } else if (world === 'snow') {
      for (const [x, sign] of [
        [west, -1],
        [east, 1]
      ]) {
        plant('pine', x + sign * 0.39 * u, mid + 0.42 * u, 1.15, 0.032);
        plant('berries', x - sign * 0.2 * u, mid + 0.58 * u, 0.89);
      }
    } else {
      plant('maple', west - 0.32 * u, mid + 0.12 * u, 1.48, 0.043);
      plant('caps', west + 0.21 * u, mid + 0.24 * u, 0.65);
      plant('maple', east + 0.24 * u, mid + 1.18 * u, 1.58, 0.052);
      plant(world === 'falls' ? 'rocks' : 'pumpkins', east - 0.27 * u, mid + 1.31 * u, 0.93);
      if (world === 'falls') plant('pink', east + 0.52 * u, mid + 1.45 * u, 0.74, 0.06);
    }
  }

  return function draw(c, now, still) {
    const t = still ? 0 : now * 0.001;
    if (animate) {
      c.save();
      c.translate(-shift, 0);
      c.scale(width / picture.width, height / picture.height);
      animate(c, t, still);
      c.restore();
    }
    for (const item of garden) drawPlant(c, sheet, item, t);
    if (still) return;
    if (world === 'clover') {
      const flower = garden[1];
      railButterfly(c, flower.x, flower.y - u * 0.94, u, t);
      if (!tall) railButterfly(c, garden[0].x, garden[0].y - u * 0.67, u * 0.86, t + 3.2, true);
    } else if (world === 'autumn' || world === 'falls') {
      c.save();
      c.translate(garden[0].x, garden[0].y - u * 1.55);
      c.scale(u * 0.008, u * 0.008);
      mapScenery.fallingLeaves(c, [-48, 0], t);
      if (!tall) mapScenery.fallingLeaves(c, [(garden[2].x - garden[0].x) / (u * 0.008) - 25, 115], t + 2.5);
      c.restore();
    }
  };
}

function railBackdrop(picture, world, portrait) {
  if (world === 'clover') {
    const pools = portrait
      ? [
          [322, 1469, 127, 24],
          [260, 1617, 126, 62],
          [492, 1703, 245, 50]
        ]
      : [
          [370, 864, 170, 35],
          [765, 905, 210, 41],
          [1149, 909, 155, 29]
        ];
    const brook = mapWater.surface(pools, picture);
    const falls = portrait
      ? [
          [216, 1472, -166, 83],
          [680, 1560, -138, 82]
        ]
      : [
          [210, 740, 97, 88],
          [576, 804, 115, 48],
          [1380, 800, -166, 85]
        ];
    return (c, t, still) => {
      if (!still) {
        brook(c, t);
        for (const drop of falls) mapWater.fall(c, t, ...drop);
      }
      if (portrait) c.translate(173, 146);
      else c.translate(409, 133);
      // Keep the sails circular even when the scene fills a tablet or a wide phone.
      const { a, d } = c.getTransform();
      const scale = 1.47 * Math.min(a, d);
      c.scale(scale / a, scale / d);
      mapScenery.sails(c, t);
    };
  }
  if (world === 'bay') {
    const pools = portrait
      ? [
          [55, 88, 42, 51],
          [440, 42, 71, 44],
          [75, 1815, 135, 47]
        ]
      : [
          [83, 106, 84, 100],
          [113, 308, 110, 53],
          [44, 413, 48, 91],
          [1589, 664, 85, 66],
          [56, 917, 107, 47]
        ];
    const waves = mapWater.surface(pools, picture);
    const x = portrait ? 314 : 388;
    const boat = mapScenery.part(picture, x, 50, 79, 76);
    return (c, t, still) => {
      if (still) return;
      waves(c, t);
      boat(c, 0.055 * Math.sin(t * 1.78), 0, 41, Math.sin(t * 1.78 + 0.8) * 3);
      mapWater.wake(c, x, 98, 49, t);
      mapScenery.beacon(c, portrait ? [148, 64] : [216, 78], t);
    };
  }
  if (world === 'falls') {
    const drop = portrait ? [127, 55, 102, 150, 0.09] : [832, 54, 118, 166, 0];
    return (c, t, still) => {
      if (still) return;
      mapWater.fall(c, t, ...drop);
      if (portrait) {
        c.translate(0, 848);
        c.rotate(-Math.PI / 2);
      } else c.translate(832, 250);
      c.scale(2, 2);
      c.strokeStyle = '#e9ffff';
      c.lineCap = 'round';
      for (let i = 0; i < 38; i++) {
        const f = (i * 0.618 + t * (0.25 + 0.016 * (i % 4))) % 1;
        const y = f * (portrait ? 425 : 346);
        const x = (portrait ? -19 * Math.sin(Math.PI * f) : 0) + 8 * Math.sin(i * 5 + f * 16);
        c.globalAlpha = 0.72 * Math.sin(f * Math.PI);
        c.lineWidth = 0.92 + 0.5 * (i % 3);
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo(x + 2, y + 3, x + 1, y + 6 + (i % 4));
        c.stroke();
      }
    };
  }
  if (world === 'snow') {
    const chimneys = portrait
      ? [
          [140, 173],
          [674, 130]
        ]
      : [
          [301, 90],
          [1422, 78]
        ];
    return (c, t, still) => {
      if (!still) for (const [x, y] of chimneys) mapScenery.drift(c, x, y, 122, t + x, 1);
    };
  }
}

// Crops in the transparent 4 x 3 scenery sheet. Each plant rocks from its roots.
const railProps = {
  daisies: [23, 55, 322, 270],
  fence: [367, 78, 351, 246],
  apple: [744, 28, 315, 312],
  pink: [1103, 62, 322, 254],
  rocks: [12, 411, 340, 270],
  caps: [395, 397, 308, 296],
  pumpkins: [739, 413, 331, 272],
  maple: [1099, 369, 338, 333],
  shells: [21, 754, 313, 302],
  posts: [393, 750, 304, 308],
  pine: [758, 729, 295, 340],
  berries: [1100, 787, 330, 263]
};
function drawPlant(c, sheet, { name, x, y, size, sway }, t) {
  const crop = railProps[name];
  const height = (size * crop[3]) / crop[2];
  c.save();
  c.translate(x, y);
  c.scale(size, height);
  c.save();
  c.scale(0.64, 0.14);
  const shade = c.createRadialGradient(0.08, -0.36, 0.07, 0.08, -0.36, 1);
  shade.addColorStop(0, '#37220588');
  shade.addColorStop(1, '#37220500');
  c.fillStyle = shade;
  c.fillRect(-1, -1.4, 2.1, 2.1);
  c.restore();
  if (sway) c.rotate(sway * mapScenery.breeze(t, x));
  c.drawImage(sheet, ...crop, -0.5, -1, 1, 1);
  c.restore();
}

function railButterfly(c, x, y, u, t, blue = false) {
  const phase = t * 1.28;
  const glide = Math.sin(phase);
  c.save();
  c.translate(
    x + u * (0.42 * glide + 0.11 * Math.sin(phase * 2.6)),
    y + u * (0.22 * Math.cos(phase * 1.6) + 0.07 * Math.sin(t * 6))
  );
  c.rotate(0.67 * Math.cos(phase) - 0.3 * glide);
  const size = 0.105 * u;
  c.scale(size, size);
  const span = 0.23 + 0.78 * (0.5 + 0.5 * Math.sin(23 * t + 1.8 * glide));
  const wing = c.createLinearGradient(0, -1, 0, 0.66);
  wing.addColorStop(0, blue ? '#86ffff' : '#fff286');
  wing.addColorStop(1, blue ? '#087df0' : '#ff611d');
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side * span, 1);
    c.fillStyle = wing;
    c.strokeStyle = blue ? '#135a87' : '#a6332a';
    c.lineWidth = 0.12;
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(1, -2, 1.77, -0.2, 0.82, 0.12);
    c.bezierCurveTo(1.13, 0.86, 0.28, 1.13, 0, 0.04);
    c.fill();
    c.stroke();
    c.fillStyle = 'white';
    c.beginPath();
    c.arc(0.8, -0.41, 0.17, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }
  c.fillStyle = '#422741';
  c.beginPath();
  c.ellipse(0, 0, 0.14, 0.6, 0, 0, Math.PI * 2);
  c.fill();
  c.restore();
}
