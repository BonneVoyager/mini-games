const HopSession = (() => {
  // Keep the next board for each activity and difficulty, never a partial move.
  function restore(saved, games) {
    const rounds = {};
    for (const id of games) {
      for (let level = 0; level < 3; level++) {
        const key = id + '.' + level;
        const n = saved?.rounds?.[key];
        if (Number.isInteger(n) && n > 0 && n < 2 ** 32) rounds[key] = n;
      }
    }
    return { last: games.includes(saved?.last) ? saved.last : null, rounds };
  }

  // Matching cards and fireflies each have just one pending action at a time.
  function timer() {
    let handle, action, remaining, due;
    let paused = false;
    function cancel() {
      clearTimeout(handle);
      action = null;
    }
    function run() {
      due = performance.now() + remaining;
      handle = setTimeout(() => {
        const next = action;
        action = null;
        next();
      }, remaining);
    }
    function after(fn, ms) {
      cancel();
      action = fn;
      remaining = ms;
      if (!paused) run();
    }
    function pause(value) {
      if (value === paused) return;
      paused = value;
      if (!action) return;
      if (paused) {
        clearTimeout(handle);
        remaining = Math.max(0, due - performance.now());
      } else run();
    }
    return { after, cancel, pause };
  }

  return { restore, timer };
})();

if (typeof module !== 'undefined') module.exports = HopSession;
