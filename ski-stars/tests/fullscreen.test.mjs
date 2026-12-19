import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../src/fullscreen.js', import.meta.url), 'utf8');
function screen({ touch = true, supported = true, denied = false } = {}) {
  const calls = [];
  const control = {
    hidden: true,
    querySelector: () => ({ setAttribute() {} }),
    setAttribute(name, value) { this[name] = value; }
  };
  const page = {
    requestFullscreen(options) {
      calls.push(options.navigationUI);
      if (denied) return Promise.reject(new Error('Unavailable'));
      document.fullscreenElement = page;
      document.fullscreenchange();
    }
  };
  const document = {
    documentElement: page,
    fullscreenEnabled: supported,
    addEventListener(name, callback) { this[name] = callback; },
    exitFullscreen() {
      this.fullscreenElement = null;
      this.fullscreenchange();
    }
  };
  const api = runInNewContext(source + '\nfullScreen', {
    document, $: () => control, matchMedia: () => ({ matches: touch })
  });
  return { ...api, calls, control, document };
}

test('the first touch start asks to hide browser controls and respects an exit gesture', async () => {
  const { calls, control, document, onPlay } = screen();
  assert.equal(control.hidden, false);
  assert.equal(calls.length, 0);
  onPlay();
  assert.equal(control['aria-label'], 'Exit full screen');
  document.exitFullscreen();
  onPlay();
  assert.deepEqual(calls, ['hide']);
  assert.equal(control['aria-label'], 'Full screen');
  await control.onclick();
  assert.equal(calls.length, 2);
});

test('desktop fullscreen is opt-in and unavailable controls stay hidden', async () => {
  const desktop = screen({ touch: false });
  desktop.onPlay();
  assert.equal(desktop.calls.length, 0);
  await desktop.control.onclick();
  await desktop.control.onclick();
  assert.equal(desktop.document.fullscreenElement, null);
  const unsupported = screen({ supported: false });
  unsupported.onPlay();
  assert.equal(unsupported.control.hidden, true);
  assert.equal(unsupported.calls.length, 0);
});

test('a fullscreen refusal leaves a manual retry available without repeating requests on play', async () => {
  const { calls, control, onPlay } = screen({ denied: true });
  onPlay();
  onPlay();
  assert.equal(calls.length, 1);
  await control.onclick();
  assert.equal(control['aria-label'], 'Full screen');
  assert.equal(calls.length, 2);
});
