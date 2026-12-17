'use strict';

const storageKey = 'sylabki-1';

function initialProgress() {
  const stats = Object.fromEntries(vowels.map((v) => [v, { stars: 0, tries: 0, first: 0, help: 0 }]));
  return { open: 1, level: 1, voice: true, effects: true, stats, walk: null };
}

// Only restore known letters and legal activities. Discard a broken walk without losing stars.
function validWalk(walk, level) {
  const known = vowels.slice(0, level);
  const count = level === 1 ? 4 : level === 2 ? 7 : 8;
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
    if (!known.includes(step?.target)) return false;
    if (i < 2) {
      if (step.kind !== 'echo' || step.target !== known.at(-1) || ![1, 2].includes(step.story)) return false;
    } else if (i >= count - (level === 1 ? 1 : 2)) {
      if (step.kind !== 'read') return false;
    } else {
      const options = step.choices;
      if (
        step.kind !== 'point' ||
        !Array.isArray(options) ||
        options.length !== Math.min(level, 3) ||
        new Set(options).size !== options.length ||
        !options.includes(step.target) ||
        !options.every((v) => known.includes(v))
      )
        return false;
    }
  }
  const step = currentStep(walk);
  return walk.missed.every((v) => step.kind === 'point' && step.choices.includes(v) && v !== step.target);
}

function restoreProgress(storage) {
  const result = initialProgress();
  try {
    const data = JSON.parse((storage ?? localStorage).getItem(storageKey));
    if (!data) return result;
    result.voice = data.voice !== false;
    result.effects = data.effects !== false;
    for (const letter of vowels) {
      const stats = result.stats[letter];
      for (const name of Object.keys(stats)) {
        const value = data.stats?.[letter]?.[name];
        if (Number.isSafeInteger(value) && value >= 0) stats[name] = value;
      }
    }
    if (Number.isInteger(data.open) && vowels[data.open - 1]) result.open = data.open;
    if (Number.isInteger(data.level) && data.level > 0 && data.level <= result.open)
      result.level = data.level;
    if (validWalk(data.walk, result.level)) result.walk = data.walk;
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
