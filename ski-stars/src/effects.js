'use strict';

const flakes = Array.from({ length: 107 }, () => [Math.random(), Math.random(), 0.45 + Math.random()]);
const sparkles = [],
  bursts = [];
function weather() {
  ctx.clearRect(0, 0, W, H);
  if (mode === 'closet') return;
  const menu = mode === 'menu' || mode === 'levels';
  const k = min(W, H) / 745;
  for (let [a, b, c] of flakes) {
    let x = ((a + 0.104 + time * 0.013 * c + 0.016 * sin(2 * time + 10 * b)) % 1) * W;
    let y = ((b + time * (menu ? 0.045 : 0.134) * c) % 1) * H;
    if (
      (menu &&
        abs(x - W * (tall ? 0.51 : 0.722)) < H * (tall ? 0.122 : 0.184) &&
        abs(y - H * (tall ? 0.455 : 0.373)) < H * 0.17) ||
      (!menu && abs(x - W * 0.5) < W * 0.25 && y > H * 0.29)
    )
      continue;
    ctx.fillStyle = 'rgba(255,255,255,' + (0.34 + 0.385 * c) + ')';
    ctx.beginPath();
    ctx.arc(x, y, (0.58 + 1.66 * c * c) * k, 0, TAU);
    ctx.fill();
  }
  if (mode === 'run') trailWeather();
}
function cheers(x, y, n = 15) {
  for (let i = 0; i < n; i++)
    bursts.push({
      x,
      y,
      vx: Math.random() * 0.55 - 0.275,
      vy: -0.3 + Math.random() * 0.37,
      t: 0,
      ttl: 0.431 + Math.random() * 0.58,
      color: ['#ffc01b', '#fff5a2', '#ff4377', '#10dad5', '#fff'][i % 5]
    });
}
function effects(dt) {
  for (let i = bursts.length - 1; i >= 0; i--) {
    let p = bursts[i];
    p.t += dt;
    if (p.t >= p.ttl) {
      bursts.splice(i, 1);
      continue;
    }
    p.x += (dt * p.vx * H) / W;
    p.y += dt * p.vy;
    p.vy += dt * 0.603;
    ctx.save();
    ctx.globalAlpha = min(1, (p.ttl - p.t) * 4);
    ctx.translate(W * p.x, H * p.y);
    ctx.rotate(p.t * 8 + i * 12);
    ctx.fillStyle = p.color;
    let k = clamp(min(W, H) / 77, 5, 15);
    ctx.fillRect(-k * 0.5, -k * 0.313, k, k * 0.62);
    ctx.restore();
  }
  for (let i = sparkles.length - 1; i >= 0; i--) {
    let o = sparkles[i];
    o.t += dt;
    let t = o.t / 0.48;
    if (t >= 1) {
      sparkles.splice(i, 1);
      $('scoreStar').animate?.(
        [{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }],
        { duration: 200 }
      );
      continue;
    }
    const to = $('scoreStar').getBoundingClientRect(),
      endY = to.top + to.height / 2;
    const arc = Math.min(0.14 * H, Math.max(0, o.y * H - endY) * 0.29);
    ctx.save();
    ctx.translate(mix(o.x * W, to.left + to.width / 2, t), mix(o.y * H, endY, t) - sin(t * PI) * arc);
    let r = mix(min(48, W * 0.07, H * 0.067), to.width / 2, t);
    ctx.lineJoin = 'round';
    if (o.kind === 'diamond') {
      ctx.font = '900 ' + r * 1.65 + 'px "Arial Rounded MT Bold", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = '#11449a';
      ctx.lineWidth = r * 0.24;
      ctx.strokeText('+5', 0, 0);
      ctx.fillStyle = '#fff';
      ctx.fillText('+5', 0, 0);
    } else {
      ctx.rotate(-0.43 * (1 - t));
      ctx.beginPath();
      starPts.forEach(([x, y]) => ctx.lineTo(x * r, -y * r));
      ctx.closePath();
      ctx.fillStyle = '#ffde14';
      ctx.strokeStyle = '#ff9217';
      if (o.kind === 'rainbow') {
        const colors = ctx.createLinearGradient(0, -r, 0, r);
        rainbowColors.forEach((value, j) => colors.addColorStop(j / (rainbowColors.length - 1), '#' + value.toString(16)));
        ctx.fillStyle = colors;
        ctx.strokeStyle = '#773ed3';
      }
      ctx.lineWidth = r * 0.139;
      ctx.stroke();
      ctx.fill();
    }
    ctx.restore();
  }
}
