'use strict';

let previewed = false;
let mouseStart = null,
  last = 0;
let lastTrail = -1;
try {
  const saved = localStorage.getItem('ski-stars.trail');
  lastTrail = levels.findIndex(level => level.id === saved);
} catch { /* Start on Pine Peak without storage. */ }

// Keep records for this session even if the browser blocks storage for local files.
const records = levels.map((level) => {
  try {
    const saved = Number(localStorage.getItem('ski-stars.best.' + level.id));
    if (!Number.isInteger(saved) || saved <= 0) return 0;
    const limit = scoreLimit(starsFor(level));
    // The rainbow star and diamond used to add up to six points on these trails.
    const previousLimit = ['pine', 'village', 'moon'].includes(level.id) ? limit + 6 : limit;
    if (saved <= previousLimit) return Math.min(saved, limit);
  } catch { /* Storage is optional. */ }
  return 0;
});

function showResult() {
  const score = run.collected;
  const improved = score > records[stage];
  if (improved) {
    records[stage] = score;
    try {
      localStorage.setItem('ski-stars.best.' + run.level.id, String(score));
    } catch { /* Keep the in-memory best. */ }
  }
  $('result').hidden = false;
  $('earned').textContent = score + ' / ' + run.maxScore;
  $('record').classList.toggle('improved', improved);
  $('bestLabel').textContent = improved ? 'New best!' : 'Best ' + records[stage];
}
function panels(to) {
  if (mode === 'closet' || to === 'closet') {
    for (const item of [...coverStars, ...snowPieces]) item.visible = to !== 'closet';
  }
  mode = to;
  if (window.name === 'mini-games') window.parent.postMessage({ gameMenu: to === 'menu' }, '*');
  sound.menu((to === 'menu' || to === 'closet') && !document.hidden);
  for (const [id, show] of Object.entries({
    main: to === 'menu',
    closet: to === 'closet',
    picker: to === 'levels',
    hud: to === 'run',
    modal: to === 'paused' || to === 'finish',
    sounds: to !== 'run'
  }))
    $(id).hidden = !show;
  for (let a of ['left', 'right', 'jump']) $(a).classList.remove('down');
  mouseStart = null;
}
function home() {
  panels('menu');
  $('playLevel').hidden = lastTrail < 0;
  $('playLevel').textContent = lastTrail < 0 ? '' : lastTrail + 1;
  $('play').setAttribute('aria-label', lastTrail < 0 ? 'Play' : 'Play level ' + (lastTrail + 1));
  stage = 0;
  sound.roll(false);
  cover.visible = true;
  course.visible = shadow.visible = false;
  lighting(0);
  bursts.length = sparkles.length = 0;
  resize();
}
function start(n) {
  lastTrail = n;
  try { localStorage.setItem('ski-stars.trail', levels[n].id); } catch { /* Session only. */ }
  panels('run');
  bursts.length = sparkles.length = 0;
  cue = won = 0;
  $('hint').style.opacity = 0;
  $('jump').classList.remove('ready');
  $('jump').style.filter = '';
  $('score').textContent = 0;
  $('fill').style.width = '0%';
  stage = n;
  run = new Run(levels[n]);
  initCourse();
  sound.init();
  sound.roll(true, true);
  last = performance.now();
}
function pause() {
  if (mode !== 'run') return;
  panels('paused');
  sound.roll(false);
  $('modal').classList.remove('done');
  $('result').hidden = true;
  $('heading').textContent = 'Paused';
  $('action').textContent = 'PLAY';
}
function resume() {
  if (mode === 'finish') {
    start((stage + 1) % levels.length);
    return;
  }
  if (mode !== 'paused') return;
  panels('run');
  sound.init();
  sound.roll(true);
  last = performance.now();
}
function finish() {
  sound.roll(false);
  sound.finish();
  panels('finish');
  $('modal').classList.add('done');
  $('heading').textContent = 'Hooray!';
  showResult();
  $('action').textContent = stage === levels.length - 1 ? 'LEVEL 1' : 'NEXT';
  cover.visible = true;
  course.visible = false;
  shadow.visible = false;
  won = 0;
  coverLayout();
  backdrop(sky, stage, true);
  for (let i = 0; i < 5; i++) cheers(0.08 + 0.21 * i, 0.18, 29);
}
function choose() {
  panels('levels');
  levels.forEach(({ id }, n) => {
    const card = $(id);
    card.setAttribute('aria-current', String(n === lastTrail));
    if (!records[n]) return;
    let best = card.querySelector('.best');
    if (!best) {
      best = document.createElement('span');
      best.className = 'best';
      best.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><use href="#cupIcon"/></svg><span></span>';
      card.append(best);
    }
    best.lastElementChild.textContent = records[n];
    best.setAttribute('aria-label', 'Best ' + records[n]);
  });
  if (!previewed) {
    // WebKit can defer copying the foreground until the next trail is drawn.
    const template = document.querySelector('.level canvas');
    levels.forEach((_, n) => preview(n, template.cloneNode()));
    previewed = true;
  }
}
function button(id, act) {
  $(id).addEventListener('click', (e) => {
    e.preventDefault();
    sound.ui();
    act();
    e.currentTarget.blur?.();
  });
}
button('play', () => start(Math.max(0, lastTrail)));
button('choose', choose);
function closeCloset() {
  panels('menu');
  $('dress').focus({ preventScroll: true });
}
button('dress', () => {
  panels('closet');
  wardrobe.open();
});
button('dressed', closeCloset);
button('closetHome', closeCloset);
button('pause', pause);
levels.forEach((level, n) => button(level.id, () => start(n)));
button('home', home);
button('back', home);
button('again', () => start(stage));
button('resume', resume);
$('music').onclick = () => sound.toggle(true);
$('sound').onclick = () => sound.toggle(false);
for (let id of ['left', 'right', 'jump']) {
  const act = () => (id === 'jump' ? jump() : steer(id === 'left' ? -1 : 1));
  $(id).addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    act();
  });
  $(id).addEventListener('click', (e) => {
    if (e.detail === 0) act();
  });
}
addEventListener('pointerdown', (e) => {
  if (mode !== 'run' || e.button !== 0 || e.target.closest?.('button')) return;
  mouseStart = { x: e.clientX, y: e.clientY, id: e.pointerId };
});
addEventListener('pointerup', (e) => {
  if ((mode === 'menu' || mode === 'closet') && !e.target.closest?.('button')) sound.init();
  if (mode !== 'run' || !mouseStart || e.pointerId !== mouseStart.id) return;
  let dx = e.clientX - mouseStart.x,
    dy = e.clientY - mouseStart.y;
  if (abs(dx) > 32 && abs(dx) > abs(dy)) steer(Math.sign(dx));
  else jump();
  mouseStart = null;
});
addEventListener('pointercancel', () => (mouseStart = null));
const keys = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'jump',
  KeyW: 'jump',
  Space: 'jump'
};
addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
  let k = e.code;
  if (k === 'Escape' || k === 'KeyP') {
    if (mode === 'run') pause();
    else if (mode === 'paused') resume();
    else if (mode === 'closet') closeCloset();
    else if (mode === 'levels' || mode === 'finish') home();
    return;
  }
  if (mode === 'run' && keys[k]) {
    e.preventDefault();
    let id = keys[k];
    $(id).classList.add('down');
    if (id === 'jump') jump();
    else steer(id === 'left' ? -1 : 1);
  } else if ((k === 'Space' || k === 'Enter') && !e.target.closest?.('button')) {
    e.preventDefault();
    sound.init();
    if (mode === 'menu') $('play').click();
    else if (mode === 'paused' || mode === 'finish') resume();
  } else if (mode === 'levels' && /^Digit[1-9]$/.test(k)) {
    const index = Number(k.slice(-1)) - 1;
    if (index < levels.length) start(index);
  }
});
addEventListener('keyup', (e) => {
  if (keys[e.code]) $(keys[e.code]).classList.remove('down');
});
addEventListener('blur', pause);
// Keep the pause screen up on return so the skier waits for a deliberate tap.
let away = document.hidden;
function visibility(hidden) {
  away = hidden;
  if (hidden) {
    pause();
    sound.sleep();
  } else {
    last = performance.now();
    if (mode === 'menu' || mode === 'closet') sound.menu(true);
  }
}
document.addEventListener('visibilitychange', () => visibility(document.hidden));
addEventListener('pagehide', () => visibility(true));
addEventListener('pageshow', () => visibility(document.hidden));
cv.addEventListener('webglcontextlost', pause);
addEventListener('contextmenu', (e) => e.preventDefault());
