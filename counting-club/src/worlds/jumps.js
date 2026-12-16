'use strict';

const jumps = {
  actions: [
    { verb: 'Jump forward', hint: 'Tap to jump', cue: 'jump', prompt: 'forward' },
    { verb: 'Jump back', hint: 'Tap to jump', cue: 'back' }
  ],
  duration: 510
};

function makeJumpPads(stage) {
  stage.innerHTML =
    range(task.max + 1)
      .map(
        (j) =>
          '<button class="pad" aria-label="Jump to ' +
          j +
          '" data-n="' +
          j +
          '">' +
          image('pad' + choice) +
          '<span>' +
          j +
          '</span></button>'
      )
      .join('') +
    '<svg id="path" aria-hidden="true"><path/><polygon/></svg><div class="jumper ' +
    (subtract() ? 'flip' : '') +
    '">' +
    image(itemArt()) +
    '</div>';
  stage.querySelectorAll('button').forEach(
    (el, j) =>
      (el.onclick = () => {
        if (phase === 'move' && j === current() + task.sign) move();
      })
  );
  hydrate(stage);
}

function positionPads(stage, w, h, n) {
  // A narrow display shows a window on the line. The whole move always fits.
  const span = task.max === 10 && (w < 680 || portrait.matches) ? 6 : task.max + 1;
  const start = Math.min(task.max + 1 - span, Math.max(0, Math.floor((task.a + task.result - span + 1) / 2)));
  const unit = w / span,
    padW = unit * 0.96,
    padH = Math.min(h, padW * 0.75),
    y = h * 0.63;
  const target = n + task.sign;
  stage.querySelectorAll('.pad').forEach((el, j) => {
    el.hidden = j < start || j >= start + span;
    el.classList.toggle('live', j === target && phase === 'move');
    el.disabled = phase !== 'move' || j !== target;
    place(el, (j - start + 0.5) * unit, y, padW, Math.max(44, padH));
    el.style.fontSize = Math.min(padW * 0.39, h * 0.41) + 'px';
  });
  const size = Math.min(unit * 1.35, app.clientHeight * 0.219, w * 0.29);
  const hero = $('.jumper'),
    x = (n - start + 0.5) * unit,
    top = y - Math.min(padH, padW * 0.56) * 0.32;
  place(hero, x, top - size * 0.5, size, size);
  // Show the next step only, leaving the child to count the jumps.
  const path = $('#path'),
    dest = x + task.sign * unit;
  path.style.visibility = phase === 'move' && !locked ? 'visible' : 'hidden';
  path
    .querySelector('path')
    .setAttribute(
      'd',
      'M' +
        (x + task.sign * size * 0.35) +
        ' ' +
        (top - size * 0.55) +
        ' Q ' +
        dest +
        ' ' +
        (top - size * 0.88) +
        ' ' +
        dest +
        ' ' +
        (top - 11)
    );
  const width = Math.min(unit * 0.14, 15);
  path.querySelector('polygon').setAttribute(
    'points',
    [
      [dest - width, top - 12],
      [dest, top + 1],
      [dest + width, top - 12]
    ]
      .map((p) => p.join(','))
      .join(' ')
  );
}

function animateJump(initial, duration) {
  position();
  const hero = $('.jumper'),
    [x] = center(hero),
    height = Math.min(app.clientHeight * 0.14, Math.abs(initial[0] - x) * 0.74);
  const keys = range(22).map((i) => {
    const u = i / 21;
    return {
      transform:
        'translate(' +
        (initial[0] - x) * (1 - u) +
        'px,' +
        -4 * height * u * (1 - u) +
        'px) rotate(' +
        task.sign * Math.sin(2 * Math.PI * u) * -6 +
        'deg)'
    };
  });
  animate(hero, keys, duration, 'linear');
  audio.effect('hop');
}
