const HopColor = (() => {
  const crayons = ['#02999a', '#8ace56', '#ffbf05', '#fa5143', '#ad7edb', '#239ee6', '#fa79a8', '#ff8b23'];
  const labels = {
    pl: {
      colors: ['Turkusowa', 'Zielona', 'Żółta', 'Czerwona', 'Fioletowa', 'Niebieska', 'Różowa', 'Pomarańczowa'],
      shapes: ['serce', 'gwiazdka', 'księżyc', 'trójkąt', 'kwadrat'],
      crayon: 'kredka', uncolored: 'bez koloru', undo: 'Cofnij', eraser: 'Gumka', done: 'Gotowe',
      plate: 'Płytka', sky: 'Niebo', sun: 'Słońce', cloud: 'Chmurka', smoke: 'Dym', volcano: 'Wulkan',
      lava: 'Lawa', hill: 'Wzgórze', grass: 'Trawa', flower: 'Kwiatek', leftLeaves: 'Liście z lewej',
      rightLeaves: 'Liście z prawej', leaf: 'Mały liść', legs: 'Tylne łapki', belly: 'Brzuszek',
      dinosaur: 'Dinozaur', claws: 'Pazurki', spot: 'Kropka', balloon: 'Balon',
      topWing: 'Górne skrzydło', bottomWing: 'Dolne skrzydło', bigDrop: 'Duża kropla',
      smallDrop: 'Mała kropla', topCircle: 'Kółko u góry', bottomCircle: 'Kółko na dole'
    },
    en: {
      colors: ['Turquoise', 'Green', 'Yellow', 'Red', 'Purple', 'Blue', 'Pink', 'Orange'],
      shapes: ['heart', 'star', 'moon', 'triangle', 'square'],
      crayon: 'crayon', uncolored: 'uncolored', undo: 'Undo', eraser: 'Eraser', done: 'Done',
      plate: 'Plate', sky: 'Sky', sun: 'Sun', cloud: 'Cloud', smoke: 'Smoke', volcano: 'Volcano',
      lava: 'Lava', hill: 'Hill', grass: 'Grass', flower: 'Flower', leftLeaves: 'Leaves on the left',
      rightLeaves: 'Leaves on the right', leaf: 'Small leaf', legs: 'Back legs', belly: 'Tummy',
      dinosaur: 'Dinosaur', claws: 'Claws', spot: 'Spot', balloon: 'Balloon',
      topWing: 'Top wing', bottomWing: 'Bottom wing', bigDrop: 'Big drop',
      smallDrop: 'Small drop', topCircle: 'Top circle', bottomCircle: 'Bottom circle'
    }
  };
  const ink = '#202928';
  const white = '#fffefa';

  function svg(box, art) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" fill="${white}" stroke="${ink}"
      stroke-linecap="round" stroke-linejoin="round" stroke-width="10">${art}</svg>`;
  }

  const path = d => `<path d="${d}"/>`;
  const circle = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
  const lines = d => `<path d="${d}" fill="none" pointer-events="none"/>`;

  function smile(x, y, size = 1) {
    return `<g transform="translate(${x} ${y}) scale(${size})" pointer-events="none">
      <g fill="#ff8976" stroke="none">${circle(-74, 37, 22)}${circle(74, 37, 22)}</g>
      <path d="M-26 24Q0 37 26 24C24 75 -24 75 -26 24Z" fill="${ink}"/>
      <path d="M-16 54Q0 35 16 54Q0 70 -16 54" fill="#ff6850" stroke="none"/>
      ${lines('M-65 0C-65 -26 -32 -26 -33 0M33 0C32 -26 65 -26 65 0')}
    </g>`;
  }

  function dinosaur(fill, level, round, small, text) {
    const longNeck = round % 2;
    const plates = [
      'M490 377Q519 202 636 399L571 478Z',
      'M581 342Q580 119 715 252Q748 288 732 354L625 405Z',
      'M710 260Q718 207 794 154Q856 108 890 305L733 359Z',
      'M846 343Q870 240 951 212Q1019 186 998 356L930 406Z',
      'M940 401Q1114 227 1073 407Q1061 463 980 478Z',
      'M1098 530Q1093 464 1164 436Q1215 438 1173 564Z'
    ];
    const spikes = longNeck ? '' : plates.map((d, i) =>
      fill(`${text.plate} ${i+1}`, path(d), null, i < 3 ? 3 : null)).join('');
    const back = longNeck
      ? 'M720 334C624 367 539 458 514 285C496 140 326 107 291 232C258 350 367 398 425 373Q440 499 565 558'
      : 'M720 310C606 325 579 463 544 406C473 289 321 362 326 474Q328 559 463 558Q549 542 589 580';
    const spots = [[798,384,52], [909,442,39], [685,413,31], [824,476,25], [607,479,23]];
    const count = [2,4,5][level];
    const head = longNeck ? smile(389,246,0.9) : smile(435,438);
    const rear = 'M548 539Q491 599 485 676Q481 713 584 694L611 602L787 622L775 671Q772 706 867 695L877 548Z';
    const body = back + 'L585 677Q581 714 639 710Q703 715 703 673L698 566Q777 513 856 585L857 676Q857 717 920 712Q986 716 983 663L975 594Q1116 634 1210 553C1250 502 1223 465 1186 515C1123 586 1014 431 954 369Q865 284 720 ' + (longNeck ? 334 : 310) + 'Z';
    const belly = 'M518 456C529 690 1070 712 1210 553L997 535L797 423Z';
    const leaves = 'M321 719C116 783 182 452 251 489Q320 513 326 629C433 471 462 696 321 719Z';
    const toes = 'M589 700Q611 637 638 701Q663 640 683 700Q661 716 589 700ZM869 702Q888 635 915 702Q942 639 961 701Q927 720 869 702Z';
    const scene = small ? '' : [
      fill(text.sky, '<rect x="145" y="-280" width="1300" height="1300" stroke="none"/>'),
      `<g class="col-sun" transform="${longNeck ? 'translate(646 224) scale(.85)' : 'translate(347 243)'}">
        ${fill(text.sun, circle(0, 0, 61))}
        ${Array.from({length: 8}, (_, i) => `<path transform="rotate(${i * 45})" stroke-width="15" d="M81 0h26" pointer-events="none"/>`).join('')}
      </g>`,
      `<g class="col-extra">${fill(text.cloud, path('M926 9C804 33 822 -102 927 -87C969 -190 1114 -173 1130 -94C1220 -98 1251 23 1156 9Z'))}</g>`,
      fill(text.smoke, path('M1193 294Q1168 277 1173 243C1099 272 1106 183 1161 181Q1168 134 1229 155C1281 106 1369 170 1329 216Q1314 249 1241 246L1224 291Z')),
      fill(text.volcano, path('M1029 515L1156 280H1267L1420 552L1440 709H969Z')),
      level > 0 ? fill(text.lava, path('M1127 342Q1134 364 1162 344C1194 307 1162 382 1197 379C1225 378 1204 311 1237 342Q1257 363 1265 342Q1273 331 1303 343L1267 280H1156Z')) : '',
      fill(text.hill, path('M150 694Q604 557 1054 514Q1308 431 1440 496V820H150Z')),
      fill(text.grass, path('M149 736Q368 652 632 686Q985 652 1071 694Q1240 634 1434 719V1116H149Z')),
      `<g class="col-extra">${[407,809,1211].map((x,i) =>
        `<g transform="translate(${x} ${i === 1 ? 942 : 873})">
        ${lines('M0 50V109M0 99L-47 74M0 103L50 71')}
        ${fill(`${text.flower} ${i+1}`, path('M-34 -40C-44 -99 44 -99 34 -40C94 -53 97 25 49 24C80 86 8 95 0 52C-19 97 -81 71 -47 23C-110 9 -78 -64 -34 -40Z'))}
        <g pointer-events="none" fill="#ffcd1b">${circle(0,0,23)}</g></g>`).join('')}</g>`,
      fill(text.leftLeaves, path(leaves)),
      fill(text.rightLeaves, path('M1282 709C1073 628 1232 544 1256 639C1264 541 1412 475 1328 661Q1391 570 1395 651Q1367 728 1282 709Z')),
      level > 0 ? fill(text.leaf, path('M315 724C299 634 151 590 199 683Q226 738 315 724Z')) : '',
      lines('M324 715L364 620M302 671L235 528M275 614L229 585M1282 684L1307 589M1300 689L1363 649')
    ].join('');
    const dino = [
      spikes, fill(text.legs, path(rear)),
      fill(text.belly, path(belly)), fill(text.dinosaur, path(body), null, 1),
      level === 2 ? fill(text.claws, path(toes)) : '',
      head, ...spots.slice(0, count).map(([x,y,r], i) => fill(`${text.spot} ${i+1}`, circle(x,y,r)))
    ].join('');
    return svg(small ? '267 -70 1000 1000' : '167 112 1250 650', scene + dino);
  }

  const shapes = [
    'M0 50C-113 -18 -39 -87 0 -33C39 -87 113 -18 0 50Z',
    'M0 -60L19 -22L59 -16L30 13L37 55L0 35L-37 55L-30 13L-59 -16L-19 -22Z',
    'M33 -51A59 59 0 1 0 54 28Q-24 34 33 -51Z',
    'M0 -56L60 43H-60Z',
    'M-46 -46H46V46H-46Z'
  ];
  function sign(index, x, y, scale = 1) {
    return `<g transform="translate(${x} ${y}) scale(${scale})" stroke-width="7" fill="${white}">${path(shapes[index])}</g>`;
  }

  // Keep eight large balloons on hard. Three symbols repeat and two appear once.
  const balloonLayouts = [
    [[0,1,1,0]],
    [[2,0,1,1,2,0], [1,2,0,0,1,2]],
    [[3,1,4,0,2,0,3,1], [4,1,2,0,1,3,0,2], [1,0,3,2,4,2,0,1]]
  ];

  function balloons(fill, palette, level, round, small, text) {
    const layouts = balloonLayouts[level];
    const layout = layouts[round % layouts.length];
    const shift = Math.floor(round / layouts.length);
    const columns = layout.length / 2;
    const width = small ? 480 : columns * 240;
    const dots = small ? [[128,140,0], [352,156,1], [242,315,0]] :
      layout.map((symbol, i) => [120 + 240 * (i % columns),
        (i < columns ? 143 : 425) + (i % 2 === 0 ? -8 : 8), (symbol + shift) % palette.length]);
    const knot = width / 2;
    const strings = small ? lines(`M128 249Q100 421 240 461Q326 511 273 470Q245 455 240 461Q148 510 212 465Q230 460 240 461Q353 434 352 256M240 400V461L215 527M240 461L275 527`) :
      dots.map(([x, y]) => lines(`M${x} ${y+107}Q${x-32} ${y+209} ${knot} 612`)).join('');
    const art = dots.map(([x, y, symbol], i) => {
      const balloon = path('M-10 108L-22 136H22L10 108C136 44 131 -113 0 -113S-136 44 -10 108Z');
      const color = palette[symbol];
      return `<g transform="translate(${x} ${y})">${fill(text.balloon + ', ' + text.shapes[symbol], balloon, color, i < 2 ? color : null)}
        <g pointer-events="none" ${small && i < 2 ? 'style="stroke: none"' : ''}>${sign(symbol, 0, -8)}</g></g>`;
    }).join('');
    return svg(small ? '-36 4 552 552' : `0 0 ${width} 605`, `<g stroke-width="8">${strings}${art}</g>`);
  }

  // Each number selects a crayon in the tray. Later levels leave one or two
  // crayons unused, in different positions each round.
  const wingPatterns = [
    [[0,1,2], [0,2,1]],
    [[2,0,4,1,2], [1,4,3,0,3], [3,2,1,0,1]],
    [[4,2,0,1,4,6,1], [3,0,6,4,5,0,4], [5,1,0,3,0,2,3], [0,4,2,5,1,4,2]]
  ];

  function butterfly(fill, palette, level, round, small, text) {
    const patches = [
      [text.topWing, path('M-20 312Q-5 168 -142 112C-266 64 -302 164 -246 222Q-277 357 -20 312Z')],
      [text.bottomWing, path('M-20 296C-216 279 -248 390 -185 468C-118 547 -15 425 -20 296Z')],
      [text.bigDrop, path('M-55 244C-75 201 -138 133 -178 158C-220 190 -181 227 -55 244Z')],
      [text.spot, circle(-166, 266, 24)],
      [text.smallDrop, path('M-75 354C-89 432 -137 456 -157 413C-172 382 -132 358 -75 354Z')],
      [text.topCircle, circle(-218, 144, 20)],
      [text.bottomCircle, circle(-77, 424, 19)]
    ];
    const patterns = wingPatterns[level];
    const colors = small ? [4,3,3,2,2] : patterns[round % patterns.length].map(i => palette[i]);
    function wing(left) {
      return colors.map((color, i) => {
        const [label, shape] = patches[i];
        if (!left) return fill(label, shape, color);
        const reference = small ? '' : ` role="img" aria-label="${label}, ${crayonLabel(color, text)}"`;
        return `<g fill="${crayons[color]}"${reference}>${shape}</g>`;
      }).join('');
    }
    const body = `${lines('M-16 159Q-36 11 -92 37M16 159Q36 11 92 37')}${circle(-92,37,18)}${circle(92,37,18)}
      <ellipse cx="0" cy="320" rx="38" ry="144" fill="#ffe490"/>
      ${lines('M-34 265Q0 281 34 265M-36 329Q0 345 36 329M-33 389Q0 406 33 389')}
      ${circle(0,182,77)}${smile(0,165,0.68)}`;
    return svg('-280 0 560 520', `<g stroke-width="8">${wing(true)}<g transform="scale(-1 1)">${wing(false)}</g>${body}</g>`);
  }

  function sheet(game, level, round, small = false, language = 'pl') {
    const text = labels[language];
    const regions = [];
    function fill(label, art, target = null, sample = null) {
      if (small) return `<g fill="${sample === null ? white : crayons[sample]}">${art}</g>`;
      const index = regions.push({label, target}) - 1;
      return `<g data-region="${index}" tabindex="0" role="button" aria-label="${label}">${art}</g>`;
    }
    const order = [3,5,1,4,2,0,6];
    const start = (round * 3) % order.length;
    const count = game === 1 ? [2,3,5][level] : [3,5,7][level];
    const palette = game === 0 ? crayons.map((_, i) => i) :
      [...order.slice(start), ...order.slice(0, start)].slice(0, count);
    const picture = [
      () => dinosaur(fill, level, round, small, text),
      () => balloons(fill, palette, level, round, small, text),
      () => butterfly(fill, palette, level, round, small, text)
    ][game]();
    return {picture, regions, palette};
  }

  function drawing({regions, palette}) {
    const colors = regions.map(() => null);
    const undoStack = [];
    function paint(index, color) {
      const {target} = regions[index];
      if (color !== null && (!palette.includes(color) || (target !== null && target !== color))) return false;
      if (color !== colors[index]) {
        undoStack.push({index, before: colors[index]});
        colors[index] = color;
      }
      return true;
    }
    function undo() {
      const step = undoStack.pop();
      if (step) colors[step.index] = step.before;
    }
    return {
      colors, paint, undo,
      canUndo: () => undoStack.length > 0,
      hasColor: () => colors.some(color => color !== null),
      solved: () => regions.every(({target}, index) => target !== null && colors[index] === target)
    };
  }

  function crayonLabel(color, text) {
    return text.colors[color] + ' ' + text.crayon;
  }

  function crayon(color, symbol, text) {
    const label = crayonLabel(color, text) + (symbol === null ? '' : ', ' + text.shapes[symbol]);
    const mark = symbol === null ? '' : sign(symbol, 50, 105, .52);
    return `<button class="col-crayon" aria-label="${label}" data-color="${color}">
      <svg viewBox="0 0 100 200" preserveAspectRatio="none" stroke-linejoin="round" fill="${crayons[color]}">
        <path d="M5 210V75L39 9Q50 -4 61 9L95 75V210Z"/>
        <path d="M7 79H93M5 150H95" stroke="#fffeda" stroke-opacity=".76" stroke-width="14"/>
        <path d="M7 72L24 40H76L93 72Z" fill="#ffffff38"/>
        <path d="M82 55L95 76V210H82Z" fill="#24111114"/>
        <g stroke="${ink}">${mark}</g>
      </svg></button>`;
  }

  function start({stage, game, level, round, win, good, retry, language = 'pl'}) {
    const text = labels[language];
    const page = sheet(game, level, round, false, language);
    const state = drawing(page);
    const free = game === 0;
    let selected = free ? 3 : page.palette[0];
    const eraser = `<svg viewBox="0 0 100 100"><g transform="rotate(39 50 50)">
      <rect x="23" y="2" width="54" height="96" rx="14" fill="#fa8494"/>
      <path d="M23 47H77V79H23Z" fill="#fff5df"/><path d="M64 2Q77 3 77 17V83Q77 97 64 98Z" fill="#92183129"/>
      </g></svg>`;
    stage.innerHTML = `<div class="col-wrap">
      <div class="col-page${free ? ' col-free' : ''}">${page.picture}</div>
      <div class="col-tools">
        <button class="col-undo" aria-label="${text.undo}">${HopUI.icon('undo')}</button>
        <div class="col-box">${page.palette.map((color,i) => crayon(color, game === 1 ? i : null, text)).join('')}</div>
        <button class="col-eraser" aria-label="${text.eraser}">${eraser}</button>
        ${free ? `<button class="col-done" aria-label="${text.done}">${HopUI.icon('check')}</button>` : ''}
      </div>
    </div>`;
    const undo = stage.querySelector('.col-undo');
    const erase = stage.querySelector('.col-eraser');
    const done = stage.querySelector('.col-done');
    const pieces = stage.querySelectorAll('[data-region]');
    const tools = stage.querySelectorAll('[data-color]');
    function render() {
      undo.disabled = !state.canUndo();
      if (free) done.disabled = !state.hasColor();
      for (const tool of tools) tool.setAttribute('aria-pressed', Number(tool.dataset.color) === selected);
      erase.setAttribute('aria-pressed', selected === null);
      pieces.forEach((piece, i) => {
        const color = state.colors[i];
        const description = color === null ? text.uncolored : crayonLabel(color, text);
        piece.setAttribute('fill', color === null ? white : crayons[color]);
        piece.setAttribute('aria-label', page.regions[i].label + ', ' + description);
      });
    }
    function paint(piece) {
      if (!state.paint(Number(piece.dataset.region), selected)) {
        retry(piece);
        return;
      }
      render();
      if (state.solved()) win();
      else good();
    }
    tools.forEach(tool => tool.onclick = () => {
      selected = Number(tool.dataset.color);
      render();
    });
    erase.onclick = () => { selected = null; render(); };
    undo.onclick = () => { state.undo(); render(); };
    if (free) done.onclick = () => win();
    pieces.forEach(piece => {
      piece.onclick = () => paint(piece);
      piece.onkeydown = event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          paint(piece);
        }
      };
    });
    render();
  }

  return {start, preview: game => sheet(game, 1, 0, true).picture, sheet, drawing};
})();

if (typeof module !== 'undefined') module.exports = HopColor;
