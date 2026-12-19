const HopPuzzle = (() => {
  const pictures = [
    { file: 'fox', title: { pl: 'Ułóż liska', en: 'Fox puzzle' } },
    { file: 'turtle', title: { pl: 'Ułóż żółwia', en: 'Turtle puzzle' } },
    { file: 'rocket', title: { pl: 'Ułóż rakietę', en: 'Rocket puzzle' } },
  ];

  function shuffled(count, random) {
    const values = Array.from({ length: count }, (_, i) => i);
    for (let i = count - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [values[i], values[j]] = [values[j], values[i]];
    }
    return values;
  }

  // A cycle of n strips takes exactly n - 1 swaps to put back.
  // Choose the positions randomly, but avoid boards that are nearly solved.
  function mixStrips(level, random) {
    const cols = [3, 5, 7][level];
    const slots = shuffled(cols, random);
    const strips = Array.from({ length: cols }, (_, i) => i);
    const split = level === 2 ? 3 : 2;
    for (const cycle of [slots.slice(0, split), slots.slice(split)]) {
      cycle.forEach((slot, i) => {
        strips[slot] = cycle[(i + 1) % cycle.length];
      });
    }
    return strips;
  }

  function create(game, level, round, random = Math.random) {
    const picture = pictures[(game + round) % pictures.length];
    const src = 'assets/' + picture.file + '.webp';
    if (game === 0) {
      const cols = level === 0 ? 3 : 4;
      const rows = level === 0 ? 2 : 3;
      const slots = shuffled(cols * rows, random);
      // Leave one guide piece in each row on hard, in different columns.
      const guides = shuffled(cols, random);
      const holes = level === 2
        ? slots.filter(i => i % cols !== guides[Math.floor(i / cols)])
        : slots.slice(0, level === 0 ? 2 : 5);
      return { src, name: picture.title, cols, rows, holes };
    }
    if (game === 1) {
      const cols = [3, 4, 6][level];
      const rows = [2, 3, 4][level];
      const angles = Array(cols * rows).fill(0);
      // Counts of tiles needing one, two or three turns. Keep hard to 30 taps.
      const counts = [[3], [4, 4], [9, 6, 3]][level];
      const slots = shuffled(angles.length, random);
      counts.forEach((count, i) => {
        for (let n = 0; n < count; n++) angles[slots.pop()] = 3 - i;
      });
      return { src, cols, rows, angles };
    }
    const strips = mixStrips(level, random);
    return { src, cols: strips.length, rows: 1, strips };
  }

  function ordered(strips) {
    return strips.every((id, i) => id === i);
  }

  function rotate(angles, i) {
    if (angles[i] % 4) angles[i]++;
    return angles.every(angle => angle % 4 === 0);
  }

  function swap(strips, i, j) {
    [strips[i], strips[j]] = [strips[j], strips[i]];
    return ordered(strips);
  }

  // Walk clockwise around the tile. Neighbours walk the same edge in reverse,
  // so their tabs have opposite signs and the two cubic curves match exactly.
  function outline(id, cols, rows) {
    const x = id % cols, y = Math.floor(id / cols);
    const w = 600 / cols, h = 400 / rows;
    const r = Math.min(w, h) * .2;
    let a = x * w, b = y * h;
    let d = 'M' + a + ' ' + b;
    function edge(dx, dy, sign) {
      const p = (t, n = 0) => [a + dx * t - Math.sign(dy) * sign * n * r,
        b + dy * t + Math.sign(dx) * sign * n * r].join(' ');
      if (sign) {
        d += 'L' + p(.4) + 'C' + p(.25, 1.35) + ' ' + p(.75, 1.35) + ' ' + p(.6);
      }
      d += 'L' + p(1);
      a += dx;
      b += dy;
    }
    const bend = (x + y) % 2 ? -1 : 1;
    edge(w, 0, y > 0 ? bend : 0);
    edge(0, h, x < cols - 1 ? -bend : 0);
    edge(-w, 0, y < rows - 1 ? bend : 0);
    edge(0, -h, x > 0 ? -bend : 0);
    return d + 'Z';
  }

  function preview(game) {
    const src = 'assets/' + pictures[game].file + '.webp';
    const img = `<image href="${src}" width="600" height="400"/>`;
    let art = img;
    if (game === 0) {
      for (let id = 0; id < 6; id++) {
        art += `<path d="${outline(id, 3, 2)}" fill="none" stroke="#fff9ee" stroke-width="8"/>`;
      }
    } else if (game === 1) {
      art += '<path d="M200 0v400M400 0v400M0 200h600" stroke="white" stroke-width="8"/>' +
        '<circle cx="300" cy="200" r="95" fill="#fff9ee"/>' +
        '<path d="M344 172a52 52 0 1 0 1 53M346 137v43h-42" stroke="#005457" stroke-width="22" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
    } else {
      art = [0, 2, 1, 3].map((id, i) =>
        `<svg x="${i * 150}" y="${i % 2 ? 18 : -18}" width="142" height="400" viewBox="${id * 150} 0 142 400">${img}</svg>`).join('');
    }
    return `<svg viewBox="-20 -120 640 640"><g transform="rotate(${game === 1 ? 4 : -4} 300 200)">${art}</g></svg>`;
  }

  function draggable(button, target, onDrop, onTap) {
    let drag;
    let moved = false;
    if (onTap) button.onclick = event => {
      if (!moved || event.detail === 0) onTap();
    };
    function clear() {
      drag?.copy.remove();
      drag = null;
      button.style.opacity = '';
    }
    button.onpointerdown = event => {
      if (!event.isPrimary || event.button !== 0) return;
      moved = false;
      const rect = button.getBoundingClientRect();
      button.setPointerCapture(event.pointerId);
      const copy = button.cloneNode(true);
      copy.querySelector('clipPath')?.remove();
      copy.classList.add('pz-drag');
      copy.setAttribute('aria-hidden', 'true');
      copy.style.width = rect.width + 'px';
      copy.style.height = rect.height + 'px';
      drag = { copy, rect, x: event.clientX, y: event.clientY };
    };
    button.onpointermove = event => {
      if (!drag || !event.isPrimary) return;
      const { copy, rect, x, y } = drag;
      const dx = event.clientX - x, dy = event.clientY - y;
      if (!copy.isConnected) {
        if (Math.hypot(dx, dy) < 7) return;
        button.parentNode.append(copy);
        button.style.opacity = '.35';
      }
      copy.style.left = rect.left + dx + 'px';
      copy.style.top = rect.top + dy + 'px';
    };
    button.onpointerup = event => {
      if (!event.isPrimary || !drag) return;
      moved = drag.copy.isConnected;
      clear();
      const hit = document.elementFromPoint(event.clientX, event.clientY)?.closest(target);
      if (moved && hit) onDrop(hit);
    };
    button.onpointercancel = button.onlostpointercapture = clear;
  }

  // On hard the reference can be brought back for as long as needed.
  // For a jigsaw it appears inside the empty slots instead of beside the board.
  function addHint(side, language) {
    const model = side.querySelector('.pz-model');
    const button = document.createElement('button');
    const label = language === 'en' ? 'Hint' : 'Podpowiedź';
    button.className = 'pz-hint';
    button.setAttribute('aria-label', label);
    button.innerHTML = `<span><svg viewBox="0 0 42 32" aria-hidden="true">
      <path d="M2 16Q21 -9 40 16Q21 41 2 16Z" fill="white" stroke="currentColor" stroke-width="3"/>
      <circle cx="21" cy="16" r="8" fill="#009d9b"/>
      <circle cx="21" cy="16" r="5" fill="#083641"/>
      <circle cx="23" cy="14" r="2" fill="white"/>
    </svg>${label}</span>`;
    // Both sides of the card occupy the same space so the board stays put.
    if (model) button.append(model);
    side.append(button);
    let initial = !!model;
    function show(value) {
      side.parentNode.classList.toggle('pz-help', value);
      button.setAttribute('aria-pressed', value);
    }
    show(initial);
    button.onclick = () => {
      initial = false;
      show(button.getAttribute('aria-pressed') !== 'true');
    };
    return () => {
      if (initial) show(false);
      initial = false;
    };
  }

  function jigsaw({ stage, level, title, win, good, retry, language = 'pl' }, { src, name, cols, rows, holes }) {
    title(name[language]);
    const w = 600 / cols, h = 400 / rows;
    const board = stage.querySelector('.pz-board');
    const side = stage.querySelector('.pz-side');
    if (cols === 4) side.classList.add('pz-small');
    const tray = document.createElement('div');
    tray.className = 'pz-tray';
    side.append(tray);
    if (level === 2) addHint(side, language);
    const tiles = Array.from({ length: rows * cols }, (_, i) => outline(i, cols, rows));
    const image = `<image href="${src}" width="600" height="400"/>`;
    board.innerHTML = `<svg viewBox="0 0 600 400">${image}` + tiles.map((d, id) => {
      if (!holes.includes(id)) return `<path class="pz-line" d="${d}"/>`;
      const row = Math.floor(id / cols) + 1, col = id % cols + 1;
      const label = language === 'en' ? `Row ${row}, spot ${col}` : `Rząd ${row}, miejsce ${col}`;
      return `<path class="pz-hole" d="${d}" tabindex="0" role="button" data-slot="${id}"
        aria-label="${label}"/>`;
    }).join('') + '</svg>';
    function place(hole) {
      if (Number(hole.dataset.slot) !== holes[0]) return retry(hole);
      holes.shift();
      hole.removeAttribute('tabindex');
      hole.removeAttribute('role');
      hole.removeAttribute('aria-label');
      hole.removeAttribute('data-slot');
      hole.setAttribute('class', 'pz-line');
      if (!holes.length) {
        side.replaceChildren();
        board.innerHTML = `<img alt="" src="${src}">`;
        return win();
      }
      good();
      showPiece();
    }
    function showPiece() {
      const i = holes[0];
      const x = i % cols * w, y = Math.floor(i / cols) * h;
      tray.innerHTML = `<div class="pz-piece" style="aspect-ratio:${w + 84}/${h + 84}">
        <svg viewBox="${x - 42} ${y - 42} ${w + 84} ${h + 84}">
          <clipPath id="piece"><path d="${tiles[i]}"/></clipPath>
          <g clip-path="url(#piece)">${image}</g>
          <path class="pz-line" d="${tiles[i]}"/>
        </svg></div>`;
      draggable(tray.firstChild, '[data-slot]', place);
    }
    board.onclick = e => {
      if (e.target.hasAttribute('data-slot')) place(e.target);
    };
    board.onkeydown = e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (e.target.hasAttribute('data-slot')) place(e.target);
      }
    };
    showPiece();
  }

  function rectangles({ stage, game, level, good, win, language }, { src, cols, rows, angles, strips }) {
    const board = stage.querySelector('.pz-board');
    const side = stage.querySelector('.pz-side');
    const turning = game === 1;
    const english = language === 'en';
    const tileName = english ? 'Tile' : 'Kafelek';
    const stripName = english ? 'Strip' : 'Pasek';
    if (turning) board.style.aspectRatio = cols + '/' + rows;
    board.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
    side.innerHTML = `<img class="pz-model" alt="${english ? 'Finished picture' : 'Wzór'}" src="${src}">`;
    const firstMove = level === 2 ? addHint(side, language) : null;
    let selected = null;
    const buttons = Array.from({ length: cols * rows }, (_, i) => {
      const btn = document.createElement('button');
      btn.dataset.index = i;
      btn.setAttribute('aria-label', `${turning ? tileName : stripName} ${i + 1}`);
      btn.innerHTML = `<span style="background-image:url(${src});background-size:${cols * 100}% ${rows * 100}%"></span>`;
      board.append(btn);
      return btn;
    });
    function update(done) {
      buttons.forEach((btn, i) => {
        const id = turning ? i : strips[i];
        const tile = btn.firstChild;
        const x = id % cols / (cols - 1);
        const y = rows > 1 ? Math.floor(id / cols) / (rows - 1) : 0;
        tile.style.backgroundPosition = x * 100 + '% ' + y * 100 + '%';
        if (turning) {
          tile.style.transform = 'rotate(' + angles[i] * 90 + 'deg)';
          btn.disabled = angles[i] % 4 === 0;
        } else btn.setAttribute('aria-pressed', selected === i);
      });
      if (done) {
        board.classList.add('pz-done');
        win();
      }
    }
    function exchange(a, b) {
      selected = null;
      if (a !== b) firstMove?.();
      const done = swap(strips, a, b);
      update(done);
      if (!done) good();
    }
    buttons.forEach((btn, i) => {
      if (turning) {
        btn.onclick = () => {
          firstMove?.();
          const done = rotate(angles, i);
          update(done);
          if (!done && btn.disabled) good();
        };
      } else {
        draggable(btn, '[data-index]', target => exchange(i, Number(target.dataset.index)), () => {
          if (selected !== null) exchange(selected, i);
          else {
            selected = i;
            update(false);
          }
        });
      }
    });
    update(false);
  }

  function start(options) {
    const { game, stage, level, round } = options;
    stage.innerHTML = `<div class="pz-wrap pz-${game} pz-level-${level}"><div class="pz-board"></div><div class="pz-side"></div></div>`;
    const task = create(game, level, round);
    if (game === 0) jigsaw(options, task);
    else rectangles(options, task);
  }

  return { start, preview, create, ordered, swap, rotate, outline };
})();
if (typeof module !== 'undefined') module.exports = HopPuzzle;
