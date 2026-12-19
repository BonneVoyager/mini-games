'use strict';

const Photos = (() => {
  function splash(g, x, y, size) {
    g.save();
    g.translate(x, y);
    g.scale(size, size);
    for (const side of [-1, 1]) {
      g.save();
      g.scale(side, 1);
      const water = g.createLinearGradient(0, -72, 0, 4);
      water.addColorStop(0, '#e3ffff');
      water.addColorStop(.52, '#46cbf4d9');
      water.addColorStop(1, '#1889ccb3');
      g.fillStyle = water;
      g.strokeStyle = '#ebffffe6';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(20, 1);
      g.bezierCurveTo(71, -9, 48, -46, 70, -51);
      g.bezierCurveTo(81, -52, 70, -18, 83, -23);
      g.bezierCurveTo(110, -82, 173, -86, 165, -69);
      g.bezierCurveTo(159, -55, 121, -63, 117, -20);
      g.bezierCurveTo(147, -44, 178, -31, 166, -24);
      g.quadraticCurveTo(143, -25, 135, -5);
      g.quadraticCurveTo(89, 15, 20, 1);
      g.fill();
      g.stroke();
      for (const [dx, dy, r] of [[134,-99,8],[93,-66,5],[188,-56,6],[207,-82,4],[119,-130,4]]) {
        const yy = dy + (side < 0 ? 9 : 0);
        const drop = g.createRadialGradient(dx - r / 3, yy - r / 2, 0, dx, yy, r * 1.25);
        drop.addColorStop(0, 'white');
        drop.addColorStop(.57, '#66dcff');
        drop.addColorStop(1, '#0876ba');
        g.fillStyle = drop;
        g.beginPath();
        g.ellipse(dx, yy, r, r * 1.2, 0.6, 0, Math.PI * 2);
        g.fill();
        g.lineWidth = 1.5;
        g.stroke();
      }
      g.restore();
    }
    g.restore();
  }

  // The live stage adapts to rotation. Album prints use the full 4:3 artwork
  // with no UI and no dependence on the screen that took the photo.
  async function compose(pic, width, height, live) {
    const [background, doll] = await Promise.all([
      Dolls.load(scenery.scenes[pic.place]), Dolls.make(pic)
    ]);
    const result = document.createElement('canvas');
    result.width = width;
    result.height = height;
    const g = result.getContext('2d');
    g.imageSmoothingQuality = 'high';
    const tall = width < height;
    const floor = Math.min(height * 0.865, tall ? height * 0.81 : height);
    const scale = Math.min((floor - height * (live ? 0.114 : 0.024)) / 1060, width * 0.97 / 720);
    const cx = width / 2;
    const bw = Math.max(width, height * 1.06);
    const bh = Math.max(height, width * 0.62);
    g.drawImage(background, (width - bw) / 2, (height - bh) * 0.8, bw, bh);
    g.translate(cx, floor);
    g.scale(scale, scale);

    if (pic.place === 0) {
      g.save();
      g.globalAlpha = 0.34;
      g.scale(1, -1);
      g.drawImage(doll, -360, -1060);
      g.restore();
      for (let i = 0; i < 3; i++) {
        g.strokeStyle = ['#89e9f8', '#d2ffff', '#ffffff90'][i];
        g.lineWidth = 3.5 - i;
        g.beginPath();
        g.ellipse(0, 10, 206 + 46 * i, 25 + i * 18, 0, 0, 2 * Math.PI);
        g.stroke();
      }
    }
    g.drawImage(doll, -360, -1060);
    doll.width = 0;
    if (pic.place === 0) {
      const foot = pic.pose === 1 ? 76 : pic.pose === 2 ? -76 : 0;
      splash(g, foot, 0, pic.pose ? 1 : 1.3);
    }
    return result;
  }

  // Only animate the edges of the live scene so clothes stay easy to see.
  function weather(layer, place, still) {
    layer.replaceChildren();
    if (still) return;
    const type = ['rain', 'snow', 'confetti', 'glint', 'glint', 'glint',
      'leaf', 'petal', 'confetti', 'petal', 'glint', 'firefly'][place];
    layer.className = type;
    for (let i = 0; i < (type === 'rain' ? 34 : 18); i++) {
      const particle = document.createElement('i');
      const x = Math.random() * 27;
      particle.style.left = (i % 2 ? 99 - x : x) + '%';
      particle.style.top = Math.random() * 90 + '%';
      particle.style.animationDelay = (-8 * Math.random()) + 's';
      layer.append(particle);
    }
  }

  return { compose, weather };
})();
