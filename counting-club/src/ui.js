'use strict';

const $ = (s) => document.querySelector(s),
  app = $('#app'),
  scene = $('#scene'),
  panel = $('#panel'),
  nav = $('#nav');

const portrait = matchMedia('(max-aspect-ratio:11/10)'),
  reduced = matchMedia('(prefers-reduced-motion:reduce)');

const paths = {
  play: 'M4 4Q4 1 7 2L22 11Q23 12 22 13L7 22Q4 23 4 20Z',
  speaker: 'M2 9Q2 8 3 8H6L11 4Q13 3 13 5V19Q13 21 11 20L6 16H3Q2 16 2 15Z',
  gear: 'M10 1h4l.8 2.9 2 .8 2.6-1.4 2.6 3-1.5 2.5.7 1.9 2.3.8v3l-2.8.8-.9 2 1.2 2.2-2.8 2.6-2.5-1.5-2 .7L13 24h-3l-.9-3-1.9-.8-2.5 1.4-2.6-3L3.5 16l-.8-2L0 13.2V10l2.8-.8.9-2-1.3-2.5 2.8-2.5 2.5 1.5 1.6-.6ZM16.3 12a4.3 4.3 0 1 0-8.6 0 4.3 4.3 0 0 0 8.6 0',
  music: 'M9 4 22 1V16A4.2 3.6 0 1 1 19 12.5V6L10 8V19A4.2 3.6 0 1 1 7 15.5V6Q7 4.4 9 4',
  home: 'M2 11Q0 10 2 8.5L10.5 1.8Q12 .6 13.5 1.8L22 8.5Q24 10 22 11H20.7V20Q20.7 22 18.7 22H14.6V15Q14.6 14 13.6 14H10.4Q9.4 14 9.4 15V22H5.3Q3.3 22 3.3 20V11Z',
  arrow:
    'M2 10H14L9 5Q8 4 9 3L10.5 1.6Q11.4 .8 12.4 1.6L22 10.5Q23.5 12 22 13.5L12.4 22.4Q11.4 23.2 10.5 22.4L9 21Q8 20 9 19L14 14H2Q1 14 1 13V11Q1 10 2 10',
  star: 'M10.6 2Q12 -1 13.4 2L16 7.3 22 8.2Q24 8.5 22.8 10.5L18.3 15 19.3 21.3Q19.6 23.6 17.3 22.4L12 19.5 6.7 22.4Q4.4 23.6 4.7 21.3L5.7 15 1.2 10.5Q0 8.5 2 8.2L8 7.3Z',
  levels: 'M1 14Q1 13 2 13H6V22H1ZM9 8Q9 7 10 7H14V22H9ZM17 3Q17 2 18 2H22V22H17Z',
  close:
    'M3 6Q2 5 3 4L4 3Q5 2 6 3L12 9 18 3Q19 2 20 3L21 4Q22 5 21 6L15 12 21 18Q22 19 21 20L20 21Q19 22 18 21L12 15 6 21Q5 22 4 21L3 20Q2 19 3 18L9 12Z',
  check: 'M2 13Q1 12 2 11L4 9Q5 8 6 9L10 13 18 4Q19 3 20 4L22 6Q23 7 22 8L11 20Q10 21 9 20Z',
  plus: 'M10 2H14V10H22V14H14V22H10V14H2V10H10Z',
  minus: 'M2 10H22V14H2Z',
  grid: 'M2 2H10V10H2ZM14 2H22V10H14ZM2 14H10V22H2ZM14 14H22V22H14Z'
};
function icon(name) {
  const d = name === 'prev' ? 'arrow' : name;
  return (
    '<svg aria-hidden="true" viewBox="0 0 24 24" ' +
    (name === 'prev' ? 'style="transform:scaleX(-1)"' : '') +
    '><path fill-rule="evenodd" d="' +
    paths[d] +
    '"/>' +
    (d === 'speaker'
      ? '<path d="M16.5 8.5Q19 12 16.5 15.5M19.7 5.2Q25.3 12 19.7 18.8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>'
      : '') +
    '</svg>'
  );
}

const image = (name, cls = '') => '<img alt="" class="' + cls + '" data-art="' + name + '">';
function hydrate(root) {
  for (const img of root.querySelectorAll('img[data-art]'))
    if (!img.hasAttribute('src')) img.src = asset(img.dataset.art);
}
function itemArt() {
  return (world === 2 ? 'hero' : prefix[world]) + choice;
}

const clip = (id, label, pic, extra = '') =>
  '<button id="' +
  id +
  '" class="round toy ' +
  extra +
  '" aria-label="' +
  label +
  '" title="' +
  label +
  '">' +
  icon(pic) +
  '</button>';

function backdrop() {
  const key =
    view === 'home'
      ? portrait.matches
        ? 'mobile'
        : 'cover'
      : view === 'game'
        ? world === 0
          ? portrait.matches
            ? 'tall0'
            : 'wide0'
          : world === 1
            ? 'field'
            : 'bg' + choice
        : view === 'done' && world === 2
          ? 'bg' + choice
          : view === 'pick' && world === 2
            ? 'bg0'
            : 'field';
  const bg = $('#backdrop');
  $('.outgoing')?.remove();
  if (bg.dataset.name !== key) {
    if (world === 2 && view === 'game' && bg.dataset.name?.startsWith('bg') && !reduced.matches) {
      const previous = bg.cloneNode();
      previous.removeAttribute('id');
      previous.className = 'outgoing';
      bg.after(previous);
      previous.animate([{ opacity: 1 }, { opacity: 0 }], 320).onfinish = () => previous.remove();
    }
    bg.dataset.name = key;
    bg.src = asset(key);
  }
  bg.style.objectPosition =
    view === 'game' && world === 2 ? ['79% center', '50% center', '17% center'][choice] : '';
}
function topbar() {
  const home = view === 'home',
    game = view === 'game';
  const left = home
    ? clip('music', words.music, 'music', prefs.music ? '' : 'muted')
    : game
      ? clip('home', words.home, 'home') + clip('change', words.change, 'grid')
      : clip('back', words.back, 'prev');
  const repeat = !home && !game ? clip('repeat', words.repeat, 'speaker') : '';
  nav.innerHTML =
    '<div>' +
    left +
    '</div>' +
    (game ? '<div id="progress"></div>' : '') +
    '<div>' +
    repeat +
    clip('settings', words.settings, 'gear') +
    '</div>';
  hydrate(nav);
  if (game) {
    $('#home').onclick = homeScreen;
    $('#change').onclick = () => pick(world);
    progress();
  } else if (home) {
    $('#music').setAttribute('aria-pressed', String(prefs.music));
    $('#music').onclick = () => {
      prefs.music = !prefs.music;
      save();
      audio.music();
      topbar();
    };
  } else {
    $('#back').onclick = () => (view === 'pick' ? worldSelect() : homeScreen());
    $('#repeat').onclick = () => announce(true);
  }
  $('#settings').onclick = () => options(false);
}
function progress() {
  const k = Math.min(TOTAL, round + (phase === 'win' ? 1 : 0));
  $('#progress').innerHTML =
    icon('star') +
    range(TOTAL)
      .map((j) => '<i class="' + (j < k ? 'on' : '') + '"></i>')
      .join('');
  $('#progress').setAttribute('aria-label', words.progress(k, TOTAL));
}
function notifyPicker() {
  if (window.name === 'mini-games') window.parent.postMessage({ gameMenu: view === 'home' && !panel.open }, '*');
}
panel.addEventListener('close', notifyPicker);

function page(next, content) {
  activity++;
  wipeTimers();
  audio.stop();
  cancelDrag();
  clearSky();
  view = next;
  notifyPicker();
  app.dataset.view = view;
  app.dataset.game = view === 'game' ? world : '';
  backdrop();
  scene.innerHTML = content;
  hydrate(scene);
  topbar();
}
function homeScreen() {
  page(
    'home',
    '<div id="startScreen"><img id="logo" alt="' +
      words.title +
      '" data-art="' +
      (prefs.lang === 'pl' ? 'logoPl' : 'logo') +
      '"><button class="toy green" id="play">' +
      icon('play') +
      words.play +
      '</button><button id="levels" class="toy">' +
      icon('levels') +
      words.level +
      ' ' +
      prefs.level +
      '</button></div>'
  );
  $('#play').onclick = worldSelect;
  $('#levels').onclick = () => options(true);
}
function announce(force = false) {
  if (view === 'game' && locked) return;
  if (force && !prefs.voice) audio.preview();
  if (view === 'game') return instruct();
  if (view === 'pick')
    return audio.speak('pick' + ['food', 'animal', 'jump'][world], 180, 'surprise' + world);
  audio.speak({ home: 'play', worlds: 'choose', done: 'done' }[view]);
}
function gallery(title, entries, select) {
  scene.innerHTML =
    '<section class="picker"><h1>' +
    title +
    '</h1><div class="choices">' +
    entries
      .map(
        ([bg, extra, name], i) =>
          '<button class="world" data-i="' +
          i +
          '"><span class="photo">' +
          image(bg, 'bg ' + (bg === 'wide0' ? 'bunny' : '')) +
          extra +
          '</span><strong>' +
          name +
          '</strong></button>'
      )
      .join('') +
    '</div></section>';
  hydrate(scene);
  scene.querySelectorAll('.world').forEach((b, i) => (b.onclick = () => select(i)));
  if (!panel.open) announce();
}
function worldSelect() {
  page('worlds', '');
  gallery(
    words.pickGame,
    [
      ['wide0', image('food4', 'sprite berry'), words.worlds[0]],
      ['field', image('animal1', 'sprite friend') + image('animal0', 'sprite pal'), words.worlds[1]],
      ['bg0', image('hero0', 'sprite'), words.worlds[2]]
    ],
    pick
  );
}
function pick(i) {
  world = i;
  page('pick', '');
  if (!panel.open) audio.effect('pick');
  if (i === 2) {
    gallery(
      words.pick[2],
      places.map((n, j) => ['bg' + j, image('hero' + j, 'sprite'), n[prefs.lang]]),
      start
    );
  } else {
    pickTiles(i);
  }
  $('.picker').insertAdjacentHTML(
    'beforeend',
    '<button class="toy green" id="surprise">' +
      '<svg aria-hidden="true" viewBox="0 0 24 24"><rect x="1" y="1" width="22" height="22" rx="5"/>' +
      '<g fill="#398509"><circle cx="7" cy="7" r="2"/><circle cx="17" cy="7" r="2"/>' +
      '<circle cx="12" cy="12" r="2"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/></g></svg>' +
      words.surprise +
      '</button>'
  );
  $('#surprise').onclick = () => start();
}
function pickTiles(i) {
  scene.innerHTML =
    '<section class="picker"><h1>' +
    words.pick[i] +
    '</h1><div class="grid ' +
    (i ? 'pals' : '') +
    '">' +
    labelSets[i]
      .map(
        (name, k) =>
          '<button class="tile" data-i="' +
          k +
          '" aria-label="' +
          name[prefs.lang] +
          '" title="' +
          name[prefs.lang] +
          '">' +
          image(prefix[i] + k) +
          '</button>'
      )
      .join('') +
    '</div></section>';
  hydrate(scene);
  scene.querySelectorAll('.tile').forEach((b, k) => (b.onclick = () => start(k)));
  if (!panel.open) announce();
}
function languageButtons() {
  const choices = [
    ['en', 'English'],
    ['pl', 'Polski']
  ];
  return (
    '<div class="language" role="group" aria-label="' +
    words.language +
    '">' +
    '<span>' +
    words.language +
    '</span>' +
    choices
      .map(
        ([lang, name]) =>
          '<button class="setting" lang="' +
          lang +
          '" data-lang="' +
          lang +
          '" aria-pressed="' +
          (prefs.lang === lang) +
          '">' +
          (prefs.lang === lang ? icon('check') : '') +
          name +
          '</button>'
      )
      .join('') +
    '</div>'
  );
}

function changeLanguage(lang) {
  if (lang === prefs.lang) return;
  audio.stop();
  prefs.lang = lang;
  save();
  applyLanguage();

  // Refresh the current screen in place. Never draw another subject or start a new round.
  if (view === 'home') homeScreen();
  else if (view === 'worlds') worldSelect();
  else if (view === 'pick') pick(world);
  else if (view === 'done') showResults();
  else {
    topbar();
    updateRoundText();
    position();
  }
  options(false);
  panel.querySelector('[data-lang="' + lang + '"]').focus({ preventScroll: true });
  if (view === 'home') return audio.speak('play');

  // The dialog's close event can arrive after a new prompt has already started.
  const speechId = audio.speechId;
  panel.onclose = () => {
    panel.onclose = null;
    if (speechId !== audio.speechId || panel.open || !prefs.voice) return;
    if (view === 'game' && phase === 'answer' && wrong) recount();
    else announce();
  };
}

function options(levelsOnly) {
  audio.stop();
  cancelDrag();
  panel.innerHTML =
    '<header><h2 id="heading">' +
    (levelsOnly ? words.chooseLevel : words.settings) +
    '</h2><button class="close" aria-label="' +
    words.close +
    '">' +
    icon('close') +
    '</button></header><div class="body' +
    (levelsOnly ? '' : ' settings') +
    '">' +
    (levelsOnly
      ? words.levels
          .map(
            (desc, i) =>
              '<button class="setting ' +
              (prefs.level === i + 1 ? 'current' : '') +
              '" data-level="' +
              (i + 1) +
              '" aria-pressed="' +
              (prefs.level === i + 1) +
              '"><span>' +
              words.level +
              ' ' +
              (i + 1) +
              (prefs.level === i + 1 ? icon('check') : '') +
              '</span><small>' +
              desc +
              '</small></button>'
          )
          .join('')
      : languageButtons() +
        [
          ['voice', words.voice, 'speaker'],
          ['sound', words.sound, 'star'],
          ['music', words.music, 'music']
        ]
          .map(
            ([key, title, ic]) =>
              '<button class="setting" data-pref="' +
              key +
              '" aria-pressed="' +
              prefs[key] +
              '"><span>' +
              icon(ic) +
              title +
              '</span><i></i></button>'
          )
          .join('') +
        '<button class="setting" id="chooseLevel"><span>' +
        icon('levels') +
        words.level +
        ' ' +
        prefs.level +
        '</span>' +
        icon('arrow') +
        '</button>' +
        (view === 'game'
          ? '<button class="setting" id="games"><span>' +
            icon('grid') +
            words.changeGame +
            '</span>' +
            icon('arrow') +
            '</button>'
          : '')) +
    '</div>';
  if (!panel.open) panel.showModal();
  notifyPicker();
  $('.close').onclick = () => panel.close();
  panel.querySelectorAll('[data-lang]').forEach((button) => {
    button.onclick = () => changeLanguage(button.dataset.lang);
  });
  panel.querySelectorAll('[data-pref]').forEach(
    (b) =>
      (b.onclick = () => {
        const key = b.dataset.pref;
        prefs[key] = !prefs[key];
        save();
        b.setAttribute('aria-pressed', String(prefs[key]));
        audio.music();
        if (key === 'voice') {
          if (prefs.voice) audio.speak('play');
          else audio.stop();
        }
        if (key === 'sound') audio.effect('pick');
        if (view === 'home') topbar();
      })
  );
  if (!levelsOnly) $('#chooseLevel').onclick = () => options(true);
  if ($('#games'))
    $('#games').onclick = () => {
      panel.close();
      worldSelect();
    };
  panel.querySelectorAll('[data-level]').forEach(
    (b) =>
      (b.onclick = () => {
        panel.close();
        if (+b.dataset.level === prefs.level) return;
        prefs.level = +b.dataset.level;
        save();
        audio.effect('pick');
        if (view === 'game') start(choice);
        else if (view === 'home') homeScreen();
      })
  );
}
panel.addEventListener('click', (e) => {
  if (e.target === panel) {
    const r = panel.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) panel.close();
  }
});
document.addEventListener(
  'click',
  (e) => {
    if (e.target.closest('button')) audio.effect('tap');
  },
  true
);
