'use strict';

// The delivery pictured in the mission, on the train and at the station must
// stay the same even if a puzzle is reopened halfway through.
const railStory = (() => {
  const treats = ['pie', 'bun', 'muffin', 'bread'];
  const winter = [
    'stars',
    'parallel',
    'together',
    'stars',
    'crossing',
    'together',
    'crossing',
    'bridge',
    'stars',
    'crossing'
  ];
  function delivery(index) {
    if (!tracks.levels[index].cargo) return null;
    const previous = tracks.levels.slice(0, index).filter((level) => level.cargo).length;
    return treats[previous % treats.length];
  }

  function opening({ level, index, mascot }) {
    if (level.second) return winter[index % 10];
    if (level.cargo) return index % 2 ? 'bake' : 'apples';
    if (level.tunnels.length === 1) return 'tunnel';
    if (level.tunnels.length) return 'match';
    if (mascot === 'puffin') {
      if (index === 10) return 'bridge';
      return ['puffins', 'bay', 'greet'][index % 3];
    }
    if (index === 0) return 'bunny';
    return ['greet', 'bunnies', 'hop'][index % 3];
  }

  // Only react to milestones. Laying a long line or looking at a board
  // should not produce a running commentary for every single square.
  function guidance({ level, index, mascot, check, hint, pieces }) {
    if (check.ready) return index === 0 ? 'go' : 'ready';
    if (hint) return hint.piece ? 'hint' : 'remove';
    if (level.second) {
      if (check.wrongStation || check.second.wrongStation) return 'stars';
      if (check.arrived) return 'blue';
      if (check.second.arrived) return 'red';
      return;
    }
    if (check.at >= 0 && pieces[check.at] && !level.water.includes(check.at)) return 'turn';
    const [basket, shop] = level.birds;
    if (level.cargo) {
      const a = check.route.indexOf(basket);
      const b = check.route.indexOf(shop);
      if (b >= 0 && (a < 0 || a > b)) return 'first';
      if (check.arrived && a < 0) return 'first';
      if (a >= 0 && b < 0) return 'bakery';
    }
    const collected = level.birds.every((id) => check.route.includes(id));
    if (check.arrived && !collected)
      return { bunny: 'missBunny', puffin: 'missPuffin', fox: 'missFox' }[mascot];
    if (collected && (index === 0 || level.cargo)) return 'station';
  }

  function arrival({ level, mascot, reward, delivery, index, celebration, first }) {
    if (reward) {
      const [item] = reward;
      if (item === 'house') return 'island';
      if (item === 'snowman') return 'snow';
      if (reward[2] === 'color') return 'color';
      return 'unlock';
    }
    if (level.second) {
      if (first && index === tracks.levels.length - 1) return 'finale';
      return ['both', 'cheer', 'success'][celebration];
    }
    if (delivery) return 'delivery';
    if (index === 0 && first) return 'ticket';
    const home = {
      bunny: level.birds.length > 1 ? 'hopHome' : 'bunnyHome',
      puffin: 'puffinHome',
      fox: level.birds.length > 1 ? 'home' : 'foxHome'
    };
    return [home[mascot], 'success', 'cheer'][celebration];
  }

  return { delivery, opening, guidance, arrival };
})();
