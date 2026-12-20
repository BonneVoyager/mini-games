'use strict';

(() => {
  const id = name => document.getElementById(name);
  const names = ['home', 'closet', 'scene'];
  const friends = [...id('friends').children];
  // Display order is independent of the slots in saved looks and photos.
  const tabOrder = ['hair', 'hats', 'top', 'pants', 'shoes', 'bags'].map(key => Dress.parts.indexOf(key));
  const storageKey = 'dress-up-friends.v1';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const embedded = window.name === 'mini-games' && window.parent !== window;
  let stored;
  try { stored = JSON.parse(localStorage.getItem(storageKey)); } catch { /* Start fresh. */ }
  const state = Dress.restore(stored, navigator.language?.slice(0, 2));
  let view = 'home', friend = state.friend, part = 1, pose = 0, page = 0;
  let labels, downloadUrl, posed = false;
  const album = state.album;
  const pic = () => ({ friend, look: state.looks[friend].slice(), pose, place: state.place });

  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
      id('book').querySelector('p').hidden = true;
    } catch {
      id('book').querySelector('p').hidden = false;
    }
  }

  function label(button, text) {
    button.setAttribute('aria-label', text);
    button.title = text;
  }

  function translate() {
    labels = DressLabels[state.lang];
    document.documentElement.lang = state.lang;
    for (const element of document.querySelectorAll('[data-text]')) {
      element.textContent = labels[element.dataset.text];
    }
    for (const element of document.querySelectorAll('[data-label]')) {
      label(element, labels[element.dataset.label]);
    }
    id('language').textContent = state.lang === 'en' ? 'PL' : 'EN';
    id('language').lang = state.lang === 'en' ? 'pl' : 'en';
    friends.forEach((button, i) => label(button, labels.friends[i]));
    id('sound').setAttribute('aria-pressed', String(state.sound));
    DressSound.set(state.sound, state.lang);
  }

  function sparkle(element) {
    if (reduced.matches || !element.animate) return;
    const rect = element.getBoundingClientRect();
    for (let i = 0; i < 10; i++) {
      const spark = document.createElement('i');
      const a = i * Math.PI / 5 + Math.random() / 4;
      const x = Math.cos(a) * rect.width * 0.39;
      const y = Math.sin(a) * rect.height * 0.31;
      spark.style.left = rect.left + rect.width / 2 + x + 'px';
      spark.style.top = rect.top + rect.height / 2 + y + 'px';
      id('sparkles').append(spark);
      spark.animate([
        { opacity: 0, transform: 'scale(0)' },
        { opacity: 1, transform: 'scale(1.2) rotate(45deg)', offset: 0.32 },
        { opacity: 0, transform: 'translate(' + x * 0.45 + 'px,' + (y * 0.4 - 20) + 'px) rotate(90deg)' }
      ], { duration: 540, delay: Math.random() * 110 }).onfinish = () => spark.remove();
    }
  }

  // The last tap wins, even when an earlier image is still decoding.
  let drawing = 0;
  async function draw(celebrate = false) {
    const current = ++drawing;
    const model = view === 'closet';
    const target = id(model ? 'model' : 'picture');
    const ratio = Math.min(2, devicePixelRatio, 2000 / Math.max(innerWidth, innerHeight));
    let canvas;
    try {
      canvas = model ? await Dolls.make(pic(), target.clientHeight * devicePixelRatio) :
        await Photos.compose(pic(), Math.round(innerWidth * ratio), Math.round(innerHeight * ratio), true);
    } catch {
      if (current !== drawing) return;
      target.dataset.retry = labels.retry;
      label(target, labels.retry);
      if (!model) id('photo').disabled = true;
      return;
    }
    // Keep a single visible canvas per screen and free discarded drawing
    // buffers promptly, including during rapid resizing on a tablet.
    if (current === drawing) {
      delete target.dataset.retry;
      label(target, labels.pose);
      if (!model) id('photo').disabled = false;
      const visible = target.querySelector('canvas');
      visible.width = canvas.width;
      visible.height = canvas.height;
      visible.getContext('2d').drawImage(canvas, 0, 0);
    }
    canvas.width = 0;
    if (current !== drawing) return;
    if (celebrate) sparkle(model ? target : id('picture'));
  }

  function thumbnail(parent, src, text, action) {
    const button = document.createElement('button');
    const image = new Image();
    image.alt = '';
    image.onerror = () => image.replaceWith(text);
    image.src = src;
    label(button, text);
    button.append(image);
    button.onclick = action;
    parent.append(button);
    return button;
  }

  function partInfo(index) {
    if (Dress.parts[index] === 'bags' && Dress.usesBackpack(friend))
      return { name: labels.backpacks, voice: 'backpacks' };
    return { name: labels.parts[index], voice: index };
  }

  function itemLabel(index) {
    return labels.options[part][Dress.piece(friend, part, index)];
  }

  function mark() {
    for (const [i, button] of [...id('choices').children].entries()) {
      const on = state.looks[friend][part] === i;
      button.setAttribute('aria-pressed', String(on));
      const prefix = on && Dress.optional(part) ? labels.remove + ' ' : '';
      label(button, prefix + itemLabel(i));
    }
  }

  function choosePart(index) {
    part = index;
    [...id('parts').children].forEach((tab, i) => tab.setAttribute('aria-pressed', String(tabOrder[i] === part)));
    const tray = id('choices');
    tray.replaceChildren();
    tray.dataset.part = Dress.parts[part];
    label(tray, partInfo(part).name);
    for (let i = 0; i < Dress.items; i++) {
      thumbnail(tray, Dolls.source(friend, part, i), itemLabel(i), () => {
        Dress.wear(state.looks[friend], part, i);
        mark();
        save();
        draw(true);
        DressSound.play('change');
      });
    }
    mark();
  }

  function wardrobe() {
    const tabs = id('parts');
    tabs.replaceChildren();
    const samples = { top: 1, shoes: 3 };
    for (const index of tabOrder) {
      const key = Dress.parts[index];
      const { name, voice } = partInfo(index);
      const tab = thumbnail(tabs, Dolls.source(friend, index, samples[key] ?? 0), name, () => {
        choosePart(index);
        state.tabs[friend] = index;
        save();
        DressSound.play('part', voice);
      });
      tab.dataset.part = key;
    }
    choosePart(part);
    draw();
  }

  function scene() {
    id('location').querySelector('span').textContent = labels.places[state.place];
    label(id('location'), labels.scenes + ' · ' + labels.places[state.place]);
    Photos.weather(id('weather'), state.place, reduced.matches);
    draw();
  }

  function go(to, focus) {
    drawing++;
    view = to;
    DressSound.menu(to === 'home');
    document.body.dataset.view = to;
    for (const name of names) id(name).hidden = to !== name;
    id('language').hidden = to !== 'home';
    id('back').hidden = to === 'home';
    id('album').hidden = to !== 'home' || !album.length;
    if (embedded) window.parent.postMessage({ gameMenu: to === 'home' }, '*');
    if (to === 'home') friends.forEach((button, i) => button.setAttribute('aria-current', String(i === friend)));
    if (to === 'closet') wardrobe();
    if (to === 'scene') scene();
    else id('weather').replaceChildren();
    focus?.focus({ preventScroll: true });
  }

  function back() {
    if (view === 'home') return;
    DressSound.stop();
    DressSound.play('tap');
    if (view === 'scene') go('closet', id('done'));
    else if (view === 'closet') go('home', friends[friend]);
  }

  function changePlace(index) {
    state.place = (index + Dress.places) % Dress.places;
    save();
    scene();
    DressSound.play('scene', state.place);
  }

  function placePicker() {
    id('places').replaceChildren();
    scenery.scenes.forEach((url, i) => {
      const button = thumbnail(id('places'), url, labels.places[i], () => {
        id('locations').close();
        changePlace(i);
      });
      button.setAttribute('aria-pressed', String(state.place === i));
    });
    id('locations').showModal();
    id('places').children[state.place].focus({ preventScroll: true });
    DressSound.play('scenes');
  }

  function releasePrint() {
    if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    downloadUrl = null;
    id('download').removeAttribute('href');
  }

  async function showPrint(index, newPhoto = false) {
    page = (index + album.length) % album.length;
    const entry = album[page];
    const dialog = id('book');
    releasePrint();
    id('older').hidden = id('newer').hidden = album.length < 2;
    id('caption').textContent = newPhoto ? labels.saved : labels.album;
    id('counter').textContent = (page + 1) + ' / ' + album.length;
    if (!dialog.open) {
      DressSound.menu(false);
      if (embedded) window.parent.postMessage({ gameMenu: false }, '*');
      dialog.showModal();
    }
    let canvas;
    try {
      canvas = await Photos.compose(entry, 1440, 1080, false);
    } catch {
      if (!dialog.open || entry !== album[page]) return;
      id('caption').textContent = labels.missing;
      id('postcard').getContext('2d').clearRect(0, 0, 1440, 1080);
      return;
    }
    if (!dialog.open || entry !== album[page]) {
      canvas.width = 0;
      return;
    }
    id('postcard').getContext('2d').drawImage(canvas, 0, 0);
    canvas.width = 0;
    id('postcard').toBlob(blob => {
      if (!blob || !dialog.open || entry !== album[page]) return;
      releasePrint();
      downloadUrl = URL.createObjectURL(blob);
      id('download').href = downloadUrl;
      id('download').download = 'Dress-Up-' + labels.friends[entry.friend] + '-' + (entry.place + 1) + '.png';
    });
  }

  friends.forEach((button, i) => {
    button.onclick = () => {
      state.friend = friend = i;
      posed = state.poses[i] >= 0;
      pose = posed ? state.poses[i] : 0;
      part = state.tabs[i];
      save();
      go('closet');
      id('parts').children[tabOrder.indexOf(part)].focus({ preventScroll: true });
      DressSound.play('friend');
    };
  });

  id('language').onclick = () => {
    state.lang = state.lang === 'en' ? 'pl' : 'en';
    translate();
    save();
    DressSound.play('home');
  };
  id('sound').onclick = () => {
    state.sound = !state.sound;
    translate();
    save();
    if (state.sound) DressSound.play(view === 'home' ? 'home' : 'change');
  };
  id('back').onclick = id('change').onclick = back;
  id('shuffle').onclick = () => {
    Dress.shuffle(state.looks[friend]);
    mark();
    draw(true);
    save();
    DressSound.play('shuffle');
  };
  id('done').onclick = () => {
    if (!posed) pose = 1;
    go('scene', id('location'));
    DressSound.play('done');
  };
  id('model').onclick = id('picture').onclick = event => {
    if (event.currentTarget.dataset.retry) return draw();
    posed = true;
    state.poses[friend] = pose = (pose + 1) % Dress.poses;
    save();
    draw(true);
    DressSound.play('jump');
  };
  id('location').onclick = placePicker;
  id('prev').onclick = () => changePlace(state.place - 1);
  id('next').onclick = () => changePlace(state.place + 1);
  id('photo').onclick = () => {
    Dress.takePhoto(album, pic());
    save();
    DressSound.play('photo');
    showPrint(0, true);
  };
  id('album').onclick = () => showPrint(0);
  id('older').onclick = () => showPrint(page + 1);
  id('newer').onclick = () => showPrint(page - 1);
  id('book').onclose = () => {
    releasePrint();
    DressSound.menu(view === 'home');
    if (embedded) window.parent.postMessage({ gameMenu: view === 'home' }, '*');
  };
  for (const dialog of document.querySelectorAll('dialog')) {
    dialog.querySelector('.close').onclick = () => dialog.close();
    dialog.onclick = event => {
      if (event.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom)
        dialog.close();
    };
  }

  window.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
    const arrow = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0;
    if (id('book').open && arrow) showPrint(page + arrow);
    if (id('locations').open || id('book').open) return;
    if (event.key === 'Escape') back();
    if (view === 'scene' && arrow) changePlace(state.place + arrow);
    if (view === 'closet' && arrow) {
      const tabs = id('parts').children;
      const next = tabs[(tabOrder.indexOf(part) + arrow + tabs.length) % tabs.length];
      next.focus({ preventScroll: true });
      next.click();
    }
    const index = '1234567890-='.indexOf(event.key);
    if (index >= 0) {
      if (view === 'home') friends[index]?.click();
      else if (view === 'closet') id('choices').children[index].click();
    }
  });
  document.addEventListener('gesturestart', event => event.preventDefault(), { passive: false });
  window.addEventListener('resize', () => { if (view === 'scene' || view === 'closet') draw(); });

  function pauseAnimation(hidden) {
    for (const layer of [id('weather'), id('sparkles')]) {
      for (const effect of layer.getAnimations({ subtree: true })) {
        if (hidden) effect.pause();
        else if (effect.playState === 'paused') effect.play();
      }
    }
  }
  document.addEventListener('visibilitychange', () => pauseAnimation(document.hidden));
  window.addEventListener('pagehide', () => pauseAnimation(true));
  window.addEventListener('pageshow', () => pauseAnimation(document.hidden));

  document.body.classList.toggle('embedded', embedded);
  translate();
  go('home');
  const room = new Image();
  room.src = 'assets/room.webp';
  // The portraits are only menu shortcuts. The wardrobe uses independent art.
  const portraits = friends.map(button => button.querySelector('img').decode().catch(() => {
    button.classList.add('missing-portrait');
    button.replaceChildren();
  }));
  Promise.all([room.decode(), document.querySelector('h1 img').decode(), ...portraits])
    .then(startup.ready, startup.fail);
})();
