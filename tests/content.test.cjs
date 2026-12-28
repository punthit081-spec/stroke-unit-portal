const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { createFakeSupabase } = require('./helpers/fake-supabase.cjs');
const { SECTIONS, PARTS, cleanSection, targetNumber } = require('../assets/ward-schema.js');

const fake = createFakeSupabase();
const { db, files, control } = fake;
const PNG = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex');
let portal, base, admin, nurse;

const listen = (target) => new Promise((resolve) => { const s = target.listen(0, '127.0.0.1', () => resolve(s)); });
async function call(method, url, body, cookie) {
  const raw = Buffer.isBuffer(body);
  const response = await fetch(base + url, {
    method, redirect: 'manual', headers: { 'Content-Type': raw ? 'image/png' : 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
    body: body === undefined || raw ? body : JSON.stringify(body)
  });
  const bytes = Buffer.from(await response.arrayBuffer());
  let json = null;
  try { json = JSON.parse(bytes); } catch { /* not JSON */ }
  return { status: response.status, json, bytes, headers: response.headers };
}
const login = async (username) => (await call('POST', '/api/login', { username, password: 'fixture-only' })).headers.get('set-cookie').split(';')[0];
const save = (key, data, version, cookie = admin) => call('PUT', `/api/admin/content/${key}`, { data, version }, cookie);
const upload = async () => (await call('POST', '/api/admin/files', PNG, admin)).json.file;
const link = (over = {}) => ({ title: 'เอกสารทดสอบ', url: 'https://example.org/a', group: '', note: '', ...over });
const picture = (file) => ({ title: 'รูปทดสอบ', file, note: '', date: '' });

before(async () => {
  await listen(fake.server);
  Object.assign(process.env, {
    NODE_ENV: 'test', SUPABASE_URL: `http://127.0.0.1:${fake.server.address().port}`,
    SUPABASE_ANON_KEY: 'synthetic-anon', SUPABASE_SECRET_KEY: 'synthetic-secret',
    USER1_USERNAME: 'fixture-admin', USER1_PASSWORD: 'fixture-only', USER2_USERNAME: 'fixture-nurse', USER2_PASSWORD: 'fixture-only'
  });
  portal = await listen(require('../server'));
  base = `http://127.0.0.1:${portal.address().port}`;
  [admin, nurse] = [await login('fixture-admin'), await login('fixture-nurse')];
});
after(() => { portal.close(); fake.server.close(); });
beforeEach(() => { db.ward_content = []; files.clear(); control.failNext = null; });

test('ward content needs a login to read and an admin to change', async () => {
  const file = await upload();
  assert.equal((await call('GET', '/ward.html')).headers.get('location'), '/login.html');
  assert.equal((await call('GET', '/ward.html', undefined, nurse)).status, 200);
  for (const url of ['/api/content', `/api/content/files/${file}`]) {
    assert.equal((await call('GET', url)).status, 401, url);
    assert.equal((await call('GET', url, undefined, nurse)).status, 200, url);
  }
  for (const [method, url, body] of [['PUT', '/api/admin/content/documents', {}], ['POST', '/api/admin/files', PNG]]) {
    assert.equal((await call(method, url, body)).status, 401, `${url} logged out`);
    assert.equal((await call(method, url, body, nurse)).status, 403, `${url} nurse`);
  }
  assert.equal(files.size, 1);
});

test('a saved section is what every user reads, with who saved it', async () => {
  const saved = await save('documents', { links: [link({ title: '  WI  ' })], extra: 'dropped' }, null);
  assert.equal(saved.status, 200);
  const { sections } = (await call('GET', '/api/content', undefined, nurse)).json;
  assert.deepEqual(sections.documents.data, { links: [link({ title: 'WI' })] });
  assert.equal(sections.documents.updatedBy, 'fixture-admin');
  const log = (await call('GET', '/api/admin/events', undefined, admin)).json.events;
  assert(log.some((event) => event.type === 'content-updated' && event.detail === SECTIONS.documents.label));
});

test('two admins editing the same section never overwrite each other', async () => {
  const first = (await save('documents', { links: [link()] }, null)).json.section;
  assert.equal((await save('documents', { links: [] }, null)).status, 409, 'section already exists');
  const second = await save('documents', { links: [link({ title: 'สอง' })] }, first.version);
  assert.equal(second.status, 200);
  assert.equal((await save('documents', { links: [] }, first.version)).status, 409, 'stale version');
  const race = await Promise.all(['ก', 'ข', 'ค'].map((title) => save('documents', { links: [link({ title })] }, second.json.section.version)));
  assert.deepEqual(race.map((result) => result.status).sort(), [200, 409, 409]);
});

test('unsafe or malformed content is refused with a readable reason', async () => {
  const bad = [
    ['documents', { links: [link({ url: 'javascript:alert(1)' })] }], ['documents', { links: [link({ url: 'data:text/html,x' })] }],
    ['documents', { links: [link({ title: ' ' })] }], ['documents', { links: 'x' }], ['documents', null],
    ['voice', { scores: [{ title: 'x', score: 101 }] }], ['voice', { scores: [{ title: 'x', score: 'abc' }] }],
    ['news', { images: [picture('../secret.png')] }], ['news', { images: [picture('https://x/y.png')] }],
    ['ic', { beds: { zone: [33] } }], ['ic', { beds: { zone: ['1'] } }],
    ['kpi', { tables: [{ title: 't', columns: ['2567', '2567'], rows: [{ name: 'a', values: [1, 2] }] }] }],
    ['kpi', { tables: [{ title: 't', columns: ['2567'], rows: [{ name: 'a', values: [1, 2] }] }] }]
  ];
  for (const [key, data] of bad) {
    const result = await save(key, data, null);
    assert.equal(result.status, 400, JSON.stringify(data));
    assert(result.json.message.length > 5);
  }
  assert.equal((await save('nothing', {}, null)).status, 404);
  assert.equal((await save('__proto__', {}, null)).status, 404);
  assert.equal(db.ward_content.length, 0);
});

test('a missing yearly figure stays missing instead of becoming zero', () => {
  const { tables } = cleanSection('kpi', { tables: [{ title: 't', columns: ['2566', '2567', '2568'], rows: [{ name: 'a', target: '≥ 80%', values: ['', '1,250.5', 0] }] }] });
  assert.deepEqual(tables[0].rows[0].values, [null, 1250.5, 0]);
  assert.deepEqual(['≥ 80%', '< 1.5 %', '', undefined].map(targetNumber), [80, 1.5, null, null]);
});

test('only real images are stored, and they come back unchanged', async () => {
  const file = await upload();
  const read = await call('GET', `/api/content/files/${file}`, undefined, nurse);
  assert.equal(read.headers.get('content-type').split(';')[0], 'image/png');
  assert.match(read.headers.get('cache-control'), /private/);
  assert(read.bytes.equals(PNG));
  for (const fake of [Buffer.from('<svg onload="alert(1)">'), Buffer.from('<html></html>'), Buffer.alloc(0)]) {
    assert.equal((await call('POST', '/api/admin/files', fake, admin)).status, 400);
  }
  assert.equal((await call('POST', '/api/admin/files', Buffer.alloc(8 * 1024 * 1024 + 1), admin)).status, 413);
  for (const name of ['missing-file.png', '..%2f..%2fserver.js', 'a.svg']) assert.equal((await call('GET', `/api/content/files/${name}`, undefined, nurse)).status, 404, name);
});

test('an image is deleted only when no section uses it any more', async () => {
  const file = await upload();
  const news = (await save('news', { images: [picture(file)] }, null)).json.section;
  const risk = (await save('risk', { images: [picture(file)] }, null)).json.section;
  await save('news', { images: [] }, news.version);
  assert(files.has(file), 'still used by another section');
  await save('risk', { images: [] }, risk.version);
  assert(!files.has(file));
});

test('a database outage never looks like an empty page or a lost edit', async () => {
  const { version } = (await save('documents', { links: [link()] }, null)).json.section;
  control.failNext = 'GET';
  assert.equal((await call('GET', '/api/content', undefined, nurse)).status, 500);
  control.failNext = 'PATCH';
  assert.equal((await save('documents', { links: [] }, version)).status, 500);
  assert.equal(db.ward_content[0].data.links.length, 1);
});

test('before the table is created the page says so and the rest of the portal still works', async () => {
  control.missingTable = 'ward_content';
  try {
    const read = await call('GET', '/api/content', undefined, nurse);
    assert.equal(read.status, 503);
    assert.match(read.json.message, /ฐานข้อมูล/);
    assert.equal((await save('documents', { links: [] }, null)).status, 503);
    assert.equal((await call('GET', '/api/admin/users', undefined, admin)).status, 200);
  } finally { control.missingTable = null; }
});

test('every part named by a section has a definition', () => {
  for (const { parts } of Object.values(SECTIONS)) for (const part of parts) assert(PARTS[part], part);
  for (const key of Object.keys(SECTIONS)) assert.doesNotThrow(() => cleanSection(key, {}));
});
