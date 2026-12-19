const HopColor = (() => {
  const crayons = ['#02999a', '#8ace56', '#ffbf05', '#fa5143', '#ad7edb', '#239ee6', '#fa79a8', '#ff8b23'];
  const labels = {
    pl: {
      colors: ['Turkusowa', 'Zielona', 'Żółta', 'Czerwona', 'Fioletowa', 'Niebieska', 'Różowa', 'Pomarańczowa'],
      shapes: ['serce', 'gwiazdka', 'księżyc', 'trójkąt', 'kwadrat'],
      crayon: 'kredka', uncolored: 'bez koloru', undo: 'Cofnij', eraser: 'Gumka', done: 'Gotowe',
      review: 'Popraw kolory', change: 'Zmień kolor',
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
      review: 'Check the colors', change: 'Change the color',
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

  function freePicture(fill, level, round, small, text) {
    const english = text === labels.en;
    const paint = (pl, en, art) => fill(english ? en : pl, art);
    const shape = (pl, en, d) => paint(pl, en, path(d));
    const box = (x, y, w, h, r) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
    const oval = (x, y, rx, ry) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/>`;
    const move = (x, y, art, angle = 0) => `<g transform="translate(${x} ${y}) rotate(${angle})">${art}</g>`;
    const star = (x, y, r = 1) => move(x, y, paint('Gwiazdka', 'Star',
      `<path transform="scale(${r})" d="${shapes[1]}"/>`));
    const cloud = (x, y) => move(x, y, shape('Chmurka', 'Cloud',
      'M-75 38C-137 39 -124 -38 -65 -25C-43 -91 38 -83 51 -28C112 -52 134 38 76 38Z'));
    const sun = (x, y) => move(x, y, paint('Słońce', 'Sun', circle(0,0,49)) +
      Array.from({length: 8}, (_, i) => move(0, 0, lines('M64 0H84'), i*45)).join(''));
    const heart = (x, y) => move(x, y, paint('Serce', 'Heart', path(shapes[0])));
    const floor = () => shape('Podłoże', 'Ground', 'M-10 420Q500 346 1010 420V770H-10Z');
    function flower(x, y) {
      return move(x, y, shape('Płatki', 'Petals',
        'M-30 -47C-22 -105 33 -100 34 -49C89 -66 103 -1 52 12C90 65 21 91 0 52C-19 94 -82 65 -52 16C-103 6 -91 -71 -30 -47Z') +
        paint('Środek kwiatka', 'Flower center', circle(0,0,34)));
    }

    // The square phone layout reveals an extra strip above and below the scene.
    function scene(background, art) {
      const extras = {
        sky: () => cloud(205,-109) + cloud(768,-100) + star(433,-154) + star(273,645) + star(685,650),
        space: () => star(176,-104) + star(492,-153,.8) + star(802,-97,1.3) + star(323,615) + star(690,665),
        field: () => cloud(236,-101) + cloud(790,-126) + flower(170,652) + flower(496,610) + flower(816,650),
        sea: () => [0,1,2].map(i => paint('Bąbelek', 'Bubble', circle(210 + i*260,-108-i%2*52,46)) +
          star(222 + i*270, 654-i%2*49)).join('')
      };
      return svg('0 0 1000 520', `<g stroke-width="8">${paint('Tło', 'Background',
        '<rect x="-10" y="-250" width="1020" height="1020" stroke="none"/>')}${art.join('')}
        <g class="col-extra">${extras[background]()}</g></g>`);
    }

    function rocket() {
      return scene('space', [
        paint('Planeta', 'Planet', circle(153,144,82)),
        move(153,144, shape('Pierścień', 'Ring',
          'M-79 -20Q-206 8 -67 31Q0 44 97 25Q183 1 79 -20V0Q-7 18 -79 0Z'), -20),
        star(454,81,.78), star(855,378),
        level > 0 ? star(95,348,.69) : '',
        level > 1 ? star(686,434,.72) : '',
        move(502,254, [
          shape('Płomień', 'Flame', 'M-160 -52C-258 -91 -291 -18 -391 0Q-243 95 -160 52Z'),
          shape('Silnik', 'Engine', 'M-203 -65H-124V65H-203Q-177 0 -203 -65Z'),
          shape('Górna płetwa', 'Top fin', 'M-132 -38L-196 -159Q-107 -197 11 -68Z'),
          shape('Dolna płetwa', 'Bottom fin', 'M-132 38L-196 159Q-107 197 11 68Z'),
          shape('Rakieta', 'Rocket', 'M-157 -66Q110 -196 340 0Q110 196 -157 66Z'),
          shape('Czubek', 'Nose cone', 'M193 -88Q265 -66 340 0Q267 65 193 88Q132 0 193 -88Z'),
          paint('Rama okna', 'Window frame', circle(43,0,81)),
          paint('Okno', 'Window', circle(43,0,60)), smile(43,-11,.53),
          level > 0 ? shape('Pas', 'Stripe', 'M-116 -84V84L-77 96V-96Z') : '',
          level > 1 ? paint('Światło', 'Light', circle(242,0,30)) : ''
        ].join(''), -25)
      ]);
    }

    function cat() {
      return scene('field', [
        floor(), heart(166,129), level > 0 ? heart(866,105) : '',
        shape('Ogon', 'Tail', 'M537 360Q681 464 741 293C784 181 888 246 819 349Q751 509 540 459Z'),
        paint('Tułów', 'Body', oval(502,353,155,128)),
        paint('Brzuszek', 'Tummy', oval(502,391,79,79)),
        paint('Lewa łapka', 'Left paw', oval(395,441,63,46)),
        paint('Prawa łapka', 'Right paw', oval(609,441,63,46)),
        shape('Głowa', 'Head',
          'M311 163Q291 57 323 31Q363 18 421 94Q502 71 582 94Q639 18 680 31Q712 57 692 163C756 374 247 374 311 163Z'),
        level > 0 ? shape('Lewe ucho', 'Left ear', 'M343 134L342 74L389 112Z') : '',
        level > 0 ? shape('Prawe ucho', 'Right ear', 'M659 134L660 74L613 112Z') : '',
        smile(501,179,1.24),
        lines('M351 215L250 188M352 235L248 245M652 215L751 188M651 235L755 245'),
        level > 1 ? lines('M489 373L522 396M522 373L489 396M380 446V483M411 446V484M592 446V484M624 446V483') : '',
        lines('M222 449C241 521 82 464 56 471'),
        paint('Kłębek', 'Yarn ball', circle(195,393,81)),
        lines('M115 382Q182 394 217 315M120 424Q211 402 244 330M166 407Q221 418 238 462M204 383Q243 390 262 435'),
        level > 1 ? paint('Mała piłka', 'Small ball', circle(872,434,47)) : ''
      ]);
    }

    function sailboat() {
      return scene('sky', [
        sun(129,125), cloud(846,116),
        shape('Woda', 'Water', 'M-10 420Q75 371 150 420T300 420T450 420T600 420T750 420T900 420T1050 420V770H-10Z'),
        shape('Maszt', 'Mast', 'M438 43H471V359H438Z'),
        shape('Flaga', 'Flag', 'M471 43L586 66L471 103Z'),
        shape('Mały żagiel', 'Small sail', 'M411 97Q265 166 221 301H411Q374 204 411 97Z'),
        shape('Duży żagiel', 'Large sail', 'M493 101Q691 146 753 301H493Q541 212 493 101Z'),
        level > 0 ? star(596,217,.76) : '',
        shape('Kadłub', 'Hull', 'M168 339H827Q778 424 685 452H292Q220 437 168 339Z'),
        [318,451,584,717].slice(0, level+2).map((x,i) => paint('Okno ' + (i+1), 'Window ' + (i+1),
          circle(x,391,30))).join(''),
        lines('M32 459Q85 426 140 459M841 455Q886 430 951 458M416 479Q471 504 539 479'),
        level > 1 ? paint('Koło ratunkowe', 'Life ring', circle(100,298,54)) +
          paint('Środek koła', 'Center of the ring', circle(100,298,24)) : ''
      ]);
    }

    function owl() {
      return scene('space', [
        move(161,134, shape('Księżyc', 'Moon', 'M51 -97A103 103 0 1 0 96 48Q-43 50 51 -97Z')),
        star(828,108), level > 0 ? star(926,234,.64) : '',
        shape('Gałąź', 'Branch', 'M-10 427Q305 375 732 445Q881 442 1010 332V410Q879 521 681 494Q270 442 -10 502Z'),
        shape('Listki', 'Leaves', 'M223 410Q113 392 98 313Q196 287 223 410Z'),
        level > 0 ? shape('Listek', 'Leaf', 'M223 410Q198 306 288 284Q323 364 223 410Z') : '',
        shape('Sowa', 'Owl', 'M332 170L316 34L421 92Q507 60 581 92L690 34L670 170C810 536 191 533 332 170Z'),
        paint('Brzuszek', 'Tummy', oval(501,329,113,96)),
        shape('Lewe skrzydło', 'Left wing', 'M346 228Q260 267 315 394Q414 365 346 228Z'),
        shape('Prawe skrzydło', 'Right wing', 'M656 228Q742 267 687 394Q588 365 656 228Z'),
        [423,579].map((x,i) => paint(i ? 'Prawe oko' : 'Lewe oko',i ? 'Right eye' : 'Left eye',circle(x,182,85)) +
          `<g pointer-events="none" fill="${ink}">${circle(x,188,30)}<g fill="white" stroke="none">${circle(x-9,177,10)}</g></g>`).join(''),
        shape('Dziób', 'Beak', 'M467 239Q501 219 535 239L501 284Z'),
        lines('M444 321Q464 346 484 321M517 321Q537 346 557 321'),
        level > 1 ? lines('M480 363Q501 391 522 363') + star(801,310,.69) : '',
        paint('Lewa łapka', 'Left foot', oval(423,423,47,30)),
        paint('Prawa łapka', 'Right foot', oval(579,428,47,30))
      ]);
    }

    function train() {
      return scene('field', [
        sun(94,159),
        shape('Wzgórza', 'Hills', 'M-10 289Q218 159 500 368Q771 157 1010 259V770H-10Z'),
        paint('Szyny', 'Rails', box(-12,461,1024,44,10)),
        paint('Kabina', 'Cab', box(187,103,309,285,22)),
        paint('Dach', 'Roof', box(182,53,366,67,31)),
        paint('Okno', 'Window', box(238,159,185,126,21)),
        paint('Komin', 'Chimney', box(658,134,88,119,15)),
        paint('Czapka komina', 'Chimney cap', box(634,126,135,50,21)),
        paint('Kocioł', 'Boiler', box(472,219,332,135,52)), smile(645,258,.87),
        paint('Dymek', 'Puff of smoke', oval(653,66,56,39)),
        level > 0 ? paint('Dym', 'Smoke', oval(796,69,76,45)) : '',
        level > 1 ? paint('Lampa', 'Lamp', circle(822,288,42)) + lines('M329 161V284') : '',
        paint('Podwozie', 'Base', box(139,327,723,65,21)),
        [271,507,731].map((x,i) => paint('Koło ' + (i+1), 'Wheel ' + (i+1), circle(x,394,67)) +
          (level > 0 ? paint('Środek koła ' + (i+1), 'Hub ' + (i+1), circle(x,394,29)) : '')).join('')
      ]);
    }

    function turtle() {
      return scene('sea', [
        shape('Piasek', 'Sand', 'M-10 450Q285 406 519 456Q825 392 1010 432V770H-10Z'),
        shape('Wodorosty', 'Seaweed', 'M39 440Q-7 318 46 220Q107 244 83 331Q206 271 119 438Z'),
        shape('Koralowiec', 'Coral', 'M875 417Q800 318 861 332L898 360Q861 255 923 279Q962 311 939 416Z'),
        [0,1,2].slice(0,level+1).map(i => paint('Bąbelek ' + (i+1), 'Bubble ' + (i+1),
          circle([904,797,626][i], [124,61,61][i], [42,33,37][i]))).join(''),
        shape('Ogon', 'Tail', 'M320 233Q203 195 163 275Q194 324 317 301Z'),
        paint('Głowa', 'Head', oval(719,210,136,105)), smile(746,190,1),
        shape('Tułów', 'Body', 'M220 273Q466 129 682 276Q666 390 474 388Q302 390 220 273Z'),
        shape('Tylna płetwa', 'Back flipper', 'M280 284Q151 412 257 422Q313 421 375 305Z'),
        shape('Przednia płetwa', 'Front flipper', 'M518 303Q602 459 735 397Q724 329 602 286Z'),
        shape('Skorupa', 'Shell', 'M227 270C285 10 565 18 670 270Q479 347 227 270Z'),
        shape('Wzór na skorupie', 'Shell pattern', 'M333 186L425 135L520 185L485 265L389 269Z'),
        level > 0 ? shape('Lewy pasek', 'Left stripe', 'M268 174Q304 126 351 105L382 159L333 186Z') : '',
        level > 1 ? shape('Prawy pasek', 'Right stripe', 'M457 153L490 97Q538 102 582 148L520 185Z') : ''
      ]);
    }

    function castle() {
      return scene('field', [
        cloud(144,121), level > 0 ? sun(896,92) : '', floor(),
        lines('M502 27V157'),
        shape('Flaga', 'Flag', 'M502 21L634 50L502 79Z'),
        paint('Wieża', 'Tower', box(395,155,215,220,19)),
        shape('Dach wieży', 'Tower roof', 'M351 172L501 76L649 172Z'),
        paint('Okno', 'Window', circle(500,222,31)),
        [235,766].map((x,i) => move(x,0,
          paint(i ? 'Prawa wieża' : 'Lewa wieża', i ? 'Right tower' : 'Left tower', box(-86,221,172,226,11)) +
          shape('Dach ' + (i+1), 'Roof ' + (i+1), 'M-113 221L0 111L113 221Z') +
          shape('Okienko ' + (i+1), 'Window ' + (i+1), 'M-34 334V282A34 34 0 0 1 34 282V334Z') +
          (level > 1 ? paint('Cegła ' + (i+1), 'Brick ' + (i+1), box(-44,363,88,54,14)) : ''))).join(''),
        shape('Mur', 'Wall', 'M288 460V265H378V304H454V265H546V304H625V265H713V460Z'),
        shape('Brama', 'Gate', 'M415 460V420A85 85 0 0 1 585 420V460Z'),
        level > 0 ? lines('M500 337V460M467 413V424M535 413V424') : '',
        level > 1 ? flower(907,398) : ''
      ]);
    }

    function bee() {
      return scene('field', [
        lines('M114 517Q113 434 126 316M925 516L898 351'),
        flower(118,269), flower(888,311), level > 0 ? cloud(833,72) : '',
        shape('Żądło', 'Stinger', 'M317 257L225 313L324 348Z'),
        paint('Lewe skrzydło', 'Left wing', move(399,137,oval(0,0,81,120),-38)),
        paint('Prawe skrzydło', 'Right wing', move(529,135,oval(0,0,77,118),29)),
        paint('Tułów', 'Body', oval(491,312,216,132)),
        shape('Pasek', 'Stripe', 'M365 205Q311 316 368 419Q404 438 442 440Q381 320 441 184Z'),
        shape('Drugi pasek', 'Second stripe', 'M494 180Q437 311 496 444Q539 441 570 435Q506 312 568 188Z'),
        lines('M616 204Q596 134 646 114M684 204Q746 129 772 161'),
        paint('Lewe czułko', 'Left antenna', circle(645,109,26)),
        paint('Prawe czułko', 'Right antenna', circle(775,164,26)),
        paint('Głowa', 'Head', circle(646,306,129)), smile(657,282,1.08),
        level > 0 ? shape('Listek', 'Leaf', 'M117 461Q167 367 239 420Q209 490 117 461Z') : '',
        level > 1 ? shape('Liść', 'Big leaf', 'M921 473Q854 395 779 442Q831 502 921 473Z') : ''
      ]);
    }

    function iceCream() {
      return scene('sky', [
        star(152,134), heart(859,172), level > 0 ? heart(155,352) : '',
        level > 1 ? star(848,368,.79) : '',
        move(633,160, paint('Wafelek', 'Wafer', box(-43,-136,86,273,16)) +
          lines('M-42 -117L40 -70M-42 -58L41 -8M-42 6L41 58'), 24),
        paint('Lody po lewej', 'Left scoop', circle(363,246,116)),
        paint('Lody po prawej', 'Right scoop', circle(638,246,118)),
        paint('Środkowa gałka', 'Middle scoop', circle(494,195,131)),
        shape('Polewa', 'Sauce',
          'M364 194Q389 125 416 168C433 221 472 212 473 161Q478 137 516 161Q571 216 566 159Q570 130 621 166C580 16 373 42 364 194Z'),
        lines('M450 63Q407 28 381 46'),
        paint('Wisienka', 'Cherry', circle(472,68,47)),
        shape('Stopka', 'Base', 'M458 381V444Q326 476 410 491H605Q656 469 542 444V381Z'),
        shape('Pucharek', 'Bowl', 'M217 277H783Q733 435 500 432Q288 431 217 277Z'),
        smile(497,340,1.11),
        level > 0 ? paint('Brzeg pucharka', 'Bowl rim', box(202,249,596,57,28)) : ''
      ]);
    }

    function balloon() {
      return scene('sky', [
        sun(134,122), cloud(849,206), cloud(174,408),
        lines('M392 300L426 425M604 300L574 425'),
        shape('Balon', 'Balloon', 'M427 355C176 207 293 29 498 29C714 29 802 210 571 355Z'),
        shape('Pas środkowy', 'Middle stripe', 'M472 334Q334 92 498 29Q662 92 527 334Z'),
        level > 0 ? shape('Lewy pas', 'Left stripe',
          'M411 335C283 209 282 62 498 29Q334 92 472 334Z') : '',
        level > 1 ? shape('Prawy pas', 'Right stripe',
          'M585 335C713 209 714 62 498 29Q662 92 527 334Z') : '',
        heart(498,166),
        paint('Obręcz', 'Band', box(389,307,221,53,24)),
        paint('Kosz', 'Basket', box(399,397,202,98,21)), smile(500,427,.79),
        level > 1 ? move(862,419,star(0,0),12) : ''
      ]);
    }

    function robot() {
      return scene('space', [
        level > 0 ? star(144,148,.84) : '',
        level > 1 ? star(880,408,.7) : '',
        lines('M493 59V104'),
        paint('Antenka', 'Antenna', circle(493,56,35)),
        paint('Słuchawki', 'Headphones', box(247,133,499,100,44)),
        paint('Lewa stopa', 'Left foot', box(314,411,143,80,27)),
        paint('Prawa stopa', 'Right foot', box(538,411,143,80,27)),
        shape('Lewa ręka', 'Left arm', 'M366 285Q170 311 148 401L220 438Q275 365 367 366Z'),
        paint('Lewa dłoń', 'Left hand', circle(182,406,59)),
        shape('Prawa ręka', 'Right arm', 'M624 292Q837 338 814 204L901 204Q929 421 622 375Z'),
        shape('Prawa dłoń', 'Right hand',
          'M834 239C758 216 767 112 832 110V168H880V110C963 126 946 241 834 239Z'),
        paint('Tułów', 'Body', box(331,236,334,195,41)),
        paint('Głowa', 'Head', box(298,89,398,183,45)),
        paint('Ekran', 'Screen', box(342,123,310,116,43)), smile(497,156,1.04),
        heart(499,347),
        level > 0 ? paint('Guzik', 'Button',circle(394,347,34)) : '',
        level > 1 ? paint('Lampka', 'Light',circle(606,347,34)) : ''
      ]);
    }

    const pages = [
      ['dinozaura', 'the dinosaur', () => dinosaur(fill, level, Math.floor(round / pages.length), small, text)],
      ['rakietę', 'the rocket', rocket], ['kotka', 'the kitten', cat],
      ['żaglówkę', 'the sailboat', sailboat], ['sowę', 'the owl', owl],
      ['pociąg', 'the train', train], ['żółwia', 'the turtle', turtle],
      ['zamek', 'the castle', castle], ['pszczołę', 'the bee', bee],
      ['lody', 'the ice cream', iceCream], ['balon', 'the balloon', balloon],
      ['robota', 'the robot', robot]
    ];
    const [pl, en, draw] = pages[round % pages.length];
    return {heading: english ? 'Color ' + en : 'Pokoloruj ' + pl, picture: draw()};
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

  // Every hard pair shares each of its shapes with at least one other crayon.
  const balloonSigns = [
    [[0], [1]],
    [[0], [1], [2]],
    [[0,4], [2,3], [0,1], [2,4], [0,3], [2,1]]
  ];

  const balloonLayouts = [
    [[0,1,1,0], [1,0,1,0], [0,0,1,1]],
    [[2,0,1,1,2,0], [1,2,0,0,1,2]],
    [[3,1,4,0,2,5,3,1], [4,1,2,0,1,3,5,2], [1,0,3,2,4,2,5,1]]
  ];

  function signLabel(symbols, text) {
    return symbols.map(symbol => text.shapes[symbol]).join(', ');
  }

  function question(x, y, scale, mirror = false) {
    const mark = 'M-7 -6C-7 -16 8 -16 8 -7Q8 -3 3 0Q0 1 0 4M0 12v.1';
    return `<g transform="translate(${x} ${y}) scale(${mirror ? -scale : scale} ${scale})" fill="none">
      <path d="${mark}" stroke="${white}" stroke-width="10"/>
      <path d="${mark}" stroke="${ink}" stroke-width="6"/>
    </g>`;
  }

  function balloons(fill, palette, signs, level, round, small, text) {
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
      const symbols = signs[symbol];
      const mark = symbols.length === 2 ? sign(symbols[0], 0, -52, .64) + sign(symbols[1], 0, 33, .61)
        : sign(symbols[0], 0, -8);
      return `<g transform="translate(${x} ${y})">${fill(text.balloon + ', ' + signLabel(symbols, text),
        balloon, color, i < 2 ? color : null, question(-65, -22, 1.65))}
        <g pointer-events="none" ${small && i < 2 ? 'style="stroke: none"' : ''}>${mark}</g></g>`;
    }).join('');
    return svg(small ? '-36 4 552 552' : `0 0 ${width} 605`, `<g stroke-width="8">${strings}${art}</g>`);
  }

  // Each number selects a crayon in the tray. Later levels leave one or two
  // crayons unused, in different positions each round.
  const wingPatterns = [
    [[0,1,2], [0,2,1]],
    [[2,0,4,1,2], [1,4,3,0,3], [3,2,1,0,1]],
    [[4,2,0,1,4,6,1], [3,0,6,4,5,0,4], [5,1,0,3,0,2,3], [0,4,2,5,1,4,2],
      [2,6,3,0,1,6,3], [1,5,4,2,4,0,1], [6,3,0,4,2,3,0], [2,3,4,1,2,0,4]]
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
    const guideOnRight = level === 2 && round % 2 === 1;
    const hints = [[-92,269,1], [-153,343,1], [-144,193,1], [-166,266,.9],
      [-130,406,1], [-218,144,.72], [-77,424,.72]];
    if (round % 4 !== 0) {
      const [motif, lower] = [[0,1], [1,4], [3,0]][round % 4 - 1];
      patches[2] = [text.shapes[motif], `<path transform="translate(-140 181) scale(.71)" d="${shapes[motif]}"/>`];
      patches[4] = [text.shapes[lower], `<path transform="translate(-144 392) scale(.63)" d="${shapes[lower]}"/>`];
      hints[2] = [-140,181,1];
      hints[4] = [-144,392,1];
    }
    function wing(right) {
      return colors.map((color, i) => {
        const [label, shape] = patches[i];
        if (right !== guideOnRight) return fill(label, shape, color, null, question(...hints[i], right));
        const reference = small ? '' : ` role="img" aria-label="${label}, ${crayonLabel(color, text)}"`;
        return `<g fill="${crayons[color]}"${reference}>${shape}</g>`;
      }).join('');
    }
    const body = `${lines('M-16 159Q-36 11 -92 37M16 159Q36 11 92 37')}${circle(-92,37,18)}${circle(92,37,18)}
      <ellipse cx="0" cy="320" rx="38" ry="144" fill="#ffe490"/>
      ${lines('M-34 265Q0 281 34 265M-36 329Q0 345 36 329M-33 389Q0 406 33 389')}
      ${circle(0,182,77)}${smile(0,165,0.68)}`;
    return svg('-280 0 560 520', `<g stroke-width="8">${wing(false)}<g transform="scale(-1 1)">${wing(true)}</g>${body}</g>`);
  }

  function sheet(game, level, round, small = false, language = 'pl') {
    const text = labels[language];
    const regions = [];
    const grouped = level === 2 && game !== 0;
    function fill(label, art, target = null, sample = null, hint = '') {
      if (small) return `<g fill="${sample === null ? white : crayons[sample]}">${art}</g>`;
      const index = regions.push({label, target}) - 1;
      const review = grouped ? `<g class="col-hint" display="none" pointer-events="none" aria-hidden="true">
        <g fill="none" stroke="#fffacc" stroke-width="4" stroke-dasharray="7 12">${art}</g>${hint}
      </g>` : '';
      return `<g data-region="${index}" tabindex="0" role="button" aria-label="${label}">${art}${review}</g>`;
    }
    const order = [3,5,1,4,2,0,6];
    const start = (round * 3) % order.length;
    if (game === 0) {
      return {...freePicture(fill, level, round, small, text), regions,
        palette: crayons.map((_, i) => i), signs: [], grouped};
    }
    const signs = game === 1 ? balloonSigns[level].map(pair =>
      pair.map(i => (i + round) % shapes.length)) : [];
    const count = game === 1 ? signs.length : [3,5,7][level];
    const palette = [...order.slice(start), ...order.slice(0, start)].slice(0, count);
    const picture = game === 1
      ? balloons(fill, palette, signs, level, round, small, text)
      : butterfly(fill, palette, level, round, small, text);
    return {picture, regions, palette, signs, grouped};
  }

  function drawing({regions, palette, grouped}) {
    const colors = regions.map(() => null);
    const undoStack = [];
    // At a checkpoint keep the old colors of mistakes. A new choice clears
    // its hint regardless of the answer, until every marked spot has changed.
    let mistakes = null;
    let newHints = false;
    const locked = i => mistakes !== null && mistakes[i] === null;
    const marked = i => mistakes !== null && !locked(i) && (colors[i] === null || colors[i] === mistakes[i]);
    const ready = () => colors.every((color, i) => color !== null && !marked(i));

    function paint(index, color) {
      newHints = false;
      const {target} = regions[index];
      if (locked(index) || (color !== null && !palette.includes(color))) return false;
      if (!grouped && color !== null && target !== null && target !== color) return false;
      if (color !== colors[index]) {
        undoStack.push({index, before: colors[index]});
        colors[index] = color;
        if (grouped && ready()) {
          const errors = colors.map((value, i) => value === regions[i].target ? null : value);
          if (errors.some(value => value !== null)) {
            mistakes = errors;
            newHints = true;
            undoStack.length = 0;
          }
        }
      }
      return true;
    }
    function undo() {
      newHints = false;
      const step = undoStack.pop();
      if (step) colors[step.index] = step.before;
    }
    return {
      colors, paint, undo, locked, marked,
      newHints: () => newHints,
      canUndo: () => undoStack.length > 0,
      hasColor: () => colors.some(color => color !== null),
      solved: () => ready() && regions.every(({target}, index) => colors[index] === target)
    };
  }

  function crayonLabel(color, text) {
    return text.colors[color] + ' ' + text.crayon;
  }

  function crayon(color, symbols, text) {
    const label = crayonLabel(color, text) + (symbols ? ', ' + signLabel(symbols, text) : '');
    let mark = '';
    if (symbols?.length === 1) mark = sign(symbols[0], 50, 105, .52);
    if (symbols?.length === 2) mark = sign(symbols[0], 50, 65, .48) + sign(symbols[1], 50, 128, .48);
    return `<button class="col-crayon" aria-label="${label}" data-color="${color}">
      <svg viewBox="0 0 100 200" preserveAspectRatio="none" stroke-linejoin="round" fill="${crayons[color]}">
        <path d="M5 210V75L39 9Q50 -4 61 9L95 75V210Z"/>
        <path d="M7 79H93M5 150H95" stroke="#fffeda" stroke-opacity=".76" stroke-width="14"/>
        <path d="M7 72L24 40H76L93 72Z" fill="#ffffff38"/>
        <path d="M82 55L95 76V210H82Z" fill="#24111114"/>
        <g stroke="${ink}">${mark}</g>
      </svg></button>`;
  }

  function start({stage, game, level, round, win, good, retry, title, language = 'pl'}) {
    const text = labels[language];
    const page = sheet(game, level, round, false, language);
    const state = drawing(page);
    const free = game === 0;
    if (free) title?.(page.heading);
    let selected = free ? 3 : page.palette[0];
    const eraser = `<svg viewBox="0 0 100 100"><g transform="rotate(39 50 50)">
      <rect x="23" y="2" width="54" height="96" rx="14" fill="#fa8494"/>
      <path d="M23 47H77V79H23Z" fill="#fff5df"/><path d="M64 2Q77 3 77 17V83Q77 97 64 98Z" fill="#92183129"/>
      </g></svg>`;
    stage.innerHTML = `<div class="col-wrap">
      <div class="col-page${free ? ' col-free' : ''}">${page.picture}</div>
      <div class="col-tools">
        <button class="col-undo" aria-label="${text.undo}">${HopUI.icon('undo')}</button>
        <div class="col-box">${page.palette.map((color,i) => crayon(color, page.signs[i], text)).join('')}</div>
        <button class="col-eraser" aria-label="${text.eraser}">${eraser}</button>
        ${free ? `<button class="col-done" aria-label="${text.done}">${HopUI.icon('check')}</button>` : ''}
      </div>
    </div>`;
    const undo = stage.querySelector('.col-undo');
    const erase = stage.querySelector('.col-eraser');
    const done = stage.querySelector('.col-done');
    // SVG paint order can differ from the order in which the artist creates the fields.
    const pieces = [];
    for (const piece of stage.querySelectorAll('[data-region]')) pieces[Number(piece.dataset.region)] = piece;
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
        const marked = state.marked(i);
        piece.setAttribute('aria-label', page.regions[i].label + ', ' + description + (marked ? ', ' + text.change : ''));
        if (page.grouped) {
          piece.setAttribute('aria-disabled', state.locked(i));
          piece.setAttribute('tabindex', state.locked(i) ? '-1' : '0');
          piece.querySelector('.col-hint').setAttribute('display', marked ? 'inline' : 'none');
        }
      });
    }
    function paint(piece) {
      const index = Number(piece.dataset.region);
      if (state.locked(index)) return;
      if (!state.paint(index, selected)) {
        retry(piece);
        return;
      }
      render();
      if (state.solved()) win();
      else if (state.newHints()) {
        title?.(text.review);
        pieces.forEach((element, i) => { if (state.marked(i)) retry(element); });
      } else good();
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
