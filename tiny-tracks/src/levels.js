'use strict';

// Read the rows as the landscape board, with trains entering from the west.
// @ passenger, A apples, B bakery, # rock, ~ lake, = bridge site,
// - | fixed rails, + overpass, S and M pairs of star and moon tunnels.
const trackLevels = (() => {
  function puzzle(world, rows, bridges = 0) {
    const cols = rows[0].length;
    const map = rows.join('');
    const sites = (symbol) =>
      Array.from(map, (cell, id) => (cell === symbol ? id : -1)).filter((id) => id >= 0);
    const fixed = {};
    for (const [symbol, mask] of [
      ['-', 10],
      ['|', 5],
      ['+', 15]
    ]) {
      for (const id of sites(symbol)) fixed[id] = mask;
    }
    const cargo = map.includes('A');
    const snow = world === 'snow';
    const bottom = (rows.length - 1) * cols;
    const lakes = sites('~');
    return {
      world,
      cols,
      rows: rows.length,
      cargo,
      start: snow ? 0 : bottom,
      end: snow ? map.length - 1 : cols - 1,
      second: snow ? { start: bottom, end: cols - 1 } : null,
      birds: cargo ? [map.indexOf('A'), map.indexOf('B')] : sites('@'),
      rocks: [...sites('#'), ...lakes],
      lakes,
      fixed,
      water: sites('='),
      bridges,
      tunnels: [sites('S'), sites('M')].filter((pair) => pair.length)
    };
  }
  const clover = (...rows) => puzzle('clover', rows);
  const bay = (bridges, ...rows) => puzzle('bay', rows, bridges);
  const autumn = (...rows) => puzzle('autumn', rows);
  return [
    // Clover Valley. Find the rabbits, then weave around lakes and join existing rails.
    clover('....', '....', '.@..', '....'),
    clover('.....', '...@.', '.@...', '.....'),
    clover('..#..', '.@...', '..#@.', '.....'),
    clover('.....', '@.#..', '..#.@', '..@..'),
    clover('.@...', '..~~.', '.~~..', '...@.', '.....'),
    clover('.@-..', '...#.', '#|###', '...@.', '.....'),
    clover('.....', '.@#..', '..#@.', '.@#..', '.....'),
    clover('..@..', '.~.#.', '.~.@.', '.~.#.', '..-..'),
    clover('.@.#.', '..-..', '..#.@', '.@#..', '.....'),
    clover('@....', '.#.##', '...@.', '.##..', '..@..'),

    // Puffin Bay. First learn to cross a stream, then plan where to spend bridges.
    bay(1, '..=..', '.@=..', '..=@.', '..=..'),
    bay(1, '.....', '.@...', '=====', '..#..', '...@.'),
    bay(1, '..~..', '@.=..', '..~.#', '..=@.', '..~..'),
    bay(1, '...=..', '.@.=#.', '.#.=.@', '..@=..'),
    bay(1, '.@...', '...#.', '=~===', '.#..@', '..@..'),
    bay(2, '.=.=..', '.=@=..', '.=.=#.', '.=.=.@'),
    bay(2, '.=.=.', '@~.=.', '.=.~.', '.~@=.', '.=.~.'),
    bay(2, '.....', '=~~==', '.@..@', '==~~=', '..@..'),
    bay(2, '.~.~..', '.=@=..', '.~.=#.', '.=@~.@', '.~.=..'),
    bay(3, '..=.@.', '..=###', '@.=...', '##=...', '..=..@'),

    // Autumn Forest. Gather apples before visiting the bakery. Then find the
    // matching exits of mountain tunnels, first alone and then with deliveries.
    autumn('.A...', '..#..', '.#...', '...B.'),
    autumn('..#..', '...#.', '..A..', '.B...', '.....'),
    autumn('.....', '.#A..', '...#.', '.B...', '..#..'),
    autumn('.B...', '..#..', '...A.', '.#...', '.....'),
    autumn('#S#~#S.', '...~...', '.@.~...', '...~...'),
    autumn('S#M~MS.', '...~#..', '.@.~...', '...~.@.'),
    autumn('M#S~MS.', '...~...', '.@.~.#.', '...~@..'),
    autumn('S#M~SM.', '...~...', '.A.~.B.', '...~...'),
    autumn('#SM~MS.', '...~...', '.#.~~..', '..A~B..', '...~...'),
    // Both stops are on the far bank. The shorter path visits them in reverse.
    autumn('M#S~SM.', '...~...', '.#.~.B.', '...~.#.', '...~..A'),

    // Snowbell Junction. The star and moon trains must use different decks.
    puzzle('snow', ['.....', '.#...', '..+..', '...#.', '.....'])
  ];
})();
