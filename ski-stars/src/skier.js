'use strict';

const girl = (() => {
  function badge(p, x, y, z, size) {
    return make(p, starG, lemon, x, y, z, size, size, 0.042);
  }
  function face(p) {
    // Soft cheeks and a helmet with goggles parked up on the brim.
    ball(p, hair, 0, 0.01, -0.11, 0.657, 0.618, 0.592);
    ball(p, 0xffbc8b, 0, -0.093, 0.103, 0.615, 0.54, 0.579);
    const eyes = [];
    for (let s of [-1, 1]) {
      const cheek = ball(p, 0xff817a, s * 0.389, -0.244, 0.536, 0.116, 0.061, 0.025);
      cheek.rotation.y = s * 0.67;
      cheek.rotation.x = 0.22;
      ball(p, 0xffdba8, s * 0.384, -0.231, 0.559, 0.017, 0.012, 0.014);
      const a = group(p, s * 0.236, -0.104, 0.629);
      a.rotation.y = s * 0.31;
      ball(a, 0x431d25, 0, 0, 0, 0.068, 0.115, 0.035);
      ball(a, 0x28182a, 0, 0.018, 0.012, 0.064, 0.089, 0.033);
      ball(a, white, -0.019, 0.054, 0.044, 0.023, 0.024, 0.009);
      ball(a, 0xffdfc5, 0.021, -0.046, 0.036, 0.012, 0.013, 0.007);
      line(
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
      line(
        p,
        0x8c321e,
        [
          [s * 0.168, 0.082, 0.6],
          [s * 0.225, 0.108, 0.582],
          [s * 0.287, 0.096, 0.548]
        ],
        0.021
      );
      ball(p, hair, s * 0.534, 0.017, 0.279, 0.087, 0.231, 0.093).rotation.z = s * 0.1;
      ball(p, rose, s * 0.624, -0.079, -0.012, 0.12, 0.211, 0.218);
      ball(p, pink, s * 0.676, -0.063, -0.01, 0.102, 0.184, 0.198);
      ball(p, 0xffaec1, s * 0.732, -0.046, 0.005, 0.056, 0.104, 0.116);
    }
    ball(p, 0xff9d76, 0, -0.204, 0.675, 0.055, 0.034, 0.033);
    let smile = group(p, 0, -0.341, 0.623);
    smile.rotation.x = 0.32;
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
    make(smile, mouth, 0x682031);
    ball(smile, 0xff7080, 0.003, -0.049, 0.016, 0.064, 0.028, 0.013);
    line(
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
      ball(p, chestnut, x, y, z, a, b, 0.111).rotation.z = r;
    }
    ball(p, rose, 0, 0.28, -0.04, 0.745, 0.609, 0.707);
    ball(p, pink, 0, 0.33, -0.052, 0.748, 0.599, 0.721);
    ball(p, 0xff5285, -0.168, 0.825, 0.105, 0.28, 0.057, 0.23).rotation.z = 0.26;
    // The band wraps all the way around the helmet.
    ball(p, navy, 0, 0.392, -0.051, 0.768, 0.15, 0.748);
    ball(p, 0xfffaf3, 0, 0.393, -0.052, 0.777, 0.117, 0.752);
    ball(p, blush, 0, 0.395, -0.052, 0.782, 0.057, 0.76);
    let g = group(p, 0, 0.409, 0.607);
    g.rotation.x = -0.22;
    for (let s of [-1, 1]) {
      let lens = group(g, s * 0.299, 0, -0.016);
      lens.rotation.y = s * 0.35;
      lens.rotation.z = s * 0.1;
      ball(lens, rose, 0, 0, -0.012, 0.373, 0.262, 0.111);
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
      ball(p, rose, i * 0.161, 0.821, -0.411, 0.038, 0.024, 0.093).rotation.x = 0.64;
    badge(p, 0, 0.106, -0.752, 0.18).rotation.y = PI;
    return eyes;
  }
  function braid(parent, s) {
    let b = group(parent, s * 0.487, -0.27, -0.245);
    for (let i = 0; i < 4; i++) {
      let r = 0.16 - i * 0.012;
      for (let k of [-1, 1])
        ball(
          b,
          k > 0 ? chestnut : hair,
          s * k * 0.052,
          -0.105 * i - 0.083,
          k * 0.031,
          r * 0.73,
          r * 0.96,
          r * 0.82
        ).rotation.z = s * k * 0.55;
    }
    ball(b, gold, 0, -0.503, 0, 0.133, 0.067, 0.117);
    ball(b, chestnut, 0.028 * s, -0.6, 0, 0.119, 0.13, 0.093).rotation.z = 0.58 * s;
    ball(b, hair, -0.046 * s, -0.596, -0.032, 0.073, 0.114, 0.09).rotation.z = -0.23 * s;
    return bake(b);
  }
  function scarfTail(parent, len) {
    const o = group(parent, 0, 1.4, -0.17);
    for (let i = 0; i < 10; i++) {
      const n = i / 9;
      let m = box(
        o,
        i === 6 || i === 8 ? 0xff573f : lemon,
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
      stick(o, gold, [i * 0.044, -0.02, -len], [i * 0.047, -0.005, -len - 0.127], 0.017);
    return bake(o);
  }
  function ski(p) {
    const shape = [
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
    ];
    const g = poly(shape, 0.195, 0.02);
    let m = make(p, g, pink);
    m.rotation.y = -PI / 2;
    box(p, navy, 0, -0.016, -0.024, 0.23, 0.031, 2.035);
    box(p, white, 0, 0.059, -0.014, 0.24, 0.029, 1.99);
    for (let j of [-1, 1])
      for (let i = 0; i < 2; i++)
        box(p, i ? white : lemon, 0, 0.109, j * (0.891 - i * 0.136), 0.24, 0.012, 0.077);
    box(p, navy, 0, 0.156, 0, 0.246, 0.13, 0.693);
    ball(p, white, 0, 0.229, 0.069, 0.17, 0.163, 0.362);
    ball(p, teal, 0, 0.332, -0.024, 0.172, 0.191, 0.212);
    for (let j = 0; j < 2; j++) box(p, white, 0, 0.307 + 0.088 * j, 0.146, 0.299, 0.053, 0.079);
    cyl(p, darkTeal, 0, 0.406, 0, 0.19, 0.085);
    return bake(p);
  }
  function skier() {
    let root = group(),
      pelvis = group(root),
      torso = group(pelvis),
      head = group(torso, 0, 1.967, 0.023);
    let eyes = face(head);
    for (let a of eyes) head.remove(a);
    bake(head);
    eyes.forEach((e) => head.add(bake(e)));
    let braids = [braid(head, -1), braid(head, 1)];
    let coat = group(torso);
    ball(coat, violet, 0, 0.829, -0.02, 0.395, 0.243, 0.349);
    ball(coat, darkTeal, 0, 0.938, -0.016, 0.457, 0.191, 0.386);
    for (let i = 0; i < 3; i++)
      ball(coat, teal, 0, 0.989 + 0.15 * i, 0, 0.453 - i * 0.021, 0.203, 0.39 - i * 0.018);
    line(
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
      line(
        coat,
        darkTeal,
        [
          [s * 0.3, 1.138, 0.274],
          [s * 0.235, 1.035, 0.328],
          [s * 0.211, 1.013, 0.335]
        ],
        0.023
      );
    ball(coat, gold, 0, 1.415, 0, 0.474, 0.145, 0.407);
    ball(coat, lemon, 0, 1.513, 0.016, 0.486, 0.129, 0.421);
    ball(coat, darkTeal, 0, 1.194, -0.29, 0.408, 0.261, 0.219);
    ball(coat, 0x38e3dc, 0, 1.219, -0.306, 0.407, 0.224, 0.227);
    const patch = badge(coat, 0, 1.204, -0.542, 0.143);
    patch.rotation.y = PI;
    bake(coat);
    let legs = [],
      arms = [],
      tails = [scarfTail(torso, 1.29), scarfTail(torso, 1.054)];
    for (let s of [-1, 1]) {
      let leg = group(root, s * 0.275, 0, 0);
      ski(group(leg));
      stick(leg, violet, [0, 0.423, 0], [s * 0.052, 0.65, 0.131], 0.172, true);
      stick(leg, violet, [s * 0.052, 0.65, 0.131], [-s * 0.043, 0.84, -0.015], 0.191, true);
      bake(leg);
      legs.push(leg);
      let arm = group(torso, s * 0.343, 1.318, 0);
      stick(arm, teal, [0, 0, 0], [s * 0.234, -0.294, -0.051], 0.157, true);
      stick(arm, teal, [s * 0.234, -0.294, -0.051], [s * 0.379, -0.351, 0.145], 0.137, true);
      stick(arm, darkTeal, [s * 0.348, -0.34, 0.116], [s * 0.396, -0.359, 0.174], 0.144);
      ball(arm, pink, s * 0.43, -0.363, 0.257, 0.167, 0.157, 0.181);
      ball(arm, blush, s * 0.357, -0.309, 0.379, 0.096, 0.091, 0.092);
      bake(arm);
      let pole = group(arm, s * 0.442, -0.377, 0.271);
      stick(pole, navy, [0, 0.219, 0], [0, -1.69, 0], 0.025);
      stick(pole, 0xc3ebff, [0, -0.266, 0], [0, -1.397, 0], 0.017);
      cyl(pole, navy, 0, 0.008, 0, 0.049, 0.46);
      cyl(pole, lemon, 0, 0.217, 0, 0.059, 0.054);
      cyl(pole, navy, 0, -1.529, 0, 0.115, 0.041);
      cyl(pole, pink, 0, -1.501, 0, 0.097, 0.026);
      bake(pole);
      arms.push({ arm, pole });
    }
    function pose(a, jump, lean, bend, menu) {
      const wave = sin(a * 3.25),
        wiggle = sin(a * 5),
        lift = menu ? 0.85 : jump;
      pelvis.position.y = 0.018 * wave - 0.118 * bend + 0.035 * lift;
      torso.rotation.set(
        menu ? 0.108 : 0.214 - 0.24 * jump + 0.2 * bend,
        menu ? 0.36 : -lean * 0.08,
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
        braids[i].rotation.set(
          0.4 + 0.33 * lift + 0.163 * wiggle,
          0.08 * s,
          s * (0.42 + 0.42 * lift + 0.136 * wave) + lean * 0.28
        );
        tails[i].rotation.set(
          (menu ? 0.235 + lift * 0.271 + i * 0.23 : 0.05 + lift * 0.21 + i * 0.113) + 0.095 * wave,
          (menu ? -0.85 : 0.67 + 0.33 * lean) + i * (menu ? 0.56 : 0.35) + 0.14 * wiggle,
          0.36 * sin(a * 5 + i)
        );
        const leg = legs[i];
        leg.position.y = lift * (0.073 + s * 0.075);
        leg.rotation.set(
          -lift * (0.213 + s * 0.055),
          -s * 0.047 + s * lift * 0.084 + lean * 0.073,
          s * 0.04 * lift
        );
        let { arm, pole } = arms[i];
        arm.rotation.set(
          (menu ? -0.19 : 0.323) - 0.11 * s * wave - lift * (0.29 - 0.22 * s),
          -0.09 * s,
          s * ((menu ? 0.065 : 0.33) + 0.075 * wave + 0.53 * lift) - 0.15 * lean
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
  return skier();
})();
scene.add(girl.root);
