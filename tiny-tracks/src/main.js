'use strict';

const $ = (id) => document.getElementById(id);
const board = document.querySelector('main');
const tools = ['straight', 'curve'];
const state = { phase: 'map' };
const saveKey = 'tiny-tracks.progress.v1';
const save = loadProgress();
let gesture = null,
  notice = '',
  expires = 0,
  moves = [],
  lastTick,
  rideStart,
  chug,
  animation;

function loadProgress() {
  try {
    return journey.restore(JSON.parse(localStorage.getItem(saveKey)));
  } catch {
    return journey.restore(null);
  }
}
function persist() {
  try {
    localStorage.setItem(saveKey, JSON.stringify(save));
  } catch {
    /* Private browsing can disable storage. Keep playing in memory. */
  }
}
function remember() {
  if (state.index !== save.tickets) return;
  save.board = { index: state.index, pieces: state.pieces };
  persist();
}

function say(text, ms = 2300) {
  notice = text;
  expires = performance.now() + ms;
  message();
}
function objective() {
  const { level, phase, check, hint, boarded, mascot } = state;
  if (phase === 'done') {
    if (state.reward) return state.reward[1] + ' unlocked!';
    if (level.second) return 'Both trains are home!';
    if (state.first) return 'Ticket earned!';
    return 'Great ride!';
  }
  if (phase === 'riding') {
    if (level.second) return 'All aboard!';
    if (boarded.size === level.birds.length) return 'To the station!';
    if (level.cargo) return boarded.size ? 'To the bakery!' : 'Let’s get apples!';
    return 'All aboard!';
  }
  if (check.ready) return 'Ready to roll!';
  if (notice) return notice;
  if (hint) return hint.piece ? 'Tap the glowing piece' : 'Tap to lift the bridge';
  if (level.second)
    return check.arrived
      ? 'Now the blue train!'
      : check.second.arrived
        ? 'Now the red train!'
        : 'Match the trains!';
  const [first, second] = level.birds;
  if (level.cargo) {
    const a = check.route.indexOf(first),
      b = check.route.indexOf(second);
    if (b >= 0 && (a < 0 || b < a)) return 'Apples first!';
    if (a < 0) return 'Collect the apples!';
    if (b < 0) return 'Next, the bakery!';
    return 'Now to the station!';
  }
  const left = level.birds.filter((id) => !check.route.includes(id)).length;
  if (left === 0) return 'Now to the station!';
  if (state.tool) return 'Tap to place or turn';
  if (check.arrived) return 'Someone’s waiting!';
  if (level.tunnels.length && !scene.track.tunnels.length) return 'Match the tunnels!';
  if (level.bridges && !level.water.some((id) => state.pieces[id])) return 'Bridge the water!';
  if (left === 1)
    return level.birds.length === 1 ? 'Pick up the ' + mascot + '!' : 'One more ' + mascot + '!';
  return 'Pick up the ' + { bunny: 'bunnies', puffin: 'puffins', fox: 'foxes' }[mascot] + '!';
}
function message() {
  const { level, phase } = state;
  const pic = (name) => '<img src="assets/' + name + '.webp" alt="' + name + '" />';
  let icons = '';
  if (phase === 'done') icons = pic('ticket');
  else if (level.cargo) {
    icons =
      pic('apples') +
      ' → ' +
      pic('bakery') +
      '<span class="delivery"> → ' +
      pic('bread') +
      ' → ' +
      pic('station') +
      '</span>';
  } else if (level.bridges) {
    const left = level.bridges - level.water.filter((id) => state.pieces[id]).length;
    icons =
      '<svg aria-label="Bridges left" viewBox="0 0 42 38"><path fill="#35b3cb" d="M1 27q6 5 10 0t10 0t10 0t10 0v7H1z"/><path fill="#bc6525" d="M2 25V10h38v15h-7a12 11 0 0 0-24 0z"/><path fill="#fdad3d" d="M0 7h42v6H0z"/></svg><b>' +
      left +
      '</b>';
  } else if (!level.second) icons = pic(state.mascot);
  $('mission').classList.toggle(
    'order',
    level.cargo && phase === 'building' && !notice && !state.hint && !state.check.ready
  );
  $('stops').innerHTML = icons;
  $('message').textContent = objective();
}
function describeCells() {
  const { level, pieces, mascot } = state;
  const labels = scene.tall ? ['Left', 'Up', 'Right', 'Down'] : ['Up', 'Right', 'Down', 'Left'];
  Array.from($('lawn').children).forEach((el, id) => {
    const mask = pieces[id];
    let name = mask
      ? tracks.sides
          .map((side, i) => (mask & side ? labels[i] : ''))
          .filter(Boolean)
          .join(' to ')
      : 'Grass';
    if (level.lakes.includes(id)) name = level.tunnels.length ? 'River' : 'Pond';
    else if (level.rocks.includes(id)) name = 'Rock';
    else if (level.water.includes(id)) name = mask ? 'Bridge, ' + name : 'Water';
    else if (level.fixed[id]) name = mask === 15 ? 'Railway crossing' : 'Fixed, ' + name;
    else if (level.tunnels[0]?.includes(id)) name = 'Star tunnel';
    else if (level.tunnels[1]?.includes(id)) name = 'Moon tunnel';
    else if (level.birds.includes(id))
      name = (level.cargo ? (id === level.birds[0] ? 'Apples' : 'Bakery') : mascot) + ', ' + name;
    el.setAttribute('aria-label', name + ', square ' + (id + 1));
    el.disabled = state.phase !== 'building';
  });
}
function update() {
  const before = state.check?.ready;
  state.check = tracks.trace(state.pieces, state.level);
  const win = state.check.ready;
  if (win && !before) {
    state.tool = null;
    railAudio.play('ready');
  }
  const building = state.phase === 'building';
  $('tools').hidden = !building;
  $('finish').hidden = state.phase !== 'done';
  $('restart').hidden = !building;
  $('restart').disabled = !state.pieces.some((mask, id) => mask && !state.level.fixed[id]);
  $('hint').hidden = !building || win;
  $('go').hidden = !win;
  $('undo').disabled = !moves.length;
  for (const name of tools) {
    $(name).hidden = win;
    $(name).setAttribute('aria-pressed', String(name === state.tool));
  }
  describeCells();
  scene.rebuild(state);
  message();
}

function leaveBoard() {
  cancelAnimationFrame(animation);
  controls.cancel();
  board.hidden = true;
  notice = '';
}
function openMap() {
  leaveBoard();
  state.phase = 'map';
  railAudio.music('map');
  worldMap.show(save.tickets, reset, openIsland);
}
function openIsland(item) {
  if (save.tickets < 3) return;
  leaveBoard();
  worldMap.hide();
  state.phase = 'island';
  railAudio.music('island');
  creative.open(save.tickets, openMap, item);
}
function reset(index) {
  if (index > save.tickets || !tracks.levels[index]) return;
  leaveBoard();
  worldMap.hide();
  board.hidden = false;
  moves = [];
  const level = tracks.levels[index];
  const pieces = save.board?.index === index ? save.board.pieces : journey.blank(level);
  Object.assign(state, {
    index,
    level,
    pieces,
    mascot: journey.worlds[Math.floor(index / 10)].mascot,
    phase: 'building',
    tool: null,
    showAfter: performance.now() + 3200,
    check: null,
    hint: null,
    dragIcon: null,
    progress: 0,
    blueProgress: 0,
    boarded: new Map(),
    first: false,
    reward: null
  });
  board.dataset.world = level.tunnels.length ? 'falls' : level.world;
  $('lawn').setAttribute(
    'aria-label',
    journey.worlds[Math.floor(index / 10)].goal +
      ' Draw from the train to the station. Tap pieces to turn them.'
  );
  $('number').textContent = index + 1;
  $('lawn').replaceChildren(
    ...pieces.map((_, id) => {
      const cell = document.createElement('button');
      if (tracks.blocked(id, level)) {
        cell.setAttribute('aria-disabled', 'true');
        cell.tabIndex = -1;
      }
      cell.onclick = (e) => {
        if (e.detail === 0) controls.tap(id);
      };
      return cell;
    })
  );
  railAudio.music(level.world);
  scene.resize(level);
  update();
  animation = requestAnimationFrame(frame);
}

function edit(pieces, sound = 'place') {
  if (pieces.every((p, i) => state.pieces[i] === p)) return;
  moves.push(state.pieces);
  if (moves.length > 120) moves.shift();
  if (state.level.water.some((id) => pieces[id] && !state.pieces[id])) sound = 'bridge';
  state.pieces = pieces;
  state.hint = null;
  notice = '';
  railAudio.play(sound);
  update();
  remember();
}
function undo() {
  if (!moves.length || state.phase !== 'building') return;
  controls.cancel();
  state.pieces = moves.pop();
  state.hint = null;
  notice = '';
  railAudio.play('undo');
  update();
  remember();
}
function hint() {
  if (state.phase !== 'building' || state.check.ready) return;
  controls.cancel();
  if (state.hint) return controls.tap(state.hint.id);
  state.hint = tracks.hint(state.pieces, state.level);
  state.tool = null;
  notice = '';
  railAudio.play('hint');
  update();
}
function prize() {
  const icon = $('prize').querySelector('img');
  const paint = $('prize').querySelector('canvas');
  $('prize').hidden = !state.reward;
  if (!state.reward) return;
  const [item, name] = state.reward;
  $('prize').setAttribute('aria-label', 'Open ' + name);
  $('prize').onclick = state.index === 29 ? () => reset(30) : () => openIsland(item);
  const engine = ['blue', 'gold', 'green'].includes(item);
  icon.hidden = engine;
  paint.hidden = !engine;
  if (engine) {
    const c = paint.getContext('2d');
    c.clearRect(0, 0, 160, 160);
    trainSprites.draw(c, 'engine', 80, 112, 0, 130, item);
  } else icon.src = 'assets/' + item + '.webp';
}
function arrive(now) {
  state.phase = 'done';
  state.first = journey.complete(save, state.index);
  state.reward = null;
  if (state.first) {
    persist();
    state.reward = journey.rewards[save.tickets];
  }
  prize();
  $('next').querySelector('span').textContent = onLastPuzzle() ? 'World map' : 'Next puzzle';
  railAudio.play('arrive');
  if (state.first)
    setTimeout(() => {
      if (state.phase === 'done') railAudio.play('ticket');
    }, 1000);
  scene.burst(-1, now, 32);
  update();
}
function onLastPuzzle() {
  return (state.index + 1) % 10 === 0 || state.index === 30;
}
function ride() {
  if (!state.check.ready || state.phase === 'riding') return;
  controls.cancel();
  state.phase = 'riding';
  state.progress = state.blueProgress = 0;
  state.boarded.clear();
  rideStart = lastTick = performance.now();
  chug = 0;
  state.tunnel = 0;
  railAudio.play('whistle');
  update();
}
function travel(now) {
  const dt = Math.max(0, Math.min(0.06, (now - lastTick) * 0.001));
  lastTick = now;
  const track = scene.track;
  const span = track.end - track.begin;
  const speed = Math.min(
    1,
    Math.max(0, (now - rideStart - 240) / 650),
    Math.sqrt((1 - state.progress) * span + 0.04)
  );
  state.progress = Math.min(1, state.progress + (dt * speed * 2.35) / span);
  const distance = track.begin + span * state.progress;
  // Give the red train a full carriage length of clearance at the crossing.
  if (scene.second) {
    const blue = scene.second;
    const crossing = Number(Object.keys(state.level.fixed).find((id) => state.level.fixed[id] === 15));
    const safe = distance >= (track.stops[crossing] ?? 0) + 1.55;
    const limit = safe
      ? 1
      : ((blue.stops[crossing] ?? blue.end) - 1.12 - blue.begin) / (blue.end - blue.begin);
    state.blueProgress = Math.min(limit, state.blueProgress + (dt * 2.35) / (blue.end - blue.begin));
  }
  if (now > chug && (speed > 0.25 || scene.second)) {
    railAudio.play('chug');
    chug = now + 320;
  }
  if (distance >= track.tunnels[state.tunnel]?.enter) {
    state.tunnel++;
    railAudio.play('tunnel');
  }
  for (const id of state.level.birds) {
    if (!state.boarded.has(id) && distance >= track.stops[id] - 0.32) {
      state.boarded.set(id, now);
      scene.burst(id, now);
      railAudio.play('pickup');
      message();
    }
  }
  if (state.progress === 1 && (!scene.second || state.blueProgress === 1)) arrive(now);
}
function frame(now) {
  if (notice && now >= expires) {
    notice = '';
    message();
  }
  if (state.phase === 'riding') travel(now);
  scene.draw(state, now);
  animation = requestAnimationFrame(frame);
}

function layout() {
  controls.cancel();
  if (creative.active) return creative.layout();
  if (state.phase === 'map') return worldMap.drawTrain(save.tickets);
  scene.resize(state.level);
  scene.rebuild(state);
  describeCells();
}
function init() {
  railAudio.setEnabled(save.sound);
  $('audio').setAttribute('aria-pressed', String(save.sound));
  $('audio').onclick = () => {
    save.sound = railAudio.toggle();
    $('audio').setAttribute('aria-pressed', String(save.sound));
    railAudio.play('rotate');
    persist();
  };
  for (const name of tools) {
    railway.icon($(name).querySelector('canvas'), name);
    $(name).onclick = (e) => {
      if (e.detail === 0) controls.select(name);
    };
  }
  $('map').onclick = openMap;
  $('restart').onclick = () => {
    controls.cancel();
    edit(journey.blank(state.level), 'undo');
  };
  $('undo').onclick = undo;
  $('hint').onclick = hint;
  $('go').onclick = $('replay').onclick = ride;
  $('next').onclick = () => (onLastPuzzle() ? openMap() : reset(state.index + 1));
  addEventListener('pointerdown', (e) => {
    railAudio.unlock();
    if (state.phase === 'building') controls.begin(e);
  });
  addEventListener('pointermove', controls.move);
  addEventListener('pointerup', (e) => {
    railAudio.unlock();
    controls.release(e);
  });
  addEventListener('pointercancel', controls.cancel);
  addEventListener('blur', controls.cancel);
  addEventListener('keydown', (e) => {
    railAudio.unlock();
    if (e.repeat || board.hidden) return;
    if (e.key === 'Escape') openMap();
    if (e.key === 'Backspace' || e.key === 'z') {
      e.preventDefault();
      undo();
    }
    if (e.key === 'h') hint();
    if (e.key === ' ' && state.check.ready && !e.target.closest('button')) {
      e.preventDefault();
      ride();
    }
  });
  addEventListener('resize', layout);
  openMap();
}
scene.ready.then(init);
