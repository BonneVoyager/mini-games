'use strict';

// Mobile Safari can still start a pinch on a fixed-scale viewport.
if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
  document.addEventListener('gesturestart', (event) => event.preventDefault(), { passive: false });
}

document.addEventListener('visibilitychange', () => pauseGame(document.hidden));
window.addEventListener('pagehide', () => pauseGame(true));
window.addEventListener('pageshow', () => pauseGame(document.hidden));

document.addEventListener('keydown', (e) => {
  if (paused || e.repeat || panel.open || e.altKey || e.ctrlKey || e.metaKey) return;
  const key = e.key;
  if (key === 'Escape') {
    e.preventDefault();
    if (view === 'game') options();
    else if (view !== 'home') $('#back').click();
    return;
  }
  if ((key === 'Enter' || key === ' ') && e.target.closest('button, a')) return;
  if (view === 'home' && (key === 'Enter' || key === ' ')) {
    $('#play').click();
    e.preventDefault();
  }
  if (view !== 'game') return;
  if (key.toLowerCase() === 'r') {
    instruct();
    return;
  }
  if (phase === 'move' && [' ', 'Enter', subtract() ? 'ArrowLeft' : 'ArrowRight'].includes(key)) {
    e.preventDefault();
    move();
  } else if (phase === 'answer' && /^[0-9]$/.test(key)) {
    const value = key === '0' && task.options.includes(10) ? 10 : Number(key);
    $('.answer[data-n="' + value + '"]')?.click();
  } else if (phase === 'win' && (key === 'Enter' || key === ' ')) {
    e.preventDefault();
    next();
  }
});
function resize() {
  cancelDrag();
  backdrop();
  position();
  clearSky();
}
window.addEventListener('resize', resize);
portrait.addEventListener('change', resize);

applyLanguage();
homeScreen();
// The backdrop can switch sources when the tablet rotates during startup.
function waitForCover() {
  const cover = $('#backdrop');
  if (cover.complete) return cover.decode();
  return new Promise((resolve, reject) => {
    cover.onload = resolve;
    cover.onerror = reject;
  }).finally(() => { cover.onload = cover.onerror = null; });
}
$('#logo').decode().then(waitForCover).then(startup.ready, startup.fail);
