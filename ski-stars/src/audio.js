'use strict';

// Sound is generated locally. A short lookahead keeps the music in time between frames.
const sound = (() => {
  let ac, master, fxBus, musicBus, noise, edge, slush, grain, low, windFilter, gritFilter;
  let beat = 0,
    due = 0,
    enabled = true,
    songs = true,
    rolling = false;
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
    if (ac) {
      if (ac.state === 'suspended') ac.resume().catch(() => {});
      return;
    }
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = gain(ac.destination, 0.83);
      fxBus = gain(master, enabled ? 1 : 0);
      musicBus = gain(master, songs ? 1 : 0);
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
    if (!ac || !rolling || !songs || ac.state !== 'running') return;
    let t = ac.currentTime;
    if (due < t) due = t + 0.026;
    while (due < t + 0.19) {
      const b = beat % 8,
        k = (beat >> 3) % 16,
        n = patterns[k][b],
        ch = chords[k],
        key = [0, 3, -2][stage];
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
      if (stage === 2 && b % 2) bell(musicBus, freq(ch[1 + ((beat >> 1) % 3)] + key + 12), due, 0.019, 0.75);
      due += [0.26, 0.239, 0.226][stage] * (b % 2 ? 0.867 : 1.133);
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
    tick,
    roll,
    glide,
    toggle(song) {
      init();
      if (song) songs = !songs;
      else enabled = !enabled;
      let flag = song ? songs : enabled,
        id = song ? 'music' : 'sound';
      $(id).classList.toggle('off', !flag);
      $(id).setAttribute('aria-pressed', String(flag));
      if (!ac) return;
      (song ? musicBus : fxBus).gain.setTargetAtTime(flag ? 1 : 0, ac.currentTime, 0.024);
      if (flag) {
        bell(song ? musicBus : fxBus, 659, ac.currentTime + 0.045, 0.082, 0.55);
        bell(song ? musicBus : fxBus, 988, ac.currentTime + 0.158, 0.077, 0.467);
      }
    },
    pick(high, collected) {
      if (!ac) return;
      let t = ac.currentTime,
        h = freq(79 + [0, 2, 5, 7, 9][(collected - 1) % 5]);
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
