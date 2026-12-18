'use strict';

const scene = (() => {
  const view = document.querySelector('#island');
  const ctx = view.getContext('2d');
  const base = document.createElement('canvas');
  const lawn = document.querySelector('#lawn');
  const art = {};
  for (const name of [
    'bay',
    'puffin',
    'rock',
    'station',
    'bunny',
    'fox',
    'bunnyHappy',
    'foxHappy',
    'puffinHappy',
    'apples',
    'bakery',
    'bread',
    'pie',
    'bun',
    'muffin',
    'snowman',
    'moon',
    'star',
    'moon-side',
    'star-side'
  ]) {
    const img = new Image();
    img.src = 'assets/' + name + '.webp';
    art[name] = img;
  }
  const ready = Promise.all([trainSprites.ready, ...Object.values(art).map((pic) => pic.decode())]);
  let tall, unit, step, left, top, pixel, cols, rows, track, second, level;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const steam = [],
    sparks = [];
  const lastPuff = { red: 0, blue: 0 };
  function point(x, y, angle = 0) {
    return tall
      ? { x: left + y * unit, y: top + (level.cols - x) * step, angle: angle - Math.PI / 2 }
      : { x: left + x * unit, y: top + y * step, angle };
  }
  const center = (id) => point((id % level.cols) + 0.5, Math.floor(id / level.cols) + 0.5);
  const friends = railFriends(ctx, art, decal, center, calm);
  const arrivals = railArrivals(ctx, art, decal, center, calm);
  function locate(x, y) {
    const u = Math.floor((x - left) / unit),
      v = Math.floor((y - top) / step);
    if (u < 0 || u >= cols || v < 0 || v >= rows) return -1;
    return tall ? u * level.cols + level.cols - 1 - v : level.cols * v + u;
  }
  function resize(board) {
    level = board;
    const w = view.clientWidth,
      h = view.clientHeight;
    tall = w / h < 1.17;
    cols = tall ? level.rows : level.cols;
    rows = tall ? level.cols : level.rows;
    pixel = Math.min(devicePixelRatio, 2, Math.sqrt(4000000 / (w * h)));
    base.width = view.width = Math.round(w * pixel);
    base.height = view.height = Math.round(h * pixel);
    unit = tall
      ? Math.min(w / (cols + 0.32), h / (rows * 0.95 + 5.5))
      : Math.min(w / (cols + 4.94), h / (rows * 0.9 + 2.25));
    step = unit * (tall ? 0.95 : 0.9);
    left = (w - cols * unit) / 2;
    top = (h - rows * step) / 2 - (tall ? -0.03 : 0.18) * unit;
    const root = document.documentElement.style;
    const tray = Math.min(unit * 1.03, (h - top - step * rows) * (tall ? 0.45 : 0.84));
    const extra = h - top - step * rows - tray - (tall ? unit * 1.29 : 0);
    root.setProperty('--unit', unit + 'px');
    root.setProperty('--tray', tray + 'px');
    root.setProperty('--bottom', 'max(env(safe-area-inset-bottom),' + Math.max(3, extra * 0.45) + 'px)');
    Object.assign(lawn.style, {
      left: left + 'px',
      top: top + 'px',
      width: cols * unit + 'px',
      height: rows * step + 'px',
      gridTemplateColumns: 'repeat(' + cols + ',1fr)',
      gridTemplateRows: 'repeat(' + rows + ',1fr)'
    });
    [...lawn.children].forEach((el, id) => {
      el.style.gridColumn = 1 + (tall ? Math.floor(id / level.cols) : id % level.cols);
      el.style.gridRow = 1 + (tall ? level.cols - 1 - (id % level.cols) : Math.floor(id / level.cols));
    });
    steam.length = sparks.length = 0;
  }
  function onGrid(c) {
    c.translate(left, top + (tall ? rows * step : 0));
    c.scale(unit, step);
    if (tall) c.rotate(-Math.PI / 2);
  }
  function square(c, x, y, w, h, r, fill) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fillStyle = fill;
    c.fill();
  }
  function ground(c) {
    c.save();
    c.translate(left, top);
    c.scale(unit, step);
    c.shadowColor = '#38470f96';
    c.shadowBlur = unit * 0.09 * pixel;
    c.shadowOffsetY = unit * 0.055 * pixel;
    function bank(x, y, w, h) {
      square(c, x - 0.016, y - 0.016, w + 0.032, h + 0.075, 0.12, level.second ? '#539cb8' : '#637918');
    }
    // Leave the central stream in the illustration visible between the two banks.
    const river = level.tunnels.length > 0;
    const middle = Math.floor(level.cols / 2);
    if (!river) bank(0, 0, cols, rows);
    else if (tall) {
      bank(0, 0, cols, middle);
      bank(0, middle + 1, cols, middle);
    } else {
      bank(0, 0, middle, rows);
      bank(middle + 1, 0, middle, rows);
    }
    c.shadowColor = 'transparent';
    const bevel = c.createLinearGradient(0, 0, 0, 1);
    [
      [0, '#ffffb2ac'],
      [0.047, '#f2ff7060'],
      [0.13, '#caff611c'],
      [0.85, '#d7f63c15'],
      [0.97, '#617a0c36'],
      [1, '#3658088f']
    ].forEach((s) => bevel.addColorStop(...s));
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) {
        if (river && (tall ? j : i) === middle) continue;
        c.save();
        c.translate(i, j);
        square(c, 0.003, 0.006, 0.994, 0.99, 0.094, '#afdb36');
        c.clip();
        c.globalAlpha = 0.72;
        c.drawImage(art.bay, 430 + (i % 5) * 141, 185 + (j % 4) * 109, 132, 126, 0, 0, 1, 1);
        c.globalAlpha = 1;
        c.fillStyle = (i + j) % 2 ? '#c3fc482b' : '#ebff6b45';
        c.fillRect(0, 0, 1, 1);
        if (level.world === 'autumn') {
          c.fillStyle = (i + j) % 2 ? '#f8912544' : '#ffc32c55';
          c.fillRect(0, 0, 1, 1);
        }
        if (level.second) {
          c.fillStyle = (i + j) % 2 ? '#d4ebff' : '#edf9ff';
          c.fillRect(0, 0, 1, 1);
        }
        const id = tall ? i * level.cols + level.cols - 1 - j : j * level.cols + i;
        if (level.water.includes(id) || level.lakes.includes(id)) {
          const water = c.createLinearGradient(0, 0, 0, 1);
          water.addColorStop(0, '#087aab');
          water.addColorStop(0.14, '#21b5e0');
          water.addColorStop(0.94, '#39d8de');
          water.addColorStop(1, '#bdf9e1');
          c.fillStyle = water;
          c.fillRect(0, 0, 1, 1);
          for (let k = 0; k < 3; k++) {
            const offset = ((id + k) % 3) * 0.17;
            c.beginPath();
            c.moveTo(0.1 + offset, 0.28 + 0.24 * k);
            c.quadraticCurveTo(0.19 + offset, 0.21 + 0.24 * k, 0.28 + offset, 0.28 + 0.24 * k);
            c.quadraticCurveTo(0.37 + offset, 0.35 + 0.24 * k, 0.46 + offset, 0.28 + 0.24 * k);
            c.strokeStyle = '#cdffffad';
            c.lineWidth = 0.032;
            c.stroke();
          }
          if (level.water.includes(id)) {
            c.setLineDash([0.07, 0.06]);
            c.beginPath();
            c.roundRect(0.09, 0.09, 0.82, 0.82, 0.12);
            c.strokeStyle = '#f0ffffc4';
            c.lineWidth = 0.027;
            c.stroke();
          } else {
            for (const [x, y, r] of [
              [0.72, 0.33, 0.15],
              [0.55, 0.52, 0.11]
            ]) {
              c.beginPath();
              c.moveTo(x, y);
              c.arc(x, y, r, 0.55, 6);
              c.fillStyle = '#1f9674';
              c.fill();
              c.translate(0, -0.045);
              c.fillStyle = '#97d932';
              c.fill();
            }
          }
        }
        c.fillStyle = level.second ? '#e5f6ff26' : bevel;
        c.fillRect(0, 0, 1, 1);
        c.strokeStyle = '#fcffaf50';
        c.lineWidth = 0.019;
        c.stroke();
        c.restore();
      }
    c.restore();
  }
  function decal(c, img, x, y, size, flip = false) {
    c.save();
    c.translate(x, y);
    if (flip) c.scale(-1, 1);
    c.shadowColor = '#4627046b';
    c.shadowOffsetY = 0.04 * unit * pixel;
    c.shadowBlur = 0.046 * unit * pixel;
    const h = (size * img.height) / img.width;
    c.drawImage(img, -size / 2, -h / 2, size, h);
    c.restore();
  }
  function platform(train = level) {
    const row = Math.floor(train.end / level.cols) + 0.5;
    const offset = level.second ? (row < level.rows / 2 ? 1 : -1) : 1.6;
    return tall ? point(level.cols + 1, row + offset) : point(level.cols + 1.22, row);
  }
  function bridge(c, id, mask) {
    c.save();
    c.translate((id % level.cols) + 0.5, Math.floor(id / level.cols) + 0.5);
    if (mask === 5) c.rotate(Math.PI / 2);
    if (mask === 15) c.scale(1, 0.86);
    square(c, -0.5, -0.4, 1, 0.87, 0.04, '#5d3525');
    for (let i = 0; i < 6; i++) square(c, -0.5 + i / 6, -0.4, 0.155, 0.8, 0.013, '#e79b46');
    for (const y of [-0.42, 0.34]) {
      square(c, -0.5, y, 1, 0.084, 0.026, '#8a401b');
      square(c, -0.5, y, 1, 0.044, 0.026, '#ffe79d');
    }
    c.restore();
  }
  // The symbols match even for children who have trouble distinguishing colors.
  function badge(c, x, y, red, size) {
    c.save();
    c.translate(x, y);
    c.scale(unit * size, unit * size);
    c.beginPath();
    c.arc(0, 0, 1, 0, 2 * Math.PI);
    c.fillStyle = red ? '#d82d20' : '#1052bd';
    c.fill();
    c.strokeStyle = '#fff9e0';
    c.lineWidth = 0.14;
    c.stroke();
    c.fillStyle = '#ffec68';
    c.beginPath();
    if (red) {
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5,
          r = i % 2 ? 0.4 : 0.84;
        c.lineTo(r * Math.sin(a), -r * Math.cos(a));
      }
    } else {
      c.arc(0, 0, 0.72, 0.08, 4.59);
      c.arc(0.49, -0.49, 0.73, 3.47, 1.25, true);
    }
    c.fill();
    c.restore();
  }
  function station(c, train) {
    const p = platform(train);
    const y = p.y - (tall ? 0.71 : 0.78) * unit;
    decal(c, art.station, p.x, y, unit * (tall ? 1.23 : 1.4));
    if (level.second) badge(c, p.x, y + 0.035 * unit, train === level, 0.205);
  }
  function rebuild(state) {
    track = railway.path(state.pieces, state.check.route, tall, level);
    second = level.second && railway.path(state.pieces, state.check.second.route, tall, level, level.second);
    const c = base.getContext('2d');
    c.setTransform(pixel, 0, 0, pixel, 0, 0);
    c.clearRect(0, 0, base.width / pixel, base.height / pixel);
    ground(c);
    c.save();
    onGrid(c);
    for (const train of level.second ? [level, level.second] : [level]) {
      const ends = railway.ends(tall, level, train);
      for (const segment of [...ends.start, ...ends.finish]) railway.paint(c, segment);
    }
    state.pieces.forEach((mask, id) => {
      if (!mask) return;
      if (mask === 15) {
        // Extend the lower rails onto empty neighbors so both decks are easy to see.
        const x = (id % level.cols) + 0.5;
        const y = Math.floor(id / level.cols) + 0.5;
        const above = state.pieces[id - level.cols] ? 0 : 0.18;
        const below = state.pieces[id + level.cols] ? 0 : 0.18;
        railway.paint(c, railway.segment(x, y + (below - above) / 2, tracks.N, tracks.S, 1 + above + below));
      }
      if (level.water.includes(id) || mask === 15) bridge(c, id, mask);
      railway.paint(c, railway.tile(id, mask === 15 ? 10 : mask, level.cols));
    });
    for (const id of level.tunnels.flat())
      railway.paint(c, railway.segment(id + 0.5, 0.75, tracks.N, tracks.S, 0.5));
    c.restore();
    for (const id of level.rocks) {
      if (level.lakes.includes(id)) continue;
      const p = center(id);
      decal(c, art.rock, p.x, p.y - step * 0.04, unit * 0.94, id % 2 === 0);
    }
    level.tunnels.forEach((pair, n) => {
      for (const id of pair) {
        const p = center(id);
        const name = n ? 'moon' : 'star';
        if (tall) decal(c, art[name + '-side'], p.x - 0.055 * unit, p.y - 0.185 * unit, unit * 1.04);
        else decal(c, art[name], p.x, p.y - 0.055 * step, unit * 1.07);
      }
    });
    station(c, level);
    if (level.second) station(c, level.second);
  }
  function burst(id, now) {
    scatter(center(id), now, 0, 12);
  }
  function celebrate(state, now) {
    scatter(platform(), now, state.celebration, state.celebration === 1 ? 14 : 22);
    if (level.second) scatter(platform(level.second), now, 0, 16);
  }
  const colors = [
    ['#fffce7', '#ffcf33', '#fc8927'],
    ['#ff4c61', '#ffc2b3', '#ff8b38'],
    ['#f54384', '#ffd055', '#2bc7cf']
  ];
  function scatter(p, now, shape, count) {
    if (calm.matches) return;
    for (let i = 0; i < count; i++) {
      const a = i * 2.4,
        r = Math.random() * 0.7 + 0.4;
      sparks.push({
        x: p.x,
        y: p.y,
        t: now,
        dx: Math.cos(a) * r * (shape === 1 ? 1.9 : 1.4),
        dy: Math.sin(a) * r - 1.6,
        shape,
        color: colors[shape][i % 3]
      });
    }
  }
  function sparkles(now) {
    if (calm.matches) sparks.length = 0;
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i],
        t = (now - p.t) / 850;
      if (t >= 1) {
        sparks.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.translate(p.x + unit * t * p.dx, p.y + unit * (t * p.dy + t * t * 0.85));
      ctx.rotate(p.shape === 1 ? p.dx * 0.42 : t * 5);
      const size = unit * (1 - t) * (p.shape === 1 ? 0.09 : 0.077);
      ctx.scale(size, size);
      ctx.beginPath();
      if (p.shape === 1) {
        ctx.moveTo(0, 0.9);
        ctx.bezierCurveTo(-2, -0.5, -0.55, -1.6, 0, -0.48);
        ctx.bezierCurveTo(0.55, -1.6, 2, -0.5, 0, 0.9);
      } else if (p.shape === 2) {
        ctx.roundRect(-0.49, -1, 0.98, 2, 0.22);
      } else {
        for (let j = 0; j < 8; j++) {
          const a = (j * Math.PI) / 4,
            r = j % 2 ? 0.39 : 1;
          ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
      }
      ctx.fillStyle = p.color;
      ctx.fill();
      ctx.restore();
    }
  }
  function passenger(id, flip, state, now) {
    const p = center(id);
    const laid = state.pieces[id] || state.hint?.id === id;
    const visit = state.boarded.get(id);
    const jump =
      visit === undefined ? 0 : calm.matches || state.phase === 'done' ? 1 : Math.min(1, (now - visit) / 400);
    if (jump === 1) return;
    const r = (laid ? 0.208 : 0.443) * step;
    const x = p.x + (laid ? 0.246 * unit : 0),
      y = p.y - (laid ? 0.246 * step : 0);
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - jump * 3);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * Math.PI);
    ctx.shadowColor = '#ffa900';
    ctx.shadowBlur = unit * 0.08 * pixel;
    ctx.lineWidth = 0.041 * unit;
    ctx.strokeStyle = '#ffbb0a';
    ctx.stroke();
    ctx.fillStyle = laid ? '#fff5b7' : '#ffc9123c';
    ctx.fill();
    ctx.lineWidth = 0.018 * unit;
    ctx.strokeStyle = '#fff9ab';
    ctx.stroke();
    ctx.shadowColor = 'transparent';
    if (level.cargo && visit === undefined) {
      const sprite = id === level.birds[0] ? 'apples' : 'bakery';
      const bounce = calm.matches ? 0 : Math.sin(now * 0.004 + id);
      decal(ctx, art[sprite], x, y + step * (bounce * 0.018 - 0.022), r * 2.15);
    } else if (visit === undefined) {
      const distance = track.stops[id] - track.begin - state.progress * (track.end - track.begin);
      friends.wait(state, id, x, y - step * 0.022, r * 2.15, flip, now, distance);
    }
    if (
      laid &&
      state.check.route.includes(id) &&
      visit === undefined &&
      (!level.cargo ||
        id === level.birds[0] ||
        state.check.ready ||
        state.check.route.slice(0, state.check.route.indexOf(id)).includes(level.birds[0]))
    ) {
      ctx.beginPath();
      ctx.arc(x + r * 0.75, y + r * 0.66, 0.105 * unit, 0, Math.PI * 2);
      ctx.fillStyle = '#129763';
      ctx.fill();
      ctx.strokeStyle = 'white';
      ctx.lineWidth = unit * 0.028;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(x + r * 0.75 - 0.054 * unit, y + r * 0.64);
      ctx.lineTo(x + r * 0.75 - 0.013 * unit, y + r * 0.64 + 0.042 * unit);
      ctx.lineTo(x + r * 0.75 + 0.058 * unit, y + r * 0.64 - 0.045 * unit);
      ctx.stroke();
    }
    ctx.restore();
  }
  function trainStart() {
    const p = track.at(track.begin);
    return point(p.x, p.y);
  }
  function trainAt(x, y) {
    for (const line of second ? [track, second] : [track]) {
      for (const d of [line.begin, line.begin - 0.95]) {
        const s = line.at(d);
        const p = point(s.x, s.y);
        if (Math.abs(x - p.x) < 0.64 * unit && y > p.y - 0.85 * unit && y < p.y + 0.38 * unit)
          return line === track ? level.start : level.second.start;
      }
    }
    return -1;
  }
  // A short, silent demonstration of the first swipe, only while idle.
  const hand = new Path2D(
    'M0 25V2a5 5 0 0 1 10 0v15q5-6 10 0q5-4 9 2q9-2 9 8v9q0 15-12 17H16Q8 53 3 48L-11 30Q-15 21-6 22L0 27Z'
  );
  function showSwipe(now) {
    if (now < 0 || now > 12500 || now % 6200 > 2050 || calm.matches) return;
    const t = (now % 6200) / 2050,
      u = (1 - Math.cos(t * Math.PI)) / 2;
    const p = trainStart(),
      q = center(level.start);
    ctx.save();
    ctx.globalAlpha = Math.min(1, t * 6, (1 - t) * 5);
    ctx.translate(p.x + (q.x - p.x) * u, p.y + (q.y - p.y) * u);
    ctx.scale(unit * 0.009, unit * 0.009);
    ctx.rotate(-0.27);
    ctx.lineJoin = 'round';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#085a5f';
    ctx.fillStyle = '#fffbec';
    ctx.fill(hand);
    ctx.stroke(hand);
    ctx.restore();
  }
  function cars(state, now, line, progress, color) {
    const position = (d) => {
      const s = line.at(d);
      return { ...point(s.x, s.y, s.angle), alpha: s.alpha };
    };
    const dist = line.begin + progress * (line.end - line.begin);
    const engine = position(dist);
    const size = state.phase === 'building' ? 1.1 : 1.1 - 0.18 * Math.min(1, (dist - line.begin) * 1.6);
    const coach = position(dist - size * 0.89);
    ctx.beginPath();
    ctx.save();
    ctx.globalAlpha = Math.min(engine.alpha, coach.alpha);
    ctx.moveTo(engine.x, engine.y);
    ctx.lineTo(coach.x, coach.y);
    ctx.strokeStyle = '#403a3a';
    ctx.lineWidth = unit * 0.057;
    ctx.stroke();
    ctx.globalAlpha = coach.alpha;
    trainSprites.draw(ctx, 'coach', coach.x, coach.y, coach.angle, unit * size * 0.73, color);
    if (level.second) badge(ctx, coach.x, coach.y - 0.29 * size * unit, color === 'red', 0.17 * size);
    ctx.globalAlpha = engine.alpha;
    trainSprites.draw(ctx, 'engine', engine.x, engine.y, engine.angle, unit * size, color);
    if (state.boarded.size && state.phase === 'riding') {
      ctx.globalAlpha = coach.alpha;
      if (level.cargo) arrivals.cargo(state, coach, unit, now);
      else friends.ride(state, coach, unit * size * 0.73, unit, now);
    }
    ctx.restore();
    if (engine.alpha < 0.8) return;
    const chimney = trainSprites.chimney(engine.x, engine.y, engine.angle, unit * size);
    if (!calm.matches && now - lastPuff[color] > (state.phase === 'riding' ? 185 : 555)) {
      steam.push({ ...chimney, t: now });
      lastPuff[color] = now;
    }
  }
  function smoke(now) {
    for (let i = steam.length - 1; i >= 0; i--) {
      const s = steam[i],
        t = (now - s.t) / 1360;
      if (t >= 1) {
        steam.splice(i, 1);
        continue;
      }
      const r = unit * (0.048 + t * 0.106),
        x = s.x - t * unit * 0.34,
        y = s.y - t * unit * 0.52;
      const fill = ctx.createRadialGradient(x - 0.32 * r, y - 0.5 * r, r * 0.18, x, y, r);
      fill.addColorStop(0, '#fff');
      fill.addColorStop(1, '#fce5cc');
      ctx.save();
      ctx.globalAlpha = Math.min(1, (1 - t) * 1.35);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.restore();
    }
  }
  function guide(state, now) {
    const pulse = calm.matches ? 0 : Math.sin(now * 0.005);
    const hint = state.hint,
      id = hint?.id ?? (state.check.arrived && second ? state.check.second.at : state.check.at);
    if (id >= 0 && !tracks.blocked(id, level) && (!state.pieces[id] || hint)) {
      const p = center(id);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(unit, step);
      ctx.lineWidth = 0.026;
      ctx.strokeStyle = '#ffffe2';
      ctx.shadowColor = '#fc9300';
      ctx.shadowBlur = 0.034 * unit * pixel;
      ctx.globalAlpha = hint ? 1 : 0.8 + 0.16 * pulse;
      square(ctx, -0.448, -0.448, 0.896, 0.896, 0.096, hint ? '#fff6b8eb' : '#ffe83c77');
      ctx.setLineDash([0.11, 0.07]);
      ctx.stroke();
      ctx.restore();
    }
    if (hint) {
      ctx.save();
      onGrid(ctx);
      ctx.globalAlpha = 0.78 + 0.15 * pulse;
      if (hint.piece) railway.paint(ctx, railway.tile(hint.id, hint.piece, level.cols));
      else {
        ctx.translate((hint.id % level.cols) + 0.5, Math.floor(hint.id / level.cols) + 0.5);
        ctx.rotate(0.785);
        for (let i = 0; i < 2; i++) {
          square(ctx, -0.34, -0.065, 0.68, 0.13, 0.06, '#cf4924');
          ctx.rotate(Math.PI / 2);
        }
      }
      ctx.restore();
    }
    if (state.dragIcon) {
      const { x, y, kind } = state.dragIcon;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(unit, unit);
      ctx.globalAlpha = 0.9;
      railway.paint(ctx, railway.tile(0, kind === 'straight' ? 10 : 6, level.cols));
      ctx.restore();
    }
  }
  function draw(state, now) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, base.width, base.height);
    ctx.drawImage(base, 0, 0);
    ctx.scale(pixel, pixel);
    if (state.phase === 'building') guide(state, now);
    level.birds.forEach((id, i) => passenger(id, i % 2 === 1, state, now));
    if (state.phase === 'done') sparkles(now);
    if (second) cars(state, now, second, state.blueProgress, 'blue');
    cars(state, now, track, state.progress, 'red');
    smoke(now);
    if (state.phase === 'done') {
      const p = platform();
      if (level.second && !tall) p.x -= 0.65 * unit;
      arrivals.welcome(state, p, unit, now);
      if (level.second) arrivals.welcome(state, platform(level.second), unit, now, true);
    } else sparkles(now);
    if (
      state.phase === 'building' &&
      !state.pieces.some((mask, id) => mask && !level.fixed[id]) &&
      !state.tool &&
      !state.hint
    )
      showSwipe(now - state.showAfter);
  }
  return {
    ready,
    resize,
    locate,
    center,
    rebuild,
    draw,
    burst,
    celebrate,
    trainAt,
    get second() {
      return second;
    },
    get tall() {
      return tall;
    },
    get track() {
      return track;
    }
  };
})();
