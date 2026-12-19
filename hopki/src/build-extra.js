// The tray positions are fixed for the duration of a board, including retries.
const HopBuildExtra = (() => {
  function mix(items, seed) {
    const result = items.slice();
    let n = Math.imul(seed + 13, 0x9e3779b9);
    n ^= n >>> 16;
    for (let i = result.length - 1; i > 0; i--) {
      n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
      const j = Math.floor(n / 4294967296 * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  const bases = ['cone', 'cup', 'waffle'];
  const flavors = ['berry', 'mint', 'cocoa', 'lemon', 'plum'];
  const toppings = ['cherry', 'cream', 'sticks', 'heart'];
  const recipes = [
    '0134', '2430', '1342', '3103', '4012', '0141',
    '1402', '0321', '3240', '4234', '3041', '4203',
  ];

  function ice(level, board) {
    const answer = [bases[board % 3]];
    for (const digit of recipes[board].slice(0, [1, 2, 4][level])) answer.push(flavors[+digit]);
    if (level) answer.push(toppings[board % 4]);
    const others = mix(flavors.filter(f => f !== answer[1]), board);
    const scoops = mix(level ? flavors : [answer[1], ...others.slice(0, 2)], (board + 1) * 4);
    const trays = answer.map((id, i) => !i ? mix(bases, board) :
      toppings.includes(id) ? mix(toppings, (board + 1) * 5) : scoops);
    return { answer, trays };
  }

  // Color-only boxes accept different kinds of toys. Silhouette boxes ignore
  // color. The hardest game combines two shapes with two colors.
  const toySets = [
    [0, 1, 2], [3, 4, 5], [2, 3, 0], [1, 4, 3],
    [5, 0, 4], [2, 1, 5], [0, 4, 1], [3, 5, 2],
    [4, 2, 3], [1, 3, 0], [5, 2, 4], [0, 3, 5],
  ];
  function sort(level, board) {
    const shapes = toySets[board];
    const rule = level === 2 ? 'both' : level === 1 && board % 2 ? 'color' : 'shape';
    const colors = rule === 'color' ? [0, 1, 2].map(n => (n + Math.floor(board / 2)) % 6) : mix([0, 1, 2, 3, 4, 5], board);
    const boxes = Array.from({ length: 2 + level }, (_, i) => ({
      shape: rule === 'color' ? null : shapes[i % shapes.length],
      color: rule === 'shape' ? null : colors[i % 3],
    }));
    if (rule === 'both') {
      boxes.forEach((box, i) => {
        box.shape = shapes[i % 2];
        box.color = colors[Math.floor(i / 2)];
      });
    }
    const toys = mix(boxes.flatMap((box, i) => [0, 1].map(detail => ({
      shape: box.shape ?? shapes[(i + detail) % 3],
      color: box.color ?? colors[(i + detail + 1) % colors.length],
      detail,
    }))), board + 15);
    const answer = toys.map(toy => boxes.findIndex(box =>
      (box.shape === null || box.shape === toy.shape) && (box.color === null || box.color === toy.color)));
    return { rule, boxes, toys, answer };
  }

  // Each number is the length of one plank. Groups are possible partitions,
  // not required solutions. Other ways of covering the spans also count.
  const bridgePlans = [
    [[1,2,3], [3,1,2], [2,4,1], [3,2,4], [1,4,2], [2,1,3],
      [4,2,3], [2,3,1], [4,1,2], [1,3,4], [3,4,1], [4,3,2]],
    [[2,12,4], [13,2,3], [3,4,21], [1,23,2], [4,21,2], [23,1,3],
      [3,2,31], [2,4,23], [12,1,4], [4,3,23], [2,32,1], [31,23,2]],
    [[12,13,23], [23,12,22], [22,23,12], [13,12,33], [21,33,22], [32,13,21],
      [33,12,32], [13,33,23], [21,23,33], [33,23,13], [32,33,21], [33,22,12]],
  ];
  const sum = list => list.reduce((total, x) => total + x, 0);
  function bridge(level, board) {
    const groups = bridgePlans[level][board].map(n => [...String(n)].map(Number));
    return { gaps: groups.map(sum), planks: mix(groups.flat(), board + 4) };
  }

  function create(game, level, round) {
    const board = round % 12;
    return { game, level, board, ...[ice, sort, bridge][game - 3](level, board) };
  }

  // On hard, reveal mistakes only after the entire order or shelf is filled.
  function attempt(task) {
    const picks = task.answer.map(() => null);
    const wrong = new Set();
    const history = [];
    function put(i, choice) {
      if (picks[i] !== null) return 'reject';
      if (task.toys) {
        if (!task.boxes[choice] || picks.filter(b => b === choice).length >= 2) return 'reject';
      } else if (picks.indexOf(null) !== i || !task.trays[i].includes(choice)) return 'reject';
      if (task.level < 2 && choice !== task.answer[i]) return 'reject';
      picks[i] = choice;
      history.push(i);
      wrong.delete(i);
      if (picks.includes(null)) return 'placed';
      history.length = 0;
      picks.forEach((id, pos) => {
        if (id !== task.answer[pos]) {
          picks[pos] = null;
          wrong.add(pos);
        }
      });
      return wrong.size ? 'retry' : 'win';
    }
    function undo() {
      const i = history.pop();
      if (i !== undefined) picks[i] = null;
    }
    return { picks, wrong, put, undo, get canUndo() { return history.length > 0; } };
  }

  function crossing({ level, planks, gaps }) {
    const placed = [];
    function remaining() {
      const lengths = gaps.slice();
      for (const i of placed) lengths[lengths.findIndex(n => n > 0)] -= planks[i];
      return lengths;
    }
    function fits(i) {
      const left = remaining().find(n => n > 0);
      return !placed.includes(i) && (level === 0 ? planks[i] === left : planks[i] <= left);
    }
    function put(i) {
      if (!Number.isInteger(i) || !planks[i] || !fits(i)) return 'reject';
      placed.push(i);
      if (placed.length === planks.length) return 'win';
      return planks.some((_, j) => fits(j)) ? 'placed' : 'blocked';
    }
    return { placed, remaining, put, undo: () => placed.pop() };
  }

  const labels = {
    pl: {
      cone: 'Rożek', cup: 'Kubeczek', waffle: 'Miseczka z wafelka',
      berry: 'Truskawka', mint: 'Mięta', cocoa: 'Czekolada', lemon: 'Cytryna', plum: 'Jagoda',
      cherry: 'Wiśnie', cream: 'Bita śmietana', sticks: 'Rurki', heart: 'Serduszko',
      toys: ['Autko', 'Kaczuszka', 'Miś', 'Piłka', 'Rakieta', 'Pociąg'],
      colors: ['czerwień', 'turkus', 'żółć', 'fiolet', 'zieleń', 'błękit'],
      bin: 'Pudełko', order: 'Zamówienie', peek: 'Pokaż wzór', hide: 'Ukryj wzór',
      undo: 'Cofnij', plank: 'Deska', dots: 'kropki', left: 'Wolne pola', again: 'Spróbuj ponownie',
    },
    en: {
      cone: 'Cone', cup: 'Cup', waffle: 'Waffle bowl',
      berry: 'Strawberry', mint: 'Mint', cocoa: 'Chocolate', lemon: 'Lemon', plum: 'Blueberry',
      cherry: 'Cherries', cream: 'Whipped cream', sticks: 'Wafer rolls', heart: 'Heart',
      toys: ['Car', 'Duck', 'Teddy bear', 'Ball', 'Rocket', 'Train'],
      colors: ['red', 'teal', 'yellow', 'purple', 'green', 'blue'],
      bin: 'Box', order: 'Order', peek: 'Peek at the order', hide: 'Hide the order',
      undo: 'Undo', plank: 'Plank', dots: 'dots', left: 'Spaces left', again: 'Try again',
    },
  };
  const inks = ['#ea4938','#008a86','#ffc023','#a056ce','#78b937','#42a9ed'];
  const dark = '#124552';
  const white = '#fff8e9';
  const svg = (art, view = '0 0 200 200') => `<svg viewBox="${view}" aria-hidden="true">${art}</svg>`;
  const dot = (x,y,r,fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
  const rect = (x,y,w,h,r,fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
  const path = (d,fill) => `<path d="${d}" fill="${fill}"/>`;
  const line = (d,color,width=5) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const at = (x,y,s,art) => `<g transform="translate(${x} ${y}) scale(${s})">${art}</g>`;
  const smile = (x,y,s=1) => at(x,y,s,
    dot(-22,-4,5,dark)+dot(22,-4,5,dark)+dot(-30,7,6,'#fa8873')+dot(30,7,6,'#fa8873')+
    line('M-8 3Q0 14 8 3',dark,4));
  const cross = (x,y) => dot(x,y,15,'#cb2850') + at(x,y,1,line('M-5 -5L5 5M-5 5L5 -5','white',5));
  const heart = path('M0 26C-63 -10 -21 -46 0 -18C21 -46 63 -10 0 26','#f64465');
  const eye = svg(dot(50,50,48,'#168886')+path('M8 50Q50 -15 92 50Q50 115 8 50',white)+
    dot(50,50,24,dark)+dot(59,42,7,white),'0 0 100 100');
  const undoArt = svg(line('M14 30L34 11M14 30L34 49M15 30H62A26 26 0 0 1 62 82H35',dark,11),'0 0 100 100');
  const undo = (label, enabled, hint = false) => `<button class="be-undo${hint ? ' be-hint' : ''}" aria-label="${label}" ${enabled ? '' : 'disabled'}>${undoArt}</button>`;

  const scoopColors = ['#fc7795','#65dfab','#ae633f','#ffca26','#a880e4'];
  function ingredient(id) {
    if (flavors.includes(id)) {
      const i = flavors.indexOf(id);
      const extras = [
        dot(59,36,6,'#ea2b60') + dot(123,19,6,'#ea2b60') + dot(143,43,5,'#ea2b60'),
        line('M59 33l10 5M130 28l-8 6M94 15l8 3','#14745a',6),
        rect(75,17,13,10,3,'#5d352c') + rect(133,34,11,12,3,'#5d352c'),
        line('M66 31L74 21M73 33L86 29M126 31L132 21','#fff7a2',7),
        dot(65,32,10,'#6846a7') + dot(129,27,9,'#6846a7'),
      ];
      return path('M27 58C37 -16 163 -16 173 58C190 83 152 92 143 73C132 92 105 91 98 74C89 93 60 91 55 74C39 93 9 81 27 58',scoopColors[i]) +
        line('M26 61Q102 70 174 61','#6a364122',5) + extras[i] + smile(99,47,.75);
    }
    const art = {
      cone: path('M28 0H172L107 103Q100 112 93 103','#d58235') +
        line('M56 19L122 72M144 19L78 72M96 16L137 47M104 16L63 47','#ffc265',7)+rect(22,0,156,22,10,'#f8ae43'),
      cup: path('M29 6H171L154 87Q152 98 140 98H60Q48 98 46 87','#1e9aad') +
        path('M34 33H166L160 64H40',white) + rect(20,0,160,20,8,'#016e7d') + at(100,49,.8,heart),
      waffle: path('M14 5Q21 92 100 92T186 5','#c67630') +
        line('M47 24L117 85M153 24L83 85M89 23L144 69M111 23L56 69','#ffbd5b',7)+rect(10,0,180,23,10,'#e9983d'),
      cherry: line('M68 45L108 8L128 42','#2a8851',6) + path('M104 10Q132 -8 146 12Q118 26 104 10','#50b845')+
        dot(70,50,23,'#ea2953')+dot(126,50,23,'#b82244')+dot(62,43,6,'#ffbfc3')+dot(118,43,6,'#ffbfc3'),
      cream: '<g stroke="#d49365" stroke-width="5" stroke-linejoin="round">'+
        path('M40 68Q22 52 62 44Q51 31 94 22Q117 14 111 2Q148 11 133 32Q159 37 147 50Q188 77 103 76Q67 80 40 68Z',white)+'</g>'+
        line('M61 45Q93 53 131 33M85 62Q112 63 146 49','#e5b885',6),
      sticks: line('M70 10L91 66M130 10L110 66','#ad6634',24)+line('M65 23L85 15M74 47L94 39M115 20L135 28M107 43L127 51',white,9),
      heart: at(100,39,1.3,heart)+dot(81,22,6,'#fff1c8'),
    };
    return art[id];
  }

  function sundae(answer, picks, wrong) {
    const heights = answer.map(id => bases.includes(id) ? 106 : flavors.includes(id) ? 68 : 60);
    const height = sum(heights) + 24;
    let y = height - 12;
    const art = answer.map((_, i) => {
      y -= heights[i];
      if (picks[i]) return at(0,y,1,ingredient(picks[i]));
      const active = picks.indexOf(null) === i;
      const mid = heights[i] / 2;
      return at(0,y,1,`<rect x="28" y="5" width="144" height="${heights[i]-10}" rx="24" fill="#fffdf3" fill-opacity=".72"
        stroke="${active ? '#ae2456' : '#db92ac'}" stroke-width="5" stroke-dasharray="10 9"/>` +
        (active ? `<text x="100" y="${mid+15}" text-anchor="middle" fill="#a82150" font-size="44">?</text>` : '') +
        (wrong?.has(i) ? cross(156,mid) : ''));
    }).join('');
    return svg(art,`0 0 200 ${height}`);
  }

  function toy({ shape, color, detail = 0 }) {
    const ink = color === null ? '#486174' : inks[color];
    const wheel = x => dot(x,141,25,dark)+dot(x,141,12,white);
    const mark = detail ? at(97,116,.42,heart) : dot(97,116,8,white);
    switch (shape) {
      case 0:
        return path('M17 130V100Q18 89 36 87L53 54Q61 37 83 37H109Q127 37 139 59L151 84Q186 85 186 121Q186 139 170 139H32Q17 139 17 130',ink)+
          path('M57 83L72 55H91V83M102 55H117L135 83H102',white)+wheel(55)+wheel(146)+mark+rect(163,98,19,14,5,'#ffec8b');
      case 1:
        return path('M34 111Q56 126 116 96Q151 104 181 81Q186 162 106 164Q46 164 34 111',ink) +
          dot(74,77,43,ink) + path('M43 69L4 83Q6 100 48 94','#f28c20') + dot(62,67,6,dark) +
          path('M85 114Q115 129 148 109Q124 163 85 114','#fff9deba')+
          (detail ? at(82,34,.5,heart) : '');
      case 2:
        return dot(52,54,30,ink)+dot(148,54,30,ink)+dot(52,54,17,white)+dot(148,54,17,white)+
          dot(100,103,71,ink)+dot(100,128,34,white)+dot(76,88,7,dark)+dot(124,88,7,dark)+
          path('M87 116Q100 108 113 116Q100 142 87 116',dark)+line('M88 137Q100 145 112 137',dark,4)+
          (detail ? at(51,53,.54,heart) : '');
      case 3:
        return dot(100,100,78,ink)+
          (detail ? path('M26 121Q103 124 120 25Q145 99 59 165Q38 149 26 121',white) :
            path('M66 30Q127 101 66 170Q101 179 115 176Q166 98 115 24Q86 18 66 30',white))+
          line('M51 79L62 62','#ffffffaa',10);
      case 4:
        return `<g transform="rotate(25 100 100)">${path('M81 135L100 192L119 135','#ff9e1b')}
          ${path('M66 79Q20 112 39 166L87 130M134 79Q180 112 161 166L113 130',dark)}
          ${path('M100 8Q165 45 132 148H68Q35 45 100 8',ink)}
          ${dot(100,75,26,white)}${dot(100,75,15,dark)}${mark}</g>`;
      case 5:
        return rect(18,77,165,63,13,ink)+rect(29,36,71,80,5,ink)+rect(44,49,39,30,4,white)+
          rect(19,27,90,16,6,dark)+rect(138,53,22,33,3,dark)+rect(130,46,38,12,2,ink)+
          wheel(58)+wheel(144)+mark;
    }
  }

  function boxArt(box, inside) {
    const badge = box.shape === null
      ? dot(100,59,39,inks[box.color]) + line('M78 52L88 39','#ffffff9c',8)
      : at(45,4,.55,toy(box));
    return svg(path('M17 57H183L169 175Q168 187 155 187H45Q32 187 31 175','#d98b48')+
      rect(7,51,186,31,9,'#a7643d')+rect(20,83,160,91,9,'#f1ae56')+
      rect(51,8,98,99,15,white)+badge+
      [0,1].map(i=>rect(32+72*i,112,64,58,14,'#ffdda0')+
        (inside[i] ? at(33+72*i,109,.31,toy(inside[i])) : dot(64+72*i,141,6,'#d39045'))).join(''));
  }

  function hedgehog() {
    return path('M-54 32L-66 16L-57 8L-68 -12L-55 -13L-54 -38L-39 -32L-29 -57L-15 -46L0 -61L11 -45L29 -53L35 -36L50 -38L45 13L23 34','#84422e')+
      dot(-33,34,10,'#7c3c28')+dot(26,34,10,'#7c3c28')+
      path('M-52 27Q-20 1 -11 -15Q3 -41 37 -23L70 3Q66 39 6 36L-52 35','#ffd497')+
      dot(-5,-10,13,'#ed9664')+dot(-4,-10,8,'#ffbd99')+dot(25,-4,6,dark)+dot(65,4,9,dark)+dot(15,13,8,'#ff8673')+
      line('M35 17Q44 24 52 15',dark,4)+line('M-37 -11L-28 -21M-46 6L-37 0M-8 -34L-3 -41','#c87546',6);
  }

  function apple(color) {
    return path('M0 -18Q-40 -41 -36 2Q-23 42 0 29Q23 42 36 2Q40 -41 0 -18',color)+
      line('M0 -14L-3 -38','#734528',7)+path('M0 -31Q8 -50 29 -41Q18 -25 0 -31','#328453')+
      line('M-21 -10L-24 -2','#fff9dccc',7);
  }

  function plank(n, unit, status, color = '#ffbd55') {
    const w = n * unit;
    const wood = status === 'wood';
    const active = status === 'active';
    const r = Math.min(12, unit / 4);
    return (wood ? rect(2,7,w-4,58,r,'#a9582f') + rect(2,1,w-4,57,r,color) :
      `<rect x="2" y="1" width="${w-4}" height="59" rx="${r}" fill="${active ? '#fffaee' : '#aaedf1'}" stroke="${active ? '#d33757' : '#217f93'}" stroke-width="4" stroke-dasharray="9 7"/>`) +
      Array.from({length:n},(_,i) => {
        const x = unit * (i + .5);
        return dot(x,31,Math.min(unit*.25,12),wood ? '#a9592e' : active ? '#d33757' : '#72bfce')+
          (wood ? dot(x,29,Math.min(unit*.18,9),white) : '');
      }).join('');
  }

  // The river turns in portrait. The hedgehog faces the fruit in either direction.
  function river(task, state, portrait) {
    const { board, gaps, planks } = task;
    const unit = 600 / sum(gaps);
    const left = state.remaining();
    const active = left.findIndex(n => n > 0);
    const water = ['#52c9e6','#49c0be','#68b9ec'][board % 3];
    let art = rect(0,-95,940,540,0,water);
    for (let i=0; i<10; i++) {
      const x = 138 + (i*117 + board*35)%593;
      const y = i%2 ? 260 + (i*32+board*11)%80 : 24 + (i*9+board*19)%54;
      art += at(x,y,1,line('M0 0q12 -10 24 0t24 0','#ffffffaa',6));
    }
    const bank = rect(-60,-100,200,600,63,'#2ba799')+rect(-65,-100,193,600,62,'#8bd661')+
      dot(61,74,25,'#58af54')+dot(97,58,30,'#47a657')+dot(12,44,32,'#60bd53')+
      dot(52,296,29,'#57b451')+dot(83,301,17,'#41a660')+
      [0,1,2].map(i=>at(26+31*i,50+12*(i%2),.42,heart)).join('');
    art += bank + `<g transform="translate(940 0) scale(-1 1)">${bank}</g>`;
    const lily = path('M0 0L34 -18A38 38 0 1 1 28 -26','#279e66') + dot(-4,8,18,'#fff8df')+dot(-4,8,9,'#ffbf34');
    art += at(202+board%4*144,55,1,lily)+at(733-board%4*144,292,.83,lily);
    const fish = path('M-24 0L-47 -19V19','#ffb632')+dot(0,0,25,'#ff9933')+dot(10,-6,4,dark)+line('M-8 -12V13',white,6);
    art += at(board%4<2 ? 655 : 285,56,1,fish)+at(board%4<2 ? 274 : 630,301,.72,fish);

    const post = rect(-17,112,34,126,13,'#85532f')+rect(-17,107,34,126,13,'#b9743e')+
      dot(0,121,7,'#ffd08d')+dot(0,219,7,'#ffd08d');
    let x = 116, piece = 0, progress = 67;
    for (let gap=0; gap<3; gap++) {
      art += at(x,0,1,post);
      x += 18;
      let covered = 0;
      while (covered < gaps[gap]-left[gap]) {
        const index = state.placed[piece++];
        const length = planks[index];
        art += at(x,143,1,plank(length,unit,'wood',woodColor(index)));
        x += length * unit;
        covered += length;
        progress = x - 12;
      }
      if (left[gap]) art += at(x,143,1,plank(left[gap],unit,active === gap ? 'active' : 'later'));
      x += left[gap] * unit + 18;
    }
    art += at(x,0,1,post);
    const won = active === -1;
    const fruit = apple(['#ee3c42','#ff973f','#ad50ce','#eb5582'][board%4]);
    art += at(875,won ? 45 : 172,won ? .65 : 1.04,`<g transform="rotate(${portrait ? 90 : 0})">${fruit}</g>`);
    art += at(won?856:progress,108,.91,hedgehog());
    return portrait ? svg(`<g transform="translate(75 940) rotate(-90)">${art}</g>`, '0 0 500 940')
      : svg(art,'0 0 940 350');
  }

  const woodColor = i => ['#ffbd55','#ff9860','#ffd17a','#f7a94b','#fed976','#fcaa70'][i%6];

  function preview(game) {
    if (game === 3) return svg(at(28,114,.72,ingredient('cone'))+at(28,66,.72,ingredient('mint'))+
      at(28,20,.72,ingredient('berry'))+at(62,0,.36,ingredient('cherry')));
    if (game === 4) return svg(at(0,0,.73,toy({shape:2,color:3}))+at(54,58,.8,toy({shape:0,color:0})));
    return svg(at(8,124,1,plank(3,60,'wood')) + at(94,83,1.22,hedgehog()));
  }

  function iceBoard(task, state, words, peek) {
    const next = state.picks.indexOf(null);
    const hide = task.level === 2 && state.picks.some(Boolean) && next >= 0 && !peek;
    const label = task.answer.map(id => words[id]).join(', ');
    const example = sundae(task.answer, task.answer);
    const receipt = task.level === 2 && state.picks.some(Boolean) && next >= 0 ?
      `<button class="be-receipt" data-peek aria-label="${hide ? words.peek : words.hide + '. ' + label}">
         ${hide ? eye : example + '<span class="be-eye">' + eye + '</span>'}</button>` :
      `<div class="be-receipt" role="img" aria-label="${words.order}: ${label}">${example}</div>`;
    const mine = state.picks.map(id => words[id] || '?').join(', ');
    return `<div class="be-ice">
        ${receipt}
        <div class="be-stack" role="img" aria-label="${mine}">${sundae(task.answer,state.picks,state.wrong)}</div>
      </div>` + (next < 0 ? '' :
      `<div class="be-tray">
        ${undo(words.undo, state.canUndo)}
        ${task.trays[next].map(id => `<button class="be-ingredient" data-part="${id}" aria-label="${words[id]}">
          ${svg(ingredient(id),'4 -6 192 120')}</button>`).join('')}
      </div>`);
  }

  function sortBoard(task, state, words, selected) {
    const describe = ({ shape, color }) =>
      [words.toys[shape],words.colors[color]].filter(Boolean).join(', ');
    const toys = task.toys.map((item, i) => {
      const wrong = state.wrong.has(i);
      const used = state.picks[i] !== null;
      return `<button class="be-toy" data-toy="${i}" aria-label="${describe(item)}${wrong ? ', '+words.again : ''}"
          aria-pressed="${selected === i}" ${used ? 'disabled' : ''}>
        ${svg(toy(item)+(wrong ? at(138,16,1.3,cross(0,0)) : ''))}</button>`;
    });
    const boxes = task.boxes.map((box, i) => {
      const inside = task.toys.filter((_, n) => state.picks[n] === i);
      return `<button class="be-box" data-box="${i}" aria-label="${words.bin} ${i+1}, ${describe(box)}, ${inside.length}/2">
        ${boxArt(box,inside)}</button>`;
    });
    const done = !state.picks.includes(null);
    return `<div class="be-shelf" style="--bins:${task.boxes.length}">
        ${done ? '' : `<div class="be-toys">${toys.join('')}</div>
          <div class="be-divider">${undo(words.undo,state.canUndo)}</div>`}
        <div class="be-boxes">${boxes.join('')}</div>
      </div>`;
  }

  function bridgeBoard(task, state, words, blocked) {
    const done = state.placed.length === task.planks.length;
    return `<div class="be-river" role="img" aria-label="${words.left}: ${state.remaining().join(', ')}">
        ${river(task,state,false)}${river(task,state,true)}</div>` + (done ? '' :
      `<div class="be-tray be-tools" style="--planks:${task.planks.length}">
        ${undo(words.undo,state.placed.length,blocked)}
        <div class="be-planks">
          ${task.planks.map((n,i) => `<button data-plank="${i}" aria-label="${words.plank} ${i+1}, ${words.dots}: ${n}"
            ${state.placed.includes(i) ? 'disabled' : ''}>
            ${svg(at(8 + (4-n)*21,8,1,plank(n,42,'wood',woodColor(i))), '0 0 184 80')}</button>`).join('')}
        </div>
      </div>`);
  }

  function draggable(button, drop) {
    let moved = false;
    button.onpointerdown = down => {
      if (!down.isPrimary || down.button !== 0) return;
      moved = false;
      button.setPointerCapture(down.pointerId);
      let ghost;
      const rect = button.getBoundingClientRect();
      button.onpointermove = move => {
        if (move.pointerId !== down.pointerId) return;
        if (!moved && Math.hypot(move.clientX-down.clientX,move.clientY-down.clientY)>9) {
          moved = true;
          ghost = button.querySelector('svg').cloneNode(true);
          ghost.classList.add('be-ghost');
          ghost.style.width = rect.width+'px';
          ghost.style.height = rect.height+'px';
          button.parentElement.append(ghost);
        }
        if (ghost) {
          ghost.style.left = move.clientX+'px';
          ghost.style.top = move.clientY+'px';
        }
      };
      button.onpointerup = up => {
        if (moved && up.pointerId === down.pointerId) {
          const box = document.elementFromPoint(up.clientX,up.clientY)?.closest('[data-box]');
          ghost?.remove();
          if (box) drop(box);
        }
      };
      button.onlostpointercapture = () => {
        ghost?.remove();
        button.onpointermove = null;
        button.onpointerup = null;
      };
    };
    button.addEventListener('click', event => {
      if (moved && event.detail) event.stopPropagation();
    });
  }

  function start({ stage, game, level, round, language = 'pl', win, good, retry }) {
    const words = labels[language];
    const task = create(game,level,round);
    const state = game === 5 ? crossing(task) : attempt(task);
    let peek = false, selected = null, blocked = false, done = false;

    function selectBox(button, index) {
      if (index === null) return retry(button);
      const result = state.put(index, Number(button.dataset.box));
      if (result !== 'reject') selected = null;
      finish(result,button);
    }

    function finish(result, button) {
      if (result === 'reject') return retry(button);
      blocked = result === 'blocked';
      done = result === 'win';
      render(button.matches(':focus-visible'));
      if (done) return win();
      if (blocked || result === 'retry') retry(stage.querySelector('.be-hint, .be-stack, .be-toys'));
      else if (level !== 2 || game === 5) good();
    }

    function click(event) {
      const button = event.target.closest('button');
      if (!button || button.disabled || done) return;
      const data = button.dataset;
      if (button.classList.contains('be-undo')) {
        state.undo();
        selected = null;
        blocked = peek = false;
      } else if ('peek' in data) {
        peek = !peek;
      } else if ('part' in data) {
        peek = false;
        return finish(state.put(state.picks.indexOf(null),data.part),button);
      } else if ('toy' in data) {
        const i = Number(data.toy);
        selected = selected === i ? null : i;
      } else if ('box' in data) {
        return selectBox(button,selected);
      } else if ('plank' in data) {
        return finish(state.put(Number(data.plank)),button);
      }
      render(button.matches(':focus-visible'));
    }

    function render(keyboard = false) {
      const content = game === 3 ? iceBoard(task,state,words,peek) :
        game === 4 ? sortBoard(task,state,words,selected) : bridgeBoard(task,state,words,blocked);
      stage.innerHTML = `<div class="be-game be-game-${game}${done ? ' be-done' : ''}">${content}</div>`;
      stage.firstChild.onclick = click;
      for (const toyButton of stage.querySelectorAll('[data-toy]:enabled')) {
        draggable(toyButton, box => selectBox(box,Number(toyButton.dataset.toy)));
      }
      if (keyboard && !done) {
        const selector = selected !== null ? '[data-box]' : '[data-part], [data-toy]:enabled, [data-plank]:enabled';
        stage.querySelector(selector)?.focus();
      }
    }
    render();
  }

  return { create, attempt, crossing, preview, start };
})();
if (typeof module !== 'undefined') module.exports = HopBuildExtra;
