'use strict';

const T = THREE,
  $ = (s) => document.getElementById(s),
  PI = Math.PI,
  TAU = 2 * PI,
  { sin, cos, abs, min, max, sqrt, pow } = Math;
const v = (x, y, z) => new T.Vector3(x, y, z);
const seeded =
  (s = 5) =>
  () =>
    (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
let W,
  H,
  D,
  tall,
  scene = new T.Scene(),
  camera = new T.PerspectiveCamera(42, 1, 0.08, 155),
  sky = $('sky'),
  cv = $('world'),
  fx = $('fx'),
  ctx = fx.getContext('2d');
const uniforms = { sunset: { value: 0 }, moonlight: { value: 0 }, haze: { value: new T.Color(0xc0eaff) } };
function lighting(index) {
  uniforms.sunset.value = index === 3 ? 1.35 : +(index === 1);
  uniforms.moonlight.value = index === 5 ? 0.76 : +(index === 2);
  uniforms.haze.value.setHex([0xc2eaff, 0xffdbcd, 0x5969c7, 0xffce98, 0xacebff, 0x4768c3][index]);
}
const paint = new T.ShaderMaterial({
  uniforms,
  side: T.DoubleSide,
  vertexShader: `attribute vec3 ink;
varying vec3 tint, nrm, pos;
void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  tint=ink;nrm=normalize(normalMatrix*normal);pos=p.xyz;
  gl_Position=projectionMatrix*p;
}`,
  fragmentShader: `varying vec3 tint,nrm,pos;
uniform vec3 haze;
uniform float sunset, moonlight;
void main(){
  vec3 n=normalize(nrm);
  vec3 eye=normalize(-pos);
  vec3 key=vec3(-.46,.75,.47);
  float d=dot(n,key);
  float lit=smoothstep(-.6,.88,d);
  float rim=pow(1.-abs(clamp(dot(n,eye),-1.,1.)),3.);
  vec3 light=mix(vec3(.64,.74,.91),vec3(1.09,1.055,1.015),lit);
  light+=sunset*mix(vec3(.08,-.095,-.024),vec3(.055,-.04,-.125),lit);
  vec3 base=tint*light;
  vec3 col=base+vec3(.02,.035,.065)*(1.-lit)+vec3(.17,.18,.18)*rim*(.55+.45*n.y);
  col+=vec3(.13,.12,.099)*pow(max(0.,dot(n,normalize(key+eye))),36.);
  col+=vec3(.08,.08,.055)*max(0.,n.y)*rim;
  float cool=moonlight*clamp((tint.b-.25)*2.,0.,1.);
  col*=vec3(1.)-cool*vec3(.39,.29,.067);
  gl_FragColor=vec4(mix(col,haze,smoothstep(8.,82.,-pos.z)*.96),1.);
}`
});
let renderer;
try {
  const gl =
    cv.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true }) ||
    cv.getContext('webgl', { alpha: true, antialias: true });
  if (gl) {
    renderer = new T.WebGLRenderer({ canvas: cv, context: gl, alpha: true, antialias: true });
    renderer.setClearColor(0, 0);
  }
} catch (e) {
  console.warn(e);
}
function setCam(fov, x, y, z, pitch, yaw = 0) {
  camera.fov = fov;
  camera.aspect = W / H;
  camera.position.set(x, y, z);
  camera.rotation.order = 'YXZ';
  camera.rotation.set(-pitch, yaw, 0);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}
// Software renderer for devices where WebGL isn't available.
let sw,
  zbuf,
  pix,
  swImg,
  vecbuf = new Float32Array(0);
function softDraw(target) {
  const w = target.width,
    h = target.height;
  if (!sw || sw.canvas !== target || swImg.width !== w || swImg.height !== h) {
    sw = target.getContext('2d');
    swImg = sw.createImageData(w, h);
    zbuf = new Float32Array(w * h);
    pix = swImg.data;
  }
  pix.fill(0);
  zbuf.fill(0);
  scene.updateMatrixWorld();
  camera.updateMatrixWorld();
  const mv = new T.Matrix4(),
    nm = new T.Matrix3(),
    fog = uniforms.haze.value,
    even = uniforms.sunset.value;
  const f = h * 0.5 * camera.projectionMatrix.elements[5],
    n = v(),
    pt = v(),
    fr = new T.Frustum().setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    );
  scene.traverseVisible((o) => {
    if (!o.isMesh || !fr.intersectsObject(o)) return;
    mv.multiplyMatrices(camera.matrixWorldInverse, o.matrixWorld);
    nm.getNormalMatrix(mv);
    const g = o.geometry,
      { position, normal, ink } = g.attributes,
      ix = g.index?.array;
    if (vecbuf.length < position.count * 6) vecbuf = new Float32Array(position.count * 6);
    let b = vecbuf;
    for (let i = 0, k = 0; i < position.count; i++, k += 6) {
      pt.fromBufferAttribute(position, i).applyMatrix4(mv);
      let z = -pt.z,
        q = 1 / z;
      b[k] = w / 2 + pt.x * f * q;
      b[k + 1] = h / 2 - pt.y * f * q;
      b[k + 2] = q;
      n.fromBufferAttribute(normal, i).applyMatrix3(nm).normalize();
      let d = -0.46 * n.x + 0.75 * n.y + 0.47 * n.z,
        L = clamp((d + 0.6) / 1.48);
      L = L * L * (3 - 2 * L);
      let eye = -1 / pt.length(),
        a = eye * pt.x - 0.46,
        c = eye * pt.y + 0.75,
        e = eye * pt.z + 0.47;
      let R = pow(1 - abs(n.dot(pt) * eye), 3) * (0.55 + 0.45 * n.y),
        glow = pow(max(0, (a * n.x + c * n.y + e * n.z) / sqrt(a * a + c * c + e * e)), 36);
      let fogP = clamp((z - 8) / 74);
      fogP = 0.96 * fogP * fogP * (3 - 2 * fogP);
      const cool = uniforms.moonlight.value * clamp((ink.getZ(i) - 0.25) * 2);
      b[k + 3] =
        255 *
        mix(
          (ink.getX(i) * (0.64 + 0.45 * L + even * (0.08 - 0.025 * L)) +
            0.02 * (1 - L) +
            0.17 * R +
            0.13 * glow) *
            (1 - 0.39 * cool),
          fog.r,
          fogP
        );
      b[k + 4] =
        255 *
        mix(
          (ink.getY(i) * (0.74 + 0.315 * L + even * (-0.095 + 0.055 * L)) +
            0.035 * (1 - L) +
            0.18 * R +
            0.12 * glow) *
            (1 - 0.29 * cool),
          fog.g,
          fogP
        );
      b[k + 5] =
        255 *
        mix(
          (ink.getZ(i) * (0.91 + 0.105 * L + even * (-0.024 - 0.101 * L)) +
            0.065 * (1 - L) +
            0.18 * R +
            0.099 * glow) *
            (1 - 0.067 * cool),
          fog.b,
          fogP
        );
    }
    for (let i = 0, end = ix ? ix.length : position.count; i < end; i += 3) {
      let A = ix ? ix[i] * 6 : i * 6,
        B = ix ? ix[i + 1] * 6 : A + 6,
        C = ix ? ix[i + 2] * 6 : A + 12;
      if (b[A + 2] <= 0 || b[B + 2] <= 0 || b[C + 2] <= 0) continue;
      let x = b[A],
        y = b[A + 1],
        x1 = b[B],
        y1 = b[B + 1],
        x2 = b[C],
        y2 = b[C + 1];
      const x0 = max(0, Math.ceil(min(x, x1, x2))),
        xn = min(w - 1, max(x, x1, x2)),
        y0 = max(0, Math.ceil(min(y, y1, y2))),
        yn = min(h - 1, max(y, y1, y2));
      if (x0 > xn || y0 > yn) continue;
      let xr = x1 - x,
        yr = y1 - y,
        xs = x2 - x,
        ys = y2 - y,
        det = xr * ys - yr * xs;
      if (!det) continue;
      let dx = ys / det,
        dy = -xs / det,
        ex = -yr / det,
        ey = xr / det;
      for (let j = y0; j <= yn; j++) {
        let u = (x0 - x) * dx + (j - y) * dy,
          vv = (x0 - x) * ex + (j - y) * ey,
          idx = j * w + x0;
        for (let k = x0; k <= xn; k++, idx++, u += dx, vv += ex) {
          const t = 1 - u - vv;
          if (t < -0.00001 || u < -0.00001 || vv < -0.00001) continue;
          let depth = b[A + 2] * t + b[B + 2] * u + b[C + 2] * vv;
          if (depth <= zbuf[idx]) continue;
          zbuf[idx] = depth;
          const ii = idx * 4;
          for (let m = 0; m < 3; m++) pix[ii + m] = b[A + 3 + m] * t + b[B + 3 + m] * u + b[C + 3 + m] * vv;
          pix[ii + 3] = 255;
        }
      }
    }
  });
  sw.putImageData(swImg, 0, 0);
}
function drawWorld() {
  if (renderer) renderer.render(scene, camera);
  else softDraw(cv);
}
