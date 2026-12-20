'use strict';

const startup = (() => {
  const screen = document.getElementById('loading');
  const status = screen.querySelector('[role="status"]');

  const events = new AbortController();
  const options = { capture: true, signal: events.signal };
  function fail() {
    status.textContent = 'Nie udało się wczytać gry.';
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
