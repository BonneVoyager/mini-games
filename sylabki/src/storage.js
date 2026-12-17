'use strict';

const storageKey = 'sylabki-1';

function initialProgress() {
  const progress = { stage: 1, stages: {}, voice: true, effects: true, music: true };
  for (const [id, stage] of Object.entries(stages)) {
    const stats = Object.fromEntries(
      stage.levels.map((key) => [key, { stars: 0, tries: 0, first: 0, help: 0 }])
    );
    progress.stages[id] = { open: id === '1' ? 1 : 0, level: 1, stats, walk: null };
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
      choices.every((v) => ['MAMA', 'TATA'].includes(v)) &&
      storyFacts(step.story).some(([person, object]) => person === target && object === step.ask)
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

// Only restore known material and legal activities. Discard a broken walk without losing stars.
function validWalk(walk, stage, level) {
  const known = vowels.slice(0, level);
  const single = stage === 1 && level === 1;
  const count = stage > 1 ? 7 : single ? 4 : level === 2 ? 7 : 8;
  const choices = stage > 1 ? 2 : Math.min(level, 3);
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
      const options = step.choices;
      if (
        step.kind !== 'point' ||
        !Array.isArray(options) ||
        options.length !== choices ||
        new Set(options).size !== choices ||
        !options.includes(step.target)
      )
        return false;
    }
    const values = step.choices ?? [step.target];
    if (stage === 1 && !values.every((v) => known.includes(v))) return false;
    if (stage === 2 && !values.every((v) => validSequence(v, level))) return false;
    if (stage >= 3 && !validReadingStep(step, stage, level)) return false;
  }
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
  if (state.open && validWalk(saved.walk, id, state.level)) state.walk = saved.walk;
}

function restoreProgress(storage) {
  const result = initialProgress();
  try {
    const data = JSON.parse((storage ?? localStorage).getItem(storageKey));
    if (!data) return result;
    result.voice = data.voice !== false;
    result.effects = data.effects !== false;
    result.music = data.music !== false;
    // The original save stored the single-vowel walk and its scores at the top level.
    const saved = data.stages ?? { 1: data };
    for (let id = 1; stages[id]; id++) {
      if (id > 1 && nextLesson(result, id - 1)?.stage !== id) break;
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
