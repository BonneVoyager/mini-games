'use strict';

function railWinter(ctx, art, decal, calm) {
  // The snow falls behind the playfield, away from the child's tracks.
  function snowfall(w, h, unit, now) {
    if (calm.matches) return;
    const time = now / 1000;
    ctx.save();
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 80; i++) {
      const depth = ((i * 17) % 29) / 29;
      const sway = Math.sin(i + time * 0.8) * 0.18 + Math.sin(i * 3 + time * 0.4) * 0.29;
      const x = ((i * 0.618) % 1) * w + sway * unit;
      const y = ((i * 0.349 * h + time * (0.18 + 0.28 * depth) * unit) % (h + 0.1 * unit)) - 0.05 * unit;
      ctx.globalAlpha = 0.44 + depth * 0.53;
      ctx.beginPath();
      ctx.arc(x, y, unit * (0.012 + depth * 0.026), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Painted onto the cached board, in the same coordinates as the rock sprite.
  function snowcap(c, x, y, size, flip) {
    c.save();
    c.translate(x, y);
    c.scale(flip ? -size : size, size);
    c.beginPath();
    c.moveTo(-0.385, -0.07);
    c.bezierCurveTo(-0.39, -0.26, -0.17, -0.41, 0.04, -0.41);
    c.bezierCurveTo(0.26, -0.41, 0.36, -0.21, 0.36, -0.1);
    c.quadraticCurveTo(0.33, -0.04, 0.24, -0.11);
    c.bezierCurveTo(0.13, -0.18, 0.17, 0.07, 0.03, -0.01);
    c.bezierCurveTo(-0.08, -0.11, -0.09, -0.01, -0.2, -0.06);
    c.bezierCurveTo(-0.3, -0.12, -0.36, 0.05, -0.385, -0.07);
    const snow = c.createLinearGradient(-0.07, -0.34, 0.03, -0.01);
    snow.addColorStop(0, '#fff');
    snow.addColorStop(0.65, '#d6efff');
    snow.addColorStop(1, '#93bef7');
    c.fillStyle = snow;
    c.shadowColor = '#23457880';
    c.shadowOffsetY = 0.035 * size;
    c.fill();
    c.shadowColor = 'transparent';
    c.strokeStyle = '#7cadde6b';
    c.lineWidth = 0.013;
    c.stroke();
    c.fillStyle = '#ebf7ff';
    c.beginPath();
    c.ellipse(-0.31, 0.287, 0.15, 0.064, 0, 0, 2 * Math.PI);
    c.ellipse(-0.22, 0.31, 0.098, 0.06, 0, 0, 2 * Math.PI);
    c.fill();
    c.restore();
  }

  // Each greeter perks up when its own tracks meet the correct station.
  // As the engine pulls in it makes room for the celebration on the platform.
  function greeter(point, unit, flip, connected, progress, now) {
    if (progress === 1) return;
    if (connected && progress === 0) {
      ctx.save();
      ctx.translate(point.x + unit * (flip ? -0.5 : 0.5), point.y - 0.49 * unit);
      ctx.scale(unit, unit);
      ctx.fillStyle = '#159557';
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 0.029;
      ctx.beginPath();
      ctx.arc(0, 0, 0.19, 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();
      ctx.lineWidth = 0.052;
      ctx.lineJoin = ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-0.09, 0);
      ctx.lineTo(-0.025, 0.06);
      ctx.lineTo(0.095, -0.065);
      ctx.stroke();
      ctx.restore();
    }
    const tilt = connected ? 0.12 * Math.sin(now * 0.004) : 0.045 * Math.sin(now * 0.002);
    ctx.save();
    ctx.translate(point.x + unit * (flip ? 0.79 : -0.79), point.y - 0.3 * unit);
    ctx.globalAlpha = Math.min(1, (1 - progress) * 6);
    if (!calm.matches) ctx.rotate(tilt);
    decal(ctx, art.snowman, 0, -0.34 * unit, 0.71 * unit, flip);
    ctx.restore();
  }

  return { snowfall, snowcap, greeter };
}
