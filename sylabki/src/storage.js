'use strict';

const storageKey = 'sylabki-1';

function initialProgress() {
  const progress = { stage: 1, trip: 0, stages: {}, voice: true, effects: true, music: true };
  for (const [id, stage] of Object.entries(stages)) {
    const stats = Object.fromEntries(
      stage.levels.map((key) => [key, { stars: 0, tries: 0, first: 0, help: 0 }])
    );
    progress.stages[id] = { open: id === '1' ? 1 : 0, level: 1, stats, recent: [], hard: [], walk: null };
  }
  return progress;
}

function validSequence(value, level) {
  if (typeof value !== 'string' || !/^[AUIOEY]{2,3}$/.test(value)) return false;
  const distinct = new Set(value).size;
  return level === 1 ? distinct === 1 : value.length === level && distinct > 1;
}

function validReadingStep(step, stage, level) {
  const { kind, target, choices, mode } = step;
  const group = stages[stage].groups[level - 1];
  if (stage === 7 && level === 3 && kind === 'point') {
    return (
      mode === 'question' &&
      group.includes(step.story) &&
      choices.every((v) => storyFacts(step.story).some((fact) => fact.person === v)) &&
      storyFacts(step.story).some(({ person, object }) => person === target && object === step.ask)
    );
  }
  const syllables = stage === 4 || (stage === 6 && level <= 5);
  if (mode !== undefined && (syllables || kind !== 'point' || !['picture', 'label'].includes(mode)))
    return false;
  if (!syllables || (stage === 6 && level === 1)) {
    return group.includes(target) && (!choices || choices.every((v) => group.includes(v)));
  }
  if (kind === 'point') {
    if (!group.includes(target)) return false;
    return choices.every(
      (value) => group.includes(value) || contrastsFor(stage, level, target).includes(value)
    );
  }
  const parts = target.split(' ');
  return parts.length <= (kind === 'echo' ? 3 : 2) && parts.every((v) => group.includes(v));
}

function validPoint(step, stage, level) {
  const { choices, target } = step;
  const count = stage === 1 ? Math.min(level, 3) : 2;
  if (
    step.kind !== 'point' ||
    !Array.isArray(choices) ||
    choices.length !== count ||
    new Set(choices).size !== count ||
    !choices.includes(target)
  )
    return false;
  if (stage === 1) return !step.mode && choices.every((v) => vowels.slice(0, level).includes(v));
  if (stage === 2) return !step.mode && choices.every((v) => validSequence(v, level));
  return validReadingStep(step, stage, level);
}

function validGame(step, stage, level) {
  const { game, tiles, target, mode, kind, choices } = step;
  if (game === undefined) return tiles === undefined;
  if (game === 'basket') return mode === 'picture' && kind === 'point' && tiles === undefined;
  if (!Array.isArray(tiles) || tiles.length < 2 || tiles.length > 3) return false;
  if (game === 'tracks') {
    return (
      kind === 'read' &&
      (stage === 2 || stage === 4 || (stage === 6 && level <= 5)) &&
      JSON.stringify(tiles) === JSON.stringify(trackParts(stage, target))
    );
  }
  if (kind !== 'point') return false;
  if (game === 'mushrooms' || game === 'owl') {
    const syllable = stage === 4 || (stage === 6 && level >= 2 && level <= 5);
    return (
      !mode &&
      (syllable || (game === 'mushrooms' && (stage === 1 || stage === 3))) &&
      tiles.length === 3 &&
      new Set(tiles).size === 2 &&
      tiles.every((v) => choices.includes(v)) &&
      tiles.filter((v) => v === target).length === requiredTiles(step)
    );
  }
  if (stage !== 5) return false;
  const parts = wordParts(target);
  if (game === 'bridge') {
    const pool = tiles.slice();
    for (const part of parts) {
      const index = pool.indexOf(part);
      if (index === -1) return false;
      pool.splice(index, 1);
    }
    return (
      tiles.length === 3 && pool.every((v) => !parts.includes(v) && choices.flatMap(wordParts).includes(v))
    );
  }
  if (game === 'leaf')
    return (
      Number.isInteger(step.gap) &&
      tiles.includes(parts[step.gap]) &&
      tiles.length === 2 &&
      new Set(tiles).size === 2 &&
      tiles.every((v) => choices.flatMap(wordParts).includes(v))
    );
  return false;
}

function validMoves(walk) {
  const step = currentStep(walk);
  const picked = walk.picked ?? [];
  const blocked = walk.blocked ?? [];
  if (!Array.isArray(picked) || !Array.isArray(blocked)) return false;
  const moves = [...picked, ...blocked];
  if (!moves.length) return true;
  return (
    !!step.tiles &&
    new Set(moves).size === moves.length &&
    moves.every((i) => Number.isInteger(i) && i >= 0 && i < step.tiles.length) &&
    picked.every((i, n) => tileMatches(step, i, n)) &&
    blocked.every((i) => !tileMatches(step, i, picked.length)) &&
    picked.length <= requiredTiles(step) &&
    (picked.length === requiredTiles(step)) === walk.answered
  );
}

// Only restore known material and legal activities. Discard a broken walk without losing stars.
function validWalk(walk, stage, level) {
  const known = vowels.slice(0, level);
  const single = stage === 1 && level === 1;
  const count = stage > 1 ? 7 : single ? 4 : level === 2 ? 7 : 8;
  if (walk?.scene !== undefined && !landscapes.includes(walk.scene)) return false;
  if (
    !Array.isArray(walk?.steps) ||
    walk.steps.length !== count ||
    !Number.isInteger(walk.index) ||
    walk.index < 0 ||
    walk.index >= count ||
    !Array.isArray(walk.missed) ||
    typeof walk.answered !== 'boolean'
  )
    return false;
  for (const [i, step] of walk.steps.entries()) {
    if (typeof step?.target !== 'string' || (step.kind !== 'point' && step.choices !== undefined))
      return false;
    if (i < 2) {
      if (step.kind !== 'echo') return false;
      if (stage === 1 && (step.target !== known.at(-1) || ![1, 2].includes(step.story))) return false;
    } else if (i >= count - (single ? 1 : 2)) {
      if (step.kind !== 'read') return false;
    } else {
      const source = step.source ?? level;
      if (!Number.isInteger(source) || source < 1 || source > level || !validPoint(step, stage, source))
        return false;
    }
    if (!validGame(step, stage, step.source ?? level)) return false;
    if (step.kind === 'point') continue;
    if (step.source !== undefined || step.mode !== undefined) return false;
    if (stage === 1 && !known.includes(step.target)) return false;
    if (stage === 2 && !validSequence(step.target, level)) return false;
    if (stage >= 3 && !validReadingStep(step, stage, level)) return false;
  }
  if (!validMoves(walk)) return false;
  const step = currentStep(walk);
  return (
    !(step.kind === 'echo' && walk.answered) &&
    walk.missed.every((v) => step.kind === 'point' && step.choices.includes(v) && v !== step.target)
  );
}

function restoreStage(id, state, saved) {
  const levels = stages[id].levels;
  if (!saved) return;
  for (const key of levels) {
    const stats = state.stats[key];
    for (const name of Object.keys(stats)) {
      const value = saved.stats?.[key]?.[name];
      if (Number.isSafeInteger(value) && value >= 0) stats[name] = value;
    }
  }
  if (Number.isInteger(saved.open) && levels[saved.open - 1]) {
    state.open = 1;
    while (state.open < saved.open && state.stats[levels[state.open - 1]].stars) state.open++;
  }
  if (Number.isInteger(saved.level) && saved.level > 0 && saved.level <= state.open)
    state.level = saved.level;
  if (Array.isArray(saved.recent))
    state.recent = saved.recent.filter((v) => typeof v === 'string' && v.length < 100).slice(-10);
  if (Array.isArray(saved.hard))
    state.hard = saved.hard
      .filter(
        (step) =>
          Number.isInteger(step?.source) &&
          step.source > 0 &&
          step.source <= state.open &&
          validPoint(step, id, step.source) &&
          !step.game &&
          !step.tiles
      )
      .slice(-10);
  if (state.open && validWalk(saved.walk, id, state.level)) state.walk = saved.walk;
}

function restoreProgress(storage) {
  const result = initialProgress();
  try {
    const data = JSON.parse((storage ?? localStorage).getItem(storageKey));
    if (!data) return result;
    if (Number.isInteger(data.trip) && landscapes[data.trip]) result.trip = data.trip;
    result.voice = data.voice !== false;
    result.effects = data.effects !== false;
    result.music = data.music !== false;
    // The original save stored the single-vowel walk and its scores at the top level.
    const saved = data.stages ?? { 1: data };
    for (let id = 1; stages[id]; id++) {
      if (id > 1 && nextLesson(result, id - 1)?.stage !== id) {
        // The original course had fewer pairs. Preserve actual adult approvals
        // without granting stars or opening the newly added lessons.
        const prev = result.stages[id - 1];
        const formerEnd = { 3: 4, 5: 6, 6: 7 }[id - 1];
        if (
          !formerEnd ||
          !saved[id]?.open ||
          prev.open < formerEnd ||
          !prev.stats[stages[id - 1].levels[formerEnd - 1]].stars ||
          (data.trip !== undefined && saved[id - 1]?.continued !== true)
        )
          break;
        prev.continued = true;
      }
      restoreStage(id, result.stages[id], saved[id]);
    }
    if (Number.isInteger(data.stage) && result.stages[data.stage]?.open) result.stage = data.stage;
  } catch {
    // Some browsers restrict local storage for pages opened from a folder.
  }
  return result;
}

const prefs = restoreProgress();
function saveProgress() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(prefs));
  } catch {
    // The current session still works.
  }
}
