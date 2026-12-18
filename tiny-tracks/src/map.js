'use strict';

const worldMap = (() => {
  const page = document.getElementById('world');
  const dialog = document.getElementById('routes');
  const express = document.getElementById('express');
  const stops = [...page.querySelectorAll('.stop')];
  const routes = document.getElementById('levels');
  const status = document.getElementById('locked');
  const portrait = matchMedia('(max-aspect-ratio: 9/10)');
  let timeout,
    frame,
    lastStop = 0;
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
  function drawTrain(tickets) {
    const tall = portrait.matches;
    const points = paths[+tall];
    const w = express.clientWidth,
      h = express.clientHeight;
    if (!w || !h) return;
    const scale = Math.min(2, devicePixelRatio);
    express.width = Math.round(w * scale);
    express.height = Math.round(h * scale);
    const c = express.getContext('2d');
    c.scale(scale, scale);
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
    trainSprites.draw(c, 'coach', cx, cy, bearing, size * 0.74);
    trainSprites.draw(c, 'engine', x, y, angle, size);
    const p = trainSprites.chimney(x, y, angle, size);
    for (let n = 0; n < 3; n++) {
      c.fillStyle = 'rgba(255,255,255,' + (0.87 - n * 0.18) + ')';
      c.beginPath();
      c.arc(
        p.x - Math.cos(angle) * n * 0.102 * size,
        p.y - (0.08 + 0.121 * n) * size,
        (0.059 + n * 0.023) * size,
        0,
        Math.PI * 2
      );
      c.fill();
    }
  }
  function explain(min) {
    clearTimeout(timeout);
    status.hidden = false;
    status.textContent = 'Collect ' + min + ' tickets to unlock!';
    railAudio.play('rock');
    timeout = setTimeout(() => (status.hidden = true), 2300);
  }
  function choose(i, tickets, play) {
    lastStop = i;
    const world = journey.worlds[i];
    railAudio.play('place');
    document.getElementById('heading').textContent = world.name;
    document.getElementById('mascot').src = 'assets/' + world.mascot + '.webp';
    const subtitle = document.getElementById('subtitle');
    subtitle.textContent = world.goal;
    routes.replaceChildren();
    for (let n = 0; n < 10; n++) {
      const index = i * 10 + n;
      const btn = document.createElement('button');
      const done = index < tickets;
      const locked = index > tickets;
      btn.textContent = String(index + 1);
      btn.setAttribute(
        'aria-label',
        'Puzzle ' + (index + 1) + (locked ? ', locked' : done ? ', completed' : '')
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
          subtitle.textContent = 'Finish puzzle ' + (tickets + 1) + ' first!';
          railAudio.play('rock');
        } else {
          dialog.close();
          play(index);
        }
      };
      routes.append(btn);
    }
    dialog.showModal();
    (routes.querySelector('[aria-current]') || routes.firstElementChild).focus({ preventScroll: true });
  }
  function show(tickets, play, build) {
    page.hidden = false;
    status.hidden = true;
    document.querySelector('#tickets span').textContent = tickets + ' / 31';
    stops.forEach((btn, i) => {
      const min = [0, 10, 20, 3][i];
      const locked = tickets < min;
      btn.setAttribute('aria-disabled', String(locked));
      const current = tickets < 30 && i === Math.floor(tickets / 10);
      btn.setAttribute('aria-current', String(current));
      const label = btn.querySelector('span');
      label.querySelector('img,svg')?.remove();
      if (locked) label.insertAdjacentHTML('beforeend', '<img src="assets/lock.webp" alt="Locked" />');
      else if (current) label.insertAdjacentHTML('beforeend', '<svg><use href="#play"/></svg>');
      else if (i !== 3)
        label.insertAdjacentHTML('beforeend', '<img src="assets/ticket.webp" alt="Complete" />');
      btn.onclick = () => {
        if (locked) return explain(min);
        status.hidden = true;
        if (i === 3) build();
        else choose(i, tickets, play);
      };
    });
    const snow = document.getElementById('snow');
    snow.hidden = tickets < 30;
    snow.onclick = () => play(30);
    frame = requestAnimationFrame(() => drawTrain(tickets));
  }
  function hide() {
    page.hidden = true;
    cancelAnimationFrame(frame);
    if (dialog.open) dialog.close();
  }
  document.getElementById('close').onclick = () => dialog.close();
  dialog.addEventListener('close', () => stops[lastStop].focus({ preventScroll: true }));
  return { show, hide, drawTrain };
})();
