'use strict';

// Mobile Safari can still start a pinch on a fixed-scale viewport.
if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
  document.addEventListener('gesturestart', (event) => event.preventDefault(), { passive: false });
}

function resize() {
  W = innerWidth;
  H = innerHeight;
  tall = W <= H;
  D = min(2, devicePixelRatio || 1, sqrt(3300000 / (W * H)));
  for (let c of [sky, fx]) {
    c.width = Math.round(W * D);
    c.height = Math.round(H * D);
  }
  ctx.setTransform(D, 0, 0, D, 0, 0);
  if (renderer) {
    renderer.setPixelRatio(D);
    renderer.setSize(W, H, false);
  } else {
    let r = min(1, Math.sqrt(339000 / (W * H)));
    cv.width = Math.round(W * r);
    cv.height = Math.round(H * r);
  }
  const onCover = mode === 'menu' || mode === 'levels' || mode === 'closet';
  if (onCover) {
    coverLayout();
    menuPose();
  }
  backdrop(sky, stage, onCover);
}
addEventListener('resize', () => {
  resize();
  if (mode === 'finish') {
    coverLayout();
    backdrop(sky, stage, true);
  } else if (mode === 'run' || mode === 'paused') worldPose();
  drawWorld();
});
function frame(now) {
  const dt = clamp((now - last) / 1000, 0.001, renderer ? 0.074 : 0.137);
  last = now;
  if (mode !== 'paused' && mode !== 'levels') {
    time += dt;
    sound.tick();
    if (mode === 'run') update(dt);
    if (mode === 'menu' || mode === 'closet' || mode === 'finish') {
      menuPose(dt);
      if (mode === 'finish') {
        if (tall) girl.root.position.y += 0.481;
        let prev = won;
        won += dt;
        if (won < 4 && Math.floor(prev * 4) !== Math.floor(won * 4))
          cheers(0.08 + Math.random() * 0.84, 0.126, 12);
      }
    }
    drawWorld();
    weather();
    effects(dt);
  }
  requestAnimationFrame(frame);
}
wardrobe.init();
home();
drawWorld();
weather();
last = performance.now();
requestAnimationFrame(frame);
