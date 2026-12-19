// Pick a piece, a bead or the next picture. The bright dotted outline marks the next space.
const HopBuild = (() => {
  const colors = {
    red: '#f34a36', gold: '#ffbf0b', teal: '#008a86', blue: '#4bb7ed', purple: '#ae72cf', pink: '#fa7590',
  };
  const names = {
    pl: {
      red: 'czerwień', gold: 'żółć', teal: 'turkus', blue: 'błękit', purple: 'fiolet', pink: 'róż',
      roof: 'trójkąt', box: 'kwadrat', gate: 'brama', ball: 'koło', star: 'gwiazdka',
      heart: 'serce', flower: 'kwiat',
    },
    en: {
      red: 'red', gold: 'yellow', teal: 'teal', blue: 'blue', purple: 'purple', pink: 'pink',
      roof: 'triangle', box: 'square', gate: 'arch', ball: 'circle', star: 'star',
      heart: 'heart', flower: 'flower',
    },
  };
  const stories = [
    {
      pl: ['Nasionko', 'Kiełek', 'Roślina z liśćmi', 'Pączek', 'Kwiat'],
      en: ['Seed', 'Sprout', 'Plant with leaves', 'Bud', 'Flower'],
    },
    {
      pl: ['Śnieg', 'Jedna kula', 'Dwie kule', 'Trzy kule', 'Bałwan w czapce'],
      en: ['Snow', 'One snowball', 'Two snowballs', 'Three snowballs', 'Snowman wearing a hat'],
    },
    {
      pl: ['Całe jajko', 'Małe pęknięcie', 'Pęknięcie przez całe jajko', 'Pisklę w skorupce', 'Pisklę poza skorupką'],
      en: ['Whole egg', 'Tiny crack', 'Crack across the egg', 'Chick in the shell', 'Chick out of the shell'],
    },
    {
      pl: ['Pusty wafelek', 'Jedna gałka', 'Dwie gałki', 'Lody z bitą śmietaną', 'Lody z wisienką'],
      en: ['Empty cone', 'One scoop', 'Two scoops', 'Ice cream with whipped cream', 'Ice cream with a cherry'],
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
    // Both shapes come in both colors. On hard, a third color also fits the outline.
    const options = [id, shape + '-' + others[0], second + '-' + color, second + '-' + others[0]];
    if (level === 2) options.push(shape + '-' + others[1]);
    return shuffled(options, seed);
  }

  // Blocks in construction order. The last blocks are left out for the child to add.
  function castle(level, round) {
    const [main, door, wall, accent] = rotate(['red', 'gold', 'teal', 'blue', 'purple'], round);
    const blocks = [];
    function add(shape, color, x, y, w, h = w) {
      blocks.push({ id: shape + '-' + color, x, y, w, h });
    }
    const towers = level ? 1 + round % 2 : round % 3;
    add('gate', door, 100, 180, 200, 140);
    add('box', main, 12, 232, 88);
    add('box', main, 300, 232, 88);
    if (towers > 0) {
      add('box', wall, 12, 144, 88);
      add('box', wall, 300, 144, 88);
      add('roof', accent, 1, 68, 110, 76);
      add('roof', level === 2 ? door : accent, 289, 68, 110, 76);
    }
    if (towers === 2) {
      add('box', accent, 104, 84, 96);
      add('box', level === 2 ? wall : accent, 200, 84, 96);
      add('roof', main, 99, 2, 202, 82);
    } else {
      add('box', wall, 155, 90, 90);
      add('roof', main, 129, 2, 142, 88);
    }
    // Occasionally leave a side tower or the gate out of the easiest model.
    if (!level && round % 3) blocks.push(...blocks.splice(round % 3 === 1 ? 3 : 0, 1));
    const answer = blocks.slice(-[1, 3, 5][level]).map(b => b.id);
    const trays = answer.map((id, i) => blockTray(id, level, round * 5 + i));
    return { blocks, answer, trays };
  }

  function pattern(level, round) {
    const [a, b, c] = rotate(['heart', 'star', 'ball', 'flower', 'box'], round);
    const [x, y, z] = rotate(['red', 'gold', 'teal', 'pink', 'blue', 'purple'], round);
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
    const rule = rhythms[round % rhythms.length];
    const holes = [
      [4, 5],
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
    const skip = 1 + round % 3;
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

  function nextStep(task, step, choice) {
    return step < task.answer.length && choice === task.answer[step] ? step + 1 : step;
  }

  const svg = (view, body) => `<svg viewBox="${view}" aria-hidden="true">${body}</svg>`;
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

  function model(task, step) {
    const next = task.blocks.length - task.answer.length + step;
    return svg('-6 -6 412 336', task.blocks.map(({ id, x, y, w, h }, i) =>
      piece(id, x, y, w, h, i < next ? 'placed' : i === next ? 'target' : 'later')
    ).join(''));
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

  function picture(scene, step) {
    const bg = ['#b2e5fc', '#89cdf3', '#a8e7d4', '#d2bcf0'][scene];
    return svg('0 0 180 180', `<rect width="180" height="180" fill="${bg}"/>` +
      [plant, snowman, hatch, iceCream][scene](step));
  }

  function preview(game) {
    if (game === 0) return model(castle(0, 10), 1);
    if (game === 1) {
      return svg('0 0 300 260', `<path d="M20 41Q150 340 280 41" fill="none" stroke="#995845" stroke-width="7"/>
        ${piece('heart-red', 1, 39, 93, 93, 'placed', true)}${piece('star-gold', 79, 111, 130, 130, 'placed', true)}
        ${piece('heart-red', 206, 39, 93, 93, 'placed', true)}`);
    }
    return svg('0 0 300 260', `<rect x="43" y="33" width="196" height="196" rx="18" fill="#fac24b" transform="rotate(-13 145 125)"/>
      <rect x="59" y="36" width="199" height="199" rx="18" fill="#70c8ee" transform="rotate(10 150 140)"/>
      <g transform="translate(59 40)"><rect width="180" height="180" rx="15" fill="#abebda"/>${plant(4)}</g>`);
  }

  function blockBoard(task, step) {
    return `<div class="bl-castle"><div class="bl-reference">${model(task, task.answer.length)}</div>
      <div class="bl-model">${model(task, step)}</div></div>`;
  }

  function patternBoard(task, step) {
    const bead = id => svg('-6 -6 112 112', piece(id, 0, 0, 100, 100, 'placed', true));
    return `<div class="bl-pattern" style="--len:${task.holes.length}">` +
      task.sequence.map((id, i) => {
        const pos = task.holes.indexOf(i);
        return `<div class="bl-bead">${pos < step ? bead(id) :
          `<span class="bl-hole ${pos === step ? 'bl-target' : ''}">${pos === step ? '?' : ''}</span>`}</div>`;
      }).join('') + '</div>';
  }

  function storyBoard(task, step) {
    return `<div class="bl-strip">` + task.answer.map((frame, i) => `<div class="bl-frame ${i === step ? 'bl-target' : ''}">
      ${i < step ? picture(task.scene, frame) : i + 1}</div>`).join('') + '</div>';
  }

  function options(game, task, step, language) {
    const words = names[language];
    return task.trays[step].map((id, index) => {
      const used = game === 2 && task.answer.indexOf(id) < step;
      let label, art;
      if (game === 2) {
        label = stories[task.scene][language][id];
        art = picture(task.scene, id);
      } else {
        const [shape, color] = id.split('-');
        label = language === 'en' ? words[color] + ' ' + words[shape] : words[shape] + ', ' + words[color];
        const w = game === 1 ? 100 : { gate: 143, roof: 161 }[shape] || 100;
        art = svg(`-5 -5 ${w + 10} 110`, piece(id, 0, 0, w, 100, 'placed', game === 1));
      }
      return `<button class="bl-choice" aria-label="${label}" data-index="${index}" ${used ? 'disabled' : ''}>${art}</button>`;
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
    let step = 0;
    function choose(button) {
      const option = Number(button.dataset.index);
      const id = task.trays[step][option];
      const next = nextStep(task, step, id);
      if (next === step) return retry(button);
      step = next;
      const keyboard = button.matches(':focus-visible');
      render();
      if (step === task.answer.length) return win();
      good();
      if (keyboard) stage.querySelector('.bl-choice:not(:disabled)').focus();
    }
    function render() {
      const board = [blockBoard, patternBoard, storyBoard][game](task, step);
      stage.innerHTML = `<div class="bl-game bl-game-${game}" style="--count:${task.trays[0].length}">
        ${board}<div class="bl-tray">${step < task.answer.length ? options(game, task, step, language) : ''}</div>
      </div>`;
      for (const button of stage.querySelectorAll('.bl-choice')) drag(button, choose);
    }
    render();
  }

  return { start, preview, create, nextStep };
})();

if (typeof module !== 'undefined') module.exports = HopBuild;
