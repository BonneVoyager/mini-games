'use strict';

const coverStars = [0, 1, 2].map(() => place(cover, prizeModel, 0, 0, 0));
const snowPieces = Array.from({ length: 88 }, (_, i) => make(cover, i < 19 ? lumpG : dotG, white));
const introDust = seeded(284);
const spray = snowPieces.map((o, i) => [introDust(), introDust(), introDust(), introDust()]);
const coverGround = new T.PlaneGeometry(136, 122, 16, 24).rotateX(-PI / 2);
const previewGround = new T.PlaneGeometry(90, 80, 10, 16).rotateX(-PI / 2);
function cameraPlace(o, x, y, depth, r) {
  const fh = 2 * Math.tan((camera.fov * PI) / 360) * depth;
  o.position
    .set((x - 0.5) * fh * camera.aspect, (0.5 - y) * fh, -depth)
    .applyQuaternion(camera.quaternion)
    .add(camera.position);
  o.scale.setScalar(fh * r);
}
function coverLayout() {
  setCam(39, 0, 3.54, 8.2, tall ? 0.008 : 0.08);
  decor.clear();
  const slope = tall ? 0.06 : 0.082;
  make(decor, coverGround, 0xd5e9ff, 0, -0.033, -53.36).rotation.z = slope;
  const add = (name, x, z, size, angle) => place(decor, name, x, slope * x - 0.09, z, size, angle);
  let r = seeded(9128);
  for (let i = 0; i < 28; i++) {
    let x = -31 + i * 2.36;
    add(i % 2 ? 'tree' : 'spruce', x, -17 - r() * 9, 0.45 + r() * 0.91, r() * 6);
  }
  for (let i = 0; i < 10; i++) {
    const x = (i < 5 ? -1 : 1) * (2.6 + (i % 5) * 2.12);
    add(i % 2 ? 'tree' : 'spruce', x, -7 - r() * 6, 0.52 + r() * 0.542, r() * 6);
  }
  let q = clamp(W / H, 1.03, 2.26);
  add('house', tall ? 2.79 : 5.58 * q, -9.6, tall ? 0.515 : 0.713, -0.52);
  add('fence', tall ? 2.28 : 3.72 * q, -5.7, 0.727, 0.837);
  add('tree', tall ? 3.6 : 4.7 * q, -2.14, 1.22, 0.72);
  add('spruce', tall ? -2.64 : -3.86 * q, -2.46, 1.48, 0.21);
  add('tree', tall ? -3.12 : -5.28 * q, -5.44, 1, 0.59);
  add('fence', -4.13 * q, -4.8, 0.749, 0.386);
  add('spruce', tall ? 2.4 : 3.165 * q, 1.12, 0.517, 0);
  add('tree', -3.49 * q, 0.44, 0.695, 1.07);
  for (let i = 0; i < 24; i++) {
    const x = (i % 2 ? 1 : -1) * q * (2.451 + r() * 6),
      z = -6 + r() * 7;
    lump(
      decor,
      0xf8fdff,
      x,
      x * slope - 0.132,
      z,
      0.61 + r() * 0.899,
      0.116 + r() * 0.341,
      0.641 + r() * 0.816
    );
  }
}
function menuPose(dt = 0) {
  const dressing = mode === 'closet';
  if (dressing) {
    const size = tall ? min(0.113, (W / H) * 0.22) : min(0.196, (W / H) * 0.125);
    cameraPlace(girl.root, tall ? 0.5 : 0.754, tall ? 0.269 : 0.51, 7.3, size);
    girl.root.rotation.set(0.04, wardrobe.turn(dt) - 0.73, 0.035, 'ZXY');
    const center = v(0, 1.37, 0).multiplyScalar(girl.root.scale.x);
    girl.root.position.sub(center.applyQuaternion(girl.root.quaternion));
    girl.pose(time, 0, 0, 0, true);
    return;
  }
  const bob = 0.009 * sin(time * 2.87),
    k = clamp(W / H / 1.53, 0.76, 1.06);
  const x = tall ? 0.512 : 0.7,
    y = tall ? (mode === 'menu' ? 0.48 : 0.519) : 0.505,
    sz = tall ? min(mode === 'menu' ? 0.128 : 0.141, (W / H) * 0.235) : 0.2 * k;
  cameraPlace(girl.root, x, y, 7.3, sz);
  let center = v(0, 1.374, 0);
  girl.root.rotation.order = 'ZXY';
  girl.root.rotation.set(0.013, -0.979, -0.162 + 0.036 * sin(time * 2));
  girl.root.position.sub(center.multiplyScalar(girl.root.scale.x).applyQuaternion(girl.root.quaternion));
  girl.root.position.y += bob * 5.5;
  girl.pose(time, 0, 0, 0, true);
  const arr = tall
    ? [
        [0.18, 0.49, 0.039],
        [0.828, 0.396, 0.048],
        [0.857, 0.581, 0.029]
      ]
    : [
        [0.534, 0.336, 0.052],
        [0.912, 0.256, 0.063],
        [0.471, 0.749, 0.041]
      ];
  coverStars.forEach((o, i) => {
    const [a, b, r] = arr[i];
    cameraPlace(o, a, b + sin(time * 2.26 + i) * 0.013, 6.17, min(r, ((r * W) / H) * 1.51));
    o.rotation.set(-0.102, 0.25 * sin(time * 2.12 + i * 4), 0.233 * sin(time * 1.96 + i * 3) + 0.121);
  });
  for (let [i, o] of snowPieces.entries()) {
    let [u, b, a, r] = spray[i];
    u = (u + time * 0.31) % 1;
    let sx = x + u * (tall ? 0.53 : 0.415),
      sy = y + sz * (1.71 + u * u * 1.05 - 3.4 * u * b + 0.41 * a);
    cameraPlace(o, sx, sy, 7.34 - a * 1.742, sz * (0.008 + r * r * (i < 19 ? 0.162 : 0.062)) * sin(PI * u));
    o.scale.x *= 1.24;
  }
}
function preview(n, buffer) {
  let thumb = $(levels[n].id).querySelector('canvas'),
    out = thumb.getContext('2d');
  let oldscene = scene,
    oldCam = camera,
    prev = tall;
  scene = new T.Scene();
  camera = new T.PerspectiveCamera(42, 1.6, 0.1, 100);
  camera.position.set(0, 2.4, 8);
  camera.rotation.x = -0.092;
  tall = false;
  backdrop(thumb, n, true);
  tall = prev;
  make(scene, previewGround, n === 4 ? 0x85e2ff : n === 5 ? 0x96aaff : 0xd3eaff, 0, -0.017, -33);
  let rand = seeded(10);
  for (let i = -6; i <= 6; i++) {
    place(scene, 'tree', i * 2.7, 0, -12 - rand() * 6, 0.74 + 0.534 * rand());
  }
  place(scene, 'spruce', -4.11, 0, -2, n ? 1.12 : 1.266, 0.2);
  place(scene, 'tree', 4.72, 0, -3, n ? 0.921 : 1.353, 0.2);
  place(scene, 'tree', -5.8, 0, -4, 1.4);
  if (n === 5) {
    place(scene, 'crystals', 2.92, 0, 0.41, 1.18, -0.26);
    place(scene, 'amethyst', -2.95, 0, -1.42, 0.87, 0.43);
    place(scene, lantern, 1.23, 0, -2.1, 0.73);
  } else if (n === 4) {
    place(scene, 'iceArch', -0.7, 0, -5.95, 0.7);
    place(scene, 'penguin', 1.37, 0, 1.16, 1.2, -0.29);
    place(scene, 'penguin', 2.94, 0, 0.63, 0.79, -0.54);
  } else if (n === 3) {
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++)
        place(scene, 'bridgeRail', side * 2.42, 0, 0.45 - i * 4, 1);
      place(scene, lantern, side * 2.42, 0, 2.45, 0.72);
    }
  } else if (n === 2) {
    place(scene, lantern, 2.38, 0, 1.3, 1.21, 0.2);
    place(scene, lantern, -2.31, 0, -0.331, 1.02, -0.31);
    place(scene, lightString, 0, 0, -4, 0.71);
    place(scene, 'man', 1.33, 0, -3, 0.96, -0.3);
  } else if (n === 1) {
    place(scene, 'house', 0.91, 0, -2.36, 0.9, -0.31);
    place(scene, 'fence', 3.729, 0, 0.54, 0.667, 0.809);
  } else {
    place(scene, 'man', -2.798, 0, 1.014, 1.08, 0.46);
    place(scene, 'tree', 2.93, 0, 1.36, 0.916);
  }
  for (let i = 0; i < 3; i++) {
    let star = place(
      scene,
      prizeModel,
      (n ? -0.71 : 1) * (i % 2 ? 0.28 : 1.13),
      1.01,
      -3.15 + i * 2.825,
      0.436
    );
    star.rotation.z = i * 0.217;
  }
  lighting(n);
  softDraw(buffer);
  out.drawImage(buffer, 0, 0);
  scene = oldscene;
  camera = oldCam;
  lighting(0);
}
