// The same prompts are available to screen readers and as local recordings.
const HopSound = (() => {
  const pl = {
    free: 'Wybierz kredkę i dotknij obrazka. Gdy skończysz, dotknij ptaszka.',
    signs: 'Pokoloruj balony. Znajdź kredkę z takim samym znakiem.',
    mirror: 'Pokoloruj drugie skrzydło tak samo jak pierwsze.',
    mix: 'Dotknij dwóch farb, żeby je wymieszać. Pokoloruj pola z kropką w tym samym kolorze.',
    recall: 'Zapamiętaj kolory. Dotknij oka, żeby je schować. Pokoloruj obrazek z pamięci.',
    glass: 'Pokoloruj witraż. Pola ze wspólnym bokiem muszą mieć różne kolory.',
    odd: 'Która rybka jest inna?',
    differences: 'Porównaj obrazki. Dotknij miejsc, które się różnią.',
    maze: 'Pomóż myszce dojść do sera. Przesuwaj ją palcem lub dotykaj ścieżki.',
    pairs: 'Odkrywaj po dwie karty. Znajdź wszystkie pary.',
    lights: 'Zapamiętaj, które świetliki błysną. Dotknij ich w tej samej kolejności.',
    detective: 'Popatrz na wskazówki. Znajdź zwierzaka, do którego pasują.',
    jigsaw: 'Gdzie pasuje ten puzzel? Dotknij pustego miejsca.',
    turn: 'Dotykaj kafelków, żeby je obrócić. Ułóż cały obrazek.',
    strips: 'Dotknij dwóch pasków, żeby zamienić je miejscami. Ułóż obrazek tak jak na wzorze.',
    tangram: 'Wybierz figurę i dotknij miejsca, do którego pasuje.',
    slide: 'Dotknij kafelka obok pustego miejsca, żeby go przesunąć. Ułóż obrazek.',
    layers: 'Wybierz przezroczyste obrazki. Nałóż je na siebie tak, żeby powstał obrazek ze wzoru.',
    blocks: 'Popatrz na wzór. Wybierz klocek, którego brakuje.',
    pattern: 'Który element będzie następny?',
    story: 'Wybieraj obrazki po kolei. Co było najpierw?',
    ice: 'Zrób takie same lody jak na obrazku. Zacznij od dołu.',
    sort: 'Dotknij zabawki, a potem pudełka, do którego pasuje.',
    bridge: 'Pomóż jeżykowi przejść przez rzekę. Dobierz deski do luk w moście.',
    cheer: 'Brawo!',
    'cheer-2': 'Super!',
    'cheer-3': 'Hurra!',
    'cheer-4': 'Świetnie!',
    'cheer-5': 'Udało się!',
  };
  const en = {
    free: 'Pick a crayon and tap the picture. Tap the check mark when you finish.',
    signs: 'Look at the shape on the balloon. Pick the crayon with the same shape.',
    mirror: 'Make the second wing look just like the first.',
    mix: 'Tap two paints to mix them. Color the spaces with a matching dot.',
    recall: 'Remember the colors. Tap the eye to hide them. Color the picture from memory.',
    glass: 'Color the stained glass. Spaces that share an edge need different colors.',
    odd: 'Which fish looks different?',
    differences: 'Look at both pictures. Tap the things that are different.',
    maze: 'Help the mouse find the cheese. Drag the mouse or tap along the path.',
    pairs: 'Turn over two cards at a time. Find all the pairs.',
    lights: 'Watch the fireflies light up. Tap them in the same order.',
    detective: 'Look at the clues. Find the animal that matches them all.',
    jigsaw: 'Where does this piece fit? Tap the empty space.',
    turn: 'Tap the tiles to turn them. Can you finish the picture?',
    strips: 'Tap two strips to swap them. Make the pictures match.',
    tangram: 'Choose a shape and tap the space where it fits.',
    slide: 'Tap a tile next to the empty space to slide it. Put the picture together.',
    layers: 'Choose the clear picture cards. Layer them to match the picture.',
    blocks: 'Look at the castle. Which block is missing?',
    pattern: 'What comes next in the pattern?',
    story: 'Tap the pictures in order. What happened first?',
    ice: 'Make the ice cream in the picture. Start at the bottom.',
    sort: 'Tap a toy, then tap the box where it belongs.',
    bridge: 'Help the hedgehog cross the river. Choose planks to fill the gaps.',
    cheer: 'Great job!',
    'cheer-2': 'Awesome!',
    'cheer-3': 'Hooray!',
    'cheer-4': 'Well done!',
    'cheer-5': 'You did it!',
  };
  const hard = {
    pl: {
      signs: 'Popatrz na oba znaki na balonie. Wybierz kredkę z taką samą parą znaków.',
      odd: 'Znajdź trzy rybki, które różnią się od pozostałych. Zaznacz wszystkie trzy.',
      differences: 'Porównaj oba obrazki. Zaznacz pięć różnic.',
      maze: 'Pomóż myszce zebrać obie gwiazdki. Potem idź po ser.',
      jigsaw: 'Wybierz puzzel i dotknij jego miejsca. Sprawdzimy trzy puzzle naraz.',
      turn: 'Obracaj kafelki. Ułóż cały rząd, żeby go zatrzymać.',
      strips: 'Zamieniaj paski miejscami. Popatrz na górę i dół obrazka.',
      blocks: 'Popatrz na zamek. Dobierz wszystkie brakujące klocki.',
      pattern: 'Przyjrzyj się koralikom. Uzupełnij cały wzór.',
      tangram: 'Wybierz figurę. Użyj strzałki, żeby ją obrócić. Dotknij miejsca, do którego pasuje.',
      ice: 'Zapamiętaj lody. Zacznij od dołu. Dotknij oka, żeby podejrzeć wzór.',
      sort: 'Dopasuj kształt i kolor zabawki do obrazka na pudełku.',
      bridge: 'Użyj wszystkich desek. Policz kropki i zbuduj most dla jeżyka.',
    },
    en: {
      signs: 'Look at both shapes on the balloon. Pick the crayon with the same pair of shapes.',
      odd: 'Find three fish that look different from the rest. Tap all three.',
      differences: 'Look at both pictures. Find and tap five differences.',
      maze: 'Help the mouse collect both stars. Then go get the cheese.',
      jigsaw: 'Pick a piece and tap where it goes. We will check three pieces at a time.',
      turn: 'Turn the tiles. Finish a whole row to lock it in place.',
      strips: 'Swap the strips. Look at the top and bottom of the picture.',
      blocks: 'Look at the castle. Fill in all the missing blocks.',
      pattern: 'Look at the beads. Fill in the whole pattern.',
      tangram: 'Choose a shape. Use the arrow to turn it. Tap the space where it fits.',
      ice: 'Remember the ice cream. Start at the bottom. Tap the eye to peek.',
      sort: 'Match the shape and color of the toy to the picture on the box.',
      bridge: 'Use all the planks. Count the dots and build a bridge for the hedgehog.',
    },
  };
  let language = 'pl';
  let voice;
  let context;
  let muted = false;
  let paused = false;
  let resumeVoice = false;

  // Keep the rotation across activities and remember it separately for each language.
  const cheers = { pl: { remaining: [] }, en: { remaining: [] } };

  function nextCheer() {
    const bag = cheers[language];
    if (!bag.remaining.length) {
      bag.remaining = ['cheer', 'cheer-2', 'cheer-3', 'cheer-4', 'cheer-5'];
    }
    const choices = bag.remaining.filter(id => id !== bag.last);
    bag.last = choices[Math.floor(Math.random() * choices.length)];
    bag.remaining.splice(bag.remaining.indexOf(bag.last), 1);
    return bag.last;
  }

  function stop() {
    resumeVoice = false;
    voice?.pause();
  }

  function pause(value) {
    if (paused === value) return;
    paused = value;
    if (paused) {
      resumeVoice = voice && !voice.paused && !voice.ended;
      voice?.pause();
      context?.suspend().catch(() => {});
    } else if (!muted) {
      if (resumeVoice) voice.play().catch(() => {});
      resumeVoice = false;
      context?.resume().catch(() => {});
    }
  }

  function setLanguage(value) {
    stop();
    language = value === 'en' ? 'en' : 'pl';
  }

  function prompt(id, level) {
    const special = level === 2 && hard[language][id];
    const text = special || (language === 'en' ? en : pl)[id];
    const folder = language === 'en' ? 'assets/audio/en/' : 'assets/audio/';
    const src = folder + (special ? 'hard/' : '') + id + '.mp3';
    return { text, src };
  }

  function say(id, level) {
    stop();
    if (muted || paused || typeof Audio === 'undefined') return;
    voice ??= new Audio();
    voice.src = prompt(id, level).src;
    voice.play().catch(() => {});
  }

  function chime(notes = [660]) {
    if (muted || paused || !window.AudioContext) return;
    try { context ??= new AudioContext(); } catch { return; }
    if (context.state === 'suspended') context.resume().catch(() => {});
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
    if (muted) {
      stop();
      context?.close().catch(() => {});
      context = null;
    }
  }

  return {
    get prompts() { return language === 'en' ? en : pl; },
    setLanguage, prompt, nextCheer, say, stop, pause, chime, mute,
  };
})();

if (typeof module !== 'undefined') module.exports = HopSound;
