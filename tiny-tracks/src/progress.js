'use strict';

const journey = (() => {
  const worlds = [
    { name: 'Clover Valley', mascot: 'bunny', goal: 'Pick up the bunnies!' },
    { name: 'Puffin Bay', mascot: 'puffin', goal: 'Build bridges to reach the puffins!' },
    { name: 'Autumn Forest', mascot: 'fox', goal: 'Make deliveries and explore the tunnels!' },
    { name: 'Snowbell Junction', mascot: 'snowman', goal: 'Bring both trains home!' }
  ];
  const rewards = {
    3: ['house', 'Creative Island'],
    6: ['apples', 'Apple crates'],
    9: ['blue', 'Blue train'],
    12: ['puffin', 'Puffin'],
    15: ['windmill', 'Windmill'],
    18: ['gold', 'Golden train'],
    21: ['fox', 'Fox'],
    24: ['bakery', 'Bakery'],
    27: ['green', 'Green train'],
    30: ['snowman', 'Snowbell Junction']
  };

  function blank(level) {
    return Object.assign(Array(level.cols * level.rows).fill(0), level.fixed);
  }
  function valid(pieces, level) {
    if (!Array.isArray(pieces) || pieces.length !== level.cols * level.rows) return false;
    return (
      pieces.every((mask, id) => {
        if (tracks.blocked(id, level)) return mask === (level.fixed[id] || 0);
        if (level.water.includes(id) && mask) return tracks.straight(mask);
        return [0, 3, 5, 6, 9, 10, 12].includes(mask);
      }) && level.water.filter((id) => pieces[id]).length <= level.bridges
    );
  }
  // Unlocking is sequential, so one counter also records which tickets were earned.
  function restore(data) {
    const tickets = Number.isInteger(data?.tickets)
      ? Math.max(0, Math.min(tracks.levels.length, data.tickets))
      : 0;
    const board = data?.board;
    const keep =
      board?.index === tickets && tracks.levels[tickets] && valid(board.pieces, tracks.levels[tickets]);
    const lang = data?.lang === 'pl' ? 'pl' : 'en';
    return { tickets, sound: data?.sound !== false, lang, board: keep ? board : null };
  }
  function complete(save, index) {
    if (index !== save.tickets || !tracks.levels[index]) return false;
    save.tickets++;
    save.board = null;
    return true;
  }
  return { worlds, rewards, blank, restore, complete };
})();
