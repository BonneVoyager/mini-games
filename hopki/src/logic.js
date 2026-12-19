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

  function sample(random, pool, count) {
    return Array.from({ length: count }, () => pool.splice(random(pool.length), 1)[0]);
  }

  // Body, markings, fins and tail lines. Each group of four also has its
  // own tail silhouette and its own style of bands or spots.
  const fishColors = [
    ['#ff7623', '#ffb17a', '#ffcb20', '#ec5520'],
    ['#0c9d9a', '#66d5bc', '#ffc838', '#006d78'],
    ['#9764cb', '#ce9dec', '#ff8b79', '#7847ae'],
    ['#fc5361', '#ff968e', '#f4b51b', '#d73759'],
    ['#4378ce', '#a8ddff', '#f8836e', '#274b98'],
    ['#d34394', '#f9a1d1', '#8e72cd', '#912e7f'],
    ['#36964d', '#aee568', '#ffd132', '#237542'],
    ['#ed9a2c', '#fff2bb', '#ef5564', '#b35729'],
    ['#6b56bb', '#b5c2ff', '#37bab3', '#49328e'],
    ['#0095bf', '#68e0ea', '#b853a0', '#0d60a1'],
    ['#e74532', '#ffc344', '#435ca4', '#b02a20'],
    ['#085c67', '#5fe6af', '#ed7e35', '#37ad9b']
  ];

  function shoal(level, round) {
    const random = randomFor(round + 37 * level);
    const count = [5, 8, 12][level];
    const positions = Array.from({ length: count }, (_, i) => i);
    const targets = sample(random, positions.slice(), level === 2 ? 3 : 1);
    const spotted = level === 2 && round % 2 === 1;
    const changes = [
      ['reverse', 'spots', 'plain'][round % 3],
      ['tail', 'stripe', 'fin'][round % 3],
      spotted ? 'spotsPair' : 'stripe'
    ];
    const different = targets[0];
    const trait = changes[level];
    const traits = Array(count).fill('');
    traits[different] = trait;
    const flip = round % 2 !== 0;
    const directions = Array(count).fill(flip);
    if (trait === 'reverse') directions[different] = !flip;
    if (level === 2) {
      traits[targets[1]] = 'tail';
      traits[targets[2]] = round % 4 < 2 ? 'fin' : 'lowerFin';
      for (const index of sample(random, positions, count / 2)) directions[index] = !flip;
    }
    return { count, different, trait, flip, directions, palette: round % fishColors.length, spotted, targets, traits };
  }

  const pictures = [
    ['Domek', 'Cottage'], ['Żaglówka', 'Sailboat'], ['Zima', 'Winter'],
    ['Kosmos', 'Outer space', space], ['Rafa koralowa', 'Coral reef', reef], ['Na farmie', 'Farm', farm],
    ['Pustynia', 'Desert', desert], ['Cukiernia', 'Bakery', bakery], ['Pod namiotem', 'Campsite', camp],
    ['Kolejka', 'Railway', railway], ['Zamek', 'Castle', castle], ['Wśród lodowców', 'Icebergs', ice]
  ];

  // On hard every spot compares a detail of the same object.
  function picturePair(level, round) {
    const random = randomFor(41 * level + round);
    const differences = level === 2
      ? sample(random, [0, 1, 2, 3, 4, 5, 6, 7, 8], 5)
      : [...sample(random, [0, 1, 2, 5, 7], 2), ...sample(random, [3, 4, 6, 8], level * 2)];
    const original = Array.from({ length: 9 }, () => !!random(2));
    return {
      scene: round % pictures.length, differences, original,
      other: original.map((v, i) => differences.includes(i) ? !v : v)
    };
  }

  // Withhold all correctness feedback until the full group has been chosen.
  // Confirmed choices count towards the next check and cannot be undone.
  function choose(answers, { pending = [], right = [], wrong = [] }, index) {
    if (right.includes(index) || wrong.includes(index)) return { pending, right, wrong };
    const picks = pending.includes(index) ? pending.filter(i => i !== index) : [...pending, index];
    if (right.length + picks.length < answers.length) return { pending: picks, right, wrong };
    return {
      pending: [],
      right: [...right, ...picks.filter(i => answers.includes(i))],
      wrong: picks.filter(i => !answers.includes(i))
    };
  }

  // Six tested routes per starting corner. The tests check the turns, forks
  // and walking distance of each solution, independent of the screen size.
  const mazeSeeds = [
    [32, 25, 14, 23, 172, 41, 82, 27, 188, 61, 106, 59, 192, 81, 142, 63, 220, 121, 150, 163, 236, 125, 202, 179],
    [108, 29, 2, 3, 112, 45, 6, 75, 160, 57, 14, 99, 168, 89, 30, 115, 268, 193, 62, 139, 272, 229, 146, 171],
    [84, 69, 50, 15, 204, 105, 82, 51, 276, 217, 186, 79, 444, 245, 226, 119, 620, 313, 266, 147, 624, 421, 270, 187]
  ];

  // Indexed alongside the hard seeds, in visiting order. Each detour is
  // two cells out and two back from a different fork in the main route.
  const mazeStars = [
    [26, 49], [35, 9], [27, 5], [25, 45], [36, 33], [44, 30], [19, 53], [8, 27],
    [30, 17], [10, 31], [19, 53], [16, 21], [37, 17], [26, 30], [28, 34], [17, 46],
    [12, 33], [6, 37], [9, 26], [46, 6], [4, 37], [30, 52], [49, 24], [47, 5]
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
    const stars = level === 2 ? mazeStars[round % seeds.length].slice() : [];
    return { cols, rows, paths, start, goal, stars };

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

  function moveMouse(board, state, cell) {
    const trail = walk(board, state.trail, cell);
    if (trail === state.trail) return state;
    const collected = board.stars.filter(star => state.collected.includes(star) || trail.includes(star));
    if (trail.at(-1) === board.goal && collected.length !== board.stars.length) return state;
    return { trail, collected };
  }

  const svg = (view, content) => `<svg viewBox="${view}" aria-hidden="true" focusable="false" stroke-linecap="round" stroke-linejoin="round">${content}</svg>`;
  const at = (x, y, body, scale = 1) => `<g transform="translate(${x} ${y}) scale(${scale})">${body}</g>`;
  const dot = (x, y, r, color) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
  const path = (d, color, width = 0) => width
    ? `<path d="${d}" stroke="${color}" stroke-width="${width}" fill="none"/>`
    : `<path d="${d}" fill="${color}"/>`;
  const ink = '#30201c', yellow = '#ffcb20', red = '#f74842', cream = '#fff6db', teal = '#047d78';

  function fish(palette, flip, trait, spotted = false) {
    const [body, stripe, fin, line] = fishColors[palette];
    const style = Math.floor(palette / 4);
    const topFin = path('M82 46Q97 -2 137 8Q165 21 135 54', fin)
      + path('M106 32l8 -11M120 34l9 -9', '#f59317', 3.5);
    const lowerFin = path('M82 141Q104 192 137 175Q155 163 129 135', fin)
      + path('M101 151l7 10M114 150l8 9', '#f59317', 3.5);
    const fins = (trait === 'fin' ? '' : topFin) + (trait === 'lowerFin' ? '' : lowerFin);
    const silhouette = [
      'M139 92C184 -1 223 73 190 82C215 82 216 114 189 111C218 145 171 169 139 92',
      'M133 92L183 44Q194 36 201 54Q214 92 201 130Q194 148 183 140Z',
      'M133 92Q170 49 201 73Q216 92 201 111Q170 135 133 92',
      'M138 92Q160 48 198 39Q211 38 203 52L176 92L203 132Q211 146 198 145Q160 136 138 92'
    ][trait === 'tail' ? 3 : style];
    const tail = path(silhouette, body) + path(trait === 'tail'
      ? 'M162 78l23 -21M162 107l23 20' : 'M164 83l20 -9M165 94l22 0M165 105l16 8', line, 4);
    const bands = [
      ['M89 47C120 92 65 79 97 142', 'M123 56C151 92 106 88 126 134'],
      ['M79 71Q102 56 133 75', 'M79 112Q102 127 133 111'],
      ['M79 54L104 94L79 134', 'M115 60L136 94L115 128']
    ][style];
    let markings = path(bands[0], stripe, 16) + (trait === 'stripe' ? '' : path(bands[1], stripe, 13));
    if (trait === 'plain') markings = '';
    if (spotted || trait === 'spots') {
      const spot = [dot(0, 0, 14, cream), path('M0 -18L17 0L0 18L-17 0Z', cream),
        path('M0 -18L6 -6L18 -5L9 4L11 17L0 10L-11 17L-9 4L-18 -5L-6 -6Z', cream)][style];
      markings = at(88, 63, spot) + at(88, 120, spot) + (trait === 'spotsPair' ? '' : at(121, 92, spot));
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

  function groupPicker({ stage, win, retry, good, language }, answers) {
    const dots = stage.querySelector('.lg-count');
    const english = language === 'en';
    const labels = english
      ? { pending: 'Selected', right: 'Correct', wrong: 'Try a different one' }
      : { pending: 'Zaznaczono', right: 'Dobrze', wrong: 'Wybierz inne miejsce' };
    const entries = [];
    let picks = { right: [], pending: [], wrong: [] };
    function select(index) {
      const previous = picks;
      picks = choose(answers, picks, index);
      const { right, pending } = picks;
      const checked = pending.length === 0 && !previous.pending.includes(index);
      for (const { button, id, label } of entries) {
        const status = Object.keys(labels).find(key => picks[key].includes(id));
        if (status) button.dataset.state = status;
        else delete button.dataset.state;
        button.disabled = status === 'right' || status === 'wrong';
        button.setAttribute('aria-pressed', status === 'pending' || status === 'right');
        button.setAttribute('aria-label', status ? label + '. ' + labels[status] : label);
        if (button.hasAttribute('data-spot')) button.classList.toggle('lg-circle', !!status);
        if (checked && status === 'wrong') retry(button);
      }
      const total = right.length + pending.length;
      Array.from(dots.children).forEach((dot, i) => {
        dot.classList.toggle('lg-mark', i < right.length);
        dot.classList.toggle('lg-pick', i >= right.length && i < total);
      });
      const action = checked ? (english ? 'Correct' : 'Dobrze') : (english ? 'Selected' : 'Zaznaczono');
      dots.setAttribute('aria-label', `${action} ${total} ${english ? 'of' : 'z'} ${answers.length}`);
      if (right.length === answers.length) win();
      else if (right.length > previous.right.length) good();
    }
    return (button, id) => {
      entries.push({ button, id, label: button.getAttribute('aria-label') });
      button.setAttribute('aria-pressed', false);
      button.onclick = () => select(id);
    };
  }

  function oddGame(options) {
    const { stage, level, round, retry, win, language } = options;
    const { count, different, traits, directions, palette, spotted, targets } = shoal(level, round);
    const decor = svg('0 -80 105 245', seaweed());
    stage.innerHTML = `<div class="lg-sea">${decor}${decor}</div>
      <div class="lg-fish lg-fish-${level}"></div>
      ${level === 2 ? '<div class="lg-count lg-fish-count" aria-live="polite"><i></i><i></i><i></i></div>' : ''}`;
    const school = stage.querySelector('.lg-fish');
    const pick = level === 2 && groupPicker(options, targets);
    for (let i = 0; i < count; i++) {
      const button = document.createElement('button');
      button.setAttribute('aria-label', language === 'en' ? `Fish ${i + 1}` : `Rybka ${i + 1}`);
      button.innerHTML = svg('0 0 210 184', fish(palette, directions[i], traits[i], spotted));
      if (pick) pick(button, i);
      else button.onclick = () => {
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

  function cottage(winter, roundWindow, hard = false) {
    return path('M-67 -14H67V55H-67Z', winter ? '#f27744' : '#ffc13b')
      + path('M-80 -15L-3 -83Q1 -86 5 -83L80 -15Z', winter ? '#275286' : '#e54138')
      + (winter ? path('M-79 -17L0 -86L79 -17', cream, 12) : '')
      + path('M-44 55V22A15 15 0 0 1 -14 22V55Z', teal) + dot(-21, 33, 3, cream)
      + (roundWindow && !hard ? dot(29, 19, 21, cream) + dot(29, 19, 15, '#70bee3')
        : path('M9 -1H49V39H9Z', cream) + path('M14 4H44V34H14Z', '#70bee3')
          + path(roundWindow ? 'M29 2V37' : 'M29 2V37M11 19H47', cream, 5));
  }

  function flower(rounded) {
    const petals = Array.from({ length: 5 }, (_, i) =>
      `<g transform="rotate(${i * 72})">${dot(0, -22, 16, rounded ? '#f95f83' : '#fffaf3')}</g>`).join('');
    return path('M0 39V14', teal, 6) + path('M0 35Q6 10 30 18Q23 39 0 35', teal)
      + at(0, -7, petals + dot(0, 0, 16, rounded ? cream : '#fcaf21'), rounded ? 1 : 0.75);
  }

  const box = (x, y, w, h, color, r = 5) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${color}"/>`;
  const sky = color => box(0, 0, 420, 330, color, 0);
  const mirror = art => `<g transform="scale(-1 1)">${art}</g>`;
  const navy = '#193857', violet = '#8352bc', pink = '#ff8b9b', orange = '#ff8132';
  const moon = path('M17 -35A37 37 0 1 0 33 21Q-13 22 17 -35', '#ffed90');
  const spark = path('M0 -21Q3 -3 18 0Q3 3 0 21Q-3 3 -18 0Q-3 -3 0 -21', cream);
  const sunFace = dot(0, 0, 32, yellow) + face;
  const evergreen = path('M0 39V-3', '#804835', 12) + path('M0 -54L-30 -12H-17L-40 23H40L17 -12H31Z', teal);
  const birds = path('M-42 -11Q-29 -22 -21 -7Q-12 -22 0 -11M0 12Q12 1 21 16Q30 1 42 12', navy, 5);
  const butterfly = path('M0 -1C-54 -77 -70 8 -35 7C-56 39 -5 43 0 5C5 43 56 39 35 7C70 8 54 -77 0 -1', violet)
    + path('M0 -9V17M-9 -24L0 -10L9 -24', navy, 6);
  const blossoms = dot(-16, -2, 10, cream) + dot(16, 2, 10, cream);
  const twinkles = at(-23, -10, spark, .8) + at(19, 9, spark);
  const tinyFish = at(-50, -42, fish(0, false), .46);
  const berry = path('M-32 -11Q-31 -36 0 -23Q31 -36 32 -11Q32 17 0 37Q-32 17 -32 -11', red)
    + path('M0 -15L-29 -32L-7 -29L0 -43L7 -29L29 -32Z', teal)
    + dot(-15, -4, 3.5, cream) + dot(15, -4, 3.5, cream) + dot(0, 15, 3.5, cream);
  const mushrooms = box(-13, 0, 26, 39, cream, 9) + path('M-41 9Q-41 -34 0 -36Q41 -34 41 9Z', red)
    + dot(-20, -8, 7, cream) + dot(8, -20, 7, cream);
  const flag = path('M-24 34V-36', navy, 7) + path('M-21 -38L39 -20L-21 2Z', red);
  const luggage = path('M-15 -20V-34H15V-20', navy, 7) + box(-43, -21, 86, 51, '#a44a38', 9)
    + path('M-28 -21V30M28 -21V30', '#eb9240', 8);

  // A swap replaces an entire object on the first two levels. On hard, the
  // same object gains a detail. Each renderer supplies one drawing per spot.
  function variants(bits, hard) {
    function swap(i, basic, other, detail) {
      if (!bits[i]) return basic;
      return hard ? basic + detail : other;
    }
    const badge = (i, x, y, size) => at(x, y, bits[i] ? star : heart, size);
    const pair = (i, art) => bits[i] ? at(-24, -2, art, .58) + at(25, 6, art, .52) : art;
    return { bits, swap, badge, pair };
  }

  function space({ bits, swap, badge, pair }) {
    const backdrop = sky('#273266') + path('M0 155Q239 148 420 24V91Q230 210 0 206', '#3c418c')
      + path('M0 248Q215 198 420 248V330H0Z', '#bbb0ef')
      + path('M113 306h39M266 253h20M295 308h22', '#9081cc', 14);
    const comet = path('M-28 1L39 -34L5 27Z', orange) + dot(-13, 14, 21, yellow);
    const planet = dot(0, 0, 34, pink) + path('M-53 18Q0 15 50 -15', cream, 10);
    const rocket = path('M-23 -1Q-59 8 -54 52L0 28L54 52Q58 8 23 -1', red)
      + path('M-19 33Q-20 47 0 60Q20 47 19 33', orange)
      + path('M0 -73Q-53 -35 -26 36H26Q53 -35 0 -73', cream)
      + path('M0 -73Q-21 -57 -26 -38H26Q21 -57 0 -73', red)
      + dot(0, -6, 24, '#4e8acb') + badge(4, 0, -6, .62);
    const alien = path('M0 -15V-38', '#8dc855', 5) + dot(0, -39, 7, '#c7ff70')
      + box(-38, -20, 76, 52, '#a1e86e', 23) + at(0, 3, face, 1.2);
    const ufo = dot(0, -6, 26, '#61d7f0') + box(-47, -1, 94, 24, red, 12)
      + dot(-26, 10, 5, cream) + dot(0, 10, 5, cream) + dot(26, 10, 5, cream);
    const stone = path('M-42 21L-30 -8L-11 -26L20 -19L37 21Z', '#63578c') + dot(-16, 4, 8, '#9585bc');
    return { backdrop, features: [
      swap(0, moon, at(0, 0, star, 1.35), at(23, -14, spark, .65)),
      swap(1, twinkles, comet, at(10, -21, spark, .6)),
      swap(2, comet, planet, path('M15 7L42 -15', cream, 6)),
      planet + (bits[3] ? dot(-9, -15, 10, '#b04980') : ''), rocket,
      swap(5, alien, ufo, path('M-10 23H10', teal, 6)),
      bits[6] ? mirror(flag) : flag,
      swap(7, stone, at(0, 0, star, 1.3), dot(11, -1, 8, '#9585bc')),
      pair(8, stone)
    ] };
  }

  function reef({ bits, swap, badge, pair }) {
    const backdrop = sky('#54d6df') + path('M90 0H142L250 253H125ZM175 0H198L340 253H290Z', '#7fe5e2')
      + path('M0 129Q116 168 420 99V330H0Z', '#229dc2')
      + path('M0 246Q88 202 225 245Q315 267 420 228V330H0Z', '#ffe39a');
    const bubbles = dot(-21, -11, 15, '#cffbf9') + dot(10, 15, 11, '#cffbf9');
    const jelly = path('M-23 -3Q-11 20 -24 32M0 0Q12 16 0 36M22 -3Q34 11 22 31', '#865bb9', 8)
      + path('M-38 4C-42 -58 42 -58 38 4Z', '#d2abf8') + at(0, -17, face, .85);
    const coral = path('M0 38V-36M0 3Q-38 3 -35 -26M0 19Q36 23 37 -9', '#ff7971', 15);
    const octopus = path('M-54 9Q-69 45 -83 22M54 9Q69 45 83 22M-23 23Q-32 66 -55 45M23 23Q32 66 55 45', '#ff9468', 17)
      + dot(0, -8, 58, '#ff9468') + at(0, -7, face, 1.65) + badge(4, 0, 28, .52);
    const shell = path('M-13 27Q-62 -14 -29 -21Q-23 -39 -12 -30Q0 -47 12 -30Q23 -39 29 -21Q62 -14 13 27Z', '#ec7293')
      + path('M-18 -14L-5 17M18 -14L5 17', '#ffc3d5', 6);
    const starfish = at(0, 0, star, 1.4) + face;
    return { backdrop, features: [
      swap(0, bubbles, jelly, dot(25, -19, 10, cream)),
      swap(1, tinyFish, bubbles, dot(46, -23, 9, cream)),
      swap(2, jelly, tinyFish, dot(0, -32, 7, yellow)),
      coral + (bits[3] ? path('M0 -9Q25 -9 24 -34', '#ff7971', 13) : ''),
      octopus, swap(5, starfish, bubbles, dot(0, -21, 8, violet)),
      shell + (bits[6] ? dot(0, -16, 9, cream) : ''),
      swap(7, luggage, coral, box(-9, -9, 18, 19, yellow, 3)), pair(8, shell)
    ] };
  }

  function farm({ bits, swap, badge, pair }) {
    const backdrop = sky('#b7e9fc') + path('M0 130Q133 64 246 178Q309 102 420 123V330H0Z', '#a8d75d')
      + path('M0 196Q135 160 420 214V330H0Z', '#f7d572')
      + path('M36 330L145 221M181 330L207 221M360 330L278 221', '#efb958', 23);
    const barn = box(-46, -18, 92, 63, '#d94839') + path('M-55 -17L0 -57L55 -17Z', navy)
      + box(-20, 2, 40, 43, cream, 1) + path('M-14 8L14 38M-14 38L14 8', red, 6);
    const tractor = box(-70, -13, 140, 43, '#008755') + box(-49, -55, 60, 53, teal)
      + box(-39, -47, 42, 31, '#d4fcfa') + box(-57, -61, 77, 12, '#075442')
      + box(39, -43, 9, 35, navy) + dot(-43, 25, 34, navy) + dot(-43, 25, 19, yellow)
      + dot(52, 33, 24, navy) + dot(52, 33, 12, yellow) + badge(4, 14, 6, .57);
    const pig = path('M-35 -5L-43 -34L-7 -24M35 -5L43 -34L7 -24', '#d75675')
      + box(-40, -26, 80, 60, pink, 28) + dot(-14, -5, 5, ink) + dot(14, -5, 5, ink)
      + box(-18, 6, 36, 20, '#ed587e', 10) + dot(-7, 16, 3, ink) + dot(7, 16, 3, ink);
    const carrot = path('M-11 -8L-21 -36L-7 -29L5 -42L12 -28L24 -36L14 -7Z', teal)
      + path('M-22 -8Q0 -24 22 -8L0 41Z', orange);
    return { backdrop, features: [
      swap(0, sunFace, cloud, at(-28, 16, cloud, .48)),
      swap(1, birds, cloud, at(0, -21, birds, .55)),
      swap(2, butterfly, sunFace, blossoms),
      barn + (bits[3] ? dot(0, -32, 10, yellow) : ''), tractor,
      swap(5, pig, evergreen, path('M-12 30Q0 44 12 30', '#c64465', 6)),
      pair(6, carrot), swap(7, berry, mushrooms, dot(0, -5, 8, cream)),
      pair(8, flower(false))
    ] };
  }

  function desert({ bits, swap, badge, pair }) {
    const backdrop = sky('#ffd29d') + path('M0 162L87 92L120 113L147 86L265 192L331 114L420 147V330H0Z', '#f89770')
      + path('M0 218Q112 90 420 252V330H0Z', '#fabb5d')
      + path('M0 195Q208 285 420 176V330H0Z', '#ffe496');
    const pyramid = path('M-80 46L0 -66L83 46Z', '#dd732f') + path('M0 -66L23 46H83Z', '#a34d3e')
      + path('M-43 46V18A16 16 0 0 1 -11 18V46Z', '#682f43') + dot(-8, -18, 20, '#894123') + badge(4, -8, -18, .56);
    const cactus = path('M0 43V-42M0 13Q-32 15 -32 -11M0 1Q33 4 33 -23', '#167867', 18)
      + at(0, -13, face, .62);
    const palm = path('M-8 43Q9 0 0 -29', '#995031', 15)
      + path('M0 -20Q-34 -11 -47 5Q-48 -32 -15 -33Q-35 -43 -49 -39Q-18 -66 0 -36Q19 -62 49 -35Q33 -42 17 -30Q49 -28 50 9Q22 -11 0 -20', teal);
    const pot = path('M-22 -35H22L15 -20Q54 0 23 34H-23Q-54 0 -15 -20Z', '#ac4b3b')
      + path('M-27 4L-13 13L0 4L13 13L27 4', '#ffc069', 6);
    const gem = path('M-42 -9L-19 -31H19L42 -9L0 35Z', '#1696a8')
      + path('M-42 -9H42L19 -31H-19Z', '#48cdbd') + path('M-17 -9H17L0 35Z', '#11638e');
    const snake = path('M-36 27H30Q51 27 9 13Q-27 0 -9 -18', '#519b38', 19)
      + box(-22, -32, 54, 35, '#79bd43', 17) + at(8, -15, face, .84);
    return { backdrop, features: [
      swap(0, sunFace, butterfly, at(25, 16, cloud, .48)),
      swap(1, cloud, birds, at(23, 24, cloud, .5)),
      swap(2, birds, gem, at(-23, 24, birds, .45)),
      cactus + (bits[3] ? at(33, -29, heart, .52) : ''), pyramid,
      swap(5, palm, cactus, dot(-9, -12, 11, '#7e4630') + dot(10, -14, 11, '#7e4630')),
      pot + (bits[6] ? path('M-19 -10H19', cream, 6) : ''),
      swap(7, snake, gem, path('M-24 19V35M-9 19V35', yellow, 5)), pair(8, gem)
    ] };
  }

  function bakery({ bits, swap, badge, pair }) {
    const backdrop = sky('#ffe6d6')
      + Array.from({ length: 10 }, (_, i) => box(42 * i, -15, 42, 40, i % 2 ? '#f68591' : '#fffaf2', 17)).join('')
      + box(0, 204, 420, 126, '#86d7ce', 0) + box(0, 215, 420, 11, '#51bbba', 0);
    const donut = dot(0, 0, 36, '#a35b36') + dot(0, -5, 33, pink) + dot(0, -5, 12, '#ffe6d6')
      + path('M-20 -20l7 -4M18 9l5 -7M-18 10l5 4', cream, 5);
    const clock = dot(0, 0, 32, teal) + dot(0, 0, 25, cream) + path('M0 -15V0L14 3', navy, 5);
    const candle = box(-5, -12, 10, 28, '#068895') + path('M-5 -14Q-14 -23 0 -32Q12 -21 5 -14Z', orange);
    const cake = box(-68, 0, 136, 44, '#ae5a44') + box(-48, -32, 96, 36, '#dd8287')
      + box(-52, -38, 104, 13, cream, 6) + box(-73, -6, 146, 16, cream, 8)
      + path('M-82 48H82', violet, 9) + at(0, -49, candle, .72) + at(-42, 0, berry, .37)
      + at(42, 0, berry, .37) + badge(4, 0, 25, .54);
    const mug = path('M20 -8Q62 -11 45 15Q37 27 19 24', teal, 10)
      + box(-37, -22, 65, 60, teal, 12) + at(-4, 8, heart, .72);
    const cone = path('M-27 -2H27L0 45Z', '#cb752e') + dot(0, -18, 30, violet) + at(0, -17, face, .88);
    const candy = path('M0 0L-39 -24V24L39 -24V24Z', '#8051b3') + dot(0, 0, 23, '#f24e81')
      + path('M-5 -16L5 16', cream, 6);
    const cup = path('M-30 0H30L21 34H-21Z', violet) + box(-34, -13, 68, 22, cream, 11)
      + dot(0, -13, 22, cream);
    return { backdrop, features: [
      swap(0, at(0, 8, donut, .85), berry, path('M11 -13l6 7M-19 4l4 6', navy, 6)),
      swap(1, at(0, 9, clock), candy, path('M-16 -23L-26 -34M16 -23L26 -34', teal, 9)),
      swap(2, at(0, 7, berry, .8), donut, dot(0, 3, 7, cream)),
      mug + (bits[3] ? path('M-18 -33l3 -13M2 -33l3 -13', '#a16346', 5) : ''), cake,
      swap(5, cone, cup, dot(16, -45, 10, red)),
      pair(6, candy), swap(7, cup, berry, dot(0, -33, 11, red)), pair(8, donut)
    ] };
  }

  function camp({ bits, swap, badge, pair }) {
    const backdrop = sky('#534d98') + path('M0 167L85 74L156 174L284 71L420 178V330H0Z', '#363775')
      + path('M0 160Q197 252 420 127V330H0Z', '#35838a')
      + path('M0 237Q206 166 420 239V330H0Z', '#84c783');
    const tent = path('M-84 45L-20 -65L35 -51L86 45Z', '#e77b34') + path('M-84 45L-20 -65L43 45Z', yellow)
      + path('M-53 45L-20 -14L13 45Z', navy) + path('M-29 -77L-14 -55M-10 -77L-26 -55', '#884430', 7)
      + badge(4, 44, 13, .57);
    const lantern = path('M-14 -24C-28 -61 28 -61 14 -24', navy, 7) + box(-26, -21, 52, 50, yellow)
      + path('M-29 -24H29M-29 31H29', navy, 12) + dot(0, 6, 15, cream);
    const fire = path('M-40 23L40 37M-37 38L39 21', '#854737', 11)
      + path('M-26 24Q-43 2 -24 -20Q-16 0 -9 -43Q47 -10 23 24Z', '#fc572e');
    const owl = path('M-36 -42L-12 -26H12L36 -42V5C36 53 -36 53 -36 5Z', '#a65641')
      + dot(-15, -5, 15, cream) + dot(15, -5, 15, cream) + dot(-13, -5, 6, navy)
      + dot(13, -5, 6, navy) + path('M-10 7H10L0 18Z', yellow);
    return { backdrop, features: [
      swap(0, moon, twinkles, at(28, -12, star, .52)),
      swap(1, twinkles, cloud, at(38, -20, spark, .55)),
      swap(2, cloud, moon, at(20, 33, star, .52)),
      evergreen + (bits[3] ? at(0, -42, star, .63) : ''), tent,
      swap(5, owl, evergreen, path('M-14 23l7 6M14 23l-7 6', cream, 5)),
      luggage + badge(6, 0, 5, .61),
      swap(7, fire, mushrooms, path('M-10 25Q-23 13 -4 -7Q21 10 11 25', yellow)),
      lantern + (bits[8] ? path('M0 -17V24', navy, 6) : '')
    ] };
  }

  function railway({ bits, swap, badge, pair }) {
    const backdrop = sky('#9de6f8') + path('M0 148L98 76L152 132L240 60L343 122L376 88L420 129V330H0Z', '#6799bb')
      + path('M0 156Q107 214 420 146V330H0Z', '#9acf54')
      + path('M0 211H420', '#935a43', 18) + path('M0 207H420', navy, 9);
    const balloon = path('M0 -3V26', navy, 3) + dot(0, -13, 30, '#dc4972') + box(-11, 18, 22, 16, '#9e5335');
    const signal = path('M0 42V-19', navy, 9) + box(-22, -53, 44, 71, navy, 15)
      + dot(0, -34, 12, red) + dot(0, -2, 12, '#62e597');
    const engine = box(-72, -20, 118, 47, '#ef4630', 13) + box(12, -54, 60, 79, teal)
      + box(25, -40, 35, 29, cream) + box(6, -58, 72, 12, red) + box(-63, -51, 22, 34, navy)
      + box(-70, -55, 36, 11, navy) + dot(-53, 18, 21, navy) + dot(-53, 18, 10, cream)
      + dot(0, 18, 21, navy) + dot(0, 18, 10, cream) + dot(50, 18, 21, navy) + dot(50, 18, 10, cream)
      + dot(-26, -1, 17, '#842f40') + badge(4, -26, -1, .52);
    const ticket = box(-45, -25, 90, 50, cream, 8) + path('M20 -23V23', orange, 6);
    return { backdrop, features: [
      swap(0, sunFace, balloon, at(-23, 16, cloud, .48)),
      swap(1, cloud, birds, at(-33, 24, cloud, .45)),
      swap(2, balloon, cloud, path('M0 -36V9', yellow, 10)),
      signal + (bits[3] ? path('M0 29H28', red, 10) : ''), engine,
      swap(5, evergreen, flag, at(0, -34, star, .62)),
      ticket + badge(6, -11, 0, .66),
      swap(7, luggage, at(0, 0, butterfly, .9), box(-9, -5, 18, 19, yellow, 3)),
      pair(8, flower(true))
    ] };
  }

  function castle({ bits, swap, badge, pair }) {
    const backdrop = sky('#bfdfff') + path('M0 160Q99 73 220 165Q310 102 420 158V330H0Z', '#bd8ada')
      + path('M0 175Q161 228 420 147V330H0Z', '#8dd489')
      + path('M167 330L202 194H218L253 330Z', '#ffedb9');
    const rainbow = path('M-42 23A42 42 0 0 1 42 23', '#f55374', 15)
      + path('M-28 23A28 28 0 0 1 28 23', yellow, 14)
      + path('M-15 23A15 15 0 0 1 15 23', teal, 12);
    const tower = box(-19, -20, 38, 73, '#9c4cba') + path('M-26 -17L0 -64L26 -17Z', '#ed426c')
      + box(-6, -6, 12, 24, cream, 6);
    const keep = at(-53, 0, tower) + at(53, 0, tower) + at(0, -12, tower, 1.14)
      + box(-44, 0, 88, 52, '#d86aac') + path('M-16 52V27A16 16 0 0 1 16 27V52Z', navy) + badge(4, 0, -8, .53);
    const shield = path('M-39 -28L0 -41L39 -28Q42 18 0 44Q-42 18 -39 -28Z', navy);
    const crown = path('M-33 27L-45 -25L-15 -4L0 -37L15 -4L45 -25L33 27Z', '#f3a41b')
      + path('M-29 12H29', '#ffdf55', 8);
    const wand = path('M-31 31L16 -9', violet, 11) + at(17, -14, star);
    return { backdrop, features: [
      swap(0, butterfly, sunFace, blossoms),
      swap(1, rainbow, cloud, at(-36, 20, cloud, .42)),
      swap(2, cloud, butterfly, at(0, 23, heart, .52)),
      flag + (bits[3] ? dot(-24, -42, 9, yellow) : ''), keep,
      swap(5, flower(true), evergreen, at(34, 27, heart, .48)),
      shield + badge(6, 0, -4, .94),
      swap(7, crown, butterfly, dot(0, 2, 10, '#d8325a')),
      wand + (bits[8] ? at(-24, -21, spark, .8) : '')
    ] };
  }

  function ice({ bits, swap, pair }) {
    const backdrop = sky('#26427d') + path('M0 68Q97 175 270 0H319Q164 207 0 103', '#21aaaf')
      + path('M0 161L80 96L150 159L238 74L319 164L377 102L420 154V330H0Z', '#86cff1')
      + path('M0 148L28 174L49 149L137 205L197 126L274 197L420 153V330H0Z', '#e3faff')
      + path('M0 257Q145 210 420 255V330H0Z', '#61b1dc');
    const penguin = path('M-41 -21Q-83 12 -70 30L0 3L70 30Q87 12 41 -21', navy)
      + box(-47, 39, 43, 16, orange, 8) + box(4, 39, 43, 16, orange, 8)
      + box(-51, -64, 102, 113, navy, 49) + box(-35, -45, 70, 87, cream, 31)
      + dot(-14, -25, 5, navy) + dot(14, -25, 5, navy) + path('M-11 -15H11L0 -3Z', orange)
      + path('M-45 0H45M30 0L42 25', red, 13);
    const snowman = dot(0, 11, 33, 'white') + dot(0, -27, 24, 'white') + at(0, -29, face, .73)
      + path('M-23 -7H23', '#ed5368', 7) + dot(0, 7, 7, navy);
    const iceBlock = path('M-45 -6L-16 -23H38L49 10L32 24H-31Z', '#95e3f9')
      + path('M-45 -6L-16 -23H38L18 -4Z', cream);
    const hat = path('M-33 17C-33 -42 33 -42 33 17Z', violet) + box(-39, 9, 78, 20, pink)
      + dot(0, -30, 12, pink);
    return { backdrop, features: [
      swap(0, moon, at(0, 0, star, 1.38), at(27, -16, spark, .67)),
      swap(1, twinkles, moon, at(31, -22, spark, .68)),
      swap(2, cloud, twinkles, at(17, 33, spark, .65)),
      snowman + (bits[3] ? dot(0, 26, 7, navy) : ''),
      penguin + (bits[4] ? path('M-25 -5V5M-6 -5V5M13 -5V5', yellow, 7) : ''),
      swap(5, evergreen, flag, path('M-22 -13L0 -44L23 -13', cream, 7)),
      bits[6] ? tinyFish : mirror(tinyFish),
      swap(7, hat, luggage, path('M-23 -3H23', yellow, 7)), pair(8, iceBlock)
    ] };
  }

  function sceneParts(scene, changed, level) {
    const render = pictures[scene][2];
    if (render) return render(variants(changed, level === 2));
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
      + dot(-11, 0, 24, '#b869c2') + (hard && changed[6] ? dot(-11, 0, 12, '#ffd6dc')
        : path('M-9 4C-20 -6 0 -12 1 1C2 18 -33 17 -24 -6', '#ffd6dc', 5));
    const kite = path('M0 14Q23 30 2 43', ink, 3) + path('M-26 -21L0 -43L26 -21L0 17Z', red)
      + path('M0 -43V17L26 -21Z', yellow);
    const balloon = path('M0 15V37', ink, 2.5) + dot(0, -11, 29, '#bc60b0') + face;
    const apples = dot(-16, -8, 10, red) + dot(13, -30, 10, red);
    const flowerArt = hard
      ? at(0, -8, flower(true)) + (changed[5] ? path('M0 32Q-36 37 -42 8Q-12 5 0 32', teal) : '')
      : at(0, 0, flower(changed[5]), 1.15);
    const birds = at(-19, -10, bird, .8) + at(23, 8, bird, .7);
    const rays = `<circle r="39" fill="none" stroke="${yellow}" stroke-width="7" stroke-dasharray="4 ${hard && !changed[0] ? 45 : 20.5}"/>`;
    const ball = dot(0, 0, 32, red)
      + path(changed[7] ? 'M0 -31Q-43 0 0 31Q-20 0 0 -31' : 'M0 -31Q43 0 0 31Q20 0 0 -31', cream);
    const features = [
      hard || changed[0] ? sun + rays : dot(0, 0, 36, yellow) + at(0, 16, cloud, .8),
      hard ? birds + (changed[1] ? at(-19, 21, bird, .65) : '') : changed[1] ? cloud : birds,
      hard ? kite + (changed[2] ? path('M11 29L-2 17V36L11 29L24 36V17Z', '#a32865') : '') : changed[2] ? kite : balloon,
      tree + (changed[3] ? apples + dot(20, 2, 10, red) : hard ? apples : ''),
      beach ? sail + at(0, 35, changed[4] ? star : heart, .65) : cottage(winter, changed[4], hard),
      flowerArt,
      hard || changed[6] ? snail : `<g transform="scale(-1 1)">${snail}</g>`,
      hard ? ball : changed[7] ? at(0, 0, heart, 1.4) : at(0, 0, star, 1.4),
      changed[8] ? at(-19, 0, flower(false), .65) + at(21, 5, flower(false), .65) : flower(false)
    ];
    return { backdrop, features };
  }

  function sceneArt(scene, changed, level) {
    const { backdrop, features } = sceneParts(scene, changed, level);
    return backdrop + features.map((art, i) => at(...centres[i], art)).join('');
  }

  const centres = [55, 169, 280].flatMap(y => [65, 210, 355].map(x => [x, y]));

  function differencesGame(options) {
    const { stage, level, round, retry, good, win, language } = options;
    const english = language === 'en';
    const names = english
      ? ['Top left', 'Top center', 'Top right', 'Left', 'Center', 'Right', 'Bottom left', 'Bottom center', 'Bottom right']
      : ['U góry po lewej', 'U góry pośrodku', 'U góry po prawej', 'Po lewej', 'Na środku', 'Po prawej',
        'Na dole po lewej', 'Na dole pośrodku', 'Na dole po prawej'];
    const { differences, original, other, scene } = picturePair(level, round);
    const found = new Set();
    stage.innerHTML = `<div class="lg-diffs">
      <div class="lg-pair"></div>
      <div class="lg-count" aria-live="polite">${differences.map(() => '<i></i>').join('')}</div>
    </div>`;
    const pair = stage.querySelector('.lg-pair');
    const dots = stage.querySelector('.lg-count');
    const pick = level === 2 && groupPicker(options, differences);
    for (const [k, features] of [original, other].entries()) {
      const card = document.createElement('div');
      card.className = 'lg-card';
      card.setAttribute('role', 'group');
      card.setAttribute('aria-label', pictures[scene][english ? 1 : 0]);
      card.innerHTML = svg('0 0 420 330', sceneArt(scene, features, level));
      pair.append(card);
      centres.forEach(([x, y], i) => {
        const spot = document.createElement('button');
        spot.setAttribute('aria-label', `${english ? 'Picture' : 'Obrazek'} ${k + 1}, ${names[i]}`);
        spot.style.left = `${100 * x / 420}%`;
        spot.style.top = `${100 * y / 330}%`;
        spot.dataset.spot = i;
        if (pick) pick(spot, i);
        else spot.onclick = () => {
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
  const lock = path('M-12 -4V-12A12 12 0 0 1 12 -12V-4', '#133f57', 7)
    + '<rect x="-20" y="-6" width="40" height="30" rx="6" fill="#133f57"/>'
    + dot(0, 5, 5, cream) + path('M0 5V15', cream, 5);
  const collectible = `<g stroke="#db7909" stroke-width="4">${at(0, 0, star, 1.28)}</g>`
    + path('M-3 -18L-8 -8L-19 -6', cream, 4);
  const pickedUp = dot(0, 0, 20, teal) + path('M-10 0L-3 7L10 -7', cream, 5);

  const cellSize = 100;
  const centre = n => cellSize * (n + .5);

  function mazeGame({ stage, level, round, retry, win, good, language }) {
    const board = maze(level, round);
    const { cols, rows, goal, start, paths, stars } = board;
    const xy = i => [i % cols, Math.floor(i / cols)];
    let state = { trail: [start], collected: [] };
    let finger = null;
    const english = language === 'en';
    stage.innerHTML = '<div class="lg-maze"></div><span class="sr" role="status"></span>';
    const status = stage.lastElementChild;
    function announce() {
      if (!stars.length) return;
      const count = state.collected.length;
      status.textContent = count === stars.length
        ? (english ? 'Cheese unlocked!' : 'Droga do sera otwarta!')
        : (english ? `Stars: ${count} of 2. Collect both to unlock the cheese.`
          : `Gwiazdki: ${count} z 2. Zbierz obie, aby odblokować ser.`);
    }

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
        + at(...point(goal), cheese)
        + '<g class="lg-items"></g>' + `<g class="lg-mouse">${mouse}</g>`);
      el.onpointerdown = e => {
        if (finger !== null || e.button !== 0) return;
        el.setPointerCapture(e.pointerId);
        finger = e.pointerId;
        follow(e, false);
      };
      el.onpointermove = e => { if (finger === e.pointerId) follow(e, true); };
      el.onlostpointercapture = e => { if (finger === e.pointerId) finger = null; };
      el.onkeydown = e => {
        const current = state.trail.at(-1);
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
      const items = el.querySelector('.lg-items');
      let drawnCount = -1;
      return () => {
        const { trail, collected } = state;
        if (stars.length && collected.length !== drawnCount) {
          drawnCount = collected.length;
          items.innerHTML = stars.map(i => at(...point(i), collected.includes(i)
            ? pickedUp : `<g class="lg-star">${collectible}</g>`)).join('')
            + (collected.length < stars.length ? at(...point(goal), `<g class="lg-lock">${at(16, 15, lock)}</g>`) : '');
        }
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
        if (next === state.trail.at(-1) || state.trail.at(-1) === goal) return;
        const advanced = moveMouse(board, state, next);
        if (advanced === state) {
          if (!dragging) retry(marker);
          if (next === goal && !dragging) announce();
          return;
        }
        const collectedStar = advanced.collected.length > state.collected.length;
        state = advanced;
        redraw.forEach(update => update());
        if (collectedStar) announce();
        if (state.trail.at(-1) === goal) win();
        else if (!dragging || collectedStar) good();
      }
    }

    const redraw = [draw(false), draw(true)];
    redraw.forEach(update => update());
    announce();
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

  return { start, preview, shoal, picturePair, sceneParts, choose, maze, walk, moveMouse };
})();

if (typeof module !== 'undefined') module.exports = HopLogic;
