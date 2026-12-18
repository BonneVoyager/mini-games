'use strict';

function railFriends(ctx, art, decal, center, calm) {
  const missed = new Map();

  // A missed passenger calls attention to itself once. On a working route
  // the greeting begins just before the engine reaches this stop.
  function wait(state, id, x, y, size, flip, now, distance) {
    const waiting = state.check.arrived && !state.check.route.includes(id);
    const greeting = state.phase === 'riding' && distance < 2.65;
    if (!waiting) missed.delete(id);
    else if (!missed.has(id)) missed.set(id, now);
    const happy = waiting || greeting;
    const age = waiting
      ? now - missed.get(id)
      : greeting
        ? (2.65 - distance) * 425
        : (now + id * 1577) % 5300;
    const t = calm.matches ? 1 : Math.min(1, age / 1090);
    const strength = (happy ? 1 : 0.35) * Math.sin(Math.PI * t);
    const sway = strength * Math.sin(4 * Math.PI * t);
    let lift = 0,
      tilt = 0;
    if (state.mascot === 'bunny') {
      // A pair of little hops, with a pause between them.
      const hop = Math.min(1, ((t * 2) % 1) * 1.35);
      lift = (happy ? 0.14 : 0.046) * 4 * hop * (1 - hop);
      tilt = 0.09 * sway;
    } else if (state.mascot === 'puffin') {
      lift = Math.abs(sway) * 0.046;
      tilt = sway * 0.16;
    } else {
      tilt = -0.17 * strength + 0.06 * sway;
      lift = strength * 0.06;
    }
    const sprite = art[state.mascot + (happy ? 'Happy' : '')];
    ctx.save();
    ctx.translate(x, y + size * (0.36 - lift));
    ctx.rotate(flip ? -tilt : tilt);
    decal(ctx, sprite, 0, -0.36 * size, size * (greeting ? 1.18 : 1), flip);
    ctx.restore();
  }

  // Crop at the chin so the ears and the waving paw can poke above the sill.
  const faces = {
    bunny: { center: 0.46, chin: 0.68, left: 0 },
    fox: { center: 0.55, chin: 0.59, left: 0.19 },
    puffin: { center: 0.46, chin: 0.48, left: 0 }
  };

  function ride(state, coach, length, unit, now) {
    // Match the 64 frames, camera angle and foreshortening of the coach
    // sheet. Three side windows give way to two end windows on a bend.
    const a = (Math.round((coach.angle * 32) / Math.PI) * Math.PI) / 32;
    const turn = Math.atan2(Math.sin(a) / 0.56, Math.cos(a));
    const sin = Math.sin(turn),
      cos = Math.cos(turn);
    const stretch = 0.36 + 0.64 * Math.hypot(Math.cos(a), Math.sin(a) / 0.56);
    const side = Math.abs(cos) > 0.53;
    // Duck briefly below the sill as the visible windows change.
    const peek = calm.matches ? 1 : Math.min(1, Math.abs(Math.abs(cos) - 0.53) * 5);
    const scale = length / 3.17;
    const sprite = art[state.mascot + 'Happy'];
    const face = faces[state.mascot];
    let seat = 0;
    for (const [id, visited] of state.boarded) {
      const i = seat++;
      if (!side && i + 2 < state.boarded.size) continue;
      const place = state.level.birds.length === 1 ? 0 : [-1, 1, 0][i];
      const along = stretch * (side ? 0.866 * place : 1.43 * Math.sign(sin));
      const across = side ? 0.9 * Math.sign(cos) : i % 2 ? 0.37 : -0.37;
      const x = coach.x + scale * (along * cos - across * sin);
      const y = coach.y + scale * (0.56 * (along * sin + across * cos) - 0.98);
      const t = calm.matches ? 1 : Math.min(1, (now - visited) / 470);
      const flip = state.level.birds.indexOf(id) === 1;
      if (t < 1) {
        // The coach reaches the stop just under half a second behind the cab.
        const p = center(id);
        const u = t * t;
        const jump = 4 * t * (1 - t);
        decal(
          ctx,
          sprite,
          (p.x + 0.246 * unit) * (1 - u) + x * u,
          (p.y - 0.23 * unit) * (1 - u) + y * u - unit * (jump * 0.63 + 0.13 * u),
          unit * (0.5 - 0.16 * t),
          flip
        );
      } else {
        const width = scale * (state.boarded.size === 1 ? 2 : 1.65);
        const height = face.chin * (0.65 + 0.35 * peek);
        ctx.save();
        ctx.translate(x, y);
        ctx.globalAlpha *= 0.35 + 0.65 * peek;
        if (flip) ctx.scale(-1, 1);
        ctx.drawImage(
          sprite,
          sprite.width * face.left,
          0,
          sprite.width * (1 - face.left),
          sprite.height * height,
          width * (face.left - face.center),
          -width * height,
          width * (1 - face.left),
          width * height
        );
        ctx.restore();
      }
    }
  }
  return { wait, ride };
}
