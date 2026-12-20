'use strict';

// Mobile Safari can still start a pinch on a fixed-scale viewport.
if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
  document.addEventListener('gesturestart', (event) => event.preventDefault(), { passive: false });
}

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

// Train motion, passengers and hint animations all use time spent on screen.
let pausedAt = null;
let away = 0;
const boardTime = () => (pausedAt ?? performance.now()) - away;
function pauseGame() {
  if (pausedAt !== null) return;
  pausedAt = performance.now();
  controls.cancel();
  cancelAnimationFrame(animation);
  worldMap.stop();
  creative.pause();
  railAudio.setPaused(true);
}
function resumeGame() {
  if (pausedAt === null || document.hidden) return;
  away += performance.now() - pausedAt;
  pausedAt = null;
  railAudio.setPaused(false);
  if (creative.active) creative.resume();
  else if (state.phase === 'map') worldMap.resume();
  else animation = requestAnimationFrame(frame);
}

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
  journey.remember(save, state.index, state.pieces);
  persist();
}

function say(cue) {
  notice = railNotice(cue);
  expires = boardTime() + 2300;
  railAudio.speak(cue, 220);
  message();
}
function objective() {
  const { level, phase, check, hint, boarded, mascot } = state;
  if (phase === 'done') {
    if (state.first && state.index === tracks.levels.length - 1)
      return railText('All 40 tickets!', 'Masz 40 biletów!');
    if (state.reward) {
      const name = railNames.reward(state.reward);
      return railText(name + ' unlocked!', 'Nagroda: ' + name + '!');
    }
    if (level.second) return railText('Both trains are home!', 'Oba pociągi na stacji!');
    if (state.first) return railText('Ticket earned!', 'Masz złoty bilet!');
    return railText('Great ride!', 'Ale jazda!');
  }
  if (phase === 'riding') {
    if (level.second) return railText('All aboard!', 'Wsiadamy!');
    if (boarded.size === level.birds.length) return railText('To the station!', 'Na stację!');
    if (level.cargo)
      return boarded.size
        ? railText('To the bakery!', 'Do piekarni!')
        : railText('Let’s get apples!', 'Po jabłka!');
    return railText('All aboard!', 'Wsiadamy!');
  }
  if (check.ready) return railText('Ready to roll!', 'Ruszamy!');
  if (notice) return notice;
  if (hint)
    return hint.piece
      ? railText('Tap the glowing piece', 'Dotknij świecącego toru')
      : railText('Tap to lift the bridge', 'Dotknij mostu z krzyżykiem');
  if (level.second) {
    if (check.wrongStation || check.second.wrongStation)
      return railText('Check the signs!', 'Sprawdź znaki na stacjach!');
    if (check.arrived) return railText('Now the blue train!', 'Teraz niebieski pociąg!');
    if (check.second.arrived) return railText('Now the red train!', 'Teraz czerwony pociąg!');
    if (level.bridges) return railText('Build bridges!', 'Zbuduj mosty!');
    if (level.crossing != null) return railText('Over and under!', 'Górą i dołem!');
    return railText('Match the signs!', 'Połącz takie same znaki!');
  }
  const [first, second] = level.birds;
  if (level.cargo) {
    const a = check.route.indexOf(first),
      b = check.route.indexOf(second);
    if (b >= 0 && (a < 0 || b < a)) return railText('Apples first!', 'Najpierw jabłka!');
    if (a < 0) return railText('Collect the apples!', 'Zabierz jabłka!');
    if (b < 0) return railText('Next, the bakery!', 'Teraz do piekarni!');
    return railText('Now to the station!', 'Teraz na stację!');
  }
  const left = level.birds.filter((id) => !check.route.includes(id)).length;
  if (left === 0) return railText('Now to the station!', 'Teraz na stację!');
  if (state.tool) return railText('Tap to place or turn', 'Dotknij, by ułożyć lub obrócić');
  if (check.arrived) return railText('Someone’s waiting!', 'Ktoś jeszcze czeka!');
  if (level.tunnels.length && !scene.track.tunnels.length)
    return railText('Match the tunnels!', 'Połącz takie same tunele!');
  if (level.bridges && !level.water.some((id) => state.pieces[id]))
    return railText('Bridge the water!', 'Zbuduj most!');
  if (left === 1) {
    if (level.birds.length === 1)
      return railText(
        'Pick up the ' + mascot + '!',
        { bunny: 'Zabierz króliczka!', puffin: 'Zabierz maskonura!', fox: 'Zabierz liska!' }[mascot]
      );
    return railText(
      'One more ' + mascot + '!',
      'Jeszcze jeden ' + railNames.item(mascot).toLowerCase() + '!'
    );
  }
  return railText(
    'Pick up the ' + { bunny: 'bunnies', puffin: 'puffins', fox: 'foxes' }[mascot] + '!',
    { bunny: 'Zabierz króliczki!', puffin: 'Zabierz maskonury!', fox: 'Zabierz liski!' }[mascot]
  );
}
function message() {
  const { level, phase } = state;
  const pic = (name) => '<img src="assets/' + name + '.webp" alt="' + railNames.item(name) + '" />';
  let icons = '';
  if (phase === 'done') icons = pic('ticket');
  else if (level.cargo) {
    icons =
      pic('apples') +
      ' → ' +
      pic('bakery') +
      '<span class="delivery"> → ' +
      pic(state.delivery) +
      ' → ' +
      pic('station') +
      '</span>';
  } else if (level.bridges) {
    const left = level.bridges - level.water.filter((id) => state.pieces[id]).length;
    icons =
      '<svg aria-label="' +
      railText('Bridges left', 'Pozostałe mosty') +
      '" viewBox="0 0 42 38"><path fill="#35b3cb" d="M1 27q6 5 10 0t10 0t10 0t10 0v7H1z"/><path fill="#bc6525" d="M2 25V10h38v15h-7a12 11 0 0 0-24 0z"/><path fill="#fdad3d" d="M0 7h42v6H0z"/></svg><b>' +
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
  const labels = railText(['Up', 'Right', 'Down', 'Left'], ['Góra', 'Prawo', 'Dół', 'Lewo']);
  if (scene.tall) labels.unshift(labels.pop());
  Array.from($('lawn').children).forEach((el, id) => {
    const mask = pieces[id];
    let name = mask
      ? tracks.sides
          .map((side, i) => (mask & side ? labels[i] : ''))
          .filter(Boolean)
          .join(railText(' to ', ' – '))
      : level.second
        ? railText('Snow', 'Śnieg')
        : railText('Grass', 'Trawa');
    if (level.lakes.includes(id))
      name = level.tunnels.length ? railText('River', 'Rzeka') : railText('Pond', 'Staw');
    else if (level.rocks.includes(id)) name = railText('Rock', 'Skała');
    else if (level.water.includes(id))
      name = mask ? railText('Bridge, ', 'Most, ') + name : railText('Water', 'Woda');
    else if (level.fixed[id])
      name =
        mask === 15
          ? railText('Railway crossing', 'Skrzyżowanie torów')
          : railText('Fixed, ', 'Stały tor, ') + name;
    else if (level.tunnels[0]?.includes(id)) name = railText('Star tunnel', 'Tunel z gwiazdką');
    else if (level.tunnels[1]?.includes(id)) name = railText('Moon tunnel', 'Tunel z księżycem');
    else if (level.birds.includes(id))
      name =
        railNames.item(level.cargo ? (id === level.birds[0] ? 'apples' : 'bakery') : mascot) + ', ' + name;
    if (level.second) {
      if (id === level.start) name = railText('Red train, star', 'Czerwony pociąg, gwiazdka') + ', ' + name;
      if (id === level.end) name = railText('Star station', 'Stacja z gwiazdką') + ', ' + name;
      if (id === level.second.start)
        name = railText('Blue train, moon', 'Niebieski pociąg, księżyc') + ', ' + name;
      if (id === level.second.end) name = railText('Moon station', 'Stacja z księżycem') + ', ' + name;
    }
    el.setAttribute('aria-label', name + railText(', square ', ', pole ') + (id + 1));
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
  if (building) {
    const cue = railStory.guidance(state);
    const canKeepBuilding = cue === 'station' || cue === 'bakery' || cue === 'turn';
    if (cue !== state.cue || canKeepBuilding) {
      state.cue = cue;
      // Give a child already drawing towards the next stop time to finish.
      const delay = canKeepBuilding || cue === 'ready' ? 1600 : state.hint ? 240 : 550;
      if (cue) railAudio.speak(cue, delay);
      else railAudio.cancelPrompt();
    }
  }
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
  railAudio.quiet();
  cancelAnimationFrame(animation);
  controls.cancel();
  board.hidden = true;
  notice = '';
}
function openMap() {
  leaveBoard();
  state.phase = 'map';
  railAudio.music('map');
  worldMap.show(save, reset, openIsland);
}
function openIsland(item) {
  if (save.tickets < 3) return;
  leaveBoard();
  worldMap.hide();
  state.phase = 'island';
  railAudio.music('island');
  creative.open(save.tickets, openMap, item);
  railAudio.speak('creative', 300);
}
function reset(index) {
  if (index > save.tickets || !tracks.levels[index]) return;
  leaveBoard();
  worldMap.hide();
  board.hidden = false;
  moves = [];
  const level = tracks.levels[index];
  const saved = index === save.tickets ? save.board : save.replay;
  const pieces = saved?.index === index ? saved.pieces : journey.blank(level);
  Object.assign(state, {
    index,
    level,
    pieces,
    mascot: journey.worlds[Math.floor(index / 10)].mascot,
    delivery: railStory.delivery(index),
    cue: undefined,
    celebration: (index + Math.floor(index / 3)) % 3,
    phase: 'building',
    tool: null,
    showAfter: boardTime() + 3200,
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
    railNames.world(Math.floor(index / 10)).goal +
      railText(
        ' Draw from the train to the station. Tap pieces to turn them.',
        ' Narysuj tor od pociągu do stacji. Dotknij toru, żeby go obrócić.'
      )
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
  if (!state.cue) railAudio.speak(railStory.opening(state), 250);
  animation = requestAnimationFrame(frame);
}

function edit(pieces, sound = 'place') {
  if (pieces.every((p, i) => state.pieces[i] === p)) return;
  if (notice) railAudio.cancelPrompt();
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
  const [item] = state.reward;
  const name = railNames.reward(state.reward);
  $('prize').setAttribute('aria-label', railText('Open ' + name, 'Otwórz nagrodę. ' + name));
  $('prize').onclick = state.index === 29 ? () => reset(30) : () => openIsland(item);
  const engine = state.reward[2] === 'color';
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
  persist();
  state.reward = state.first ? journey.rewards[save.tickets] : null;
  prize();
  $('next').querySelector('span').textContent = onLastPuzzle()
    ? railText('World map', 'Mapa')
    : railText('Next puzzle', 'Kolejna trasa');
  state.arrivedAt = now;
  railAudio.play('arrive', state.celebration);
  railAudio.speak(railStory.arrival(state), 350);
  if (state.first)
    setTimeout(() => {
      if (state.phase === 'done' && state.arrivedAt === now) railAudio.play('ticket');
    }, 1000);
  scene.celebrate(state, now);
  update();
}
function onLastPuzzle() {
  return (state.index + 1) % 10 === 0;
}
function ride() {
  if (!state.check.ready || state.phase === 'riding') return;
  railAudio.quiet({ departing: true });
  if (state.phase === 'done') state.celebration = (state.celebration + 1) % 3;
  controls.cancel();
  state.phase = 'riding';
  state.progress = state.blueProgress = 0;
  state.boarded.clear();
  rideStart = lastTick = boardTime();
  chug = 0;
  state.tunnel = 0;
  railAudio.play('whistle');
  if (state.celebration === 0) railAudio.speak(state.index % 2 ? 'toot' : 'aboard', 600);
  update();
}
function travel(now) {
  const dt = Math.max(0, Math.min(0.06, (now - lastTick) * 0.001));
  lastTick = now;
  const track = scene.track;
  const elapsed = now - rideStart;
  state.progress = railway.advance(track, state.progress, dt, elapsed);
  const distance = track.begin + (track.end - track.begin) * state.progress;
  if (scene.second) {
    // At an overpass wait until the entire red carriage has cleared the crossing.
    const { crossing } = state.level;
    const wait = crossing != null && distance < track.stops[crossing] + 1.55;
    const stop = wait ? scene.second.stops[crossing] - 1.12 : scene.second.end;
    state.blueProgress = railway.advance(scene.second, state.blueProgress, dt, elapsed, stop);
  }
  if (now > chug && elapsed > 400) {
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
      if (state.level.cargo && state.boarded.size === 2) {
        railAudio.play('oven');
        railAudio.speak(state.delivery, 240);
      } else {
        railAudio.play('pickup', state.boarded.size - 1);
      }
      message();
    }
  }
  if (state.progress === 1 && (!scene.second || state.blueProgress === 1)) arrive(now);
}
function frame() {
  if (pausedAt !== null) return;
  const now = boardTime();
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
  if (state.phase === 'map') return worldMap.layout();
  scene.resize(state.level);
  scene.rebuild(state);
  describeCells();
}
function init() {
  $('world').classList.toggle('embedded', window.name === 'mini-games' && window.parent !== window);
  languagePicker(() => {
    persist();
    openMap();
    railAudio.play('place');
  });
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
  document.addEventListener('visibilitychange', () => document.hidden ? pauseGame() : resumeGame());
  addEventListener('pagehide', pauseGame);
  addEventListener('pageshow', resumeGame);
  openMap();
  if (document.hidden) pauseGame();
}

// Follow the same map as #world, even if the tablet turns during the download.
function waitForMap() {
  const portrait = matchMedia('(max-aspect-ratio: 9/10)');
  const atlas = new Image();
  function update() {
    atlas.src = portrait.matches ? 'assets/map-tall.webp' : 'assets/map.webp';
  }
  return new Promise((resolve, reject) => {
    atlas.onload = resolve;
    atlas.onerror = reject;
    portrait.addEventListener('change', update);
    update();
  }).finally(() => portrait.removeEventListener('change', update));
}

scene.ready.then(waitForMap).then(init).then(startup.ready, startup.fail);
