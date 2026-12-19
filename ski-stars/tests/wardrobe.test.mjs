import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import T from '../vendor/three.min.js';
import wardrobe from '../src/wardrobe.js';

const source = name => readFileSync(new URL('../src/' + name + '.js', import.meta.url), 'utf8');
const original = { hat: 0, face: 0, hair: 0, outfit: 0, skis: 0 };

test('five independent choices per part survive saving and reloading', () => {
  const icon = runInNewContext(source('look-icons') + '\nlookIcon');
  assert.deepEqual(Object.keys(wardrobe.parts), Object.keys(original));
  for (const [part, names] of Object.entries(wardrobe.parts)) {
    assert.equal(names.length, 5);
    assert.equal(new Set(names).size, 5);
    assert.equal(new Set(names.map((_, i) => icon(part, i))).size, 5);
  }
  for (let n = 0; n < 5 ** 5; n++) {
    const look = {};
    Object.keys(original).forEach((part, i) => { look[part] = Math.floor(n / 5 ** i) % 5; });
    assert.deepEqual(wardrobe.read(JSON.stringify(look)), look);
  }
});

test('missing or invalid saved options fall back individually', () => {
  for (const save of [undefined, null, '{', 'false', '[]']) assert.deepEqual(wardrobe.read(save), original);
  const look = { hat: 4, face: 5, hair: -2, outfit: 0.3, skis: '2', extra: 7 };
  assert.deepEqual(wardrobe.read(JSON.stringify(look)), { ...original, hat: 4 });
});

test('outfits saved with a pet or in solo mode keep the five clothing choices', () => {
  const look = { hat: 4, face: 2, hair: 1, outfit: 3, skis: 4 };
  for (const pet of [-1, 0, 4]) {
    assert.deepEqual(wardrobe.read(JSON.stringify({ ...look, pet })), look);
  }
});

test('every option changes the skier without moving the root or keeping the previous model', () => {
  const scene = new T.Scene();
  const girl = runInNewContext(['rules', 'geometry', 'skier'].map(source).join('\n') + '\ngirl', {
    T, scene, paint: new T.MeshBasicMaterial(),
    v: (...xyz) => new T.Vector3(...xyz),
    PI: Math.PI, TAU: Math.PI * 2, sin: Math.sin, cos: Math.cos, pow: Math.pow, max: Math.max, min: Math.min
  });
  const root = girl.root;
  root.position.set(1, 2, 3);
  const choice = { ...original };
  for (const part of Object.keys(choice)) {
    const appearances = [];
    for (let i = 0; i < 5; i++) {
      choice[part] = i;
      girl.dress(choice);
      girl.pose(0.5, 0.4, -0.5, 0, false);
      assert.equal(scene.children[0], root);
      assert.equal(root.children.length, 1);
      assert.deepEqual(root.position.toArray(), [1, 2, 3]);
      const colors = [];
      root.traverse(node => {
        if (node.isMesh) colors.push(Buffer.from(node.geometry.attributes.ink.array.buffer));
      });
      const appearance = Buffer.concat(colors);
      assert.ok(appearance.length);
      assert.ok(!appearances.some(previous => previous.equals(appearance)), part + ' ' + i);
      appearances.push(appearance);
    }
    choice[part] = 0;
  }
});
