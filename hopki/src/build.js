// Pick a piece, a bead or the next picture. The bright dotted outline marks the next space.
const HopBuild = (() => {
  const colors = {
    red: '#f34a36', gold: '#ffbf0b', teal: '#008a86', blue: '#4bb7ed', purple: '#ae72cf', pink: '#fa7590',
  };
  const names = {
    pl: {
      red: 'czerwień', gold: 'żółć', teal: 'turkus', blue: 'błękit', purple: 'fiolet', pink: 'róż',
      roof: 'trójkąt', box: 'kwadrat', gate: 'brama', ball: 'koło', star: 'gwiazdka',
      heart: 'serce', flower: 'kwiat', drop: 'kropla',
    },
    en: {
      red: 'red', gold: 'yellow', teal: 'teal', blue: 'blue', purple: 'purple', pink: 'pink',
      roof: 'triangle', box: 'square', gate: 'arch', ball: 'circle', star: 'star',
      heart: 'heart', flower: 'flower', drop: 'drop',
    },
  };
  const stories = [
    {
      draw: plant, bg: '#b2e5fc',
      pl: ['Nasionko', 'Kiełek', 'Roślina z liśćmi', 'Pączek', 'Kwiat'],
      en: ['Seed', 'Sprout', 'Plant with leaves', 'Bud', 'Flower'],
    },
    {
      draw: snowman, bg: '#89cdf3',
      pl: ['Śnieg', 'Jedna kula', 'Dwie kule', 'Trzy kule', 'Bałwan w czapce'],
      en: ['Snow', 'One snowball', 'Two snowballs', 'Three snowballs', 'Snowman wearing a hat'],
    },
    {
      draw: hatch, bg: '#a8e7d4',
      pl: ['Całe jajko', 'Małe pęknięcie', 'Pęknięcie przez całe jajko', 'Pisklę w skorupce', 'Pisklę poza skorupką'],
      en: ['Whole egg', 'Tiny crack', 'Crack across the egg', 'Chick in the shell', 'Chick out of the shell'],
    },
    {
      draw: iceCream, bg: '#d2bcf0',
      pl: ['Pusty wafelek', 'Jedna gałka', 'Dwie gałki', 'Lody z bitą śmietaną', 'Lody z wisienką'],
      en: ['Empty cone', 'One scoop', 'Two scoops', 'Ice cream with whipped cream', 'Ice cream with a cherry'],
    },
    {
      draw: sailboat, bg: '#a6e3fc',
      pl: ['Kadłub łódki', 'Łódka z masztem', 'Jeden żagiel', 'Dwa żagle', 'Żaglówka z flagą'],
      en: ['Boat hull', 'Boat with a mast', 'One sail', 'Two sails', 'Sailboat with a flag'],
    },
    {
      draw: cookie, bg: '#b9ebd9',
      pl: ['Całe ciastko', 'Pierwszy kęs', 'Pół ciastka', 'Ostatni kawałek', 'Same okruszki'],
      en: ['Whole cookie', 'First bite', 'Half a cookie', 'Last piece', 'Only crumbs'],
    },
    {
      draw: butterfly, bg: '#c4f1ef',
      pl: ['Jajeczka na liściu', 'Mała gąsienica', 'Duża gąsienica', 'Poczwarka', 'Motyl'],
      en: ['Eggs on a leaf', 'Little caterpillar', 'Big caterpillar', 'Chrysalis', 'Butterfly'],
    },
    {
      draw: cottage, bg: '#abdffc',
      pl: ['Fundament', 'Ściany', 'Dom z dachem', 'Dom z drzwiami i oknami', 'Dom z ogródkiem'],
      en: ['Foundation', 'Walls', 'House with a roof', 'House with a door and windows', 'House with a garden'],
    },
    {
      draw: rocket, bg: '#94d8fc',
      pl: ['Rakieta przed startem', 'Zapłon silnika', 'Start rakiety', 'Lot w chmurach', 'Rakieta w kosmosie'],
      en: ['Rocket on the launch pad', 'Engine starting', 'Lift off', 'Flying through clouds', 'Rocket in space'],
    },
    {
      draw: kitten, bg: '#b99ee2',
      pl: ['Czysta kartka', 'Kontur głowy kota', 'Pomalowana głowa', 'Kot z oczami i noskiem', 'Kot z wąsami i muszką'],
      en: ['Blank paper', 'Outline of a cat', 'Painted head', 'Cat with eyes and a nose', 'Cat with whiskers and a bow tie'],
    },
    {
      draw: fishbowl, bg: '#f9c5d3',
      pl: ['Puste akwarium', 'Kamyki na dnie', 'Rośliny w akwarium', 'Akwarium z wodą', 'Rybka w akwarium'],
      en: ['Empty fishbowl', 'Pebbles on the bottom', 'Plants in the bowl', 'Bowl filled with water', 'Fish in the bowl'],
    },
    {
      draw: train, bg: '#fee8ae',
      pl: ['Tory', 'Koła na torach', 'Lokomotywa bez kabiny', 'Kabina maszynisty', 'Lokomotywa z kominem'],
      en: ['Tracks', 'Wheels on the tracks', 'Engine without a cab', 'Train cab', 'Engine with a smokestack'],
    },
  ];

  function rotate(list, n) {
    const split = n % list.length;
    return list.slice(split).concat(list.slice(0, split));
  }

  // Keep the choices stable on a retry while varying their positions between rounds.
  function shuffled(items, seed) {
    const result = items.slice();
    let state = Math.imul(seed + 1, 0x9e3779b9);
    state ^= state >>> 16;
    for (let i = result.length - 1; i > 0; i--) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      const j = Math.floor(state / 4294967296 * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  function blockTray(id, level, seed) {
    const [shape, color] = id.split('-');
    if (!level) return shuffled([id, 'ball-purple', shape === 'box' ? 'roof-red' : 'box-blue'], seed);
    const others = shuffled(Object.keys(colors).filter(c => c !== color), seed + 5);
    const second = shuffled(['roof', 'box', 'gate'].filter(s => s !== shape), seed + 7)[0];
    // Both shapes come in both colors.
    const options = [id, shape + '-' + others[0], second + '-' + color, second + '-' + others[0]];
    return shuffled(options, seed);
  }

  // Side towers are bare, short or tall. The middle sits above the arch.
  const castles = [
    [2, 'tower', 2], [1, 'hall', 1], [2, 'twins', 1], [1, 'roof', 2],
    [0, 'twins', 0], [1, 'tower', 1], [0, 'hall', 2], [2, 'hall', 0],
    [1, 'twins', 2], [2, 'roof', 2], [2, 'tower', 1], [1, 'tower', 2],
  ];

  // Blocks in construction order. The last blocks are left out for the child to add.
  function castle(level, round) {
    const board = round % castles.length;
    const [left, middle, right] = level === 0 && board === 0 ? [0, 'tower', 0] : castles[board];
    const [main, door, wall, accent] = rotate(['red', 'gold', 'teal', 'blue', 'purple'], board);
    const blocks = [];
    function add(shape, color, x, y, w, h = w) {
      blocks.push({ id: shape + '-' + color, x, y, w, h });
    }
    add('gate', door, 100, 180, 200, 140);
    add('box', main, 12, 232, 88);
    add('box', main, 300, 232, 88);
    if (left === 2) add('box', wall, 12, 144, 88);
    if (right === 2) add('box', level === 2 ? accent : wall, 300, 144, 88);
    if (left) add('roof', accent, 0, 244 - 88 * left, 100, 76);
    if (right) add('roof', level === 2 ? wall : accent, 300, 244 - 88 * right, 100, 76);
    if (middle === 'twins' || middle === 'hall') {
      add('box', accent, 104, 84, 96);
      add('box', level === 2 ? wall : accent, 200, 84, 96);
      if (middle === 'twins') {
        add('roof', main, 100, 2, 100, 82);
        add('roof', level === 2 ? accent : main, 200, 2, 100, 82);
      } else add('roof', main, 100, 2, 200, 82);
    } else if (middle === 'roof') {
      add('roof', main, 100, 60, 200, 120);
    } else {
      add('box', wall, 155, 90, 90);
      add('roof', main, 129, 2, 142, 88);
    }
    // Occasionally leave a side tower or the gate out of the easiest model.
    if (!level && board % 3) blocks.push(...blocks.splice(board % 3 === 1 ? 1 : 0, 1));
    const answer = blocks.slice(-[1, 3, 5][level]).map(b => b.id);
    if (level === 2) {
      // Offer every shape in all three colors throughout the round.
      const pool = [main, wall, accent].flatMap(color => ['box-' + color, 'roof-' + color]);
      const tray = shuffled(pool, round);
      return { blocks, answer, trays: answer.map(() => tray) };
    }
    const trays = answer.map((id, i) => blockTray(id, level, round * 5 + i));
    return { blocks, answer, trays };
  }

  const beadPairs = [
    ['heart', 'star'], ['ball', 'flower'], ['box', 'drop'], ['star', 'ball'],
    ['flower', 'box'], ['drop', 'heart'], ['box', 'star'], ['heart', 'ball'],
    ['flower', 'drop'], ['ball', 'box'], ['star', 'drop'], ['heart', 'flower'],
  ];

  function pattern(level, round) {
    const board = round % beadPairs.length;
    const [a, b] = beadPairs[board];
    const c = beadPairs[(board + 1) % beadPairs.length].find(shape => shape !== a && shape !== b);
    const [x, y, z] = rotate(['red', 'gold', 'teal', 'pink', 'blue', 'purple'], board);
    const pool = [a + '-' + x, b + '-' + y, c + '-' + z];
    if (level === 1) pool.push(a + '-' + y);
    if (level === 2) pool.splice(2, 0, a + '-' + y, b + '-' + x);

    // The string stays three rows long on a phone. Stagger the gaps so the
    // child follows the rhythm instead of duplicating the previous row.
    const rhythms = [
      ['AB'],
      ['ABC', 'AAB', 'ABB', 'ABA'],
      ['ABC', 'ABAC', 'ABCB', 'AABC', 'ABCD', 'ABCA'],
    ][level];
    const rule = rhythms[board % rhythms.length];
    const holes = [
      board % 2 ? [3, 4] : [4, 5],
      rule === 'AAB' ? [5, 6, 7] : [4, 6, 8],
      rule.length === 3 ? [8, 9, 10, 11] : [6, 8, 9, 11],
    ][level];
    const sequence = Array.from({ length: 3 * holes.length }, (_, i) =>
      pool['ABCD'.indexOf(rule[i % rule.length])]);
    const answer = holes.map(i => sequence[i]);
    const tray = shuffled(pool, round);
    return { sequence, holes, answer, trays: answer.map(() => tray) };
  }

  function story(level, round) {
    // On medium, vary which intermediate event is left out when a story returns.
    const skip = 1 + (round + Math.floor(round / stories.length)) % 3;
    const frames = [0, 1, 2, 3, 4];
    const answer = [[0, 2, 4], frames.filter(i => i !== skip), frames][level];

    // At most one frame may already be in place. From four cards on, avoid
    // simply shifting or reversing the story. On hard, break up ordered pairs too.
    function tooSimple(tray) {
      const order = tray.map(id => answer.indexOf(id));
      if (order.filter((position, i) => position === i).length > 1) return true;
      if (level === 0) return false;
      const n = order.length;
      if ([1, -1].some(step => order.every((p, i) => p === (order[0] + i * step + n) % n))) return true;
      return level === 2 && order.some((p, i) => i > 0 && p === order[i - 1] + 1);
    }

    let seed = round * 31;
    let tray = shuffled(answer, seed++);
    while (tooSimple(tray)) tray = shuffled(answer, seed++);
    return { scene: round % stories.length, answer, trays: answer.map(() => tray) };
  }

  function create(game, level, round) {
    return [castle, pattern, story][game](level, round);
  }

  // Only a completed hard board is checked. Keep each confirmed placement
  // and return misplaced story cards to their original spaces in the tray.
  function attempt(task, level) {
    const { answer, trays } = task;
    const picks = answer.map(() => null);
    const locked = new Set();
    const wrong = new Set();
    let active = 0;
    const used = id => task.scene !== undefined && picks.includes(id);
    const editable = i => level === 2 && picks[i] != null && !locked.has(i);

    function edit(i) {
      if (!editable(i)) return false;
      picks[i] = null;
      active = i;
      return true;
    }

    function choose(id) {
      if (active < 0 || !trays[active].includes(id) || used(id)) return 'reject';
      if (level !== 2 && id !== answer[active]) return 'reject';
      picks[active] = id;
      wrong.delete(active);
      active = picks.indexOf(null);
      if (active !== -1) return 'placed';
      for (let i = 0; i < answer.length; ++i) {
        if (picks[i] === answer[i]) locked.add(i);
        else {
          picks[i] = null;
          wrong.add(i);
        }
      }
      active = picks.indexOf(null);
      return active === -1 ? 'win' : 'retry';
    }

    return { picks, wrong, used, editable, edit, choose, get active() { return active; } };
  }

  const svg = (view, body, interactive = false) =>
    `<svg viewBox="${view}" ${interactive ? '' : 'aria-hidden="true"'}>${body}</svg>`;
  const circle = (x, y, r, color) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
  const face = (x, y, scale = 1) => `<g transform="translate(${x} ${y}) scale(${scale})">
    ${circle(-20, 6, 6, '#ff8170')}${circle(20, 6, 6, '#ff8170')}
    ${circle(-13, -3, 3.6, '#193838')}${circle(13, -3, 3.6, '#193838')}
    <path d="M-5 3Q0 10 5 3" fill="none" stroke="#193838" stroke-width="3.5" stroke-linecap="round"/>
  </g>`;

  const shapes = {
    roof: 'M6 100Q-4 100 2 89L46 4Q50 -3 54 4L98 89Q104 100 94 100Z',
    box: 'M8 0H92Q100 0 100 8V92Q100 100 92 100H8Q0 100 0 92V8Q0 0 8 0Z',
    gate: 'M5 0H95Q100 0 100 7V94Q100 100 96 100H71Q68 100 68 96V64C68 28 32 28 32 64V96Q32 100 29 100H4Q0 100 0 94V7Q0 0 5 0Z',
    ball: 'M0 50a50 50 0 1 1 100 0a50 50 0 1 1 -100 0',
    drop: 'M46 3Q50 -2 54 3Q93 46 92 62C92 113 8 113 8 62Q7 46 46 3Z',
    heart: 'M50 95Q-6 55 1 27C8 -2 39 5 50 23C61 5 92 -2 99 27Q106 55 50 95Z',
    star: 'M44 7Q50 -5 56 7L69 31L94 35Q106 37 97 46L78 65L82 89Q84 102 73 96L50 84L27 96Q16 102 18 89L22 65L3 46Q-6 37 6 35L31 31Z',
    flower: 'M32 20C32 -7 68 -7 68 20C92 5 112 39 86 50C112 61 92 95 68 80C68 107 32 107 32 80C8 95 -12 61 14 50C-12 39 8 5 32 20Z',
  };

  function piece(id, x, y, width, height, state = 'placed', bead = false) {
    const [shape, color] = id.split('-');
    const path = shapes[shape];
    const outline = state === 'target' ? '#ce2757' : '#f298ad';
    const art = state === 'placed'
      ? `<path d="${path}" fill="#693b35" opacity=".23" transform="translate(0 2)"/>
         <path d="${path}" fill="${colors[color]}"/>${bead ? face(50, 51, .87) : ''}`
      : `<path d="${path}" fill="#fff5ee" fill-opacity=".26" stroke="${outline}" stroke-width="4" stroke-linecap="round" stroke-dasharray="7 7"/>`;
    return `<g transform="translate(${x} ${y}) scale(${width / 100} ${height / 100})" class="bl-${state}">${art}</g>`;
  }

  function itemLabel(id, language) {
    const words = names[language];
    const [shape, color] = id.split('-');
    return language === 'en' ? words[color] + ' ' + words[shape] : words[shape] + ', ' + words[color];
  }

  function editAttrs(i, label, language) {
    const change = language === 'en' ? 'Change' : 'Zmień';
    return `data-edit="${i}" aria-label="${change} ${i + 1}, ${label}"`;
  }

  function model(task, state, language) {
    const first = task.blocks.length - task.answer.length;
    const blocks = task.blocks.map(({ id, x, y, w, h }, index) => {
      const i = index - first;
      if (!state || i < 0) return piece(id, x, y, w, h);
      const selected = state.picks[i];
      if (selected === null) {
        const outline = piece(id, x, y, w, h, i === state.active ? 'target' : 'later');
        if (!state.wrong.has(i)) return outline;
        return `<g class="bl-wrong">${outline}<g transform="translate(${x + w / 2} ${y + h * .65})">
          ${circle(0, 0, 15, '#cf2951')}<path d="M-5 -5L5 5M5 -5L-5 5" stroke="white" stroke-width="4" stroke-linecap="round"/>
          </g></g>`;
      }
      const art = piece(selected, x, y, w, h);
      if (!state.editable(i)) return art;
      const attrs = editAttrs(i, itemLabel(selected, language), language);
      return `<g role="button" tabindex="0" ${attrs}>${art}<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="transparent"/></g>`;
    });
    return svg('-6 -6 412 336', blocks.join(''), !!state);
  }

  function blossom(x, y, scale) {
    return `<g transform="translate(${x} ${y}) scale(${scale})">
      ${Array.from({ length: 8 }, (_, i) => `<circle cy="-24" r="13" fill="#fd647c" transform="rotate(${i * 45})"/>`).join('')}
      ${circle(0, 0, 21, '#ffcd27')}${face(0, 0, .66)}</g>`;
  }

  function plant(step) {
    const y = [136, 121, 93, 73, 62][step];
    return `<path d="M0 146Q92 116 180 147V180H0" fill="#bd7745"/>
      ${circle(22, 161, 5, '#a35f37')}${circle(138, 155, 4, '#a35f37')}${circle(62, 169, 3, '#a35f37')}
      ${step === 0 ? '<path d="M70 128Q72 115 111 111Q103 141 87 141Q67 144 70 128" fill="#64341f"/>' :
        `<path d="M90 137V${y}" stroke="#238c51" stroke-width="8" stroke-linecap="round"/>
         <path transform="translate(90 ${Math.max(y + 5, 116)}) scale(${step === 1 ? .57 : 1})"
           d="M0 0Q-48 5 -51 -33Q-9 -38 0 0M0 3Q7 -30 51 -24Q42 11 0 3" fill="#58b641"/>`}
      ${step === 3 ? '<path d="M90 76Q50 46 90 23Q130 46 90 76" fill="#fd647c"/>' : ''}
      ${step === 4 ? blossom(90, y, 1.32) : ''}`;
  }

  function snowman(step) {
    return `<path d="M0 139Q32 124 90 138Q138 149 180 126V180H0" fill="#f3faff"/>
      ${circle(25, 30, 5, '#fff')}${circle(155, 84, 5, '#fff')}${circle(47, 76, 4, '#fff')}${circle(139, 34, 3, '#fff')}
      ${step >= 1 ? circle(90, 125, 44, '#fff') : ''}
      ${step >= 2 ? circle(90, 85, 32, '#fff') : ''}
      ${step >= 3 ? circle(90, 46, 26, '#fff') : ''}
      ${step === 4 ? `<path d="M64 37Q65 5 89 9Q116 10 116 37" fill="#ea4354"/>
        <rect x="58" y="27" width="64" height="13" rx="6" fill="#d12449"/>
        <path d="M66 66L119 66M104 69L120 101" stroke="#ef4951" stroke-width="13" stroke-linecap="round"/>
        ${face(90, 51, .83)}${circle(90, 94, 4, '#224253')}${circle(90, 120, 4, '#224253')}` : ''}`;
  }

  function hatch(step) {
    const crack = 'M36 97L56 80L75 103L97 81L120 100L144 84';
    return `<path d="M0 149Q90 116 180 145V180H0" fill="#8eda76"/>
      ${step < 3 ? `<path d="M90 25C142 25 182 155 90 155C-2 155 38 25 90 25" fill="#fff8d8"/>
         ${step === 0 ? '' : `<path d="${step === 1 ? 'M36 97L56 80L75 103' : crack}" stroke="#955e32" stroke-width="5" fill="none" stroke-linecap="round"/>`}` :
        `<g stroke="#ef7330" stroke-width="10" stroke-linecap="round"><path d="M77 128L71 155H61M103 128L109 155H119"/></g>
         ${circle(90, 88, 59, '#ffd12c')}<path fill="#ffc21f" d="M85 42Q54 0 88 17Q119 0 103 38"/>
         <path fill="#ffb420" d="M43 83Q6 87 22 128Q53 122 43 83M137 83Q174 87 158 128Q127 122 137 83"/>
         ${face(90, 66, 1.43)}<path d="M77 71L90 63L103 71L90 83Z" fill="#f8762c"/>
         ${step === 3 ? `<path d="${crack}Q155 157 90 157Q34 156 36 97" fill="#fff8d8"/>` : ''}`}`;
  }

  function iceCream(step) {
    return `<path d="M48 91H132L94 167Q90 174 86 167" fill="#e3934c"/>
      <path d="M57 99L102 142M82 97L113 127M123 99L78 142M98 97L67 127" fill="none" stroke="#ffbf70" stroke-width="6"/>
      ${step >= 1 ? circle(90, 80, 39, '#fe7289') : ''}
      ${step >= 2 ? circle(90, 51, 32, '#83cfbc') : ''}
      ${step >= 3 ? '<path d="M61 47C52 29 83 32 81 13C109 21 133 36 114 47C101 55 94 43 93 47Q80 57 77 47Q69 52 61 47" fill="#fff"/>' : ''}
      ${step === 4 ? `<path d="M100 23Q107 9 119 6" fill="none" stroke="#2e8350" stroke-width="5"/>${circle(99, 24, 12, '#ed2444')}` : ''}
      <rect x="44" y="91" width="92" height="16" rx="7" fill="#ffb65c"/>`;
  }

  const rect = (x, y, w, h, r, color) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${color}"/>`;

  function sailboat(step) {
    return `${circle(26, 35, 18, '#ffd049')}
      ${step >= 1 ? rect(83, 17, 8, 118, 4, '#885132') : ''}
      ${step >= 2 ? '<path d="M96 35Q138 62 151 107H96Z" fill="#ff6341"/>' : ''}
      ${step >= 3 ? '<path d="M78 40L28 107H78Z" fill="#fffdf3"/>' : ''}
      ${step === 4 ? '<path d="M87 13L135 21L87 32Z" fill="#e32962"/>' : ''}
      <path d="M13 113H167Q155 157 93 157Q30 157 13 113" fill="#086480"/>
      ${[54, 90, 126].map(x => circle(x, 129, 8, '#b7e9ef')).join('')}
      <path d="M0 148Q22 130 45 148T90 148T135 148T180 148V180H0" fill="#1eafd0"/>
      <path d="M0 168Q22 150 45 168T90 168T135 168T180 168V180H0" fill="#038ab0"/>`;
  }

  function cookie(step) {
    const edges = [
      'M90 28a62 62 0 1 0 0 124a62 62 0 1 0 0 -124',
      'M137 130A62 62 0 1 1 137 50Q118 55 123 75Q98 90 123 104Q114 123 137 130',
      'M90 152A62 62 0 0 1 90 28Q63 43 84 62Q60 76 81 93Q60 110 86 119Q69 137 90 152',
      'M51 138A62 62 0 0 1 51 42Q38 60 59 75Q38 91 56 105Q41 119 51 138',
    ];
    const chips = [[40, 100, 4], [62, 63, 7], [58, 119, 6], [91, 48, 7], [93, 93, 9], [104, 132, 7], [134, 83, 6]];
    const crumbs = [[134, 90], [126, 117], [102, 62], [94, 103], [72, 81], [68, 129], [49, 96], [56, 55]];
    return `${circle(90, 90, 82, '#fdfbf1')}${circle(90, 90, 69, '#e1edf0')}
      ${step < 4 ? `<path d="${edges[step]}Z" fill="#efa94f" stroke="#cd752f" stroke-width="4"/>` : ''}
      ${chips.slice(0, [7, 6, 3, 1, 0][step]).map(([x, y, r]) => circle(x, y, r, '#733b31')).join('')}
      ${crumbs.slice(0, step * 2).map(([x, y], i) => circle(x, y, 4 + i % 3, i % 3 ? '#e79a3d' : '#8c512f')).join('')}`;
  }

  function butterfly(step) {
    if (step === 4) {
      const wing = `<path fill="#f65a78" d="M0 0C-34 -99 -122 -54 -43 4C-107 60 -27 92 0 16Z"/>
        ${circle(-45, -29, 15, '#ffd44c')}${circle(-35, 36, 12, '#7c4796')}
        <path d="M0 -12Q-2 -48 -18 -54" fill="none" stroke="#3b4144" stroke-width="4"/>${circle(-18, -54, 5, '#3b4144')}`;
      return `<g transform="translate(90 90)">${wing}<g transform="scale(-1 1)">${wing}</g>
        ${rect(-9, -11, 18, 60, 9, '#542f65')}${circle(0, -14, 20, '#ffd64b')}${face(0, -13, .68)}</g>`;
    }
    if (step === 3) return `<path d="M-5 47Q102 27 180 38" stroke="#905a30" stroke-width="12" fill="none"/>
      <path d="M22 40Q34 -2 73 12Q58 47 22 40" fill="#50a04a"/>
      <path d="M90 34C74 63 21 112 90 157C154 121 112 62 90 34" fill="#89c637"/>
      <path d="M68 79Q88 105 111 79M64 108Q90 135 114 108" fill="none" stroke="#409537" stroke-width="9"/>`;
    const leaf = '<path d="M-5 131Q38 88 165 118Q106 198 -5 131" fill="#46a862"/>';
    if (step === 0) return leaf + [[70, 102], [93, 101], [116, 102], [82, 81], [105, 80]]
      .map(([x, y]) => circle(x, y, 11, '#fff0a1')).join('');
    const small = step === 1;
    return leaf + `<g transform="translate(${small ? '39 61' : '0 0'}) scale(${small ? .47 : 1})">
      ${[31, 57, 83, 109].map((x, i) => circle(x, [103, 86, 88, 102][i], 21, i % 2 ? '#6dba36' : '#aad036')).join('')}
      <path d="M124 66L113 42M142 62L152 42" stroke="#305248" stroke-width="5" stroke-linecap="round"/>
      ${circle(133, 87, 30, '#ffc835')}${face(133, 87, .92)}</g>`;
  }

  function cottage(step) {
    return `${circle(30, 30, 18, '#ffd966')}${rect(0, 137, 180, 43, 0, '#8cd276')}
      ${rect(23, 137, 134, 14, 6, '#765244')}
      ${step >= 1 ? rect(32, 71, 116, 67, 2, '#ffc64c') : ''}
      ${step >= 2 ? '<path d="M14 77L90 13L166 77Z" fill="#ed5449"/>' : ''}
      ${step >= 3 ? rect(48, 91, 39, 47, 4, '#116f7c') + circle(76, 116, 4, '#ffe577') +
        rect(101, 88, 35, 35, 5, '#fff') + rect(106, 93, 25, 25, 3, '#56c5ec') : ''}
      ${step === 4 ? `<path d="M48 151H87L112 180H25Z" fill="#fde0a3"/>
        ${circle(15, 144, 23, '#358948')}${circle(156, 142, 25, '#358948')}
        ${blossom(21, 129, .43)}${blossom(152, 144, .48)}` : ''}`;
  }

  function rocket(step) {
    const sky = ['#a7e8ff', '#a7e8ff', '#68cbfa', '#4b98e8', '#393978'][step];
    const space = step === 4;
    const ship = `<path d="M-20 1Q-44 20 -41 49L-10 33M20 1Q44 20 41 49L10 33" fill="#ed4252"/>
      ${step > 0 ? '<path d="M-15 33Q-23 51 0 77Q23 51 15 33" fill="#ff7c26"/><path d="M-8 35L0 61L8 35" fill="#ffeb50"/>' : ''}
      <path d="M0 -62Q-35 -37 -21 38H21Q35 -37 0 -62" fill="#fffaf4"/>
      <path d="M0 -62Q-15 -51 -20 -30H20Q15 -51 0 -62" fill="#ee384e"/>
      ${circle(0, -6, 16, '#175b86')}${circle(0, -6, 10, '#51d1ea')}
      ${rect(-22, 32, 44, 9, 3, '#19516d')}`;
    return rect(0, 0, 180, 180, 0, sky) +
      (step < 3 ? rect(0, 148, 180, 32, 0, '#82c75b') + rect(29, 139, 122, 18, 5, '#495e77') : '') +
      (space ? circle(40, 37, 23, '#ffe078') + circle(34, 30, 7, '#ecb750') +
        [[37, 96], [104, 22], [146, 117], [115, 156], [28, 149]].map(([x, y]) =>
          `<path transform="translate(${x} ${y})" d="M0 -8L3 -2L8 0L2 3L0 8L-2 2L-8 0L-2 -2Z" fill="#fff"/>`).join('')
        : circle(4, 79, 24, '#fff') + circle(22, 85, 18, '#fff') + circle(163, 45, 16, '#fff') + circle(181, 39, 22, '#fff')) +
      `<g transform="translate(90 ${[90, 90, 63, 75, 86][step]}) rotate(${space ? 38 : 0}) scale(.89)">${ship}</g>` +
      (step === 1 || step === 3 ? [35, 52, 128, 145].map((x, i) =>
        circle(x, step === 1 ? 139 : 173, (step === 1 ? 16 : 36) + i, '#fff')).join('') : '');
  }

  function kitten(step) {
    return rect(18, 14, 144, 153, 7, '#fff9e9') + rect(66, 6, 48, 16, 2, '#ffd24a') +
      (step > 0 ? `<path d="M39 92L43 44L71 63Q90 57 109 63L137 44L141 92C153 151 27 151 39 92Z"
        fill="${step > 1 ? '#ffae34' : 'none'}" stroke="#74462c" stroke-width="5" stroke-linejoin="round"/>` : '') +
      (step >= 3 ? circle(65, 92, 6, '#322838') + circle(115, 92, 6, '#322838') +
        '<path d="M81 98H99L90 108Z" fill="#b64548"/>' : '') +
      (step === 4 ? `<path d="M57 105L29 98M56 113L28 119M123 105L151 98M124 113L152 119" stroke="#573727" stroke-width="4" stroke-linecap="round"/>
        <path d="M90 144L65 133V156L90 144L115 133V156Z" fill="#e73963"/>${circle(90, 144, 8, '#ba254b')}` : '');
  }

  function fishbowl(step) {
    const plants = '<path d="M60 143Q37 116 49 83Q61 92 60 121Q61 95 81 91Q78 126 60 143M126 140Q105 126 114 103Q127 111 126 125Q129 91 149 96Q143 124 126 140" fill="#10945b"/>';
    return `<path d="M54 33C-10 83 21 139 51 154H129C159 139 190 83 126 33Z" fill="#fffcf6"/>
      ${step >= 3 ? '<path d="M38 60Q64 51 89 60T142 60Q180 113 128 153H52Q0 113 38 60" fill="#60d5f3"/>' : ''}
      ${step >= 2 ? plants : ''}
      ${step >= 1 ? [55, 78, 101, 124].map((x, i) => circle(x, 142, 13, ['#615688', '#fbac44', '#a86744', '#736590'][i])).join('') : ''}
      ${step === 4 ? `<path d="M111 90L142 69V111Z" fill="#f95833"/>${circle(91, 90, 28, '#ff9427')}
        ${circle(79, 85, 5, '#322d34')}${circle(52, 79, 6, '#fff')}${circle(66, 64, 4, '#fff')}` : ''}
      <path d="M54 33C-10 83 21 139 51 154H129C159 139 190 83 126 33" fill="none" stroke="#317899" stroke-width="6"/>
      ${rect(38, 22, 104, 15, 7, '#317899')}`;
  }

  function train(step) {
    return `${[12, 46, 80, 114, 148].map(x => rect(x, 136, 20, 23, 3, '#a35f48')).join('')}
      ${rect(0, 136, 180, 8, 0, '#594259')}
      ${step >= 1 ? rect(14, 100, 152, 16, 5, '#ef4f35') + [41, 90, 139].map(x =>
        circle(x, 117, 20, '#244963') + circle(x, 117, 10, '#ffcc3e')).join('') : ''}
      ${step >= 2 ? rect(23, 63, 132, 39, 11, '#139a8c') + rect(116, 63, 11, 39, 3, '#056671') : ''}
      ${step >= 3 ? rect(26, 39, 62, 63, 3, '#157abb') + rect(39, 47, 33, 30, 6, '#cbf6fb') +
        rect(18, 30, 78, 14, 6, '#e84e40') : ''}
      ${step === 4 ? rect(118, 37, 25, 27, 4, '#274d67') + rect(110, 30, 41, 11, 4, '#ef4d30') +
        circle(129, 19, 7, '#fff') + circle(111, 12, 11, '#fff') + circle(87, 7, 13, '#fff') : ''}`;
  }

  function storyCard(scene, step, language) {
    const { draw, bg, [language]: labels } = stories[scene];
    return { label: labels[step], art: svg('0 0 180 180', rect(0, 0, 180, 180, 0, bg) + draw(step)) };
  }

  function preview(game) {
    if (game === 0) return model(castle(1, 0));
    if (game === 1) {
      return svg('0 0 300 260', `<path d="M20 41Q150 340 280 41" fill="none" stroke="#995845" stroke-width="7"/>
        ${piece('heart-red', 1, 39, 93, 93, 'placed', true)}${piece('star-gold', 79, 111, 130, 130, 'placed', true)}
        ${piece('heart-red', 206, 39, 93, 93, 'placed', true)}`);
    }
    return svg('0 0 300 260', `<rect x="43" y="33" width="196" height="196" rx="18" fill="#fac24b" transform="rotate(-13 145 125)"/>
      <rect x="59" y="36" width="199" height="199" rx="18" fill="#70c8ee" transform="rotate(10 150 140)"/>
      <g transform="translate(59 40)"><rect width="180" height="180" rx="15" fill="#abebda"/>${plant(4)}</g>`);
  }

  function blockBoard(task, state, language) {
    return `<div class="bl-castle"><div class="bl-reference">${model(task)}</div>
      <div class="bl-model">${model(task, state, language)}</div></div>`;
  }

  function slotClass(state, i) {
    return (state.active === i ? ' bl-target' : '') + (state.wrong.has(i) ? ' bl-wrong' : '');
  }

  function patternBoard(task, state, language) {
    const bead = id => svg('-6 -6 112 112', piece(id, 0, 0, 100, 100, 'placed', true));
    return `<div class="bl-pattern" style="--len:${task.holes.length}">` +
      task.sequence.map((id, i) => {
        const pos = task.holes.indexOf(i);
        const selected = pos < 0 ? id : state.picks[pos];
        if (state.editable(pos)) {
          const attrs = editAttrs(pos, itemLabel(selected, language), language);
          return `<button class="bl-bead" ${attrs}>${bead(selected)}</button>`;
        }
        return `<div class="bl-bead">${selected ? bead(selected) :
          `<span class="bl-hole${slotClass(state, pos)}">${pos === state.active ? '?' : ''}</span>`}</div>`;
      }).join('') + '</div>';
  }

  function storyBoard(task, state, language) {
    return '<div class="bl-strip">' + state.picks.map((frame, i) => {
      if (frame === null) return `<div class="bl-frame${slotClass(state, i)}">${i + 1}</div>`;
      const { art, label } = storyCard(task.scene, frame, language);
      if (!state.editable(i)) return `<div class="bl-frame">${art}</div>`;
      const attrs = editAttrs(i, label, language);
      return `<button class="bl-frame" ${attrs}>${art}</button>`;
    }).join('') + '</div>';
  }

  function options(game, task, state, language) {
    return task.trays[state.active].map((id, index) => {
      let label, art;
      if (game === 2) {
        ({ label, art } = storyCard(task.scene, id, language));
      } else {
        const [shape] = id.split('-');
        label = itemLabel(id, language);
        const w = game === 1 ? 100 : { gate: 143, roof: 161 }[shape] || 100;
        art = svg(`-5 -5 ${w + 10} 110`, piece(id, 0, 0, w, 100, 'placed', game === 1));
      }
      return `<button class="bl-choice" aria-label="${label}" data-index="${index}" ${state.used(id) ? 'disabled' : ''}>${art}</button>`;
    }).join('');
  }

  function drag(button, choose) {
    let dragged = false;
    button.onpointerdown = event => {
      if (!event.isPrimary || event.button !== 0) return;
      dragged = false;
      button.setPointerCapture(event.pointerId);
      const rect = button.getBoundingClientRect();
      let ghost;
      button.onpointermove = move => {
        if (move.pointerId !== event.pointerId) return;
        if (!ghost && Math.hypot(event.clientX - move.clientX, event.clientY - move.clientY) > 9) {
          ghost = button.querySelector('svg').cloneNode(true);
          ghost.classList.add('bl-ghost');
          ghost.style.width = rect.width + 'px';
          ghost.style.height = rect.height + 'px';
          button.append(ghost);
        }
        if (ghost) {
          ghost.style.left = move.clientX + 'px';
          ghost.style.top = move.clientY + 'px';
        }
      };
      button.onpointerup = up => {
        if (up.pointerId !== event.pointerId || !ghost) return;
        // A swipe on a touchscreen often ends without generating a click.
        dragged = true;
        choose(button);
      };
      button.onlostpointercapture = () => {
        ghost?.remove();
        button.onpointermove = null;
        button.onpointerup = null;
      };
    };
    button.onclick = event => {
      if (!dragged || event.detail === 0) choose(button);
    };
  }

  function start({ stage, game, level, round, win, good, retry, language = 'pl' }) {
    const task = create(game, level, round);
    const state = attempt(task, level);

    function choose(button) {
      const option = Number(button.dataset.index);
      const result = state.choose(task.trays[state.active][option]);
      if (result === 'reject') return retry(button);
      render(button.matches(':focus-visible'));
      if (result === 'win') return win();
      if (result === 'retry') retry(stage.querySelector('.bl-wrong'));
      else if (level !== 2) good();
    }

    function render(keyboard = false) {
      const board = [blockBoard, patternBoard, storyBoard][game](task, state, language);
      stage.innerHTML = `<div class="bl-game bl-game-${game}" style="--count:${task.trays[0].length}">
        ${board}<div class="bl-tray">${state.active !== -1 ? options(game, task, state, language) : ''}</div>
      </div>`;
      for (const button of stage.querySelectorAll('.bl-choice')) drag(button, choose);
      for (const slot of stage.querySelectorAll('[data-edit]')) {
        slot.onclick = () => {
          if (state.edit(Number(slot.dataset.edit))) render(slot.matches(':focus-visible'));
        };
        if (slot.getAttribute('role') === 'button') {
          slot.onkeydown = event => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              slot.onclick();
            }
          };
        }
      }
      if (keyboard) stage.querySelector('.bl-choice:not(:disabled)')?.focus();
    }
    render();
  }

  return { start, preview, create, attempt, storyCard };
})();

if (typeof module !== 'undefined') module.exports = HopBuild;
