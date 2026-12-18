'use strict';

// The drawing and both cars use the same straight lines and quarter circles.
// Positions, lengths and distances are all in board squares.
const railway = (() => {
  const { N, E, S, W } = tracks;
  const vectors = { 1: [0, -1], 2: [1, 0], 4: [0, 1], 8: [-1, 0] };
  function segment(x, y, from, to, length = 1) {
    const [a, b] = vectors[from],
      [c, d] = vectors[to];
    if (from === tracks.back(to)) {
      return {
        length,
        at(t) {
          return { x: x + c * (t - length / 2), y: y + d * (t - length / 2), angle: Math.atan2(d, c) };
        }
      };
    }
    const cx = x + (a + c) / 2,
      cy = y + (b + d) / 2;
    return {
      length: Math.PI / 4,
      at(t) {
        const cos = Math.cos(t * 2),
          sin = Math.sin(t * 2);
        return {
          x: cx - (a * sin + c * cos) / 2,
          y: cy - (b * sin + d * cos) / 2,
          angle: Math.atan2(d * sin - b * cos, c * sin - a * cos)
        };
      }
    };
  }
  const exit = (mask, from) => (mask === 15 ? tracks.back(from) : mask ^ from);
  function tile(id, mask, cols, from = tracks.sides.find((side) => side & mask)) {
    return segment((id % cols) + 0.5, Math.floor(id / cols) + 0.5, from, exit(mask, from));
  }
  function ends(tall, level, train = level) {
    const { cols, rows } = level;
    const start = Math.floor(train.start / cols) + 0.5,
      end = Math.floor(train.end / cols) + 0.5;
    if (!tall)
      return {
        start: [-1.5, -0.5].map((x) => segment(x, start, W, E)),
        finish: [cols + 0.5, cols + 1.5].map((x) => segment(x, end, W, E))
      };

    // In portrait, y runs across the screen. Curve the platforms toward
    // the middle and give each train half the width in Snowbell Junction.
    const length = level.second ? rows / 2 - 1 : 2;
    const offset = (row) => row + (row < rows / 2 ? 1 : -1) * (0.5 + length / 2);
    const from = start < rows / 2 ? S : N,
      to = end < rows / 2 ? S : N;
    return {
      start: [
        segment(-1, offset(start), from, tracks.back(from), length),
        segment(-1, start, from, E),
        segment(-0.25, start, W, E, 0.5)
      ],
      finish: [
        segment(cols + 0.25, end, W, E, 0.5),
        segment(cols + 1, end, W, to),
        segment(cols + 1, offset(end), tracks.back(to), to, length)
      ]
    };
  }

  // Both tunnel mouths face south. Hide each car for a full square of
  // travel between the ramps so the engine and coach never straddle the gap.
  function tunnel(from, to) {
    return {
      length: 2,
      at(t) {
        const depth = Math.min(t, 2 - t, 0.5);
        return {
          x: (t < 1 ? from : to) + 0.5,
          y: 1 - depth,
          angle: t < 1 ? -Math.PI / 2 : Math.PI / 2,
          alpha: 1 - 2 * depth
        };
      }
    };
  }
  function path(pieces, route, tall, level, train = level) {
    const { start, finish } = ends(tall, level, train);
    const line = [...start];
    const tunnels = [];
    const stops = {};
    let from = W;
    let distance = start.reduce((sum, s) => sum + s.length, 0);
    for (const id of route) {
      const mask = level.fixed[id] || pieces[id];
      const section = tile(id, mask, level.cols, from);
      stops[id] = distance + section.length / 2;
      line.push(section);
      distance += section.length;
      const out = exit(mask, from);
      const portal = id - level.cols;
      const pair = out === N && level.tunnels.find((ids) => ids.includes(portal));
      if (pair) {
        const other = pair.find((id) => id !== portal);
        const passage = tunnel(portal, other);
        tunnels.push({ enter: distance, leave: distance + passage.length, from: portal, to: other });
        line.push(passage);
        distance += passage.length;
        from = N;
      } else from = tracks.back(out);
    }
    const arrived = route.at(-1) === train.end && from === W;
    if (arrived) line.push(...finish);
    const platform = tall ? (level.second ? 2.26 : 2.86) : 1.31;
    return {
      stops,
      tunnels,
      begin: tall ? (level.second ? 1.5 : 1.12) : 1.28,
      trailEnd: distance,
      end: arrived ? distance + platform : distance,
      at(distance) {
        distance = Math.max(0, distance);
        for (const section of line) {
          if (distance <= section.length) return { alpha: 1, ...section.at(distance) };
          distance -= section.length;
        }
        const last = line.at(-1);
        return { alpha: 1, ...last.at(last.length) };
      }
    };
  }

  function paint(ctx, section) {
    const { length, at } = section;
    const ties = Math.round(length * 4);
    ctx.save();
    for (let i = 0; i < ties; i++) {
      const p = at((length * (i + 0.5)) / ties);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      const plank = ctx.createLinearGradient(-0.066, 0, 0.066, 0);
      [
        [0, '#844320'],
        [0.1, '#ffb660'],
        [0.32, '#d78436'],
        [0.75, '#bf5a20'],
        [1, '#843717']
      ].forEach(([n, color]) => plank.addColorStop(n, color));
      function tie(x, y, fill) {
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.roundRect(x - 0.066, y - 0.345, 0.132, 0.69, 0.018);
        ctx.fill();
      }
      tie(0.021, 0.038, '#41200259');
      tie(0.008, 0.022, '#793119');
      tie(0, 0, plank);
      ctx.restore();
    }
    // Metallic surfaces over a narrow dark rim and the cast shadow of each rail.
    for (const sign of [-1, 1]) {
      const rail = new Path2D();
      for (let j = 0; j <= 24; j++) {
        const p = at((length * j) / 24);
        rail.lineTo(p.x - 0.184 * sign * Math.sin(p.angle), p.y + 0.184 * sign * Math.cos(p.angle));
      }
      for (const [color, width, x, y] of [
        ['#32180252', 0.098, 0.013, 0.047],
        ['#482f21', 0.086, 0, 0.021],
        ['#526078', 0.079, 0, 0.009],
        ['#c8d4e4', 0.068, 0, -0.006],
        ['#fffefa', 0.025, -0.006, -0.022]
      ]) {
        ctx.save();
        ctx.translate(x, y);
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.stroke(rail);
        ctx.restore();
      }
    }
    ctx.restore();
  }
  function icon(canvas, kind) {
    const c = canvas.getContext('2d');
    c.setTransform(
      canvas.width * 0.91,
      0,
      0,
      canvas.height * 0.91,
      canvas.width * 0.045,
      canvas.height * 0.045
    );
    if (kind === 'curve') {
      c.translate(-0.2, -0.2);
      c.scale(1.16, 1.16);
      paint(c, segment(0.5, 0.5, S, E));
    } else paint(c, segment(0.5, 0.5, W, E));
  }
  return { segment, ends, tile, path, paint, icon };
})();
