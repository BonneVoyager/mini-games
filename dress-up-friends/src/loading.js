'use strict';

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
    if (window.name === 'mini-games') window.parent.postMessage({ gameMenu: true }, '*');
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
