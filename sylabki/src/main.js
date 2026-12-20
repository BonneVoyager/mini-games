'use strict';

// Mobile Safari can still start a pinch on a fixed-scale viewport.
if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
  document.addEventListener('gesturestart', (event) => event.preventDefault(), { passive: false });
}

const panel = $('#panel');
const inLesson = () => !$('#lesson').hidden;
let selectedStage, selectedLevel;

// Keep a missing illustration legible, including when it is a choice on a card.
activity.addEventListener('error', ({ target }) => {
  if (!(target instanceof HTMLImageElement)) return;
  if (!target.alt) return target.remove();
  const label = document.createElement('strong');
  label.className = target.className + ' picture-word';
  label.textContent = target.alt;
  target.replaceWith(label);
}, true);

function showPanel(parent) {
  sound.stop();
  replay.classList.remove('speaking');
  $('#parent').hidden = !parent;
  $('#preferences').hidden = parent;
  $('#heading').textContent = parent ? 'Dla rodzica' : 'Ustawienia';
  $('#voice').checked = prefs.voice;
  $('#effects').checked = prefs.effects;
  $('#music').checked = prefs.music;
  if (parent) selectStage(prefs.stage);
  panel.showModal();
  notifyPicker();
  panel.scrollTop = 0;
  $('#close').focus({ preventScroll: true });
}

const sequenceLevels = [
  { title: 'Powtórzenia', example: 'A A i A A A', ready: 'czyta dwa i trzy takie same znaki osobno' },
  { title: 'Pary', example: 'A U i U A', ready: 'czyta dwie różne samogłoski we właściwej kolejności' },
  { title: 'Trójki', example: 'A O U i U A U', ready: 'czyta trzy samogłoski od lewej do prawej' }
];

const guidance = {
  1: 'Powtórzcie dźwięk za lektorką. Potem dziecko wskazuje znak, a na końcu czyta go na głos.',
  2: 'Prowadźcie palec od lewej do prawej. Na każdy znak przypada jeden dźwięk, nawet gdy litery się powtarzają.',
  3: 'Naśladujcie zwierzęta. Potem poproś dziecko o przeczytanie odgłosów bez obrazków.',
  4: 'Czytajcie sylaby w całości, bez literowania. Potem powtórzcie je w innej kolejności.',
  5: 'Przeczytajcie sylaby po kolei, a potem cały wyraz. Zapytaj, co on oznacza.',
  6: 'Najpierw przeczytajcie A i MA. Potem porównajcie MA z AM. Zwróćcie uwagę na kolejność znaków.',
  7: 'Daj dziecku czas na przeczytanie całego zdania. Zapytaj, o kim lub o czym opowiada.'
};

function readiness(stage, level) {
  const key = stages[stage].levels[level - 1];
  switch (stage) {
    case 1:
      return level === vowels.length
        ? 'Dziecko samodzielnie czyta wszystkie sześć samogłosek.'
        : 'Dziecko rozpoznaje i samodzielnie czyta ' + key + '.';
    case 2:
      return 'Dziecko ' + sequenceLevels[level - 1].ready + '.';
    case 3:
      return 'Dziecko samodzielnie czyta oba odgłosy bez obrazków.';
    case 4:
      return 'Dziecko czyta sylaby z literą ' + key[0] + ' w różnej kolejności, bez literowania.';
    case 5:
      return 'Dziecko samodzielnie czyta oba wyrazy i wie, co oznaczają.';
    case 6:
      if (key === 'A MA') return 'Dziecko czyta samogłoskę, a potem całą sylabę.';
      if (level > 5) return 'Dziecko czyta oba wyrazy i rozumie ich znaczenie.';
      return 'Dziecko czyta całe sylaby zakończone na ' + key.at(-1) + ', bez odwracania kolejności.';
    case 7:
      return 'Dziecko samodzielnie czyta zdania i potrafi powiedzieć, o kim lub o czym są.';
  }
}

$('#stages').innerHTML = Object.keys(stages)
  .map((id) => `<button data-stage="${id}">${id}</button>`)
  .join('');

function selectStage(stage) {
  selectedStage = stage;
  const state = prefs.stages[stage];
  const { name, levels, topics } = stages[stage];
  $('#stage-position').textContent = `Etap ${stage} z ${stageCount} · ${name}`;
  $('#milestones').textContent = state.open ? '' : 'Podgląd';
  for (const button of $('#stages').children) {
    const id = Number(button.dataset.stage);
    const locked = !prefs.stages[id].open;
    button.classList.toggle('locked', locked);
    button.title = `Etap ${id} · ${stages[id].name}` + (locked ? ' · Podgląd' : '');
    button.setAttribute('aria-label', button.title);
    button.setAttribute('aria-pressed', String(id === stage));
  }
  $('#instructions').textContent = guidance[stage];
  const choices = $('#levels');
  choices.hidden = !state.open;
  choices.classList.toggle('many', levels.length > 8);
  const columns = stage === 1 || levels.length <= 4 ? levels.length : levels.length > 8 ? 3 : 4;
  choices.style.setProperty('--columns', columns);
  choices.innerHTML = levels
    .map((key, i) => {
      const label = stage === 2 ? key.split('').join(' ') : key;
      const topic = topics?.[i] ?? label;
      return `<button data-level="${i + 1}" title="${topic}" ${i >= state.open ? 'disabled' : ''}>${label}</button>`;
    })
    .join('');
  selectLevel(state.level);
}

function nextForSelection() {
  const state = prefs.stages[selectedStage];
  if (state.open) return state.open === selectedLevel ? nextLesson(prefs, selectedStage) : null;
  const next = nextLesson(prefs, selectedStage - 1);
  return next?.stage === selectedStage ? next : null;
}

function selectLevel(level) {
  selectedLevel = level;
  const stage = selectedStage;
  const state = prefs.stages[stage];
  const key = stages[stage].levels[level - 1];
  const stats = state.stats[key];
  const sequence = stage === 2 ? sequenceLevels[level - 1] : null;
  for (const button of $('#levels').children) {
    button.setAttribute('aria-pressed', String(Number(button.dataset.level) === level));
  }
  const topic = sequence
    ? sequence.title + ' (' + sequence.example + ')'
    : stage === 1
      ? 'Samogłoska ' + key
      : stages[stage].topics[level - 1];
  const score = stats.tries ? ' · Trafienia za pierwszym razem ' + stats.first + ' z ' + stats.tries : '';
  $('#summary').textContent = state.open
    ? topic + ' · Spacery ' + stats.stars + score
    : 'Na początek · ' + topic;

  const next = nextForSelection();
  $('#progression').hidden = !next;
  $('#ready').checked = false;
  $('#unlock').disabled = true;
  const advice = $('#advice');
  advice.hidden = !!next;
  if (next) {
    // When previewing a new stage, confirm the skills from the previous one.
    const previous = next.level === 1 ? next.stage - 1 : next.stage;
    $('#readiness span').textContent = readiness(previous, prefs.stages[previous].open);
    if (next.level === 1) {
      $('#unlock').textContent = `Rozpocznij etap ${next.stage} · ${stages[next.stage].name}`;
    } else if (stage === 1 || sequence) {
      $('#unlock').textContent =
        'Wprowadź ' + (sequence ? sequenceLevels[level].title.toLowerCase() : vowels[level]);
    } else {
      $('#unlock').textContent = 'Dalej · ' + stages[stage].topics[level];
    }
  } else if (!state.open) {
    advice.textContent = `Po ukończeniu etapu ${stage - 1} potwierdź tutaj gotowość dziecka.`;
  } else if (level < state.open) {
    advice.textContent = 'To powtórka. Aby iść dalej, wybierz ostatni dostępny poziom.';
  } else if (prefs.stages[stage + 1]?.open) {
    advice.textContent = `Możecie wrócić do kolejnego etapu, wybierając numer ${stage + 1}.`;
  } else if (stage === stageCount && level === stages[stage].levels.length) {
    advice.textContent = stats.stars
      ? 'Brawo, za wami wszystkie etapy! Możecie wrócić do dowolnego spaceru.'
      : 'To ostatni poziom. Zapytaj dziecko, kto co ma lub lubi. Pozwól mu zajrzeć do zdań.';
  } else {
    advice.textContent = 'Po pierwszym spacerze możesz tutaj potwierdzić gotowość dziecka na kolejny krok.';
  }

  $('#practice').hidden = !state.open;
  const resume = state.level === level && state.walk;
  $('#practice').textContent =
    (resume ? 'Kontynuuj' : 'Zacznij') +
    (stage === 1 ? ' spacer z ' + key : ' · ' + (sequence?.title ?? key));
}

$('#stages').onclick = (e) => {
  if (e.target.dataset.stage) selectStage(Number(e.target.dataset.stage));
};
$('#levels').onclick = (e) => {
  if (e.target.dataset.level) selectLevel(Number(e.target.dataset.level));
};
$('#ready').onchange = (e) => ($('#unlock').disabled = !e.target.checked);
$('#unlock').onclick = () => {
  const next = nextForSelection();
  if (!next || !$('#ready').checked) return;
  panel.close();
  play(next.stage, next.level, true);
};
$('#practice').onclick = () => {
  panel.close();
  play(selectedStage, selectedLevel);
};
$('#settings').onclick = () => showPanel(false);
$('#close').onclick = () => panel.close();
for (const button of document.querySelectorAll('.family')) button.onclick = () => showPanel(true);
for (const key of ['voice', 'effects', 'music']) {
  $('#' + key).onchange = (e) => {
    prefs[key] = e.target.checked;
    saveProgress();
    if (key === 'effects') sound.effect('tap');
    if (key === 'music') syncMenuMusic();
  };
}

const musicToggle = $('#music-toggle');
musicToggle.onclick = () => {
  prefs.music = menuMusic.paused;
  saveProgress();
  syncMenuMusic();
};
menuMusic.onplaying = menuMusic.onpause = () => {
  musicToggle.setAttribute('aria-pressed', String(!menuMusic.paused));
};
document.addEventListener('click', () => {
  if (!$('#welcome').hidden && menuMusic.paused) syncMenuMusic();
});
document.addEventListener('visibilitychange', syncMenuMusic);
window.addEventListener('pagehide', () => menuMusic.pause());
window.addEventListener('pageshow', syncMenuMusic);

panel.addEventListener('close', () => {
  notifyPicker();
  if (!inLesson() || panel.open || !activeStage(prefs).walk || activeStage(prefs).walk.answered) return;
  caption.textContent = lessonPrompt().text;
});
$('#home').onclick = () => showScene('welcome');
$('#play').onclick = $('#again').onclick = () => play();
replay.onclick = () => repeatPrompt(true);
next.onclick = continueWalk;

document.addEventListener('keydown', (e) => {
  if (panel.open || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    showPanel(false);
    return;
  }
  if (!inLesson()) return;
  if (e.key.toLowerCase() === 'r') repeatPrompt(true);
  if (e.key === 'ArrowRight' && !next.hidden) continueWalk();
  if (['1', '2', '3'].includes(e.key)) activity.querySelectorAll('.sign')[Number(e.key) - 1]?.click();
  if (['Enter', ' '].includes(e.key) && e.target === document.body) {
    e.preventDefault();
    if (!next.hidden) continueWalk();
    else if (activity.querySelectorAll('.sign').length === 1) $('.sign').click();
    else repeatPrompt(true);
  }
});
showScene('welcome');
// Only the welcome art blocks play. Lessons keep downloading in the background.
const forest = new Image();
forest.src = 'assets/art/forest.webp';
const welcomeArt = [forest, ...document.querySelectorAll('#welcome img')];
Promise.all(welcomeArt.map(image => image.decode())).then(startup.ready, startup.fail);
preloadMedia();
