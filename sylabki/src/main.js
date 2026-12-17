'use strict';

const panel = $('#panel');
const inLesson = () => !$('#lesson').hidden;
let selectedLevel;

function showPanel(parent) {
  sound.stop();
  replay.classList.remove('speaking');
  $('#parent').hidden = !parent;
  $('#preferences').hidden = parent;
  $('#heading').textContent = parent ? 'Dla rodzica' : 'Ustawienia';
  $('#voice').checked = prefs.voice;
  $('#effects').checked = prefs.effects;
  if (parent) selectLevel(prefs.level);
  panel.showModal();
  panel.scrollTop = 0;
  $('#close').focus({ preventScroll: true });
}

function selectLevel(level) {
  selectedLevel = level;
  const letter = vowels[level - 1];
  const stats = prefs.stats[letter];
  $('#levels').innerHTML = vowels
    .map(
      (v, i) => `
    <button aria-pressed="${level === i + 1}" ${i >= prefs.open ? 'disabled' : ''}>${v}</button>`
    )
    .join('');
  $('#levels')
    .querySelectorAll('button')
    .forEach((button, index) => {
      button.onclick = () => selectLevel(index + 1);
    });

  $('#summary').textContent =
    'Spacery z ' +
    letter +
    ' · ' +
    stats.stars +
    (stats.tries
      ? '   •   Wskazania ' + letter + ' za pierwszym razem · ' + stats.first + ' z ' + stats.tries
      : '');
  const unlockable = level === prefs.open && canUnlock(prefs);
  $('#progression').hidden = !unlockable;
  $('#ready').checked = false;
  $('#unlock').disabled = true;
  if (unlockable) {
    $('#readiness span').textContent = 'Dziecko rozpoznaje i samodzielnie czyta ' + letter + '.';
    $('#unlock').textContent = 'Wprowadź ' + vowels[level];
  }
  const advice = $('#advice');
  advice.hidden = unlockable;
  if (level < prefs.open)
    advice.textContent =
      'Aby przejść dalej, wybierz ostatnią poznaną samogłoskę (' + vowels[prefs.open - 1] + ').';
  else if (level === vowels.length)
    advice.textContent = 'Znacie już wszystkie sześć samogłosek. Wracajcie do nich w dowolnej kolejności.';
  else
    advice.textContent =
      'Po pierwszym spacerze z ' + letter + ' możesz tutaj wprowadzić ' + vowels[level] + '.';
  $('#practice').textContent =
    (prefs.level === level && prefs.walk ? 'Kontynuuj spacer z ' : 'Zacznij spacer z ') + letter;
}

function beginFromPanel(level, confirm = false) {
  panel.close();
  play(level, confirm);
}

$('#ready').onchange = (e) => ($('#unlock').disabled = !e.target.checked);
$('#unlock').onclick = () => beginFromPanel(prefs.open + 1, $('#ready').checked);
$('#practice').onclick = () => beginFromPanel(selectedLevel);
$('#settings').onclick = () => showPanel(false);
$('#close').onclick = () => panel.close();
for (const button of document.querySelectorAll('.family')) button.onclick = () => showPanel(true);
for (const key of ['voice', 'effects']) {
  $('#' + key).onchange = (e) => {
    prefs[key] = e.target.checked;
    saveProgress();
    if (key === 'effects') sound.effect('tap');
  };
}

panel.addEventListener('close', () => {
  if (!inLesson() || panel.open || !prefs.walk || prefs.walk.answered) return;
  caption.textContent = lessonPrompt().text;
});
$('#home').onclick = () => showScene('welcome');
$('#play').onclick = $('#again').onclick = () => play();
replay.onclick = () => repeatPrompt(true);
next.onclick = continueWalk;

document.addEventListener('keydown', (e) => {
  if (panel.open || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    showPanel(false);
    return;
  }
  if (!inLesson()) return;
  if (e.key.toLowerCase() === 'r') repeatPrompt(true);
  if (e.key === 'ArrowRight' && !next.hidden) continueWalk();
  if (['1', '2', '3'].includes(e.key)) activity.querySelectorAll('.sign')[Number(e.key) - 1]?.click();
  if (['Enter', ' '].includes(e.key) && e.target === document.body) {
    e.preventDefault();
    if (!next.hidden) continueWalk();
    else if (activity.querySelectorAll('.sign').length === 1) $('.sign').click();
    else repeatPrompt(true);
  }
});
showScene('welcome');
