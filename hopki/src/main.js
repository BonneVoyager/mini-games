// Mobile Safari can still start a pinch on a fixed-scale viewport.
if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
  document.addEventListener('gesturestart', (event) => event.preventDefault(), { passive: false });
}

const HopUI = (() => {
  const icons = {
    back: '<path d="M20 12H4m7-7-7 7 7 7"/>',
    next: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
    check: '<path d="m4 12 5 5L20 6"/>',
    undo: '<path d="M5 8h10a6 6 0 0 1 0 12h-5M8 3 3 8l5 5"/>',
    sound: '<path d="M15.5 8Q19 12 15.5 16M19 4Q26 12 19 20" stroke-width="2.1"/>',
    mute: '<path d="m16 9 6 6m-6 0 6-6" stroke-width="2.6"/>',
    star: '<path fill="currentColor" stroke="none" d="M10.6 2Q12 -1 13.4 2L16 7.3 22 8.2Q24 8.5 22.8 10.5L18.3 15 19.3 21.3Q19.6 23.6 17.3 22.4L12 19.5 6.7 22.4Q4.4 23.6 4.7 21.3L5.7 15 1.2 10.5Q0 8.5 2 8.2L8 7.3Z"/>',
  };
  function icon(name) {
    const speaker = name === 'mute' || name === 'sound'
      ? '<path stroke-width="1.8" d="M2 9H6L11 4V20L6 15H2Z" fill="currentColor"/>' : '';
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.9"
      stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${speaker}${icons[name]}</svg>`;
  }
  return { icon };
})();

(() => {
  const categories = [
    { base: HopColor, extra: HopColorExtra, games: ['free', 'signs', 'mirror', 'mix', 'recall', 'glass'] },
    { base: HopLogic, extra: HopLogicExtra, games: ['odd', 'differences', 'maze', 'pairs', 'lights', 'detective'] },
    { base: HopPuzzle, extra: HopPuzzleExtra, games: ['jigsaw', 'turn', 'strips', 'tangram', 'slide', 'layers'] },
    { base: HopBuild, extra: HopBuildExtra, games: ['blocks', 'pattern', 'story', 'ice', 'sort', 'bridge'] },
  ];
  const byId = id => document.getElementById(id);
  const main = document.querySelector('main');
  const home = byId('home');
  const menu = byId('menu');
  const stage = byId('stage');
  const heading = byId('heading');
  const back = byId('back');
  const languages = byId('language');
  const sound = byId('sound');
  const cards = home.querySelectorAll('button');
  const choices = menu.querySelector('.choices');
  const difficulty = main.querySelector('.levels');
  const levels = difficulty.querySelectorAll('button');
  const timer = HopSession.timer();
  let category;
  let cleanup;
  let promptId;
  let language = 'pl';
  let labels;
  let muted = false;
  let level = 0;
  let savedProgress;
  try {
    if (localStorage.getItem('hopki.language') === 'en') language = 'en';
    muted = localStorage.getItem('hopki.muted') === 'true';
    const saved = Number(localStorage.getItem('hopki.level'));
    if ([0, 1, 2].includes(saved)) level = saved;
    savedProgress = JSON.parse(localStorage.getItem('hopki.progress'));
  } catch { /* A damaged save or disabled storage starts a fresh session. */ }
  const progress = HopSession.restore(savedProgress, categories.flatMap(group => group.games));

  function save(key, value) {
    try { localStorage.setItem('hopki.' + key, value); } catch { /* Session only. */ }
  }

  function showSound() {
    HopSound.mute(muted);
    sound.innerHTML = HopUI.icon(muted ? 'mute' : 'sound');
    sound.setAttribute('aria-label', muted ? labels.unmute : labels.mute);
    sound.setAttribute('aria-pressed', String(!muted));
  }

  function showLanguage() {
    labels = HopLabels[language];
    HopSound.setLanguage(language);
    document.documentElement.lang = language;
    languages.setAttribute('aria-label', labels.language);
    for (const button of languages.children) button.setAttribute('aria-pressed', button.lang === language);
    const picker = byId('game-picker');
    picker.title = labels.gamePicker;
    picker.setAttribute('aria-label', labels.gamePicker);
    back.setAttribute('aria-label', labels.back);
    home.setAttribute('aria-label', labels.choose);
    difficulty.setAttribute('aria-label', labels.difficulty);
    cards.forEach((card, i) => { card.firstChild.textContent = labels.categories[i]; });
    levels.forEach((button, i) => {
      button.innerHTML = `<span aria-hidden="true">${HopUI.icon('star').repeat(i + 1)}</span>${labels.levels[i]}`;
    });
    showSound();
  }

  function endActivity() {
    cleanup?.();
    cleanup = undefined;
  }

  function screen(name) {
    endActivity();
    HopSound.stop();
    promptId = null;
    byId('instruction').textContent = '';
    document.body.dataset.screen = name;
    home.hidden = name !== 'home';
    showPickerLink(!home.hidden);
    if (!home.hidden) cards.forEach((card, i) => {
      card.setAttribute('aria-current', String(categories[i].games.includes(progress.last)));
    });
    menu.hidden = name !== 'menu';
    stage.hidden = name !== 'play';
    languages.hidden = home.hidden;
    difficulty.hidden = !stage.hidden;
    back.hidden = !home.hidden;
    heading.hidden = !home.hidden;
    heading.replaceChildren();
    byId('burst').replaceChildren();
    stage.replaceChildren();
    stage.inert = false;
    if (home.hidden) heading.focus({ preventScroll: true });
  }

  function showLevels() {
    levels.forEach((button, i) => button.setAttribute('aria-pressed', level === i));
  }

  function activityName(id) {
    return level === 2 && labels.hard[id] ? labels.hard[id] : labels.games[id];
  }

  function engineFor(game) {
    return game < 3 ? categories[category].base : categories[category].extra;
  }

  function openMenu(i) {
    category = i;
    const { games } = categories[i];
    screen('menu');
    document.body.dataset.category = i;
    heading.textContent = cards[i].textContent;
    choices.replaceChildren();
    games.forEach((id, j) => {
      const button = document.createElement('button');
      button.className = 'choice';
      button.setAttribute('aria-current', String(id === progress.last));
      button.innerHTML = `<span aria-hidden="true">${engineFor(j).preview(j)}</span><b>${activityName(id)}</b>`;
      button.onclick = () => play(j);
      choices.append(button);
    });
  }

  function retry(element) {
    if (!element || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    element.animate([0, -5, 5, -3, 0].map(x => ({ translate: x + 'px' })), { duration: 280 });
  }

  function celebrate() {
    const burst = byId('burst');
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for (let i = 0; i < 38; i++) {
      const bit = document.createElement('i');
      bit.style.left = Math.random() * 100 + '%';
      bit.style.animationDelay = Math.random() * 0.6 + 's';
      bit.onanimationend = () => bit.remove();
      burst.append(bit);
    }
  }

  function play(game) {
    const id = categories[category].games[game];
    screen('play');
    const key = id + '.' + level;
    const round = progress.rounds[key] || 0;
    if (progress.last !== id) {
      progress.last = id;
      save('progress', JSON.stringify(progress));
    }
    promptId = id;
    byId('instruction').textContent = HopSound.prompt(id, level).text;
    const title = text => {
      heading.innerHTML = '<button class="repeat"></button>';
      heading.firstChild.textContent = text;
      heading.firstChild.setAttribute('aria-label', text + '. ' + labels.repeat);
      heading.firstChild.onclick = () => HopSound.say(id, level);
    };
    title(activityName(id));
    function win() {
      if (promptId !== id || stage.inert) return;
      endActivity();
      progress.rounds[key] = round + 1;
      save('progress', JSON.stringify(progress));
      stage.inert = true;
      promptId = null;
      const cheer = HopSound.nextCheer();
      byId('instruction').textContent = '';
      heading.innerHTML = `<span class="praise">${HopUI.icon('star')} ${HopSound.prompts[cheer]}</span>
        <button class="next">${labels.next} ${HopUI.icon('next')}</button>`;
      heading.lastElementChild.onclick = () => play(game);
      heading.lastElementChild.focus({ preventScroll: true });
      HopSound.say(cheer);
      HopSound.chime([523, 659, 784, 1047]);
      celebrate();
    }
    cleanup = engineFor(game).start({ stage, level, game, round, language, title, win, good: HopSound.chime, retry, timer });
    HopSound.say(id, level);
  }

  function goBack() {
    if (!stage.hidden) openMenu(category);
    else if (!menu.hidden) {
      screen('home');
      choices.replaceChildren();
      delete document.body.dataset.category;
      cards[category].focus({ preventScroll: true });
    }
  }

  // SVG images supply jigsaws and previews. Other picture boards also
  // display their tile source as an HTML model image.
  function replaceMissingPicture(event) {
    const src = event.target.getAttribute('src') || event.target.getAttribute('href');
    if (category !== 2 || !HopPuzzle.skipPicture(src)) return;
    if (!menu.hidden) openMenu(category);
    else if (promptId) play(categories[category].games.indexOf(promptId));
  }
  choices.addEventListener('error', replaceMissingPicture, true);
  stage.addEventListener('error', replaceMissingPicture, true);

  back.innerHTML = HopUI.icon('back');
  back.onclick = goBack;
  for (const button of languages.children) {
    button.onclick = () => {
      if (language === button.lang) return;
      language = button.lang;
      save('language', language);
      showLanguage();
    };
  }
  document.addEventListener('keydown', event => {
    if (!main.inert && event.key === 'Escape') goBack();
  });
  function pause(value) {
    if (main.inert === value) return;
    timer.pause(value);
    HopSound.pause(value);
    main.inert = value;
    for (const effect of main.getAnimations({ subtree: true })) {
      if (value) effect.pause();
      else if (effect.playState === 'paused') effect.play();
    }
  }
  const syncVisibility = () => pause(document.hidden);
  document.addEventListener('visibilitychange', syncVisibility);
  window.addEventListener('pagehide', () => pause(true));
  window.addEventListener('pageshow', syncVisibility);
  syncVisibility();
  sound.onclick = () => {
    muted = !muted;
    save('muted', muted);
    showSound();
    if (!muted && promptId) HopSound.say(promptId, level);
    else HopSound.chime();
  };
  cards.forEach((card, i) => {
    card.onclick = () => {
      HopSound.chime([523, 659]);
      openMenu(i);
    };
  });
  levels.forEach((button, i) => {
    button.onclick = () => {
      level = i;
      save('level', i);
      showLevels();
      if (!menu.hidden) {
        categories[category].games.forEach((id, j) => {
          choices.children[j].querySelector('b').textContent = activityName(id);
        });
      }
      HopSound.chime([523, 659, 784].slice(0, i + 1));
    };
  });
  showLevels();
  showLanguage();
  screen('home');
  // The logo and all four category pictures share one sprite sheet.
  const artwork = new Image();
  artwork.src = 'assets/menu.webp';
  artwork.decode().then(startup.ready, startup.fail);
})();
