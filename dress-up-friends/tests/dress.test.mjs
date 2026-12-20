import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const path = name => new URL('../' + name, import.meta.url);
const file = name => readFileSync(path(name), 'utf8');
const Dress = runInNewContext(file('src/rules.js') + '\nDress');
const labels = runInNewContext(file('src/labels.js') + '\nDressLabels');
const { clothes, scenery } = runInNewContext(
  file('assets/clothes.js') + '\n' + file('assets/scenery.js') + '\n({ clothes, scenery })'
);

test('the game works from its own folder and the launch scripts are in order', () => {
  const html = file('index.html');
  const scripts = [...html.matchAll(/<script src="([^"]+)"/g)].map(match => match[1]);
  assert.equal(scripts.at(-1), 'src/main.js');
  // The optional link to Mini Games is navigation, independent of the game assets.
  const game = html.replace(/<a id="game-picker"[^>]*>/, '');
  const sources = [...game.matchAll(/(?:src|href)="([^"#]+)"/g)].map(match => match[1]);
  for (const asset of sources) {
    assert.ok(!asset.startsWith('/') && !asset.includes('..') && existsSync(path(asset)), asset);
  }
  assert.equal((html.match(/src="assets\/friend-/g) || []).length, 4);
  assert.ok(!html.includes('requestFullscreen'));
});

test('all four friends can select any of the twelve items in each category independently', () => {
  const { looks } = Dress.restore(null);
  assert.equal(Dress.items, 12);
  assert.equal(looks.length, 4);
  const original = structuredClone(looks);
  for (let i = 0; i < 4; i++) {
    const look = looks[i];
    assert.equal(look.length, 6);
    for (let part = 0; part < Dress.parts.length; part++) {
      for (let item = 0; item < Dress.items; item++) {
        Dress.wear(look, part, item);
        assert.equal(look[part], item);
        Dress.wear(look, part, item);
        assert.equal(look[part], part >= 4 ? -1 : item);
      }
    }
    const before = look.slice();
    Dress.wear(look, 1, -1);
    Dress.wear(look, 3, Dress.items);
    Dress.wear(look, 9, 0);
    assert.deepEqual(look, before);
    assert.deepEqual(structuredClone(looks.slice(i + 1)), original.slice(i + 1));
  }
});

test('personal wardrobes have twelve unique choices per friend, including independent hats', () => {
  const { looks } = Dress.restore(null);
  for (const [part, key] of Dress.parts.entries()) {
    const seen = new Set();
    for (const [friend, look] of looks.entries()) {
      for (let index = 0; index < Dress.items; index++) {
        const id = Dress.piece(friend, part, index);
        assert.ok(clothes[key][id]);
        assert.ok(!seen.has(id), key + '/' + id);
        seen.add(id);
        if (key === 'bags') {
          assert.equal(Dress.usesBackpack(friend), friend === 0 || friend === 3);
          assert.equal(labels.en.options[part][id].includes('backpack'), Dress.usesBackpack(friend));
          assert.equal(labels.pl.options[part][id].includes('Plecak'), Dress.usesBackpack(friend));
        }
      }
      if (key === 'hats') {
        Dress.wear(look, 5, 2);
        Dress.wear(look, 0, 5);
        assert.equal(look[5], 2);
        Dress.wear(look, 5, 2);
        assert.equal(look[0], 5);
        assert.equal(look[5], -1);
      }
    }
    assert.equal(seen.size, 48);
  }
});

test('old looks gain hats while older prints keep shared clothes and original heads', () => {
  const look = [5, 1, 2, 3, 4];
  const old = { friend: 3, pose: 0, place: 2, look };
  const { looks, album } = Dress.restore({ looks: [look, look, look, look], album: [old] });
  assert.deepEqual([...looks[3]], [...look, 0]);
  Dress.takePhoto(album, { ...old, look: looks[3] });
  assert.equal(album.length, 2);
  assert.deepEqual([...album[1].look], look);
  assert.equal(Dress.piece(3, 0, 5, true), 23);
  assert.equal(Dress.piece(3, 4, 4, true), 4);
  assert.equal(Dress.piece(3, 0, 5), 27);
  assert.equal(Dress.restore({ album: [{ ...old, look: [7, 1, 2, 3, 4] }] }).album.length, 0);
  assert.deepEqual(structuredClone(Dress.restore({ looks, album }).album), structuredClone(album));
});

test('new choices survive a reload alongside the first six items and old photos', () => {
  const state = Dress.restore(null);
  const original = { friend: 0, look: [1, 2, 3, 4, 5], pose: 2, place: 0 };
  Dress.takePhoto(state.album, original);
  for (const [friend, look] of state.looks.entries()) {
    for (let item = 0; item < Dress.items; item++) {
      for (let part = 0; part < Dress.parts.length; part++) Dress.wear(look, part, item);
      Dress.takePhoto(state.album, { friend, look, pose: item % Dress.poses, place: 3 });
    }
  }
  const restored = Dress.restore(JSON.parse(JSON.stringify(state)));
  assert.equal(restored.album.length, 49);
  assert.deepEqual(structuredClone(restored), structuredClone(state));
  assert.deepEqual(structuredClone(restored.album.at(-1)), original);
});

test('shuffle always changes every piece while keeping a complete outfit', () => {
  for (let previous = 0; previous < Dress.items; previous++) {
    for (let i = 0; i < 30; i++) {
      const look = Array(Dress.parts.length).fill(previous);
      Dress.shuffle(look, () => i / 30);
      for (const [part, item] of look.entries()) {
        assert.notEqual(item, previous);
        assert.ok(item >= (part >= 4 ? -1 : 0) && item < Dress.items);
      }
    }
  }
  const bare = [1, 2, 3, 4, -1, -1];
  Dress.shuffle(bare, () => 0);
  assert.deepEqual(bare.slice(4), [0, 0]);
});

test('old wardrobe backgrounds are ignored without changing outfits, photos or the last photo location', () => {
  const look = [8, 10, 4, 3, 11, 9];
  const photo = { friend: 0, look, place: 2, pose: 1 };
  const state = Dress.restore({ backgrounds: [9, -1, 2, 4], looks: [look], place: 6, album: [photo] });
  assert.ok(!('backgrounds' in state));
  assert.equal(state.place, 6);
  assert.deepEqual([...state.looks[0]], look);
  assert.deepEqual(structuredClone(state.album), [photo]);
});

test('all 12 scenes and 3 poses round-trip in the album and keep the original clothes', () => {
  const state = Dress.restore(null, 'pl');
  state.sound = false;
  const pic = { friend: 2, look: state.looks[2] };
  const initial = pic.look.slice();
  for (let place = 0; place < 12; place++) {
    for (let pose = 0; pose < 3; pose++) Dress.takePhoto(state.album, { ...pic, place, pose });
  }
  Dress.takePhoto(state.album, { ...pic, place: 2, pose: 0 });
  assert.equal(state.album.length, 36);
  assert.equal(state.album[0].place, 2);
  Dress.shuffle(pic.look, () => 0.6);
  state.place = 11;
  const restored = Dress.restore(JSON.parse(JSON.stringify(state)));
  assert.deepEqual(structuredClone(restored), structuredClone(state));
  for (const saved of restored.album) assert.deepEqual([...saved.look], [...initial]);
});

test('returning to a friend restores their own category and chosen pose, including pose zero', () => {
  const data = Dress.restore(null);
  data.friend = 2;
  data.tabs = [5, 0, 3, 4];
  data.poses = [0, 2, -1, 1];
  const saved = Dress.restore(JSON.parse(JSON.stringify(data)));
  assert.equal(saved.friend, 2);
  assert.deepEqual([...saved.tabs], data.tabs);
  assert.deepEqual([...saved.poses], data.poses);
  const damaged = Dress.restore({ friend: 19, tabs: [-1, 1.2, 6, 4], poses: [0, '1', 3, 1] });
  assert.equal(damaged.friend, -1);
  assert.deepEqual([...damaged.tabs], [1, 1, 1, 4]);
  assert.deepEqual([...damaged.poses], [0, -1, -1, 1]);
});

test('damaged saves cannot discard valid items or index nonexistent art', () => {
  const state = Dress.restore({
    looks: [[5, 6, null, 2, -2], 'oops'], lang: 'zz', place: -1,
    album: [{}, false, { friend: 1, place: 8, pose: 1, look: [-1, 1, 2, 3, 4] }]
  });
  const clean = Dress.restore(null);
  clean.looks[0][0] = 5;
  clean.looks[0][3] = 2;
  assert.deepEqual(structuredClone(state), structuredClone(clean));
  assert.equal(Dress.restore(null, 'pl').lang, 'pl');
});

test('both languages cover all choices and every embedded WebP has a distinct image', () => {
  const urls = [clothes.hands, clothes.sock];
  for (const [index, key] of Dress.parts.entries()) {
    assert.equal(clothes[key].length, index === 0 ? 52 : 48);
    urls.push(...clothes[key]);
  }
  assert.equal(scenery.scenes.length, Dress.places);
  urls.push(...scenery.scenes);
  assert.equal(new Set(urls).size, urls.length);
  for (const url of urls) {
    assert.ok(url.startsWith('data:image/webp;base64,'));
    const bytes = Buffer.from(url.split(',')[1], 'base64');
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
    assert.equal(bytes.readUInt32LE(4) + 8, bytes.length);
  }
  for (const lang of ['en', 'pl']) {
    const copy = labels[lang];
    for (const [, key] of file('index.html').matchAll(/data-(?:label|text)="(\w+)"/g)) assert.ok(copy[key], key);
    assert.equal(copy.friends.length, 4);
    assert.equal(copy.parts.length, 6);
    assert.ok(copy.backpacks);
    for (const [part, key] of Dress.parts.entries()) {
      const choices = copy.options[part];
      assert.equal(choices.length, clothes[key].length);
      assert.ok(choices.every(Boolean));
      for (let friend = 0; friend < 4; friend++) {
        const names = Array.from({ length: Dress.items }, (_, index) => choices[Dress.piece(friend, part, index)]);
        assert.equal(new Set(names).size, Dress.items);
      }
    }
    assert.equal(new Set(copy.places).size, 12);
  }
});
