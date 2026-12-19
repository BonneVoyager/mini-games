const HopLogicExtra = (() => {
  function shuffle(items, seed) {
    let n = Math.imul(123 + seed, 2654435761);
    n ^= n >>> 16;
    for (let i = items.length - 1; i > 0; i--) {
      n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
      const j = Math.floor((i + 1) * n / 4294967296);
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  }

  // Each board introduces a trio of related pictures. Longer games include
  // extra trios from the same collection, with every picture appearing twice.
  function deck(level, round) {
    const first = 3 * (round % 12);
    const cards = Array.from({ length: [3, 6, 10][level] }, (_, i) => (first + i) % 36);
    return shuffle([...cards, ...cards], round + 73 * level);
  }

  function flip(cards, state, i) {
    const { open, matched } = state;
    if (cards[i] === undefined || matched.includes(i)) return state;
    if (open.length !== 1) return { open: [i], matched };
    if (open[0] === i) return state;
    if (cards[open[0]] === cards[i]) return { open: [], matched: [...matched, open[0], i] };
    return { open: [open[0], i], matched };
  }

  // No consecutive flashes on the same bug. The pause between flashes is
  // purely for watching; there is no deadline for entering a sequence.
  const songs = [
    ['012','201','101','210','020','120','212','021','102','202','010','121'],
    ['03120','21302','10231','32013','20132','03123','13021','31203','02310','21032','30213','12301'],
    ['0325142','4210351','1502340','3014523','5130420','2453102','4103523','2054130','1352405','3240514','0413251','5201432']
  ];

  function lights(level, round) {
    return { count: [3, 4, 6][level], sequence: Array.from(songs[level][round % 12], Number) };
  }

  function echo(sequence, step, bug) {
    return step < sequence.length && sequence[step] === bug ? step + 1 : step;
  }

  // Animal, hat, neckwear and held object. A foil differing in just one
  // clue is always present for each clue, even if all the others match.
  function detective(level, round) {
    const scene = round % 12;
    const target = [scene, (scene * 3 + 1) % 4, (scene + Math.floor(scene / 3)) % 4, (scene * 5 + 2) % 6];
    const sizes = [12, 4, 4, 6];
    // Visit each single clue three times, and each two-clue combination twice.
    const clues = [
      [scene % 4],
      [[0, 1], [1, 3], [0, 2], [2, 3], [1, 2], [0, 3]][scene % 6],
      [0, 1, 2, 3]
    ][level];
    const masks = [[0, 1, 1], [0, 1, 2, 3, 1, 2], [0, 1, 2, 4, 8, 7, 11, 13]][level];
    const animals = masks.map((mask, row) => target.map((value, i) => {
      const clue = clues.indexOf(i);
      if (clue === -1) return (value + row) % sizes[i];
      if (!(mask & (1 << clue))) return value;
      const offset = level === 0 ? row : 1 + (scene % (sizes[i] - 1));
      return (value + offset) % sizes[i];
    }));
    shuffle(animals, round + 113 * level);
    const answer = animals.findIndex(animal => clues.every(i => animal[i] === target[i]));
    return { animals, clues, target, answer };
  }

  const ink = '#203344', red = '#f95344', pink = '#ff99a3', yellow = '#ffcb26';
  const blue = '#307ccb', orange = '#ff882b', plum = '#9052b7', jade = '#008978', ivory = '#fff4d9';
  const svg = (art, view = '-100 -100 200 200') =>
    `<svg viewBox="${view}" aria-hidden="true" focusable="false" stroke-linecap="round" stroke-linejoin="round">${art}</svg>`;
  const at = (x, y, art, scale = 1, angle = 0) =>
    `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">${art}</g>`;
  const dot = (x, y, r, color) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
  const box = (x, y, w, h, color, r = 6) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${color}"/>`;
  const path = (d, color, width = 0) => width
    ? `<path d="${d}" stroke="${color}" stroke-width="${width}" fill="none"/>`
    : `<path d="${d}" fill="${color}"/>`;
  const both = art => art + `<g transform="scale(-1 1)">${art}</g>`;
  const ring = (r, color, width) => `<circle r="${r}" stroke="${color}" stroke-width="${width}" fill="none"/>`;
  const spark = path('M0 -26Q4 -4 23 0Q4 4 0 26Q-4 4 -23 0Q-4 -4 0 -26', ivory);
  const star = path('M0 -69L23 -26L72 -17L37 19L44 65L0 43L-44 65L-37 19L-72 -17L-23 -26Z', yellow);
  const smile = both(dot(18, -6, 6, ink) + dot(29, 7, 7, '#ff817d')) + path('M-7 6Q0 17 7 6', ink, 5);
  const eyes = both(dot(24, 1, 6, ink) + dot(36, 11, 7, pink));
  const muzzle = dot(0, 13, 6, ink) + path('M-7 19Q0 27 7 19', ink, 3.8);
  const leaf = path('M0 0Q5 -29 44 -26Q38 6 0 0', jade);
  const petals = (n, color) => Array.from({ length: n }, (_, i) => at(0, 0,
    box(-18, -73, 36, 53, color, 18), 1, 360 * i / n)).join('');

  // Reuse the same faces on memory cards and on the detective's clue sheet.
  const animalNames = [
    ['Lis', 'Fox'], ['Miś', 'Bear'], ['Królik', 'Rabbit'], ['Lew', 'Lion'],
    ['Tygrys', 'Tiger'], ['Panda', 'Panda'], ['Kot', 'Cat'], ['Pies', 'Dog'],
    ['Chomik', 'Hamster'], ['Żaba', 'Frog'], ['Świnka', 'Pig'], ['Koala', 'Koala']
  ];
  const coats = [orange, '#b46b3e', '#eab9cc', yellow, '#f99731', '#e0e5f7',
    '#80baca', '#eeb474', '#df9353', '#84ca50', '#ff9fa4', '#98a3cf'];

  function face(i) {
    const coat = coats[i];
    const head = box(-60, -43, 120, 87, coat, 41);
    const ears = both(dot(44, -33, 23, coat) + dot(44, -33, 13, pink));
    const pointed = both(path('M17 -26L54 -64L57 -2Z', coat) + path('M35 -31L49 -48L50 -21Z', pink));
    const snout = box(-22, 6, 44, 27, ivory, 14) + muzzle;
    switch (i) {
      case 0: return pointed + head + path('M-60 0Q-25 -5 0 15Q25 -5 60 0Q58 47 0 47Q-58 47 -60 0', ivory) + eyes + muzzle;
      case 1: return ears + head + eyes + snout;
      case 2: return both(box(25, -80, 27, 73, coat, 14) + box(32, -70, 13, 43, '#f9859e', 7)) + head + eyes + snout;
      case 3: return at(0, 0, petals(12, '#d86b21'), .98) + dot(0, 0, 58, '#d86b21') + at(0, 0, head + eyes + snout, .83);
      case 4: return ears + head + both(path('M13 -42L22 -42L15 -20ZM50 -16L60 -4L37 -9Z', ink)) + eyes + snout;
      case 5: return both(dot(45, -35, 21, ink)) + head + both(dot(24, 0, 16, ink) + dot(20, -4, 5, ivory)) + muzzle;
      case 6: return pointed + head + eyes + muzzle + both(path('M28 17L64 10M29 22L60 30', ink, 3));
      case 7: return head + both(path('M35 -35Q65 -48 71 -2Q76 38 53 24Q45 13 48 -5Z', '#8a573e')) + eyes + snout;
      case 8: return ears + head + box(-52, 4, 104, 39, ivory, 19) + eyes + muzzle + box(-6, 23, 12, 10, 'white', 2);
      case 9: return head + both(dot(30, -30, 25, coat) + dot(30, -30, 16, ivory) + dot(30, -30, 8, ink))
        + path('M-30 6Q0 31 30 6', ink, 5) + both(dot(40, 4, 7, pink));
      case 10: return pointed + head + eyes + box(-22, 6, 44, 27, '#dc536e', 15) + both(dot(9, 19, 4, ink));
      case 11: return both(dot(54, -18, 24, coat) + dot(54, -18, 14, ivory)) + head + eyes + box(-11, 0, 22, 26, ink, 11);
    }
  }

  const fruit = path('M0 -24Q-20 -84 -52 -35C-82 -3 -48 81 0 53C48 81 82 -3 52 -35Q20 -84 0 -24', red)
    + path('M0 -31L-8 -68', '#924837', 8) + at(-3, -48, leaf) + smile;
  const iceCream = path('M-44 1H44L0 79Z', '#c8783e') + dot(0, -21, 54, '#f994b5')
    + box(-65, -12, 130, 32, '#f994b5', 16) + dot(26, -68, 16, red) + at(0, -18, smile);
  const ball = dot(0, 0, 69, '#308acb') + path('M-68 1Q8 -49 63 26Q9 -12 -56 41Z', ivory)
    + path('M-45 -51Q43 -35 11 68Q78 -28 6 -68Z', red);
  const sunflower = petals(10, yellow) + dot(0, 0, 43, '#ff9732') + smile;
  const ship = path('M0 -76V20', ink, 8) + path('M-8 -72L-69 7H-8Z', red) + path('M9 -53L60 7H9Z', yellow)
    + path('M-80 17H80L48 60H-44Z', blue) + both(dot(28, 37, 8, ivory));
  const moon = path('M18 -73A74 74 0 1 0 70 33Q-21 27 18 -73', '#ffa426') + at(36, -21, star, .39);
  const hatNames = [['Korona', 'Crown'], ['Czapka z pomponem', 'Pompom hat'], ['Cylinder', 'Top hat'], ['Kapelusz czarodzieja', 'Wizard hat']];
  const neckNames = [['Kokarda', 'Bow tie'], ['Szalik', 'Scarf'], ['Krawat', 'Tie'], ['Naszyjnik', 'Necklace']];
  const objectNames = [['Jabłko', 'Apple'], ['Lody', 'Ice cream'], ['Piłka', 'Ball'], ['Słonecznik', 'Sunflower'], ['Łódka', 'Boat'], ['Księżyc', 'Moon']];
  const objects = [fruit, iceCream, ball, sunflower, ship, moon];

  const navy = '#334f8d';
  const hats = [
    path('M-39 21L-48 -25L-20 -7L0 -35L20 -7L48 -25L39 21Z', yellow) + dot(0, 2, 11, '#ce406a'),
    path('M-39 8C-38 -50 38 -50 39 8Z', red) + box(-45, 3, 90, 19, '#af3050', 9) + dot(0, -37, 14, yellow),
    box(-32, -38, 64, 56, navy) + box(-49, 9, 98, 15, navy) + box(-32, -6, 64, 15, '#18b898', 0),
    path('M-41 16L7 -54L42 16Z', plum) + box(-51, 9, 102, 14, '#6d42ac') + at(3, -6, star, .27)
  ];
  const neckwear = [
    path('M0 0L-37 -21Q-49 0 -37 21L0 0L37 21Q49 0 37 -21Z', '#d72851') + dot(0, 0, 13, red),
    box(-48, -12, 96, 24, jade, 12) + path('M-27 4L-37 29', jade, 16) + path('M-1 -9V9M18 -9V9', '#7fe1b2', 6),
    path('M-18 -12H18L10 0L16 22L0 35L-16 22L-10 0Z', '#354abe') + path('M-6 10L8 4', '#a8d1ff', 5),
    path('M-44 -9Q0 26 44 -9', ink, 6) + dot(0, 14, 17, '#ac510e') + dot(0, 14, 13, yellow)
  ];

  // Three related cards per row, arranged in the order that children visit.
  const animals = first => animalNames.slice(first, first + 3).map((names, i) => [...names, face(first + i)]);
  const wheels = both(dot(40, 42, 23, ink) + dot(40, 42, 11, ivory));
  const pictures = [
    ...animals(0),
    [...objectNames[0], fruit],
    ['Gruszka', 'Pear', path('M-25 -33C-10 -81 18 -77 28 -30C30 -13 67 15 45 45C29 70 -29 70 -45 45C-65 11 -29 -8 -25 -33', '#87be35')
      + at(0, -53, leaf) + at(0, 15, smile)],
    ['Wiśnie', 'Cherries', path('M-39 19Q-13 9 0 -49Q12 -14 33 11', jade, 7) + at(0, -53, leaf)
      + dot(-35, 29, 34, red) + dot(35, 20, 33, '#dc2459') + both(dot(44, 13, 7, '#ffd4b1'))],
    ['Rybka', 'Fish', path('M21 0L79 -47V47Z', orange) + box(-82, -50, 124, 100, '#fa7242', 54)
      + path('M4 -37Q21 0 4 37', ivory, 12) + dot(-51, -5, 9, ink)],
    ['Wieloryb', 'Whale', path('M24 -15Q45 13 54 -11Q27 -20 36 -53Q58 -51 63 -30Q70 -49 90 -43Q98 25 37 40Z', blue)
      + box(-84, -44, 129, 97, blue, 44) + at(-37, 5, smile) + path('M-31 -57Q-27 -77 -43 -78M-20 -58Q-10 -80 2 -71', '#5bcce4', 9)],
    ['Ośmiornica', 'Octopus', both(path('M-41 3Q-48 61 -78 32M-21 25Q-24 75 -48 60', plum, 16))
      + dot(0, -10, 58, plum) + at(0, -3, smile, 1.3)],
    [...objectNames[1], iceCream],
    ['Pączek', 'Doughnut', ring(45, '#a35b36', 51) + at(0, -10, ring(44, '#f787b7', 46))
      + path('M-41 -33l10 -10M22 30l10 3M41 -32l-9 -10M-41 5l8 13', ivory, 9)],
    ['Cukierek', 'Candy', at(0, 0, path('M0 0L-75 -40V40L0 0L75 -40V40Z', plum)
      + dot(0, 0, 42, '#ed587e') + path('M-14 -26L9 29', ivory, 12), 1, -24)],
    [...objectNames[2], ball],
    ['Bączek', 'Spinning top', at(0, 0, path('M0 -63V63', navy, 13) + path('M-66 -5L0 63L66 -5Z', orange)
      + path('M-66 -5Q0 -90 66 -5Z', jade) + box(-74, -12, 148, 18, yellow), 1, 17)],
    ['Latawiec', 'Kite', path('M-18 25Q-59 31 -48 70', ink, 5) + path('M-51 -68L62 -5L-18 37Z', red)
      + path('M-51 -68L38 -67L62 -5Z', yellow) + path('M-45 53L-73 36V68L-45 53L-21 40V69Z', blue)],
    ['Biedronka', 'Ladybird', dot(0, -35, 40, ink) + dot(0, 11, 58, red)
      + both(dot(26, -7, 11, ink) + dot(20, 33, 11, ink)) + path('M0 -43V66', ink, 6)],
    ['Pszczoła', 'Bee', both(dot(25, -39, 31, '#8de0e0')) + box(-68, -26, 132, 83, yellow, 40)
      + path('M6 -20V52M32 -17V46', ink, 14) + dot(-40, 4, 8, ink)],
    ['Motyl', 'Butterfly', both(dot(42, -27, 38, pink) + dot(31, 31, 29, plum) + dot(37, -31, 17, ivory)
      + path('M0 0Q0 -50 24 -71', ink, 5)) + box(-10, -33, 20, 83, navy, 9)],
    ...animals(3),
    [...objectNames[5], moon],
    ['Rakieta', 'Rocket', at(0, 0, path('M0 -73Q-53 -35 -26 36H26Q53 -35 0 -73', blue)
      + path('M0 -73Q-21 -57 -26 -38H26Q21 -57 0 -73', red)
      + path('M-19 33L0 76L19 33Z', orange) + dot(0, -6, 18, ivory), 1.2, 34)],
    ['Planeta', 'Planet', dot(0, 0, 56, plum) + dot(-17, -19, 16, pink)
      + path('M-65 7Q-112 67 41 4Q116 -28 58 -39', yellow, 12)],
    ...animals(6),
    ['Tulipan', 'Tulip', path('M0 0V70', jade, 9) + at(0, 58, leaf) + path('M-49 -64L-18 -38L0 -74L18 -38L49 -64Q53 22 0 22Q-53 22 -49 -64', '#eb4368')],
    ['Stokrotka', 'Daisy', petals(7, '#ac8bdd') + dot(0, 0, 26, yellow)],
    [...objectNames[3], sunflower],
    ...animals(9),
    [...objectNames[4], ship],
    ['Auto', 'Car', box(-49, -52, 94, 70, red, 30) + box(-31, -41, 58, 46, '#b8ecfc', 16)
      + box(-74, -10, 148, 52, red, 17) + wheels],
    ['Pociąg', 'Train', box(-60, -57, 55, 74, blue) + box(-52, -46, 34, 30, ivory) + box(-64, -69, 64, 15, red)
      + box(31, -39, 22, 53, ink) + box(-67, -4, 134, 45, jade) + wheels]
  ];

  const cardColors = ['#197f92', '#c34174', '#3c6dbc', '#8753b8', '#de583c', '#078262'];
  function cardBack(round) {
    return box(-93, -93, 186, 186, cardColors[round % 6], 26)
      + both(at(-54, -56, spark, .55) + dot(59, 57, 7, ivory))
      + at(0, 0, round < 6 ? star + smile : path('M0 65C-140 -21 -34 -92 0 -43C34 -92 140 -21 0 65', pink) + smile, .82);
  }

  function playPairs({ stage, level, round, language, win, good }) {
    const cards = deck(level, round);
    const en = language === 'en';
    const back = svg(cardBack(round % 12));
    let state = { open: [], matched: [] };
    let hide;
    stage.innerHTML = `<div class="hx-pairs hx-pairs-${level}"></div><span class="sr" role="status"></span>`;
    const grid = stage.firstElementChild;
    const message = stage.lastElementChild;
    const buttons = cards.map((id, i) => {
      const button = document.createElement('button');
      button.className = 'hx-card';
      button.onclick = () => turn(i);
      grid.append(button);
      return button;
    });
    function update() {
      buttons.forEach((button, i) => {
        const matched = state.matched.includes(i);
        const shown = matched || state.open.includes(i);
        const picture = pictures[cards[i]];
        const next = matched ? 'matched' : shown ? 'open' : 'hidden';
        if (button.dataset.face === next) return;
        button.dataset.face = next;
        button.disabled = matched;
        button.innerHTML = shown ? svg(at(0, 0, picture[2], 1.06)) : back;
        const label = (en ? 'Card ' : 'Karta ') + (i + 1);
        button.setAttribute('aria-label', shown ? label + ', ' + picture[en ? 1 : 0] : label);
      });
    }
    function turn(i) {
      const next = flip(cards, state, i);
      if (next === state) return;
      clearTimeout(hide);
      state = next;
      update();
      if (state.open.length === 2) {
        message.textContent = en ? 'Different pictures' : 'Różne obrazki';
        hide = setTimeout(() => {
          state = { ...state, open: [] };
          update();
        }, 1550);
      } else if (state.open.length) {
        message.textContent = pictures[cards[i]][en ? 1 : 0];
      } else if (state.matched.length === cards.length) {
        win();
      } else {
        message.textContent = en ? 'A pair!' : 'Para!';
        good([523, 784]);
      }
    }
    update();
    return () => clearTimeout(hide);
  }

  const glass = path('M26 27L66 68', navy, 30) + dot(0, 0, 53, '#b6edf7')
    + ring(54, red, 16) + path('M-27 -4Q-24 -21 -7 -28', 'white', 9);
  function portrait([animal, hat, neck, object]) {
    const fur = coats[animal];
    return box(-46, 10, 92, 83, fur, 30) + box(-26, 37, 52, 49, ivory, 23)
      + at(0, -15, face(animal), 1.08) + at(0, -69, hats[hat], .86)
      + at(0, 35, neckwear[neck]) + at(43, 69, objects[object], .55);
  }

  function playDetective({ stage, level, round, language, win, retry }) {
    const { animals, clues, target, answer } = detective(level, round);
    const names = [animalNames, hatNames, neckNames, objectNames];
    const label = (i, value) => names[i][value][language === 'en' ? 1 : 0];
    const icons = [face(target[0]), at(0, 11, hats[target[1]], 1.5),
      at(0, -9, neckwear[target[2]], 1.72), objects[target[3]]];
    stage.innerHTML = `<div class="hx-case hx-case-${level}">
      <div class="hx-file"><div class="hx-glass">${svg(glass)}</div>
        <div class="hx-clues">${clues.map(i => `<span role="img" aria-label="${label(i, target[i])}">${svg(icons[i])}</span>`).join('')}</div>
      </div>
      <div class="hx-suspects"></div>
      <span class="sr" role="status"></span></div>`;
    const group = stage.querySelector('.hx-suspects');
    const status = stage.querySelector('[role=status]');
    animals.forEach((animal, i) => {
      const button = document.createElement('button');
      button.className = 'hx-animal';
      button.setAttribute('aria-label', animal.map((value, j) => label(j, value)).join(', '));
      button.innerHTML = svg(portrait(animal), '-93 -120 186 240');
      button.onclick = () => {
        if (i !== answer) {
          status.textContent = language === 'en' ? 'Try another animal' : 'Spróbuj z innym zwierzakiem';
          retry(button);
          return;
        }
        button.classList.add('hx-solved');
        win();
      };
      group.append(button);
    });
  }

  const bugColors = ['#ffd145', '#53dfea', '#ff84ad', '#adf068', '#ce9dfa', '#ff9d59'];
  const bugNames = [
    ['Gwiazdka', 'Star'], ['Koło', 'Circle'], ['Serce', 'Heart'],
    ['Trójkąt', 'Triangle'], ['Kwiatek', 'Flower'], ['Kwadrat', 'Square']
  ];
  const signs = [
    path('M0 -21L7 -7L22 -6L11 5L14 20L0 12L-14 20L-11 5L-22 -6L-7 -7Z', ink),
    ring(13, ink, 8), path('M0 19C-42 -11 -9 -27 0 -11C9 -27 42 -11 0 19', ink),
    path('M0 -19L20 16H-20Z', ink), at(0, 0, petals(5, ink) + dot(0, 0, 35, ink), .27),
    box(-16, -16, 32, 32, ink, 3)
  ];
  const pitches = [392, 440, 523, 587, 659, 784];
  function bug(i) {
    const light = bugColors[i];
    return both(path('M-28 9C-108 -46 -114 44 -64 42Q-105 70 -53 73L-20 21', '#cff5ff')
      + path('M-14 -34Q-15 -68 -43 -71', '#b6f4f4', 5) + dot(-43, -71, 8, light))
      + dot(0, 42, 43, light) + at(0, 47, signs[i]) + box(-47, -58, 94, 78, '#ffead2', 38)
      + at(0, -16, smile, 1.07);
  }

  const watch = path('M-78 0Q0 -100 78 0Q0 100 -78 0Z', ivory) + dot(0, 0, 34, ink) + dot(-9, -9, 12, ivory);
  const hand = path('M-47 15L-66 -5Q-77 -24 -54 -27L-30 -9V-67Q-18 -89 -6 -66V-18Q8 -34 22 -14Q42 -24 47 -7Q77 -8 66 40L46 73H-10Z', ivory);
  const repeat = path('M-36 -45A58 58 0 1 1 -56 15M-36 -45H-78M-36 -45V-82', ink, 22);

  function night(round) {
    const t = round % 12;
    const skies = ['#213668', '#553379', '#075466', '#523062', '#284785', '#204c52'];
    const hills = [
      'M0 205Q113 166 248 251Q422 152 600 226',
      'M0 188L114 239L256 180L321 248L510 147L600 218',
      'M0 195Q144 281 226 222Q435 137 600 223',
      'M0 237Q79 146 182 216Q308 111 465 216Q534 145 600 197'
    ][t % 4];
    const stars = Array.from({ length: 17 }, (_, i) => {
      const left = (17 * i + t * 11) % 98;
      const top = 2 + (i * i * 7 + i * 11 + 13 * t) % 60;
      const size = i % 3 ? 1.3 : 3.4;
      return `<span style="left:${left}%;top:${top}%;width:${size}vmin">${svg(spark, '-26 -26 52 52')}</span>`;
    }).join('');
    const grass = path('M-100 100Q-94 24 -61 14Q-58 52 -74 82Q-50 47 -18 56Q-36 88 -63 94L-15 93L-15 100', '#1d997e')
      + path('M-100 100Q-63 66 8 73Q-4 93 -27 100', '#42b49e');
    const pine = path('M-57 -56L-95 6H-77L-100 49H-85L-106 100H-9L-32 49H-16L-40 6H-21Z', '#087472');
    const plant = [
      path('M-67 88Q-52 60 -49 21M-82 89L-86 -10', '#30ac87', 6)
        + path('M-49 21L-44 -6M-86 -10L-91 -39', '#eb9b64', 13),
      pine + at(11, 34, pine, .68),
      path('M-66 89V27', '#ffd6aa', 17) + path('M-107 36Q-89 -30 -59 -22Q-27 -20 -21 29Z', '#fc6c74')
        + dot(-63, -6, 8, ivory) + dot(-43, 14, 6, ivory),
      path('M-61 77V-3', jade, 7) + at(-61, -8, petals(5, pink), .52) + dot(-61, -8, 15, yellow)
    ][t % 4] + grass;
    return `<svg class="hx-sky" viewBox="0 0 600 320" preserveAspectRatio="none" aria-hidden="true">
      ${box(0, 0, 600, 320, skies[t % 6], 0)}
      ${path(hills + 'V320H0Z', '#162f50')}${path('M0 241Q292 333 600 224V320H0Z', '#106366')}
    </svg><div class="hx-stars">${stars}</div>
    <div class="hx-plant">${svg(plant)}</div><div class="hx-plant hx-reflected">${svg(plant)}</div>`;
  }

  function playLights({ stage, level, round, language, win, good, retry }) {
    const { count, sequence } = lights(level, round);
    const en = language === 'en';
    const name = i => bugNames[i][en ? 1 : 0];
    const bugs = Array.from({ length: count }, (_, i) => i);
    stage.innerHTML = `<div class="hx-night hx-night-${level}">
      ${night(round)}
      <div class="hx-flies">${bugs.map(i =>
        `<button class="hx-bug" aria-label="${name(i)}">${svg(bug(i))}</button>`).join('')}</div>
      <div class="hx-panel">
        <span class="hx-mode"></span>
        <div class="hx-beats">${sequence.map(() => '<i></i>').join('')}</div>
        <button class="hx-replay" aria-label="${en ? 'Watch again' : 'Pokaż jeszcze raz'}">${svg(repeat)}</button>
      </div>
      <span class="sr" role="status"></span>
    </div>`;
    const field = stage.firstElementChild;
    const buttons = [...field.querySelectorAll('.hx-bug')];
    const slots = [...field.querySelectorAll('.hx-beats i')];
    const status = field.querySelector('[role=status]');
    const mode = field.querySelector('.hx-mode');
    let timer;
    let step = 0;

    function clearGlow() {
      buttons.forEach(button => button.classList.remove('hx-lit'));
      slots.forEach(slot => slot.classList.remove('hx-watching'));
    }

    function show(i) {
      if (i === sequence.length) {
        field.dataset.playing = 'false';
        buttons.forEach(button => { button.disabled = false; });
        mode.innerHTML = svg(hand);
        status.textContent = (en ? 'Your turn. ' : 'Twoja kolej. ') + sequence.map(name).join(', ');
        return;
      }
      const index = sequence[i];
      buttons[index].classList.add('hx-lit');
      slots[i].classList.add('hx-watching');
      good([pitches[index]]);
      timer = setTimeout(() => {
        clearGlow();
        timer = setTimeout(() => show(i + 1), 230);
      }, 690);
    }

    function replay(delay) {
      clearTimeout(timer);
      clearGlow();
      step = 0;
      slots.forEach(slot => slot.replaceChildren());
      field.dataset.playing = 'true';
      buttons.forEach(button => { button.disabled = true; });
      mode.innerHTML = svg(watch);
      status.textContent = en ? 'Watch the fireflies' : 'Obserwuj świetliki';
      timer = setTimeout(() => show(0), delay);
    }

    buttons.forEach((button, i) => {
      button.onclick = () => {
        if (field.dataset.playing === 'true' || step === sequence.length) return;
        clearTimeout(timer);
        clearGlow();
        const next = echo(sequence, step, i);
        if (next === step) {
          retry(button);
          status.textContent = en ? 'Try another firefly' : 'Spróbuj z innym świetlikiem';
          return;
        }
        button.classList.add('hx-lit');
        slots[step].innerHTML = svg(dot(0, 0, 99, bugColors[i]) + at(0, 0, signs[i], 3));
        step = next;
        status.textContent = en ? `${step} of ${sequence.length}` : `${step} z ${sequence.length}`;
        if (step === sequence.length) return win();
        good([pitches[i]]);
        timer = setTimeout(clearGlow, 340);
      };
    });
    field.querySelector('.hx-replay').onclick = () => replay(350);
    replay(1100);
    return () => clearTimeout(timer);
  }

  function preview(game) {
    if (game === 3) {
      const tile = box(-55, -59, 110, 118, '#ffdc89', 15) + at(0, 8, face(0), .78);
      return svg(at(-34, -22, tile, .93, -15) + at(35, 29, tile, .93, 13));
    }
    if (game === 4) {
      return svg(dot(0, 0, 94, '#28376d') + at(-60, -48, spark, .56)
        + at(59, -42, spark, .78) + at(0, 0, bug(0), .84));
    }
    return svg(at(-5, 0, portrait([1, 0, 1, 0]), .87) + at(39, 38, glass, .68));
  }

  function start(options) {
    return [playPairs, playLights, playDetective][options.game - 3](options);
  }

  return { start, preview, deck, flip, lights, echo, detective };
})();

if (typeof module !== 'undefined') module.exports = HopLogicExtra;
