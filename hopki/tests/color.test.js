const test = require('node:test');
const assert = require('node:assert/strict');
const { drawing, sheet } = require('../src/color.js');

test('all twelve coloring pages have distinct subjects, labels and playable areas in both languages', () => {
  for (const level of [0, 1, 2]) {
    const pages = Array.from({length: 12}, (_, round) => sheet(0, level, round));
    assert.equal(new Set(pages.map(page => page.heading)).size, 12);
    assert.equal(new Set(pages.map(page => page.picture.replace(/aria-label="[^"]*"/g, ''))).size, 12);
    for (const [round, page] of pages.entries()) {
      const english = sheet(0, level, round, false, 'en');
      assert.match(page.heading, /^Pokoloruj /);
      assert.match(english.heading, /^Color /);
      assert.doesNotMatch(english.picture, /undefined/);
      assert.ok(page.regions.length >= 8);
      assert.equal(page.regions.length, english.regions.length);
      const drawingState = drawing(page);
      page.regions.forEach(({label, target}, i) => {
        assert.ok(label && english.regions[i].label);
        assert.equal(target, null);
        assert.ok(page.picture.includes(`data-region="${i}"`));
        assert.equal(drawingState.paint(i, page.palette[i % page.palette.length]), true);
      });
      assert.equal(drawingState.solved(), false);
    }
    assert.equal(sheet(0, level, 12).heading, pages[0].heading);
  }
});

test('twelve consecutive rounds have different layouts and answers for both guided activities', () => {
  for (const game of [1, 2]) {
    for (const level of [0, 1, 2]) {
      const pages = Array.from({length: 12}, (_, round) => sheet(game, level, round));
      assert.equal(new Set(pages.map(p => p.picture)).size, 12);
      assert.equal(new Set(pages.map(p => p.regions.map(r => r.target).join())).size, 12);
    }
  }
});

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

test('balloons progress from individual shapes to six distinct pairs on eight balloons', () => {
  for (const level of [0, 1, 2]) {
    for (let round = 0; round < 15; round++) {
      const {regions, palette} = sheet(1, level, round);
      const colors = new Map(regions.map(({label, target}) => [label, target]));
      assert.equal(colors.size, [2,3,6][level]);
      assert.deepEqual(new Set(colors.values()), new Set(palette));
      const counts = [...colors.keys()].map(label => regions.filter(r => r.label === label).length);
      assert.deepEqual(counts.sort(), [[2,2], [2,2,2], [1,1,1,1,2,2]][level]);
      for (const {label, target} of regions) assert.equal(colors.get(label), target);
      assert.notDeepEqual(regions.map(r => r.label), sheet(1, level, round + 1).regions.map(r => r.label));
    }
  }
  const {picture, signs} = sheet(1, 2, 0);
  assert.match(picture, /Balon, serce, kwadrat/);
  assert.match(sheet(1, 2, 0, false, 'en').picture, /Balloon, heart, square/);
  for (const [upper, lower] of signs) {
    assert.ok(signs.some(([a,b]) => a === upper && b !== lower));
    assert.ok(signs.some(([a,b]) => a !== upper && b === lower));
  }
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

test('each guided page is solvable and the first two levels give immediate feedback', () => {
  for (const game of [1, 2]) {
    for (const level of [0, 1, 2]) {
      for (let round = 0; round < 12; round++) {
        const page = sheet(game, level, round);
        const state = drawing(page);
        assert.equal(page.regions.length, (game === 1 ? 4 : 3) + level * 2);
        page.regions.forEach(({target}, index) => {
          assert.equal(state.solved(), false);
          assert.equal(state.paint(index, target), true);
          if (level < 2) {
            const wrong = page.palette.find(color => color !== target);
            assert.equal(state.paint(index, wrong), false);
          }
          assert.equal(state.colors[index], target);
        });
        assert.equal(state.solved(), true);
        state.undo();
        assert.equal(state.solved(), false);
      }
    }
  }
});

test('hard pages mark mistakes only after the whole picture or correction group is filled', () => {
  for (const game of [1, 2]) {
    const page = sheet(game, 2, 0);
    const state = drawing(page);
    const answers = page.regions.map(r => r.target);
    const wrong = i => page.palette.filter(color => color !== answers[i]);
    answers.forEach((target, i) => {
      assert.ok(state.paint(i, i < 2 ? wrong(i)[0] : target));
      assert.equal(state.newHints(), i === answers.length - 1);
      if (i < answers.length - 1) {
        assert.ok(!answers.some((_, j) => state.marked(j) || state.locked(j)));
      }
    });
    assert.equal(state.solved(), false);
    assert.ok(state.marked(0) && state.marked(1));
    assert.equal(state.colors[0], wrong(0)[0]);
    assert.equal(state.canUndo(), false);
    assert.equal(state.paint(2, wrong(2)[0]), false);
    assert.equal(state.paint(2, null), false);
    assert.equal(state.colors[2], answers[2]);

    state.paint(0, wrong(0)[1]);
    assert.equal(state.newHints(), false);
    assert.ok(!state.marked(0) && !state.locked(0), 'trial color gets no early feedback');
    state.undo();
    assert.ok(state.marked(0));
    state.paint(0, wrong(0)[1]);
    state.paint(1, null);
    assert.ok(state.marked(1) && !state.marked(0), 'erasing cannot force a check');
    state.paint(1, wrong(1)[0]);
    assert.ok(state.marked(1) && !state.marked(0), 'the original mistake is not a new choice');
    state.paint(1, answers[1]);
    assert.equal(state.newHints(), true);
    assert.ok(state.marked(0) && state.locked(1));
    state.paint(0, answers[0]);
    assert.equal(state.solved(), true);
  }
});

test('Polish and English sheets use the same picture, palette and solutions', () => {
  const examples = [
    ['Kropka 1', 'Spot 1'],
    ['Balon, serce, kwadrat', 'Balloon, heart, square'],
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
