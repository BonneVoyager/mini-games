'use strict';

// The kitchen and meadow both lay out objects in rows of five.
function newPiece() {
  const el = document.createElement('button');
  el.className = 'piece';
  el.innerHTML = image(itemArt());
  hydrate(el);
  $('#pieces').append(el);
  el.onclick = () => {
    if (phase === 'move' && subtract()) move(el);
    else if (phase === 'answer') recount();
    else if (phase === 'move') move();
  };
  return el;
}

function positionPieces(stage, w, h) {
  const list = [...stage.querySelectorAll('.piece')],
    big = Math.max(task.a, task.result);
  const cols = Math.min(5, big),
    rows = big > 5 ? 2 : 1;
  const size = Math.min(w / cols, h / rows, w * 0.34),
    step = Math.min(w / cols, size * 1.12);
  const many = list.length > 5;
  list.forEach((el, j) => {
    const row = j >= 5 ? 1 : 0,
      per = row ? list.length - 5 : Math.min(list.length, 5);
    const x = w / 2 + ((j % 5) - (per - 1) / 2) * step;
    const y = h / 2 + (many ? (row - 0.5) * size * 0.98 : 0);
    place(el, x, y, size, size);
    el.setAttribute(
      'aria-label',
      (phase === 'move' ? (subtract() ? 'Take away ' : 'Add another ') : 'Count ') +
        labelSets[world][choice].toLowerCase() +
        ' ' +
        (j + 1)
    );
    el.disabled = phase === 'win';
  });
}

function removePiece(which, duration) {
  const stage = $('#pieces');
  const el = which || stage.lastElementChild;
  el.disabled = true;
  const [x, y] = center(el),
    [endX, endY] = activeWorld().destination();
  animate(
    el,
    [
      { transform: 'none' },
      {
        transform: 'translate(' + (endX - x) * 0.47 + 'px,' + ((endY - y) * 0.62 - 24) + 'px) scale(.8)',
        opacity: 1
      },
      { transform: 'translate(' + (endX - x) + 'px,' + (endY - y) + 'px) scale(.14)', opacity: 0 }
    ],
    duration,
    'ease-in'
  );
  later(() => {
    el.remove();
    position();
  }, duration);
  audio.effect(activeWorld().exit);
}

function addPiece(act, from, duration) {
  const el = newPiece();
  position();
  const [x, y] = center(el),
    [u, v] = from || activeWorld().origin(act);
  animate(
    el,
    [
      { transform: 'translate(' + (u - x) + 'px,' + (v - y) + 'px) scale(.36)', opacity: 0.15 },
      {
        offset: 0.55,
        transform: 'translate(' + (u - x) * 0.32 + 'px,' + ((v - y) * 0.28 - 27) + 'px) scale(.94)',
        opacity: 1
      },
      { offset: 0.88, transform: 'translateY(3px)' },
      { transform: 'none' }
    ],
    duration
  );
  audio.effect(activeWorld().enter);
}
