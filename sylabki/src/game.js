'use strict';

const $ = (selector) => document.querySelector(selector);
const icon = (name) => '<svg aria-hidden="true"><use href="#icon-' + name + '"></use></svg>';
const activity = $('#activity');
const caption = $('#caption');
const next = $('#next');
const replay = $('#replay');

function syncMenuMusic() {
  if (!prefs.music || document.hidden || $('#welcome').hidden) {
    menuMusic.pause();
  } else if (menuMusic.paused) {
    // Autoplay may need a gesture. A click in the menu retries playback.
    menuMusic.play().catch(() => {});
  }
}

function notifyPicker() {
  if (window.name === 'mini-games') {
    window.parent.postMessage({ gameMenu: !$('#welcome').hidden && !$('#panel').open }, '*');
  }
}

function showScene(id) {
  sound.stop();
  for (const section of document.querySelectorAll('main > section')) {
    section.hidden = section.id !== id;
  }
  const scene = id === 'lesson' && activeStage(prefs).walk?.scene;
  document.body.style.setProperty(
    '--landscape',
    scene && scene !== 'forest' ? 'url("' + pictureSource('woods/' + scene) + '")' : 'none'
  );
  $('#trail').hidden = id !== 'lesson';
  $('#home').hidden = id === 'welcome';
  $('#music-toggle').hidden = id !== 'welcome';
  $('#stage-label').hidden = id !== 'welcome';
  $('#stage-label').textContent = 'Etap ' + prefs.stage + ' · ' + stages[prefs.stage].name;
  $('#play span').textContent = activeStage(prefs).walk ? 'Graj dalej' : 'Graj';
  if (id !== 'lesson') activity.replaceChildren();
  notifyPicker();
  syncMenuMusic();
}

const currentView = () => stages[prefs.stage];

function play(stage = prefs.stage, level = activeStage(prefs).level, confirmed = false) {
  if (!startLesson(prefs, stage, level, confirmed)) return;
  saveProgress();
  showScene('lesson');
  showStep();
}

function lessonPrompt() {
  const walk = activeStage(prefs).walk;
  if (!walk.answered) return currentStep(walk).game ? playPrompt(walk) : currentView().prompt(walk);
  const { kind, target } = currentStep(walk);
  return {
    text: kind === 'read' ? (prefs.stage === 2 ? target.split('').join(' ') : target) : 'Brawo!',
    sounds: currentView().pronounce(target)
  };
}

function signScene(
  { kind, target, choices },
  label,
  companion = '<div class="fox"><img alt="" src="assets/art/fox.webp"></div>'
) {
  const signs = choices ?? [target];
  return `
    ${companion}
    <div class="signs count-${signs.length}">${signs
      .map(
        (value) => `
        <button class="sign" data-letter="${value}">
          ${label(value)}
          ${kind === 'read' ? '<b class="check">' + icon('speaker') + 'Sprawdź</b>' : ''}
        </button>`
      )
      .join('')}</div>`;
}

// The same unit that is spoken is marked on the board. During a choice the
// caller passes guide=false so playback never indicates the right answer.
function speakUnits(target, cues, guide = true, pause = 235) {
  const markers = guide ? activity.querySelectorAll(`.sign[data-letter="${target}"] .sound`) : [];
  const parts = [];
  for (const [i, cue] of cues.entries()) {
    if (i) parts.push(pause);
    const marker = markers[i];
    parts.push(
      marker
        ? {
            cue,
            onStart: () => marker.classList.add('speaking'),
            onEnd: () => marker.classList.remove('speaking')
          }
        : cue
    );
  }
  return parts;
}

function speakSyllables(target, guide) {
  return speakUnits(target, target.split(' ').map(syllableClip), guide);
}

function pronounceWord(target, guide) {
  const word = 'words/' + target.toLowerCase();
  if (currentStep(activeStage(prefs).walk).kind !== 'echo') return [word];
  return [...speakUnits(target, wordParts(target).map(syllableClip), guide), 410, word];
}

function readingPrompt(walk) {
  const { kind, target, mode } = currentStep(walk);
  const view = currentView();
  if (kind === 'echo') {
    const join = view.slug === 'words' || !!longerWords[target];
    return {
      text: join ? 'Połącz sylaby w wyraz.' : 'Posłuchaj i powtórz.',
      sounds: [join ? 'join' : 'repeat', 260, ...view.pronounce(target), 540, 'your']
    };
  }
  if (kind === 'read') return { text: 'Przeczytaj na głos.', sounds: ['read', 1450, 'check'] };
  const retry = walk.missed.length > 0;
  const again = retry ? ['retry', 250] : [];
  if (mode === 'picture') return { text: 'Wybierz obrazek.', sounds: [...again, 'choose'] };
  if (mode === 'label') return { text: 'Wybierz napis.', sounds: [...again, 'pick'] };
  if (mode === 'question') {
    const { text, cue } = questionFor(currentStep(walk));
    return { text, sounds: [...again, cue] };
  }
  return {
    text: prefs.voice
      ? retry
        ? 'Spróbujmy razem.'
        : 'Wskaż tabliczkę.'
      : 'Pokaż ' + target + (target.endsWith('.') ? '' : '.'),
    sounds: [retry ? 'retry' : 'sequences/show', 310, ...view.pronounce(target, false)]
  };
}

function wordPicture(target) {
  return { path: 'words/' + target.toLowerCase(), alt: target };
}

function readingPicture(value, className = '') {
  const { path, alt } = currentView().picture(value);
  return `<img class="${className}" alt="${alt}" src="${pictureSource(path)}">`;
}

function readingText(value, model) {
  const sentence = value.endsWith('.');
  const word = model && (currentView().slug === 'words' || !!longerWords[value]);
  const units = sentence
    ? value.match(/[^.]+\./g).map((line) => line.trim())
    : word
      ? wordParts(value)
      : value.split(' ');
  const longest = sentence ? Math.max(...units.map((line) => line.length)) : value.length;
  const scale = Math.min(0.23, 1.05 / longest);
  const parts = units.map((unit) => '<i class="sound">' + unit + '</i>');
  return `<span class="print ${sentence ? 'lines' : ''}" style="--scale:${scale}">${parts.join(word ? '' : ' ')}</span>`;
}

function readingScene(step) {
  const { kind, mode, target, story, choices } = step;
  if (mode === 'picture' || mode === 'question') {
    const title = readingText(mode === 'question' ? story : target, false);
    const clue = '<div class="clue">' + title + '</div>';
    return `${step.game === 'basket' ? basketScene(clue, step.target) : clue}
      <div class="cards">${choices
        .map((value) => `<button class="sign card" data-letter="${value}">${readingPicture(value)}</button>`)
        .join('')}</div>`;
  }
  const model = kind === 'echo';
  const illustrate = mode === 'label' || (model && currentView().picture?.(target));
  const companion = illustrate ? readingPicture(target, 'story') : undefined;
  return signScene(step, (value) => readingText(value, model), companion);
}

let lastPrompt;
function narrate(line, force = false) {
  const prompt = (force ? sound.replay : sound.say)(...line);
  lastPrompt = prompt;
  replay.classList.toggle('speaking', prefs.voice || force);
  prompt.then((result) => {
    if (prompt !== lastPrompt) return;
    replay.classList.remove('speaking');
    if (result !== 'missing' || !inLesson()) return;
    const walk = activeStage(prefs).walk;
    const { kind, target, game, mode } = currentStep(walk);
    // A missing voice clip must not leave the child guessing which sign to tap.
    if (walk.answered || kind !== 'point' || mode || game === 'owl') return;
    const verb = game === 'mushrooms' ? 'Zbierz' : game ? 'Ułóż' : 'Pokaż';
    caption.textContent = verb + ' ' + target + (target.endsWith('.') ? '' : '.');
  });
}

function repeatPrompt(force = false) {
  narrate(lessonPrompt().sounds, force);
}

function showStep(speak = true) {
  const walk = activeStage(prefs).walk;
  const { target, kind } = currentStep(walk);
  const trail = $('#trail');
  trail.setAttribute('aria-label', 'Zadanie ' + (walk.index + 1) + ' z ' + walk.steps.length);
  trail.innerHTML =
    walk.steps
      .map((_, i) => '<i class="' + (i === walk.index ? 'here' : i < walk.index ? 'past' : '') + '"></i>')
      .join('') + icon('star');

  const view = currentView();
  activity.className = kind + ' ' + view.slug;
  if (prefs.stage > 1) activity.classList.add('boards');
  const step = currentStep(walk);
  if (step.tiles) {
    activity.className = 'puzzle ' + step.game;
    activity.innerHTML = playBoard(walk);
    for (const [index, button] of activity.querySelectorAll('button').entries())
      button.onclick = () => tapPiece(index);
  } else {
    activity.innerHTML = view.render(step);
    for (const button of activity.querySelectorAll('button')) {
      button.onclick =
        kind === 'echo' ? () => narrate(view.pronounce(target), true) : () => answer(button.dataset.letter);
    }
  }
  updateTask();
  if (speak && !panel.open) repeatPrompt();
}

function updateTask() {
  const walk = activeStage(prefs).walk;
  const { kind, target } = currentStep(walk);
  next.hidden = kind !== 'echo' && !walk.answered;
  if (kind !== 'echo' && !currentStep(walk).tiles) {
    for (const button of activity.querySelectorAll('.sign')) {
      const v = button.dataset.letter;
      button.disabled = walk.missed.includes(v) || (walk.answered && v !== target);
      if (walk.answered && v === target) {
        if (kind === 'point') {
          button.classList.add('right');
          button.insertAdjacentHTML('beforeend', '<b class="tick">' + icon('tick') + '</b>');
        } else {
          button.querySelector('b').innerHTML = icon('speaker') + 'Posłuchaj';
        }
      }
    }
  }
  caption.textContent = lessonPrompt().text;
}

function answer(letter) {
  if (activeStage(prefs).walk.answered) {
    narrate(currentView().pronounce(letter), true);
    return;
  }
  const result = respond(prefs, letter);
  if (!result) return;
  saveProgress();
  if (currentStep(activeStage(prefs).walk).game === 'basket') showStep(false);
  else updateTask();
  if (result === 'retry') {
    sound.effect('rustle');
    repeatPrompt();
  } else if (result === 'found') {
    sound.effect('right');
    const cheer = activeStage(prefs).walk.index % 2 ? 'good' : 'good2';
    narrate([cheer, 240, ...currentView().pronounce(letter)]);
  } else {
    narrate(currentView().pronounce(letter), result === 'reveal');
  }
}

function continueWalk() {
  if (!advance(prefs)) return;
  saveProgress();
  if (activeStage(prefs).walk) {
    sound.effect('rustle');
    showStep();
  } else {
    showScene('finish');
    sound.effect('finish');
    const final = prefs.stage === stageCount && activeStage(prefs).level === currentView().levels.length;
    $('#finish h2').textContent = final ? 'Brawo!' : 'Udało się!';
    sound.say(final ? 'sentences/finishbook' : 'done');
  }
}
