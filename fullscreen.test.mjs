import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
const source = html.match(/<script id="picker">([\s\S]*?)<\/script>/)[1];

function picker({ supported = true, prefixed = false, denied = false } = {}) {
  const calls = [];
  const links = Array.from(html.matchAll(/<a href="([^"]+)"([^>]*)>/g), ([, href, attrs]) => ({
    href,
    relList: { contains: token => attrs.match(/rel="([^"]+)"/)?.[1].split(' ').includes(token) },
    getAttribute: () => href,
    querySelector: () => ({ textContent: href }),
    focus() { this.focused = true; }
  }));
  const menu = { querySelectorAll: () => links };
  const fullscreen = { setAttribute() {}, querySelector: () => ({ setAttribute() {} }) };
  const games = {};
  const window = { addEventListener(name, fn) { this[name] = fn; } };
  const history = {
    pushState(state) { this.state = state; },
    back() { this.state = null; window.popstate(); }
  };
  const body = { append(frame) { this.frame = frame; } };
  const page = {};
  const document = {
    body, documentElement: page,
    addEventListener: window.addEventListener,
    getElementById: id => ({ fullscreen, games })[id],
    querySelector: () => menu,
    createElement: () => ({ contentWindow: {}, remove() { delete body.frame; } })
  };
  const change = prefixed ? 'webkitfullscreenchange' : 'fullscreenchange';
  const element = prefixed ? 'webkitFullscreenElement' : 'fullscreenElement';
  document[prefixed ? 'webkitFullscreenEnabled' : 'fullscreenEnabled'] = supported;
  document[prefixed ? 'webkitExitFullscreen' : 'exitFullscreen'] = () => {
    document[element] = null;
    document[change]();
  };
  page[prefixed ? 'webkitRequestFullscreen' : 'requestFullscreen'] = async options => {
    calls.push(options?.navigationUI);
    if (denied) throw new Error('Fullscreen declined');
    document[element] = page;
    document[change]();
  };
  runInNewContext(source, { document, window, history, setTimeout });
  return { links, menu, games, fullscreen, calls, window, document, body };
}

function visit(game, hash = '', state = null) {
  const link = { hidden: true };
  const location = new URL(game);
  location.hash = hash;
  const history = {
    state,
    replaceState(value, _, url) { this.state = value; location.href = url; }
  };
  const document = {
    addEventListener() {},
    body: { classList: { add() {} } },
    getElementById: id => id === 'game-picker' ? link : { querySelector: () => ({}), lang: '' }
  };
  const window = { addEventListener() {} };
  const script = readFileSync(new URL('src/loading.js', game), 'utf8');
  const show = runInNewContext(script + '\nshowPickerLink', {
    window, document, history, location, AbortController, navigator: { language: 'en' }
  });
  return { link, show, location, history };
}

test('only picker launches and their reloads show the return link in each local game', async () => {
  const root = new URL('./index.html', import.meta.url);
  for (const link of picker().links) {
    if (link.relList.contains('external')) continue;
    const game = new URL(link.href, root);
    const page = readFileSync(game, 'utf8');
    const [button] = page.match(/<a\b[^>]*\bid="game-picker"[^>]*>/g) ?? [];
    assert.ok(button, link.href);
    assert.match(button, /aria-label="[^"]+"/);
    const href = button.match(/href="([^"]+)"/)?.[1];
    assert.equal(new URL(href, game).href, root.href, link.href);

    link.onclick({});
    const launch = visit(game, link.hash);
    assert.equal(launch.link.hidden, false);
    assert.equal(launch.location.href, game.href);
    launch.show(false);
    assert.equal(launch.link.hidden, true);
    launch.show(true);
    assert.equal(launch.link.hidden, false);
    assert.equal(visit(game, '', launch.history.state).link.hidden, false);

    await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(link.hash, '');
    const direct = visit(launch.location);
    direct.show(true);
    assert.equal(direct.link.hidden, true);
  }
});

test('one fullscreen request spans all local games and returns to the selected card', async () => {
  const { links, menu, games, fullscreen, calls, window, body } = picker();
  const local = links.filter(link => link.href.endsWith('/index.html'));
  assert.equal(local.length, 6);
  assert.ok(local.some(link => link.href === 'dress-up-friends/index.html'));
  assert.equal(calls.length, 0);
  await fullscreen.onclick();
  for (const link of local) {
    let intercepted = false;
    link.onclick({ preventDefault() { intercepted = true; } });
    assert.ok(intercepted && menu.hidden && fullscreen.hidden);
    assert.equal(body.frame.src, link.href);
    assert.equal(body.frame.name, 'mini-games');
    assert.ok(!games.hidden);
    window.message({ source: {}, data: { gameMenu: false } });
    assert.ok(!games.hidden);
    for (const gameMenu of [true, false, true]) {
      window.message({ source: body.frame.contentWindow, data: { gameMenu } });
      assert.equal(games.hidden, !gameMenu);
    }
    games.onclick();
    assert.equal(body.frame, undefined);
    assert.ok(!menu.hidden && games.hidden && link.focused);
    assert.equal(fullscreen.title, 'Exit full screen');
  }
  await fullscreen.onclick();
  assert.equal(fullscreen.title, 'Full screen');
  assert.deepEqual(calls, ['hide']);
});

test('a stalled or missing game can be left before it sends its first menu message', async () => {
  const { links, menu, games, fullscreen, body, window } = picker();
  await fullscreen.onclick();
  links[0].onclick({ preventDefault() {} });
  const stalled = body.frame;
  assert.ok(!games.hidden);
  games.onclick();
  assert.ok(!menu.hidden && games.hidden && links[0].focused);
  links[1].onclick({ preventDefault() {} });
  stalled.onload({ target: stalled });
  window.message({ source: stalled.contentWindow, data: { gameMenu: false } });
  assert.ok(!games.hidden);
});

test('Klarowanki stays a direct web link even in fullscreen', async () => {
  const { links, menu, body, fullscreen } = picker();
  assert.equal(links.length, 7);
  const book = links.at(-1);
  assert.equal(book.href, 'https://klario.pages.dev/');
  await fullscreen.onclick();
  book.onclick?.({ preventDefault() { assert.fail('External link was intercepted'); } });
  assert.equal(body.frame, undefined);
  assert.ok(!menu.hidden);
});

test('ordinary, modified, unsupported and declined clicks keep native game links', async () => {
  const unavailable = picker({ supported: false });
  assert.ok(unavailable.fullscreen.hidden);
  unavailable.links[0].onclick({});
  const refused = picker({ denied: true });
  await refused.fullscreen.onclick();
  assert.equal(refused.fullscreen.title, 'Full screen');
  refused.links[0].onclick({});
  const { links, fullscreen, body } = picker();
  links[0].onclick({});
  await fullscreen.onclick();
  for (const modifier of ['ctrlKey', 'metaKey', 'altKey', 'shiftKey', 'button']) {
    links[0].onclick({ [modifier]: true });
  }
  assert.equal(body.frame, undefined);
});

test('leaving fullscreen by a WebKit gesture keeps the running game and respects the exit', async () => {
  const { links, fullscreen, body, document, window, games, calls } = picker({ prefixed: true });
  await fullscreen.onclick();
  links[0].onclick({ preventDefault() {} });
  const current = body.frame;
  document.webkitExitFullscreen();
  assert.equal(body.frame, current);
  window.message({ source: current.contentWindow, data: { gameMenu: true } });
  games.onclick();
  assert.equal(fullscreen.title, 'Full screen');
  assert.equal(calls.length, 1);
});
