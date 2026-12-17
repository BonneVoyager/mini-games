'use strict';

const menuMusic = new Audio();
menuMusic.loop = true;
menuMusic.preload = 'auto';
menuMusic.src = 'assets/audio/forest.mp3';

const sound = (() => {
  // Reuse a single player across gestures and prompts. It can read local MP3s on file://.
  const player = new Audio();
  const takes = new Map(vowels.map((letter) => [letter.toLowerCase(), { remaining: [] }]));
  let context, current;

  // Draw only when the clip is reached. A cancelled prompt may never get to the vowel.
  function voiceClip(cue) {
    const bag = takes.get(cue);
    if (!bag) return cue;
    if (!bag.remaining.length) {
      bag.remaining = shuffle([cue, cue + '-2', cue + '-3', cue + '-4']);
      if (bag.remaining.at(-1) === bag.last) bag.remaining.unshift(bag.remaining.pop());
    }
    bag.last = bag.remaining.pop();
    return bag.last;
  }

  function unlock() {
    const AudioEngine = window.AudioContext || window.webkitAudioContext;
    if (!AudioEngine || !prefs.effects) return;
    try {
      context ??= new AudioEngine();
      if (context.state !== 'running') context.resume().catch(() => {});
    } catch {
      // Narration can still play without Web Audio.
    }
  }

  function stop() {
    current?.cancel?.();
    current = null;
  }

  function playPart(line, part) {
    return new Promise((done) => {
      if (typeof part === 'number') {
        const timer = setTimeout(done, part);
        line.cancel = () => {
          clearTimeout(timer);
          done();
        };
      } else {
        const clip = typeof part === 'string' ? { cue: part } : part;
        player.src = speechSource(voiceClip(clip.cue));
        const finish = () => {
          if (player.onended !== finish) return;
          player.onplaying = player.onended = player.onerror = null;
          clip.onEnd?.();
          done();
        };
        player.onplaying = clip.onStart ?? null;
        player.onended = player.onerror = finish;
        line.cancel = () => {
          player.pause();
          finish();
        };
        player.play().catch(finish);
      }
    });
  }

  async function speak(parts, force) {
    stop();
    if (document.hidden) return false;
    if (!force && !prefs.voice) return true;
    const line = {};
    current = line;
    for (const part of parts.flat(Infinity)) {
      if (typeof part === 'function') part();
      else await playPart(line, part);
      // A new prompt can replace this one even inside a callback or during a pause.
      if (current !== line) return false;
      line.cancel = null;
    }
    current = null;
    return true;
  }

  const notes = {
    tap: [440],
    step: [330, 392],
    right: [523, 659],
    finish: [392, 523, 659, 784]
  };

  function strike(source, start, duration, volume) {
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(gain).connect(context.destination);
    source.start(start);
    source.stop(start + duration);
  }

  function effect(name) {
    if (!prefs.effects || document.hidden) return;
    unlock();
    if (!context) return;
    const now = context.currentTime;
    if (name === 'rustle') {
      const rate = context.sampleRate;
      const buffer = context.createBuffer(1, Math.ceil(rate * 0.36), rate);
      const data = buffer.getChannelData(0);
      for (let i = 1; i < data.length; i++) data[i] = 0.91 * data[i - 1] + 0.09 * (2 * Math.random() - 1);
      const leaf = context.createBufferSource();
      leaf.buffer = buffer;
      strike(leaf, now, 0.36, 0.11);
      return;
    }
    const tap = name === 'tap';
    notes[name]?.forEach((hz, i) => {
      const start = now + i * 0.135;
      // A quiet wooden note with a brief, softer overtone.
      const body = context.createOscillator();
      body.frequency.value = hz;
      strike(body, start, tap ? 0.13 : 0.44, tap ? 0.028 : 0.053);
      const attack = context.createOscillator();
      attack.frequency.value = hz * 3.9;
      strike(attack, start, 0.09, 0.007);
    });
  }

  document.addEventListener('pointerdown', unlock, { passive: true });
  document.addEventListener('touchend', unlock, { passive: true });
  document.addEventListener('keydown', unlock);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
  });
  window.addEventListener('pagehide', stop);

  return {
    unlock,
    stop,
    say: (...parts) => speak(parts, false),
    replay: (...parts) => speak(parts, true),
    effect
  };
})();
