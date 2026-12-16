'use strict';

const TOTAL = 10;

const rand = (n) => Math.floor(Math.random() * n),
  range = (n) => Array.from({ length: n }, (_, i) => i);
function shuffle(a) {
  for (let i = a.length - 1; i > 0; --i) {
    let j = rand(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// A deck contains five addition facts. Each is immediately undone in the next round.
// Store only the operands and the round, never markup or a computed answer.
function makeDeck(level) {
  const opening = [
    [2, 1],
    [3, 1],
    [5, 2]
  ][level - 1];
  const rest =
    level === 1
      ? [
          [1, 1],
          [3, 1],
          [4, 1],
          [0, 1]
        ]
      : level === 2
        ? [
            [1, 2],
            [2, 3],
            [0, 2],
            [2 + rand(2), 2]
          ]
        : [
            [4, 4],
            [5 + rand(3), 3],
            [5, 5],
            [1 + rand(4), 2]
          ];
  // No two consecutive questions have the same answer.
  const sequence = [];
  function order(remaining, last) {
    if (!remaining.length) return true;
    for (const pair of remaining) {
      if (pair[0] + pair[1] === last) continue;
      sequence.push(pair);
      if (
        order(
          remaining.filter((p) => p !== pair),
          pair[0]
        )
      )
        return true;
      sequence.pop();
    }
    return false;
  }
  order(shuffle(rest), opening[0]);
  return [opening, ...sequence];
}
function makeTask(level, index, deck) {
  const [start, step] = deck[Math.floor(index / 2)];
  const max = level === 3 ? 10 : 5,
    sign = index % 2 ? -1 : 1;
  const a = sign === 1 ? start : start + step,
    result = a + step * sign;
  const low = Math.max(0, Math.min(max - 2, result - rand(3)));
  return { a, step, sign, result, max, options: range(3).map((i) => low + i) };
}

// One shuffle bag per world spans levels and replays. Manual picks always win,
// but never put a previously seen item back in the remaining pool.
function drawSubject(bag, count, manual) {
  if (!bag.remaining.length) {
    const ids = shuffle(range(count));
    // Don't open a new cycle with the item that closed the last one.
    if (ids[0] === bag.last) {
      const j = 1 + rand(ids.length - 1);
      [ids[0], ids[j]] = [ids[j], ids[0]];
    }
    bag.remaining = ids;
  }
  const choice = manual ?? bag.remaining[0];
  bag.remaining = bag.remaining.filter((id) => id !== choice);
  bag.last = choice;
  return choice;
}
