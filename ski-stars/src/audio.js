'use strict';

// Sound is generated locally. A short lookahead keeps the music in time between frames.
const sound = (() => {
  function preference(key) {
    try { return localStorage.getItem('ski-stars.' + key) !== 'false'; }
    catch { return true; }
  }
  function remember(key, value) {
    try { localStorage.setItem('ski-stars.' + key, String(value)); }
    catch { /* The in-memory switches still work. */ }
  }
  let ac, master, fxBus, musicBus, noise, edge, slush, grain, low, windFilter, gritFilter;
  let menuBus,
    musicBox,
    menuOpen = false,
    menuBeat = 0,
    menuDue = 0;
  let beat = 0,
    due = 0,
    enabled = preference('sound'),
    songs = preference('music'),
    rolling = false;
  $('sound').classList.toggle('off', !enabled);
  $('sound').setAttribute('aria-pressed', String(enabled));
  function gain(node, value = 1) {
    const g = ac.createGain();
    g.gain.value = value;
    g.connect(node);
    return g;
  }
  function filtered(bus, type, hz, q) {
    const f = ac.createBiquadFilter();
    f.type = type;
    f.frequency.value = hz;
    f.Q.value = q;
    f.connect(bus);
    return f;
  }
  function breeze(route, rate) {
    const a = ac.createBufferSource();
    a.buffer = noise;
    a.loop = true;
    a.playbackRate.value = rate;
    a.connect(route);
    a.start(0, Math.random() * 2.13);
  }
  function init() {
    if (document.hidden) return;
    if (ac) {
      if (ac.state === 'suspended' || ac.state === 'interrupted') ac.resume().catch(() => {});
      return;
    }
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = gain(ac.destination, 0.83);
      fxBus = gain(master, enabled ? 1 : 0);
      musicBus = gain(master, songs ? 1 : 0);
      // Route the echo through the same fader so it leaves with the menu.
      menuBus = gain(master, 0);
      musicBox = gain(menuBus);
      const echo = ac.createDelay();
      echo.delayTime.value = 0.42;
      musicBox.connect(echo);
      echo.connect(filtered(gain(menuBus, 0.22), 'lowpass', 2400, 0.6));
      ac.onstatechange = musicButton;
      noise = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate);
      let values = noise.getChannelData(0),
        prng = seeded(8351),
        gran = 0;
      for (let j = 0; j < values.length; j++) {
        if (j % 211 === 0) gran = 0.54 + prng() * 0.26;
        values[j] = (2 * prng() - 1) * gran;
      }
      slush = gain(fxBus, 0);
      grain = gain(fxBus, 0);
      low = gain(fxBus, 0);
      windFilter = filtered(slush, 'bandpass', 1170, 0.69);
      gritFilter = filtered(grain, 'bandpass', 4480, 1.31);
      breeze(windFilter, 0.89);
      breeze(gritFilter, 1.033);
      breeze(filtered(low, 'lowpass', 427, 0.53), 0.53);
      ac.resume().catch(() => {});
    } catch {
      ac = null;
    }
  }
  function wave(bus, hz, t, volume, length, type = 'sine', end = 0, delay = 0.008) {
    if (!ac) return;
    const src = ac.createOscillator(),
      env = gain(bus, 0);
    src.type = type;
    src.frequency.setValueAtTime(hz, t);
    if (end) src.frequency.exponentialRampToValueAtTime(end, t + length * 0.87);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(volume, t + delay);
    env.gain.exponentialRampToValueAtTime(0.00005, t + length);
    src.connect(env);
    src.start(t);
    src.stop(t + length + 0.02);
  }
  function bell(bus, hz, t, vol, len) {
    wave(bus, hz, t, vol, len);
    wave(bus, hz * 2.008, t, 0.285 * vol, len * 0.621);
    wave(bus, hz * 3.015, t, 0.075 * vol, len * 0.33);
    wave(bus, hz * 1.004, t + 0.036, 0.19 * vol, len * 0.89);
  }
  function brush(bus, hz, vol, len, t) {
    if (!ac) return;
    const a = ac.createBufferSource(),
      g = gain(bus, 0);
    a.buffer = noise;
    a.connect(filtered(g, 'bandpass', hz, 0.74));
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.016);
    g.gain.exponentialRampToValueAtTime(0.00005, t + len);
    a.start(t, Math.random());
    a.stop(t + len + 0.02);
  }
  function glide(speed, turn, jump, bend) {
    if (!ac) return;
    const t = ac.currentTime,
      n = jump ? 0 : speed / 10,
      carve = abs(turn);
    const move = (g, k) => g.gain.setTargetAtTime(k, t, 0.042);
    move(slush, n * (0.054 + 0.069 * carve + 0.012 * sin(6.6 * t) + 0.005 * cos(18 * t)));
    move(grain, n * (0.026 + 0.023 * carve + 0.013 * bend + 0.005 * sin(11 * t)));
    move(low, n * (0.061 + 0.021 * cos(4.21 * t) + 0.03 * carve));
    windFilter.frequency.setTargetAtTime(1870 + carve * 764 + 158 * sin(6.6 * t), t, 0.064);
    gritFilter.frequency.setTargetAtTime(4210 + carve * 882 + 433 * sin(4 * t), t, 0.077);
  }
  const freq = (m) => 440 * pow(2, (m - 69) / 12);

  // Snowfall. Each bar has six eighth notes, with a little lift on beat four.
  // Chord voicings run from the bass up to the last note of the broken chord.
  const winterChords = {
    G: [43, 55, 59, 62],
    D: [42, 54, 57, 62],
    Em: [40, 55, 59, 64],
    C: [48, 55, 60, 64],
    Am: [45, 57, 60, 64],
    Bm: [47, 54, 59, 62],
    D7: [38, 54, 57, 60],
    G6: [47, 55, 62, 64]
  };
  const winterBars = [
    ['G', 71, 0, 74, 79, 0, 0],
    ['D', 78, 0, 76, 74, 0, 0],
    ['Em', 71, 0, 74, 76, 0, 79],
    ['C', 74, 0, 0, 72, 0, 0],
    ['G6', 71, 0, 0, 67, 0, 71],
    ['Am', 72, 0, 76, 81, 0, 0],
    ['D', 79, 0, 78, 76, 0, 78],
    ['D7', 74, 0, 0, 0, 0, 69],
    ['G', 71, 0, 74, 79, 0, 83],
    ['D', 81, 0, 79, 78, 0, 0],
    ['Em', 79, 0, 76, 71, 0, 74],
    ['C', 76, 0, 0, 0, 0, 72],
    ['Am', 69, 0, 72, 76, 0, 0],
    ['D7', 74, 0, 72, 69, 0, 66],
    ['G', 67, 0, 0, 0, 0, 0],
    ['G', 0, 0, 0, 0, 0, 74],
    ['C', 76, 0, 0, 79, 0, 76],
    ['Bm', 74, 0, 0, 71, 0, 0],
    ['Am', 72, 0, 71, 69, 0, 67],
    ['G6', 71, 0, 0, 0, 0, 74],
    ['C', 76, 0, 79, 84, 0, 0],
    ['Bm', 83, 0, 81, 79, 0, 78],
    ['Am', 76, 0, 0, 72, 0, 0],
    ['D7', 74, 0, 0, 69, 0, 0],
    ['G', 71, 0, 74, 79, 0, 0],
    ['D', 78, 0, 76, 74, 0, 0],
    ['Em', 71, 0, 74, 76, 0, 79],
    ['C', 81, 0, 0, 79, 0, 76],
    ['Am', 72, 0, 0, 69, 0, 72],
    ['D7', 74, 0, 76, 78, 0, 74],
    ['G', 79, 0, 0, 0, 0, 0],
    ['D', 0, 0, 0, 0, 0, 69]
  ];
  function snowNote(step, t) {
    const bar = Math.floor(step / 6) % winterBars.length;
    const pos = step % 6;
    const line = winterBars[bar];
    const chord = winterChords[line[0]];
    const note = line[pos + 1];
    if (note) {
      const volume = pos % 3 === 0 ? 0.047 : 0.033;
      bell(musicBox, freq(note), t, volume, 2.55);
      wave(musicBox, freq(note - 12), t, volume * 0.49, 1.58, 'triangle', 0, 0.032);
    }
    if (pos === 0) {
      wave(menuBus, freq(chord[0]), t, 0.062, 2.65, 'triangle', 0, 0.036);
      for (const pitch of chord.slice(1)) {
        wave(menuBus, freq(pitch), t, 0.013, 3.7, 'sine', 0, 0.31);
        wave(menuBus, freq(pitch) * 1.005, t, 0.009, 3.9, 'sine', 0, 0.45);
      }
    } else {
      const pitch = chord[pos > 3 ? 6 - pos : pos];
      wave(menuBus, freq(pitch), t, pos === 3 ? 0.036 : 0.022, 1.1, 'triangle');
    }
    // A few tiny chimes answer the tune at the end of each phrase.
    if (bar % 4 === 3 && pos >= 3 && !note) {
      bell(musicBox, freq(chord[pos - 2] + 24), t + 0.06, 0.012, 2);
    }
    if (bar >= 4 && bar < 30 && (pos === 2 || pos === 5)) {
      const accent = pos === 5 ? 1 : 0.6;
      brush(menuBus, 7300, 0.009 * accent, 0.23, t);
      for (const hz of [3480, 4660, 5910]) wave(menuBus, hz, t, 0.0012 * accent, 0.23);
    }
  }
  function musicButton() {
    const on = songs && (!menuOpen || ac?.state === 'running');
    $('music').classList.toggle('off', !on);
    $('music').setAttribute('aria-pressed', String(on));
  }
  function menu(open) {
    menuOpen = open;
    if (open && songs) init();
    musicButton();
    if (ac) menuBus.gain.setTargetAtTime(open && songs ? 1 : 0, ac.currentTime, 0.027);
  }
  const patterns = [
    [76, 0, 79, 0, 81, 79, 76, 0],
    [74, 0, 71, 0, 74, 0, 0, 0],
    [72, 76, 79, 0, 76, 0, 72, 0],
    [74, 0, 0, 71, 72, 0, 0, 0],
    [81, 0, 81, 79, 76, 0, 72, 0],
    [79, 0, 76, 0, 74, 72, 71, 0],
    [69, 0, 72, 0, 76, 74, 72, 0],
    [71, 0, 74, 76, 79, 0, 0, 0],
    [76, 0, 79, 0, 84, 0, 83, 81],
    [79, 0, 74, 0, 71, 0, 0, 0],
    [76, 0, 72, 0, 69, 72, 76, 0],
    [74, 0, 71, 74, 79, 0, 0, 0],
    [81, 0, 84, 81, 77, 0, 72, 0],
    [79, 0, 76, 0, 72, 0, 76, 0],
    [74, 0, 77, 0, 74, 71, 69, 71],
    [72, 0, 0, 0, 0, 0, 0, 0]
  ];
  const chords = [
    [48, 55, 60, 64],
    [43, 55, 59, 62],
    [45, 52, 57, 60],
    [43, 55, 59, 62],
    [41, 53, 57, 60],
    [40, 52, 55, 59],
    [41, 53, 57, 60],
    [43, 55, 59, 62],
    [48, 55, 60, 64],
    [43, 55, 59, 62],
    [45, 52, 57, 60],
    [43, 55, 59, 62],
    [41, 53, 57, 60],
    [40, 52, 55, 60],
    [43, 53, 59, 62],
    [48, 55, 60, 64]
  ];
  function tick() {
    if (!ac || !songs || ac.state !== 'running') return;
    let t = ac.currentTime;
    if (menuOpen) {
      if (menuDue < t) menuDue = t + 0.026;
      while (menuDue < t + 0.25) {
        snowNote(menuBeat++, menuDue);
        menuDue += 0.28;
      }
      return;
    }
    if (!rolling) return;
    if (due < t) due = t + 0.026;
    while (due < t + 0.19) {
      const b = beat % 8,
        k = (beat >> 3) % 16,
        n = patterns[k][b],
        ch = chords[k],
        key = [0, 3, -2, -3, 2, -5][stage];
      if (n) {
        let h = freq(n + key);
        bell(musicBus, h, due, 0.074, 0.787);
        wave(musicBus, h / 2, due, 0.019, 0.426, 'triangle');
      }
      if (b === 0 || b === 4) {
        wave(musicBus, freq(ch[0] + key + (b ? 7 : 0)), due, 0.125, 0.501, 'triangle');
        wave(musicBus, 135, due, 0.044, 0.154, 'sine', 72);
      }
      if (b === 2 || b === 6) {
        for (let i = 1; i < 4; i++)
          wave(musicBus, freq(ch[i] + key), due + i * 0.012, 0.032, 0.277, 'triangle');
        brush(musicBus, 7690, 0.027, 0.099, due);
      }
      if (b === 7 && !n && k % 2) bell(musicBus, freq(ch[3] + key + 12), due, 0.017, 0.336);
      if ((stage === 2 || stage === 5) && b % 2)
        bell(musicBus, freq(ch[1 + ((beat >> 1) % 3)] + key + 12), due, 0.019, 0.75);
      if (stage === 4 && b === 6) bell(musicBus, freq(ch[2] + key + 24), due + 0.11, 0.016, 1.1);
      due += [0.26, 0.239, 0.226, 0.255, 0.234, 0.222][stage] * (b % 2 ? 0.867 : 1.133);
      beat++;
    }
  }
  function roll(run, reset = false) {
    if (!ac) return;
    rolling = run;
    if (reset) beat = 0;
    due = ac.currentTime + 0.075;
    musicBus.gain.setTargetAtTime(run && songs ? 1 : 0, ac.currentTime, 0.054);
    if (!run) glide(0, 0, 0, 0);
  }
  return {
    init,
    sleep() {
      menu(false);
      if (ac) ac.suspend().catch(() => {});
    },
    menu,
    tick,
    roll,
    glide,
    toggle(song) {
      // When autoplay is blocked, the first tap on the note starts the tune.
      if (song && menuOpen) {
        songs = !songs || ac?.state !== 'running';
        remember('music', songs);
        menu(true);
        return;
      }
      init();
      if (song) songs = !songs;
      else enabled = !enabled;
      let flag = song ? songs : enabled,
        id = song ? 'music' : 'sound';
      remember(id, flag);
      $(id).classList.toggle('off', !flag);
      $(id).setAttribute('aria-pressed', String(flag));
      if (!ac) return;
      (song ? musicBus : fxBus).gain.setTargetAtTime(flag ? 1 : 0, ac.currentTime, 0.024);
      if (flag) {
        bell(song ? musicBus : fxBus, 659, ac.currentTime + 0.045, 0.082, 0.55);
        bell(song ? musicBus : fxBus, 988, ac.currentTime + 0.158, 0.077, 0.467);
      }
    },
    pick(high, collected, kind) {
      if (!ac) return;
      let t = ac.currentTime,
        h = freq(79 + [0, 2, 5, 7, 9][(collected + 4) % 5]);
      if (kind !== 'star') {
        const notes = kind === 'magnet' ? [76, 69, 76] : kind === 'diamond' ? [74, 78, 81, 86] : [72, 76, 79, 83, 84];
        notes.forEach((note, i) => bell(fxBus, freq(note), t + 0.061 * i, 0.074, 0.72));
        return;
      }
      bell(fxBus, h, t, 0.104, 0.495);
      bell(fxBus, h * 1.5, t + 0.082, 0.065, 0.515);
      if (high) bell(fxBus, h * 2, t + 0.173, 0.058, 0.62);
    },
    jump() {
      if (!ac) return;
      let t = ac.currentTime;
      wave(fxBus, 256, t, 0.087, 0.381, 'sine', 819, 0.038);
      wave(fxBus, 511, t, 0.024, 0.314, 'sine', 1331, 0.036);
      brush(fxBus, 1947, 0.157, 0.306, t);
    },
    land() {
      if (!ac) return;
      let t = ac.currentTime;
      brush(fxBus, 873, 0.226, 0.424, t);
      brush(fxBus, 3281, 0.086, 0.224, t + 0.046);
      wave(fxBus, 143, t, 0.049, 0.172, 'sine', 65);
    },
    ui() {
      init();
      if (ac) bell(fxBus, 698, ac.currentTime, 0.077, 0.226);
    },
    finish() {
      if (!ac) return;
      let t = ac.currentTime;
      [72, 76, 79, 84, 0, 79, 84].forEach((n, i) => {
        if (n) {
          bell(fxBus, freq(n), t + i * 0.14, 0.12, 0.941);
          wave(fxBus, freq(n - 12), t + i * 0.14, 0.065, 0.81, 'triangle');
        }
      });
    }
  };
})();
