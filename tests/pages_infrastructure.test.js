import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {mkdtempSync, mkdirSync, cpSync, readFileSync, readdirSync, rmSync, writeFileSync, existsSync} from 'node:fs';
import {resolve, join} from 'node:path';
import vm from 'node:vm';

const root = resolve('.');
const workerSource = readFileSync('pages/sw.js', 'utf8');
const files = [
  'index.html', 'alpha.js', 'sw.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
  'static/secure_store.js', 'static/private_simulator.js', 'static/personal_zone.js'
];

function worker(scope, version, storage, source = workerSource) {
  const handlers = {};
  let skips = 0;
  const self = {
    registration: {scope},
    addEventListener(type, handler) { handlers[type] = handler; },
    async skipWaiting() { skips++; },
    clients: {async claim() {}}
  };
  vm.runInNewContext(source.replaceAll('__TURTLEWATCH_ALPHA_VERSION__', version).replaceAll('__TURTLEWATCH_SHELL_VERSION__', version), {
    self, caches: storage, URL, Request,
    fetch: async request => `network:${request.url}`
  });
  return {
    get skips() { return skips; },
    dispatch(type, data = {}) {
      let promise;
      handlers[type]({...data, waitUntil(value) { promise = value; }, respondWith(value) { promise = value; }});
      return promise;
    }
  };
}

function cacheStorage() {
  const stores = new Map();
  let fail = false;
  return {
    stores,
    set fail(value) { fail = value; },
    async keys() { return [...stores.keys()]; },
    async delete(name) { return stores.delete(name); },
    async open(name) {
      if (!stores.has(name)) stores.set(name, new Map());
      const entries = stores.get(name);
      return {
        async addAll(requests) {
          if (fail) throw new Error('offline');
          const batch = requests.map(request => [request.url, `cached:${request.url}`]);
          for (const [url, response] of batch) entries.set(url, response);
        },
        async match(key) { return entries.get(key); }
      };
    }
  };
}

test('build emits only explicit assets and never overwrites an existing destination', () => {
  const fixture = mkdtempSync(join(root, 'tests/pages_tmp-'));
  try {
    mkdirSync(join(fixture, 'pages'));
    mkdirSync(join(fixture, 'turtlewatch/static'), {recursive: true});
    for (const path of ['build.sh', 'sw.js', 'manifest.webmanifest', 'icons']) {
      cpSync(join(root, 'pages', path), join(fixture, 'pages', path), {recursive: true});
    }
    for (const path of ['index.html', 'alpha.js']) {
      const source = join(root, 'pages', path);
      if (existsSync(source)) cpSync(source, join(fixture, 'pages', path));
      else writeFileSync(join(fixture, 'pages', path), `fixture ${path}`);
    }
    for (const path of ['secure_store.js', 'private_simulator.js', 'personal_zone.js']) {
      cpSync(join(root, 'turtlewatch/static', path), join(fixture, 'turtlewatch/static', path));
    }
    writeFileSync(join(fixture, 'pages', 'secret.txt'), 'must not be published');
    execFileSync('sh', ['pages/build.sh', 'output'], {cwd: fixture});
    const list = (directory, prefix = '') => readdirSync(directory, {withFileTypes: true}).flatMap(entry =>
      entry.isDirectory() ? list(join(directory, entry.name), `${prefix}${entry.name}/`) : [`${prefix}${entry.name}`]);
    assert.deepEqual(list(join(fixture, 'output')).sort(), [...files].sort());
    const sw = readFileSync(join(fixture, 'output/sw.js'), 'utf8');
    assert.match(sw, /const VERSION = '[a-f0-9]{64}';/);
    const second = spawnSync('sh', ['pages/build.sh', 'output'], {cwd: fixture});
    assert.notEqual(second.status, 0);
    assert.equal(readFileSync(join(fixture, 'output/sw.js'), 'utf8'), sw);
    writeFileSync(join(fixture, 'pages/alpha.js'), 'changed');
    execFileSync('sh', ['pages/build.sh', 'output2'], {cwd: fixture});
    assert.notEqual(readFileSync(join(fixture, 'output2/sw.js'), 'utf8'), sw);
    rmSync(join(fixture, 'pages/index.html'));
    assert.notEqual(spawnSync('sh', ['pages/build.sh', 'missing'], {cwd: fixture}).status, 0);
    assert.equal(existsSync(join(fixture, 'missing')), false);
  } finally {
    rmSync(fixture, {recursive: true, force: true});
  }
});

test('manifest uses relative scope and actual correctly sized PNG icons', () => {
  const manifest = JSON.parse(readFileSync('pages/manifest.webmanifest', 'utf8'));
  assert.equal(manifest.start_url, './');
  assert.equal(manifest.scope, './');
  for (const [path, size] of [
    ['icons/icon-192.png', 192], ['icons/icon-512.png', 512], ['icons/apple-touch-icon.png', 180]
  ]) {
    const png = readFileSync(join('pages', path));
    assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    assert.equal(png.readUInt32BE(16), size);
    assert.equal(png.readUInt32BE(20), size);
  }
  assert.deepEqual(manifest.icons.map(icon => [icon.src, icon.sizes]), [
    ['./icons/icon-192.png', '192x192'], ['./icons/icon-512.png', '512x512']
  ]);
});

test('subpath shell is precached atomically and never intercepts other requests', async () => {
  const storage = cacheStorage();
  const scope = 'https://example.test/repo/alpha/';
  const sw = worker(scope, 'v1', storage);
  await sw.dispatch('install');
  assert.equal(sw.skips, 0);
  const [cache] = storage.stores.values();
  assert.deepEqual([...cache.keys()].sort(), files.map(path => scope + path).sort());
  const request = (url, mode = 'cors', method = 'GET') => ({url, mode, method});
  assert.equal(await sw.dispatch('fetch', {request: request(scope, 'navigate')}), `cached:${scope}index.html`);
  assert.equal(await sw.dispatch('fetch', {request: request(scope + 'alpha.js')}), `cached:${scope}alpha.js`);
  for (const req of [
    request(scope + 'api/health'), request(scope + 'index.html?health=secret'),
    request('https://example.test/repo/other/alpha.js'), request('https://other.test/repo/alpha/alpha.js'),
    request(scope + 'alpha.js', 'cors', 'POST'), request(scope + 'unlisted')
  ]) assert.equal(sw.dispatch('fetch', {request: req}), undefined);
  assert.equal(sw.dispatch('message', {data: {type: 'OTHER'}}), undefined);
  await sw.dispatch('message', {data: {type: 'SKIP_WAITING'}});
  await sw.dispatch('message', {data: 'SKIP_WAITING'});
  assert.equal(sw.skips, 2);
});

test('failed update preserves active cache; activation cleans only this scope after explicit update', async () => {
  const storage = cacheStorage();
  const scope = 'https://example.test/repo/alpha/';
  const old = worker(scope, 'old', storage);
  const next = worker(scope, 'new', storage);
  const other = worker('https://example.test/other/', 'old', storage);
  await old.dispatch('install');
  await other.dispatch('install');
  await storage.open('another-application');
  storage.fail = true;
  await assert.rejects(next.dispatch('install'), /offline/);
  const oldCache = [...storage.stores.keys()].find(name => name.endsWith(':old') && name.includes(encodeURIComponent(scope)));
  assert.equal(storage.stores.get(oldCache).size, files.length);
  storage.fail = false;
  await next.dispatch('install');
  assert.equal(next.skips, 0);
  assert.equal(storage.stores.has(oldCache), true);
  await next.dispatch('message', {data: {type: 'SKIP_WAITING'}});
  await next.dispatch('activate');
  assert.equal(storage.stores.has(oldCache), false);
  assert.equal(storage.stores.has('another-application'), true);
  assert.equal([...storage.stores.keys()].some(name => name.includes(encodeURIComponent('https://example.test/other/'))), true);
});

test('development Pages worker serves versioned assets offline without intercepting other requests', async () => {
  const storage = cacheStorage();
  const scope = 'https://example.test/repo/app/';
  const source = readFileSync('turtlewatch/static/sw.js', 'utf8');
  const old = worker(scope, 'old', storage, source);
  const next = worker(scope, 'new', storage, source);
  const other = worker('https://example.test/other/', 'old', storage, source);
  await old.dispatch('install');
  await other.dispatch('install');
  const request = (url, method = 'GET') => ({url, method});
  assert.equal(await old.dispatch('fetch', {request: request(scope + 'static/app.js?v=old')}), `cached:${scope}static/app.js`);
  assert.equal(await old.dispatch('fetch', {request: request(scope)}), `cached:${scope}`);
  for (const url of [scope + 'api/health', scope + 'static/app.js?health=secret',
    scope + 'static/app.js?v=new', 'https://other.test/repo/app/static/app.js']) {
    assert.equal(old.dispatch('fetch', {request: request(url)}), undefined);
  }
  assert.equal(old.dispatch('fetch', {request: request(scope + 'static/app.js', 'POST')}), undefined);
  storage.fail = true;
  await assert.rejects(next.dispatch('install'), /offline/);
  assert.equal(await old.dispatch('fetch', {request: request(scope + 'static/app.js?v=old')}), `cached:${scope}static/app.js`);
  storage.fail = false;
  await next.dispatch('install');
  assert.equal(next.skips, 0);
  await next.dispatch('message', {data: 'SKIP_WAITING'});
  await next.dispatch('activate');
  assert.equal([...storage.stores.keys()].some(name => name.includes(encodeURIComponent(scope)) && name.endsWith(':old')), false);
  assert.equal([...storage.stores.keys()].some(name => name.includes(encodeURIComponent('https://example.test/other/'))), true);
});

test('development Pages build emits relative install icons and a cache version matching its assets', () => {
  const fixture = mkdtempSync(join(root, 'tests/pages_tmp-'));
  try {
    const output = join(fixture, 'site');
    execFileSync('python', ['deploy/build-pages.py'], {cwd: root, env: {...process.env, PAGES_OUTPUT: output}});
    const manifest = JSON.parse(readFileSync(join(output, 'manifest.webmanifest'), 'utf8'));
    assert.equal(manifest.start_url, './');
    assert.equal(manifest.scope, './');
    for (const icon of manifest.icons) assert.equal(existsSync(join(output, icon.src)), true);
    const version = JSON.parse(readFileSync(join(output, 'version.json'), 'utf8')).shell_buster;
    assert.match(readFileSync(join(output, 'sw.js'), 'utf8'), new RegExp(`const VERSION = '${version}'`));
    assert.ok(readFileSync(join(output, 'index.html'), 'utf8').includes(`static/app.js?v=${version}`));
    const second = spawnSync('python', ['deploy/build-pages.py'], {cwd: root, env: {...process.env, PAGES_OUTPUT: output}});
    assert.notEqual(second.status, 0);
    assert.equal(JSON.parse(readFileSync(join(output, 'version.json'), 'utf8')).shell_buster, version);
  } finally {
    rmSync(fixture, {recursive: true, force: true});
  }
});
