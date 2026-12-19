'use strict';

function lookIcon(part, index = 0) {
  const ink = '#163568', snow = '#fff', sun = '#ffea37';
  const path = (d, fill, stroke = 'none', width = 3) =>
    `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
  const line = (d, stroke, width) => path(d, 'none', stroke, width);
  const oval = (x, y, rx, ry, fill, stroke = 'none') =>
    `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${stroke}" stroke-width="3"/>`;
  const transform = (attr, art) => `<g transform="${attr}">${art}</g>`;
  const mirror = (art) => art + transform('translate(80 0) scale(-1 1)', art);
  const shine = (d, w = 3) => line(d, '#ffffff86', w);
  const star = (x, y, scale) => transform(`translate(${x} ${y}) scale(${scale})`,
    path('M0-12 4-4 12-3 6 3 7 11 0 7-7 11-6 3-12-3-4-4Z', sun, '#f18818', 2) +
    shine('M-6-2-3-2-1-6', 2));
  const heart = (x, y, scale, color, edge) => transform(`translate(${x} ${y}) scale(${scale})`,
    path('M0 11C-27-5-7-17 0-7C7-17 27-5 0 11Z', color, edge, 2) +
    shine('M-8-4Q-8-6-6-6', 2));

  function helmet() {
    const color = ['#ff2867', '#9850ef', '#cf7030', '#49bcff', '#4ac047'][index];
    const ears = [
      '',
      mirror(path('M10 35Q6 21 9 9Q11 3 17 7L34 20Z', color, ink) +
        path('M15 27 14 12 27 22Z', '#ff96c6')),
      mirror(oval(18, 22, 12, 12, color, ink) + oval(18, 22, 7, 7, '#ffecb6')),
      mirror(path('M18 32C-2 6 16-5 24 15L30 26Z', snow, ink) +
        line('M15 12 21 28', '#ff92bc', 5)),
      path('M10 38 6 21Q6 16 11 17L26 21 37 6Q40 2 43 6L54 21 69 17Q74 16 74 21L70 38Z', sun, ink)
    ][index];
    const shell = path('M9 49C4 7 76 7 71 49L69 63Q67 72 59 70L54 60Q40 55 26 60L21 70Q13 72 11 63Z', color, ink) +
      path('M11 45H69L67 62Q65 69 60 68L55 58Q40 53 25 58L20 68Q15 69 13 62Z', '#3b105432') +
      shine('M19 30Q22 26 27 25', 4) + (index === 0 ? star(40, 27, 0.63) : '');
    const goggles = path('M7 39Q40 36 73 39V52Q40 48 7 52Z', snow, ink) +
      line('M9 45H71', color, 5) +
      path('M40 36C31 32 17 30 14 39C9 57 29 66 40 54C51 66 71 57 66 39C63 30 49 32 40 36Z', snow, ink) +
      mirror(path('M37 42C37 38 20 34 18 42C16 55 36 59 37 42Z', '#039ce4', ink, 2.4) +
        path('M20 46Q27 42 35 45C31 54 23 53 20 46', '#5eeaff') +
        line('M26 40 22 46', snow, 2.8) + line('M31 41 26 49', '#dcffff', 1.6));
    return transform('rotate(-5 40 40)', ears + shell + goggles);
  }

  function face() {
    const skin = ['#ffbc8b', '#ffd1a6', '#df905e', '#a85b37', '#783d2d'][index];
    const dark = '#371928';
    const eye = oval(26, 37, 5.3, 7.6, dark) + oval(24.5, 34, 1.95, 1.95, snow) +
      oval(27.5, 40, 1, 1, '#ffeac8') + line('M22 34 19 31', dark, 2.5);
    const shut = line('M20 38Q26 29 32 38', dark, 4);
    const cheeks = index === 4 ? heart(18, 48, 0.53, '#ff87ad', '#fe4773') :
      oval(18.5, 47, 7, 4.5, '#ff807b') + (index === 1 ?
        path('M15 47h.1M20 44h.1M21 50h.1M30 48h.1', 'none', '#9c4a2d', 3.4) :
        oval(16.5, 46, 1.7, 1.1, '#ffd7be'));
    const smile = path('M31 51Q40 54 49 51C48 64 32 64 31 51Z', '#731735', dark, 2) +
      path('M35 58Q40 54 45 58Q40 62 35 58', '#ff7b96') + line('M35 53Q40 54 45 53', snow, 2);
    return oval(40, 40, 32, 31, skin, '#512134') +
      path('M10 42C17 73 63 73 70 42C68 78 12 78 10 42', '#8e231a39') +
      mirror(cheeks + line('M21 25Q25 21 30 23', dark, 2.5)) +
      (index === 2 ? eye + transform('translate(80 0) scale(-1 1)', shut) : mirror(index === 3 ? shut : eye)) +
      oval(40, 45, 3.3, 2.25, '#bb351e70') +
      transform(index === 3 ? 'translate(40 51) scale(1.38 1.48) translate(-40 -51)' : 'rotate(-3 40 51)', smile);
  }

  function hair() {
    const color = ['#c45223', '#ffcb42', '#46252a', '#7537c6', '#e33278'][index];
    const shade = ['#8d311e', '#ee8d26', '#311c28', '#522094', '#ab145a'][index];
    const edge = ['#652632', '#9f451e', '#27172a', '#372269', '#761343'][index];
    const wave = path('M15 37C13 14 33 7 40 11C47 7 67 14 65 37C65 66 15 66 15 37Z', color, edge) +
      mirror(path('M40 17Q35 40 17 36Q20 56 40 56Z', shade) +
        line('M39 29Q33 41 25 43M39 41Q36 47 31 48', color, 3) +
        shine('M23 27Q25 22 30 20', 4)) + line('M40 15V54', edge, 2.4);
    if (index === 0) {
      const braid = path('M17 59Q9 63 10 73Q20 74 23 63Z', color, edge) +
        path('M15 60C6 56 10 48 12 47C7 43 11 34 17 33C22 23 36 35 29 43C33 50 27 54 26 54Q26 60 21 63Z', color, edge) +
        line('M13 47Q19 48 21 54M29 43Q25 44 21 49M17 34 23 40', edge, 2.5) +
        shine('M16 40 15 42M15 52 16 54', 2.6) +
        path('M13 58 24 60Q27 70 12 64Z', sun, edge, 2.3);
      return wave + mirror(braid);
    }
    if (index === 1) return wave + mirror(
      path('M16 33Q26 29 27 42L19 47 12 39Z', '#ff397c', edge) +
      path('M21 39C32 45 22 61 34 63C28 72 11 69 8 56C6 47 10 37 21 39Z', color, edge) +
      path('M13 54Q18 63 30 64Q16 70 13 54', shade) + shine('M13 50Q13 45 17 44'));
    if (index === 2) return transform('translate(0 6)', wave) + mirror(
      path('M13 31C2 27 6 13 15 13C20 3 34 10 31 19C38 26 28 38 22 34Q14 39 13 31Z', color, edge) +
      shine('M12 22Q12 18 16 18M21 14H22') + line('M16 37Q26 37 31 29', '#ffbd28', 4));
    if (index === 3) return path('M40 10C76 10 63 48 72 57Q42 79 8 57C17 48 4 10 40 10Z', color, edge) +
      path('M12 57Q38 62 65 43L70 56Q43 75 12 57', shade) +
      mirror(line('M21 41Q22 53 18 61M30 50 29 64', edge, 2.5)) +
      shine('M22 32Q24 24 31 22M38 20H39', 5);
    return path('M40 12C50 6 60 15 59 22C70 21 75 33 69 41C79 51 71 65 61 63Q55 74 40 68Q25 74 19 63C9 65 1 51 11 41C5 33 10 21 21 22C20 15 30 6 40 12Z', color, edge) +
      mirror(line('M20 63C10 50 28 44 27 55M11 41Q19 45 22 36', edge, 2.6)) +
      path('M28 34C32 16 61 30 51 47C46 56 31 53 34 42Q37 36 42 41C36 38 37 51 46 45C54 37 39 24 28 34', shade) +
      shine('M15 33Q16 29 20 29M28 21Q29 18 33 18', 4);
  }

  function coat() {
    const color = ['#10cfc5', '#ff4280', '#1768f7', '#ffca1c', '#25bf81'][index];
    const scarf = ['#ffdf23', snow, '#ff8b16', '#352737', '#ff3d47'][index];
    const bee = '#302637';
    const patch = [
      star(40, 41, 1),
      heart(40, 41, 1, snow, '#e71357'),
      path('M40 28 53 28 44 39 51 39 32 55 37 44 30 44Z', scarf, snow, 2),
      path('M22 33Q40 36 58 33V42Q40 45 22 42ZM22 52Q40 55 58 52V61Q40 64 22 61Z', bee),
      path('M40 28 30 40H34L27 50H37V55H43V50H53L46 40H50Z', snow, '#07875a', 2)
    ][index];
    const sleeve = path('M27 21Q13 21 5 49Q1 58 15 61Q21 61 27 45Z', color, ink) +
      path('M5 48 20 54 16 62Q0 61 5 48Z', index === 3 ? bee : '#14356758', ink, 2.5) +
      line('M11 38 22 42', index === 2 ? snow : index === 3 ? bee : '#14356732', index === 3 ? 7 : 4);
    const body = path('M25 21Q40 15 55 21C63 32 58 40 60 49Q62 55 60 59C63 72 54 70 40 71C26 70 17 72 20 59Q18 55 20 49C22 40 17 32 25 21Z', color, ink) +
      path('M21 59Q40 63 59 59V65Q40 73 21 65Z', '#14356744') +
      line('M22 57Q40 61 58 57', index === 2 ? snow : '#14356738', index === 2 ? 5 : 2.5);
    const collar = path('M21 12Q40 6 59 12Q65 16 59 24Q40 31 21 24Q15 16 21 12Z', scarf, ink) +
      path('M20 17Q40 23 60 17L58 23Q40 29 22 23Z', '#96242f30') + shine('M26 15 35 14');
    return mirror(sleeve) + body + patch + collar;
  }

  function skis() {
    const color = ['#ff2867', '#693cde', '#1588fa', '#fa3045', '#00cda4'][index];
    const marks = [
      path('M-7 15H7V20H-7ZM-7 60H7V65H-7Z', sun) + path('M-7 23H7V27H-7ZM-7 53H7V57H-7Z', snow),
      star(0, 20, 0.54) + star(0, 60, 0.54),
      path('M0 9 6 9 2 17 6 17-4 30-1 21-6 21ZM0 51 6 51 2 59 6 59-4 72-1 63-6 63Z', sun),
      oval(0, 15, 3.6, 3.6, snow) + oval(0, 25, 3.6, 3.6, snow) +
        oval(0, 56, 3.6, 3.6, snow) + oval(0, 66, 3.6, 3.6, snow),
      line('M-5 18 0 13 5 18M-5 27 0 22 5 27M-5 59 0 54 5 59M-5 68 0 63 5 68', ink, 3.6)
    ][index];
    const ski = path('M-8 16C-8-2 8-2 8 16Q6 40 8 71Q8 75 4 75H-4Q-8 75-8 71Q-6 40-8 16Z', color, ink) +
      marks + path('M-7 36Q-7 31 0 31Q7 31 7 36V46Q7 50 0 50Q-7 50-7 46Z', snow, ink, 2.6) +
      path('M-5 38H5V45H-5Z', '#5dbeee', ink, 2) + shine('M-3 11-2 9', 2.5);
    const pair = transform('translate(28 0)', ski) + transform('translate(52 0)', ski);
    return transform('rotate(34 40 40) translate(0 3) scale(1 .925)', pair);
  }

  const art = { hat: helmet, face, hair, outfit: coat, skis }[part]();
  return `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="0 0 80 80" stroke-linecap="round" stroke-linejoin="round">${art}</svg>`;
}
