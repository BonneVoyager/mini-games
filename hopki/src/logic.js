const HopLogic = (() => {
  // A given level and round always give the same board, including after a resize.
  function randomFor(seed) {
    let state = Math.imul(seed + 25, 0x9e3779b9);
    state ^= state >>> 16;
    return n => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return Math.floor(state / 4294967296 * n);
    };
  }

  function shoal(level, round) {
    const random = randomFor(round + 37 * level);
    const count = [5, 8, 11][level];
    const traits = [
      ['reverse', 'spots', 'plain'],
      ['tail', 'stripe', 'fin'],
      ['stripe', 'fin', 'spotsPair', 'tail']
    ][level];
    const trait = traits[round % traits.length];
    const different = random(count);
    const flip = round % 2 !== 0;
    const directions = Array(count).fill(flip);
    if (trait === 'reverse') directions[different] = !flip;
    // On hard, both directions must be common so only a shape is unique.
    if (level === 2) {
      const positions = Array.from({ length: count }, (_, i) => i);
      for (let i = 0; i < Math.floor(count / 2); i++) {
        const [index] = positions.splice(random(positions.length), 1);
        directions[index] = !flip;
      }
    }
    return { count, different, trait, flip, directions, palette: round % 4 };
  }

  // The hard scene uses the same sun and flower, varying just rays and leaves.
  // Spots 0 and 5 therefore move from whole objects to details.
  function picturePair(level, round) {
    const random = randomFor(41 * level + round);
    const objects = level === 2 ? [1, 2, 7] : [0, 1, 2, 5, 7];
    const details = level === 2 ? [0, 3, 4, 5, 6, 8] : [3, 4, 6, 8];
    function sample(pool, count) {
      return Array.from({ length: count }, () => pool.splice(random(pool.length), 1)[0]);
    }
    const differences = [...sample(objects, level === 2 ? 1 : 2), ...sample(details, 2 * level)];
    const original = Array.from({ length: 9 }, () => !!random(2));
    return {
      scene: round % 3, differences, original,
      other: original.map((v, i) => differences.includes(i) ? !v : v)
    };
  }

  // Six tested routes per starting corner. The tests check the turns, forks
  // and walking distance of each solution, independent of the screen size.
  const mazeSeeds = [
    [32, 25, 14, 23, 172, 41, 82, 27, 188, 61, 106, 59, 192, 81, 142, 63, 220, 121, 150, 163, 236, 125, 202, 179],
    [108, 29, 2, 3, 112, 45, 6, 75, 160, 57, 14, 99, 168, 89, 30, 115, 268, 193, 62, 139, 272, 229, 146, 171],
    [84, 69, 50, 15, 204, 105, 82, 51, 276, 217, 186, 79, 444, 245, 226, 119, 620, 313, 266, 147, 624, 421, 270, 187]
  ];

  function maze(level, round) {
    const [cols, rows] = [[5, 4], [7, 5], [9, 6]][level];
    const seeds = mazeSeeds[level];
    const random = randomFor(seeds[round % seeds.length] + level * 53);
    const size = cols * rows;
    const start = [0, cols - 1, size - cols, size - 1][round % 4];
    const goal = size - 1 - start;
    const paths = Array.from({ length: size }, () => []);
    const visited = new Set([start]);
    const active = [start];
    while (visited.size < size) {
      const branch = random(5) === 0 ? random(active.length) : active.length - 1;
      const from = active[branch];
      const neighbors = free(from);
      if (!neighbors.length) {
        active.splice(branch, 1);
        continue;
      }
      const to = neighbors[random(neighbors.length)];
      paths[from].push(to);
      paths[to].push(from);
      visited.add(to);
      active.push(to);
    }
    return { cols, rows, paths, start, goal };

    function free(i) {
      const next = [i - cols, i + cols];
      if (i % cols) next.push(i - 1);
      if (i % cols < cols - 1) next.push(i + 1);
      return next.filter(n => n >= 0 && n < size && !visited.has(n));
    }
  }

  // A tap anywhere in a straight corridor walks to that square. Going
  // backwards unwinds the trail, and no movement may skip over a wall.
  function walk(board, trail, cell) {
    const from = trail.at(-1);
    const { cols, paths, goal } = board;
    if (cell === from || from === goal || !paths[cell]) return trail;
    const sameRow = Math.floor(cell / cols) === Math.floor(from / cols);
    if (!sameRow && cell % cols !== from % cols) return trail;
    const step = Math.sign(cell - from) * (sameRow ? 1 : cols);
    const next = trail.slice();
    for (let i = from; i !== cell; i += step) {
      if (!paths[i].includes(i + step)) return trail;
      if (next.at(-2) === i + step) next.pop();
      else next.push(i + step);
      if (i + step === goal) break;
    }
    return next;
  }

  const svg = (view, content) => `<svg viewBox="${view}" aria-hidden="true" focusable="false" stroke-linecap="round" stroke-linejoin="round">${content}</svg>`;
  const at = (x, y, body, scale = 1) => `<g transform="translate(${x} ${y}) scale(${scale})">${body}</g>`;
  const dot = (x, y, r, color) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
  const path = (d, color, width = 0) => width
    ? `<path d="${d}" stroke="${color}" stroke-width="${width}" fill="none"/>`
    : `<path d="${d}" fill="${color}"/>`;
  const ink = '#30201c', yellow = '#ffcb20', red = '#f74842', cream = '#fff6db', teal = '#047d78';

  function fish(palette, flip, trait) {
    const [body, stripe, fin, line] = [
      ['#ff7623', '#ffb17a', yellow, '#ec5520'],
      ['#0c9d9a', '#66d5bc', '#ffc838', '#006d78'],
      ['#9764cb', '#ce9dec', '#ff8b79', '#7847ae'],
      ['#fc5361', '#ff968e', '#f4b51b', '#d73759']
    ][palette];
    const topFin = path('M82 46Q97 -2 137 8Q165 21 135 54', fin)
      + path('M106 32l8 -11M120 34l9 -9', '#f59317', 3.5);
    const fins = (trait === 'fin' ? '' : topFin) + path('M82 141Q104 192 137 175Q155 163 129 135', fin)
      + path('M101 151l7 10M114 150l8 9', '#f59317', 3.5);
    const tail = trait === 'tail'
      ? path('M138 92Q160 48 198 39Q211 38 203 52L176 92L203 132Q211 146 198 145Q160 136 138 92', body)
        + path('M162 78l23 -21M162 107l23 20', line, 4)
      : path('M139 92C184 -1 223 73 190 82C215 82 216 114 189 111C218 145 171 169 139 92', body)
        + path('M164 81l20 -15M165 94l22 2M165 106l16 13', line, 3.7);
    let markings = path('M89 47C120 92 65 79 97 142', stripe, 16)
      + (trait === 'stripe' ? '' : path('M123 56C151 92 106 88 126 134', stripe, 13));
    if (trait === 'plain') markings = '';
    if (trait === 'spots' || trait === 'spotsPair') {
      markings = dot(92, 63, 14, cream) + dot(85, 117, 14, cream)
        + (trait === 'spots' ? dot(119, 92, 15, cream) : '');
    }
    const face = path('M39 46C-2 68 -13 116 40 142C75 125 73 67 39 46', '#ffebcd')
      + dot(30, 82, 6, ink) + dot(42, 100, 10, '#ff8170')
      + path('M7 95Q15 98 23 94C26 111 5 113 7 95', ink) + path('M10 105Q15 99 20 105Q16 110 10 105', '#df4028');
    return `<g transform="${flip ? 'translate(210 0) scale(-1 1)' : ''}">
      ${fins}${tail}${path('M39 46C97 12 158 57 153 94C153 140 89 173 40 142L36 91Z', body)}${markings}${face}</g>`;
  }

  function seaweed() {
    return path('M30 158C26 119 83 126 60 47Q47 11 19 10C-1 35 46 58 31 85Q6 128 11 158', '#0c997a')
      + path('M55 158C47 115 119 112 84 69C61 62 91 89 56 113Q37 126 40 158', '#8cc833')
      + path('M64 158C57 141 98 128 102 158Z', '#c5ab8e')
      + dot(29, -70, 10, cream) + dot(18, -44, 7, cream) + dot(36, -22, 4, cream);
  }

  function oddGame({ stage, level, round, retry, win, language }) {
    const { count, different, trait, directions, palette } = shoal(level, round);
    const common = trait === 'spotsPair' ? 'spots' : '';
    const decor = svg('0 -80 105 245', seaweed());
    stage.innerHTML = `<div class="lg-sea">${decor}${decor}</div>
      <div class="lg-fish lg-fish-${level}"></div>`;
    const school = stage.lastElementChild;
    for (let i = 0; i < count; i++) {
      const button = document.createElement('button');
      button.setAttribute('aria-label', language === 'en' ? `Fish ${i + 1}` : `Rybka ${i + 1}`);
      button.innerHTML = svg('0 0 210 184', fish(palette, directions[i], i === different ? trait : common));
      button.onclick = () => {
        if (i !== different) return retry(button);
        button.classList.add('lg-right');
        win();
      };
      school.append(button);
    }
  }

  const face = dot(-10, -3, 3.2, ink) + dot(10, -3, 3.2, ink)
    + path('M-4 5Q0 11 4 5', ink, 3) + dot(-18, 5, 4, '#fa8b79') + dot(18, 5, 4, '#fa8b79');
  const star = path('M0 -27L8 -10L27 -7L14 7L17 25L0 16L-17 25L-14 7L-27 -7L-8 -10Z', yellow);
  const heart = path('M0 22C-55 -13 -14 -35 0 -12C14 -35 55 -13 0 22', red);
  const cloud = path('M-42 17C-70 -6 -37 -24 -22 -12C-18 -53 36 -37 29 -15C55 -24 67 18 42 17Z', '#fffdf3');
  const sail = path('M0 -66V32', ink, 6) + path('M-6 -65L-61 8H-6Z', cream)
    + path('M6 -66L65 8H6Z', '#ff6542') + path('M-78 16H78Q64 56 39 56H-42Q-66 55 -78 16', teal);

  function cottage(winter, window) {
    return path('M-67 -14H67V55H-67Z', winter ? '#f27744' : '#ffc13b')
      + path('M-80 -15L-3 -83Q1 -86 5 -83L80 -15Z', winter ? '#275286' : '#e54138')
      + (winter ? path('M-79 -17L0 -86L79 -17', cream, 12) : '')
      + path('M-44 55V22A15 15 0 0 1 -14 22V55Z', teal) + dot(-21, 33, 3, cream)
      + (window ? dot(29, 19, 21, cream) + dot(29, 19, 15, '#70bee3')
        : path('M9 -1H49V39H9Z', cream) + path('M14 4H44V34H14Z', '#70bee3')
          + path('M29 2V37M11 19H47', cream, 5));
  }

  function flower(rounded) {
    const petals = Array.from({ length: 5 }, (_, i) =>
      `<g transform="rotate(${i * 72})">${dot(0, -22, 16, rounded ? '#f95f83' : '#fffaf3')}</g>`).join('');
    return path('M0 39V14', teal, 6) + path('M0 35Q6 10 30 18Q23 39 0 35', teal)
      + at(0, -7, petals + dot(0, 0, 16, rounded ? cream : '#fcaf21'), rounded ? 1 : 0.75);
  }

  function sceneArt(scene, changed, level) {
    const beach = scene === 1;
    const winter = scene === 2;
    const hard = level === 2;
    const backdrop = `<rect width="420" height="330" fill="${winter ? '#b9c9f8' : '#92def4'}"/>`
      + path('M0 160Q95 74 219 187Q305 86 420 146V330H0Z', winter ? '#dcefff' : '#73bf91')
      + path('M0 190Q92 162 178 195Q263 222 420 176V330H0Z', beach ? '#48c8cc' : winter ? '#edf9fc' : '#9ad350')
      + path('M0 255Q120 222 218 251Q337 276 420 234V330H0Z', beach ? '#ffda8e' : winter ? '#bde3f7' : '#cbe965');
    const sun = dot(0, 0, 29, yellow) + face;
    const tree = path('M0 42V-10', '#7f4b39', 12) + (winter
      ? path('M0 -67L-33 -22H-20L-45 19H45L20 -22H33Z', teal)
      : dot(-15, -12, 31, '#229e78') + dot(16, -14, 31, teal) + dot(0, -35, 29, '#149666'));
    const bird = path('M-24 0Q-10 -10 0 5Q10 -10 24 0', ink, 5);
    const snail = path('M-40 7Q18 20 21 -10Q23 -23 34 -12Q48 2 28 24Q11 36 -40 19Z', '#ed7c34')
      + path('M23 -5L18 -24M32 -8L38 -26', '#ed7c34', 4)
      + dot(18, -24, 5, ink) + dot(38, -26, 5, ink)
      + dot(-11, 0, 24, '#b869c2') + path('M-9 4C-20 -6 0 -12 1 1C2 18 -33 17 -24 -6', '#ffd6dc', 5);
    const kite = path('M0 14Q23 30 2 43', ink, 3) + path('M-26 -21L0 -43L26 -21L0 17Z', red)
      + path('M0 -43V17L26 -21Z', yellow);
    const balloon = path('M0 15V37', ink, 2.5) + dot(0, -11, 29, '#bc60b0') + face;
    const apples = dot(-16, -8, 10, red) + dot(13, -30, 10, red);
    const flowerArt = hard
      ? at(0, -8, flower(true)) + (changed[5] ? path('M0 32Q-36 37 -42 8Q-12 5 0 32', teal) : '')
      : at(0, 0, flower(changed[5]), 1.15);
    const features = [
      changed[0] ? sun + `<circle r="39" fill="none" stroke="${yellow}" stroke-width="7" stroke-dasharray="4 20.5"/>`
        : hard ? sun : dot(0, 0, 36, yellow) + at(0, 16, cloud, .8),
      changed[1] ? cloud : at(-19, -10, bird, .8) + at(23, 8, bird, .7),
      changed[2] ? kite : balloon,
      tree + (changed[3] ? apples + dot(20, 2, 10, red) : hard ? apples : ''),
      beach ? sail + at(0, 35, changed[4] ? star : heart, .65) : cottage(winter, changed[4]),
      flowerArt,
      changed[6] ? snail : `<g transform="scale(-1 1)">${snail}</g>`,
      changed[7] ? at(0, 0, heart, 1.4) : at(0, 0, star, 1.4),
      changed[8] ? at(-19, 0, flower(false), .65) + at(21, 5, flower(false), .65) : flower(false)
    ];
    return backdrop + features.map((art, i) => at(...centres[i], art)).join('');
  }

  const centres = [55, 169, 280].flatMap(y => [65, 210, 355].map(x => [x, y]));

  function differencesGame({ stage, level, round, retry, good, win, language }) {
    const english = language === 'en';
    const names = english
      ? ['Sun', 'Sky', 'In the air', 'Tree', 'Center', 'Flower', 'Snail', 'Bottom', 'Bottom right corner']
      : ['Słońce', 'Niebo', 'W powietrzu', 'Drzewko', 'Na środku', 'Kwiatek', 'Ślimak', 'Na dole', 'W prawym dolnym rogu'];
    const { differences, original, other, scene } = picturePair(level, round);
    const found = new Set();
    stage.innerHTML = `<div class="lg-diffs">
      <div class="lg-pair"></div>
      <div class="lg-count" aria-live="polite">${differences.map(() => '<i></i>').join('')}</div>
    </div>`;
    const pair = stage.querySelector('.lg-pair');
    const dots = stage.querySelector('.lg-count');
    for (const [k, features] of [original, other].entries()) {
      const card = document.createElement('div');
      card.className = 'lg-card';
      card.innerHTML = svg('0 0 420 330', sceneArt(scene, features, level));
      pair.append(card);
      centres.forEach(([x, y], i) => {
        const spot = document.createElement('button');
        spot.setAttribute('aria-label', `${english ? 'Picture' : 'Obrazek'} ${k + 1}, ${names[i]}`);
        spot.style.left = `${100 * x / 420}%`;
        spot.style.top = `${100 * y / 330}%`;
        spot.dataset.spot = i;
        spot.onclick = () => {
          if (found.has(i)) return;
          if (!differences.includes(i)) return retry(card);
          pair.querySelectorAll(`[data-spot="${i}"]`).forEach(el => {
            el.disabled = true;
            el.classList.add('lg-circle');
          });
          dots.children[found.size].classList.add('lg-mark');
          found.add(i);
          dots.setAttribute('aria-label', english
            ? `Found ${found.size} of ${differences.length}`
            : `Znaleziono ${found.size} z ${differences.length}`);
          if (found.size === differences.length) win();
          else good();
        };
        card.append(spot);
      });
    }
  }

  const mouse = path('M-25 16C-45 21 -49 5 -42 4', '#fa8396', 5)
    + dot(-22, 14, 14, '#928ada') + dot(-20, -14, 23, '#8174bd') + dot(-20, -14, 15, '#ffabb4')
    + path('M-26 7Q-23 -20 6 -16Q17 -16 39 7Q36 24 -2 29Q-27 30 -26 7', '#aaa1e7')
    + dot(10, -1, 5, ink) + dot(8, 12, 6, '#ff999a') + dot(37, 7, 6, ink)
    + path('M25 14l14 3M22 18l9 7', '#65537e', 2);
  const cheese = path('M-38 2L22 -30Q39 -22 38 0V22L-38 32Z', '#efa126')
    + path('M-38 2L22 -30Q39 -22 38 0Z', '#ffdb35')
    + dot(19, -12, 6, '#ea8829') + dot(4, 14, 9, '#fbce20') + dot(-23, 16, 5, '#fbce20')
    + dot(27, 8, 5, '#fbce20');

  const cellSize = 100;
  const centre = n => cellSize * (n + .5);

  function mazeGame({ stage, level, round, retry, win, good, language }) {
    const board = maze(level, round);
    const { cols, rows, goal, start, paths } = board;
    const xy = i => [i % cols, Math.floor(i / cols)];
    let trail = [start];
    let finger = null;

    // Render both orientations from the same graph so resizing never resets play.
    function draw(transpose) {
      const axes = i => transpose ? xy(i).reverse() : xy(i);
      const point = i => axes(i).map(centre);
      const width = (transpose ? rows : cols) * cellSize;
      const height = (transpose ? cols : rows) * cellSize;
      let walls = '', crumbs = '';
      for (let i = 0; i < paths.length; i++) {
        const [u, v] = axes(i);
        const x = u * cellSize, y = v * cellSize;
        const right = transpose ? cols : 1;
        const below = transpose ? 1 : cols;
        if (x + cellSize < width && !paths[i].includes(i + right)) walls += `M${x + cellSize} ${y}v${cellSize}`;
        if (y + cellSize < height && !paths[i].includes(i + below)) walls += `M${x} ${y + cellSize}h${cellSize}`;
        crumbs += dot(...point(i), 5, '#d6c9a8');
      }
      const el = document.createElement('div');
      el.className = 'lg-grid ' + (transpose ? 'lg-tall' : 'lg-wide');
      el.style.setProperty('--ratio', width / height);
      el.innerHTML = svg(`0 0 ${width} ${height}`, crumbs + path(walls, teal, 13)
        + '<polyline stroke="#fa9950" stroke-width="14" fill="none"/>'
        + at(...point(goal), cheese) + `<g class="lg-mouse">${mouse}</g>`);
      el.onpointerdown = e => {
        if (finger !== null || e.button !== 0) return;
        el.setPointerCapture(e.pointerId);
        finger = e.pointerId;
        follow(e, false);
      };
      el.onpointermove = e => { if (finger === e.pointerId) follow(e, true); };
      el.onlostpointercapture = e => { if (finger === e.pointerId) finger = null; };
      el.onkeydown = e => {
        const current = trail.at(-1);
        const [u, v] = axes(current);
        const step = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key];
        if (!step) return;
        e.preventDefault();
        move(u + step[0], v + step[1], false);
      };
      el.tabIndex = 0;
      el.setAttribute('role', 'application');
      el.setAttribute('aria-label', language === 'en'
        ? 'Maze. Move the mouse with your finger or the arrow keys.'
        : 'Labirynt. Poruszaj myszką palcem lub strzałkami.');
      stage.firstElementChild.append(el);
      const trailLine = el.querySelector('polyline');
      const marker = el.querySelector('.lg-mouse');
      return () => {
        const current = trail.at(-1);
        const left = point(current)[0] > point(goal)[0];
        marker.setAttribute('transform', `translate(${point(current)}) scale(${left ? -1 : 1} 1)`);
        trailLine.setAttribute('points', trail.map(point).join(' '));
      };

      function follow(e, dragging) {
        const box = el.firstElementChild.getBoundingClientRect();
        const u = Math.floor((e.clientX - box.left) * width / box.width / cellSize);
        const v = Math.floor((e.clientY - box.top) * height / box.height / cellSize);
        move(u, v, dragging);
      }

      function move(u, v, dragging) {
        if (u < 0 || v < 0 || u * cellSize >= width || v * cellSize >= height) return;
        const next = transpose ? u * cols + v : v * cols + u;
        if (next === trail.at(-1) || trail.at(-1) === goal) return;
        const advanced = walk(board, trail, next);
        if (advanced === trail) {
          if (!dragging) retry(marker);
          return;
        }
        trail = advanced;
        redraw.forEach(update => update());
        if (trail.at(-1) === goal) win();
        else if (!dragging) good();
      }
    }

    stage.innerHTML = '<div class="lg-maze"></div>';
    const redraw = [draw(false), draw(true)];
    redraw.forEach(update => update());
  }

  function preview(game) {
    if (game === 0) {
      return svg('0 0 250 250', at(10, 4, fish(0, false), .66) + at(109, 66, fish(0, false), .64)
        + at(11, 132, fish(0, true), .62) + dot(173, 38, 7, '#82dcda') + dot(185, 16, 10, '#abe6dc'));
    }
    if (game === 1) {
      return svg('0 0 250 250', dot(127, 125, 109, '#a7e6fb') + dot(69, 64, 21, yellow)
        + at(172, 65, cloud, .65) + path('M25 164Q130 117 228 164A108 108 0 0 1 25 164', '#9cd750')
        + at(126, 128, cottage(false, true)) + at(82, 178, flower(true), .7)
        + path('M185 174L225 218', teal, 23)
        + dot(161, 142, 43, '#fff4') + '<circle cx="161" cy="142" r="44" stroke="#f46141" stroke-width="12" fill="none"/>');
    }
    return svg('0 0 250 250', path('M117 20H230V145M20 105V223H125M20 132H148V73H181M87 132V178', teal, 15)
      + path('M109 73H63V103M173 115V183', '#ff9970', 8)
      + at(58, 60, mouse, 1.26) + at(190, 201, cheese, 1.4));
  }

  function start(options) {
    [oddGame, differencesGame, mazeGame][options.game](options);
  }

  return { start, preview, shoal, picturePair, maze, walk };
})();

if (typeof module !== 'undefined') module.exports = HopLogic;
