const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// Synthetic config only. These tests never query orders or a production database.
Object.assign(process.env, {
  NODE_ENV: 'test', SUPABASE_URL: 'http://127.0.0.1:9', SUPABASE_ANON_KEY: 'synthetic-test-key',
  USER1_USERNAME: 'fixture-admin', USER1_PASSWORD: 'fixture-only',
  USER2_USERNAME: 'fixture-nurse', USER2_PASSWORD: 'fixture-only'
});
const app = require('../server');
let server, base, cookie;
before(async () => {
  server = await new Promise(resolve => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
  const login = await fetch(base + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'fixture-admin', password: 'fixture-only' }) });
  assert.equal(login.status, 200);
  cookie = login.headers.get('set-cookie').split(';')[0];
});
after(() => new Promise(resolve => server.close(resolve)));
const get = (url, authenticated = true) => fetch(base + url, { redirect: 'manual', headers: authenticated ? { Cookie: cookie } : {} });

test('lessons, deep links and media require existing ward login', async () => {
  for (const url of ['/learning/', '/learning/brain/', '/learning/models/su-brain.glb', '/learning/_next/static/missing.js']) {
    const r = await get(url, false);
    assert.equal(r.status, 302); assert.equal(r.headers.get('location'), '/login.html');
  }
});
test('portal entry and canonical learning URL work after login', async () => {
  const portal = await get('/index.html');
  assert.match(await portal.text(), /href="\/learning\/"/);
  const redirect = await get('/learning');
  assert.equal(redirect.status, 302); assert.equal(redirect.headers.get('location'), '/learning/');
});
test('all exported lesson routes and actual JS/CSS assets are served beneath learning', async () => {
  for (const route of ['', 'brain/', 'nihss/', 'after-treatment/', 'bedside/', 'cases/']) {
    const r = await get('/learning/' + route);
    assert.equal(r.status, 200, route);
    const html = await r.text();
    assert.match(html, /\/learning\/_next\//);
    assert.match(html, /กลับเว็บวอร์ด/);
    assert(!/(?:src|href)="\/_next\//.test(html));
    if (!route) {
      const assets = [...html.matchAll(/(?:src|href)="(\/learning\/_next\/[^"?]+\.(?:js|css))(?:\?[^\"]*)?"/g)].map(m => m[1]);
      assert(assets.length > 0);
      for (const asset of new Set(assets)) assert.equal((await get(asset)).status, 200, asset);
    }
  }
});
test('our own 3D brain and vessel models load from the mounted export', async () => {
  for (const url of ['/models/su-brain.glb', '/models/su-vessels.glb']) {
    const r = await get('/learning' + url);
    assert.equal(r.status, 200, url); assert((await r.arrayBuffer()).byteLength > 100);
  }
});
test('the simulator, old third-party models and CT slices are gone from the export', async () => {
  for (const url of ['/simulator/', '/content-review/', '/models/brain_anatomy.glb', '/models/brainfacts/manifest.json', '/ct-learning/manifest.json']) {
    assert.equal((await get('/learning' + url)).status, 404, url);
  }
});
test('static mount does not expose source or environment files; unknown lessons return 404', async () => {
  for (const url of ['/learning/server.js', '/learning/.env', '/learning/package.json', '/learning/unknown-lesson/']) {
    assert.equal((await get(url)).status, 404, url);
  }
});
test('standalone source retains original relative Next links and uses a prefix for public assets', () => {
  const config = fs.readFileSync(path.join(__dirname, '../stroke-learning/next.config.mjs'), 'utf8');
  assert.match(config, /basePath: process\.env\.NEXT_PUBLIC_BASE_PATH \|\| ""/);
});
