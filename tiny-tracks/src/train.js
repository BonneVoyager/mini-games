'use strict';

// 64 orthographic views per car, clockwise from east. Each frame spans 6.5 model
// units and is centered one unit above the contact point on the rails.
const trainSprites = (() => {
  const sheets = { engine: new Image(), coach: new Image() };
  sheets.engine.src = 'assets/engine.webp';
  sheets.coach.src = 'assets/coach.webp';
  const step = (2 * Math.PI) / 64;
  const frame = (angle) => ((Math.round(angle / step) % 64) + 64) % 64;

  // Under file:// the browser can block getImageData on local sprites.
  // Use canvas blending instead and cache only the liveries actually used.
  const paints = {
    blue: '#0067fd',
    green: '#18bf0c',
    gold: '#00a400',
    pink: '#ff389a',
    teal: '#00cec1',
    violet: '#953dff'
  };
  const variants = new Map();
  function recolor(car, color) {
    const source = sheets[car];
    if (!Object.hasOwn(paints, color)) return source;
    const key = car + color;
    if (variants.has(key)) return variants.get(key);
    const size = car === 'engine' ? 1536 : 1024;
    function blend(ctx, mode, layer) {
      ctx.globalCompositeOperation = mode;
      if (typeof layer === 'string') {
        ctx.fillStyle = layer;
        ctx.fillRect(0, 0, size, size);
      } else ctx.drawImage(layer, 0, 0, size, size);
    }
    function layer(channel) {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = size;
      const ctx = canvas.getContext('2d');
      blend(ctx, 'copy', 'black');
      blend(ctx, 'source-over', source);
      if (channel) {
        blend(ctx, 'multiply', channel);
        blend(ctx, 'color', 'white');
      }
      return ctx;
    }

    // Isolate red bodywork and wheels. Invert, add, invert computes a
    // clamped subtraction, excluding the green-rich brass and gold trim.
    const red = layer('#ff0000');
    const ink = layer('#00bb00');
    blend(red, 'difference', 'white');
    blend(red, 'lighter', ink.canvas);
    blend(red, 'difference', 'white');
    blend(ink, 'copy', red.canvas);
    for (let i = 0; i < 3; i++) blend(ink, 'lighter', red.canvas);

    const train = layer();
    if (color !== 'gold') {
      blend(red, 'copy', ink.canvas);
      blend(red, 'multiply', '#ff0000');
      blend(train, 'difference', 'white');
      blend(train, 'lighter', red.canvas);
      blend(train, 'difference', 'white');
    }
    blend(ink, 'multiply', paints[color]);
    blend(train, 'lighter', ink.canvas);
    blend(train, 'destination-in', source);
    red.canvas.width = ink.canvas.width = 0;
    variants.set(key, train.canvas);
    return train.canvas;
  }

  function draw(ctx, car, x, y, angle, length, color) {
    if (!sheets[car].naturalWidth) return;
    const sheet = recolor(car, color);
    const i = frame(angle);
    const tile = sheet.width / 8;
    const scale = length / (car === 'engine' ? 4.1 : 3.17);
    const size = scale * 6.5;
    ctx.drawImage(
      sheet,
      (i % 8) * tile,
      Math.floor(i / 8) * tile,
      tile,
      tile,
      x - size / 2,
      y - size / 2 - scale,
      size,
      size
    );
  }

  function chimney(x, y, angle, length) {
    const a = frame(angle) * step;
    const scale = length / 4.1;
    // The projected boiler shortens slightly as the engine turns away.
    const reach = 1.123 * scale * (0.64 + 0.36 / Math.hypot(Math.cos(a), Math.sin(a) / 0.56));
    return { x: x + reach * Math.cos(a), y: y + reach * Math.sin(a) - 2.33 * scale };
  }

  let ready;
  return {
    draw,
    chimney,
    get ready() {
      return ready ??= Promise.all(Object.values(sheets).map((sheet) => sheet.decode()));
    }
  };
})();
