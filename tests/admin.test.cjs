const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { createFakeSupabase } = require('./helpers/fake-supabase.cjs');

const fake = createFakeSupabase();
const { db, control } = fake;
const PASSWORD = 'Ward-Test-2468', OTHER_PASSWORD = 'Other-Test-1357';
let portal, base, admin, nurse, count = 0;

const listen = (target) => new Promise((resolve) => { const s = target.listen(0, '127.0.0.1', () => resolve(s)); });
async function call(method, url, body, cookie) {
  const response = await fetch(base + url, {
    method, redirect: 'manual', headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const text = await response.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* not JSON */ }
  return { status: response.status, json, text, location: response.headers.get('location'), cookie: response.headers.get('set-cookie')?.split(';')[0] };
}
const login = (username, password) => call('POST', '/api/login', { username, password });
const alive = async (cookie) => (await call('GET', '/api/session', undefined, cookie)).status === 200;
async function createUser(role = 'nurse') {
  const username = `person${++count}`;
  const result = await call('POST', '/api/admin/users', { username, password: PASSWORD, role }, admin);
  assert.equal(result.status, 201, result.text);
  return result.json.user;
}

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
  admin = (await login('fixture-admin', 'fixture-only')).cookie;
  nurse = (await login('fixture-nurse', 'fixture-only')).cookie;
});
after(() => { portal.close(); fake.server.close(); });
beforeEach(() => { db.users = []; db.share_tokens = []; Object.assign(control, { blockWritesFor: null, failNext: null }); });

test('only an admin reaches the admin page and its API', async () => {
  const routes = [['GET', '/users'], ['POST', '/users'], ['PATCH', '/users/x'], ['GET', '/sessions'], ['DELETE', '/sessions/x'], ['GET', '/shares'], ['DELETE', '/shares/x'], ['GET', '/events']];
  for (const [method, url] of routes) {
    const body = method === 'GET' ? undefined : {};
    assert.equal((await call(method, `/api/admin${url}`, body)).status, 401, `${method} ${url} logged out`);
    assert.equal((await call(method, `/api/admin${url}`, body, nurse)).status, 403, `${method} ${url} nurse`);
  }
  assert.equal((await call('GET', '/admin.html', undefined, nurse)).location, '/index.html');
  assert.equal((await call('GET', '/admin.html')).location, '/login.html');
  assert.equal((await call('GET', '/admin.html', undefined, admin)).status, 200);
});

test('a new account can log in with its role, and only a hash is stored', async () => {
  const user = await createUser('admin');
  const session = await login(user.username.toUpperCase(), PASSWORD);
  assert.deepEqual([session.status, session.json.role], [200, 'admin']);
  assert.equal((await call('GET', '/api/admin/users', undefined, session.cookie)).status, 200);
  assert.match(db.users[0].password_hash, /^\$2[aby]\$/);
  assert.equal((await login(user.username, `${PASSWORD}x`)).status, 401);
});

test('no answer from the admin API contains a hash, session id or share token', async () => {
  const user = await createUser();
  const { cookie } = await login(user.username, PASSWORD);
  const { token } = (await call('POST', '/api/orders/share', { date: '2026-01-10', shift: 'morning' }, admin)).json;
  const answers = await Promise.all(['users', 'sessions', 'shares', 'events'].map((name) => call('GET', `/api/admin/${name}`, undefined, admin)));
  const text = answers.map((answer) => answer.text).join('');
  for (const secret of [db.users[0].password_hash, cookie.split('=')[1], token, PASSWORD]) assert(!text.includes(secret));
});

test('weak passwords, odd names and taken names are refused', async () => {
  const create = (body) => call('POST', '/api/admin/users', { username: 'somebody', password: PASSWORD, role: 'nurse', ...body }, admin);
  for (const body of [{ password: 'short1' }, { password: 'aaaaaaaaaaaa' }, { password: 'somebody-2468' }, { password: 'ก'.repeat(10) + 'ขคงจฉชซญดตถทธนบ' },
    { username: 'a b' }, { username: '<b>x</b>' }, { role: 'owner' }, { role: undefined }]) {
    assert.equal((await create(body)).status, 400, JSON.stringify(body));
  }
  assert.equal((await create({ username: 'Fixture-Admin' })).status, 409, 'server account name');
  assert.equal((await create()).status, 201);
  assert.equal((await create()).status, 409);
  assert.equal(db.users.length, 1);
});

test('a new password, a new role or disabling takes effect at once', async () => {
  const user = await createUser();
  const patch = (body) => call('PATCH', `/api/admin/users/${user.id}`, body, admin);
  let { cookie } = await login(user.username, PASSWORD);
  assert.equal((await patch({ password: OTHER_PASSWORD })).json.endedSessions, 1);
  assert.equal(await alive(cookie), false);
  assert.equal((await login(user.username, PASSWORD)).status, 401);

  ({ cookie } = await login(user.username, OTHER_PASSWORD));
  await patch({ role: 'admin' });
  assert.equal(await alive(cookie), false);

  ({ cookie } = await login(user.username, OTHER_PASSWORD));
  await patch({ active: false });
  assert.equal(await alive(cookie), false);
  assert.equal((await login(user.username, OTHER_PASSWORD)).status, 401);
  await patch({ active: true });
  assert.equal((await login(user.username, OTHER_PASSWORD)).status, 200);
});

test('an admin cannot demote or disable the account in use', async () => {
  const user = await createUser('admin');
  const { cookie } = await login(user.username, PASSWORD);
  for (const body of [{ role: 'nurse' }, { active: false }]) {
    assert.equal((await call('PATCH', `/api/admin/users/${user.id}`, body, cookie)).status, 400);
  }
  assert.equal((await call('PATCH', `/api/admin/users/${user.id}`, { password: OTHER_PASSWORD }, cookie)).status, 200);
  assert.equal(await alive(cookie), true, 'the device in use stays logged in');
});

test('a row with a server account name never replaces that account', async () => {
  const user = await createUser('admin');
  db.users[0].username = 'fixture-nurse';
  assert.equal((await login('fixture-nurse', PASSWORD)).status, 401);
  assert.equal((await login('FIXTURE-NURSE', PASSWORD)).status, 401);
  const listed = (await call('GET', '/api/admin/users', undefined, admin)).json.users;
  assert.equal(listed.find((row) => row.id === user.id).shadowed, true);
});

test('repeated wrong passwords have to wait, and an admin reset clears the wait', async () => {
  const user = await createUser();
  const tries = await Promise.all(Array.from({ length: 12 }, () => login(user.username, 'wrong-password')));
  assert.equal(tries.filter((r) => r.status === 401).length, 8);
  assert.equal((await login(user.username, PASSWORD)).status, 429);
  assert.equal((await login('fixture-admin', 'fixture-only')).status, 200, 'other accounts are not affected');
  await call('PATCH', `/api/admin/users/${user.id}`, { password: OTHER_PASSWORD }, admin);
  assert.equal((await login(user.username, OTHER_PASSWORD)).status, 200);
});

test('a database outage is reported as an outage, not as a wrong password', async () => {
  const user = await createUser();
  for (let i = 0; i < 9; i++) { control.failNext = 'GET'; assert.equal((await login(user.username, PASSWORD)).status, 503); }
  assert.equal((await login(user.username, PASSWORD)).status, 200);
});

test('an admin can end one session and close one member link', async () => {
  const user = await createUser();
  const [first, second] = [await login(user.username, PASSWORD), await login(user.username, PASSWORD)];
  const mine = (await call('GET', '/api/admin/sessions', undefined, admin)).json.sessions.filter((s) => s.username === user.username);
  assert.equal(mine.length, 2);
  assert.equal((await call('DELETE', `/api/admin/sessions/${mine[0].id}`, undefined, admin)).status, 200);
  assert.equal((await Promise.all([alive(first.cookie), alive(second.cookie)])).filter(Boolean).length, 1);

  const share = async (shift) => (await call('POST', '/api/orders/share', { date: '2026-01-10', shift }, admin)).json.token;
  const [morning, night] = [await share('morning'), await share('night')];
  const { shares } = (await call('GET', '/api/admin/shares', undefined, admin)).json;
  assert.equal((await call('DELETE', `/api/admin/shares/${shares.find((s) => s.shift === 'night').id}`, undefined, admin)).status, 200);
  assert.equal((await call('GET', `/api/orders/shared/${night}`)).status, 401);
  assert.equal((await call('GET', `/api/orders/shared/${morning}`)).status, 200);
});

test('people can change their own password but server accounts cannot', async () => {
  const user = await createUser();
  const [here, elsewhere] = [await login(user.username, PASSWORD), await login(user.username, PASSWORD)];
  const change = (currentPassword, newPassword, cookie = here.cookie) => call('POST', '/api/account/password', { currentPassword, newPassword }, cookie);
  assert.equal((await change('wrong-password', OTHER_PASSWORD)).status, 400);
  assert.equal((await change(PASSWORD, 'short')).status, 400);
  assert.equal((await change(PASSWORD, PASSWORD)).status, 400);
  assert.equal((await change(PASSWORD, OTHER_PASSWORD)).status, 200);
  assert.deepEqual([await alive(here.cookie), await alive(elsewhere.cookie)], [true, false]);
  assert.equal((await login(user.username, OTHER_PASSWORD)).status, 200);
  assert.equal((await change('fixture-only', OTHER_PASSWORD, admin)).status, 400);
});
