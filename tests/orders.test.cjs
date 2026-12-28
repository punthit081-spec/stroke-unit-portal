const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { createFakeSupabase } = require('./helpers/fake-supabase.cjs');

const fake = createFakeSupabase();
const { db, control } = fake;
let portal, base, cookie;

const listen = (target) => new Promise((resolve) => { const s = target.listen(0, '127.0.0.1', () => resolve(s)); });

before(async () => {
  await listen(fake.server);
  Object.assign(process.env, {
    NODE_ENV: 'test', SUPABASE_URL: `http://127.0.0.1:${fake.server.address().port}`,
    SUPABASE_ANON_KEY: 'synthetic-anon', SUPABASE_SECRET_KEY: 'synthetic-secret',
    USER1_USERNAME: 'fixture-admin', USER1_PASSWORD: 'fixture-only',
    USER2_USERNAME: 'fixture-nurse', USER2_PASSWORD: 'fixture-only'
  });
  portal = await listen(require('../server'));
  base = `http://127.0.0.1:${portal.address().port}`;
  const login = await call('POST', '/api/login', { username: 'fixture-admin', password: 'fixture-only' }, '');
  cookie = login.headers.get('set-cookie').split(';')[0];
});
after(() => { portal.close(); fake.server.close(); });
beforeEach(() => {
  db.orders = []; db.share_tokens = [];
  Object.assign(control, { blockWritesFor: null, failNext: null });
});

async function call(method, url, body, auth = cookie) {
  const response = await fetch(base + url, {
    method, redirect: 'manual',
    headers: { 'Content-Type': 'application/json', ...(auth ? { Cookie: auth } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const text = await response.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* not JSON */ }
  return { status: response.status, headers: response.headers, json };
}

const DAY1 = '2026-01-10', DAY2 = '2026-01-11';
async function addOrder(item = {}, extra = {}) {
  const result = await call('POST', '/api/orders', {
    patientName: 'ทดสอบ', bed: '1', orderDate: DAY1, shift: 'morning',
    orderItems: [{ orderType: 'DTX', scheduleTimes: ['10:00'], ...item }], ...extra
  });
  assert.equal(result.status, 200);
  return result.json.orders[0];
}
const board = async (date, shift) => (await call('GET', `/api/orders?date=${date}&shift=${shift}`)).json.orders;
const share = async (date, shift) => (await call('POST', '/api/orders/share', { date, shift })).json.token;
const memberList = async (token, suffix = '') => (await call('GET', `/api/orders/shared/${token}${suffix}`, undefined, '')).json.orders;
const tick = (token, id, time, body) => call('PATCH', `/api/orders/shared/${token}/${id}/times/${encodeURIComponent(time)}/complete`, body, '');
const saveNote = (token, id, time, note) => call('PATCH', `/api/orders/shared/${token}/${id}/times/${encodeURIComponent(time)}/note`, { note }, '');
const saveMl = (token, id, time, ml) => call('PATCH', `/api/orders/shared/${token}/${id}/iv-ml/${encodeURIComponent(time)}`, { ml }, '');

test('an expired session gets a JSON 401 from the API, while pages still go to login', async () => {
  for (const [method, url, body] of [['GET', `/api/orders?date=${DAY1}&shift=morning`], ['POST', '/api/orders', {}], ['PATCH', '/api/orders/x/status', {}]]) {
    const r = await call(method, url, body, 'stroke_portal_sid=gone');
    assert.equal(r.status, 401, `${method} ${url}`);
    assert.equal(r.json.success, false);
  }
  const page = await call('GET', '/order.html', undefined, '');
  assert.equal(page.status, 302);
  assert.equal(page.headers.get('location'), '/login.html');
});

test('a continue order reaches the member, DTX and IV links of later shifts', async () => {
  const order = await addOrder({ isIv: true }, { isContinue: true });
  const token = await share(DAY2, 'night');
  assert.deepEqual((await board(DAY2, 'night')).map((o) => o.id), [order.id]);
  assert.deepEqual((await memberList(token)).map((o) => o.id), [order.id]);
  assert.deepEqual((await memberList(token, '/dtx')).map((o) => o.id), [order.id]);
});

test('a continue order does not appear in shifts before it was written', async () => {
  await addOrder({}, { isContinue: true });
  assert.equal((await board('2026-01-09', 'afternoon')).length, 0);
  assert.equal((await board(DAY1, 'night')).length, 0, 'night 00:00-07:59 comes before morning on the same date');
  assert.equal((await board(DAY1, 'afternoon')).length, 1);
});

test('each shift keeps its own result for a continue order', async () => {
  const order = await addOrder({ isIv: true }, { isContinue: true });
  const day1 = await share(DAY1, 'morning'), day2 = await share(DAY2, 'morning');
  assert.equal((await tick(day1, order.id, '10:00', { done: true, note: '110' })).status, 200);
  await saveMl(day1, order.id, '10:00', '80');

  let next = (await memberList(day2))[0];
  assert.deepEqual([next.status, next.completedTimes, next.completionNotes, next.ivMl], ['pending', [], {}, {}]);

  assert.equal((await tick(day2, order.id, '10:00', { done: true, note: '245' })).json.order.completionNotes['10:00'], '245');
  await saveMl(day2, order.id, '10:00', '50');
  const first = (await board(DAY1, 'morning'))[0];
  next = (await board(DAY2, 'morning'))[0];
  assert.deepEqual([first.status, first.completionNotes, first.ivMl], ['done', { '10:00': '110' }, { '10:00': '80' }]);
  assert.deepEqual([next.status, next.completionNotes, next.ivMl], ['done', { '10:00': '245' }, { '10:00': '50' }]);
});

test('a one-off order for the same patient does not hide the continue order', async () => {
  await addOrder({ scheduleTimes: ['06:00'] }, { isContinue: true });
  await addOrder({ scheduleTimes: ['stat'] }, { orderDate: DAY2 });
  assert.equal((await board(DAY2, 'morning')).length, 2);
});

test('stopping after this shift keeps the order here and removes it from the next one', async () => {
  const order = await addOrder({}, { isContinue: true });
  const current = await share(DAY2, 'morning');
  assert.equal((await call('PATCH', `/api/orders/${order.id}/continue`, { stop: 'after_shift', date: DAY2, shift: 'morning' })).status, 200);
  const shown = (await memberList(current))[0];
  assert.equal(shown.id, order.id);
  assert.equal(shown.continueActive, false);
  assert.deepEqual(shown.completionNotes, {}, 'the stop marker is not shown as a result');
  assert.equal((await tick(current, order.id, '10:00', { done: true })).status, 200);
  assert.equal((await board(DAY2, 'afternoon')).length, 0);
});

test('stopping now shows a cancelled order to this shift only and blocks further ticks', async () => {
  const order = await addOrder({}, { isContinue: true });
  const current = await share(DAY2, 'morning');
  await call('PATCH', `/api/orders/${order.id}/continue`, { stop: 'now', date: DAY2, shift: 'morning' });
  assert.equal((await memberList(current))[0].status, 'cancelled');
  assert.equal((await tick(current, order.id, '10:00', { done: true })).status, 400);
  assert.equal((await board(DAY2, 'afternoon')).length, 0);
});

test('a stop request without a valid choice changes nothing', async () => {
  const order = await addOrder({}, { isContinue: true });
  assert.equal((await call('PATCH', `/api/orders/${order.id}/continue`, {})).status, 400);
  assert.equal((await board(DAY2, 'morning')).length, 1);
});

test('two nurses ticking the same time leave it done and keep the result', async () => {
  const order = await addOrder(), token = await share(DAY1, 'morning');
  await tick(token, order.id, '10:00', { done: true, note: '62' });
  const second = await tick(token, order.id, '10:00', { done: true, note: '' });
  assert.equal(second.json.order.status, 'done');
  assert.deepEqual(second.json.order.completionNotes, { '10:00': '62' });
});

test('unticking reopens the time without erasing the recorded value', async () => {
  const order = await addOrder(), token = await share(DAY1, 'morning');
  await tick(token, order.id, '10:00', { done: true, note: '62' });
  const undone = (await tick(token, order.id, '10:00', { done: false })).json.order;
  assert.equal(undone.status, 'pending');
  assert.deepEqual(undone.completionNotes, { '10:00': '62' });
});

test('ticks, notes and ml sent at the same moment are all saved', async () => {
  const times = ['08:00', '09:00', '10:00', '11:00'];
  const order = await addOrder({ scheduleTimes: times, isIv: true }), token = await share(DAY1, 'morning');
  const results = await Promise.all(times.flatMap((t) => [
    tick(token, order.id, t, { done: true }), saveNote(token, order.id, t, `n${t}`), saveMl(token, order.id, t, '10')
  ]));
  assert.deepEqual([...new Set(results.map((r) => r.status))], [200]);
  const saved = (await memberList(token))[0];
  assert.deepEqual([...saved.completedTimes].sort(), times);
  assert.equal(Object.keys(saved.completionNotes).length, 4);
  assert.equal(Object.keys(saved.ivMl).length, 4);
  assert.equal(saved.status, 'done');
});

test('adding a time to a finished order makes it unfinished again', async () => {
  const order = await addOrder(), token = await share(DAY1, 'morning');
  await tick(token, order.id, '10:00', { done: true });
  await call('PATCH', `/api/orders/${order.id}`, { scheduleTimes: ['10:00', '14:00'] });
  assert.equal((await board(DAY1, 'morning'))[0].status, 'in_progress');
});

test('a late tick cannot undo the incharge confirmation', async () => {
  const order = await addOrder(), token = await share(DAY1, 'morning');
  await tick(token, order.id, '10:00', { done: true });
  await call('PATCH', `/api/orders/${order.id}/status`, { status: 'confirmed' });
  assert.equal((await tick(token, order.id, '10:00', { done: false })).status, 400);
  assert.equal((await board(DAY1, 'morning'))[0].status, 'confirmed');
});

test('a link cannot change an order from another shift', async () => {
  const order = await addOrder(), other = await share(DAY1, 'afternoon');
  assert.equal((await tick(other, order.id, '10:00', { done: true })).status, 404);
  assert.equal((await tick('no-such-token', order.id, '10:00', { done: true })).status, 401);
});

test('writes refused or failed by the database are reported, never shown as saved', async () => {
  const order = await addOrder(), token = await share(DAY1, 'morning');
  control.blockWritesFor = 'synthetic-secret';
  assert.equal((await tick(token, order.id, '10:00', { done: true })).status, 403);
  assert.equal((await saveMl(token, order.id, '10:00', '10')).status, 403);
  assert.equal((await call('DELETE', `/api/orders/${order.id}`)).json.success, false);
  assert.equal(db.orders.length, 1);
  control.blockWritesFor = null;
  control.failNext = 'PATCH';
  assert.equal((await saveMl(token, order.id, '10:00', '10')).status, 500);
});

test('order routes stay closed, and say so, when the server key is missing', () => {
  const script = `
    const app = require('./server');
    const s = app.listen(0, '127.0.0.1', async () => {
      const base = 'http://127.0.0.1:' + s.address().port;
      const login = await fetch(base + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'fixture-admin', password: 'fixture-only' }) });
      const headers = { 'Content-Type': 'application/json', Cookie: login.headers.get('set-cookie').split(';')[0] };
      const urls = [['GET', '/api/orders?date=2026-01-10&shift=morning'], ['POST', '/api/orders/share'], ['DELETE', '/api/orders/x'], ['GET', '/api/orders/shared/x']];
      const statuses = [];
      for (const [method, url] of urls) statuses.push((await fetch(base + url, { method, headers })).status);
      console.log(JSON.stringify(statuses));
      process.exit(0);
    });`;
  // A dead address: this child must refuse before it reaches any database.
  const env = { ...process.env, SUPABASE_URL: 'http://127.0.0.1:9', SUPABASE_SECRET_KEY: '', SUPABASE_SERVICE_ROLE_KEY: '' };
  const output = execFileSync(process.execPath, ['-e', script], { cwd: path.join(__dirname, '..'), env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 20000 });
  assert.deepEqual(JSON.parse(output.trim().split('\n').at(-1)), [503, 503, 503, 503]);
});
