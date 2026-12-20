'use strict';

const worldMap = (() => {
  const page = document.getElementById('world');
  const dialog = document.getElementById('routes');
  function notifyPicker() {
    if (window.name === 'mini-games') window.parent.postMessage({ gameMenu: !page.hidden && !dialog.open }, '*');
  }
  const express = document.getElementById('express');
  const stops = ['clover', 'bay', 'autumn', 'snow'].map((id) => document.getElementById(id));
  const workshop = document.getElementById('workshop');
  const routes = document.getElementById('levels');
  const status = document.getElementById('locked');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const c = express.getContext('2d');
  let timeout,
    lastStop = 0,
    ticketsOnMap = 0;
  let scenery,
    train,
    frame,
    lastTime,
    elapsed = 0;
  // Positions along the painted railway. The express moves up the line as
  // tickets are earned. The carriage trails it along the same bends.
  const paths = [
    [
      [0.078, 0.706],
      [0.133, 0.698],
      [0.204, 0.699],
      [0.27, 0.703],
      [0.318, 0.704],
      [0.374, 0.68],
      [0.393, 0.634],
      [0.385, 0.564],
      [0.36, 0.51],
      [0.359, 0.476],
      [0.381, 0.444],
      [0.414, 0.424],
      [0.42, 0.402],
      [0.4, 0.375],
      [0.399, 0.345],
      [0.42, 0.32],
      [0.457, 0.308],
      [0.522, 0.297],
      [0.605, 0.379],
      [0.676, 0.408],
      [0.718, 0.42],
      [0.754, 0.409],
      [0.772, 0.37],
      [0.811, 0.35]
    ],
    [
      [0.128, 0.688],
      [0.169, 0.68],
      [0.253, 0.68],
      [0.373, 0.684],
      [0.477, 0.685],
      [0.565, 0.681],
      [0.627, 0.67],
      [0.65, 0.645],
      [0.623, 0.619],
      [0.568, 0.583],
      [0.587, 0.556],
      [0.621, 0.532],
      [0.606, 0.509],
      [0.561, 0.485],
      [0.555, 0.463],
      [0.58, 0.448],
      [0.62, 0.44],
      [0.74, 0.432],
      [0.609, 0.365],
      [0.492, 0.335],
      [0.447, 0.307],
      [0.252, 0.28],
      [0.163, 0.262],
      [0.151, 0.231],
      [0.222, 0.205]
    ]
  ];
  function trainPosition(tickets, tall, w, h) {
    const points = paths[+tall];
    const size = Math.min(w * (tall ? 0.154 : 0.086), h * (tall ? 0.095 : 0.15));
    let index =
      tickets < 10
        ? 2 + tickets * 0.28
        : tickets < 20
          ? 14 + (tickets - 10) * 0.28
          : 20 + Math.min(tickets - 20, 10) * 0.28;
    // The sea between stations has no rails, so park on an approach.
    if (tall && tickets >= 20) index = 21.8 + Math.min(tickets - 20, 10) * 0.2;
    const i = Math.floor(index);
    let [x, y] = points[i].map((t, j) => (t + (points[i + 1][j] - t) * (index - i)) * (j ? h : w));
    let angle = Math.atan2(points[i + 1][1] * h - y, points[i + 1][0] * w - x);
    let distance = size * 0.86;
    let cx = x,
      cy = y,
      bearing = angle;
    for (let n = i; n >= 0 && distance > 0; n--) {
      const dx = cx - points[n][0] * w,
        dy = cy - points[n][1] * h;
      const len = Math.hypot(dx, dy);
      if (!len) continue;
      bearing = Math.atan2(dy, dx);
      cx -= dx * Math.min(distance / len, 1);
      cy -= dy * Math.min(distance / len, 1);
      distance -= len;
    }
    const chimney = trainSprites.chimney(x, y, angle, size);
    return { x, y, angle, size, cx, cy, bearing, chimney };
  }

  function paint() {
    const { width, height } = express;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, width, height);
    if (!reduced.matches) {
      c.setTransform(width / scenery.width, 0, 0, height / scenery.height, 0, 0);
      scenery.draw(c, elapsed);
    }
    const { x, y, angle, size, cx, cy, bearing, chimney } = train;
    c.setTransform(width / train.w, 0, 0, height / train.h, 0, 0);
    trainSprites.draw(c, 'coach', cx, cy, bearing, size * 0.74);
    trainSprites.draw(c, 'engine', x, y, angle, size);
    mapScenery.drift(c, chimney.x, chimney.y, size, reduced.matches ? 0 : elapsed, -1);
  }

  function stop() {
    cancelAnimationFrame(frame);
    lastTime = undefined;
  }
  function tick(now) {
    if (page.hidden || dialog.open || document.hidden || reduced.matches) return;
    if (lastTime === undefined || now - lastTime >= 1000 / 30 - 1) {
      if (lastTime !== undefined) elapsed += Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;
      paint();
    }
    frame = requestAnimationFrame(tick);
  }
  function resume() {
    stop();
    if (page.hidden || document.hidden || dialog.open) return;
    if (!train) return;
    paint();
    if (!reduced.matches) frame = requestAnimationFrame(tick);
  }
  function layout() {
    const w = express.clientWidth,
      h = express.clientHeight;
    if (!w || !h) return;
    // CSS fits the actual painting to a wide or tall rectangle. During rotation
    // WebKit can deliver resize before its media query listeners have updated.
    const tall = h > w;
    const scale = Math.min(2, devicePixelRatio, Math.sqrt(3000000 / (w * h)));
    express.width = Math.round(w * scale);
    express.height = Math.round(h * scale);
    if (!scenery || scenery.tall !== tall) scenery = mapScenery.create(tall);
    train = { ...trainPosition(ticketsOnMap, tall, w, h), w, h };
    if (dialog.open) paint();
    else resume();
  }

  function explain(min) {
    clearTimeout(timeout);
    status.hidden = false;
    status.textContent = railText(
      'Collect ' + min + ' tickets to unlock!',
      'Zbierz ' + min + (min === 3 ? ' bilety!' : ' biletów!')
    );
    railAudio.play('rock');
    timeout = setTimeout(() => (status.hidden = true), 2300);
  }
  function choose(i, tickets, play, replay) {
    lastStop = i;
    const world = railNames.world(i);
    dialog.dataset.world = stops[i].id;
    railAudio.play('place');
    document.getElementById('heading').textContent = world.name;
    document.getElementById('mascot').src = 'assets/' + journey.worlds[i].mascot + '.webp';
    const subtitle = document.getElementById('subtitle');
    subtitle.textContent = world.goal;
    routes.replaceChildren();
    for (let n = 0; n < 10; n++) {
      const index = i * 10 + n;
      const btn = document.createElement('button');
      const done = index < tickets;
      const locked = index > tickets;
      const continuing = index === replay;
      if (continuing) btn.className = 'resume';
      btn.textContent = String(index + 1);
      btn.setAttribute(
        'aria-label',
        railText(
          'Puzzle ' + (index + 1) + (locked ? ', locked' : continuing ? ', continue' : done ? ', completed' : ''),
          'Trasa ' + (index + 1) + (locked ? ', zamknięta' : continuing ? ', graj dalej' : done ? ', ukończona' : '')
        )
      );
      if (locked || done) {
        const icon = new Image();
        icon.alt = '';
        icon.src = 'assets/' + (done ? 'ticket' : 'lock') + '.webp';
        btn.append(icon);
      }
      if (locked) btn.setAttribute('aria-disabled', 'true');
      if (!done && !locked) btn.setAttribute('aria-current', 'true');
      btn.onclick = () => {
        if (locked) {
          subtitle.textContent = railText(
            'Finish puzzle ' + (tickets + 1) + ' first!',
            'Najpierw ukończ trasę ' + (tickets + 1) + '!'
          );
          railAudio.play('rock');
        } else {
          dialog.close();
          play(index);
        }
      };
      routes.append(btn);
    }
    stop();
    dialog.showModal();
    notifyPicker();
    const next = routes.querySelector('.resume') || routes.querySelector('[aria-current]') || routes.firstElementChild;
    next.focus({ preventScroll: true });
  }
  function show({ tickets, replay }, play, build) {
    page.hidden = false;
    notifyPicker();
    status.hidden = true;
    document.querySelector('#tickets span').textContent = tickets + ' / ' + tracks.levels.length;
    function destination(btn, name, min, visit) {
      const island = btn === workshop;
      const locked = tickets < min;
      btn.setAttribute('aria-disabled', String(locked));
      const current = !island && !locked && tickets < min + 10;
      btn.setAttribute('aria-current', String(current));
      const label = btn.querySelector('span');
      label.textContent = name;
      if (current) label.insertAdjacentHTML('beforeend', '<svg><use href="#play"/></svg>');
      else if (locked || !island) {
        const icon = new Image();
        icon.src = locked ? 'assets/lock.webp' : 'assets/ticket.webp';
        icon.alt = locked ? railText('Locked', 'Zamknięte') : railText('Complete', 'Ukończone');
        label.append(icon);
      }
      btn.onclick = () => {
        if (locked) return explain(min);
        status.hidden = true;
        visit();
      };
    }
    stops.forEach((btn, i) => {
      btn.classList.toggle('resume', !!replay && Math.floor(replay.index / 10) === i);
      destination(btn, railNames.world(i).name, i * 10, () => choose(i, tickets, play, replay?.index));
    });
    destination(workshop, railNames.reward(journey.rewards[3]), 3, build);
    ticketsOnMap = tickets;
    layout();
  }
  function hide() {
    page.hidden = true;
    notifyPicker();
    stop();
    if (dialog.open) dialog.close();
  }
  document.getElementById('close').onclick = () => dialog.close();
  dialog.addEventListener('close', () => {
    notifyPicker();
    if (page.hidden) return;
    stops[lastStop].focus({ preventScroll: true });
    resume();
  });
  reduced.addEventListener('change', resume);
  return { show, hide, layout, stop, resume };
})();
