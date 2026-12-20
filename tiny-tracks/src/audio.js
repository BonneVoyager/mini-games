'use strict';

const railAudio = (() => {
  let context, mix, output, narrator, steam;
  let enabled = true;
  let paused = false;
  let downbeat = false;
  let score, band, instruments, timer, step, due;

  function unlock() {
    if (!enabled || paused) return;
    if (!context) {
      try {
        context = new (window.AudioContext || window.webkitAudioContext)();
        mix = context.createGain();
        mix.connect(context.destination);
        output = context.createGain();
        output.connect(mix);
        narrator = createNarrator(context, mix, output, () => railText(railClips, railClipsPL));
        steam = context.createBuffer(1, context.sampleRate, context.sampleRate);
        const samples = steam.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
        context.onstatechange = schedule;
        fade();
      } catch {
        context = null;
        return;
      }
    }
    if (context.state !== 'running') context.resume().catch(() => {});
  }

  function toggle() {
    setEnabled(!enabled);
    unlock();
    return enabled;
  }

  function setEnabled(on) {
    enabled = Boolean(on);
    if (context) fade();
  }

  function setPaused(value) {
    paused = value;
    if (!context) return;
    fade();
    if (paused) context.suspend().catch(() => {});
    // A quick return can arrive before the preceding suspend has settled.
    else if (enabled) context.resume().catch(() => {});
  }

  function fade() {
    const audible = enabled && !paused;
    if (!audible) narrator.stop();
    mix.gain.setTargetAtTime(audible ? 1 : 0, context.currentTime, 0.015);
    schedule();
  }

  function speak(cue, delay) {
    if (enabled && !paused) narrator?.speak(cue, delay);
  }

  function strike(source, start, volume, length, attack, filter, hold = 0, bus = output) {
    const end = start + length;
    const env = context.createGain();
    env.gain.setValueAtTime(0, start);
    env.gain.linearRampToValueAtTime(volume, start + attack);
    if (hold) env.gain.linearRampToValueAtTime(volume * 0.72, start + attack + hold);
    env.gain.exponentialRampToValueAtTime(0.00005, end);
    (filter || source).connect(env);
    env.connect(bus);
    if (filter) source.start(start, Math.random() * (1 - length));
    else source.start(start);
    source.stop(end);
  }

  // The short pitched samples are made once. Each partial dies away at its
  // own rate, from the pick hitting the string to the softer body of the note.
  const voices = {
    bass: {
      gain: 0.024,
      pan: -0.04,
      hz: 110,
      partials: [
        [1, 1, 3],
        [2, 0.56, 6],
        [3, 0.27, 7],
        [4, 0.3, 13],
        [5, 0.14, 18],
        [7, 0.1, 37]
      ]
    },
    pluck: {
      gain: 0.023,
      pan: -0.24,
      hz: 330,
      partials: [
        [1, 1, 4],
        [2, 0.63, 7],
        [3, 0.42, 8],
        [4, 0.17, 12],
        [5, 0.22, 20],
        [7, 0.29, 19],
        [8, 0.11, 34],
        [10, 0.13, 57],
        [13, 0.1, 51]
      ]
    },
    wood: {
      gain: 0.031,
      pan: 0.19,
      hz: 392,
      partials: [
        [1, 1, 4],
        [2, 0.17, 7],
        [4.02, 0.52, 30],
        [9.81, 0.18, 58]
      ]
    },
    bell: {
      gain: 0.018,
      pan: 0.15,
      hz: 523,
      partials: [
        [1, 1, 2.4],
        [2, 0.55, 4],
        [2.99, 0.23, 5],
        [4.17, 0.085, 14],
        [6.36, 0.1, 18]
      ]
    },
    reed: { gain: 0.021, pan: -0.1, harmonics: [1, 0.23, 0.26, 0.085, 0.072, 0.036, 0.03] },
    flute: { gain: 0.021, pan: 0.13, harmonics: [1, 0.29, 0.12, 0.044] }
  };
  function sample({ hz, partials }) {
    const rate = 24000;
    const buffer = context.createBuffer(1, rate * 2, rate);
    const data = buffer.getChannelData(0);
    for (const [ratio, volume, decay] of partials) {
      const phase = (2 * Math.PI * hz * ratio) / rate;
      const loss = Math.exp(-decay / rate);
      for (let i = 0, v = volume; i < data.length && v > 0.00005; i++, v *= loss) {
        data[i] += Math.sin(phase * i) * v;
      }
    }
    return buffer;
  }

  function percussion() {
    // The brushes and rim use the same noise buffer as the steam effects.
    const sr = context.sampleRate;
    const noise = steam.getChannelData(0);
    const drums = {};
    for (const [name, seconds] of Object.entries({
      kick: 0.25,
      rim: 0.13,
      brush: 0.115,
      jingle: 0.24,
      tap: 0.09
    })) {
      const buffer = context.createBuffer(1, Math.ceil(sr * seconds), sr);
      const data = buffer.getChannelData(0);
      const wave = (hz, t) => Math.sin(Math.PI * 2 * hz * t);
      let low = 0;
      for (let i = 0; i < data.length; i++) {
        const t = i / sr;
        low += 0.35 * (noise[i] - low);
        const air = noise[i] - low;
        let v = 0;
        if (name === 'kick') v = 0.025 * wave(82, t + 0.009 * (1 - Math.exp(-45 * t))) * Math.exp(-20 * t);
        if (name === 'tap') v = 0.009 * (wave(510, t) + 0.3 * wave(1280, t) + low) * Math.exp(-50 * t);
        if (name === 'rim')
          v = (0.026 * low + 0.007 * wave(233, t) + 0.004 * wave(469, t)) * Math.exp(-31 * t);
        if (name === 'jingle')
          v = 0.002 * (wave(2220, t) + wave(3518, t) + wave(4173, t) + air) * Math.exp(-18 * t);
        if (name === 'brush') v = 0.014 * air * Math.exp(-22 * t);
        data[i] = v * Math.min(1, t / (name === 'brush' ? 0.016 : 0.002));
      }
      drums[name] = buffer;
    }
    return drums;
  }

  function ensemble() {
    const drums = percussion();
    const waves = {};
    for (const [name, voice] of Object.entries(voices)) {
      if (voice.partials) {
        waves[name] = sample(voice);
        continue;
      }
      const partials = new Float32Array([0, ...voice.harmonics]);
      waves[name] = context.createPeriodicWave(new Float32Array(partials.length), partials);
    }
    // A very short stereo room for the instruments only.
    const room = context.createConvolver();
    const impulse = context.createBuffer(2, Math.floor(context.sampleRate * 0.38), context.sampleRate);
    for (let i = 0; i < 2; i++) {
      const channel = impulse.getChannelData(i);
      for (let j = 0; j < channel.length; j++)
        channel[j] = (Math.random() * 2 - 1) * Math.exp((-6 * j) / channel.length);
    }
    room.buffer = impulse;
    const wet = context.createGain();
    wet.gain.value = 0.29;
    room.connect(wet);
    wet.connect(output);
    return { waves, drums, room };
  }

  function newBand() {
    instruments ??= ensemble();
    const bus = context.createGain();
    bus.gain.value = 0;
    bus.gain.setTargetAtTime(1.12, context.currentTime, 0.055);
    bus.connect(output);
    bus.connect(instruments.room);
    const inputs = {};
    for (const [name, voice] of Object.entries(voices)) {
      const input = context.createStereoPanner();
      input.pan.value = voice.pan;
      input.connect(bus);
      inputs[name] = input;
    }
    return { bus, inputs };
  }

  function sound(name, key, level, duration, delay = 0) {
    const t = due + delay;
    if (instruments.drums[name]) {
      const hit = context.createBufferSource();
      hit.buffer = instruments.drums[name];
      const volume = context.createGain();
      volume.gain.value = level;
      hit.connect(volume);
      volume.connect(band.bus);
      hit.start(t);
      return;
    }
    const voice = voices[name];
    const gain = level * voice.gain;
    const hz = 440 * 2 ** ((key - 69) / 12);
    const input = band.inputs[name];
    if (voice.hz) {
      const source = context.createBufferSource();
      source.buffer = instruments.waves[name];
      source.playbackRate.value = hz / voice.hz;
      const ring = name === 'bell' ? 1.45 : name === 'bass' ? 0.32 : 0.56;
      strike(
        source,
        t,
        gain,
        duration + ring,
        name === 'bass' ? 0.01 : 0.003,
        null,
        Math.min(0.4, duration * 0.66),
        input
      );
      return;
    }
    const osc = context.createOscillator();
    osc.setPeriodicWave(instruments.waves[name]);
    osc.frequency.value = hz;
    const attack = name === 'flute' ? 0.038 : 0.021;
    osc.detune.setValueAtTime(-28, t);
    osc.detune.linearRampToValueAtTime(3, t + 0.052);
    for (let d = 0.13; d < duration; d += 0.054)
      osc.detune.linearRampToValueAtTime(9 * Math.sin(d * 34), t + d);
    strike(osc, t, gain, duration + 0.19, attack, null, Math.max(0, duration - attack), input);
  }

  // Keep the place in each song when the player opens the map between puzzles.
  const positions = new Map();
  function music(name) {
    const tune = railMusic.songs[name];
    if (score === tune) return;
    if (band) {
      band.bus.gain.setTargetAtTime(0, context.currentTime, 0.075);
      const width = score.bass.length;
      positions.set(score, (Math.ceil(step / width) * width) % score.steps);
    }
    score = tune;
    band = null;
    step = positions.get(tune) || 0;
    due = 0;
    schedule();
  }

  // Web Audio keeps time independently of rendering, even while a level loads.
  function schedule() {
    clearTimeout(timer);
    if (!score || !enabled || context?.state !== 'running' || paused) return;
    band ??= newBand();
    const now = context.currentTime;
    if (!due || due < now) due = now + 0.03;
    while (due < now + 0.32) {
      const interval = railMusic.play(score, step, sound);
      due += interval;
      step = (step + 1) % score.steps;
    }
    timer = setTimeout(schedule, 150);
  }

  function play(name, variation = 0) {
    if (!enabled || !context || paused) return;
    const now = context.currentTime;

    function tone(delay, hz, volume, length, from = hz, attack = 0.005, hold = 0) {
      const wave = context.createOscillator();
      wave.frequency.setValueAtTime(from, now + delay);
      wave.frequency.exponentialRampToValueAtTime(hz, now + delay + length * 0.2);
      strike(wave, now + delay, volume, length, attack, null, hold);
    }

    function puff(delay, hz, volume, length) {
      const air = context.createBufferSource();
      air.buffer = steam;
      const filter = context.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = hz;
      air.connect(filter);
      strike(air, now + delay, volume, length, 0.012, filter, 0.05 * length);
    }

    function bells(notes, spacing) {
      notes.forEach((hz, i) => {
        tone(i * spacing, hz, 0.075, 0.66);
        tone(i * spacing, hz * 2.01, 0.017, 0.27);
        tone(i * spacing, hz / 2, 0.032, 0.35);
      });
    }

    switch (name) {
      case 'ticket':
        bells([659, 784, 1047, 1319], 0.082);
        break;
      case 'bridge':
        for (const delay of [0, 0.12]) {
          tone(delay, 147, 0.095, 0.23, 229);
          tone(delay, 440, 0.038, 0.17, 512);
        }
        break;
      case 'tunnel':
        puff(0, 670, 0.1, 0.8);
        for (let i = 0; i < 3; i++) tone(i * 0.19, 392, 0.06 / (i + 1), 0.52, 294, 0.06);
        break;
      case 'place':
        puff(0, 2100, 0.175, 0.065);
        tone(0, 215, 0.14, 0.13, 328);
        tone(0.025, 784, 0.04, 0.34);
        tone(0.025, 1860, 0.012, 0.12);
        break;
      case 'rotate':
        tone(0, 392, 0.09, 0.12, 326);
        tone(0.04, 523, 0.065, 0.17);
        break;
      case 'undo':
        tone(0, 294, 0.095, 0.24, 523);
        break;
      case 'rock':
        tone(0, 147, 0.105, 0.23, 196);
        break;
      case 'hint':
        bells([523, 659], 0.18);
        break;
      case 'ready':
        bells([392, 523, 659, 784], 0.1);
        break;
      case 'pickup':
        bells(
          [
            [784, 1047],
            [880, 1175],
            [988, 1319]
          ][variation],
          0.092
        );
        break;
      case 'oven':
        bells([659, 988, 1319], 0.085);
        puff(0.09, 2300, 0.065, 0.48);
        break;
      case 'arrive':
        bells(
          [
            [523, 659, 784, 1047, 988, 1175, 1047],
            [784, 659, 523, 784, 1047],
            [659, 784, 880, 784, 1047, 1319]
          ][variation],
          0.14
        );
        break;
      case 'whistle':
        downbeat = false;
        for (const delay of [0, 0.3]) {
          const length = delay ? 0.87 : 0.38;
          puff(delay, 1590, 0.12, length);
          for (const hz of [523, 659, 784]) {
            tone(delay, hz, 0.033, length, hz * 0.95, 0.059, length * 0.22);
          }
          tone(delay, 392, 0.017, length, 366, 0.036, length * 0.24);
        }
        break;
      case 'chug':
        downbeat = !downbeat;
        puff(0, downbeat ? 980 : 1470, downbeat ? 0.086 : 0.06, 0.46);
        tone(0, 86, 0.039, 0.21, 129);
        tone(0.11, 216, 0.028, 0.1, 295);
        break;
    }
  }

  return {
    unlock,
    toggle,
    play,
    speak,
    quiet: (options) => narrator?.stop(options),
    cancelPrompt: () => narrator?.cancelPending(),
    music,
    setEnabled,
    setPaused,
    get enabled() {
      return enabled;
    }
  };
})();
