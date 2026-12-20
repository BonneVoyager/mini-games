'use strict';

// Keep the return button tied to this visit, even across a reload.
// Removing the launch marker keeps bookmarks and shared links standalone.
const showPickerLink = (() => {
  const embedded = window.name === 'mini-games' && window.parent !== window;
  const launched = location.hash === '#from-picker';
  if (!embedded && !launched && !history.state?.fromPicker) return () => {};
  if (launched) {
    history.replaceState({ ...history.state, fromPicker: true }, '', location.href.split('#')[0]);
  }
  document.body.classList.add('with-picker');
  if (embedded) return visible => window.parent.postMessage({ gameMenu: visible }, '*');
  const link = document.getElementById('game-picker');
  link.hidden = false;
  return visible => { link.hidden = !visible; };
})();

const startup = (() => {
  const screen = document.getElementById('loading');
  const status = screen.querySelector('[role="status"]');
  const retry = screen.querySelector('a');
  let polish = navigator.language?.startsWith('pl');
  try {
    const saved = JSON.parse(localStorage.getItem('dress-up-friends.v1'));
    if (['pl', 'en'].includes(saved?.lang)) polish = saved.lang === 'pl';
  } catch { /* Keep the browser language. */ }
  screen.lang = polish ? 'pl' : 'en';
  status.textContent = polish ? 'Ładowanie…' : 'Loading…';
  retry.textContent = polish ? 'Spróbuj ponownie' : 'Try again';

  const events = new AbortController();
  const options = { capture: true, signal: events.signal };
  function fail() {
    status.textContent = polish ? 'Nie udało się wczytać gry.' : 'The game couldn’t load.';
    screen.classList.add('failed');
    showPickerLink(true);
  }
  window.addEventListener('error', event => {
    if (event.target instanceof HTMLScriptElement || event instanceof ErrorEvent) fail();
  }, options);
  window.addEventListener('keydown', event => event.stopImmediatePropagation(), options);

  function ready() {
    if (screen.classList.contains('failed')) return;
    events.abort();
    screen.remove();
  }
  return { ready, fail };
})();
