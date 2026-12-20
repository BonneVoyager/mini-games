'use strict';

const journey = (() => {
  const worlds = [
    { name: 'Clover Valley', mascot: 'bunny', goal: 'Pick up the bunnies!' },
    { name: 'Puffin Bay', mascot: 'puffin', goal: 'Build bridges to reach the puffins!' },
    { name: 'Autumn Forest', mascot: 'fox', goal: 'Make deliveries and explore the tunnels!' },
    { name: 'Snowbell Junction', mascot: 'snowman', goal: 'Match the stars and the moons!' }
  ];
  const rewards = {
    3: ['house', 'Creative Island'],
    6: ['apples', 'Apple crates'],
    9: ['blue', 'Blue train', 'color'],
    12: ['puffin', 'Puffin'],
    15: ['windmill', 'Windmill'],
    18: ['gold', 'Golden train', 'color'],
    21: ['fox', 'Fox'],
    24: ['bakery', 'Bakery'],
    27: ['green', 'Green train', 'color'],
    30: ['snowman', 'Snowbell Junction'],
    33: ['pink', 'Pink train', 'color'],
    36: ['teal', 'Turquoise train', 'color'],
    39: ['violet', 'Purple train', 'color']
  };

  function colors(tickets) {
    const palette = ['red'];
    for (const [needed, [id, , kind]] of Object.entries(rewards)) {
      if (needed <= tickets && kind === 'color') palette.push(id);
    }
    return palette;
  }

  function blank(level) {
    return Object.assign(Array(level.cols * level.rows).fill(0), level.fixed);
  }
  function valid(pieces, level) {
    if (!Array.isArray(pieces) || pieces.length !== level.cols * level.rows) return false;
    return (
      Array.from(pieces).every((mask, id) => {
        if (tracks.blocked(id, level)) return mask === (level.fixed[id] || 0);
        if (level.water.includes(id) && mask) return tracks.straight(mask);
        return [0, 3, 5, 6, 9, 10, 12].includes(mask);
      }) && level.water.filter((id) => pieces[id]).length <= level.bridges
    );
  }
  // The original bonus board moved from puzzle 31 to 37. Its fixed overpass
  // distinguishes it from the new first winter puzzle, even on an empty board.
  const formerBonus = 36;
  function restore(data) {
    const tickets = Number.isInteger(data?.tickets)
      ? Math.max(0, Math.min(tracks.levels.length, data.tickets))
      : 0;
    const board = data?.board;
    const keep =
      board?.index === tickets && tracks.levels[tickets] && valid(board.pieces, tracks.levels[tickets]);
    const lang = data?.lang === 'pl' ? 'pl' : 'en';
    const save = { tickets, sound: data?.sound !== false, lang, board: keep ? board : null };
    const replay = data?.replay;
    const index = replay?.index;
    if (Number.isInteger(index) && index >= 0 && index < tickets && valid(replay.pieces, tracks.levels[index]))
      save.replay = { index, pieces: replay.pieces };
    if (tickets >= 30 && tickets < formerBonus) {
      const old = tickets === 30 && board?.index === 30 && !keep ? board.pieces : data?.bonusPieces;
      if (valid(old, tracks.levels[formerBonus])) save.bonusPieces = old;
    }
    return save;
  }
  // Keep the most recent replay separate from the next ticket's unfinished board.
  function remember(save, index, pieces) {
    if (index === save.tickets) save.board = { index, pieces };
    else if (index < save.tickets) save.replay = { index, pieces };
  }
  function complete(save, index) {
    if (save.replay?.index === index) delete save.replay;
    if (index !== save.tickets || !tracks.levels[index]) return false;
    save.tickets++;
    save.board = null;
    if (save.tickets === formerBonus && save.bonusPieces) {
      save.board = { index: formerBonus, pieces: save.bonusPieces };
      delete save.bonusPieces;
    }
    return true;
  }
  return { worlds, rewards, colors, blank, restore, remember, complete };
})();
