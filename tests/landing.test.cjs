const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

Object.assign(process.env, {
  NODE_ENV: 'test', SUPABASE_URL: 'http://127.0.0.1:9', SUPABASE_ANON_KEY: 'synthetic-test-key',
  USER1_USERNAME: 'fixture-admin', USER1_PASSWORD: 'fixture-only',
  USER2_USERNAME: 'fixture-nurse', USER2_PASSWORD: 'fixture-only'
});
const app = require('../server');
let server, base;
before(async () => {
  server = await new Promise((resolve) => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => new Promise((resolve) => server.close(resolve)));
const get = (url) => fetch(base + url, { redirect: 'manual' });

test('หน้าเปิดและไฟล์ทุกไฟล์ที่หน้าเรียกเปิดได้โดยไม่ต้องล็อกอิน', async () => {
  const page = await get('/login.html');
  assert.equal(page.status, 200);
  const files = [...(await page.text()).matchAll(/(?:src|href)="(\/[^"]+\.(?:js|css))"/g)].map((match) => match[1]);
  assert(files.includes('/landing/landing.js') && files.includes('/assets/login.js'));
  for (const file of files) assert.equal((await get(file)).status, 200, file);
});

test('ฟอร์มเข้าสู่ระบบอยู่ใน HTML เอง ไม่ต้องรอ bundle ของภาพ 3 มิติ', async () => {
  const html = await (await get('/login.html')).text();
  const form = html.match(/<form id="login"[\s\S]*?<\/form>/)[0];
  assert.match(form, /name="username"/);
  assert.match(form, /type="password" name="password"/);
  assert.match(form, /type="submit"/);
  // ถ้าสคริปต์ไม่ทำงาน รหัสผ่านต้องไม่ไปอยู่ใน URL
  assert.match(form, /method="post"/);
});

test('three.js แยกเป็นไฟล์ที่โหลดทีหลัง และ chunk ทุกไฟล์มีอยู่จริง', async () => {
  const entry = await (await get('/landing/landing.js')).text();
  const chunks = [...new Set(entry.match(/chunk-[A-Z0-9]+\.js|ParticleStage-[A-Z0-9]+\.js/g))];
  assert(chunks.length > 0);
  for (const chunk of chunks) assert.equal((await get('/landing/' + chunk)).status, 200, chunk);
  assert(!entry.includes('WebGLRenderer:'), 'three.js ต้องไม่อยู่ในไฟล์แรก');
});

test('ไม่เสิร์ฟซอร์สของหน้าเปิด และหน้าผู้ดูแลระบบยังต้องล็อกอิน', async () => {
  for (const url of ['/landing/package.json', '/landing/src/App.tsx', '/landing/..%2fpackage.json']) assert.notEqual((await get(url)).status, 200, url);
  const admin = await get('/admin.html');
  assert.equal(admin.status, 302);
  assert.equal(admin.headers.get('location'), '/login.html');
});

test('ข้อมูลหออยู่ใน HTML ก่อนล็อกอิน และไม่มีเนื้อหาที่ตกลงกันว่าต้องล็อกอินก่อน', async () => {
  const html = await (await get('/login.html')).text();
  const ward = html.match(/<section class="ward"[\s\S]*?<\/section>/)[0];
  assert.match(ward, /24121/);
  for (const [, file] of ward.matchAll(/<img src="([^"]+)"/g)) assert.equal((await get(file)).status, 200, file);
  assert(!html.includes('/api/content'));
});

test('หน้าเปิดมีทางไป Stroke E-learning และบทเรียนยังต้องล็อกอิน', async () => {
  const source = fs.readFileSync(path.join(__dirname, '../landing/src/sections/Territories.tsx'), 'utf8');
  assert.match(source, /href="\/learning\/"/);
  const lesson = await get('/learning/');
  assert.equal(lesson.status, 302);
  assert.equal(lesson.headers.get('location'), '/login.html');
});

test('เมนูและลิงก์ในหน้าเปิดชี้ไปส่วนที่มีจริง', async () => {
  const html = await (await get('/login.html')).text();
  const chapters = [...fs.readFileSync(path.join(__dirname, '../landing/src/App.tsx'), 'utf8').matchAll(/\{ id: '([a-z]+)', side/g)].map((match) => match[1]);
  const ids = new Set([...chapters, ...[...html.matchAll(/ id="([^"]+)"/g)].map((match) => match[1])]);
  for (const [, target] of html.matchAll(/href="#([^"]+)"/g)) assert(ids.has(target), target);
});
