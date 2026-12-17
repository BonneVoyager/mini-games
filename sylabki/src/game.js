'use strict';

const $ = (selector) => document.querySelector(selector);
const icon = (name) => '<svg aria-hidden="true"><use href="#icon-' + name + '"></use></svg>';
const stories = {
  a1: 'Lisek ziewa.',
  a2: 'Lisek kołysze misia.',
  u1: 'Tak huczy sowa.',
  u2: 'Wiatr szumi w lesie.',
  i1: 'Tak piszczy myszka.',
  i2: 'Lisek uśmiecha się szeroko.',
  o1: 'Ojej, co za niespodzianka!',
  o2: 'Spójrz, jaki piękny motyl!',
  e1: 'Lisek nie chce już jeść.',
  e2: 'Coś tu liskowi nie pasuje.',
  y1: 'Lisek podnosi ciężki kamień.',
  y2: 'Zaspany lisek się przeciąga.'
};

const activity = $('#activity');
const caption = $('#caption');
const next = $('#next');
const replay = $('#replay');

function showScene(id) {
  sound.stop();
  for (const section of document.querySelectorAll('main > section')) {
    section.hidden = section.id !== id;
  }
  $('#trail').hidden = id !== 'lesson';
  $('#home').hidden = id === 'welcome';
  $('#play span').textContent = prefs.walk ? 'Graj dalej' : 'Graj';
}

function play(level = prefs.level, confirmed = false) {
  if (!startLevel(prefs, level, confirmed)) return;
  saveProgress();
  showScene('lesson');
  showStep();
}

function lessonPrompt() {
  const { index, missed, answered } = prefs.walk;
  const { kind, target, story, choices } = currentStep(prefs.walk);
  const clip = target.toLowerCase();
  if (answered) return { text: kind === 'read' ? target : 'Brawo!', sounds: [clip] };
  if (kind === 'echo') {
    const scene = clip + story;
    return {
      text: stories[scene] + ' Powtórz.',
      sounds: [index === 0 ? 'repeat' : 'listen', 240, scene, 240, clip, 480, 'your']
    };
  }
  if (kind === 'read') {
    return { text: 'Przeczytaj na głos.', sounds: ['read', 1250, 'check'] };
  }
  if (choices.length === 1) {
    return { text: 'Dotknij i powtórz.', sounds: ['single', 270, clip] };
  }
  const cue = missed.length ? 'retry' : ['give', 'trail', 'find'][index % 3];
  const text = cue === 'retry' ? 'Spróbujmy razem.' : 'Pokaż tabliczkę.';
  return { text: prefs.voice ? text : 'Pokaż ' + target + '.', sounds: [cue, 205, clip] };
}

let lastPrompt;
function narrate(line, force = false) {
  const prompt = (force ? sound.replay : sound.say)(...line);
  lastPrompt = prompt;
  replay.classList.toggle('speaking', prefs.voice || force);
  prompt.then(() => {
    if (prompt === lastPrompt) replay.classList.remove('speaking');
  });
}

function repeatPrompt(force = false) {
  narrate(lessonPrompt().sounds, force);
}

function showStep() {
  const walk = prefs.walk;
  const { target, kind, choices, story } = currentStep(walk);
  const trail = $('#trail');
  trail.setAttribute('aria-label', 'Zadanie ' + (walk.index + 1) + ' z ' + walk.steps.length);
  trail.innerHTML =
    walk.steps
      .map((_, i) => '<i class="' + (i === walk.index ? 'here' : i < walk.index ? 'past' : '') + '"></i>')
      .join('') + icon('star');

  activity.className = kind;
  if (kind === 'echo') {
    const scene = target.toLowerCase() + story;
    activity.innerHTML = `
      <img class="story" src="assets/art/story/${scene}.webp" alt="${stories[scene]}">
      <button class="bubble" aria-label="Posłuchaj, ${target}">${target}</button>`;
    $('.bubble').onclick = () => narrate([target.toLowerCase()], true);
  } else {
    const letters = kind === 'read' ? [target] : choices;
    activity.innerHTML = `
      <div class="fox"><img alt="" src="assets/art/fox.webp"></div>
      <div class="signs count-${letters.length}">${letters
        .map(
          (v) => `
        <button class="sign" data-letter="${v}">
          <span>${v}</span>
          ${kind === 'read' ? '<b class="check">' + icon('speaker') + 'Sprawdź</b>' : ''}
        </button>`
        )
        .join('')}</div>`;
    for (const button of activity.querySelectorAll('.sign')) {
      button.onclick = () => answer(button.dataset.letter);
    }
  }
  updateTask();
  repeatPrompt();
}

function updateTask() {
  const walk = prefs.walk;
  const { kind, target } = currentStep(walk);
  next.hidden = kind !== 'echo' && !walk.answered;
  if (kind !== 'echo') {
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
  if (prefs.walk.answered) {
    narrate([letter.toLowerCase()], true);
    return;
  }
  const result = respond(prefs, letter);
  if (!result) return;
  saveProgress();
  updateTask();
  if (result === 'retry') {
    sound.effect('rustle');
    repeatPrompt();
  } else if (result === 'found') {
    sound.effect('right');
    const cheer = prefs.walk.index % 2 ? 'good' : 'good2';
    narrate([cheer, 240, letter.toLowerCase()]);
  } else {
    narrate([letter.toLowerCase()], result === 'reveal');
  }
}

function continueWalk() {
  if (!advance(prefs)) return;
  saveProgress();
  if (prefs.walk) {
    sound.effect('rustle');
    showStep();
  } else {
    showScene('finish');
    sound.effect('finish');
    sound.say('done');
  }
}
