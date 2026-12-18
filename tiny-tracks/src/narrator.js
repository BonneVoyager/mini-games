'use strict';

// One voice, with just the most recent request waiting its turn. A new
// puzzle, a ride or muting the game also cancels clips still being decoded.
function createNarrator(context, mix, background, getClips) {
  let timer, request, speaking;
  const recent = new Map();

  function duck(on) {
    background.gain.setTargetAtTime(on ? 0.41 : 1, context.currentTime, on ? 0.035 : 0.17);
  }

  function cancelPending() {
    clearTimeout(timer);
    request = undefined;
  }

  function stop({ departing = false } = {}) {
    cancelPending();
    recent.clear();
    if (!speaking) return;
    // The whistle can start under the last word when the child taps Play.
    if (departing && (speaking.key === 'go' || speaking.key === 'ready')) return;
    const { source, gain } = speaking;
    speaking = undefined;
    gain.gain.setTargetAtTime(0, context.currentTime, 0.012);
    source.stop(context.currentTime + 0.06);
    duck(false);
  }

  function speak(key, delay = 0) {
    cancelPending();
    const clip = getClips()[key];
    if (!clip || (recent.has(key) && context.currentTime - recent.get(key) < 7)) return;
    // The local MP3 clips are embedded so file:// needs no fetch permission.
    // Decode just the next line, releasing it after playback.
    const next = { key };
    request = next;
    timer = setTimeout(async () => {
      try {
        const bytes = Uint8Array.from(atob(clip), (s) => s.charCodeAt(0));
        next.buffer = await context.decodeAudioData(bytes.buffer);
        if (request === next && !speaking) start();
      } catch {
        if (request === next) request = undefined;
      }
    }, delay);
  }

  function start() {
    const { key, buffer } = request;
    request = undefined;
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = buffer;
    gain.gain.value = 0.57;
    source.connect(gain);
    gain.connect(mix);
    speaking = { key, source, gain };
    recent.set(key, context.currentTime);
    duck(true);
    source.onended = () => {
      if (speaking?.source !== source) return;
      speaking = undefined;
      duck(false);
      if (request?.buffer) start();
    };
    source.start(context.currentTime + 0.09);
  }
  return { speak, stop, cancelPending };
}
