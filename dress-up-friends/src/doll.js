'use strict';

const Dolls = (() => {
  const neckColors = [
    ['#be5b31', '#f4a16d'], ['#84391e', '#db773e'],
    ['#c37046', '#ffb378'], ['#5b2217', '#af582f']
  ];

  // Each file is a transparent, individually trimmed piece. Align the chin,
  // collar, wrists and boot openings in the same 720 by 1120 doll coordinates.
  // [collar fraction, height, wrist fraction] per top.
  const tops = [
    [0.16, 362, 0.71], [0.09, 318, 0.78], [0.16, 336, 0.77], [0.09, 321, 0.77],
    [0.13, 337, 0.81], [0.14, 353, 0.72], [0.09, 320, 0.76], [0.12, 338, 0.745],
    [0.15, 338, 0.76], [0.09, 320, 0.755], [0.12, 338, 0.755], [0.09, 320, 0.755],
    [0.11, 329, 0.745], [0.09, 324, 0.74], [0.15, 342, 0.745], [0.09, 320, 0.775],
    [0.15, 338, 0.785], [0.09, 320, 0.775], [0.09, 320, 0.78], [0.15, 338, 0.78],
    [0.09, 320, 0.78], [0.22, 362, 0.805], [0.1, 328, 0.78], [0.09, 320, 0.775],
    [0.09, 320, 0.765], [0.09, 323, 0.75], [0.15, 338, 0.79], [0.09, 320, 0.76],
    [0.09, 320, 0.78], [0.09, 320, 0.765], [0.09, 322, 0.755], [0.12, 338, 0.76],
    [0.09, 322, 0.76], [0.09, 329, 0.735], [0.09, 329, 0.735], [0.09, 329, 0.735],
    [0.09, 321, 0.755], [0.09, 320, 0.76], [0.12, 338, 0.755], [0.09, 320, 0.76],
    [0.15, 342, 0.765], [0.09, 320, 0.75], [0.09, 320, 0.755], [0.09, 320, 0.75],
    [0.09, 320, 0.755], [0.09, 324, 0.75], [0.15, 343, 0.76], [0.09, 325, 0.745]
  ];
  // Height, opening offset and radius, then rim heights at the side, bend and
  // centre. Measurements are for the left shoe, mirrored for the right.
  const shoeFit = [
    [201, -3, 47, 13, 19, 21], [140, 1, 31, 14, 23, 19], [140, 1, 31, 14, 23, 19],
    [200, -2, 49, 13, 19, 20], [190, 0, 42, 14, 21, 23], [149, -1, 41, 10, 16, 10],
    [165, 12, 35, 17, 25, 20], [201, 2, 47, 18, 24, 25], [145, 6, 35, 18, 27, 22],
    [195, 5, 42, 17, 24, 25], [150, 8, 32, 16, 24, 21], [194, 4, 41, 17, 24, 25],
    [143, 7, 32, 15, 25, 22], [199, 5, 44, 17, 23, 25], [192, 7, 39, 20, 27, 28],
    [194, 6, 42, 18, 24, 25], [142, 7, 35, 27, 33, 32], [200, 3, 46, 16, 22, 23],
    [148, 9, 33, 18, 28, 27], [193, 6, 45, 17, 23, 25], [144, 10, 35, 22, 25, 18],
    [198, 4, 47, 17, 23, 24], [161, 6, 38, 14, 20, 36], [146, 5, 35, 19, 28, 28],
    [150, 9, 34, 17, 26, 24], [156, 7, 34, 17, 27, 26], [147, 6, 34, 17, 26, 24],
    [202, 3, 49, 15, 21, 23], [190, 2, 43, 16, 22, 25], [201, 2, 49, 15, 20, 23],
    [146, 9, 34, 17, 25, 24], [153, 7, 34, 15, 22, 23], [146, 9, 34, 16, 25, 24],
    [198, 3, 49, 15, 21, 23], [193, 1, 42, 16, 22, 25], [201, 3, 49, 15, 21, 23],
    [145, 9, 34, 17, 27, 26], [145, 6, 34, 17, 27, 26], [145, 9, 34, 17, 27, 26],
    [198, 4, 50, 16, 21, 24], [195, 2, 43, 16, 22, 25], [198, 3, 50, 16, 21, 24],
    [150, 9, 34, 17, 26, 25], [146, 10, 34, 17, 26, 25], [147, 10, 34, 17, 26, 25],
    [201, 4, 50, 16, 21, 24], [201, 4, 50, 16, 21, 24], [201, 3, 50, 16, 21, 24]
  ];
  // Fraction of each hat occupied by the band, excluding the brim.
  const hatFit = [
    0.94, 0.76, 0.94, 0.86, 0.94, 0.78,
    0.74, 0.82, 0.84, 0.8, 0.94, 0.94,
    0.94, 0.85, 0.75, 0.82, 0.83, 0.94,
    0.94, 0.94, 0.94, 0.82, 0.94, 0.85,
    0.79, 0.94, 0.94, 0.78, 0.7, 0.94,
    0.94, 0.73, 0.85, 0.82, 0.94, 0.94,
    0.94, 0.72, 0.81, 0.79, 0.94, 0.94,
    0.94, 0.86, 0.94, 0.8, 0.76, 0.94
  ];

  // Head width, brim height above the chin, optional crown radius and the
  // hats that need it. The optional list uses local hat indexes for that friend.
  const hatSeats = [
    [
      [373, 236], [356, 235], [381, 233], [368, 233], [357, 235, 190], [396, 259],
      [370, 234], [368, 231], [365, 235], [360, 230], [375, 235], [382, 234]
    ],
    [
      [330, 216], [320, 211, 192], [396, 219, 294, [0, 1, 3, 6, 7, 11]], [370, 240], [392, 239], [344, 230],
      [401, 236], [395, 236], [366, 232, 175], [409, 242], [378, 240], [406, 243]
    ],
    [
      [350, 222, 209], [353, 221], [346, 226, 205], [352, 219], [379, 235], [392, 264],
      [374, 230], [368, 227, 186], [385, 229], [371, 243], [407, 243], [440, 230, 263]
    ],
    [
      [350, 245], [396, 242], [360, 237, 210], [374, 246], [365, 245], [382, 270],
      [371, 250, 212], [374, 255], [385, 256], [340, 234, 217], [392, 255], [397, 246]
    ]
  ];
  // Align the chin with the neck when curls or long braids extend past it.
  // [horizontal offset, pixels below the chin] keyed by head artwork ID.
  const chinOffsets = {
    0: [23, 0], 9: [0, 60], 15: [0, 32], 25: [0, 18], 26: [0, 57],
    34: [21, 9], 35: [0, 21], 37: [0, 8], 38: [0, 98],
    40: [0, 9], 41: [0, 15], 42: [0, 12], 43: [0, 52], 45: [6, 32]
  };
  const headTilts = [0.048, -0.115, 0.13];
  const maxTilt = Math.max(...headTilts.map(Math.abs));
  const sizes = [0.9, 1, 0.98, 1];
  const images = new Map();

  function source(friend, part, index) {
    return clothes[Dress.parts[part]][Dress.piece(friend, part, index)];
  }

  function load(url) {
    if (!images.has(url)) {
      const image = new Image();
      const ready = new Promise((resolve, reject) => {
        image.onload = () => resolve(image);
        image.onerror = () => {
          images.delete(url);
          reject(new Error('Could not load a picture'));
        };
      });
      image.src = url;
      images.set(url, ready);
    }
    return images.get(url);
  }

  function oval(g, x, y, w, h, color) {
    g.beginPath();
    g.ellipse(x, y, w, h, 0, 0, 2 * Math.PI);
    g.fillStyle = color;
    g.fill();
  }

  function softShadow(g, x, y, w, h) {
    g.save();
    g.translate(x, y);
    g.scale(w, h);
    const shadow = g.createRadialGradient(0, 0, 0.1, 0, 0, 1);
    shadow.addColorStop(0, '#35152ab3');
    shadow.addColorStop(1, '#34172a00');
    oval(g, 0, 0, 1, 1, shadow);
    g.restore();
  }

  // Canvas shadows use device pixels even when the drawing is scaled.
  function shadow(g, color, blur, offset) {
    const density = g.canvas.width / 720;
    g.shadowColor = color;
    g.shadowBlur = blur * density;
    g.shadowOffsetY = offset * density;
  }

  function hand(g, hands, friend, side, y, bag, backpack) {
    g.save();
    g.translate(360 + side * 194, y);
    if (bag && backpack) {
      // Hang the loop behind the curled fingers and angle the pack clear of the leg.
      g.save();
      g.translate(12, 35);
      g.rotate(-0.15);
      g.drawImage(bag, -81, 0, 162, 162 * bag.height / bag.width);
      g.restore();
    } else if (bag) {
      g.drawImage(bag, -69, 34, 160, 169);
    }
    g.scale(side, 1);
    // Let the wrist emerge from the opening, slightly inside the sleeve.
    g.beginPath();
    g.moveTo(-55, 38);
    g.quadraticCurveTo(0, -8, 55, -38);
    g.lineTo(55, 80);
    g.lineTo(-55, 80);
    g.clip();
    g.save();
    g.rotate(bag ? -0.31 : -0.43);
    // One column per friend. The bottom row curls around the handle.
    const w = hands.width / 4, h = hands.height / 2;
    g.drawImage(hands, friend * w, bag ? h : 0, w, h, -42, -21, 84, 86);
    g.restore();
    g.rotate(-0.61);
    softShadow(g, 0, -6, 25, 12);
    g.restore();
  }

  function leg(g, pants, shoes, sock, side, raised, shoeId) {
    g.save();
    const x = 360 + 76 * side;
    if (raised) {
      // Move the entire leg, including the sock and shoe, about the hip.
      g.translate(x, 755);
      g.rotate(-side * 0.52);
      g.translate(-x, -755);
    }
    const [height, offset, radius, edge, bend, centre] = shoeFit[shoeId];
    const half = side < 0 ? 0 : 1;
    const opening = 1060 - height;
    const boot = height > 170;
    const width = boot ? 152 : 145;
    const ankle = x - side * Math.min(offset, 5);
    const foot = ankle + side * offset;
    g.drawImage(shoes, half * shoes.width / 2, 0, shoes.width / 2, shoes.height,
      foot - width / 2, opening, width, height);

    // Trace the front of the opening so the fabric goes behind the rim and tongue.
    g.translate(ankle, opening);
    const rim = new Path2D();
    rim.moveTo(-radius, edge);
    rim.lineTo(-radius * 0.7, bend);
    rim.quadraticCurveTo(0, 2 * centre - bend, radius * 0.7, bend);
    rim.lineTo(radius, edge);
    const inside = new Path2D(rim);
    inside.lineTo(radius + 10, -5);
    inside.lineTo(120, -100);
    inside.lineTo(120, -320);
    inside.lineTo(-120, -320);
    inside.lineTo(-120, -100);
    inside.lineTo(-radius - 10, -5);
    inside.closePath();
    if (shoeId === 16) {
      // The pink Mary Janes show a second patch of sock below the strap.
      inside.moveTo(-33, 57);
      inside.quadraticCurveTo(0, 49, 33, 57);
      inside.lineTo(33, 69);
      inside.quadraticCurveTo(0, 82, -33, 69);
      inside.closePath();
    }
    g.clip(inside);

    // Boots cover the hem. Trainers leave the stitched hem and a ribbed sock visible.
    if (!boot) {
      g.drawImage(sock, -34, -36, 68, 80);
      if (shoeId === 16) g.drawImage(sock, -37, 45, 74, 80);
      shadow(g, '#47201480', 6, 4);
    }
    const waist = 643 - opening;
    const hem = boot ? 48 : -6;
    g.drawImage(pants, half * pants.width / 2, 0, pants.width / 2, pants.height,
      360 + (half - 1) * 114 - ankle, waist, 114, hem - waist);
    g.strokeStyle = '#340f1038';
    g.lineWidth = 3;
    shadow(g, '#35121399', 5, -2);
    g.stroke(rim);
    g.restore();
  }

  function tuckHair(g, radius, brim) {
    // Clip the crown inside the band in tilted head coordinates.
    g.beginPath();
    g.moveTo(-320, 120);
    g.ellipse(0, -brim + 65, radius, 157, 0, Math.PI, 2 * Math.PI);
    g.lineTo(320, 120);
    g.clip();
  }

  async function make({ friend, look, pose }, displayHeight = 1120) {
    const classic = look.length === 5;
    const ids = look.map((item, part) => Dress.piece(friend, part, item, classic));
    const layers = ids.map((id, part) => id < 0 ? null : load(clothes[Dress.parts[part]][id]));
    const [hands, sock, head, coat, legs, boots, bag, hat] = await Promise.all([
      load(clothes.hands), load(clothes.sock), ...layers
    ]);
    const hair = look[0];
    const [headId, top, , shoes, , hatId] = ids;
    const canvas = document.createElement('canvas');
    // Keep fine stitches and fingers sharp on large, high-density screens.
    // Album composition uses the original 720 × 1120 coordinate system.
    const density = Math.max(1120, Math.min(2000, displayHeight)) / 1120;
    canvas.width = Math.round(720 * density);
    canvas.height = Math.round(1120 * density);
    const g = canvas.getContext('2d');
    g.scale(density, density);
    const [collar, height, wrist] = tops[top];
    const y = 451 - collar * 340;
    const [width, brim, crown, tuckedHats] = hatSeats[friend][hair];
    let hatWidth, hatHeight;
    if (hat) {
      hatWidth = width / hatFit[hatId];
      hatHeight = hatWidth * hat.height / hat.width;
      // Reserve room for the widest tilt so changing pose keeps the same scale.
      const clearance = brim + hatHeight + maxTilt * hatWidth / 2;
      const zoom = Math.min(1, 1048 / (1060 - 439 + clearance));
      g.translate(360, 1060);
      g.scale(zoom, zoom);
      g.translate(-360, -1060);
    }

    // Let the standing leg cover the inner seam of the lifted leg.
    const lifted = [0, -1, 1][pose];
    for (const side of lifted === 1 ? [1, -1] : [-1, 1]) {
      if (side !== lifted) softShadow(g, 360 + side * 78, 1055, 120, 26);
      leg(g, legs, boots, sock, side, side === lifted, shoes);
    }

    shadow(g, '#511f174f', 9, 7);
    g.drawImage(coat, 136, y, 448, height);
    g.shadowColor = 'transparent';
    const wristY = y + height * wrist;
    hand(g, hands, friend, -1, wristY);
    hand(g, hands, friend, 1, wristY, bag, !classic && Dress.usesBackpack(friend));
    const neck = g.createLinearGradient(360, 414, 360, 469);
    neck.addColorStop(0, neckColors[friend][0]);
    neck.addColorStop(1, neckColors[friend][1]);
    oval(g, 360, 422, 40, 42, neck);

    g.translate(360, 439);
    g.rotate(headTilts[pose]);
    const [offset, braid] = chinOffsets[headId] || [0, 0];
    const scale = Math.min(sizes[friend], 427 / (head.height - braid));
    shadow(g, '#38140c52', 12, 8);
    g.save();
    if (hat && crown && (!tuckedHats || tuckedHats.includes(look[5]))) tuckHair(g, crown, brim);
    g.scale(scale, scale);
    g.drawImage(head, -head.width / 2 - offset, -head.height + braid);
    g.restore();
    if (hat) {
      shadow(g, '#39160573', 9, 6);
      g.drawImage(hat, -hatWidth / 2, -brim - hatHeight, hatWidth, hatHeight);
    }
    return canvas;
  }

  return { make, source, load };
})();
