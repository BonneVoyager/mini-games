const HopColorExtra = (() => {
  const ink = '#163d45';
  const blank = '#fffefa';
  const paints = {
    red: ['#f74b43', 'czerwony', 'red'], blue: ['#2579e1', 'niebieski', 'blue'],
    yellow: ['#ffcc11', 'żółty', 'yellow'], white: ['#fff', 'biały', 'white'],
    orange: ['#ff8621', 'pomarańczowy', 'orange'], green: ['#56b946', 'zielony', 'green'],
    purple: ['#9659c9', 'fioletowy', 'purple'], pink: ['#f994bf', 'różowy', 'pink'],
    sky: ['#73d3f8', 'błękitny', 'sky blue'], lemon: ['#fff18b', 'jasnożółty', 'light yellow']
  };
  const labels = {
    pl: { field: 'Pole', empty: 'bez koloru', undo: 'Cofnij', hide: 'Schowaj', peek: 'Podejrzyj',
      mix: 'Zmieszaj dwie farby', target: 'Znajdź kolor', change: 'Zmień kolor', retry: 'Popraw kolory',
      neighbors: 'Sąsiednie pola', color: 1 },
    en: { field: 'Space', empty: 'uncolored', undo: 'Undo', hide: 'Hide', peek: 'Peek',
      mix: 'Mix two paints', target: 'Find the color', change: 'Change the color', retry: 'Check the colors',
      neighbors: 'Neighbors', color: 2 }
  };
  const recipes = {
    orange: ['yellow', 'red'], green: ['blue', 'yellow'], purple: ['red', 'blue'],
    pink: ['white', 'red'], sky: ['white', 'blue'], lemon: ['white', 'yellow']
  };

  function mix(a, b) {
    return a !== b && Object.keys(recipes).find(key => recipes[key].includes(a) && recipes[key].includes(b)) || null;
  }

  // Each letter names a shared vertex. Only consecutive pairs form common edges.
  const windows = [
    // House
    [[[2,3],[6,0],[10,3],[2,5.5],[6,5.5],[10,5.5],[2,8],[6,8],[10,8],[6,3]],
      ['abj','bcj','ajed','jcfe','dehg','efih']],
    // Faceted gem
    [[[2,1],[5,1],[7,1],[10,1],[0,3.5],[4,3.5],[8,3.5],[12,3.5],[6,8]],
      ['abfe','bcgf','cdhg','efi','fgi','ghi']],
    // Butterfly
    [[[0,0],[5,2],[7,2],[12,0],[0,4],[5,4],[7,4],[12,4],[2,8],[5.5,6.6],[6.5,6.6],[10,8]],
      ['abfe','bcgf','cdhg','efji','fgkj','ghlk']],
    // Sailboat
    [[[5.5,0],[5.5,2.4],[2,4.7],[5.5,4.7],[10,4.7],[0,4.7],[12,4.7],[2,8],[5,8],[8,8],[10,8],[8,2.4]],
      ['abc','bcd','abl','bld','led','fcih','cdji','dekj','egk']],
    // Fish
    [[[0,1],[3,2.5],[6,0],[9,1],[12,4],[9,7],[6,8],[3,5.5],[0,7],[6,4],[9,4],[3,4],[0,4]],
      ['ablm','mlhi','bcjl','cdkj','dek','kef','jkfg','ljgh']],
    // Tulip
    [[[2,0],[4.5,2],[6,0],[7.5,2],[10,0],[3,4],[6,4],[9,4],[6,6],[1,5],[11,5],[6,8]],
      ['abgf','bcdg','dehg','fgi','ghi','filj','ihkl']],
    // Mountain range
    [[[0,5],[3,1],[5,4],[7,0],[9,3],[12,5],[0,8],[4,8],[8,8],[12,8],[3,5],[7,5]],
      ['abk','bck','cdl','del','efl','kcl','akhg','klih','lfji']],
    // Kite
    [[[6,0],[1,3],[6,3],[11,3],[3.5,5.5],[6,5.5],[8.5,5.5],[6,8]],
      ['abc','acd','bcfe','cdgf','efh','fgh']],
    // Crown
    [[[0,1],[3,3],[6,0],[9,3],[12,1],[1,5],[4,5],[8,5],[11,5],[1,8],[4,8],[8,8],[11,8]],
      ['abgf','bcg','cdh','deih','cgh','fgkj','ghlk','himl']],
    // Heart
    [[[0,2],[3,0],[6,2],[9,0],[12,2],[2,5],[6,5],[10,5],[6,8],[3,2],[9,2]],
      ['abj','bcj','cdk','dek','ajgf','jcg','ckg','kehg','fgi','ghi']],
    // Pine
    [[[6,0],[3,2.8],[6,2.8],[9,2.8],[2,5.3],[6,5.3],[10,5.3],[.6,8],[6,8],[11.4,8]],
      ['abc','acd','bcfe','cdgf','efih','fgji']],
    // Ribbon
    [[[0,0],[4,2],[8,2],[12,0],[0,4],[4,4],[8,4],[12,4],[0,8],[4,6],[8,6],[12,8]],
      ['abfe','bcg','bfg','cdhg','efji','fgkj','ghlk']]
  ];

  function windowBoard(id, level) {
    const [points, outlines] = windows[id];
    const panes = [];
    for (const [i, outline] of outlines.entries()) {
      const corners = [...outline].map(letter => letter.charCodeAt(0) - 97);
      if (corners.length !== 4 || level === 0 || (level === 1 && i % 2) ||
          (id === 2 && (i === 4 || i === 1)) || (id === 5 && i < 4)) {
        panes.push(corners);
      } else {
        const [a,b,c,d] = corners;
        if ((i + id) % 2) panes.push([a,b,d], [b,c,d]);
        else panes.push([a,b,c], [a,c,d]);
      }
    }
    const edges = [];
    const owners = new Map();
    panes.forEach((pane, i) => {
      pane.forEach((a, j) => {
        const b = pane[(j + 1) % pane.length];
        const key = a < b ? [a,b].join() : [b,a].join();
        if (owners.has(key)) edges.push([owners.get(key), i, a, b]);
        else owners.set(key, i);
      });
    });
    return { points: points.map(([x,y]) => [46 + x*49, 24 + y*49]), panes, edges };
  }

  function board(game, level, round) {
    const id = round % 12;
    if (game === 5) {
      const glass = windowBoard(id, level);
      const palette = ['blue','yellow','red','green'].slice(0, level === 2 ? 3 : 4);
      return {game, id, level, ...glass, palette, count: glass.panes.length};
    }
    const count = [3,5,8][level];
    const colors = ['red','blue','yellow','green','purple','orange'];
    const palette = game === 3 ? ['red','yellow','blue','white'].slice(0, level === 2 ? 4 : 3)
      : colors.slice(0, [3,4,6][level]);
    const choices = game === 3 ? Object.keys(recipes).slice(0, level === 2 ? 6 : 3) : palette;
    // Keep layouts stable when the device rotates or the child peeks at the model.
    let seed = 919 + id * 397 + level * 101 + game;
    const targets = Array.from({length: count}, (_, i) => choices[(i + id) % choices.length]);
    for (let i = targets.length - 1; i > 0; i--) {
      seed = (seed * 16807) % 2147483647;
      const j = seed % (i + 1);
      [targets[i], targets[j]] = [targets[j], targets[i]];
    }
    return {game, id, level, count, palette, targets};
  }

  function play(page) {
    const {game, palette, targets, count} = page;
    const colors = Array(count).fill(null);
    const history = [];
    let showing = game === 4;
    let selected = game === 3 ? null : palette[0];
    let pair = [];
    let mistakes = null;

    function choose(color) {
      if (showing || !palette.includes(color)) return;
      if (game === 3) {
        if (pair.length === 2) pair = [];
        pair = pair[0] === color ? [] : [...pair, color];
        selected = mix(...pair);
      } else selected = color;
    }
    const locked = i => game === 3 ? colors[i] !== null : mistakes !== null && mistakes[i] === null;
    const marked = i => mistakes !== null && !locked(i) && colors[i] === mistakes[i];
    const conflicts = () => game !== 5 ? [] : page.edges.filter(([a,b]) => colors[a] && colors[a] === colors[b]);
    const solved = () => colors.every(Boolean) && (game === 5 ? conflicts().length === 0 :
      colors.every((color, i) => color === targets[i]));

    function paint(i) {
      if (showing || !selected || i < 0 || i >= count || locked(i)) return false;
      if (game === 3 && selected !== targets[i]) return false;
      if (colors[i] === selected) return true;
      history.push([i, colors[i]]);
      colors[i] = selected;
      if (game === 4 && colors.every(Boolean) && !colors.some((_, j) => marked(j)) && !solved()) {
        mistakes = colors.map((color, j) => color === targets[j] ? null : color);
        history.length = 0;
      }
      return true;
    }
    function undo() {
      if (showing || !history.length) return;
      const [i, old] = history.pop();
      colors[i] = old;
    }
    function peek() {
      if (game === 4) showing = !showing;
    }
    return {colors, choose, paint, peek, undo, locked, marked, conflicts, solved,
      canUndo: () => !showing && history.length > 0,
      showing: () => showing, selected: () => selected, pair: () => pair};
  }

  const svg = (art, box = '0 0 680 440') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}"
    stroke="${ink}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="${blank}">${art}</svg>`;
  const at = (x, y, art, scale = 1) => `<g transform="translate(${x} ${y}) scale(${scale})">${art}</g>`;
  const path = (d, color = 'inherit') => `<path fill="${color}" d="${d}"/>`;
  const dot = (x, y, r, color = 'inherit') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
  const oval = (x, y, rx, ry, color = 'inherit') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${color}"/>`;
  const box = (x, y, w, h, r, color) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${color}"/>`;
  const hex = key => paints[key]?.[0] || blank;
  const star = 'M0 -63L20 -23L63 -15L32 16L37 60L0 40L-37 60L-32 16L-63 -15L-20 -23Z';
  const face = `<g stroke="none">${dot(-21,0,6,ink)}${dot(21,0,6,ink)}
    ${oval(-36,12,9,6,'#ff968b')}${oval(36,12,9,6,'#ff968b')}</g>${path('M-10 13Q0 24 10 13','none')}`;

  function pet(id) {
    const ear = (shape) => shape + `<g transform="scale(-1 1)">${shape}</g>`;
    const cheeks = oval(0,3,61,53);
    const snout = oval(0,20,23,17,'#ffe6c3') + dot(0,12,6,ink) + path('M0 16Q0 30 -11 25M0 16Q0 30 11 25','none');
    const eyes = ear(dot(-23,-4,4,ink));
    const whiskers = ear(path('M-36 13L-70 5M-36 21L-68 29','none'));
    switch (id) {
      case 0: return path('M-58 -10L-54 -62L-19 -39Q0 -43 19 -39L54 -62L58 -10C88 80 -88 80 -58 -10Z') + face + whiskers;
      case 1: return ear(oval(-24,-38,17,40)) + cheeks + face;
      case 2: return ear(dot(-42,-39,22)) + cheeks + eyes + snout;
      case 3: return path('M-58 5L-61 -52L-27 -34Q0 -44 27 -34L61 -52L58 5Q0 113 -58 5Z') +
        ear(dot(-24,-1,22,'#fff6dc')) + eyes + path('M-14 16H14L0 33Z','#ffbe22');
      case 4: return cheeks + ear(oval(-52,-6,19,45,'#ad7955')) + eyes + snout;
      case 5: return ear(dot(-44,-27,28)) + cheeks + eyes + oval(0,17,13,22,ink);
      case 6: return oval(0,12,63,45) + ear(dot(-32,-26,24)) +
        ear(dot(-32,-26,14,blank) + dot(-32,-26,5,ink)) + path('M-30 20Q0 47 30 20','none');
      case 7: return path('M-62 -59L-20 -34H20L62 -59L52 -9L68 6L0 61L-68 6L-52 -9Z') +
        path('M-62 7Q-12 9 0 37Q12 9 62 7L0 61Z','#fff2dd') + eyes + dot(0,39,7,ink);
      case 8: return ear(path('M-20 -25L-50 -54Q-73 -55 -55 -6Z')) + cheeks + eyes +
        oval(0,19,25,16,'#ffb9ad') + ear(dot(-9,18,2,ink));
      case 9: return ear(oval(-35,-29,26,21)) + cheeks +
        ear(oval(-26,12,22,27,'#ffe7bc')) + oval(0,21,35,20,'#ffe7bc') + eyes + path('M-11 21Q0 32 11 21','none');
      case 10: return ear(path('M-14 -33Q-9 -69 -38 -63Q-37 -45 -57 -41Q-53 -18 -14 -33Z','#ffe292')) +
        cheeks + eyes + oval(0,22,37,22,'#ffb8a9') + ear(dot(-14,21,2,ink));
      case 11: return oval(0,1,55,62) + path('M-22 -35Q0 -54 22 -35L32 -59Q0 -71 -32 -59Z','#ffbb17') +
        eyes + path('M-31 16Q0 -4 31 16Q0 44 -31 16Z','#ff9b27');
    }
  }

  function positions(count) {
    const line = (n,y,size) => Array.from({length:n}, (_, i) => [340+(i-(n-1)/2)*size,y]);
    if (count === 3) return line(3,222,210);
    if (count === 5) return [...line(3,126,207), ...line(2,314,207)];
    return [...line(4,123,163), ...line(4,314,163)];
  }

  function memory(page, field) {
    const art = pet(page.id);
    const scale = page.count === 3 ? 1.36 : page.count === 5 ? 1.2 : 1;
    const animals = positions(page.count).map(([x,y],i) =>
      at(x,y,field(i,art + at(48,-45,'<g class="cx-badge" pointer-events="none">' +
        dot(0,0,23,blank) + path('M-7 -7Q-5 -18 6 -12Q13 -6 0 2M0 11v1','none') + '</g>')),scale)).join('');
    return svg(box(2,2,676,436,50,['#d3f0e2','#fbe6d6','#e4e6fd'][page.id%3]) +
      `<g stroke-width="5.5">${animals}</g>`);
  }

  // Each scene offers a generous central area for its three, five or eight targets.
  function coloring(page, field) {
    const {id, level, count, targets} = page;
    const colors = ['#d9f1fb','#414278','#fff2d6','#fadddd','#d6f1c8','#baeafa',
      '#e4eefb','#ffe8d9','#ade5eb','#d2eefc','#e4efbc','#d5edff'];
    const base = box(2,2,676,436,50,colors[id]);
    const cloud = path('M-60 28C-106 28 -88 -29 -45 -18C-26 -63 24 -64 41 -18C91 -34 112 27 57 28Z',blank);
    const sky = at(84,58,cloud,.65) + at(578,65,cloud,.76);
    const hill = path('M5 360Q162 276 361 356Q533 302 675 350V397Q675 435 627 435H49Q5 435 5 390Z','#8bd481');
    const circle = dot(0,0,55);

    const points = positions(count);
    let backdrop = '';
    let under = () => '';
    let tile = circle;
    let size = [1.32,1.08,1][level];
    switch (id) {
      case 0: { // Caterpillar
        const trail = [[214,97],[339,89],[463,93],[584,125],[553,269],[427,315],[294,305],[173,285]];
        const chosen = [[0,2,4],[0,1,2,3,4],[0,1,2,3,4,5,6,7]][level];
        if (level === 0) trail[2] = [374,110];
        points.splice(0, count, ...chosen.map(i => trail[i]));
        const head = path('M49 141L38 85M105 140L124 74','none') + dot(37,76,13,'#fe975d') +
          dot(125,69,13,'#fe975d') + dot(86,174,68,'#99dc6b') + at(85,163,face,1.23);
        const route = 'M91 177' + points.map(([x,y]) => 'L' + x + ' ' + y).join('');
        backdrop = hill + `<path d="${route}" fill="none" stroke-width="68" stroke="#81b546"/>` + head;
        under = (x,y) => path(`M${x-27} ${y+28}v65h-14M${x+24} ${y+28}v65h15`,'none');
        break;
      }
      case 1:
        backdrop = [[70,216],[592,228],[343,48],[413,399],[204,47],[480,228],[109,390],[566,64]]
          .map(([x,y]) => at(x,y,path(star,'#fffcb2'),.22)).join('');
        points.forEach((point,i) => {point[1] += i % 2 ? -21 : 18;});
        tile = path(star);
        break;
      case 2:
        backdrop = path('M35 88L159 165L190 43L271 149L345 35L422 149L490 43L521 165L645 88L611 382H69Z','#ffce46') +
          box(61,334,558,60,24,'#ed9843');
        tile = path('M0 -60L56 -8L0 59L-56 -8Z');
        points.forEach(([x,y],i) => {points[i] = [340+(x-340)*.85, 235+(y-220)*.66];});
        size *= .9;
        break;
      case 3:
        backdrop = box(76,51,528,346,107,'#e1faf9') + box(124,19,432,60,18,'#f5787c');
        points.forEach(([x,y],i) => {points[i] = [340+(x-340)*.76, 228+(y-220)*.76];});
        break;
      case 4:
        backdrop = sky + hill;
        under = (x,y) => path(`M${x} ${y}v${403-y}`,'none');
        tile = path('M0 -45C25 -87 76 -46 48 -13C91 13 51 71 15 43C-2 89 -68 57 -44 12C-92 -8 -47 -68 0 -45Z');
        break;
      case 5:
        backdrop = sky;
        under = (x,y) => path(`M${x} ${y}Q${x+24} ${y+97} 340 431`,'none');
        tile = path('M-8 54C-79 4 -61 -67 0 -67C61 -67 79 4 8 54L18 69H-18Z');
        break;
      case 6:
        backdrop = box(27,54,626,319,35,'#f79e3f') + box(12,21,656,60,29,'#eb6457') +
          [127,340,553].map(x => dot(x,384,42,ink)+dot(x,384,17,'#fad053')).join('');
        points.forEach(([x,y],i) => {points[i] = [340+(x-340)*.93, 215+(y-220)*.69];});
        tile = box(-54,-51,108,102,17,'inherit');
        break;
      case 7:
        backdrop = path('M263 244H417L375 423H305Z','#efb153') +
          path('M299 319L373 399M381 319L308 394','none') + box(32,59,616,290,91,'#f5b697');
        points.forEach(([x,y],i) => {points[i] = [340+(x-340)*.9, 203+(y-220)*.72];});
        break;
      case 8:
        backdrop = path('M4 375Q140 329 325 374Q518 409 675 355V399Q675 435 630 435H46Q4 435 4 390Z','#ffdb83') +
          path('M64 385Q33 353 53 224Q90 276 89 335L129 297Q131 361 64 385Z','#32b790');
        tile = path('M-37 -8L-67 -36V36L-37 8C-5 75 68 38 68 0S-4 -74 -37 -8Z') +
          dot(44,-5,4,ink);
        points.forEach(([x,y],i) => {points[i] = [361+(x-340)*.93, 205+(y-220)*.8];});
        break;
      case 9:
        backdrop = box(299,293,82,133,19,'#9b6647') +
          path('M340 26L535 166H498L603 265H569L661 379H19L110 265H76L183 166H145Z','#28ac89') +
          at(340,57,path(star,'#ffcf33'),.72);
        points.forEach(([x,y],i) => {points[i] = [340+(x-340)*(y<180?.61:.91), 244+(y-220)*.78];});
        size *= .88;
        break;
      case 10:
        backdrop = oval(340,90,121,73,ink) + dot(309,49,12,blank) + dot(371,49,12,blank) +
          oval(340,250,302,175,'#fc6958') + path('M340 77V423','none');
        points.forEach(([x,y],i) => {points[i] = [340+(x-340)*.82, 246+(y-220)*.72];});
        size *= .88;
        break;
      case 11:
        backdrop = sky + at(338,59,cloud,.97);
        tile = path('M0 -69C-8 -52 -55 -12 -55 11A55 55 0 0 0 55 11C55 -12 8 -52 0 -69Z');
        break;
    }
    const items = points.map(([x,y],i) => {
      const color = targets[i];
      const hint = level ? '' : recipes[color].map((c,j) => dot(j ? 13 : -13,21,9,hex(c))).join('');
      return at(x,y,field(i, tile + `<g pointer-events="none" stroke-width="4">${dot(0,level?0:-10,level?21:17,hex(color))}${hint}</g>`),size);
    });
    return svg(base + backdrop + points.map(point => under(...point)).join('') + items.join(''));
  }

  function glass(page, field, preview = false) {
    const shine = preview ? 'cx-preview' : 'cx-glass';
    const reflection = `<defs><linearGradient id="${shine}" x2="53%" y2="100%">
      <stop stop-color="#fff" stop-opacity=".45"/><stop offset=".33" stop-color="#fff" stop-opacity=".15"/>
      <stop offset=".34" stop-color="#fff" stop-opacity="0"/><stop offset=".8" stop-color="#164671" stop-opacity=".06"/>
      <stop offset="1" stop-color="#164671" stop-opacity=".25"/></linearGradient></defs>`;
    const panes = page.panes.map((corners,i) => {
      const points = corners.map(v => page.points[v].join()).join(' ');
      return field(i, `<polygon points="${points}"/><polygon points="${points}" fill="url(#${shine})" pointer-events="none"/>`);
    });
    const seams = page.edges.map(([a,b,x,y],i) =>
      `<g class="cx-seam" data-edge="${i}" pointer-events="none" display="none">
        <path stroke="#812341" stroke-width="15" d="M${page.points[x]}L${page.points[y]}"/>
        <path stroke="#fff9c9" stroke-width="8" stroke-dasharray="10 14" d="M${page.points[x]}L${page.points[y]}"/>
      </g>`);
    return svg(reflection + (preview ? '' : box(2,2,676,436,50,'#c7ecef')) + panes.join('') +
      seams.join(''), preview ? '-5 -125 690 690' : undefined);
  }

  const eye = svg(path('M6 48Q50 -17 94 48Q50 113 6 48Z',blank) + dot(50,48,17,ink) +
    dot(56,42,6,blank), '0 0 100 100');
  const paintPot = color => svg(box(12,27,76,62,18,hex(color)) + box(8,10,84,21,10,hex(color)) +
    '<path d="M25 51V64Q25 74 34 74" fill="none" stroke="#fff" opacity=".7"/>','0 0 100 100');

  function preview(game) {
    if (game === 3) {
      return svg(at(94,103,path('M0 -88C-25 -40 -65 -21 -65 13A65 65 0 0 0 65 13C65 -21 25 -40 0 -88Z','#ffcb0b')) +
        at(226,103,path('M0 -88C-25 -40 -65 -21 -65 13A65 65 0 0 0 65 13C65 -21 25 -40 0 -88Z','#299feb')) +
        box(27,163,266,126,60,'#76ce57') + box(15,159,290,39,19,'#9ddd71') + at(159,227,face,1.22),
        '0 0 320 320');
    }
    if (game === 4) return svg(at(94,104,'<g fill="#f5897b">' + pet(0) + '</g>') + at(230,216,pet(0)) +
      at(232,85,path('M-28 -16C-31 -66 43 -61 27 -15Q24 -2 0 10V19M0 42V43','none')) +
      at(84,224,path(star,'#ffb910'),.87),'0 0 320 320');
    const page = board(5,0,2);
    return glass(page, (i,art) =>
      `<g fill="${hex(['orange','green','pink','blue','yellow','purple'][i])}">${art}</g>`, true);
  }

  function start({stage, game, level, round, language = 'pl', win, good, retry}) {
    const page = board(game, level, round);
    const state = play(page);
    const text = labels[language];
    const colorName = key => paints[key]?.[text.color] || text.empty;
    const field = (i, art) => `<g data-region="${i}" role="button" tabindex="0">${art}</g>`;
    const image = [coloring, memory, glass][game-3](page, field);
    const jars = page.palette.map(color =>
      `<button data-color="${color}" aria-label="${colorName(color)}">${paintPot(color)}</button>`).join('');
    stage.innerHTML = `<div class="cx-wrap cx-${game}">
      <div class="cx-board">${image}</div>
      <div class="cx-tools">
        <button class="cx-undo" aria-label="${text.undo}">${HopUI.icon('undo')}</button>
        <div class="cx-paints">${jars}</div>
        ${game === 3 ? '<div class="cx-mix" role="status"></div>' : ''}
        ${game === 4 ? `<button class="cx-eye">${eye}<span></span></button>` : ''}
      </div>
      <div class="sr" role="status"></div>
    </div>`;
    const root = stage.querySelector('.cx-wrap');
    const areas = root.querySelectorAll('[data-region]');
    const pots = root.querySelectorAll('[data-color]');
    const seams = root.querySelectorAll('[data-edge]');
    const undo = root.querySelector('.cx-undo');
    const peek = root.querySelector('.cx-eye');
    const result = root.querySelector('.cx-mix');
    const status = root.querySelector('.sr');

    function render() {
      const visible = state.showing();
      const colors = visible ? page.targets : state.colors;
      const conflicts = state.conflicts();
      root.classList.toggle('cx-model', visible);
      undo.disabled = !state.canUndo();
      if (peek) peek.querySelector('span').textContent = visible ? text.hide : text.peek;
      if (result) {
        const [a,b] = state.pair();
        const swatch = color => `<i style="background:${hex(color)}">${color ? '' : '?'}</i>`;
        result.innerHTML = swatch(a) + '+' + swatch(b) + '=' + swatch(state.selected());
        result.setAttribute('aria-label', [a,b,state.selected()].map(colorName).join(', '));
      }
      pots.forEach(pot => {
        const color = pot.dataset.color;
        pot.setAttribute('aria-pressed', game === 3 ? state.pair().includes(color) : state.selected() === color);
      });
      areas.forEach((node,i) => {
        const disabled = visible || state.locked(i);
        const mark = !visible && (state.marked(i) || conflicts.some(([a,b]) => a === i || b === i));
        node.setAttribute('fill', hex(colors[i]));
        node.setAttribute('tabindex', disabled ? '-1' : '0');
        node.setAttribute('aria-disabled', disabled);
        node.classList.toggle('cx-correct', game === 3 && disabled);
        node.classList.toggle('cx-fix', game === 4 && mark);
        let label = text.field + ' ' + (i+1) + ', ' + colorName(colors[i]);
        if (game === 3) label += '. ' + text.target + ' ' + colorName(page.targets[i]);
        if (game === 5) {
          const neighbors = page.edges.filter(([a,b]) => a === i || b === i).map(([a,b]) => (a === i ? b : a) + 1);
          label += '. ' + text.neighbors + ' ' + neighbors.join(', ');
        }
        node.setAttribute('aria-label', label + (mark ? '. ' + text.change : ''));
      });
      seams.forEach((seam,i) => seam.setAttribute('display', conflicts.includes(page.edges[i]) ? 'inline' : 'none'));
      status.textContent = !visible && (conflicts.length || colors.some((_,i) => state.marked(i))) ? text.retry : '';
    }

    function paint(node) {
      const i = Number(node.dataset.region);
      if (state.showing() || state.locked(i)) return;
      if (!state.paint(i)) {
        if (result && !state.selected()) status.textContent = text.mix;
        retry(result || node);
        return;
      }
      render();
      if (state.solved()) win();
      else if (state.conflicts().length) retry(node);
      else if (state.colors.every(Boolean) && state.colors.some((_,j) => state.marked(j))) {
        areas.forEach((piece,j) => { if (state.marked(j)) retry(piece); });
      } else good();
    }

    pots.forEach(pot => pot.onclick = () => {
      state.choose(pot.dataset.color);
      render();
    });
    undo.onclick = () => { state.undo(); render(); };
    if (peek) peek.onclick = () => { state.peek(); render(); };
    areas.forEach(node => {
      node.onclick = () => paint(node);
      node.onkeydown = event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          paint(node);
        }
      };
    });
    render();
  }

  return {preview, start, board, play, mix, recipes};
})();

if (typeof module !== 'undefined') module.exports = HopColorExtra;
