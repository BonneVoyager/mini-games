'use strict';

// Each pickup is baked once and shares its geometry between all six trails.
const rainbowColors = [0xff2657, 0xff870e, 0xffe628, 0x21e287, 0x15bcff, 0x9154ff];
const bonusGlint = poly(
  [[0, 1], [0.19, 0.22], [0.79, 0], [0.19, -0.22], [0, -1], [-0.19, -0.22], [-0.79, 0], [-0.19, 0.22]],
  0.03, 0.01, 1
);
const pickupScale = (star) => star.kind === 'star' ? (star.raised ? 0.921 : 0.832) : 1;
const bonusModels = (() => {
  function rainbowStar() {
    const p = group();
    make(p, starG, violet);
    make(p, starG, white, 0, 0, 0.057, 0.916, 0.916, 0.84);
    // Horizontal slices along the sides of the gold star's silhouette.
    const position = [], indices = [], colors = [];
    for (const [i, [y, radius, color]] of [
      [0.88, 0, 0xff206b], [0.56, 0.17, rainbowColors[0]], [0.385, 0.28, rainbowColors[1]],
      [0.29, 0.855, 0xffc900], [0.13, 0.718, rainbowColors[2]], [-0.06, 0.529, rainbowColors[3]],
      [-0.15, 0.46, 0x13d5c7], [-0.38, 0.495, rainbowColors[4]], [-0.48, 0.51, 0x507bff],
      [-0.727, 0.533, rainbowColors[5]]
    ].entries()) {
      const gap = y < -0.48 ? radius : 0;
      for (const x of [-radius, -gap, gap, radius]) {
        position.push(x, y, 0);
        colors.push(...new T.Color(color).toArray());
      }
      if (i) for (const n of [4 * i, 4 * i + 2]) indices.push(n - 4, n, n + 1, n - 4, n + 1, n - 3);
    }
    make(p, surface(position, indices, colors), null, 0, 0, 0.19, 0.88, 0.88);
    lump(p, white, -0.085, 0.453, 0.196, 0.035, 0.118, 0.02).rotation.z = -0.44;
    make(p, bonusGlint, white, -0.39, 0.127, 0.207, 0.15, 0.15, 0.15);
    return bake(p);
  }

  function magnet() {
    const p = group();
    const arc = (radius) => Array.from({ length: 17 }, (_, i) => {
      const a = i * PI / 16;
      return [-radius * cos(a), -radius * sin(a)];
    });
    const bow = [
      [-0.795, 0.44], ...arc(0.795), [0.795, 0.44],
      [0.365, 0.44], ...arc(0.365).reverse(), [-0.365, 0.44]
    ];
    make(p, poly(bow, 0.26, 0.051), 0xf91c40);
    const tip = poly([[-0.22, 0.13], [0.22, 0.13], [0.22, -0.13], [-0.22, -0.13]], 0.286, 0.047);
    for (const s of [-1, 1]) {
      const x = s * 0.58;
      box(p, 0x20428c, x, 0.443, 0, 0.523, 0.097, 0.368);
      make(p, tip, 0x87d9ff, x, 0.64);
      box(p, white, x, 0.72, 0.189, 0.432, 0.065, 0.01);
    }
    lump(p, white, -0.682, 0.096, 0.183, 0.047, 0.19, 0.02);
    const bolt = [
      [0.047, 0.722], [-0.209, 0.246], [-0.029, 0.246],
      [-0.093, -0.081], [0.218, 0.393], [0.029, 0.393]
    ];
    make(p, poly(bolt, 0.105, 0.025), lemon, 0, 0, 0.079);
    return bake(p);
  }

  function diamond() {
    const p = group();
    const a = [-0.53, 0.647, 0.201], b = [0.53, 0.647, 0.201], c = [0.945, 0.185, 0.201],
      d = [0, -0.847, 0.201], e = [-0.945, 0.185, 0.201],
      l = [-0.39, 0.185, 0.308], r = [0.39, 0.185, 0.308], t = [0, 0.647, 0.226];
    make(p, poly([a, b, c, d, e], 0.26, 0.065), 0x293dba);
    const faces = [], indices = [], colors = [];
    function facet(color, ...points) {
      for (const point of points) {
        faces.push(...point);
        indices.push(indices.length);
        colors.push(...new T.Color(color).toArray());
      }
    }
    facet(0x15cfff, a, e, l);
    facet(0xd0ffff, a, l, t);
    facet(0x51edff, t, l, r);
    facet(0x18aaff, t, r, b);
    facet(0x0080ff, b, r, c);
    facet(0x007eff, e, d, l);
    facet(0x13ceff, l, d, r);
    facet(0x3054fb, r, d, c);
    make(p, surface(faces, indices, colors), null);
    make(p, bonusGlint, white, -0.431, 0.371, 0.339, 0.245, 0.245, 0.245);
    make(p, bonusGlint, white, 0.283, -0.082, 0.339, 0.117, 0.117, 0.117);
    return bake(p);
  }

  return { star: prizeModel, rainbow: rainbowStar(), magnet: magnet(), diamond: diamond() };
})();

// Keep the stripes in one mesh. Sampling the skier's recent positions lets
// the ribbon bend on turns and follow the arc of a jump, even at low fps.
const rainbowTrail = (() => {
  const samples = Array.from({ length: 28 }, () => v());
  const width = rainbowColors.length * 2;
  const positions = [], indices = [], colors = [];
  for (let row = 0; row < samples.length; row++) {
    rainbowColors.forEach((color, band) => {
      const i = row * width + band * 2;
      for (const x of [band, band + 1]) {
        positions.push(x, 0, row);
        colors.push(...new T.Color(color).toArray());
      }
      if (row) indices.push(i - width, i, i + 1, i - width, i + 1, i - width + 1);
    });
  }
  const strip = surface(positions, indices, colors);
  const mesh = make(course, strip, null);
  const shine = Array.from({ length: 8 }, () => make(mesh, bonusGlint, white));
  const points = strip.attributes.position;
  points.setUsage(T.DynamicDrawUsage);
  mesh.visible = false;

  function update(x) {
    if (!run.rainbow) {
      mesh.visible = false;
      return;
    }
    const z = -run.travel, y = run.lift * 0.82 + 0.055;
    if (!mesh.visible) {
      samples.forEach((p) => p.set(x, y, z));
      mesh.visible = true;
    } else if (samples[1].z - z >= 0.18) {
      // Row zero follows every frame, row one starts the saved history.
      samples.unshift(samples.pop());
      samples[1].set(x, y, z);
    }
    samples[0].set(x, y, z);
    const fade = clamp(run.rainbow * 3);
    for (let j = 0; j < samples.length; j++) {
      const p = samples[j];
      const back = p.z - z;
      const r = (0.32 + 0.28 * clamp(back)) * fade * clamp((5 - back) / 1.8);
      const mid = j && j < samples.length - 1 ? (samples[j - 1].x + 2 * p.x + samples[j + 1].x) / 4 : p.x;
      const height = min(p.y, y + back * back * 0.08);
      for (let i = 0; i < width; i++) {
        const dx = (2 * Math.ceil(i / 2)) / rainbowColors.length - 1;
        points.setXYZ(j * width + i, mid + dx * r, height, p.z + 0.34);
      }
    }
    points.needsUpdate = true;
    strip.computeBoundingSphere();
    shine.forEach((o, i) => {
      const p = samples[i * 2 + 3];
      const f = (run.age * 1.6 + i * 0.39) % 1;
      o.visible = p.z - z < 4.5;
      o.position.set(p.x + (i % 2 ? -1 : 1) * (0.43 + 0.27 * f), p.y + f * 0.47, p.z + 0.36);
      o.scale.setScalar(0.126 * sin(f * PI) * fade);
      o.quaternion.copy(camera.quaternion);
    });
  }
  return { mesh, update };
})();

// Two short pulses close in from either side while the magnet is active.
const magneticField = (() => {
  const field = group(course);
  const arc = new T.TorusGeometry(1, 0.028, 5, 15, 1.71);
  for (const color of [0xff2059, 0x00bffe]) {
    const ring = group(field);
    for (const angle of [0, PI]) make(ring, arc, color).rotation.z = angle - 0.855;
    ring.rotation.x = PI / 2;
  }
  return function updateField(x) {
    field.visible = run.magnet > 0;
    if (!field.visible) return;
    field.position.set(x, run.lift + 0.114, -run.travel);
    field.rotation.y = -Math.atan(tangent(run.travel));
    field.children.forEach((ring, i) => {
      const t = (run.age * 1.32 + i / 2) % 1;
      const r = 1.82 - 1.04 * t;
      ring.scale.set(r, r, 1);
      ring.visible = t < 0.91;
    });
  };
})();

const pullRange = 11;
function pullStar(star, dz) {
  const t = run.attracts(star) ? 1 - T.MathUtils.smoothstep(dz, pickupReach, pullRange) : 0;
  const size = 1 - t * 0.58;
  const p = star.mesh.position;
  p.x = mix(pathX(star.distance) + star.lane * laneWidth, girl.root.position.x, t);
  p.y = mix(p.y, run.lift + 2.98, t) + 0.91 * sin(PI * t);
  p.z = mix(-star.distance, -run.travel, t);
  star.mesh.scale.setScalar(pickupScale(star) * size);
  star.shadow.position.set(p.x, 0.018, p.z);
  star.shadow.scale.setScalar(size);
}
