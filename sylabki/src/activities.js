'use strict';

const playInstructions = {
  mushrooms: 'Zbierz oba grzybki.',
  tracks: 'Czytaj po śladach od lewej.',
  owl: 'Która sylaba jest inna?',
  bridge: 'Zbuduj most z sylab.',
  leaf: 'Której sylaby brakuje?',
  basket: 'Wybierz obrazek do koszyka.'
};

function playPrompt(walk) {
  const { game, target } = currentStep(walk);
  const retry = walk.blocked?.length || walk.missed.length;
  const sounds = retry ? ['retry', 220] : [];
  sounds.push('play/' + game);
  let text = playInstructions[game];
  if (['mushrooms', 'bridge', 'leaf'].includes(game)) {
    sounds.push(245, ...currentView().pronounce(target, false));
    if (!prefs.voice) text = (game === 'mushrooms' ? 'Zbierz ' : 'Ułóż ') + target + '.';
  }
  return { text, sounds };
}

function prop(name) {
  return `<img alt="" class="prop" src="${pictureSource('play/' + name)}">`;
}

function basketScene(clue, word) {
  const inside = activeStage(prefs).walk.answered ? readingPicture(word, 'inside') : '';
  return `<div class="delivery">${clue}<div class="basket">${prop('basket')}${inside}</div></div>`;
}

// Two small wooden pillars and the curved side ropes frame the empty planks.
const crossing = `<svg class="rail" aria-hidden="true" viewBox="0 0 360 128" preserveAspectRatio="none">
  <defs>
    <linearGradient id="post-paint">
      <stop stop-color="#9d5225"/><stop offset=".37" stop-color="#ffc367"/>
      <stop offset=".63" stop-color="#c57830"/><stop offset="1" stop-color="#774520"/>
    </linearGradient>
    <g id="post">
      <rect x="4" y="13" width="21" height="103" rx="8" fill="url(#post-paint)" stroke="#754120" stroke-width="2"/>
      <ellipse cx="14.5" cy="13" rx="11" ry="6" fill="#ffda91" stroke="#975124" stroke-width="2"/>
      <path d="M4 28l21 -3m-21 8 21 -3m-21 59 21 3m-21 2 21 3" fill="none" stroke="#77421d" stroke-width="4" stroke-linecap="round"/>
    </g>
    <path id="rope" d="M18 29 Q180 57 342 29 M18 91 Q180 124 342 91"/>
  </defs>
  <g fill="none">
    <use href="#rope" stroke="#68341a" stroke-width="10"/>
    <use href="#rope" stroke="#d98332" stroke-width="6"/>
    <use href="#rope" stroke="#ffd99f" stroke-width="4" stroke-dasharray="4 3"/>
  </g>
  <use href="#post"/><use href="#post" x="331"/>
</svg>`;

function puzzleTop(step, picked) {
  if (step.game === 'owl') return prop('owl');
  if (step.game === 'tracks') return '<div class="fox"><img alt="" src="assets/art/fox.webp"></div>';
  if (step.game === 'mushrooms') {
    const slots = [0, 1].map((i) => '<i>' + (picked.length > i ? prop('mushroom') : '') + '</i>');
    return '<div class="gathered">' + slots.join('') + '</div>';
  }
  const planks = wordParts(step.target).map((text, index) => {
    const missing = step.game === 'leaf' ? step.gap === index && !picked.length : index >= picked.length;
    return `<i class="${missing ? 'space' : 'placed'}">${missing ? (step.game === 'leaf' ? prop('leaf') : '') : text}</i>`;
  });
  const image = step.game === 'leaf' ? readingPicture(step.target, 'story') : '';
  return `<div class="assembly">${image}<div class="planks">${step.game === 'bridge' ? crossing : ''}${planks.join('')}</div></div>`;
}

const paw = `<svg class="paw" viewBox="0 0 80 66" aria-hidden="true">
  <ellipse cx="11" cy="27" rx="8" ry="12" transform="rotate(-24 11 27)"/>
  <ellipse cx="29" cy="14" rx="8" ry="12"/><ellipse cx="51" cy="14" rx="8" ry="12"/>
  <ellipse cx="69" cy="27" rx="8" ry="12" transform="rotate(24 69 27)"/>
  <path d="M17 53 Q18 44 31 34 Q40 27 49 34 Q62 44 63 53 Q63 66 49 63 Q40 60 31 63 Q17 66 17 53Z"/>
</svg>`;

function playBoard(walk) {
  const step = currentStep(walk);
  const { tiles, game } = step;
  const picked = walk.picked ?? [];
  const buttons = tiles.map((text, i) => {
    const taken = picked.includes(i);
    const track = game === 'tracks';
    const blocked = walk.blocked?.includes(i) || (track && i > picked.length);
    const disabled = blocked || (!track && (walk.answered || taken));
    const badge = taken ? '<b class="tick">' + icon('tick') + '</b>' : '';
    const decoration = track ? paw : game === 'mushrooms' ? prop('mushroom') : '';
    return `<button class="sign piece ${taken ? 'taken' : ''}" data-letter="${text}"
      ${disabled ? 'disabled' : ''}>${decoration}<i>${text}</i>${badge}</button>`;
  });
  const longest = Math.max(...tiles.map((v) => v.length));
  return (
    puzzleTop(step, picked) + `<div class="pieces" style="--letters:${longest}">${buttons.join('')}</div>`
  );
}

function tapPiece(index) {
  const walk = activeStage(prefs).walk;
  const step = currentStep(walk);
  const unit = step.tiles[index];
  const track = step.game === 'tracks';
  const playUnit = () => narrate([syllableClip(unit)], true);
  if (track && walk.picked?.includes(index)) return playUnit();
  const result = chooseTile(prefs, index);
  if (!result) return;
  saveProgress();
  showStep(false);
  if (track) return playUnit();
  if (result === 'retry') {
    sound.effect('rustle');
    repeatPrompt();
  } else if (result === 'part') {
    sound.effect('step');
    if (step.game === 'bridge') narrate([syllableClip(unit)]);
    else narrate(currentView().pronounce(unit, false));
  } else {
    sound.effect('right');
    const parts = step.game === 'bridge' || step.game === 'leaf' ? [syllableClip(unit), 280] : [];
    narrate([...parts, ...currentView().pronounce(step.target, false), 350, 'good']);
  }
}
