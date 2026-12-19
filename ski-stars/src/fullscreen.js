'use strict';

const fullScreen = (() => {
  const page = document.documentElement;
  const control = $('fullscreen');
  const enter = page.requestFullscreen || page.webkitRequestFullscreen;
  const leave = document.exitFullscreen || document.webkitExitFullscreen;
  const available = !!(enter && leave && (document.fullscreenEnabled ?? document.webkitFullscreenEnabled));
  const active = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  let auto = available && matchMedia('(pointer: coarse)').matches;

  function updateButton() {
    const on = active();
    control.setAttribute('aria-label', on ? 'Exit full screen' : 'Full screen');
    control.querySelector('path').setAttribute('d', on
      ? 'M2 8h6V2m8 0v6h6M2 16h6v6m8 0v-6h6'
      : 'M2 8V2h6m8 0h6v6M2 16v6h6m8 0h6v-6');
  }

  async function toggle() {
    auto = false;
    try {
      if (active()) await leave.call(document);
      else if (page.requestFullscreen) await page.requestFullscreen({ navigationUI: 'hide' });
      else await page.webkitRequestFullscreen();
    } catch {
      // Some iPad windows deny fullscreen. Keep the game playable in place.
      updateButton();
    }
  }

  if (available) {
    control.hidden = false;
    control.onclick = toggle;
    document.addEventListener('fullscreenchange', updateButton);
    document.addEventListener('webkitfullscreenchange', updateButton);
    updateButton();
  }

  // The initial Play or trail tap supplies user activation. After an exit
  // (including the iPad swipe gesture), only the explicit button re-enters.
  function onPlay() {
    if (auto && !active()) toggle();
  }
  return { onPlay };
})();
