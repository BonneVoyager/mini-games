const HopPuzzleExtra = (() => {
  const colors = ['#fa8654', '#30b9bb', '#ffbd26', '#f45f83', '#7895ee', '#8cc74f', '#af7ad7'];
  const ink = '#104354';
  const face = (x, y, size = 1) => `<g transform="translate(${x} ${y}) scale(${size})" fill="${ink}">
    <ellipse cx="-1" rx=".22" ry=".3"/><ellipse cx="1" rx=".22" ry=".3"/>
    <path d="M-.47 .43Q0 1.15 .47 .43" stroke="${ink}" stroke-width=".2" fill="none" stroke-linecap="round"/>
    <g fill="#e85756"><ellipse cx="-1.44" cy=".41" rx=".37" ry=".21"/><ellipse cx="1.44" cy=".41" rx=".37" ry=".21"/></g>
  </g>`;

  // Each silhouette starts with three convex parts. Finer dissections keep
  // exactly the same outside edges, even when the picture is asymmetric.
  const figures = [
    ['Kot', 'Cat', ['11,9 6,12 1,9 1,5 11,5', '1,5 1,0 5,5', '7,5 11,0 11,5'], face(6,7.6,1.58)],
    ['Żaglówka', 'Sailboat', ['0,8 12,8 9,11 3,11', '6,0 6,8 0,8', '6,2 11,8 6,8'], face(6,9.2,.98)],
    ['Rakieta', 'Rocket', ['3,4 9,4 9,10 3,10', '3,4 6,0 9,4', '4,10 8,10 6,13'],
      '<circle cx="6" cy="6.8" r="1.85" fill="#c1f5ff" stroke="white" stroke-width=".32"/>'+face(6,6.6,.8)],
    ['Domek', 'House', ['2,5 10,5 10,12 2,12', '0,5 6,0 12,5', '8.4,0 10.8,0 10.8,4 8.4,2'],
      '<path d="M5 12V9a1 1 0 0 1 2 0v3" fill="#bf6244"/><path d="M3 6h2v2H3zM7 6h2v2H7z" fill="#fffde0"/>'],
    ['Choinka', 'Fir tree', ['0,10 4,5 8,5 12,10', '2,5 6,0 10,5', '4.5,10 7.5,10 7.5,12 4.5,12'], face(6,7.8,1.2)],
    ['Rybka', 'Fish', ['0,6 5,2 9,6 5,10', '9,6 12,2 12,10', '5,2 10,1 8,5'], face(3.9,5.9,1.05)],
    ['Motyl', 'Butterfly', ['0,1 5,4 5,8 0,11', '7,4 12,1 12,11 7,8', '5,3 7,3 7,10 5,10'],
      '<path d="M6 3Q6 1 4 1M6 3Q6 1 8 1" stroke="#154755" stroke-linecap="round" stroke-width=".32" fill="none"/>'+face(6,4.4,.51)],
    ['Cukierek', 'Candy', ['3,3 9,3 9,9 3,9', '0,2 3,6 0,10', '9,6 12,2 12,10'], face(6,5.8,1.38)],
    ['Lody', 'Ice cream', ['3,6 9,6 6,13', '2,6 4,2 8,2 10,6', '5,2 6,0 7,2'], face(6,4.3,1.1)],
    ['Latawiec', 'Kite', ['1,4 11,4 6,10', '1,4 6,0 11,4', '6,10 8,12 4,12'], face(6,4.9,1.22)],
    ['Korona', 'Crown', ['2,7 10,7 10,11 2,11', '0,1 6,7 2,7', '6,7 12,1 10,7'], face(6,8.8,1.2)],
    ['Ptaszek', 'Bird', ['1,5 9,5 9,11 5,11', '6,5 9,1 9,5', '9,5 12,6.5 9,8'],
      '<circle cx="7.5" cy="5.95" r=".55" fill="#104354"/><circle cx="7.65" cy="5.76" r=".15" fill="white"/>'],
  ];

  function area(points) {
    return Math.abs(points.reduce((sum, [x, y], i) => {
      const [x2, y2] = points[(i + 1) % points.length];
      return sum + x*y2 - y*x2;
    }, 0)) / 2;
  }

  function split(points) {
    const n = points.length;
    if (n > 3) return [points.slice(0, 3), [points[0], ...points.slice(2)]];
    // Bisect the longest edge of a triangle to avoid slivers.
    const lengths = points.map(([x, y], i) => {
      const [u, v] = points[(i + 1) % n];
      return Math.hypot(u-x, v-y);
    });
    const i = lengths.indexOf(Math.max(...lengths));
    const a = points[i], b = points[(i + 1) % n], c = points[(i + 2) % n];
    const mid = [(a[0] + b[0])/2, (a[1] + b[1])/2];
    return [[a, mid, c], [mid, b, c]];
  }

  function shuffled(list, seed) {
    const copy = list.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const j = seed % (i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function tangram(level, round) {
    const index = round % figures.length;
    const [pl, en, shapes, detail] = figures[index];
    const slots = shapes.map(points => points.split(' ').map(p => p.split(',').map(Number)));
    while (slots.length < 3 + 2 * level) {
      const areas = slots.map(area);
      const largest = areas.indexOf(Math.max(...areas));
      slots.splice(largest, 1, ...split(slots[largest]));
    }
    return {
      name: { pl, en }, slots, detail,
      tray: shuffled(slots.map((_, i) => i), 47 + index * 181 + level),
      turns: slots.map((_, i) => level === 2 ? (i + index + 1) % 4 : 0),
    };
  }

  function bounds(points) {
    const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
    const x = Math.min(...xs), y = Math.min(...ys);
    return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
  }

  function turn(points, times) {
    for (let i = 0; i < times % 4; i++) points = points.map(([x,y]) => [-y,x]);
    return points;
  }

  // Accept interchangeable parts in any matching hole, including symmetric rotations.
  function shapeKey(points) {
    const box = bounds(points);
    return points.map(([x,y]) => [(x-box.x).toFixed(3), (y-box.y).toFixed(3)].join(',')).sort().join(' ');
  }

  function fits(task, piece, slot) {
    return shapeKey(turn(task.slots[piece], task.turns[piece])) === shapeKey(task.slots[slot]);
  }

  function polygon(points, color, attrs = '') {
    return `<polygon points="${points.join(' ')}" fill="${color}" stroke="#fff9eb" stroke-width=".13" stroke-linejoin="round" ${attrs}/>`;
  }

  function figure(task, placed, english, level) {
    const complete = placed.every(p => p !== null);
    const shapes = task.slots.map((points, i) => {
      if (placed[i] !== null) return polygon(points, colors[placed[i]]);
      const label = (english ? 'Space ' : 'Miejsce ') + (i + 1);
      return polygon(points, level ? '#416280' : colors[i], `class="px-hole" fill-opacity="${level ? .95 : .35}" data-slot="${i}" role="button" aria-label="${label}" tabindex="0"`);
    });
    return `<svg viewBox="-1 -.4 14 14">${shapes.join('')}${complete ? task.detail : ''}</svg>`;
  }

  function playTangram({stage, level, round, language, win, good, retry}) {
    const task = tangram(level, round);
    const english = language === 'en';
    const placed = task.slots.map(() => null);
    const name = task.name[language];
    let selected = task.tray[0];
    stage.innerHTML = `<div class="px-wrap px-tangram"><div class="px-board" role="group" aria-label="${name}"></div>
      <div class="px-tools" style="--count:${Math.ceil(task.slots.length / 2)}"><div class="px-pieces"></div>
      ${level === 2 ? `<button class="px-turn" aria-label="${english ? 'Turn the shape' : 'Obróć figurę'}"><svg viewBox="0 0 32 32"><path d="M26 13a11 11 0 1 0 0 7m0-16v9h-9" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/></svg></button>` : ''}</div></div>`;
    const board = stage.querySelector('.px-board');
    const tray = stage.querySelector('.px-pieces');
    const rotate = stage.querySelector('.px-turn');
    function draw() {
      board.innerHTML = figure(task, placed, english, level);
      for (const button of tray.children) {
        const i = Number(button.dataset.shape);
        button.disabled = placed.includes(i);
        button.setAttribute('aria-pressed', selected === i);
        const points = turn(task.slots[i], task.turns[i]);
        const {x,y,w,h} = bounds(points);
        const side = Math.max(5, w, h) + 1;
        button.innerHTML = `<svg viewBox="${x+(w-side)/2} ${y+(h-side)/2} ${side} ${side}">${polygon(points, colors[i])}</svg>`;
      }
    }
    function place(hole, piece) {
      const spot = Number(hole.dataset.slot);
      if (placed[spot] !== null || placed.includes(piece)) return;
      if (!fits(task, piece, spot)) return retry(board);
      const focus = hole.matches(':focus-visible');
      placed[spot] = piece;
      selected = task.tray.find(id => !placed.includes(id));
      draw();
      if (selected === undefined) {
        stage.querySelector('.px-tools').remove();
        win();
      } else {
        good();
        if (focus) tray.querySelector('[aria-pressed=true]').focus();
      }
    }
    task.tray.forEach((id, i) => {
      const button = document.createElement('button');
      button.dataset.shape = id;
      button.setAttribute('aria-label', (english ? 'Shape ' : 'Figura ') + (i + 1));
      tray.append(button);
      HopPuzzle.draggable(button, '.px-hole', target => place(target, id), () => {
        selected = id;
        draw();
      });
    });
    if (rotate) rotate.onclick = () => {
      task.turns[selected] = (task.turns[selected] + 1) % 4;
      draw();
    };
    board.onclick = e => { if (e.target.matches('.px-hole')) place(e.target, selected); };
    board.onkeydown = e => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.px-hole')) {
        e.preventDefault();
        place(e.target, selected);
      }
    };
    draw();
  }

  function adjacent(i, j, cols) {
    return Math.abs(i - j) === cols || (Math.abs(i - j) === 1 && Math.floor(i / cols) === Math.floor(j / cols));
  }

  // Breadth-first search from the finished picture. Every board in a
  // frontier is solvable in exactly that many slides. Keep the route for hints.
  const pools = [];
  function slidePool(cols, rows, depth) {
    const cells = Array.from({length: cols * rows}, (_, i) => i);
    let frontier = [{cells, hole: cells.length - 1}];
    const hints = new Map([[cells.join(), null]]);
    for (let k = 0; k < depth; k++) {
      const next = [];
      for (const {cells, hole} of frontier) {
        for (const pos of [hole-1, hole+1, hole-cols, hole+cols]) {
          if (pos < 0 || pos >= cells.length || !adjacent(hole, pos, cols)) continue;
          const moved = cells.slice();
          [moved[hole], moved[pos]] = [moved[pos], moved[hole]];
          const key = moved.join();
          if (hints.has(key)) continue;
          hints.set(key, hole);
          next.push({cells: moved, hole: pos});
        }
      }
      frontier = next;
    }
    return { starts: shuffled(frontier, 113).slice(0, 12), hints };
  }

  function sliding(level, round) {
    const cols = [3,3,4][level], rows = [2,3,3][level];
    const depth = [3,7,12][level];
    const { starts, hints } = pools[level] ??= slidePool(cols, rows, depth);
    const start = starts[(round % 12) % starts.length];
    const cells = start.cells.slice();
    const detours = new Map();
    let hole = start.hole;
    function move(index) {
      if (!Number.isInteger(index) || index < 0 || index >= cells.length || !adjacent(index, hole, cols)) return false;
      [cells[hole], cells[index]] = [cells[index], cells[hole]];
      // Outside the search radius, guide the child back without retracing loops.
      const key = cells.join();
      if (!hints.has(key) && !detours.has(key)) detours.set(key, hole);
      hole = index;
      return true;
    }
    return {
      cols, rows, cells, move,
      get hole() { return hole; },
      get hint() { return hints.get(cells.join()) ?? detours.get(cells.join()); },
      get done() { return cells.every((value, i) => value === i); },
    };
  }

  function playSlide({stage, level, round, language, win, good, retry}) {
    const {src} = HopPuzzle.pictureAt(round + 3);
    const en = language === 'en';
    let task = sliding(level, round);
    const {cols, rows} = task;
    stage.innerHTML = `<div class="px-wrap px-slide">
      <div class="px-slider" style="--cols:${cols};--rows:${rows}"></div>
      <div class="px-guide">
        <img src="${src}" alt="${en ? 'Finished picture' : 'Wzór'}">
        <div><button class="px-hint" aria-label="${en ? 'Show a move' : 'Podpowiedz ruch'}" aria-pressed="false">
          <svg viewBox="0 0 40 40"><path fill="#ffc738" stroke="${ink}" stroke-width="2.6" d="M14 30C14 24 7 24 7 15a13 13 0 1 1 26 0c0 9-7 9-7 15ZM14 34h12m-9 4h6"/><path d="M14 16a6 6 0 0 1 6-7" fill="none" stroke="#fff9cd" stroke-linecap="round" stroke-width="4"/></svg></button>
          <button class="px-reset" aria-label="${en ? 'Start again' : 'Zacznij od nowa'}">${HopUI.icon('undo')}</button></div>
      </div></div>`;
    const board = stage.querySelector('.px-slider');
    const hint = stage.querySelector('.px-hint');
    let movement;
    const buttons = Array.from({length: cols * rows}, (_, i) => {
      const button = document.createElement('button');
      button.style.backgroundImage = 'url(' + src + ')';
      button.onclick = () => {
        const to = task.hole;
        const keyboard = button.matches(':focus-visible');
        if (!task.move(i)) return retry(button);
        draw();
        if (task.done) {
          board.replaceChildren();
          board.style.backgroundImage = 'url(' + src + ')';
          stage.querySelector('.px-guide').remove();
          return win();
        }
        if (matchMedia('(prefers-reduced-motion: no-preference)').matches) {
          const dx = i % cols - to % cols, dy = Math.floor(i / cols) - Math.floor(to / cols);
          movement = buttons[to].animate([
            { transform: `translate(${dx * 100}%, ${dy * 100}%)`, zIndex: 1 },
            { transform: 'translate(0, 0)', zIndex: 1 },
          ], { duration: 165, easing: 'ease-out' });
        }
        if (keyboard) buttons[to].focus();
        good();
      };
      board.append(button);
      return button;
    });
    function draw() {
      movement?.cancel();
      hint.setAttribute('aria-pressed', false);
      buttons.forEach((button, pos) => {
        const id = task.cells[pos];
        button.disabled = id === task.cells.length - 1;
        button.classList.remove('px-suggest');
        button.dataset.cell = pos;
        button.setAttribute('aria-label', (en ? 'Tile ' : 'Kafelek ') + (id + 1));
        button.style.backgroundPosition = (id % cols) * 100 / (cols - 1) + '% ' + Math.floor(id / cols) * 100 / (rows - 1) + '%';
      });
    }
    hint.onclick = () => {
      const current = buttons[task.hint];
      hint.setAttribute('aria-pressed', current.classList.toggle('px-suggest'));
    };
    stage.querySelector('.px-reset').onclick = () => {
      task = sliding(level, round);
      draw();
    };
    draw();
  }

  // The four transparent sheets overlap around the edges of the central
  // object. Stacking order is fixed so children can choose them in any order.
  const scenes = [
    // sky, centre, left, right, accent
    [0,0,0,0,'#e76251'], [1,1,1,1,'#9155cf'], [2,2,2,2,'#ee616a'],
    [3,3,3,3,'#fd913a'], [1,0,3,2,'#996ace'], [0,1,0,3,'#e96184'],
    [3,2,1,0,'#0eb495'], [2,3,2,1,'#f15675'], [3,0,1,1,'#ff9941'],
    [2,1,3,0,'#229ab2'], [0,2,2,3,'#9355d2'], [1,3,0,2,'#3885e0'],
  ];

  const dot = (x,y,r,fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
  function flower(x, y, color) {
    return `<g transform="translate(${x} ${y})">${[0,72,144,216,288].map(a =>
      `<ellipse cy="-8" ry="7" rx="5.6" transform="rotate(${a})" fill="${color}"/>`).join('')}${dot(0,0,6,'#ffca35')}</g>`;
  }

  function sheetArt({part, variant, color}) {
    const gold = '#ffbd1f';
    const white = '#fffefa';
    const sky = [
      `<g transform="translate(40 35)">${Array.from({length:8},(_,i)=>
        `<rect transform="rotate(${45*i})" x="-2.7" y="-29" width="5.4" height="9" rx="2.7" fill="${gold}"/>`).join('')}${dot(0,0,17,gold)}${face(0,0,6)}</g>`,
      `<path d="M47 10a24 24 0 1 0 15 37A26 26 0 0 1 47 10" fill="#ffdb4a"/>${dot(57,23,4,white)}${dot(73,40,3,gold)}${dot(21,13,3,white)}`,
      `<g fill="none" stroke-width="7">${['#f86474',gold,'#14c493','#7b79de'].map((c,i)=>
        `<path stroke="${c}" d="M${8+i*7} 49a${39-i*7} ${39-i*7} 0 0 1 ${78-i*14} 0"/>`).join('')}</g>${dot(17,48,11,white)}${dot(74,49,10,white)}`,
      `<g fill="${white}"><rect x="12" y="30" width="69" height="22" rx="11"/>${dot(43,30,18,white)}${dot(61,33,12,white)}</g>${face(45,34,6)}
       <path d="M23 60l-3 6m23-6-3 6m23-6-3 6" stroke="#2888d2" stroke-width="5" stroke-linecap="round"/>`,
    ];
    const centre = [
      `<rect x="60" y="78" width="80" height="58" fill="#ffe185" rx="4"/>
       <path d="M49 85L100 40 151 85Z" fill="${color}" stroke="${color}" stroke-linejoin="round" stroke-width="6"/>
       <path d="M89 136V111a11 11 0 0 1 22 0v25" fill="#a95b3a"/>
       <path d="M66 97h16v16H66zM118 97h16v16h-16Z" fill="#60c5de" stroke="white" stroke-width="4"/>${dot(105,119,2,gold)}`,
      `<path d="M65 136V83h70v53" fill="#ffefc3"/><rect x="85" y="48" width="30" height="54" fill="#ffda91"/>
       <path d="M78 53l22-30 22 30zM46 81l20-28 20 28zM114 81l20-28 20 28z" fill="${color}"/>
       <path d="M52 81h28v55H52zM120 81h28v55h-28z" fill="#ffc676"/>
       <path d="M90 136V114a10 10 0 0 1 20 0v22" fill="#934b60"/>${[66,100,134].map(x=>dot(x,x===100?67:96,6,ink)).join('')}`,
      `<path d="M66 130Q89 116 84 80h32q-6 36 18 50Z" fill="#b56641"/>
       ${dot(77,83,27,color)}${dot(123,83,27,color)}${dot(100,62,33,color)}
       ${[[81,70],[123,85],[104,50],[95,92]].map(([x,y])=>dot(x,y,7,'#ffdf69')).join('')}`,
      `<rect x="69" y="75" width="62" height="60" rx="20" fill="#ffe8b1"/>
       <path d="M52 84a48 48 0 1 1 96 0Q100 96 52 84" fill="${color}"/>
       ${dot(78,66,9,white)}${dot(102,50,10,white)}${dot(124,68,8,white)}${face(100,109,11)}`,
    ];
    const left = [
      `<path d="M30 137v-30m21 33v-16" stroke="#098774" stroke-width="5"/>${flower(30,103,'#ff6a8a')}${flower(53,119,white)}`,
      `<path d="M16 135V86H60v49" fill="#ae6442"/>${dot(38,88,24,'#2ea477')}${dot(32,68,15,'#58bd52')}${dot(29,91,5,'#ff5a47')}${dot(47,83,5,gold)}`,
      `<path d="M44 140V76" stroke="#a56240" stroke-width="7"/><path d="M11 103V76h44l18 13-18 14Z" fill="#fb9547" stroke="#a75b35" stroke-width="3"/><path d="M26 90h23m-6-6 7 6-7 6" stroke="white" fill="none" stroke-linecap="round" stroke-width="4"/>`,
      `<path d="M40 143V96" stroke="#89533d" stroke-width="9"/><path d="M40 54L14 95h10L7 125h66L55 95h11Z" fill="#19977e"/>${dot(34,90,5,gold)}${dot(48,111,5,'#ff7662')}`,
    ];
    const right = [
      `<g transform="translate(161 114) rotate(-17)">${dot(-14,-8,14,'#de71c1')}${dot(14,-8,14,'#de71c1')}${dot(-10,10,10,'#9055cb')}${dot(10,10,10,'#9055cb')}${dot(-14,-8,6,white)}${dot(14,-8,6,white)}<rect x="-4" y="-16" width="8" height="34" rx="4" fill="${ink}"/></g>`,
      `<rect x="154" y="79" width="12" height="45" rx="6" fill="white"/><rect x="170" y="79" width="12" height="45" rx="6" fill="white"/>${dot(168,122,19,white)}${face(168,122,8)}`,
      `<path d="M128 144h66v-19h-66" fill="#ffe4a8"/><path d="M142 111v35m30-35v35" stroke-linecap="round" stroke="#cd8850" stroke-width="10"/><path d="M130 121h55m-55 14h55" stroke="#fff4dd" stroke-width="9"/>`,
      `${dot(160,121,21,'#ffd344')}${dot(169,97,15,'#ffe151')}${dot(172,94,3,ink)}<path d="M180 96l14 5-14 3Z" fill="#ed733b"/>${dot(148,119,11,'#ffaf18')}`,
    ];
    return [sky, centre, left, right][part][variant];
  }

  function layers(level, round) {
    const index = round % scenes.length;
    const scene = scenes[index];
    const parts = [0, 1, (index % 2 ? 2 : 3), (index % 2 ? 3 : 2)].slice(0,level + 2);
    const target = parts.map(part => ({part, variant:scene[part], color:scene[4]}));
    const extra = shuffled(target, 3 + index).slice(0, level + 1).map(card =>
      ({...card, variant: (card.variant + 1 + index % 3) % 4}));
    const cards = shuffled([...target,...extra], 31 * (index+1) + level);
    const selected = new Set();
    function toggle(i) {
      if (selected.has(i)) selected.delete(i);
      else {
        for (const id of selected) if (cards[id].part === cards[i].part) selected.delete(id);
        selected.add(i);
      }
    }
    return {
      target, cards, selected, toggle,
      get done() { return target.every(card => selected.has(cards.indexOf(card))); },
    };
  }

  function compose(cards, night) {
    return `<svg viewBox="0 0 200 160" aria-hidden="true">
      <path fill="${night ? '#6862ad' : '#9fe5fa'}" d="M0 0h200v160H0z"/>
      <path fill="#ade070" d="M0 105Q56 88 122 107T200 96V160H0Z"/>
      <path fill="#75c75c" d="M0 119Q66 136 136 117T200 113V160H0Z"/>
      ${cards.slice().sort((a,b)=>a.part-b.part).map(sheetArt).join('')}
      <path fill="none" stroke="#cee96c" stroke-width="4" stroke-linecap="round" d="M17 145l-4-4m9 4 2-5m44 11-2-5m7 4 4-5m47 2-2-5m7 5 4-5"/>
    </svg>`;
  }

  function playLayers({stage, level, round, language, win, good, retry}) {
    const task = layers(level, round);
    const english = language === 'en';
    const night = task.target[0].variant === 1;
    stage.innerHTML = `<div class="px-layers">
      <div class="px-pictures">
        <div class="px-scene" role="img" aria-label="${english ? 'Model' : 'Wzór'}">${compose(task.target, night)}</div>
        ${HopUI.icon('next')}
        <div class="px-scene px-result" role="img" aria-label="${english ? 'Your picture' : 'Twój obrazek'}"></div>
      </div>
      <div class="px-sheets" style="--sheets:${task.cards.length}"></div></div>`;
    const tray = stage.querySelector('.px-sheets');
    const result = stage.querySelector('.px-result');
    const buttons = task.cards.map((card, i) => {
      const button = document.createElement('button');
      button.innerHTML = `<svg viewBox="0 0 200 160">${sheetArt(card)}</svg>`;
      button.setAttribute('aria-label', (english ? 'Layer ' : 'Warstwa ') + (i + 1));
      button.onclick = () => {
        task.toggle(i);
        draw();
        if (task.done) win();
        else if (task.selected.size === task.target.length) retry(result);
        else good();
      };
      tray.append(button);
      return button;
    });
    function draw() {
      result.innerHTML = compose([...task.selected].map(i => task.cards[i]), night);
      buttons.forEach((b,i) => b.setAttribute('aria-pressed', task.selected.has(i)));
    }
    draw();
  }

  function preview(game) {
    if (game === 3) {
      const task = tangram(2, 0);
      return figure(task, task.slots.map((_, i) => i), false, 2);
    }
    if (game === 4) {
      const src = HopPuzzle.pictureAt(3).src;
      return `<svg viewBox="0 0 324 274">
        <rect x="2" y="20" width="320" height="232" rx="18" fill="#488caf"/>
        ${[0,1,2,3,5].map((id,i)=>`<svg x="${12+(i%3)*102}" y="${33+Math.floor(i/3)*104}" width="96" height="96" viewBox="${id%3*100} ${Math.floor(id/3)*100} 100 100">
        <image href="${src}" width="300" height="200"/></svg>`).join('')}
        <path d="M209 185h58m-22-22 22 22-22 22" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    }
    const cards = layers(2, 3).target;
    return `<svg viewBox="0 0 270 250">${[0,1,2].map((step) => `<g transform="translate(${8+step*25} ${7+step*36})">
        <rect width="204" height="164" rx="9" fill="#caecfa" fill-opacity=".72" stroke="#237693" stroke-width="4"/>
        ${cards.slice(0,step+2).map(sheetArt).join('')}</g>`).join('')}</svg>`;
  }

  function start(options) {
    return [playTangram, playSlide, playLayers][options.game - 3](options);
  }

  return { start, preview, tangram, fits, adjacent, sliding, layers, compose };
})();

if (typeof module !== 'undefined') module.exports = HopPuzzleExtra;
