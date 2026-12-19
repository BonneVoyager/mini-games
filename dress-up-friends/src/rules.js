'use strict';

const Dress = (() => {
  const parts = ['hair', 'top', 'pants', 'shoes', 'bags', 'hats'];
  const places = 12;
  const items = 6;
  const poses = 3;
  const defaults = [
    [0, 3, 5, 5, -1, -1],
    [0, 0, 0, 0, -1, -1],
    [0, 1, 2, 1, -1, -1],
    [0, 2, 3, 2, -1, -1]
  ];

  // Rows follow the friend picker. Each row maps the six buttons to artwork
  // and translated names. The original shared clothes keep their first six IDs.
  const wardrobes = {
    hair: [[0, 1, 2, 3, 4, 24], [6, 7, 8, 9, 10, 25], [12, 13, 14, 15, 16, 26], [18, 19, 20, 21, 22, 27]],
    top: [[6, 7, 8, 3, 9, 10], [0, 11, 12, 13, 4, 14], [15, 1, 16, 17, 18, 5], [19, 20, 2, 21, 22, 23]],
    pants: [[6, 7, 8, 9, 10, 5], [0, 11, 12, 13, 4, 14], [15, 1, 2, 16, 17, 18], [19, 20, 21, 3, 22, 23]],
    shoes: [[6, 7, 8, 9, 10, 5], [0, 11, 12, 3, 13, 14], [15, 1, 16, 17, 4, 18], [19, 20, 2, 21, 22, 23]],
    bags: [[6, 7, 8, 9, 10, 11], [12, 13, 2, 14, 4, 5], [0, 1, 15, 3, 16, 17], [18, 19, 20, 21, 22, 23]],
    hats: [[0, 1, 2, 3, 4, 5], [6, 7, 8, 9, 10, 11], [12, 13, 14, 15, 16, 17], [18, 19, 20, 21, 22, 23]]
  };
  const usesBackpack = friend => friend === 0 || friend === 3;
  const optional = part => parts[part] === 'bags' || parts[part] === 'hats';

  function piece(friend, part, item, classic = false) {
    if (item === -1) return -1;
    // Five-piece album photos used shared outfits and a hat on the sixth head.
    if (classic) return part === 0 ? friend * items + item : item;
    return wardrobes[parts[part]][friend][item];
  }

  const valid = (value, limit) => Number.isInteger(value) && value >= 0 && value < limit;
  const fits = (item, part) => valid(item, items) || (optional(part) && item === -1);

  function isPhoto(pic) {
    return valid(pic?.friend, defaults.length) && valid(pic.place, places) && valid(pic.pose, poses) &&
      Array.isArray(pic.look) && [5, parts.length].includes(pic.look.length) && pic.look.every(fits);
  }

  function restore(data, preferred = 'en') {
    const lang = ['en', 'pl'].includes(data?.lang) ? data.lang : preferred === 'pl' ? 'pl' : 'en';
    const looks = defaults.map((look, i) => look.map((initial, part) => {
      const saved = data?.looks?.[i];
      // Separate the old cap, beret, sun hat and star cap from hairstyle six.
      if (parts[part] === 'hats' && Array.isArray(saved) && saved.length === 5 && saved[0] === 5 && saved.every(fits))
        return [0, 2, 3, 0][i];
      const item = saved?.[part];
      return fits(item, part) ? item : initial;
    }));
    return {
      lang, looks, sound: data?.sound !== false,
      place: valid(data?.place, places) ? data.place : 0,
      album: Array.isArray(data?.album) ? data.album.filter(isPhoto).map(snapshot) : []
    };
  }

  function wear(look, part, item) {
    if (!valid(part, parts.length) || !valid(item, items)) return;
    look[part] = optional(part) && look[part] === item ? -1 : item;
  }

  function shuffle(look, random = Math.random) {
    for (let i = 0; i < look.length; i++) {
      const first = optional(i) ? -1 : 0;
      const next = first + Math.floor(random() * (items - first - 1));
      look[i] = next >= look[i] ? next + 1 : next;
    }
  }

  // Store the recipe for a picture. Even a big album only needs a few KB.
  function snapshot({ friend, look, place, pose }) {
    return { friend, look: look.slice(), place, pose };
  }

  function takePhoto(album, pic) {
    const index = album.findIndex(p => p.friend === pic.friend && p.place === pic.place &&
      p.pose === pic.pose && p.look.length === pic.look.length && p.look.every((item, i) => item === pic.look[i]));
    if (index >= 0) album.splice(index, 1);
    album.unshift(snapshot(pic));
  }

  return { parts, places, poses, items, usesBackpack, optional, piece, restore, wear, shuffle, takePhoto };
})();
