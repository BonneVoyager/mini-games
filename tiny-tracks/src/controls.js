'use strict';

const controls = (() => {
  const { N, E, W, back, toward } = tracks;
  const routes = () => [state.check, state.check.second].filter(Boolean);
  const isStart = (id) => id === state.level.start || id === state.level.second?.start;
  const tunnel = (id) => state.level.tunnels.find((pair) => pair.includes(id));

  function incoming(id) {
    const { level, pieces } = state;
    if (isStart(id)) return W;
    for (const train of routes()) {
      if (train.at === id) return train.into;
      const i = train.route.indexOf(id);
      // The first square beyond a tunnel has no adjacent predecessor.
      if (i > 0) return toward(id, train.route[i - 1], level) || N;
    }
    const next = (side) => tracks.neighbor(id, side, level);
    const connected = tracks.sides.find(
      (side) => (level.fixed[next(side)] || pieces[next(side)]) & back(side)
    );
    if (connected) return connected;
    if (level.water.includes(id)) {
      const bank = (side) =>
        next(side) >= 0 && !level.water.includes(next(side)) && !level.rocks.includes(next(side));
      return bank(W) && bank(E) ? W : N;
    }
    return id === level.end || id === level.second?.end ? E : W;
  }

  function explain(id, text) {
    if (gesture) {
      gesture.dragged = true;
      if (gesture.blocked === id) return;
      gesture.blocked = id;
    }
    railAudio.play('rock');
    say(text);
  }
  function obstacle(id) {
    const { level } = state;
    if (level.lakes.includes(id)) return explain(id, 'Go around the water!');
    if (level.rocks.includes(id)) return explain(id, 'Go around the rocks!');
    if (level.fixed[id]) return explain(id, 'Follow the fixed rails!');
    explain(id, 'Join the matching tunnels!');
  }
  function overBudget(pieces) {
    const { water, bridges } = state.level;
    return water.filter((id) => pieces[id]).length > bridges;
  }

  // With a free hand, tapping around a corner bends the last loose rail.
  // Never turn a bridge, a fixed tile or the end of a completed route.
  function bend(id, pieces) {
    const { level } = state;
    if (isStart(id) || routes().some((train) => train.at === id)) return;
    for (const train of routes()) {
      const last = train.route.at(-1);
      if (train.arrived || last === undefined || level.fixed[last] || level.water.includes(last)) continue;
      const out = toward(last, id, level);
      if (!out) continue;
      const entry = incoming(last);
      if (entry === out) continue;
      pieces[last] = entry | out;
      return back(out);
    }
  }

  function tap(id, kind = state.tool, drop = false) {
    if (id < 0 || state.phase !== 'building') return;
    const { level } = state;
    if (tracks.blocked(id, level)) return obstacle(id);
    const pieces = state.pieces.slice();
    const old = pieces[id];
    if (state.hint?.id === id && !drop) pieces[id] = state.hint.piece;
    else if (old && !drop && level.water.includes(id)) pieces[id] = 0;
    else if (old && !drop && (!kind || tracks.straight(old) === (kind === 'straight'))) {
      pieces[id] = tracks.turn(old);
    } else {
      const entry = (!kind && !old && bend(id, pieces)) || incoming(id);
      pieces[id] = tracks.fit(id, entry, kind, pieces, level);
    }
    if (overBudget(pieces)) return explain(id, 'Tap a bridge to reuse it!');
    edit(pieces, !pieces[id] ? 'undo' : old ? 'rotate' : 'place');
  }

  function begin(e) {
    if (gesture || e.button !== 0 || !e.isPrimary || state.phase !== 'building') return;
    const button = e.target.closest('button');
    const tool = tools.includes(button?.id) ? button.id : null;
    if (button && !tool && !button.closest('#lawn')) return;
    const x = e.clientX,
      y = e.clientY;
    let id = scene.locate(x, y);
    const fromTrain = !tool && id < 0;
    if (fromTrain) {
      id = scene.trainAt(x, y);
      if (id < 0) return;
    }
    state.showAfter = Infinity;
    gesture = {
      pointer: e.pointerId,
      x,
      y,
      tool,
      fromTrain,
      dragged: false,
      line: tool ? [] : [{ id, into: incoming(id), pieces: state.pieces }]
    };
  }

  function extend(id) {
    const g = gesture;
    const { line } = g;
    const prev = line.at(-1);
    if (id < 0 || id === prev.id) return;
    const { level } = state;
    const exit = tunnel(prev.id),
      entrance = tunnel(id);
    // Pause on a mouth until the finger reaches the rail under either
    // matching arch. Ignore intervening scenery when sliding across the hill.
    const out = toward(prev.id, id, level);
    if (exit ? !exit.includes(id - level.cols) : !out) return;
    if (entrance && out !== N) return obstacle(id);
    if (level.rocks.includes(id)) return obstacle(id);
    if (level.rocks.includes(prev.id)) return obstacle(prev.id);

    // Keep the board at each step so reversing a swipe restores existing
    // pieces exactly, including bridges that were already in place.
    const earlier = line.findIndex((step) => step.id === id || entrance?.includes(step.id));
    if (earlier >= 0) {
      line.length = earlier + 1;
      g.blocked = null;
      edit(line[earlier].pieces, 'undo');
      return;
    }
    const pieces = prev.pieces.slice();
    const fixed = level.fixed[prev.id];
    const bridge = level.water.includes(prev.id);
    let entry = prev.into;
    if (line.length === 1 && !isStart(prev.id) && (fixed || bridge || out === entry)) entry = back(out);
    if (fixed && (!(fixed & out) || out !== back(entry))) return obstacle(prev.id);
    if (bridge && out !== back(entry)) return explain(id, 'Bridges go straight!');
    if (!exit && !fixed) pieces[prev.id] = entry | out;

    const into = exit ? N : back(out);
    if (level.fixed[id] && !(level.fixed[id] & into)) return obstacle(id);
    if (!entrance && !level.fixed[id]) {
      pieces[id] = isStart(id) ? into | W : tracks.fit(id, into, null, pieces, level);
    }
    if (overBudget(pieces)) return explain(id, 'Tap a bridge to reuse it!');
    line.push({ id, into, pieces });
    g.dragged = true;
    g.blocked = null;
    state.tool = null;
    edit(pieces);
  }

  function move(e) {
    const g = gesture;
    if (!g || e.pointerId !== g.pointer) return;
    const x = e.clientX,
      y = e.clientY;
    const distance = Math.hypot(x - g.x, y - g.y);
    if (g.tool) {
      if (distance > 9 || g.dragged) {
        g.dragged = true;
        state.dragIcon = { kind: g.tool, x, y };
      }
    } else {
      // Sample between pointer events so even a fast swipe visits each square.
      const n = Math.max(1, Math.ceil(distance / 9));
      for (let i = 1; i <= n; i++) extend(scene.locate(g.x + ((x - g.x) * i) / n, g.y + ((y - g.y) * i) / n));
      g.x = x;
      g.y = y;
    }
  }
  function cancel(e) {
    if (e?.pointerId !== undefined && e.pointerId !== gesture?.pointer) return;
    gesture = null;
    state.dragIcon = null;
  }
  function release(e) {
    const g = gesture;
    if (!g || g.pointer !== e.pointerId) return;
    move(e);
    cancel();
    const id = scene.locate(e.clientX, e.clientY);
    // A diagonal swipe from the cab may graze the next square before
    // ending on the highlighted start. Still give the child a first rail.
    if (g.fromTrain && g.line.length === 1 && id === g.line[0].id && !state.pieces[id]) return tap(id);
    if (g.tool) {
      if (g.dragged) tap(id, g.tool, true);
      else select(g.tool);
    } else if (!g.dragged) {
      const first = g.line[0].id;
      if (g.fromTrain && id !== first) {
        if (state.check.ready) ride();
        else {
          state.showAfter = performance.now() + 200;
          railAudio.play('whistle');
          say('Draw from the train!');
        }
      } else tap(first);
    }
  }
  function select(name) {
    if (state.phase !== 'building') return;
    state.tool = state.tool === name ? null : name;
    state.hint = null;
    notice = '';
    railAudio.play('rotate');
    update();
  }
  return { begin, move, release, cancel, tap, select };
})();
