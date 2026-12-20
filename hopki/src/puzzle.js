const HopPuzzle = (() => {
  const pictures = [
    { file: 'fox', title: { pl: 'Ułóż liska', en: 'Fox puzzle' } },
    { file: 'turtle', title: { pl: 'Ułóż żółwia', en: 'Turtle puzzle' } },
    { file: 'rocket', title: { pl: 'Ułóż rakietę', en: 'Rocket puzzle' } },
    { file: 'penguin', title: { pl: 'Ułóż pingwina', en: 'Penguin puzzle' } },
    { file: 'train', title: { pl: 'Ułóż pociąg', en: 'Train puzzle' } },
    { file: 'bee', title: { pl: 'Ułóż pszczołę', en: 'Bee puzzle' } },
    { file: 'dino', title: { pl: 'Ułóż dinozaura', en: 'Dinosaur puzzle' } },
    { file: 'balloon', title: { pl: 'Ułóż balon', en: 'Balloon puzzle' } },
    { file: 'boat', title: { pl: 'Ułóż żaglówkę', en: 'Sailboat puzzle' } },
    { file: 'lion', title: { pl: 'Ułóż lwa', en: 'Lion puzzle' } },
    { file: 'tractor', title: { pl: 'Ułóż traktor', en: 'Tractor puzzle' } },
    { file: 'owl', title: { pl: 'Ułóż sowę', en: 'Owl puzzle' } },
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
    const count = [3, 5, 10][level];
    const slots = shuffled(count, random);
    // Mix top and bottom even if the random shuffle would keep the rows apart.
    if (level === 2 && slots.slice(0, 5).every(i => (i < 5) === (slots[0] < 5))) {
      [slots[0], slots[5]] = [slots[5], slots[0]];
    }
    const strips = Array.from({ length: count }, (_, i) => i);
    const split = level === 2 ? 5 : 2;
    for (const cycle of [slots.slice(0, split), slots.slice(split)]) {
      cycle.forEach((slot, i) => {
        strips[slot] = cycle[(i + 1) % cycle.length];
      });
    }
    return strips;
  }

  // Skip unavailable files for this visit only. The home illustration has
  // already loaded and can still be puzzled if the whole set is missing.
  const unavailable = new Set();
  const path = picture => 'assets/' + picture.file + '.webp';
  function skipPicture(src) {
    if (unavailable.has(src) || !pictures.some(picture => path(picture) === src)) return false;
    unavailable.add(src);
    return true;
  }
  function pictureAt(index) {
    for (let offset = 0; offset < pictures.length; offset++) {
      const picture = pictures[(index + offset) % pictures.length];
      if (!unavailable.has(path(picture))) return { src: path(picture), name: picture.title };
    }
    return { src: 'assets/menu.webp', name: { pl: 'Ułóż Hopki', en: 'Hopki puzzle' } };
  }

  function create(game, level, round, random = Math.random) {
    const { src, name } = pictureAt(game + round);
    if (game === 0) {
      const cols = level === 0 ? 3 : 4;
      const rows = level === 0 ? 2 : 3;
      const slots = shuffled(cols * rows, random);
      // Leave one guide piece in each row on hard, in different columns.
      const guides = shuffled(cols, random);
      const holes = level === 2
        ? slots.filter(i => i % cols !== guides[Math.floor(i / cols)])
        : slots.slice(0, level === 0 ? 2 : 5);
      return { src, name, cols, rows, holes };
    }
    if (game === 1) {
      const cols = [3, 4, 6][level];
      const rows = [2, 3, 4][level];
      if (level === 2) {
        // Keep one or two anchors in every row. Each row has several different
        // orientations so giving all its pieces the same turn never solves it.
        const patterns = [
          [0, 3, 3, 2, 1, 2], [0, 3, 3, 3, 2, 1],
          [0, 0, 3, 3, 2, 1], [0, 0, 3, 3, 2, 2],
        ];
        const angles = shuffled(rows, random).flatMap(row =>
          shuffled(cols, random).map(i => patterns[row][i]));
        return { src, cols, rows, angles, group: cols };
      }
      const angles = Array(cols * rows).fill(0);
      const slots = shuffled(angles.length, random);
      const counts = level === 0 ? [3] : [4, 4];
      counts.forEach((count, i) => {
        for (let n = 0; n < count; n++) angles[slots.pop()] = 3 - i;
      });
      return { src, cols, rows, angles, group: 1 };
    }
    const strips = mixStrips(level, random);
    const rows = level === 2 ? 2 : 1;
    return { src, cols: strips.length / rows, rows, strips };
  }

  function ordered(strips) {
    return strips.every((id, i) => id === i);
  }

  function canTurn(angles, i, group) {
    if (!angles[i]) return false; // Initial anchors never move.
    const start = i - i % group;
    return angles.slice(start, start + group).some(a => a % 4 !== 0);
  }

  function rotate(angles, i, group = 1) {
    if (canTurn(angles, i, group)) angles[i]++;
    return angles.every(angle => angle % 4 === 0);
  }

  function swap(strips, i, j) {
    [strips[i], strips[j]] = [strips[j], strips[i]];
    return ordered(strips);
  }

  // Check a set of pieces together. Until then any placement is reversible.
  function jigsawRound(holes, size) {
    let remaining = holes.slice();
    let tray = remaining.slice(0, size);
    const placed = new Map();
    const wrong = new Set();

    function move(piece, slot) {
      if (placed.has(slot)) {
        const removed = placed.get(slot);
        placed.delete(slot);
        return { selected: removed };
      }
      if (!remaining.includes(slot) || !tray.includes(piece) || [...placed.values()].includes(piece)) return;
      placed.set(slot, piece);
      wrong.delete(slot);
      if (placed.size < tray.length) {
        return { selected: tray.find(id => ![...placed.values()].includes(id)) };
      }
      wrong.clear();
      for (const [spot, id] of placed) {
        if (spot !== id) wrong.add(spot);
      }
      remaining = remaining.filter(id => placed.get(id) !== id);
      placed.clear();
      tray = wrong.size ? tray.filter(id => remaining.includes(id)) : remaining.slice(0, size);
      return { selected: tray[0], checked: true, done: !remaining.length };
    }
    return {
      move, placed, wrong,
      get tray() { return tray; },
      get remaining() { return remaining; },
    };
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
    const { src } = pictureAt(game);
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
    const hard = level === 2;
    const state = jigsawRound(holes, hard ? 3 : 1);
    let selected = state.tray[0];
    const english = language === 'en';

    function drawSlot(d, id) {
      if (!state.remaining.includes(id)) return `<path class="pz-line" d="${d}"/>`;
      const row = Math.floor(id / cols) + 1, col = id % cols + 1;
      let label = english ? `Row ${row}, spot ${col}` : `Rząd ${row}, miejsce ${col}`;
      const placed = state.placed.get(id);
      let art = '';
      let style = 'pz-hole';
      if (placed !== undefined) {
        // Clip the attempted picture to the slot until the batch is checked.
        const dx = (id % cols - placed % cols) * w;
        const dy = (Math.floor(id / cols) - Math.floor(placed / cols)) * h;
        art = `<clipPath id="slot-${id}"><path d="${d}"/></clipPath>
          <g clip-path="url(#slot-${id})"><g transform="translate(${dx} ${dy})">${image}</g></g>`;
        style += ' pz-pending';
        label += english ? ', take back' : ', wyjmij puzzel';
      } else if (state.wrong.has(id)) {
        style += ' pz-wrong';
        label += english ? ', try again' : ', spróbuj ponownie';
      }
      return art + `<path class="${style}" d="${d}" tabindex="0" role="button" data-slot="${id}"
        aria-label="${label}"/>`;
    }

    function place(hole, piece = selected) {
      const result = state.move(piece, Number(hole.dataset.slot));
      if (!result) return;
      if (!hard && state.wrong.size) return retry(hole);
      if (result.done) {
        side.replaceChildren();
        board.innerHTML = `<img alt="" src="${src}">`;
        return win();
      }
      const keyboard = hole.matches(':focus-visible');
      selected = result.selected;
      render();
      if (result.checked) {
        if (state.wrong.size) retry(board);
        else good();
      }
      if (keyboard) board.querySelector('.pz-hole:not(.pz-pending)').focus();
    }

    function render() {
      board.innerHTML = `<svg viewBox="0 0 600 400">${image}${tiles.map(drawSlot).join('')}</svg>`;
      tray.replaceChildren();
      state.tray.forEach((id, index) => {
        const x = id % cols * w, y = Math.floor(id / cols) * h;
        const piece = document.createElement(hard ? 'button' : 'div');
        piece.className = 'pz-piece';
        piece.style.aspectRatio = (w + 84) + '/' + (h + 84);
        const clip = hard ? 'piece-' + id : 'piece';
        piece.innerHTML = `<svg viewBox="${x - 42} ${y - 42} ${w + 84} ${h + 84}">
          <clipPath id="${clip}"><path d="${tiles[id]}"/></clipPath>
          <g clip-path="url(#${clip})">${image}</g>
          <path class="pz-line" d="${tiles[id]}"/>
        </svg>`;
        if (hard) {
          piece.dataset.piece = id;
          piece.disabled = [...state.placed.values()].includes(id);
          piece.setAttribute('aria-pressed', id === selected);
          piece.setAttribute('aria-label', (english ? 'Piece ' : 'Puzzel ') + (index + 1));
        }
        tray.append(piece);
        draggable(piece, '[data-slot]', hole => place(hole, id), () => {
          if (!hard) return;
          selected = id;
          for (const item of tray.children) item.setAttribute('aria-pressed', item === piece);
        });
      });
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
    render();
  }

  function rectangles({ stage, game, level, good, win, language }, { src, cols, rows, angles, strips, group }) {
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
          btn.disabled = !canTurn(angles, i, group);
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
          const done = rotate(angles, i, group);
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

  return { start, preview, create, pictureAt, skipPicture, ordered, swap, rotate, canTurn, jigsawRound, outline, draggable };
})();
if (typeof module !== 'undefined') module.exports = HopPuzzle;
