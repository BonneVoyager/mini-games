'use strict';

let previewed = false;
let mouseStart = null,
  last = 0;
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
    sounds: to !== 'run' && to !== 'closet'
  }))
    $(id).hidden = !show;
  for (let a of ['left', 'right', 'jump']) $(a).classList.remove('down');
  mouseStart = null;
}
function home() {
  panels('menu');
  stage = 0;
  sound.roll(false);
  cover.visible = true;
  course.visible = shadow.visible = false;
  lighting(0);
  bursts.length = sparkles.length = 0;
  resize();
}
function start(n) {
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
  $('result').hidden = false;
  $('earned').textContent = run.collected + ' / ' + run.stars.length;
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
  if (!previewed) {
    levels.forEach((_, n) => preview(n));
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
button('play', () => start(0));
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
    if (mode === 'menu') start(0);
    else if (mode === 'paused' || mode === 'finish') resume();
  } else if (mode === 'levels' && /^Digit[123]$/.test(k)) start(Number(k.slice(-1)) - 1);
});
addEventListener('keyup', (e) => {
  if (keys[e.code]) $(keys[e.code]).classList.remove('down');
});
addEventListener('blur', pause);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
  if (mode === 'menu' || mode === 'closet') sound.menu(!document.hidden);
});
addEventListener('contextmenu', (e) => e.preventDefault());
