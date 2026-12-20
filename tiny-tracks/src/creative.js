'use strict';

// Each cell contains a decoration name, a two-ended railway piece, or null.
// The island can have any number of separate lines. Each gets its own train.
const islandRules = (() => {
  const size = { cols: 10, rows: 6 };
  const count = size.cols * size.rows;
  const { N, E, S, W, back, sides } = tracks;
  const next = (id, dir) => tracks.neighbor(id, dir, size);
  const toward = (id, other) => tracks.toward(id, other, size);
  const pieces = [W | E, N | S, N | E, E | S, S | W, W | N];
  const rail = (item) => typeof item === 'number';
  const decorations = [
    'house',
    'tree',
    'bunny',
    'station',
    'pond',
    'puffin',
    'rock',
    'apples',
    'bakery',
    'fox',
    'windmill',
    'snowman'
  ];

  function starter() {
    const cells = Array(count).fill(null);
    const loop = [
      10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 29, 39, 49, 59, 58, 57, 56, 55, 54, 53, 52, 51, 50, 40, 30, 20,
      10
    ];
    draw(cells, loop);
    cells[4] = 'station';
    cells[22] = cells[43] = 'house';
    cells[27] = cells[44] = 'tree';
    cells[46] = 'pond';
    cells[38] = 'bunny';
    return cells;
  }
  function valid(cells) {
    return (
      Array.isArray(cells) &&
      cells.length === count &&
      Array.from(cells).every((item) => item === null || decorations.includes(item) || pieces.includes(item))
    );
  }

  // At either end of a new stroke, favor a connection to an existing line.
  function freeEnd(cells, id, used) {
    const attached = sides.find((dir) => dir !== used && cells[next(id, dir)] & back(dir));
    return attached || back(used);
  }
  function draw(cells, line) {
    const last = line.length - 1;
    const loop = line[0] === line[last];
    for (let i = 0; i < line.length - (loop ? 1 : 0); i++) {
      const id = line[i];
      let entry = i > 0 ? toward(id, line[i - 1]) : loop ? toward(id, line[last - 1]) : null;
      let exit = i < last ? toward(id, line[i + 1]) : null;
      if (!entry) entry = freeEnd(cells, id, exit);
      if (!exit) exit = freeEnd(cells, id, entry);
      cells[id] = entry | exit;
    }
  }
  function tapRail(cells, id) {
    const item = cells[id];
    if (rail(item)) {
      // Repeated taps turn corners through four orientations, then offer a straight.
      cells[id] = pieces[(pieces.indexOf(item) + 1) % pieces.length];
      return;
    }
    const ends = sides.filter((dir) => cells[next(id, dir)] & back(dir));
    const a = ends[0] || E;
    cells[id] = a | (ends[1] || back(a));
  }

  function routes(cells) {
    const seen = new Set(),
      lines = [];
    function trace(id, entry) {
      const parts = [];
      while (!seen.has(id) && cells[id] & entry) {
        seen.add(id);
        const exit = cells[id] ^ entry;
        parts.push({ id, entry, exit });
        id = next(id, exit);
        entry = back(exit);
      }
      if (parts.length >= 2) lines.push({ parts, loop: id === parts[0].id });
    }
    // Trace open lines from their loose ends first, then the closed circuits.
    for (let id = 0; id < count; id++) {
      if (!rail(cells[id]) || seen.has(id)) continue;
      const loose = sides.find((dir) => cells[id] & dir && !(cells[next(id, dir)] & back(dir)));
      if (loose) trace(id, loose);
    }
    for (let id = count - 1; id >= 0; id--) {
      if (rail(cells[id]) && !seen.has(id))
        trace(
          id,
          sides
            .slice()
            .reverse()
            .find((s) => cells[id] & s)
        );
    }
    return lines;
  }
  return { size, count, decorations, starter, valid, draw, tapRail, routes, rail, toward };
})();

const creative = (() => {
  const rules = islandRules;
  const { cols, rows } = rules.size;
  const key = 'tiny-tracks.island.v1';
  const shelves = [
    ['house', 'tree', 'bunny'],
    ['pond', 'station', 'rock'],
    ['apples', 'puffin', 'windmill'],
    ['fox', 'bakery', 'snowman']
  ];
  const awards = { apples: 6, puffin: 12, windmill: 15, fox: 21, bakery: 24, snowman: 30 };
  const find = (name) => document.getElementById('island-' + name);
  let canvas,
    ctx,
    base,
    section,
    leave,
    colors,
    tickets,
    playing = false,
    active = false;
  let cells,
    color = 'red',
    shelf = 0,
    tool = 'house',
    undo = [],
    art = {},
    lines = [],
    drag,
    lastHover,
    hover = -1;
  let unit,
    step,
    tall,
    left,
    top,
    pixel,
    frameId,
    notice,
    previousTime,
    elapsed = 0,
    chug = 0;

  function save() {
    try {
      localStorage.setItem(key, JSON.stringify({ cells, color }));
    } catch {
      say(
        railText('Keep this tab open to keep your island.', 'Zostaw tę kartę otwartą, żeby zachować wyspę.')
      );
    }
  }
  function load() {
    // When storage is unavailable, keep the current island across map visits.
    if (cells) return;
    try {
      const data = JSON.parse(localStorage.getItem(key));
      if (rules.valid(data?.cells)) cells = data.cells;
      if (colors.includes(data?.color)) color = data.color;
    } catch {}
    cells ??= rules.starter();
  }
  function say(text) {
    const message = find('message');
    message.textContent = text;
    message.hidden = false;
    clearTimeout(notice);
    notice = setTimeout(() => (message.hidden = true), 2300);
  }
  function colorButton() {
    lastHover = undefined;
    const button = find('color');
    button.hidden = colors.length < 2;
    const c = button.querySelector('canvas').getContext('2d');
    c.clearRect(0, 0, 180, 180);
    trainSprites.draw(c, 'engine', 90, 127, 0, 156, color);
    const train = railNames.item(color);
    button.title = railText('Train color · ' + color, train);
    button.setAttribute(
      'aria-label',
      railText('Change train color · ' + color, 'Zmień kolor pociągu. ' + train)
    );
  }
  function select(kind) {
    lastHover = undefined;
    tool = kind;
    section
      .querySelectorAll('[data-toy]')
      .forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.toy === tool)));
  }
  function palette() {
    section.querySelectorAll('[data-slot]').forEach((button) => {
      const toy = shelves[shelf][+button.dataset.slot],
        required = awards[toy];
      button.dataset.toy = toy;
      button.disabled = required > tickets;
      if (button.disabled) {
        button.innerHTML =
          '<svg viewBox="0 0 48 48"><path d="M12 19V14A12 12 0 0 1 36 14v5h2a5 5 0 0 1 5 5v17a5 5 0 0 1-5 5H10a5 5 0 0 1-5-5V24a5 5 0 0 1 5-5ZM18 19H30V14A6 6 0 0 0 18 14Z"/><text x="24" y="39" font-size="19" text-anchor="middle" fill="white">' +
          required +
          '</text></svg>';
        button.title = railText(
          'Unlock ' + toy + ' at ' + required + ' tickets',
          railNames.item(toy) + '. Odblokujesz po zdobyciu ' + required + ' biletów.'
        );
      } else {
        button.replaceChildren(art[toy].cloneNode());
        button.title = railNames.item(toy);
      }
      button.setAttribute('aria-label', button.title);
    });
    select(tool);
  }

  function point(x, y) {
    return tall
      ? { x: left + y * unit, y: top + (cols - x) * step }
      : { x: left + x * unit, y: top + y * step };
  }
  function center(id) {
    return point((id % cols) + 0.5, Math.floor(id / cols) + 0.5);
  }
  function at(x, y) {
    const col = Math.floor((x - left) / unit),
      row = Math.floor((y - top) / step);
    if (col < 0 || row < 0 || col >= (tall ? rows : cols) || row >= (tall ? cols : rows)) return -1;
    return tall ? col * cols + cols - 1 - row : row * cols + col;
  }
  function layout() {
    if (!active) return;
    cancelDrag();
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    tall = w <= h;
    pixel = Math.min(devicePixelRatio, 2, Math.sqrt(4e6 / (w * h)));
    base.width = canvas.width = Math.round(w * pixel);
    base.height = canvas.height = Math.round(h * pixel);
    const dock = tall ? Math.min(0.158 * w, 0.1 * h) * 2.29 : Math.min(0.1 * w, 0.15 * h);
    const ceiling = tall ? Math.min(0.12 * w, 0.1 * h) + 12 : 0.073 * h;
    const room = h - dock - ceiling - 0.09 * Math.min(w, h);
    unit = tall ? Math.min(w / 6.62, room / 9.25) : Math.min(w / 12.3, room / 5.32);
    step = unit * (tall ? 0.925 : 0.878);
    left = (w - (tall ? rows : cols) * unit) / 2;
    top = ceiling + (room - (tall ? cols : rows) * step) / 2;
    rebuild();
  }
  function toy(c, name, x, y) {
    if (name === 'pond') {
      c.save();
      c.translate(x, y);
      c.scale(unit, step);
      c.beginPath();
      c.ellipse(0, 0, 0.55, 0.49, -0.2, 0, Math.PI * 2);
      const blue = c.createLinearGradient(0, -0.5, 0, 0.5);
      blue.addColorStop(0, '#006ba0');
      blue.addColorStop(0.6, '#16d2e7');
      blue.addColorStop(1, '#93ffda');
      c.fillStyle = blue;
      c.fill();
      c.strokeStyle = '#edda82';
      c.lineWidth = 0.039;
      c.stroke();
      c.beginPath();
      c.ellipse(-0.07, -0.02, 0.37, 0.31, -0.2, Math.PI * 0.98, Math.PI * 1.52);
      c.strokeStyle = '#fff9';
      c.stroke();
      for (const [px, py, r] of [
        [0.27, 0.13, 0.11],
        [0.07, 0.23, 0.075],
        [-0.32, -0.23, 0.06]
      ]) {
        c.beginPath();
        c.ellipse(px, py, r, r * 0.79, -0.3, 0, Math.PI * 2);
        c.fillStyle = '#82d442';
        c.fill();
        c.strokeStyle = '#1f936b';
        c.lineWidth = 0.016;
        c.stroke();
      }
      c.restore();
      return;
    }
    const sprite = art[name];
    if (!sprite?.naturalWidth) return;
    const ratio =
      { station: 1.46, tree: 1.18, bunny: 0.84, puffin: 0.81, fox: 0.86, windmill: 1.3, rock: 0.84 }[name] ||
      1.18;
    const size = ratio * unit;
    const height = (size * sprite.height) / sprite.width;
    c.save();
    c.shadowColor = '#49250866';
    c.shadowBlur = unit * 0.06 * pixel;
    c.shadowOffsetY = unit * 0.04 * pixel;
    c.drawImage(sprite, x - size / 2, y + step * 0.405 - height, size, height);
    c.restore();
  }

  function part(id, entry, exit) {
    return railway.segment((id % cols) + 0.5, Math.floor(id / cols) + 0.5, entry, exit);
  }
  function rebuild() {
    const ground = base.getContext('2d');
    ground.setTransform(pixel, 0, 0, pixel, 0, 0);
    ground.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
    ground.save();
    ground.translate(left, top + (tall ? cols * step : 0));
    ground.scale(unit, step);
    if (tall) ground.rotate(-Math.PI / 2);
    cells.forEach((value, id) => {
      if (!rules.rail(value)) return;
      const from = tracks.sides.find((side) => side & value);
      railway.paint(ground, part(id, from, value ^ from));
    });
    ground.restore();
    // Paint short objects before the next row so rooftops can overlap naturally.
    for (const pond of [true, false]) {
      cells.forEach((value, id) => {
        if (typeof value === 'string' && (value === 'pond') === pond) {
          const p = center(id);
          toy(ground, value, p.x, p.y);
        }
      });
    }
    lastHover = undefined;
    lines = rules.routes(cells).map(({ parts, loop }) => {
      const path = parts.map((p) => part(p.id, p.entry, p.exit));
      return { path, loop, length: path.reduce((n, s) => n + s.length, 0) };
    });
    find('undo').disabled = !undo.length;
  }
  function train(line, index) {
    const { path, length, loop } = line;
    const coach = length >= 2.6;
    const spacing = coach ? 0.86 : 0;
    const margin = 0.48;
    const range = length - spacing - 2 * margin;
    const motion = elapsed * 1.8;
    const distance = loop
      ? (length * 0.8 + motion) % length
      : margin + spacing + range - Math.abs((motion % (2 * range)) - range);
    function car(name, dist, size) {
      if (dist < 0) dist += length;
      for (const section of path) {
        if (dist > section.length) {
          dist -= section.length;
          continue;
        }
        const track = section.at(dist),
          p = point(track.x, track.y);
        const heading = track.angle - (tall ? Math.PI / 2 : 0);
        const tint = colors[(colors.indexOf(color) + index) % colors.length];
        trainSprites.draw(ctx, name, p.x, p.y, heading, size * unit, tint);
        if (playing && name === 'engine') {
          const stack = trainSprites.chimney(p.x, p.y, heading, size * unit);
          for (let n = 0; n < 3; n++) {
            const age = (elapsed * 1.1 + n / 3) % 1;
            ctx.beginPath();
            ctx.arc(
              stack.x - age * 0.47 * unit * Math.cos(heading),
              stack.y - age * 0.52 * unit,
              (0.055 + age * 0.083) * unit,
              0,
              Math.PI * 2
            );
            ctx.fillStyle = 'rgba(255,255,255,' + (0.87 - age * 0.87) + ')';
            ctx.fill();
          }
        }
        break;
      }
    }
    if (coach) car('coach', distance - spacing, 0.72);
    car('engine', distance, 0.96);
  }
  function draw(now) {
    if (!active) return;
    frameId = requestAnimationFrame(draw);
    // At rest the scene changes only with a new tool, cursor position or edit.
    if (!playing && lastHover === hover) return;
    lastHover = playing ? undefined : hover;
    if (playing) {
      elapsed += Math.max(0, Math.min(0.07, (now - previousTime) / 1000));
      if (now > chug) {
        railAudio.play('chug');
        chug = now + 380;
      }
    }
    previousTime = now;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(base, 0, 0);
    ctx.scale(pixel, pixel);
    lines.forEach(train);
    if (!playing && hover >= 0) {
      const p = center(hover);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(unit, step);
      ctx.beginPath();
      ctx.roundRect(-0.46, -0.46, 0.92, 0.92, 0.1);
      ctx.fillStyle = tool === 'erase' ? '#ff8b7388' : '#fff65f60';
      ctx.fill();
      ctx.strokeStyle = '#fff9d6';
      ctx.lineWidth = 0.039;
      ctx.setLineDash([0.1, 0.07]);
      ctx.stroke();
      ctx.restore();
      if (tool !== 'rail' && tool !== 'erase' && !rules.rail(cells[hover])) {
        ctx.globalAlpha = 0.91;
        toy(ctx, tool, p.x, p.y - 0.31 * step);
        ctx.globalAlpha = 1;
      }
    }
  }
  function place(id) {
    if (tool === 'erase') cells[id] = null;
    else if (tool === 'rail') rules.tapRail(cells, id);
    else if (!rules.rail(cells[id])) cells[id] = tool;
    else {
      railAudio.play('rock');
      return;
    }
    railAudio.play('place');
  }
  function commit(before) {
    if (cells.every((cell, i) => cell === before[i])) return;
    if (undo.length >= 50) undo.shift();
    undo.push(before);
    elapsed = 0;
    rebuild();
    save();
  }
  function stroke(id) {
    if (id < 0 || drag.tool) return;
    const { line, before } = drag;
    const last = line.at(-1);
    if (last === id) return;
    if (tool === 'erase') {
      line.push(id);
      if (cells[id] !== null) {
        cells[id] = null;
        rebuild();
        railAudio.play('undo');
      }
      return;
    }
    if (tool !== 'rail' || !rules.toward(last, id) || (line.at(-1) === line[0] && line.length > 1)) return;
    const earlier = line.indexOf(id);
    if (earlier === 0 && line.length > 3) line.push(id);
    else if (earlier >= 0) line.length = earlier + 1;
    else line.push(id);
    cells = before.slice();
    if (line.length > 1) rules.draw(cells, line);
    railAudio.play(earlier > 0 ? 'undo' : 'place');
    rebuild();
  }
  function down(e) {
    if (playing || drag || e.button !== 0 || !e.isPrimary) return;
    const button = e.target.closest('button');
    if (button?.disabled) return;
    const picked = button?.dataset.toy;
    if (!picked && e.target !== canvas) return;
    const first = at(e.clientX, e.clientY);
    if (!picked && first < 0) return;
    railAudio.unlock();
    if (picked) {
      select(picked);
      railAudio.play('rotate');
    }
    section.setPointerCapture(e.pointerId);
    hover = first;
    drag = {
      pointer: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      before: cells.slice(),
      tool: picked,
      line: [first]
    };
    if (!picked && tool === 'erase' && cells[first] !== null) {
      cells[first] = null;
      rebuild();
      railAudio.play('undo');
    }
  }
  function move(e) {
    if (playing) return;
    const x = e.clientX,
      y = e.clientY;
    if (!drag) {
      hover = e.target === canvas ? at(x, y) : -1;
      return;
    }
    if (e.pointerId !== drag.pointer) return;
    hover = at(x, y);
    const n = Math.ceil(Math.hypot(x - drag.x, y - drag.y) / 8);
    for (let i = 1; i <= n; i++) stroke(at(drag.x + ((x - drag.x) * i) / n, drag.y + ((y - drag.y) * i) / n));
    drag.x = x;
    drag.y = y;
  }
  function up(e) {
    if (!drag || e.pointerId !== drag.pointer) return;
    move(e);
    const { before, line } = drag;
    if (hover >= 0 && line.length === 1 && tool !== 'erase') place(hover);
    if (hover >= 0 && tool === 'erase' && drag.tool) place(hover);
    hover = -1;
    drag = null;
    commit(before);
  }
  function cancelDrag() {
    hover = -1;
    if (drag) {
      cells = drag.before;
      drag = null;
      rebuild();
    }
  }
  function startStop() {
    cancelDrag();
    if (!lines.length) {
      railAudio.play('rock');
      select('rail');
      say(railText('Draw a track for your train!', 'Narysuj tor dla pociągu!'));
      railAudio.speak('draw');
      return;
    }
    playing = !playing;
    chug = performance.now() + 600;
    previousTime = performance.now();
    railAudio.play(playing ? 'whistle' : 'undo');
    controls();
  }
  function controls() {
    const play = find('run');
    play.setAttribute(
      'aria-label',
      playing ? railText('Stop trains', 'Zatrzymaj pociągi') : railText('Start trains', 'Uruchom pociągi')
    );
    play.children[0].toggleAttribute('hidden', playing);
    play.children[1].toggleAttribute('hidden', !playing);
    find('tray').hidden = find('undo').hidden = section.querySelector('[data-toy=erase]').hidden = playing;
    canvas.style.cursor = playing ? 'default' : 'crosshair';
  }
  function keys(e) {
    if (!active) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      if (playing) startStop();
      else leave();
      return;
    }
    if (playing || e.target !== canvas) return;
    if (hover < 0) hover = 34;
    if (e.key === 'Enter' || e.key === ' ') {
      const before = cells.slice();
      place(hover);
      commit(before);
      e.preventDefault();
    } else if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp'].includes(e.key)) {
      const p = center(hover);
      const dest = at(
        p.x + unit * ((e.key === 'ArrowRight') - (e.key === 'ArrowLeft')),
        p.y + step * ((e.key === 'ArrowDown') - (e.key === 'ArrowUp'))
      );
      if (dest >= 0) hover = dest;
      e.preventDefault();
    }
  }
  function init() {
    section = document.getElementById('creative');
    canvas = find('yard');
    ctx = canvas.getContext('2d');
    base = document.createElement('canvas');
    trainSprites.ready.then(() => {
      if (active) colorButton();
    });
    for (const name of rules.decorations) {
      const img = new Image();
      if (name === 'pond') {
        const icon = document.createElement('canvas');
        icon.width = icon.height = 144;
        const c = icon.getContext('2d');
        unit = step = 116;
        pixel = 1;
        toy(c, name, 72, 72);
        img.src = icon.toDataURL();
      } else img.src = 'assets/' + name + '.webp';
      img.alt = '';
      img.onload = () => {
        if (active) rebuild();
      };
      img.onerror = () => recoverIcon(img);
      art[name] = img;
    }
    railway.icon(section.querySelector('[data-toy=rail] canvas'), 'curve');
    section.addEventListener('pointerdown', down);
    section.addEventListener('pointermove', move);
    section.addEventListener('pointerup', up);
    section.addEventListener('pointercancel', cancelDrag);
    section.addEventListener('lostpointercapture', cancelDrag);
    section.addEventListener('pointerleave', () => {
      hover = -1;
    });
    section.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (btn?.dataset.toy && e.detail === 0) select(btn.dataset.toy);
    });
    find('map').onclick = () => leave();
    find('undo').onclick = () => {
      cancelDrag();
      if (undo.length) {
        cells = undo.pop();
        railAudio.play('undo');
        rebuild();
        save();
      }
    };
    find('more').onclick = () => {
      cancelDrag();
      shelf = (shelf + 1) % shelves.length;
      if (awards[shelves[shelf][0]] > tickets) shelf = 0;
      tool = shelves[shelf][0];
      palette();
      railAudio.play('rotate');
    };
    find('color').onclick = () => {
      color = colors[(colors.indexOf(color) + 1) % colors.length];
      colorButton();
      save();
      railAudio.play('rotate');
    };
    find('run').onclick = startStop;
  }
  function open(ticketCount, onLeave, reward) {
    if (!section) init();
    if (active) close();
    tickets = ticketCount;
    colors = journey.colors(tickets);
    leave = () => {
      close();
      onLeave();
    };
    load();
    // Tapping a new toy on the arrival screen puts it directly in hand.
    if (colors.includes(reward)) {
      color = reward;
      save();
    } else if (rules.decorations.includes(reward) && !(awards[reward] > tickets)) {
      shelf = shelves.findIndex((items) => items.includes(reward));
      tool = reward;
    }
    active = true;
    playing = false;
    elapsed = 0;
    section.hidden = false;
    layout();
    palette();
    controls();
    colorButton();
    window.addEventListener('keydown', keys);
    window.addEventListener('blur', cancelDrag);
    resume();
  }
  function pause() {
    if (!active) return;
    cancelDrag();
    cancelAnimationFrame(frameId);
  }
  function resume() {
    previousTime = performance.now();
    chug = previousTime + 380;
    frameId = requestAnimationFrame(draw);
  }
  function close() {
    if (!active) return;
    cancelDrag();
    active = playing = false;
    clearTimeout(notice);
    find('message').hidden = true;
    section.hidden = true;
    window.removeEventListener('keydown', keys);
    window.removeEventListener('blur', cancelDrag);
    cancelAnimationFrame(frameId);
  }
  return {
    open,
    close,
    pause,
    resume,
    layout,
    get active() {
      return active;
    }
  };
})();
