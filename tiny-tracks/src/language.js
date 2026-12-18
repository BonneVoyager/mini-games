'use strict';

function railText(en, pl) {
  return save.lang === 'pl' ? pl : en;
}

const railNames = (() => {
  const worlds = [
    { name: 'Dolina Koniczyn', goal: 'Zabierz króliczki do domu!' },
    { name: 'Zatoka Maskonurów', goal: 'Zbuduj mosty i zabierz maskonury!' },
    { name: 'Jesienny Las', goal: 'Dostarcz jabłka i odkryj tunele!' },
    { name: 'Śnieżna Stacja', goal: 'Połącz gwiazdki i księżyce!' }
  ];
  const items = {
    house: 'Domek',
    tree: 'Drzewo',
    bunny: 'Króliczek',
    station: 'Stacja',
    pond: 'Staw',
    puffin: 'Maskonur',
    rock: 'Skała',
    apples: 'Jabłka',
    bakery: 'Piekarnia',
    fox: 'Lisek',
    windmill: 'Wiatrak',
    snowman: 'Bałwanek',
    blue: 'Niebieski pociąg',
    gold: 'Złoty pociąg',
    green: 'Zielony pociąg',
    pink: 'Różowy pociąg',
    teal: 'Turkusowy pociąg',
    violet: 'Fioletowy pociąg',
    red: 'Czerwony pociąg',
    ticket: 'Złoty bilet',
    bun: 'Bułeczka',
    pie: 'Szarlotka',
    muffin: 'Babeczka',
    bread: 'Chlebek'
  };
  function world(i) {
    return railText(journey.worlds[i], worlds[i]);
  }
  function item(id) {
    return railText(id[0].toUpperCase() + id.slice(1), items[id]);
  }
  function reward([id, name]) {
    if (id === 'house') return railText(name, 'Wyspa Pomysłów');
    if (id === 'snowman') return world(3).name;
    return railText(name, id === 'apples' ? 'Skrzynki z jabłkami' : items[id]);
  }
  return { world, item, reward };
})();

// Keep the original English attributes so switching back needs no page reload.
function languagePicker(change) {
  const buttons = document.querySelectorAll('#language button');
  const labels = [];
  for (const element of document.querySelectorAll('[data-pl]')) {
    for (const attr of ['aria-label', 'title', 'alt']) {
      if (!element.hasAttribute(attr)) continue;
      const en = element.getAttribute(attr);
      const pl = attr === 'title' ? (element.dataset.plTitle ?? element.dataset.pl) : element.dataset.pl;
      labels.push(() => element.setAttribute(attr, railText(en, pl)));
    }
  }
  function apply() {
    document.documentElement.lang = save.lang;
    for (const button of buttons) button.setAttribute('aria-pressed', String(save.lang === button.lang));
    for (const update of labels) update();
  }
  for (const button of buttons) {
    button.onclick = () => {
      if (save.lang === button.lang) return;
      save.lang = button.lang;
      apply();
      change();
    };
  }
  apply();
}

function railNotice(cue) {
  const lines = {
    lake: ['Go around the water!', 'Omiń wodę!'],
    rock: ['Go around the rocks!', 'Omiń skały!'],
    fixed: ['Follow the fixed rails!', 'Połącz gotowe tory!'],
    match: ['Join the matching tunnels!', 'Połącz takie same tunele!'],
    reuse: ['Tap a bridge to reuse it!', 'Dotknij mostu, żeby go zabrać!'],
    straight: ['Bridges go straight!', 'Most musi być prosty!'],
    draw: ['Draw from the train!', 'Zacznij przy ciuchci!']
  };
  return railText(...lines[cue]);
}
