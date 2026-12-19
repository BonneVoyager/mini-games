const test = require('node:test');
const assert = require('node:assert/strict');
const { drawing, sheet } = require('../src/color.js');

test('free coloring accepts every crayon and lets children decide when to finish', () => {
  const page = sheet(0, 0, 0);
  const state = drawing(page);
  assert.equal(state.hasColor(), false);
  for (const color of page.palette) assert.equal(state.paint(0, color), true);
  assert.equal(state.hasColor(), true);
  page.regions.forEach((_, i) => state.paint(i, page.palette[0]));
  assert.equal(state.solved(), false);
});

test('undo restores the previous color after repainting or erasing', () => {
  const state = drawing(sheet(0, 1, 1));
  state.paint(1, 0);
  state.paint(1, 3);
  state.paint(1, 3);
  state.paint(1, null);
  assert.equal(state.hasColor(), false);
  state.undo();
  assert.equal(state.colors[1], 3);
  state.undo();
  assert.equal(state.colors[1], 0);
  state.undo();
  assert.equal(state.hasColor(), false);
  assert.equal(state.canUndo(), false);
});

test('balloons progress from two to five symbols without making smaller targets', () => {
  for (const level of [0, 1, 2]) {
    for (let round = 0; round < 15; round++) {
      const {regions, palette} = sheet(1, level, round);
      const colors = new Map(regions.map(({label, target}) => [label, target]));
      assert.equal(colors.size, [2,3,5][level]);
      assert.deepEqual(new Set(colors.values()), new Set(palette));
      const counts = [...colors.keys()].map(label => regions.filter(r => r.label === label).length);
      assert.deepEqual(counts.sort(), [[2,2], [2,2,2], [1,1,2,2,2]][level]);
      for (const {label, target} of regions) assert.equal(colors.get(label), target);
      assert.notDeepEqual(regions.map(r => r.label), sheet(1, level, round + 1).regions.map(r => r.label));
    }
  }
  assert.match(sheet(1, 2, 0).picture, /Balon, kwadrat/);
  assert.match(sheet(1, 2, 0, false, 'en').picture, /Balloon, square/);
});

test('butterfly patterns change and unused crayons increase with difficulty', () => {
  for (const level of [0, 1, 2]) {
    let previous;
    for (let round = 0; round < 12; round++) {
      const {regions, palette} = sheet(2, level, round);
      const pattern = regions.map(({target}) => palette.indexOf(target));
      assert.notDeepEqual(pattern, previous);
      previous = pattern;
      assert.equal(palette.length - new Set(pattern).size, level);
      assert.ok(pattern.includes(0), 'the initially selected crayon is always usable');
      const [top, bottom, bigDrop, spot, smallDrop, topCircle, bottomCircle] = pattern;
      assert.notEqual(top, bottom);
      assert.ok(![bigDrop, spot, topCircle].includes(top));
      assert.ok(![smallDrop, bottomCircle].includes(bottom));
    }
  }
});

test('each guided page is solvable with its palette and rejects mismatches without losing work', () => {
  for (const game of [1, 2]) {
    for (const level of [0, 1, 2]) {
      for (let round = 0; round < 8; round++) {
        const page = sheet(game, level, round);
        const state = drawing(page);
        assert.equal(page.regions.length, (game === 1 ? 4 : 3) + level * 2);
        page.regions.forEach(({target}, index) => {
          assert.equal(state.solved(), false);
          assert.equal(state.paint(index, target), true);
          const wrong = page.palette.find(color => color !== target);
          assert.equal(state.paint(index, wrong), false);
          assert.equal(state.colors[index], target);
        });
        assert.equal(state.solved(), true);
        state.undo();
        assert.equal(state.solved(), false);
      }
    }
  }
});

test('Polish and English sheets use the same picture, palette and solutions', () => {
  const examples = [
    ['Kropka 1', 'Spot 1'],
    ['Balon, serce', 'Balloon, heart'],
    ['Górne skrzydło', 'Top wing']
  ];
  examples.forEach(([polish, english], game) => {
    const pl = sheet(game, 2, 0);
    const en = sheet(game, 2, 0, false, 'en');
    assert.deepEqual(pl, sheet(game, 2, 0, false, 'pl'));
    assert.equal(en.regions[pl.regions.findIndex(region => region.label === polish)].label, english);
    assert.deepEqual(en.palette, pl.palette);
    assert.deepEqual(en.regions.map(r => r.target), pl.regions.map(r => r.target));
    assert.deepEqual(en.picture.replace(/aria-label="[^"]*"/g, ''), pl.picture.replace(/aria-label="[^"]*"/g, ''));
    assert.doesNotMatch(en.picture, /undefined/);
  });
});
