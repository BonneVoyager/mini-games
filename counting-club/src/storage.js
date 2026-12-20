'use strict';

const storageKey = 'counting-club-1';
const prefs = { lang: 'en', music: true, sound: true, voice: true, level: 1, played: {}, bags: [] };
try {
  const p = JSON.parse(localStorage.getItem(storageKey));
  if (p) {
    for (const name of ['music', 'sound', 'voice']) if (typeof p[name] === 'boolean') prefs[name] = p[name];
    if (p.lang === 'pl') prefs.lang = 'pl';
    if ([1, 2, 3].includes(p.level)) prefs.level = p.level;
    labelSets.forEach((labels, i) => {
      const bag = p.bags?.[i];
      const valid = (id) => Number.isInteger(id) && id >= 0 && id < labels.length;
      if (
        bag &&
        valid(bag.last) &&
        Array.isArray(bag.remaining) &&
        bag.remaining.every(valid) &&
        new Set([bag.last, ...bag.remaining]).size === bag.remaining.length + 1
      )
        prefs.bags[i] = { last: bag.last, remaining: bag.remaining };
    });
    for (const [key, record] of Object.entries(p.played || {})) {
      if (!/^[012]-[123]$/.test(key) || !record) continue;
      const { round, deck, moves } = record,
        limit = key.endsWith('3') ? 10 : 5;
      if (
        Number.isInteger(round) &&
        round >= 0 &&
        round < TOTAL &&
        Array.isArray(deck) &&
        deck.length === TOTAL / 2 &&
        deck.every(
          (pair) =>
            Array.isArray(pair) &&
            pair.length === 2 &&
            pair.every(Number.isInteger) &&
            pair[0] >= 0 &&
            pair[1] >= 1 &&
            pair[1] <= (key.endsWith('1') ? 1 : 5) &&
            pair[0] + pair[1] <= limit
        )
      ) {
        const valid = { round, deck };
        if (Number.isInteger(moves) && moves >= 0 && moves <= deck[Math.floor(round / 2)][1])
          valid.moves = moves;
        prefs.played[key] = valid;
      }
    }
  }
} catch {}

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(prefs));
  } catch {}
}
