'use strict';

function place(el, x, y, w, h) {
  Object.assign(el.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
}

function animate(el, frames, duration, easing = 'ease-out') {
  if (!reduced.matches && el.animate) return el.animate(frames, { duration, easing });
}
const center = (el) => {
  const r = el.getBoundingClientRect();
  return [r.left + r.width / 2, r.top + r.height / 2];
};

// One quiet arc of falling stars, confined to the solved sum.
let animation = 0;
function clearSky() {
  cancelAnimationFrame(animation);
  const c = $('#sky');
  c.getContext('2d').clearRect(0, 0, c.width, c.height);
}
function sparkle(el) {
  if (reduced.matches) return;
  const c = $('#sky'),
    d = Math.min(2, devicePixelRatio),
    ctx = c.getContext('2d');
  c.width = c.clientWidth * d;
  c.height = c.clientHeight * d;
  const [x, y] = center(el),
    start = performance.now(),
    size = Math.min(18, c.clientHeight * 0.024);
  const stars = range(8).map((i) => ({
    vx: (i - 3.5) * size * 2.15,
    vy: (3 + rand(5)) * size,
    r: size * (0.4 + Math.random() * 0.4)
  }));
  function paint(now) {
    const t = Math.max(0, (now - start) / 990);
    ctx.setTransform(d, 0, 0, d, 0, 0);
    ctx.clearRect(0, 0, c.width, c.height);
    if (t >= 1) return;
    stars.forEach(({ vx, vy, r }, i) => {
      ctx.save();
      ctx.translate(x + vx * t, y - vy * t + size * 10 * t * t);
      ctx.rotate(i + t * 2);
      ctx.scale(r / 12, r / 12);
      ctx.translate(-12, -12);
      ctx.globalAlpha = Math.min(1, t * 8, (1 - t) * 2);
      ctx.fillStyle = i % 2 ? '#fff5b4' : '#ffce17';
      ctx.fill(new Path2D(paths.star));
      ctx.restore();
    });
    animation = requestAnimationFrame(paint);
  }
  paint(start);
}
