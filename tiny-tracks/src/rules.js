'use strict';

// Each rail joins two compass points on a square. Grid coordinates stay in
// landscape order even when the view rotates or the train takes a tunnel.
const tracks = (() => {
  const N = 1,
    E = 2,
    S = 4,
    W = 8,
    sides = [N, E, S, W];
  const back = (side) => ((side << 2) | (side >> 2)) & 15;
  const turn = (piece) => ((piece << 1) | (piece >> 3)) & 15;
  const straight = (piece) => piece === (E | W) || piece === (N | S);
  function neighbor(id, side, { cols, rows }) {
    if (id < 0 || id >= cols * rows) return -1;
    if (side === N && id >= cols) return id - cols;
    if (side === E && id % cols !== cols - 1) return id + 1;
    if (side === S && id < cols * (rows - 1)) return id + cols;
    if (side === W && id % cols !== 0) return id - 1;
    return -1;
  }
  const toward = (a, b, level) => (b >= 0 ? sides.find((side) => neighbor(a, side, level) === b) : undefined);
  const tunnel = (id, level) => level.tunnels.find((pair) => pair.includes(id));
  function blocked(id, level) {
    return (
      id < 0 ||
      id >= level.cols * level.rows ||
      level.rocks.includes(id) ||
      Boolean(level.fixed[id] || tunnel(id, level))
    );
  }

  // Every tunnel faces south. Both the approach and the first rail on the
  // far side meet a mouth on their north edge.
  function step(id, out, level) {
    const next = neighbor(id, out, level);
    const pair = tunnel(next, level);
    if (pair && out === N) {
      const other = pair[0] === next ? pair[1] : pair[0];
      const exit = other + level.cols;
      return { at: level.rocks.includes(exit) ? -1 : exit, into: N };
    }
    const wall = pair || level.rocks.includes(next);
    return { at: wall ? -1 : next, into: back(out) };
  }
  function delivered(route, level) {
    return (
      level.birds.every((id) => route.includes(id)) &&
      (!level.cargo || route.indexOf(level.birds[0]) < route.indexOf(level.birds[1]))
    );
  }

  // The crossing's two decks never turn into each other.
  function follow(pieces, level, train) {
    let at = train.start,
      into = W;
    const route = [];
    while (at >= 0 && !route.includes(at)) {
      const piece = level.fixed[at] || pieces[at];
      if (!(piece & into)) break;
      const out = piece === 15 && level.fixed[at] === 15 ? back(into) : piece ^ into;
      if (!sides.includes(out) || (level.water.includes(at) && !straight(piece))) break;
      route.push(at);
      if (at === train.end && out === E) return { route, at: -1, into: W, arrived: true };
      if (level.second && out === E && (at === level.end || at === level.second.end))
        return { route, at: -1, into: W, arrived: false, wrongStation: true };
      ({ at, into } = step(at, out, level));
    }
    if (level.fixed[at] || route.includes(at)) at = -1;
    return { route, at, into, arrived: false };
  }
  function trace(pieces, level) {
    const first = follow(pieces, level, level);
    const second = level.second && follow(pieces, level, level.second);
    const count = level.water.filter((id) => pieces[id]).length;
    const ready =
      first.arrived &&
      delivered(first.route, level) &&
      count <= level.bridges &&
      (!second ||
        (second.arrived && !second.route.some((id) => first.route.includes(id) && level.fixed[id] !== 15)));
    return { ...first, second, ready };
  }

  // Prefer joining existing rails. Fit sees only the immediate neighbors,
  // leaving the child to decide where to take the line.
  function fit(id, into, kind, pieces, level) {
    if (blocked(id, level) || !sides.includes(into)) return 0;
    if (level.water.includes(id)) return into | back(into);
    let best = -Infinity,
      piece = 0;
    for (const dir of sides) {
      if (dir === into) continue;
      const option = into | dir;
      if (kind && (kind === 'straight') !== straight(option)) continue;
      const { at, into: entry } = step(id, dir, level);
      const next = level.fixed[at] || pieces[at];
      let score = straight(option) ? 1 : 0;
      if (dir === E && (id === level.end || id === level.second?.end)) score += 20;
      else if (at < 0) score -= 10;
      else if (dir === N && entry === N) score += 8;
      else if (next) score += next & entry ? 5 : -4;
      if (score > best) {
        piece = option;
        best = score;
      }
    }
    return piece;
  }

  // Search only on request. Charge more for replacing a child's track than
  // filling a blank tile. At a crossing the second route may share just that
  // square. A misplaced bridge must be reclaimed before building its replacement.
  function hint(pieces, level) {
    let best = Infinity,
      suggestion;
    const first = [],
      second = [];
    function visit(id, into, route, cost, bridges, fix) {
      if (id < 0 || cost >= best || route.includes(id)) return;
      const locked = level.fixed[id];
      if (route === second && first.includes(id) && locked !== 15) return;
      const water = level.water.includes(id);
      if (water && ++bridges > level.bridges) return;
      route.push(id);
      const train = route === first ? level : level.second;
      for (const out of sides) {
        if (out === into) continue;
        const piece = out | into;
        if ((water || locked === 15) && !straight(piece)) continue;
        if (locked && locked !== 15 && piece !== locked) continue;
        const wrong = !locked && pieces[id] !== piece;
        const price = cost + (wrong ? (pieces[id] ? 3 : 1) : 0);
        if (price >= best) continue;
        const action = fix || (wrong ? { id, piece } : undefined);
        if (id === train.end) {
          if (out !== E || !delivered(first, level)) continue;
          if (route === first && level.second) {
            visit(level.second.start, W, second, price, bridges, action);
            continue;
          }
          const spare = level.water.filter((i) => pieces[i] && !first.includes(i) && !second.includes(i));
          const excess = Math.max(0, bridges + spare.length - level.bridges);
          if (price + excess < best) {
            best = price + excess;
            suggestion = excess ? { id: spare[0], piece: 0 } : action;
          }
        } else {
          const next = step(id, out, level);
          visit(next.at, next.into, route, price, bridges, action);
        }
      }
      route.pop();
    }
    visit(level.start, W, first, 0, 0, undefined);
    return suggestion;
  }
  return {
    N,
    E,
    S,
    W,
    sides,
    levels: trackLevels,
    back,
    turn,
    straight,
    neighbor,
    toward,
    blocked,
    trace,
    fit,
    hint
  };
})();
