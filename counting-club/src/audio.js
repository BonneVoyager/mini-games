'use strict';

// Web Audio starts only on a user gesture. New instructions supersede old ones.
const audio = (() => {
  let ac,
    bed,
    serial = 0,
    source,
    beat = 0,
    timer,
    duck = false,
    once = false;
  const cache = new Map();
  let sleeping = false, remaining;
  function unlock() {
    if (sleeping || document.hidden) return;
    if (!ac) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      try {
        ac = new Audio();
        bed = ac.createGain();
        bed.connect(ac.destination);
        bed.gain.value = 0.8;
      } catch {
        return;
      }
    }
    if (ac.state === 'suspended' || ac.state === 'interrupted') ac.resume().catch(() => {});
    music();
  }

  // Browsers restrict fetch() between local files. Reuse one media element
  // for direct folder play so the first gesture unlocks subsequent clips.
  const player = new Audio();
  function playLocal(url) {
    return new Promise((resolve) => {
      player.src = url;
      player.onended = player.onerror = resolve;
      source = {
        stop() {
          player.pause();
          resolve();
        }
      };
      player.play().catch(resolve);
    });
  }

  function compile(url) {
    if (!cache.has(url)) {
      const buffer = fetch(url)
        .then((response) => response.ok ? response.arrayBuffer() : Promise.reject())
        .then((bytes) => ac.decodeAudioData(bytes))
        .catch(() => {
          cache.delete(url);
          return null;
        });
      cache.set(url, buffer);
    }
    return cache.get(url);
  }

  function hush(value) {
    duck = value;
    if (bed) bed.gain.setTargetAtTime(!prefs.music ? 0 : value ? 0.27 : 0.88, ac.currentTime, 0.11);
  }
  function stop() {
    serial++;
    remaining = null;
    if (source) {
      try {
        source.stop();
      } catch {}
      source = null;
    }
    hush(false);
  }

  function pause(value) {
    sleeping = value;
    if (sleeping) {
      // Restart only the interrupted word. Earlier tally callbacks must not run twice.
      const rest = remaining;
      stop();
      remaining = rest;
      ac?.suspend().catch(() => {});
    } else if (ac) {
      ac.resume().catch(() => {});
      if (remaining) {
        once = true;
        speak(...remaining);
      }
    }
    music();
  }
  async function speak(...line) {
    stop();
    const audible = prefs.voice || once;
    once = false;
    if (!ac || !audible || sleeping || document.hidden) return;
    const ticket = serial;
    hush(true);
    const cues = line.flat();
    for (const [i, cue] of cues.entries()) {
      if (ticket !== serial) return;
      remaining = cues.slice(i);
      if (typeof cue === 'function') {
        cue();
        continue;
      }
      if (typeof cue === 'number') {
        await new Promise((r) => setTimeout(r, cue));
        continue;
      }
      if (!voices[cue]) continue;
      const url = voicePath(cue, prefs.lang);
      if (location.protocol === 'file:') {
        await playLocal(url);
        continue;
      }
      const buffer = await compile(url);
      if (ticket !== serial) return;
      if (!buffer) continue;
      await new Promise((resolve) => {
        const s = ac.createBufferSource();
        s.buffer = buffer;
        s.connect(ac.destination);
        s.onended = resolve;
        source = s;
        s.start();
      });
    }
    if (ticket === serial) {
      remaining = null;
      source = null;
      hush(false);
    }
  }
  function tone(hz, delay, duration, vol, kind = 'sine', end = hz, bus) {
    if (!ac) return;
    const o = ac.createOscillator(),
      g = ac.createGain(),
      t = ac.currentTime + delay;
    o.type = kind;
    o.frequency.setValueAtTime(hz, t);
    o.frequency.exponentialRampToValueAtTime(end, t + duration * 0.83);
    g.gain.setValueAtTime(0.00001, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.035, duration * 0.15));
    g.gain.exponentialRampToValueAtTime(0.00005, t + duration);
    o.connect(g);
    g.connect(bus || ac.destination);
    o.start(t);
    o.stop(t + duration + 0.01);
  }
  const sounds = {
    tap: [[520, 0, 0.115, 0.045, 'sine', 780]],
    pick: [
      [523, 0, 0.19, 0.075],
      [784, 0.085, 0.23, 0.055]
    ],
    drop: [
      [390, 0, 0.19, 0.12, 'sine', 690],
      [840, 0.07, 0.17, 0.036]
    ],
    munch: [
      [245, 0, 0.16, 0.09, 'triangle', 126],
      [330, 0.11, 0.15, 0.036, 'triangle', 154]
    ],
    join: [
      [392, 0, 0.12, 0.083],
      [587, 0.09, 0.26, 0.073]
    ],
    leave: [
      [588, 0, 0.16, 0.07],
      [392, 0.1, 0.26, 0.08]
    ],
    hop: [[290, 0, 0.29, 0.085, 'sine', 880]],
    land: [[195, 0, 0.17, 0.075, 'sine', 140]],
    try: [
      [392, 0, 0.19, 0.05],
      [440, 0.12, 0.27, 0.055]
    ],
    right: [
      [659, 0, 0.38, 0.07],
      [784, 0.12, 0.4, 0.065],
      [988, 0.26, 0.54, 0.06]
    ],
    finish: [523, 659, 784, 1047, 1319].map((n, i) => [n, i * 0.155, 0.75, 0.064]),
    count: [[623, 0, 0.15, 0.04]]
  };
  function effect(name) {
    if (prefs.sound && ac && !sleeping && !document.hidden) for (const note of sounds[name]) tone(...note);
  }
  const songs = [
    [
      0,
      4,
      7,
      null,
      9,
      7,
      4,
      null,
      2,
      5,
      9,
      null,
      7,
      null,
      4,
      null,
      0,
      4,
      7,
      12,
      11,
      7,
      4,
      null,
      5,
      2,
      4,
      null,
      0,
      null,
      null,
      null
    ],
    [
      0,
      null,
      7,
      9,
      12,
      null,
      9,
      null,
      5,
      9,
      12,
      null,
      14,
      12,
      9,
      null,
      7,
      null,
      4,
      7,
      9,
      7,
      4,
      null,
      2,
      5,
      4,
      2,
      0,
      null,
      null,
      null
    ]
  ];
  function music() {
    if (!ac) return;
    hush(duck);
    if (!prefs.music || sleeping || document.hidden) {
      clearInterval(timer);
      timer = null;
      return;
    }
    if (timer) return;
    timer = setInterval(() => {
      const alt = view === 'game' && world === 2,
        b = beat++ % 32,
        base = alt ? 293.66 : 261.63;
      const step = songs[+alt][b];
      if (step !== null) {
        const f = base * 2 ** (step / 12);
        tone(f, 0, 1.42, 0.022, 'sine', f, bed);
        tone(2 * f, 0, 0.86, 0.004, 'sine', 2 * f, bed);
      }
      if (b % 4 === 0) {
        const f = base * 0.5 * 2 ** ([0, -3, 5, 7, 0, -3, 5, 0][b / 4] / 12);
        tone(f, 0, 2.1, 0.017, 'sine', f, bed);
      }
    }, 563);
  }
  return {
    unlock,
    pause,
    music,
    effect,
    stop,
    speak,
    get speechId() {
      return serial;
    },
    ready: () => !!ac,
    preview() {
      once = true;
    }
  };
})();
document.addEventListener('pointerdown', audio.unlock, { passive: true });
document.addEventListener('keydown', audio.unlock);
