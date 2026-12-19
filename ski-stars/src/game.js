'use strict';

let time = 0,
  mode = 'menu',
  stage = 0,
  won = 0;
let run,
  cue = 0;

function points(star) {
  star.mesh.visible = star.shadow.visible = false;
  $('score').textContent = run.collected;
  const a = star.mesh.position.clone().project(camera);
  const x = clamp(0.5 + 0.5 * a.x, 0.11, 0.89),
    y = clamp(0.5 - 0.5 * a.y, 0.17, 0.76);
  cheers(x, y, star.raised || star.kind !== 'star' ? 28 : 12);
  if (star.points) sparkles.push({ x, y, t: 0, kind: star.kind });
  sound.pick(star.raised, run.collected, star.kind);
}

function update(dt) {
  if (run.move(dt)) {
    sound.land();
    if (run.hop) sound.jump();
  }
  powderTick(dt);
  worldPose();
  const jumpSoon = run.collect(points);
  sound.glide(run.level.speed, run.lean, run.hop, run.bounce);
  $('fill').style.width = clamp(run.travel / run.level.length) * 100 + '%';
  updateHint(jumpSoon);
  if (run.finished) finish();
}

function updateHint(jumpSoon) {
  const age = run.age;
  let show = jumpSoon ? 2 : age < 5.4 && age > 0.3 ? 1 : 0;
  if (cue !== show) {
    cue = show;
    const touch = matchMedia('(pointer:coarse)').matches || tall;
    $('hint').innerHTML =
      cue === 2
        ? touch
          ? 'Tap to jump!'
          : '<b>Space</b> Jump!'
        : touch
          ? 'Tap to jump!'
          : '<b>←</b><b>→</b> Steer &nbsp; <b>Space</b> Jump';
    $('hint').style.opacity = cue ? 1 : 0;
    $('jump').classList.toggle('ready', jumpSoon);
    $('jump').style.filter = jumpSoon ? 'brightness(1.08) drop-shadow(0 0 11px #ffd700)' : '';
  }
}
function steer(dir) {
  if (mode === 'run') run.steer(dir);
}
function jump() {
  if (mode === 'run' && run.jump()) sound.jump();
}
