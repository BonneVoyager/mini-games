// The same prompts are available to screen readers and as local recordings.
const HopSound = (() => {
  const pl = {
    free: 'Wybierz kredkę i dotknij obrazka. Gdy skończysz, dotknij ptaszka.',
    signs: 'Pokoloruj balony. Znajdź kredkę z takim samym znakiem.',
    mirror: 'Pokoloruj drugie skrzydło tak samo jak pierwsze.',
    odd: 'Która rybka jest inna?',
    differences: 'Porównaj obrazki. Dotknij miejsc, które się różnią.',
    maze: 'Pomóż myszce dojść do sera. Przesuwaj ją palcem lub dotykaj ścieżki.',
    jigsaw: 'Gdzie pasuje ten puzzel? Dotknij pustego miejsca.',
    turn: 'Dotykaj kafelków, żeby je obrócić. Ułóż cały obrazek.',
    strips: 'Dotknij dwóch pasków, żeby zamienić je miejscami. Ułóż obrazek tak jak na wzorze.',
    blocks: 'Popatrz na wzór. Wybierz klocek, którego brakuje.',
    pattern: 'Który element będzie następny?',
    story: 'Wybieraj obrazki po kolei. Co było najpierw?',
    cheer: 'Brawo!',
  };
  const en = {
    free: 'Pick a crayon and tap the picture. Tap the check mark when you finish.',
    signs: 'Look at the shape on the balloon. Pick the crayon with the same shape.',
    mirror: 'Make the second wing look just like the first.',
    odd: 'Which fish looks different?',
    differences: 'Look at both pictures. Tap the things that are different.',
    maze: 'Help the mouse find the cheese. Drag the mouse or tap along the path.',
    jigsaw: 'Where does this piece fit? Tap the empty space.',
    turn: 'Tap the tiles to turn them. Can you finish the picture?',
    strips: 'Tap two strips to swap them. Make the pictures match.',
    blocks: 'Look at the castle. Which block is missing?',
    pattern: 'What comes next in the pattern?',
    story: 'Tap the pictures in order. What happened first?',
    cheer: 'Great job!',
  };
  let language = 'pl';
  let voice;
  let context;
  let muted = false;

  function stop() {
    voice?.pause();
  }

  function setLanguage(value) {
    stop();
    language = value === 'en' ? 'en' : 'pl';
  }

  function say(id) {
    stop();
    if (muted) return;
    voice ??= new Audio();
    voice.src = 'assets/audio/' + (language === 'en' ? 'en/' : '') + id + '.mp3';
    voice.play().catch(() => {});
  }

  function chime(notes = [660]) {
    if (muted || !window.AudioContext) return;
    context ??= new AudioContext();
    if (context.state === 'suspended') context.resume();
    notes.forEach((frequency, index) => {
      const t = context.currentTime + 0.1 * index;
      const tone = context.createOscillator();
      const gain = context.createGain();
      tone.frequency.value = frequency;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.055, t + 0.016);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.37);
      tone.connect(gain).connect(context.destination);
      tone.start(t);
      tone.stop(t + 0.38);
    });
  }

  function mute(value) {
    muted = value;
    if (muted) stop();
  }

  return {
    get prompts() { return language === 'en' ? en : pl; },
    setLanguage, say, stop, chime, mute,
  };
})();

if (typeof module !== 'undefined') module.exports = HopSound;
