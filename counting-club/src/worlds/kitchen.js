'use strict';

const kitchen = {
  actions: [
    { verb: 'Add', hint: 'Tap to add food', cue: 'add' },
    { verb: 'Take away', hint: 'Tap the food', cue: 'take' }
  ],
  duration: 405,
  enter: 'drop',
  exit: 'munch',
  origin: center,
  destination: () => [
    app.clientWidth * (portrait.matches ? 0.5 : 0.79),
    app.clientHeight * (portrait.matches ? 0.345 : 0.39)
  ]
};

let drag = null;
function dragStart(e) {
  if (!e.isPrimary || e.button !== 0 || locked || drag) return;
  const b = e.currentTarget;
  b.setPointerCapture(e.pointerId);
  drag = { x: e.clientX, y: e.clientY, id: e.pointerId };
  b.onpointermove = (m) => {
    if (!drag || m.pointerId !== drag.id) return;
    if (!drag.el && Math.hypot(m.clientX - drag.x, m.clientY - drag.y) < 9) return;
    if (!drag.el) {
      const el = (drag.el = new Image());
      el.src = asset(itemArt());
      el.id = 'ghost';
      el.width = Math.min(105, app.clientWidth * 0.19);
      app.append(el);
    }
    const rect = $('#pieces').getBoundingClientRect();
    drag.over =
      m.clientX > rect.left - 16 &&
      m.clientX < rect.right + 16 &&
      m.clientY > rect.top - 22 &&
      m.clientY < rect.bottom + 25;
    $('#pieces').classList.toggle('dragover', drag.over);
    drag.el.style.left = m.clientX + 'px';
    drag.el.style.top = m.clientY + 'px';
  };
  b.onpointerup = (m) => {
    if (!drag || m.pointerId !== drag.id) return;
    const moved = drag.el,
      ok = drag.over;
    cancelDrag();
    if (moved) {
      b.onclick = null;
      if (ok) move(null, [m.clientX, m.clientY]);
      else showAction();
    }
  };
  b.onpointercancel = cancelDrag;
}
function cancelDrag() {
  drag?.el?.remove();
  drag = null;
  $('#pieces')?.classList.remove('dragover');
}
