'use strict';

// Optional icons appear on the map, in the toy tray and on the island canvas.
// Keep them usable when an individual picture is missing from an offline copy.
function recoverIcon(image) {
  const file = image.getAttribute('src');
  const glyph = {
    'assets/ticket.webp': '🎟️',
    'assets/lock.webp': '🔒',
    'assets/house.webp': '🏠',
    'assets/tree.webp': '🌳',
    'assets/windmill.webp': '⚙️'
  }[file];
  if (!glyph) return;
  const icon = document.createElement('canvas');
  icon.width = icon.height = 96;
  const ctx = icon.getContext('2d');
  ctx.font = '74px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(glyph, 48, 48);
  image.src = icon.toDataURL();
}
document.addEventListener('error', event => {
  if (event.target instanceof HTMLImageElement) recoverIcon(event.target);
}, true);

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
  let polish = false;
  try { polish = JSON.parse(localStorage.getItem('tiny-tracks.progress.v1'))?.lang === 'pl'; }
  catch { /* Use English. */ }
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
