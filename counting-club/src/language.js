'use strict';

const translations = {
  en: {
    title: 'Counting Club',
    controls: 'Game controls',
    home: 'Home',
    gamePicker: 'Back to Mini Games',
    back: 'Back',
    change: 'Choose again',
    repeat: 'Hear again',
    listen: 'Hear the question',
    settings: 'Settings',
    close: 'Close',
    language: 'Language',
    voice: 'Voice',
    sound: 'Sounds',
    music: 'Music',
    changeGame: 'Change game',
    play: 'Play',
    chooseLevel: 'Choose a level',
    levels: ['Easy', 'Medium', 'Hard'],
    levelHints: ['Add or take 1 · up to 5', 'Mix it up · up to 5', 'Bigger jumps · up to 10'],
    pickGame: 'Pick a game',
    worlds: ['Bunny’s Kitchen', 'Animal Adventures', 'Magic Jumps'],
    pick: ['Pick a fruit or veggie', 'Pick a friend', 'Where shall we jump?'],
    surprise: 'Surprise Me!',
    progress: (n, total) => n + ' of ' + total + ' complete',
    jumpTo: 'Jump to',
    piece: (name, n, action) =>
      ({ add: 'Add another ', take: 'Take away ', count: 'Count ' })[action] + name.toLowerCase() + ' ' + n,
    actions: {
      add: { verb: 'Add', hint: 'Tap to add food' },
      take: { verb: 'Take away', hint: 'Tap the food' },
      join: { verb: 'Bring over', hint: 'Tap to bring a friend' },
      leave: { verb: 'Send home', hint: 'Tap a friend' },
      jump: { verb: 'Jump forward', hint: 'Tap to jump' },
      back: { verb: 'Jump back', hint: 'Tap to jump' }
    },
    questions: { howmany: 'How many now?', left: 'How many are left?', landed: 'Where did you land?' },
    retry: 'Let’s count together',
    retryJump: 'Look where you landed',
    praise: ['Yummy!', 'Nice counting!', 'Great jump!'],
    next: 'Next',
    finish: 'Finish',
    done: 'Counting star!',
    games: 'Games',
    again: 'Play again'
  },
  pl: {
    title: 'Klub Liczenia',
    controls: 'Sterowanie grą',
    home: 'Strona główna',
    gamePicker: 'Wróć do wyboru gier',
    back: 'Wróć',
    change: 'Wybierz ponownie',
    repeat: 'Posłuchaj jeszcze raz',
    listen: 'Posłuchaj pytania',
    settings: 'Ustawienia',
    close: 'Zamknij',
    language: 'Język',
    voice: 'Głos',
    sound: 'Dźwięki',
    music: 'Muzyka',
    changeGame: 'Zmień grę',
    play: 'Graj',
    chooseLevel: 'Wybierz poziom',
    levels: ['Łatwy', 'Średni', 'Trudny'],
    levelHints: ['Dodaj lub odejmij 1 · do 5', 'Różne kroki · do 5', 'Większe skoki · do 10'],
    pickGame: 'Wybierz grę',
    worlds: ['Kuchnia Królika', 'Zwierzaki', 'Magiczne skoki'],
    pick: ['Wybierz owoc lub warzywo', 'Wybierz zwierzaka', 'Gdzie skaczemy?'],
    surprise: 'Zaskocz mnie!',
    progress: (n, total) => 'Ukończone zadania: ' + n + ' z ' + total,
    jumpTo: 'Skocz na pole',
    piece: (name, n, action) =>
      name + ' ' + n + '. ' + { add: 'Dodaj', take: 'Odejmij', count: 'Policz' }[action],
    actions: {
      add: { verb: 'Dodaj', hint: 'Dotknij, żeby dodać' },
      take: { verb: 'Odejmij', hint: 'Dotknij jedzenia' },
      join: { verb: 'Zaproś', hint: 'Dotknij, żeby zaprosić' },
      leave: { verb: 'Odeślij', hint: 'Dotknij zwierzaka' },
      jump: { verb: 'Skocz w przód', hint: 'Dotknij, żeby skoczyć' },
      back: { verb: 'Skocz w tył', hint: 'Dotknij, żeby skoczyć' }
    },
    questions: { howmany: 'Ile jest teraz?', left: 'Ile zostało?', landed: 'Na jakiej liczbie jesteś?' },
    retry: 'Policzmy razem!',
    retryJump: 'Spójrz na swoje pole',
    praise: ['Pycha!', 'Świetnie liczysz!', 'Ale skok!'],
    next: 'Dalej',
    finish: 'Zakończ',
    done: 'Brawo, gwiazdo!',
    games: 'Gry',
    again: 'Jeszcze raz'
  }
};

let words = translations[prefs.lang];

function applyLanguage() {
  words = translations[prefs.lang];
  document.documentElement.lang = prefs.lang;
  document.title = words.title;
  const picker = $('#game-picker');
  picker.title = words.gamePicker;
  picker.setAttribute('aria-label', words.gamePicker);
  nav.setAttribute('aria-label', words.controls);
}
