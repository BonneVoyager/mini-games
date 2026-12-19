'use strict';

const girl = (() => {
  // The colored primitive cache in geometry.js uses geometry identity. Keep
  // templates for the finite set of curves and cutouts across outfit changes.
  const seams = new Map();
  function seam(p, color, points, radius) {
    const key = [color, radius, ...points].join(',');
    if (!seams.has(key)) {
      const curve = group();
      line(curve, color, points, radius);
      seams.set(key, curve);
    }
    p.add(seams.get(key).clone());
  }
  const helmets = [
    // Shell, rim, band, highlight
    [pink, rose, blush, 0xff5285],
    [0x9850ef, 0x5816ab, 0xff80bb, 0xc98bff],
    [0xcf7030, 0x873519, 0xffcd86, 0xffa952],
    [0x49bcff, 0x1856c6, 0x6aedff, 0x9fe5ff],
    [0x4ac047, 0x08764e, lemon, 0x9cee66]
  ];
  const faces = [
    // Skin, blush, nose
    [0xffbc8b, 0xff817a, 0xff9d76],
    [0xffd1a6, 0xff9583, 0xffa886],
    [0xdf905e, 0xf86665, 0xcd6445],
    [0xa85b37, 0xe7665b, 0x8c412e],
    [0x783d2d, 0xff7197, 0x9b472f]
  ];
  const hairColors = [
    [hair, chestnut, 0x8c321e],
    [0xe78821, 0xffcb42, 0xb16117],
    [0x2d1929, 0x46252a, 0x29121a],
    [0x42157e, 0x7537c6, 0x531888],
    [0x961655, 0xe33278, 0x870e46]
  ];
  const suit = (jacket, hem, hood, pants, mitt, thumb, scarf, fringe, stripe) => ({
    jacket, hem, hood, pants, mitt, thumb, scarf, fringe, stripe
  });
  const outfits = [
    suit(teal, darkTeal, 0x38e3dc, violet, pink, blush, lemon, gold, 0xff573f),
    suit(0xff4280, rose, 0xff78ad, 0x6635c7, 0x9952f8, 0xc99aff, white, 0xb8dcff, pink),
    suit(0x1768f7, 0x113da7, 0x288bff, navy, 0xff7020, 0xffb526, 0xff7920, 0xde4518, white),
    suit(0xffca1c, 0x262037, 0xffdd2a, 0x262037, 0x312438, 0x574055, 0xffb219, 0xd57305, 0x262037),
    suit(0x25bf81, 0x016046, 0x008c6e, 0x003957, 0xf72d3a, 0xff6763, 0xef273c, 0xbb0f34, white)
  ];
  const spike = new T.CylinderGeometry(0.13, 0.55, 1, 18);
  const boards = [pink, 0x693cde, 0x1588fa, 0xfa3045, 0x00cda4];
  const ear = poly([[-0.17, 0], [0.17, 0], [0, 0.32]], 0.117, 0.05);
  const heart = poly([
    [0, 0.49], [0.24, 0.74], [0.57, 0.74], [0.82, 0.51], [0.82, 0.11],
    [0, -0.75], [-0.82, 0.11], [-0.82, 0.51], [-0.57, 0.74], [-0.24, 0.74]
  ], 0.12, 0.08);
  const bolt = poly([
    [0.03, 0.88], [0.64, 0.88], [0.11, 0.12], [0.6, 0.12],
    [-0.37, -0.97], [-0.1, -0.19], [-0.63, -0.19]
  ], 0.1, 0.052);
  const tree = poly([
    [0, 0.9], [0.62, 0.07], [0.34, 0.07], [0.82, -0.61], [0.16, -0.61],
    [0.16, -0.89], [-0.16, -0.89], [-0.16, -0.61], [-0.82, -0.61], [-0.34, 0.07], [-0.62, 0.07]
  ], 0.1, 0.05);
  const mouth = poly(
    [
      [-0.116, 0.036],
      [-0.056, 0.022],
      [0, 0.018],
      [0.058, 0.022],
      [0.116, 0.036],
      [0.09, -0.028],
      [0.052, -0.066],
      [0, -0.078],
      [-0.053, -0.067],
      [-0.096, -0.027]
    ],
    0.008,
    0.012
  );
  const skiShape = poly([
    [-1.11, 0.04],
    [-1.04, 0],
    [0.98, 0],
    [1.23, 0.061],
    [1.36, 0.129],
    [1.45, 0.29],
    [1.43, 0.322],
    [1.39, 0.319],
    [1.29, 0.194],
    [1.13, 0.124],
    [0.95, 0.088],
    [-1.11, 0.088]
  ], 0.195, 0.02);

  function decorateHelmet(p, hat) {
    const [shell, rim] = helmets[hat];
    for (const s of [-1, 1]) {
      const side = group(p, 0.463 * s, 0.747, -0.122);
      side.rotation.z = -s * 0.42;
      if (hat === 1) {
        make(side, ear, shell);
        make(side, ear, 0xff76ad, 0, 0.05, 0.113, 0.59, 0.61, 0.29);
      } else if (hat === 2) {
        ball(side, rim, 0, 0.105, 0, 0.235, 0.233, 0.112);
        ball(side, shell, 0, 0.099, 0.028, 0.223, 0.21, 0.112);
        ball(side, 0xffdb92, 0, 0.116, 0.109, 0.142, 0.147, 0.048);
      } else if (hat === 3) {
        side.position.x *= 0.64;
        side.rotation.z = -s * 0.25;
        ball(side, white, 0, 0.215, 0, 0.146, 0.358, 0.117);
        ball(side, 0xff83ab, 0, 0.253, 0.076, 0.085, 0.242, 0.058);
      }
    }
    if (hat === 4) {
      // A centered ridge plus two lower horns give a spiky silhouette head-on.
      function horn(x, y, z, angle, tilt, size) {
        const fin = group(p, x, y, z);
        fin.rotation.set(angle, 0, tilt);
        make(fin, spike, lemon, 0, size / 2, 0, size, size, size);
        ball(fin, lemon, 0, size, 0, size * 0.13);
      }
      for (let i = 0; i < 4; i++) {
        const a = 0.23 - i * 0.5;
        horn(0, 0.312 + 0.548 * cos(a), -0.052 + 0.637 * sin(a), a, 0, 0.361 - i * 0.043);
      }
      for (const s of [-1, 1]) horn(s * 0.37, 0.744, 0, 0.11, -s * 0.6, 0.28);
    }
  }

  function badge(p, x, y, z, size) {
    return make(p, starG, lemon, x, y, z, size, size, 0.042);
  }
  function face(p, { hat, face: expression, hair: style }) {
    const [base, strand, brow] = hairColors[style];
    const [shell, rim, band, highlight] = helmets[hat];
    const [skin, tint, nose] = faces[expression];
    // Soft cheeks and a helmet with goggles parked up on the brim.
    ball(p, base, 0, 0.01, -0.11, 0.657, 0.618, 0.592);
    ball(p, skin, 0, -0.093, 0.103, 0.615, 0.54, 0.579);
    const eyes = [];
    for (let s of [-1, 1]) {
      const cheek = expression === 4
        ? make(p, heart, tint, s * 0.389, -0.244, 0.538, 0.114, 0.095, 0.125)
        : ball(p, tint, s * 0.389, -0.244, 0.536, 0.116, 0.061, 0.025);
      cheek.rotation.y = s * 0.67;
      cheek.rotation.x = 0.22;
      if (expression === 1) {
        for (const [x, y] of [[-0.058, 0], [0, 0.031], [0.058, -0.004]]) {
          ball(p, 0xa74723, s * (0.389 + x), y - 0.244, 0.562 - x * 0.83 + y * 0.19, 0.019);
        }
      } else ball(p, 0xffdba8, s * 0.384, -0.231, 0.559, 0.017, 0.012, 0.014);
      const a = group(p, s * 0.236, -0.104, 0.629);
      a.rotation.y = s * 0.31;
      if (expression === 3 || (expression === 2 && s === 1)) {
        seam(a, 0x2d1322, [[-0.073, -0.018, 0], [0, 0.025, 0.014], [0.073, -0.018, 0]], 0.022);
      } else {
        ball(a, 0x431d25, 0, 0, 0, 0.068, 0.115, 0.035);
        ball(a, 0x28182a, 0, 0.018, 0.012, 0.064, 0.089, 0.033);
        ball(a, white, -0.019, 0.054, 0.044, 0.023, 0.024, 0.009);
        ball(a, 0xffdfc5, 0.021, -0.046, 0.036, 0.012, 0.013, 0.007);
        seam(
          a,
          0x371824,
          [
            [s * 0.024, 0.061, 0],
            [s * 0.063, 0.088, 0],
            [s * 0.073, 0.103, 0]
          ],
          0.012
        );
        eyes.push(a);
      }
      seam(
        p,
        brow,
        [
          [s * 0.168, 0.082, 0.6],
          [s * 0.225, 0.108, 0.582],
          [s * 0.287, 0.096, 0.548]
        ],
        0.021
      );
      ball(p, base, s * 0.534, 0.017, 0.279, 0.087, 0.231, 0.093).rotation.z = s * 0.1;
      ball(p, rim, s * 0.624, -0.079, -0.012, 0.12, 0.211, 0.218);
      ball(p, shell, s * 0.676, -0.063, -0.01, 0.102, 0.184, 0.198);
      ball(p, hat ? highlight : 0xffaec1, s * 0.732, -0.046, 0.005, 0.056, 0.104, 0.116);
    }
    ball(p, nose, 0, -0.204, 0.675, 0.055, 0.034, 0.033);
    let smile = group(p, 0, -0.341, 0.623);
    smile.rotation.x = 0.32;
    if (expression === 3) smile.scale.set(1.25, 1.44, 1);
    make(smile, mouth, 0x682031);
    ball(smile, 0xff7080, 0.003, -0.049, 0.016, 0.064, 0.028, 0.013);
    seam(
      smile,
      white,
      [
        [-0.081, 0.018, 0.021],
        [0, 0.008, 0.021],
        [0.079, 0.018, 0.021]
      ],
      0.012
    );
    for (let [x, y, z, a, b, r] of [
      [-0.35, 0.211, 0.47, 0.12, 0.23, -0.76],
      [-0.1, 0.258, 0.542, 0.127, 0.234, -0.93],
      [0.27, 0.254, 0.489, 0.108, 0.255, 0.88],
      [0.46, 0.173, 0.351, 0.087, 0.2, 0.35]
    ]) {
      ball(p, strand, x, y, z, a, b, 0.111).rotation.z = r;
    }
    ball(p, rim, 0, 0.28, -0.04, 0.745, 0.609, 0.707);
    ball(p, shell, 0, 0.33, -0.052, 0.748, 0.599, 0.721);
    ball(p, highlight, -0.168, 0.825, 0.105, 0.28, 0.057, 0.23).rotation.z = 0.26;
    // The band wraps all the way around the helmet.
    ball(p, navy, 0, 0.392, -0.051, 0.768, 0.15, 0.748);
    ball(p, 0xfffaf3, 0, 0.393, -0.052, 0.777, 0.117, 0.752);
    ball(p, band, 0, 0.395, -0.052, 0.782, 0.057, 0.76);
    let g = group(p, 0, 0.409, 0.607);
    g.rotation.x = -0.22;
    for (let s of [-1, 1]) {
      let lens = group(g, s * 0.299, 0, -0.016);
      lens.rotation.y = s * 0.35;
      lens.rotation.z = s * 0.1;
      ball(lens, rim, 0, 0, -0.012, 0.373, 0.262, 0.111);
      ball(lens, white, 0, 0, 0.033, 0.371, 0.256, 0.127);
      ball(lens, navy, 0, 0, 0.083, 0.324, 0.213, 0.112);
      ball(lens, 0x0370bc, 0, 0, 0.096, 0.301, 0.188, 0.116);
      ball(lens, 0x18bce7, 0, -0.046, 0.123, 0.275, 0.14, 0.092);
      ball(lens, 0x70efff, 0, -0.096, 0.142, 0.222, 0.081, 0.069);
      for (let k = 0; k < 2; k++)
        ball(
          lens,
          k ? 0xa9ffff : white,
          -0.109 + 0.104 * k,
          0.025,
          0.21,
          0.019 + 0.015 * (1 - k),
          0.131 - 0.033 * k,
          0.011
        ).rotation.z = -0.54;
      const stud = badge(p, 0.748 * s, 0.329, -0.018, 0.126);
      stud.rotation.y = (s * PI) / 2;
    }
    ball(g, white, 0, 0.045, 0.086, 0.099, 0.063, 0.071);
    for (let i = -1; i < 2; i++)
      ball(p, rim, i * 0.161, 0.821, -0.411, 0.038, 0.024, 0.093).rotation.x = 0.64;
    badge(p, 0, 0.106, -0.752, 0.18).rotation.y = PI;
    if (hat) decorateHelmet(p, hat);
    return eyes;
  }
  function hairstyle(parent, s, style) {
    const [base, strand] = hairColors[style];
    let b = group(parent, s * 0.487, -0.27, -0.245);
    if (style === 1) {
      ball(b, pink, 0, -0.123, 0, 0.172, 0.081, 0.15);
      ball(b, base, 0, -0.387, -0.062, 0.19, 0.295, 0.152);
      ball(b, strand, s * 0.051, -0.409, 0.021, 0.19, 0.281, 0.152);
      ball(b, strand, s * 0.136, -0.58, 0, 0.112, 0.194, 0.113).rotation.z = 0.76 * s;
      badge(b, 0, -0.123, 0.144, 0.071);
      return bake(b);
    }
    if (style === 2) {
      b.position.set(s * 0.592, -0.147, -0.29);
      ball(b, pink, 0, -0.088, 0, 0.158, 0.091, 0.172);
      ball(b, base, 0, -0.306, 0, 0.267);
      for (let i = 0; i < 7; i++) {
        const a = i * TAU / 7;
        ball(b, strand, sin(a) * 0.156, -0.311 + cos(a) * 0.156, 0.046, 0.139);
      }
      ball(b, strand, 0, -0.312, 0.158, 0.144);
      return bake(b);
    }
    if (style === 3) {
      b.position.set(0.44 * s, -0.125, -0.183);
      ball(b, base, 0, -0.135, -0.087, 0.255, 0.344, 0.369);
      ball(b, strand, s * 0.113, -0.191, 0.13, 0.165, 0.288, 0.188);
      ball(b, strand, s * 0.103, -0.195, -0.146, 0.151, 0.275, 0.243);
      badge(b, s * 0.18, -0.268, 0.302, 0.094);
      return bake(b);
    }
    if (style === 4) {
      for (let i = 0; i < 5; i++) {
        const radius = 0.164 - i * 0.016;
        ball(b, base, 0, -0.112 * i, -0.011, radius);
        ball(b, strand, s * sin(i * 2.3) * 0.105, -0.122 * i, 0.047, radius);
      }
      return bake(b);
    }
    for (let i = 0; i < 4; i++) {
      let r = 0.16 - i * 0.012;
      for (let k of [-1, 1])
        ball(
          b,
          k > 0 ? strand : base,
          s * k * 0.052,
          -0.105 * i - 0.083,
          k * 0.031,
          r * 0.73,
          r * 0.96,
          r * 0.82
        ).rotation.z = s * k * 0.55;
    }
    ball(b, gold, 0, -0.503, 0, 0.133, 0.067, 0.117);
    ball(b, strand, 0.028 * s, -0.6, 0, 0.119, 0.13, 0.093).rotation.z = 0.58 * s;
    ball(b, base, -0.046 * s, -0.596, -0.032, 0.073, 0.114, 0.09).rotation.z = -0.23 * s;
    return bake(b);
  }
  function scarfTail(parent, len, { scarf, fringe, stripe }) {
    const o = group(parent, 0, 1.4, -0.17);
    for (let i = 0; i < 10; i++) {
      const n = i / 9;
      let m = box(
        o,
        i === 6 || i === 8 ? stripe : scarf,
        0,
        0.074 * sin(n * 6),
        -n * len,
        0.206,
        0.063,
        len * 0.153
      );
      m.rotation.x = Math.atan((0.4 * cos(n * 6)) / len);
    }
    for (let i = -2; i <= 2; i++)
      stick(o, fringe, [i * 0.044, -0.02, -len], [i * 0.047, -0.005, -len - 0.127], 0.017);
    return bake(o);
  }
  function ski(p, skis, { jacket, hem }) {
    let m = make(p, skiShape, boards[skis]);
    m.rotation.y = -PI / 2;
    box(p, navy, 0, -0.016, -0.024, 0.23, 0.031, 2.035);
    box(p, white, 0, 0.059, -0.014, 0.24, 0.029, 1.99);
    for (let j of [-1, 1]) {
      if (skis === 0) {
        for (let i = 0; i < 2; i++)
          box(p, i ? white : lemon, 0, 0.109, j * (0.891 - i * 0.136), 0.24, 0.012, 0.077);
      } else if (skis === 1) {
        for (let z of [0.568, 0.854])
          badge(p, 0, 0.111, j * z, 0.11).rotation.x = -PI / 2;
      } else if (skis === 2) {
        make(p, bolt, lemon, 0, 0.11, j * 0.714, 0.157, 0.286, 0.066).rotation.x = PI * j / 2;
      } else if (skis === 3) {
        for (let z of [0.54, 0.741, 0.94]) cyl(p, white, 0, 0.111, j * z, 0.072, 0.015);
      } else {
        for (let z of [0.56, 0.814])
          for (let side of [-1, 1])
            box(p, navy, side * 0.051, 0.109, j * z, 0.142, 0.012, 0.071).rotation.y = side * 0.58;
      }
    }
    if (skis) {
      // The upturned tip shows the same symbol from the front.
      const tip = group(p, 0, 0.209, 1.43);
      tip.rotation.x = 0.51;
      if (skis === 1) badge(tip, 0, 0, 0, 0.084);
      if (skis === 2) make(tip, bolt, lemon, 0, 0, 0, 0.104, 0.102, 0.043);
      if (skis === 3) ball(tip, white, 0, 0, 0, 0.066, 0.066, 0.011);
      if (skis === 4) {
        for (const side of [-1, 1])
          box(tip, navy, side * 0.044, 0, 0, 0.125, 0.059, 0.012).rotation.z = -side * 0.63;
      }
    }
    box(p, navy, 0, 0.156, 0, 0.246, 0.13, 0.693);
    ball(p, white, 0, 0.229, 0.069, 0.17, 0.163, 0.362);
    ball(p, jacket, 0, 0.332, -0.024, 0.172, 0.191, 0.212);
    for (let j = 0; j < 2; j++) box(p, white, 0, 0.307 + 0.088 * j, 0.146, 0.299, 0.053, 0.079);
    cyl(p, hem, 0, 0.406, 0, 0.19, 0.085);
  }

  function jacketMark(coat, outfit, back) {
    const patch = group(coat, back ? 0 : 0.161, back ? 1.204 : 1.211, back ? -0.542 : 0.359);
    patch.rotation.y = back ? PI : 0.39;
    const size = back ? 0.143 : 0.098;
    if (outfit === 0) badge(patch, 0, 0, 0, size);
    if (outfit === 1) make(patch, heart, white, 0, 0, 0, size, size, 0.064);
    if (outfit === 2) make(patch, bolt, 0xff8a18, 0, 0, 0, size, size, 0.077);
    if (outfit === 4) make(patch, tree, white, 0, 0, 0, size, size, 0.074);
  }

  function skier(look) {
    const { hair: style, skis, outfit } = look;
    const { jacket, hem, hood, pants, mitt, thumb, scarf, fringe } = outfits[outfit];
    let root = group(),
      pelvis = group(root),
      torso = group(pelvis),
      head = group(torso, 0, 1.967, 0.023);
    let eyes = face(head, look);
    for (let a of eyes) head.remove(a);
    bake(head);
    eyes.forEach((e) => head.add(bake(e)));
    const locks = [-1, 1].map((s) => hairstyle(head, s, style));
    let coat = group(torso);
    ball(coat, pants, 0, 0.829, -0.02, 0.395, 0.243, 0.349);
    ball(coat, hem, 0, 0.938, -0.016, 0.457, 0.191, 0.386);
    const band = outfit === 3 ? hem : outfit === 2 ? white : jacket;
    for (let i = 0; i < 3; i++) {
      ball(coat, i === 1 ? band : jacket, 0, 0.989 + 0.15 * i, 0, 0.453 - i * 0.021, 0.203, 0.39 - i * 0.018);
    }
    seam(
      coat,
      white,
      [
        [0, 0.902, 0.359],
        [0, 1.086, 0.383],
        [0, 1.39, 0.321]
      ],
      0.022
    );
    for (let s of [-1, 1])
      seam(
        coat,
        hem,
        [
          [s * 0.3, 1.138, 0.274],
          [s * 0.235, 1.035, 0.328],
          [s * 0.211, 1.013, 0.335]
        ],
        0.023
      );
    ball(coat, fringe, 0, 1.415, 0, 0.474, 0.145, 0.407);
    ball(coat, scarf, 0, 1.513, 0.016, 0.486, 0.129, 0.421);
    ball(coat, hem, 0, 1.194, -0.29, 0.408, 0.261, 0.219);
    ball(coat, hood, 0, 1.219, -0.306, 0.407, 0.224, 0.227);
    if (outfit === 3) {
      for (let h of [1.124, 1.297])
        ball(coat, hem, 0, h, -0.324, 0.389, 0.047, 0.228);
    } else {
      jacketMark(coat, outfit, true);
      if (outfit) jacketMark(coat, outfit, false);
    }
    bake(coat);
    let legs = [],
      arms = [],
      tails = [scarfTail(torso, 1.29, outfits[outfit]), scarfTail(torso, 1.054, outfits[outfit])];
    for (let s of [-1, 1]) {
      let leg = group(root, s * 0.275, 0, 0);
      ski(group(leg), skis, outfits[outfit]);
      stick(leg, pants, [0, 0.423, 0], [s * 0.052, 0.65, 0.131], 0.172, true);
      stick(leg, pants, [s * 0.052, 0.65, 0.131], [-s * 0.043, 0.84, -0.015], 0.191, true);
      bake(leg);
      legs.push(leg);
      let arm = group(torso, s * 0.343, 1.318, 0);
      stick(arm, jacket, [0, 0, 0], [s * 0.234, -0.294, -0.051], 0.157, true);
      stick(arm, jacket, [s * 0.234, -0.294, -0.051], [s * 0.379, -0.351, 0.145], 0.137, true);
      if (band !== jacket)
        stick(arm, band, [s * 0.094, -0.118, -0.021], [s * 0.149, -0.187, -0.033], 0.163);
      stick(arm, hem, [s * 0.348, -0.34, 0.116], [s * 0.396, -0.359, 0.174], 0.144);
      ball(arm, mitt, s * 0.43, -0.363, 0.257, 0.167, 0.157, 0.181);
      ball(arm, thumb, s * 0.357, -0.309, 0.379, 0.096, 0.091, 0.092);
      bake(arm);
      let pole = group(arm, s * 0.442, -0.377, 0.271);
      stick(pole, navy, [0, 0.219, 0], [0, -1.69, 0], 0.025);
      stick(pole, 0xc3ebff, [0, -0.266, 0], [0, -1.397, 0], 0.017);
      cyl(pole, navy, 0, 0.008, 0, 0.049, 0.46);
      cyl(pole, scarf, 0, 0.217, 0, 0.059, 0.054);
      cyl(pole, navy, 0, -1.529, 0, 0.115, 0.041);
      cyl(pole, mitt, 0, -1.501, 0, 0.097, 0.026);
      bake(pole);
      arms.push({ arm, pole });
    }
    function pose(a, jump, lean, bend, menu, trick, progress) {
      const wave = sin(a * 3.25),
        wiggle = sin(a * 5),
        lift = menu ? 0.85 : jump;
      // Take off and land with parallel skis. Lead the spin with the shoulders.
      const spread = trick === 'spread' ? sin(PI * progress) ** 2 : 0;
      const spin = trick === 'spin' ? progress : 0;
      root.rotation.y = TAU * spin * spin * (3 - 2 * spin);
      pelvis.position.y = 0.018 * wave - 0.118 * bend + 0.035 * lift;
      torso.rotation.set(
        menu ? 0.108 : 0.214 - 0.24 * jump + 0.2 * bend,
        menu ? 0.36 : -lean * 0.08 + 0.24 * sin(TAU * spin),
        menu ? -0.125 : -0.25 * lean + wave * 0.044 + 0.065 * jump
      );
      head.rotation.set(
        menu ? -0.088 : -0.135 + 0.063 * wave,
        menu ? 0.176 + 0.078 * sin(a * 1.3) : 0.08 * wave + lean * 0.27,
        menu ? -0.102 + 0.071 * wave : 0.064 * wave - 0.105 * lean
      );
      eyes.forEach((e) => (e.scale.y = 1 - 0.95 * pow(max(0, cos(a * 1.62 - 2.37)), 180)));
      for (let i = 0; i < 2; i++) {
        let s = i * 2 - 1;
        // A short bob swings closer to the neck than long loose hair.
        const swing = style === 3 ? 0.13 : 1;
        locks[i].rotation.set(
          swing * (0.4 + 0.33 * lift + 0.163 * wiggle),
          0.08 * s,
          swing * (s * (0.42 + 0.42 * lift + 0.136 * wave) + lean * 0.28)
        );
        tails[i].rotation.set(
          (menu ? 0.235 + lift * 0.271 + i * 0.23 : 0.05 + lift * 0.21 + i * 0.113) + 0.095 * wave,
          (menu ? -0.85 : 0.67 + 0.33 * lean) + i * (menu ? 0.56 : 0.35) + 0.14 * wiggle,
          0.36 * sin(a * 5 + i)
        );
        const leg = legs[i];
        // Move each boot around its hip as the leg swings outward.
        const opening = 0.48 * spread;
        leg.position.x = s * (0.275 + 0.84 * sin(opening));
        leg.position.y = lift * (0.073 + s * 0.075) + 0.84 * (1 - cos(opening));
        leg.rotation.set(
          -lift * (0.213 + s * 0.055),
          -s * 0.047 + s * lift * 0.084 + lean * 0.073 + s * 0.31 * spread,
          s * (0.04 * lift + opening)
        );
        let { arm, pole } = arms[i];
        arm.rotation.set(
          (menu ? -0.19 : 0.323) - 0.11 * s * wave - lift * (0.29 - 0.22 * s),
          -0.09 * s,
          s * ((menu ? 0.065 : 0.33) + 0.075 * wave + 0.53 * lift + 0.42 * spread) - 0.15 * lean
        );
        const tip = v(
          s * (0.55 + lift * 0.221),
          menu ? -0.771 : -1.269 + 0.55 * lift,
          -1.246 - 0.254 * lift
        ).normalize();
        pole.quaternion
          .copy(arm.quaternion)
          .invert()
          .multiply(new T.Quaternion().setFromUnitVectors(v(0, -1, 0), tip));
      }
    }
    return { root, pose };
  }

  // Camera placement belongs to the persistent root. Only the baked pieces
  // beneath it are replaced. Their material and the source shapes are shared.
  const root = group();
  const keys = ['hat', 'face', 'hair', 'outfit', 'skis'];
  let current, model;
  function dress(look = {}) {
    const next = {};
    for (const key of keys) {
      const id = look[key];
      next[key] = Number.isInteger(id) && id >= 0 && id < 5 ? id : 0;
    }
    if (current && keys.every((key) => current[key] === next[key])) return;
    if (model) {
      model.root.traverse((node) => node.geometry?.dispose());
      root.remove(model.root);
    }
    current = next;
    model = skier(current);
    root.add(model.root);
  }
  dress();
  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)');
  function pose(a, jump, lean, bend, menu, trick, progress) {
    model.pose(a, jump, lean, bend, menu, reduced.matches ? '' : trick, progress);
  }
  return { root, pose, dress };
})();
scene.add(girl.root);
