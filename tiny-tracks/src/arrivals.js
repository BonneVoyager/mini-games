'use strict';

function railArrivals(ctx, art, decal, center, calm) {
  function steam(x, y, size, now) {
    if (calm.matches) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    ctx.lineCap = 'round';
    ctx.lineWidth = 0.045;
    ctx.strokeStyle = '#fff9df';
    const opacity = ctx.globalAlpha;
    for (let i = -1; i <= 1; i++) {
      const t = (now / 1050 + (i + 1) / 3) % 1;
      const dx = i * 0.17;
      const dy = -0.25 - 0.27 * t;
      ctx.globalAlpha = opacity * 0.85 * Math.sin(Math.PI * t);
      ctx.beginPath();
      ctx.moveTo(dx, dy);
      ctx.bezierCurveTo(dx + 0.13, dy - 0.12, dx - 0.13, dy - 0.17, dx, dy - 0.27);
      ctx.stroke();
    }
    ctx.restore();
  }

  function cargo(state, coach, unit, now) {
    const [basket, shop] = state.level.birds;
    const baked = state.boarded.has(shop);
    const id = baked ? shop : basket;
    const p = center(id);
    const age = now - state.boarded.get(id);
    // Let the apples reach the oven before the pastry springs out.
    const u = calm.matches ? 1 : Math.min(1, age / (baked ? 720 : 410));
    const x = p.x + 0.246 * unit;
    const y = p.y - 0.25 * unit;
    const roof = coach.y - 0.49 * unit;
    if (baked && u < 1) {
      decal(ctx, art.bakery, x, y, unit * 0.42);
      if (u < 0.32) {
        const f = u / 0.32;
        decal(ctx, art.apples, coach.x + (x - coach.x) * f, roof + (y - roof) * f, unit * 0.46 * (1 - f));
        return;
      }
    }
    const t = baked ? (u - 0.32) / 0.68 : u;
    const hop = 4 * t * (1 - t);
    const size = unit * (0.46 + 0.27 * hop) * (baked ? Math.min(1, t * 5) : 1);
    const tx = x + (coach.x - x) * t;
    const ty = y + (roof - y) * t - unit * hop * 0.52;
    decal(ctx, baked ? art[state.delivery] : art.apples, tx, ty, size);
    if (baked && u === 1) steam(tx, ty, size, now);
  }

  function welcome(state, point, unit, now, second = false) {
    const { level, celebration, delivery, mascot } = state;
    const time = calm.matches ? 2000 : now - state.arrivedAt;
    const count = delivery || level.second ? 1 : level.birds.length;
    const size = unit * (delivery ? 0.84 : count === 1 ? 0.72 : 0.62);
    const sprite = art[delivery || (level.second ? 'snowman' : mascot + 'Happy')];
    for (let i = 0; i < count; i++) {
      const order = celebration === 1 ? count - 1 - i : i;
      const age = time - (order + Number(second)) * 118;
      if (age < 0) continue;
      const t = Math.min(1, age / 490);
      const hop = 4 * t * (1 - t);
      const cheer = Math.max(0, Math.min(1, (age - 480) / 720));
      const sway = Math.sin(cheer * 4 * Math.PI) * Math.sin(cheer * Math.PI);
      const x = point.x + (i - (count - 1) / 2) * size * 0.87;
      const y = point.y + unit * (0.62 - 0.17 * hop - (celebration === 2 ? Math.abs(sway) * 0.12 : 0));
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((i % 2 ? -1 : 1) * (0.14 * hop + 0.17 * sway));
      const width = size * (0.58 + 0.42 * t + 0.22 * hop);
      decal(ctx, sprite, 0, 0, width, !delivery && (mascot === 'bunny' ? i === 0 : i > 0));
      if (delivery) steam(0, 0, width, now);
      ctx.restore();
    }
  }
  return { cargo, welcome };
}
