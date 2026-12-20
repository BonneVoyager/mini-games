'use strict';

let view = 'home',
  world = 0,
  choice = 0,
  round = 0,
  task = null,
  phase = '',
  moves = 0,
  locked = false,
  wrong = 0;
let activity = 0;
const autoTimers = new Set();
let paused = false;
let deck;

const worldSettings = [kitchen, animalWorld, jumps];
const activeWorld = () => worldSettings[world];
const actionForTask = () => activeWorld().actions[+subtract()];

function schedule(timer) {
  timer.due = performance.now() + timer.remaining;
  timer.id = setTimeout(() => {
    autoTimers.delete(timer);
    timer.fn();
  }, timer.remaining);
}
function later(fn, remaining) {
  const timer = { fn, remaining };
  autoTimers.add(timer);
  if (!paused) schedule(timer);
}
function wipeTimers() {
  for (const timer of autoTimers) clearTimeout(timer.id);
  autoTimers.clear();
}

// Keep a move and its animation in step, even when the tablet locks mid-jump.
function pauseGame(value) {
  if (value === paused) return;
  paused = value;
  audio.pause(paused);
  if (paused) {
    cancelDrag();
    clearSky();
  }
  for (const timer of autoTimers) {
    if (paused) {
      clearTimeout(timer.id);
      timer.remaining = Math.max(0, timer.due - performance.now());
    } else schedule(timer);
  }
  for (const animation of scene.getAnimations({ subtree: true })) {
    if (paused) animation.pause();
    else if (animation.playState === 'paused') animation.play();
  }
}

const saveKey = () => world + '-' + prefs.level;
function chooseSubject(manual) {
  const bag = (prefs.bags[world] ??= { remaining: [] });
  choice = drawSubject(bag, labelSets[world].length, manual);
}

function start(k) {
  chooseSubject(k);
  const old = prefs.played[saveKey()];
  round = old?.round || 0;
  deck = old?.deck || makeDeck(prefs.level);
  task = makeTask(prefs.level, round, deck);
  runRound(true);
}
const current = () => task.a + moves * task.sign;
const subtract = () => task.sign < 0;
const cue = () => actionForTask().cue + (task.step - moves);
const query = () => (world === 2 ? 'landed' : subtract() ? 'left' : 'howmany');
const digits = () => [
  'n' + task.a,
  subtract() ? 'minus' : 'plus',
  'n' + task.step,
  'equals',
  'n' + task.result
];
function instruct(intro = false, newSubject = false) {
  if (panel.open || locked) return;
  if (phase === 'win') return audio.speak(...digits());
  if (phase === 'answer') return audio.speak(query(), 'pick');
  const name = prefix[world] + choice;
  const instruction = moves ? [cue()] : ['first', 'n' + task.a, 190, cue()];
  if (intro) {
    const { prompt, cue: actionCue } = actionForTask();
    instruction.push(280, prompt ?? actionCue);
  }
  audio.speak(...(intro || newSubject ? [name, 150] : []), ...instruction);
}

function runRound(intro = false, newSubject = false) {
  phase = 'move';
  moves = prefs.played[saveKey()]?.moves ?? 0;
  locked = false;
  wrong = 0;
  prefs.played[saveKey()] = { round, deck, moves };
  save();
  page(
    'game',
    '<div class="paper" id="equation">' +
      clip('listen', words.listen, 'speaker') +
      '<span>' +
      task.a +
      '</span><span class="operator">' +
      (subtract() ? '−' : '+') +
      '</span><span>' +
      task.step +
      '</span><span>=</span><span id="result">?</span></div>' +
      '<div id="caption" role="status"></div><div id="pieces"></div><div id="rail"></div>'
  );
  $('#listen').className = '';
  $('#listen').onclick = () => announce(true);
  const stage = $('#pieces');
  if (world === 2) {
    makeJumpPads(stage);
  } else {
    for (let j = 0; j < current(); j++) newPiece();
  }
  if (moves === task.step) return ask();
  position();
  showAction();
  if (newSubject)
    animate(
      stage,
      [
        { opacity: 0, transform: 'translateY(8px)' },
        { opacity: 1, transform: 'none' }
      ],
      320
    );
  instruct(intro, newSubject);
}

function position() {
  if (view !== 'game') return;
  const stage = $('#pieces'),
    w = stage.clientWidth,
    h = stage.clientHeight,
    n = current();
  if (world === 2) positionPads(stage, w, h, n);
  else positionPieces(stage, w, h);
}

// Keep the pieces, answer buttons and retry state intact when switching languages.
function updateRoundText() {
  const listen = $('#listen');
  listen.title = words.listen;
  listen.setAttribute('aria-label', words.listen);
  const caption = $('#caption');
  if (phase === 'move') {
    const { verb, hint } = words.actions[actionForTask().cue];
    caption.textContent = hint;
    $('#actionLabel').textContent = verb + ' ' + (task.step - moves + Number(locked));
  } else if (phase === 'answer') {
    const retry = world === 2 ? words.retryJump : words.retry;
    caption.textContent = wrong ? retry : words.questions[query()];
  } else if (phase === 'win') {
    caption.textContent = words.praise[world];
    $('#nextLabel').textContent = round + 1 === TOTAL ? words.finish : words.next;
  }
}

function showAction() {
  const sub = subtract();
  $('#pieces').dataset.act = sub && world !== 2 ? 'remove' : 'move';
  const pips =
    task.step > 1
      ? '<span class="pips" aria-hidden="true">' +
        range(task.step)
          .map((i) => '<i class="' + (i < moves ? 'on' : '') + '"></i>')
          .join('') +
        '</span>'
      : '';
  $('#rail').innerHTML =
    '<button id="action" class="toy">' +
    icon(world === 2 ? (sub ? 'prev' : 'arrow') : sub ? 'minus' : 'plus') +
    '<span id="actionLabel"></span>' +
    pips +
    '</button>';
  updateRoundText();
  const action = $('#action');
  action.onclick = () => move();
  if (world === 0 && !sub) {
    action.onpointerdown = dragStart;
  }
}

function move(which, from) {
  if (paused || phase !== 'move' || locked || panel.open || view !== 'game') return;
  locked = true;
  activity++;
  clearCount();
  audio.stop();
  const act = $('#action'),
    jump = world === 2;
  const duration = reduced.matches ? 95 : activeWorld().duration;
  const initial = jump ? center($('.jumper')) : null;
  moves++;
  prefs.played[saveKey()].moves = moves;
  save();
  act.disabled = true;
  if (jump) animateJump(initial, duration);
  else if (subtract()) removePiece(which, duration);
  else addPiece(act, from, duration);
  later(() => {
    if (jump) audio.effect('land');
    locked = false;
    if (moves === task.step) {
      ask();
      return;
    }
    showAction();
    position();
    if (!panel.open) audio.speak('n' + (jump ? moves : current()), 300, cue());
  }, duration + 15);
}

function ask() {
  phase = 'answer';
  $('#pieces').dataset.act = 'count';
  position();
  updateRoundText();
  $('#rail').innerHTML =
    '<div class="answers">' +
    task.options.map((n) => '<button class="answer toy" data-n="' + n + '">' + n + '</button>').join('') +
    '</div>';
  document.querySelectorAll('.answer').forEach((b) => (b.onclick = () => answer(b)));
  if (!panel.open) audio.speak(query());
}
function clearCount() {
  scene.querySelectorAll('.tally').forEach((e) => e.remove());
  scene.querySelectorAll('.hint').forEach((e) => e.classList.remove('hint'));
}
function recount() {
  const stamp = ++activity;
  clearCount();
  audio.stop();
  const answer = task.result,
    jumping = world === 2;
  const list = jumping ? [task.result] : answer ? range(answer).map((i) => i + 1) : [0];
  function countItem(n) {
    if (stamp !== activity) return;
    const el = jumping ? $('.pad[data-n="' + n + '"]') : $('#pieces').children[n - 1];
    if (!el) return;
    el.classList.add('hint');
    if (!jumping) el.insertAdjacentHTML('beforeend', '<span class="tally">' + n + '</span>');
    animate(el, [{ scale: 1 }, { scale: 1.13 }, { scale: 1 }], 410);
  }
  const showHint = () => {
    if (stamp === activity) $('.answer[data-n="' + answer + '"]')?.classList.add('hint');
  };
  if (prefs.voice && audio.ready()) {
    audio.speak(
      wrong ? 'count' : 'count0',
      ...list.flatMap((n) => [() => countItem(n), 'n' + n, 60]),
      showHint
    );
  } else {
    list.forEach((n, j) => later(() => countItem(n), j * 530));
    later(showHint, list.length * 530);
  }
}
function answer(b) {
  if (phase !== 'answer' || b.disabled || panel.open) return;
  const n = +b.dataset.n;
  if (n !== task.result) {
    wrong++;
    b.disabled = true;
    audio.effect('try');
    updateRoundText();
    recount();
    return;
  }
  phase = 'win';
  activity++;
  clearCount();
  position();
  progress();
  $('#result').textContent = n;
  $('#result').className = 'solved';
  $('#rail').innerHTML =
    '<button id="next" class="toy green">' + '<span id="nextLabel"></span>' + icon('arrow') + '</button>';
  updateRoundText();
  $('#next').onclick = next;
  prefs.played[saveKey()] = round + 1 === TOTAL ? null : { round: round + 1, deck };
  save();
  audio.effect('right');
  audio.speak('right' + (world * 2 + rand(2)), 240, ...digits());
  sparkle($('#result'));
}
function next() {
  if (phase !== 'win') return;
  if (round + 1 === TOTAL) {
    finish();
    return;
  }
  const record = prefs.played[saveKey()];
  round = record.round;
  task = makeTask(prefs.level, round, deck);
  const newSubject = round % 2 === 0;
  if (newSubject) chooseSubject();
  runRound(false, newSubject);
}
function finish() {
  showResults();
  audio.effect('finish');
  audio.speak('done', 400, 'again');
  sparkle($('#done img'));
}
function showResults() {
  page(
    'done',
    '<div id="done"><h1 class="headline">' +
      words.done +
      '</h1>' +
      image(itemArt()) +
      '<footer><button class="toy" id="more">' +
      icon('grid') +
      words.games +
      '</button><button class="toy green" id="again">' +
      icon('play') +
      words.again +
      '</button></footer></div>'
  );
  $('#again').onclick = () => start();
  $('#more').onclick = worldSelect;
}
