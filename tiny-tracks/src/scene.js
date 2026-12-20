'use strict';

const scene = (() => {
  const view = document.querySelector('#island');
  const ctx = view.getContext('2d');
  const base = document.createElement('canvas');
  const terrain = document.createElement('canvas');
  let geometry, landscape, stations, lastPieces, placedAt;
  const placing = [];
  const lawn = document.querySelector('#lawn');
  const art = {};
  for (const name of [
    'scenery',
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
  const winter = railWinter(ctx, art, decal, calm);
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
    // Clear the mission above the station roof in portrait, and both
    // winter badges below the corner controls in landscape.
    let minTop = 0;
    if (tall || level.second) {
      const menu = document.getElementById('map').getBoundingClientRect();
      if (tall || (w - cols * unit) / 2 < menu.right * 2 + 2.1 * unit) {
        const height = tall ? rows * 0.95 + 4.95 : rows * 0.9 + 2.25;
        unit = Math.min(unit, (h - menu.bottom) / height);
        minTop = menu.bottom + (tall ? 2.23 : 0.95) * unit;
      }
    }
    step = unit * (tall ? 0.95 : 0.9);
    left = (w - cols * unit) / 2;
    top = Math.max(minTop, (h - rows * step) / 2 - (tall ? -0.03 : 0.18) * unit);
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
    steam.length = sparks.length = placing.length = 0;
    lastPieces = null;
    const inset = Math.ceil(0.25 * unit * pixel);
    geometry = { left, top, unit, step, pixel, cols, rows, tall, w, h, inset };
    landscape = railLandscape(view.parentElement, art.scenery, geometry);
    stations = (level.second ? [level, level.second] : [level]).map(station);
    // Track edits reuse the textured tiles. Cache just the board and its shadow.
    terrain.width = Math.ceil(cols * unit * pixel) + 2 * inset;
    terrain.height = Math.ceil(rows * step * pixel) + 2 * inset;
    const c = terrain.getContext('2d');
    c.scale(pixel, pixel);
    railGround(c, level, { ...geometry, left: inset / pixel, top: inset / pixel });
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
  function station(train) {
    const p = platform(train);
    const size = unit * (tall ? 1.21 : 1.37);
    const x = p.x - (tall || level.second ? 0 : unit * 0.19);
    const y = p.y - unit * (tall ? 0.71 : 0.8);
    return { x, y, size, train };
  }
  function lanterns(now) {
    if (calm.matches) return;
    for (const { x, y, size } of stations) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(size / 320, size / 320);
      const time = (now + x) / 1000;
      mapScenery.drift(ctx, 86, -96, 116, time, 1);
      mapScenery.beacon(ctx, [-69, 19], time);
      ctx.restore();
    }
  }
  function rebuild(state) {
    track = railway.path(state.pieces, state.check.route, tall, level);
    second = level.second && railway.path(state.pieces, state.check.second.route, tall, level, level.second);
    const c = base.getContext('2d');
    c.setTransform(pixel, 0, 0, pixel, 0, 0);
    c.clearRect(0, 0, base.width / pixel, base.height / pixel);
    const inset = geometry.inset / pixel;
    c.drawImage(terrain, left - inset, top - inset, terrain.width / pixel, terrain.height / pixel);
    c.save();
    onGrid(c);
    for (const { train } of stations) {
      const ends = railway.ends(tall, level, train);
      for (const sections of [ends.start, ends.finish]) {
        railBed(c, sections, tall, unit * pixel);
        for (const segment of sections) railway.paint(c, segment);
      }
    }
    placing.length = 0;
    placedAt = boardTime();
    state.pieces.forEach((mask, id) => {
      if (!mask) return;
      if (lastPieces && lastPieces[id] !== mask && !calm.matches && state.phase === 'building') {
        placing.push({ id, mask, turn: tracks.turn(lastPieces[id]) === mask });
        return;
      }
      if (mask === 15) {
        // Extend the lower rails onto empty neighbors so both decks are easy to see.
        const x = (id % level.cols) + 0.5;
        const y = Math.floor(id / level.cols) + 0.5;
        const above = state.pieces[id - level.cols] ? 0 : 0.18;
        const below = state.pieces[id + level.cols] ? 0 : 0.18;
        railway.paint(c, railway.segment(x, y + (below - above) / 2, tracks.N, tracks.S, 1 + above + below));
      }
      piece(c, id, mask);
    });
    lastPieces = state.pieces;
    for (const id of level.tunnels.flat())
      railway.paint(c, railway.segment(id + 0.5, 0.75, tracks.N, tracks.S, 0.5));
    c.restore();
    for (const [i, id] of level.rocks.entries()) {
      if (level.lakes.includes(id)) continue;
      const { x, y } = center(id);
      if (i % 3 === 1 && !level.second) {
        drawPlant(c, art.scenery, { name: 'rocks', x, y: y + step * 0.35, size: unit * 0.89 }, 0);
        continue;
      }
      const rock = [x, y - step * 0.04, unit * 0.94, id % 2 === 0];
      decal(c, art.rock, ...rock);
      if (level.second) winter.snowcap(c, ...rock);
    }
    level.tunnels.forEach((pair, n) => {
      for (const id of pair) {
        const p = center(id);
        const name = n ? 'moon' : 'star';
        if (tall) decal(c, art[name + '-side'], p.x - 0.055 * unit, p.y - 0.185 * unit, unit * 1.04);
        else decal(c, art[name], p.x, p.y - 0.055 * step, unit * 1.07);
      }
    });
    for (const { x, y, size, train } of stations) {
      decal(c, art.station, x, y, size);
      if (level.second) badge(c, x, y + 0.035 * unit, train === level, 0.205);
    }
  }
  function piece(c, id, mask) {
    if (level.water.includes(id) || mask === 15) bridge(c, id, mask);
    railway.paint(c, railway.tile(id, mask === 15 ? 10 : mask, level.cols));
  }
  // Draw only the moving pieces above the board. The next edit can interrupt
  // a placement immediately, even in the middle of a fast continuous swipe.
  function settle(c, t) {
    c.save();
    onGrid(c);
    for (const { id, mask, turn } of placing) {
      const x = (id % level.cols) + 0.5,
        y = Math.floor(id / level.cols) + 0.5;
      const scale = 1 - 0.18 * (1 - t) ** 2 + 0.055 * Math.sin(Math.PI * t);
      c.save();
      c.translate(x, y);
      c.scale(scale, scale);
      if (turn) c.rotate((-Math.PI / 2) * (1 - t) ** 3);
      c.translate(-x, -y);
      piece(c, id, mask);
      c.restore();
    }
    c.restore();
    if (t === 1) placing.length = 0;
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
    const r = (laid ? 0.208 : 0.434) * step;
    const x = p.x + (laid ? 0.246 * unit : 0),
      y = p.y - (laid ? 0.246 * step : 0);
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - jump * 3);
    // A little enamel medallion. The rim stays visible against both grass and amber leaves.
    const gold = ctx.createLinearGradient(x, y - r, x, y + r);
    gold.addColorStop(0, '#fffada');
    gold.addColorStop(0.34, '#ffcb2f');
    gold.addColorStop(0.7, '#fff295');
    gold.addColorStop(1, '#f2900e');
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * Math.PI);
    ctx.shadowColor = '#7734006e';
    ctx.shadowOffsetY = r * 0.11;
    ctx.shadowBlur = r * pixel * 0.13;
    ctx.fillStyle = '#bf660c';
    ctx.fill();
    ctx.shadowColor = 'transparent';
    const enamel = ctx.createRadialGradient(x, y - 0.51 * r, 0.08 * r, x, y, r);
    enamel.addColorStop(0, '#fff9c9');
    enamel.addColorStop(0.66, '#ffdf86');
    enamel.addColorStop(1, '#ffc24a');
    ctx.fillStyle = enamel;
    ctx.fill();
    ctx.lineWidth = r * 0.083;
    ctx.strokeStyle = gold;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, r * 0.91, 0, 2 * Math.PI);
    ctx.lineWidth = r * 0.035;
    ctx.strokeStyle = '#ffffffdf';
    ctx.stroke();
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
    for (const car of [engine, coach]) {
      ctx.save();
      ctx.translate(car.x, car.y + unit * 0.065);
      ctx.rotate(car.angle);
      const width = unit * size * (car === coach ? 0.45 : 0.59);
      ctx.scale(width, 0.25 * size * unit);
      const shade = ctx.createRadialGradient(0, 0, 0.26, 0, 0, 1);
      shade.addColorStop(0, '#35160588');
      shade.addColorStop(1, '#35160500');
      ctx.fillStyle = shade;
      ctx.globalAlpha = car.alpha;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    }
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
    if (!calm.matches && now - lastPuff[color] > (state.phase === 'riding' ? 174 : 428)) {
      steam.push({ ...chimney, t: now, drift: 0.37 + 0.12 * Math.sin(now / 940) });
      lastPuff[color] = now;
    }
  }
  function smoke(now) {
    if (calm.matches) steam.length = 0;
    for (let i = steam.length - 1; i >= 0; i--) {
      const s = steam[i],
        t = (now - s.t) / 1610;
      if (t >= 1) {
        steam.splice(i, 1);
        continue;
      }
      const r = unit * (0.034 + 0.12 * t);
      ctx.save();
      ctx.translate(s.x - unit * s.drift * t * t, s.y - unit * (0.77 * t - 0.2 * t * t));
      ctx.scale(r, r);
      ctx.rotate(-t * 0.8);
      const fill = ctx.createRadialGradient(-0.3, -0.5, 0.16, 0, 0, 1.32);
      fill.addColorStop(0, '#fff');
      fill.addColorStop(0.55, '#fff9f3');
      fill.addColorStop(1, '#ffe2cdad');
      ctx.globalAlpha = Math.min(1, (1 - t) * 1.55, 0.35 + t * 5);
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = (i * 2 * Math.PI) / 5;
        const x = Math.cos(a) * 0.56,
          y = Math.sin(a) * 0.52;
        ctx.moveTo(x + 0.71, y);
        ctx.arc(x, y, 0.71, 0, Math.PI * 2);
      }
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
    ctx.save();
    ctx.scale(pixel, pixel);
    landscape(ctx, now, calm.matches);
    ctx.restore();
    if (second) winter.snowfall(base.width, base.height, unit * pixel, now);
    const placement = calm.matches ? 1 : Math.max(0, Math.min(1, (now - placedAt) / 170));
    if (placing.length && placement === 1) settle(base.getContext('2d'), placement);
    ctx.drawImage(base, 0, 0);
    ctx.scale(pixel, pixel);
    if (placing.length) settle(ctx, placement);
    lanterns(now);
    if (!calm.matches) railRipples(ctx, level, geometry, now, state.pieces);
    if (second) {
      const red = platform(),
        blue = platform(level.second);
      const progress = Math.min(state.progress, state.blueProgress);
      winter.greeter(red, unit, tall && red.x > blue.x, state.check.arrived, progress, now);
      winter.greeter(blue, unit, tall && blue.x > red.x, state.check.second.arrived, progress, now + 850);
    }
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
    // Downloads start above. Decode when main.js is ready to handle failures.
    get ready() {
      return Promise.all([trainSprites.ready, ...Object.values(art).map((pic) => pic.decode())]);
    },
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
