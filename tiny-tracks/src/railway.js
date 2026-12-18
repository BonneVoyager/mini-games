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

  // Both engines accelerate out of the platform and ease into their own
  // stations. A waiting train may already be at its limit after a rotation.
  function advance(line, progress, dt, elapsed, stop = line.end) {
    const span = line.end - line.begin;
    const limit = (stop - line.begin) / span;
    const left = (limit - progress) * span;
    if (left <= 0) return progress;
    const speed = Math.min(1, Math.max(0, (elapsed - 240) / 650), Math.sqrt(left + 0.04));
    return Math.min(limit, progress + (dt * speed * 2.35) / span);
  }

  // Cache the outlines of each straight and bend in board units. Repeated
  // squares, the toolbar and the animated hint can all use the same paths.
  const patterns = new Map();

  // Steel rail cross-section, from cast shadow to polished edge.
  // Each layer has a color, a depth below the top, and a width.
  const steel = [
    ['#38180159', 0.041, 0.116],
    ['#4b2c21', 0.025, 0.097],
    ['#3f5468', 0.015, 0.09],
    ['#8c99a9', 0.001, 0.081],
    ['#fffdf7', -0.01, 0.072],
    ['#c5d5e4', -0.003, 0.052],
    ['#fffefa', -0.016, 0.026]
  ];

  function pattern(ctx, { length, at }, start, tall) {
    const end = at(length);
    const key = length + ':' + start.angle + ':' + end.angle + ':' + tall;
    if (patterns.has(key)) return patterns.get(key);

    // Cast the shadow down and to the right in screen space, even after rotation.
    const sx = tall ? -1 : 0.5,
      sy = tall ? 0.5 : 1;
    // Taper sleepers on the inside of a bend so their ends never overlap.
    const turn = Math.sin(end.angle - start.angle);
    const tie = new Path2D(),
      grain = new Path2D(),
      bolts = new Path2D();
    const a = 0.077 + turn * 0.045,
      b = 0.077 - turn * 0.045;
    tie.moveTo(0, -0.35);
    tie.arcTo(a, -0.35, b, 0.35, 0.02);
    tie.arcTo(b, 0.35, -b, 0.35, 0.02);
    tie.arcTo(-b, 0.35, -a, -0.35, 0.02);
    tie.arcTo(-a, -0.35, a, -0.35, 0.02);
    tie.closePath();
    grain.moveTo(-a * 0.4, -0.315);
    grain.quadraticCurveTo(-0.02, -0.06, -b * 0.49, 0.3);
    grain.moveTo(a * 0.55, -0.26);
    grain.bezierCurveTo(0.055, 0.06, 0, 0.03, b * 0.46, 0.315);
    for (const y of [-0.293, 0.293]) {
      bolts.moveTo(0.028, y);
      bolts.arc(0, y, 0.028, 0, 2 * Math.PI);
    }

    const faces = [];
    const wood = new Path2D(),
      lines = new Path2D(),
      pins = new Path2D();
    const count = Math.round(length * 4);
    for (let i = 0; i < count; i++) {
      const p = at((length * (i + 0.5)) / count);
      const c = Math.cos(p.angle),
        s = Math.sin(p.angle);
      const pose = new DOMMatrix([c, s, -s, c, p.x - start.x, p.y - start.y]);
      const face = new Path2D();
      face.addPath(tie, pose);
      const width = sx * c + sy * s > 0 ? 0.08 : -0.08;
      const dx = c * width,
        dy = s * width;
      const stain = ctx.createLinearGradient(pose.e - dx, pose.f - dy, pose.e + dx, pose.f + dy);
      stain.addColorStop(0, '#ffbe66');
      stain.addColorStop(0.35, '#e78c3a');
      stain.addColorStop(0.82, '#cc6826');
      stain.addColorStop(1, '#a74616');
      faces.push({ path: face, color: stain });
      wood.addPath(face);
      lines.addPath(grain, pose);
      pins.addPath(bolts, pose);
    }

    // Project the shadow across the track at each point. That keeps the
    // metal and its bevel flush at joins, even when a bend changes direction.
    const rails = steel.map(([color, depth, width]) => ({ path: new Path2D(), color, depth, width }));
    const steps = turn ? 20 : 1;
    for (const side of [-0.184, 0.184]) {
      for (let i = 0; i <= steps; i++) {
        const p = at((length * i) / steps);
        const nx = -Math.sin(p.angle),
          ny = Math.cos(p.angle);
        const light = sx * nx + sy * ny;
        // A sliver of overlap hides antialiasing at fractional pixel joins.
        const lap = i === 0 ? -0.003 : i === steps ? 0.003 : 0;
        for (const { path, depth } of rails) {
          const offset = side + depth * light;
          const along = depth > 0 ? 0 : lap;
          const x = p.x - start.x + nx * offset + ny * along;
          const y = p.y - start.y + ny * offset - nx * along;
          if (i) path.lineTo(x, y);
          else path.moveTo(x, y);
        }
      }
    }

    const layers = [];
    function layer(path, color, depth = 0, width = 0) {
      if (depth) {
        const offset = new Path2D();
        offset.addPath(path, new DOMMatrix().translate(sx * depth, sy * depth));
        path = offset;
      }
      layers.push({ path, color, width });
    }
    layer(wood, '#361a0440', 0.058);
    layer(wood, '#361a0459', 0.043);
    layer(wood, '#66290f', 0.029);
    layer(wood, '#ad4a17', 0.018);
    layer(wood, '#ffd282', -0.009);
    layers.push(...faces);
    layer(lines, '#9428094a', 0, 0.009);
    layer(pins, '#75321b', 0.013);
    layer(pins, '#ffedac', -0.006);
    layer(pins, '#e99d35', 0.003);
    layers.push(...rails);
    patterns.set(key, layers);
    return layers;
  }

  function paint(ctx, section) {
    const start = section.at(0);
    const tall = Math.abs(ctx.getTransform().a) < 0.01;
    ctx.save();
    ctx.translate(start.x, start.y);
    for (const { path, color, width } of pattern(ctx, section, start, tall)) {
      if (width) {
        ctx.lineWidth = width;
        ctx.strokeStyle = color;
        ctx.stroke(path);
      } else {
        ctx.fillStyle = color;
        ctx.fill(path);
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
  return { segment, ends, tile, path, advance, paint, icon };
})();
