'use strict';

const group = (parent, x = 0, y = 0, z = 0) => {
  const a = new T.Group();
  a.position.set(x, y, z);
  parent?.add(a);
  return a;
};
const geoMap = new Map();
function make(p, geo, c, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
  let g = geo;
  if (c !== null) {
    const key = geo.uuid + c;
    if (!geoMap.has(key)) {
      const colored = geo.clone(),
        a = new Float32Array(colored.attributes.position.count * 3),
        rgb = new T.Color(c);
      for (let i = 0; i < a.length; i += 3) rgb.toArray(a, i);
      colored.setAttribute('ink', new T.BufferAttribute(a, 3));
      geoMap.set(key, colored);
    }
    g = geoMap.get(key);
  }
  let m = new T.Mesh(g, paint);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  p.add(m);
  return m;
}
const ballG = new T.SphereGeometry(1, 28, 18),
  lumpG = new T.SphereGeometry(1, 12, 8),
  boxG = new T.BoxGeometry(),
  cylG = new T.CylinderGeometry(1, 1, 1, 14),
  dotG = new T.SphereGeometry(1, 8, 6);
const ball = (p, c, x, y, z, a, b = a, d = a, g = ballG) => make(p, g, c, x, y, z, a, b, d);
const lump = (p, c, x, y, z, a, b = a, d = a) => ball(p, c, x, y, z, a, b, d, lumpG);
const box = (p, c, x, y, z, a, b, d) => make(p, boxG, c, x, y, z, a, b, d);
const cyl = (p, c, x, y, z, r, h) => make(p, cylG, c, x, y, z, r, h, r);
const up = v(0, 1, 0);
function stick(p, c, a, b, r, ends = false) {
  let u = v(...a),
    w = v(...b),
    dir = w.clone().sub(u),
    mid = u.clone().lerp(w, 0.5),
    m = cyl(p, c, ...mid.toArray(), r, dir.length());
  m.quaternion.setFromUnitVectors(up, dir.normalize());
  if (ends) {
    lump(p, c, ...a, r);
    lump(p, c, ...b, r);
  }
  return m;
}
function line(p, c, points, r, n = 14) {
  const g = new T.TubeGeometry(new T.CatmullRomCurve3(points.map((q) => v(...q))), n, r, 8, false);
  make(p, g, c);
  lump(p, c, ...points[0], r);
  lump(p, c, ...points[points.length - 1], r);
}
function poly(pts, thickness, bevel, segments = 3) {
  const path = new T.Shape(pts.map(([x, y]) => new T.Vector2(x, y)));
  let g = new T.ExtrudeGeometry(path, {
    depth: thickness,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: segments,
    steps: 1
  });
  g.translate(0, 0, -thickness / 2);
  return g;
}
const starPts = Array.from({ length: 10 }, (_, i) => {
  let r = i % 2 ? 0.485 : 0.94;
  return [sin((i * PI) / 5) * r, cos((i * PI) / 5) * r];
});
function starShape() {
  const path = new T.Shape();
  let mt = (a, b) => a.map((x, j) => mix(x, b[j], 0.2));
  for (let i = 0; i < 10; i++) {
    let p = starPts[i],
      a = mt(p, starPts[(i + 9) % 10]),
      b = mt(p, starPts[(i + 1) % 10]);
    if (!i) path.moveTo(...a);
    else path.lineTo(...a);
    path.quadraticCurveTo(...p, ...b);
  }
  path.closePath();
  const g = new T.ExtrudeGeometry(path, {
    depth: 0.12,
    bevelThickness: 0.092,
    bevelSize: 0.093,
    bevelSegments: 4,
    curveSegments: 5
  });
  g.translate(0, 0, -0.06);
  return g;
}
const starG = starShape();
// Bake rigid sections together so an entire tree or chalet uses one draw call.
function bake(o) {
  o.updateWorldMatrix(true, true);
  const inv = o.matrixWorld.clone().invert(),
    parts = [];
  let len = 0,
    nind = 0;
  o.traverse((m) => {
    if (m.geometry) {
      parts.push(m);
      len += m.geometry.attributes.position.count;
      nind += m.geometry.index?.count || m.geometry.attributes.position.count;
    }
  });
  const a = new Float32Array(len * 3),
    b = new Float32Array(len * 3),
    c = new Float32Array(len * 3),
    ix = len > 65534 ? new Uint32Array(nind) : new Uint16Array(nind);
  let off = 0,
    j = 0,
    tmp = v();
  for (let m of parts) {
    const trans = new T.Matrix4().multiplyMatrices(inv, m.matrixWorld),
      nm = new T.Matrix3().getNormalMatrix(trans),
      g = m.geometry,
      { position, normal, ink } = g.attributes;
    for (let i = 0; i < position.count; i++) {
      tmp
        .fromBufferAttribute(position, i)
        .applyMatrix4(trans)
        .toArray(a, 3 * (off + i));
      tmp
        .fromBufferAttribute(normal, i)
        .applyNormalMatrix(nm)
        .toArray(b, 3 * (off + i));
    }
    c.set(ink.array, off * 3);
    if (g.index) {
      for (let k of g.index.array) ix[j++] = off + k;
    } else for (let k = 0; k < position.count; k++) ix[j++] = off + k;
    off += position.count;
  }
  let g = new T.BufferGeometry();
  for (let [n, ar] of [
    ['position', a],
    ['normal', b],
    ['ink', c]
  ])
    g.setAttribute(n, new T.BufferAttribute(ar, 3));
  g.setIndex(new T.BufferAttribute(ix, 1));
  o.clear();
  make(o, g, null);
  return o;
}
const pink = 0xff2867,
  rose = 0xb71855,
  blush = 0xff6497,
  navy = 0x202252,
  violet = 0x5131ab,
  teal = 0x10cfc5,
  darkTeal = 0x008eaa,
  gold = 0xffb210,
  lemon = 0xffdf25,
  white = 0xfffdff,
  hair = 0x9b3b20,
  chestnut = 0xc45223;
function prize() {
  let o = group();
  make(o, starG, 0xffa100);
  make(o, starG, 0xffdc08, 0, 0.026, 0.057, 0.91, 0.91, 0.84);
  ball(o, 0xfffaac, -0.105, 0.485, 0.197, 0.052, 0.164, 0.026).rotation.z = -0.42;
  ball(o, white, -0.448, 0.187, 0.198, 0.095, 0.037, 0.024).rotation.z = 0.22;
  return bake(o);
}
const prizeModel = prize();
function surface(verts, indices, colors) {
  let g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
  g.setAttribute('ink', new T.Float32BufferAttribute(colors, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}
function shade(p, x, z, rx, rz, y = 0.012, inner = 0x9abced, outer = 0xe7f5ff) {
  const pos = [0, 0, 0],
    ix = [],
    c = [...new T.Color(inner).toArray()];
  for (let i = 0; i < 22; i++) {
    let t = (i * TAU) / 22;
    pos.push(cos(t), 0, sin(t));
    c.push(...new T.Color(outer).toArray());
    ix.push(0, 1 + ((i + 1) % 22), i + 1);
  }
  return make(p, surface(pos, ix, c), null, x, y, z, rx, 1, rz);
}
