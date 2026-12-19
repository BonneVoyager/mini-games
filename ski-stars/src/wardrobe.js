'use strict';

const wardrobe = (() => {
  // Index zero in each row is the original Ski Stars character.
  const parts = {
    hat: ['Star', 'Kitty', 'Bear', 'Bunny', 'Dino'],
    face: ['Smile', 'Freckles', 'Wink', 'Laugh', 'Hearts'],
    hair: ['Braids', 'Pigtails', 'Puffs', 'Bob', 'Curls'],
    outfit: ['Star', 'Heart', 'Racer', 'Bee', 'Forest'],
    skis: ['Stripes', 'Stars', 'Lightning', 'Dots', 'Arrows']
  };
  const names = { hat: 'Hat', face: 'Face', hair: 'Hair', outfit: 'Suit', skis: 'Skis' };
  const storageKey = 'ski-stars.look';
  let look;
  let part = 'hat';
  let back = false;
  let angle = 0;

  function read(value) {
    let saved;
    try {
      saved = JSON.parse(value);
    } catch { /* An incomplete save falls back to the original outfit. */ }
    const result = {};
    for (const [key, choices] of Object.entries(parts)) {
      const i = saved?.[key];
      result[key] = Number.isInteger(i) && i >= 0 && i < choices.length ? i : 0;
    }
    return result;
  }

  function showPart(key) {
    part = key;
    back = key === 'hair' || key === 'skis';
    for (const tab of $('parts').children) tab.setAttribute('aria-pressed', tab.dataset.part === key);
    const activeTab = $('parts').querySelector('[aria-pressed=true]');
    const options = $('variants');
    options.setAttribute('aria-label', names[key]);
    options.replaceChildren();
    parts[key].forEach((name, i) => {
      const item = document.createElement('button');
      item.setAttribute('aria-label', name);
      item.setAttribute('aria-pressed', look[key] === i);
      item.innerHTML = lookIcon(key, i) +
        '<svg class="picked" viewBox="0 0 24 24" aria-hidden="true"><use href="#tick"/></svg>';
      item.onclick = () => {
        if (key === 'face') back = false;
        if (look[key] === i) return;
        look[key] = i;
        girl.dress(look);
        activeTab.querySelector('svg').outerHTML = lookIcon(key, i);
        for (const button of options.children) button.setAttribute('aria-pressed', button === item);
        try {
          localStorage.setItem(storageKey, JSON.stringify(look));
        } catch { /* The chosen look still works for this session. */ }
        sound.ui();
      };
      options.append(item);
    });
  }

  function init() {
    let value;
    try { value = localStorage.getItem(storageKey); } catch { /* Private or offline storage. */ }
    look = read(value);
    if (Object.values(look).some(Boolean)) girl.dress(look);
    for (const key of Object.keys(parts)) {
      const tab = document.createElement('button');
      tab.dataset.part = key;
      tab.innerHTML = lookIcon(key, look[key]) + '<span>' + names[key] + '</span>';
      tab.onclick = () => {
        showPart(key);
        sound.ui();
      };
      $('parts').append(tab);
    }
    $('turnSkier').onclick = () => {
      back = !back;
      sound.ui();
    };
  }

  function open() {
    showPart(part);
    angle = back ? Math.PI : 0;
    $('parts').querySelector('[aria-pressed=true]').focus({ preventScroll: true });
  }

  function turn(dt) {
    const target = back ? Math.PI : 0;
    if (angle !== target) {
      const step = matchMedia('(prefers-reduced-motion: reduce)').matches ? Math.PI : 7.5 * dt;
      angle += Math.sign(target - angle) * Math.min(step, Math.abs(target - angle));
    }
    return angle;
  }

  return { init, open, turn, read, parts };
})();

if (typeof module !== 'undefined') module.exports = wardrobe;
