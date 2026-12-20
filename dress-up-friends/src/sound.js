'use strict';

const DressSound = (() => {
  const buffers = new Map();
  const channels = new Map();
  const welcomed = new Set();
  const next = {};
  const playMusic = document.getElementById('playMusic');
  let audio, timer, enabled = true, lang = 'en';
  const positions = { theme: 0, wardrobe: 0 };
  let track = null;
  let lastTap = -Infinity;
  let pageHidden = false;
  const hidden = () => pageHidden || document.hidden;

  function unlock() {
    if (!enabled || hidden()) return false;
    try {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return false;
      if (!audio) {
        audio = new Context();
        audio.onstatechange = syncMusic;
      }
      if (audio.state === 'closed') return false;
      if (audio.state !== 'running') audio.resume().catch(() => {});
      return true;
    } catch { return false; }
  }

  function ramp(gain, target, seconds) {
    const now = audio.currentTime;
    const current = gain.value;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(current, now);
    gain.linearRampToValueAtTime(target, now + seconds);
  }

  function balanceWardrobe() {
    const song = channels.get('theme');
    if (song?.name !== 'wardrobe' || !song.gain) return;
    const speaking = channels.get('voice')?.source;
    ramp(song.gain, speaking ? 0.65 : 1, speaking ? 0.12 : 0.52);
  }

  function fade(channel, seconds) {
    const clip = channels.get(channel);
    channels.delete(channel);
    if (!clip?.source) return;
    const now = audio.currentTime;
    if (channel === 'theme') {
      positions[clip.name] = (positions[clip.name] + now - clip.startedAt) % clip.source.buffer.duration;
    }
    ramp(clip.gain, 0, seconds);
    clip.source.stop(now + seconds);
    if (channel === 'voice') balanceWardrobe();
  }

  async function start(channel, bank, name) {
    // Let the strum ring out even if the child shuffles several times in a row.
    if ((channel === 'music' || channel === 'theme') && channels.get(channel)?.name === name) return;
    fade(channel, channel === 'music' ? 0.22 : 0.055);
    const clip = { name };
    channels.set(channel, clip);
    const key = bank + '/' + name;
    try {
      if (!buffers.has(key)) {
        const bytes = Uint8Array.from(atob(DressAudio[bank][name]), c => c.charCodeAt(0));
        buffers.set(key, audio.decodeAudioData(bytes.buffer));
      }
      const buffer = await buffers.get(key);
      // The player may have muted, navigated away or tapped again during decoding.
      if (channels.get(channel) !== clip || hidden()) return;
      const source = audio.createBufferSource();
      const gain = audio.createGain();
      source.buffer = buffer;
      source.connect(gain).connect(audio.destination);
      source.onended = () => {
        if (channels.get(channel) !== clip) return;
        channels.delete(channel);
        if (channel === 'voice') balanceWardrobe();
      };
      if (channel === 'theme') {
        source.loop = true;
        clip.startedAt = audio.currentTime;
        gain.gain.setValueAtTime(0, clip.startedAt);
        const volume = name === 'wardrobe' && channels.get('voice')?.source ? 0.65 : 1;
        gain.gain.linearRampToValueAtTime(volume, clip.startedAt + (name === 'wardrobe' ? 0.75 : 0.38));
        source.start(clip.startedAt, positions[name]);
      } else {
        source.start();
        // A quick selection can cancel the greeting before decoding finishes.
        if (channel === 'voice' && name === 'welcome') welcomed.add(bank);
      }
      clip.source = source;
      clip.gain = gain.gain;
      if (channel === 'voice') balanceWardrobe();
    } catch {
      // An unsupported audio format must never prevent play.
      buffers.delete(key);
      if (channels.get(channel) === clip) channels.delete(channel);
    }
  }

  function syncMusic() {
    const wanted = track && enabled && !hidden();
    playMusic.hidden = !wanted || track !== 'theme' || audio?.state !== 'suspended';
    if (wanted && audio?.state === 'running') {
      start('theme', 'fx', track);
      if (track === 'theme' && !welcomed.has(lang)) say('welcome', 300);
    } else {
      fade('theme', 0.32);
    }
  }

  function cancelSpeech() {
    clearTimeout(timer);
    fade('voice', 0.07);
  }

  function screen(view) {
    const song = view === 'home' ? 'theme' : view === 'closet' ? 'wardrobe' : null;
    if (track !== song) {
      cancelSpeech();
      fade('music', 0.18);
      fade('theme', 0.32);
      track = song;
    }
    if (track) unlock();
    syncMusic();
  }

  function variant(name, count) {
    const i = next[name] ?? 0;
    next[name] = (i + 1) % count;
    return name + i;
  }

  function say(name, delay) {
    clearTimeout(timer);
    timer = setTimeout(() => {
      // Let the current sentence finish. Never queue a backlog of old labels.
      if (!channels.has('voice') && enabled && !hidden()) start('voice', lang, name);
    }, delay);
  }

  function tap(name) {
    if (audio.currentTime - lastTap < 0.085) return;
    lastTap = audio.currentTime;
    start('effect', 'fx', name);
  }

  function play(action, index) {
    if (!unlock()) return;
    switch (action) {
      case 'friend':
        start('music', 'fx', 'pick');
        say('prompt', 190);
        break;
      case 'home':
        tap('tap');
        if (welcomed.has(lang)) say('pick', 150);
        break;
      case 'part':
        tap('tap');
        say(index === 'backpacks' ? index : 'part' + index, 320);
        break;
      case 'scene':
        tap(variant('scene', 3));
        say('place' + index, 320);
        break;
      case 'scenes':
        say('scenes', 280);
        break;
      case 'done':
        start('music', 'fx', 'done');
        say(variant('ready', 3), 370);
        break;
      case 'photo':
        start('effect', 'fx', 'photo');
        say('smile', 310);
        break;
      case 'shuffle':
        start('music', 'fx', 'shuffle');
        break;
      case 'change':
        tap(variant('change', 5));
        break;
      case 'jump':
        tap(variant('jump', 3));
        break;
      case 'tap':
        tap('tap');
        break;
    }
  }

  function stop() {
    clearTimeout(timer);
    for (const channel of channels.keys()) fade(channel, hidden() ? 0 : 0.035);
    lastTap = -Infinity;
  }

  function set(on, language) {
    if (!on) stop();
    else if (lang !== language) cancelSpeech();
    enabled = on;
    lang = language;
    if (track && on) unlock();
    syncMusic();
  }

  // Some browsers wait for a tap inside the game before allowing audio.
  // Handle clicks after navigation so the right screen gets the music.
  document.addEventListener('click', () => {
    if (track && audio?.state === 'suspended') unlock();
  });
  function syncVisibility() {
    if (hidden()) {
      stop();
      audio?.suspend?.().catch(() => {});
    } else if (track) {
      unlock();
      syncMusic();
    }
  }
  document.addEventListener('visibilitychange', syncVisibility);
  window.addEventListener('pagehide', () => {
    pageHidden = true;
    syncVisibility();
  });
  window.addEventListener('pageshow', () => {
    if (!pageHidden) return;
    pageHidden = false;
    syncVisibility();
  });
  return { set, play, stop, screen };
})();
