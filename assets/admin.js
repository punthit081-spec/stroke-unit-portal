// หน้า admin: ผู้ใช้ เครื่องที่ล็อกอินอยู่ ลิงก์ทีม รายการ order ประจำ และเหตุการณ์
const $ = (id) => document.getElementById(id);
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const ROLE_LABELS = { admin: 'ผู้ดูแลระบบ', nurse: 'พยาบาล' };
const SHIFT_LABELS = { morning: 'เช้า', afternoon: 'บ่าย', night: 'ดึก' };
const EVENT_LABELS = {
  'login': 'เข้าสู่ระบบ', 'login-failed': 'ใส่ชื่อหรือรหัสผิด', 'user-created': 'สร้างบัญชี', 'user-role': 'เปลี่ยนสิทธิ์',
  'user-enabled': 'เปิดบัญชี', 'user-disabled': 'ปิดบัญชี', 'user-password': 'ตั้งรหัสใหม่ให้', 'password-changed': 'เปลี่ยนรหัสของตัวเอง',
  'session-ended': 'ให้ออกจากระบบ', 'share-closed': 'ปิดลิงก์ทีม'
};

/* ---------- ติดต่อเซิร์ฟเวอร์ ---------- */

async function api(url, method = 'GET', body) {
  let response;
  try {
    response = await fetch(url, {
      method, credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout?.(20000)
    });
  } catch {
    throw new Error(method === 'GET' ? 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้' : 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ ไม่แน่ใจว่าสำเร็จหรือยัง ตรวจในรายการก่อนกดซ้ำ');
  }
  if (response.status === 401) { location.href = 'login.html'; throw new Error('เซสชันหมดอายุ'); }
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error(data?.message || 'ทำรายการไม่สำเร็จ กรุณาลองใหม่');
  return data;
}

let toastTimer;
function toast(message) {
  $('toast').textContent = message;
  $('toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('toast').hidden = true; }, 5000);
}
function showError(error) { $('notice').textContent = error.message; $('notice').hidden = false; }

const dateTime = (value) => new Date(value).toLocaleString('th-TH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
function ago(value) {
  const minutes = Math.floor((Date.now() - new Date(value)) / 60000);
  if (minutes < 1) return 'เมื่อสักครู่';
  if (minutes < 60) return `${minutes} นาทีที่แล้ว`;
  return minutes < 1440 ? `${Math.floor(minutes / 60)} ชม.ที่แล้ว` : dateTime(value);
}

/* ---------- กล่องโต้ตอบ ---------- */

function openDialog(title, html, onSubmit) {
  $('dialog').innerHTML = `<h2 id="dialogTitle">${esc(title)}</h2><form class="stack" autocomplete="off"><p class="form-error" role="alert" hidden></p>${html}</form>`;
  const form = $('dialog').querySelector('form'), error = form.querySelector('.form-error');
  form.addEventListener('click', (event) => { if (event.target.closest('[data-close]')) $('dialog').close(); });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = form.querySelector('[data-submit]');
    if (button.disabled) return;
    button.disabled = true;
    error.hidden = true;
    try {
      await onSubmit(Object.fromEntries(new FormData(form)));
    } catch (problem) {
      error.textContent = problem.message;
      error.hidden = false;
      error.scrollIntoView({ block: 'nearest' });
    } finally {
      button.disabled = false;
    }
  });
  if ($('dialog').open) form.querySelector('[data-submit]').focus();
  else $('dialog').showModal();
  return form;
}

function confirmDialog(title, text, action, run) {
  openDialog(title, `<p style="margin:0">${esc(text)}</p>
    <div class="row-actions"><button class="btn btn-danger" data-submit>${esc(action)}</button><button class="btn" type="button" data-close>ยกเลิก</button></div>`,
  async () => { await run(); $('dialog').close(); });
}

// ไม่มี 0 O 1 l I เพราะต้องอ่านและพิมพ์ตามได้ ทิ้งค่าที่เกิน limit ทุกตัวจึงมีโอกาสออกเท่ากัน
function randomPassword() {
  const letters = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const limit = 256 - (256 % letters.length);
  let text = '';
  while (text.length < 12) {
    for (const byte of crypto.getRandomValues(new Uint8Array(24))) if (byte < limit && text.length < 12) text += letters[byte % letters.length];
  }
  return text.match(/.{4}/g).join('-');
}

const passwordField = `<label>รหัสผ่าน
    <span class="password-row"><input class="input" name="password" value="" minlength="10" spellcheck="false" autocapitalize="off" autocomplete="off" required><button class="btn" type="button" data-random>สุ่มใหม่</button></span>
  </label>
  <p class="hint">สุ่มให้แล้ว หรือพิมพ์เองอย่างน้อย 10 ตัว</p>`;
function fillPassword(form) {
  form.elements.password.value = randomPassword();
  form.querySelector('[data-random]').addEventListener('click', () => { form.elements.password.value = randomPassword(); });
}

// แสดงครั้งเดียว เซิร์ฟเวอร์เก็บเฉพาะ hash จึงเรียกดูย้อนหลังไม่ได้
function showCredentials(title, username, password) {
  const address = `${location.origin}/`;
  const form = openDialog(title, `<p style="margin:0">รหัสนี้แสดงครั้งเดียว คัดลอกส่งให้เจ้าของบัญชีโดยตรง แล้วให้เปลี่ยนรหัสเองหลังเข้าระบบ</p>
    <dl class="credentials"><dt>เว็บ</dt><dd>${esc(address)}</dd><dt>ชื่อผู้ใช้</dt><dd>${esc(username)}</dd><dt>รหัสผ่าน</dt><dd>${esc(password)}</dd></dl>
    <div class="row-actions"><button class="btn btn-primary" data-submit>คัดลอกทั้งหมด</button><button class="btn" type="button" data-close>เสร็จแล้ว</button></div>`,
  async () => {
    const button = form.querySelector('[data-submit]');
    try {
      await navigator.clipboard.writeText(`เว็บ: ${address}\nชื่อผู้ใช้: ${username}\nรหัสผ่าน: ${password}`);
      button.textContent = 'คัดลอกแล้ว';
    } catch {
      throw new Error('คัดลอกอัตโนมัติไม่ได้ แตะที่รหัสผ่านเพื่อเลือก แล้วคัดลอกเอง');
    }
  });
}

/* ---------- ผู้ใช้ ---------- */

const roleField = (selected) => `<fieldset><legend>สิทธิ์</legend>
  <label class="choice"><input type="radio" name="role" value="nurse" ${selected === 'nurse' ? 'checked' : ''}>${ROLE_LABELS.nurse}<small>รับ order แก้ไข ยืนยัน และส่งลิงก์ให้ทีม</small></label>
  <label class="choice"><input type="radio" name="role" value="admin" ${selected === 'admin' ? 'checked' : ''}>${ROLE_LABELS.admin}<small>ทำได้เหมือนพยาบาล และจัดการบัญชีในหน้านี้ได้</small></label></fieldset>`;

function createUser() {
  const form = openDialog('สร้างบัญชีใหม่', `
    <label>ชื่อผู้ใช้<input class="input" name="username" minlength="3" maxlength="32" autocapitalize="off" spellcheck="false" placeholder="เช่น somchai.k" required></label>
    <p class="hint">ใช้ a-z, 0-9, จุด หรือขีด แยกบัญชีคนละชื่อ จะได้รู้ว่าใครรับ order</p>
    ${roleField('nurse')}${passwordField}
    <div class="row-actions"><button class="btn btn-primary" data-submit>สร้างบัญชี</button><button class="btn" type="button" data-close>ยกเลิก</button></div>`,
  async ({ username, role, password }) => {
    const { user } = await api('/api/admin/users', 'POST', { username, role, password });
    showCredentials(`สร้างบัญชี ${user.username} แล้ว`, user.username, password);
    refresh();
  });
  fillPassword(form);
}

const userActions = {
  password(user) {
    const form = openDialog(`ตั้งรหัสใหม่ให้ ${user.username}`, `${passwordField}
      <p class="hint">รหัสเดิมใช้ไม่ได้ทันที และเครื่องที่เปิดบัญชีนี้ค้างไว้จะออกจากระบบ</p>
      <div class="row-actions"><button class="btn btn-primary" data-submit>ตั้งรหัสใหม่</button><button class="btn" type="button" data-close>ยกเลิก</button></div>`,
    async ({ password }) => {
      await api(`/api/admin/users/${user.id}`, 'PATCH', { password });
      showCredentials(`ตั้งรหัสใหม่ให้ ${user.username} แล้ว`, user.username, password);
      refresh();
    });
    fillPassword(form);
  },
  role(user) {
    openDialog(`เปลี่ยนสิทธิ์ของ ${user.username}`, `${roleField(user.role)}
      <div class="row-actions"><button class="btn btn-primary" data-submit>บันทึกสิทธิ์</button><button class="btn" type="button" data-close>ยกเลิก</button></div>`,
    async ({ role }) => {
      if (role !== user.role) {
        await api(`/api/admin/users/${user.id}`, 'PATCH', { role });
        toast(`${user.username} เป็น${ROLE_LABELS[role]}แล้ว ต้องเข้าระบบใหม่`);
        refresh();
      }
      $('dialog').close();
    });
  },
  disable(user) {
    confirmDialog(`ปิดบัญชี ${user.username}?`, 'บัญชีนี้จะเข้าระบบไม่ได้ และออกจากทุกเครื่องทันที ข้อมูล order ที่เคยบันทึกยังอยู่ เปิดบัญชีคืนได้ทุกเมื่อ', 'ปิดบัญชี', async () => {
      await api(`/api/admin/users/${user.id}`, 'PATCH', { active: false });
      toast(`ปิดบัญชี ${user.username} แล้ว`);
      refresh();
    });
  },
  async enable(user) {
    await api(`/api/admin/users/${user.id}`, 'PATCH', { active: true });
    toast(`เปิดบัญชี ${user.username} แล้ว ใช้รหัสเดิมได้`);
    refresh();
  }
};

function renderUsers({ users, me }) {
  const row = (user, index) => {
    const mine = user.username === me;
    const buttons = [
      ['password', 'ตั้งรหัสใหม่'],
      !mine && user.active && ['role', 'เปลี่ยนสิทธิ์'],
      !mine && (user.active ? ['disable', 'ปิดบัญชี'] : ['enable', 'เปิดบัญชี'])
    ].filter(Boolean);
    const note = user.source === 'environment' ? 'บัญชีสำรองของเซิร์ฟเวอร์ แก้ได้ใน Render เท่านั้น'
      : user.shadowed ? 'ใช้เข้าระบบไม่ได้ เพราะชื่อซ้ำกับบัญชีสำรองของเซิร์ฟเวอร์'
        : `สร้างเมื่อ ${new Date(user.createdAt).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' })}`;
    return `<tr data-off="${!user.active}">
      <td><strong>${esc(user.username)}</strong>${mine ? ' (คุณ)' : ''}<small>${note}</small></td>
      <td>${esc(ROLE_LABELS[user.role] || user.role)}</td>
      <td><span class="state" data-on="${user.online}">${!user.active ? 'ปิดอยู่' : user.online ? 'กำลังใช้งาน' : 'ไม่ได้ใช้งาน'}</span></td>
      <td>${user.source === 'environment' ? '' : `<div class="row-actions">${buttons.map(([action, label]) => `<button class="btn" type="button" data-user="${index}" data-action="${action}" aria-label="${label} ${esc(user.username)}">${label}</button>`).join('')}</div>`}</td></tr>`;
  };
  return `<table><thead><tr><th>ชื่อผู้ใช้</th><th>สิทธิ์</th><th>ตอนนี้</th><th><span class="sr-only">จัดการ</span></th></tr></thead><tbody>${users.map(row).join('')}</tbody></table>`;
}

/* ---------- ส่วนอื่น ---------- */

function renderSessions({ sessions }) {
  return `<table><thead><tr><th>ผู้ใช้</th><th>เครื่อง</th><th>ใช้ล่าสุด</th><th><span class="sr-only">จัดการ</span></th></tr></thead><tbody>${sessions.map((session, index) => `<tr>
    <td><strong>${esc(session.username)}</strong><small>${esc(ROLE_LABELS[session.role])}</small></td>
    <td>${esc(session.device)}<small>เข้าเมื่อ ${dateTime(session.startedAt)}</small></td>
    <td data-label="ใช้ล่าสุด">${ago(session.lastSeenAt)}</td>
    <td>${session.current ? 'เครื่องนี้' : `<div class="row-actions"><button class="btn" type="button" data-session="${index}" aria-label="ให้ ${esc(session.username)} ที่ ${esc(session.device)} ออกจากระบบ">ให้ออกจากระบบ</button></div>`}</td></tr>`).join('')}</tbody></table>`;
}

const shareName = (share) => `เวร${SHIFT_LABELS[share.shift] || share.shift} ${new Date(`${share.date}T00:00`).toLocaleDateString('th-TH', { day: 'numeric', month: 'short' })}`;
function renderShares({ shares }) {
  if (!shares.length) return '<p class="empty">ตอนนี้ไม่มีลิงก์ที่เปิดอยู่</p>';
  return `<table><thead><tr><th>ลิงก์ของ</th><th>สร้างโดย</th><th>หมดอายุ</th><th><span class="sr-only">จัดการ</span></th></tr></thead><tbody>${shares.map((share, index) => `<tr>
    <td><strong>${esc(shareName(share))}</strong></td><td data-label="สร้างโดย">${esc(share.createdBy)}</td><td data-label="หมดอายุ">${dateTime(share.expiresAt)}</td>
    <td><div class="row-actions"><button class="btn" type="button" data-share="${index}" aria-label="ปิดลิงก์ ${esc(shareName(share))} ที่หมดอายุ ${dateTime(share.expiresAt)}">ปิดลิงก์</button></div></td></tr>`).join('')}</tbody></table>`;
}

let search = '';
function renderTemplates({ templates }) {
  const word = search.trim().toLowerCase();
  const found = templates.map((template, index) => ({ template, index }))
    .filter(({ template }) => !word || `${template.name} ${template.sub || ''}`.toLowerCase().includes(word));
  if (!found.length) return `<p class="empty">${word ? `ไม่พบรายการที่มีคำว่า “${esc(search.trim())}”` : 'ยังไม่มีรายการประจำ'}</p>`;
  return `<table><thead><tr><th>รายการ</th><th>เวลา</th><th><span class="sr-only">จัดการ</span></th></tr></thead><tbody>${found.map(({ template, index }) => `<tr>
    <td><strong>${esc(template.name)}</strong>${template.sub ? `<small>${esc(template.sub)}</small>` : ''}</td><td>${esc(template.times) || '<span class="hint">ไม่กำหนดเวลา</span>'}</td>
    <td>${template.is_default ? '<span class="hint">รายการมาตรฐาน</span>' : `<div class="row-actions"><button class="btn" type="button" data-template="${index}" aria-label="ลบ ${esc(template.name)}">ลบ</button></div>`}</td></tr>`).join('')}</tbody></table>`;
}
function createTemplate() {
  openDialog('เพิ่มรายการประจำ', `<label>ชื่อรายการ<input class="input" name="name" required></label>
    <label>คำอธิบาย (ไม่บังคับ)<input class="input" name="sub"></label>
    <label>เวลา (ไม่บังคับ)<input class="input" name="times" placeholder="เช่น 10:00, 14:00"></label>
    <div class="row-actions"><button class="btn btn-primary" data-submit>เพิ่มรายการ</button><button class="btn" type="button" data-close>ยกเลิก</button></div>`,
  async (values) => {
    await api('/api/order-templates', 'POST', values);
    $('dialog').close();
    toast(`เพิ่ม ${values.name} แล้ว`);
    refresh();
  });
}

function renderEvents({ events, startedAt }) {
  if (!events.length) return '<p class="empty">ยังไม่มีเหตุการณ์</p>';
  return `<table><thead><tr><th>เวลา</th><th>เหตุการณ์</th><th>โดย</th></tr></thead><tbody>${events.map((event) => `<tr>
    <td>${dateTime(event.at)}</td><td><strong>${esc(EVENT_LABELS[event.type] || event.type)}</strong>${event.detail ? `<small>${esc(event.detail)}</small>` : ''}</td><td data-label="โดย">${esc(event.actor)}</td></tr>`).join('')}</tbody></table>
    <p class="hint" style="margin-top:12px">เก็บ 200 เหตุการณ์ล่าสุดตั้งแต่เซิร์ฟเวอร์เริ่มทำงานเมื่อ ${dateTime(startedAt)} และจะหายเมื่อเซิร์ฟเวอร์เริ่มใหม่</p>`;
}

const SECTIONS = {
  users: { label: 'ผู้ใช้', url: '/api/admin/users', list: 'users', render: renderUsers, action: ['สร้างบัญชี', createUser], hint: 'ให้แต่ละคนมีบัญชีของตัวเอง ถ้าใครย้ายออกให้ปิดบัญชี ไม่ต้องเปลี่ยนรหัสทั้งวอร์ด' },
  sessions: { label: 'เครื่องที่เข้าอยู่', url: '/api/admin/sessions', list: 'sessions', render: renderSessions, hint: 'ถ้ามีเครื่องที่ไม่รู้จัก ให้ออกจากระบบ แล้วตั้งรหัสใหม่ให้บัญชีนั้น' },
  shares: { label: 'ลิงก์ทีม', url: '/api/admin/shares', list: 'shares', render: renderShares, hint: 'ลิงก์ Member เปิดเห็นชื่อผู้ป่วยได้โดยไม่ต้องล็อกอิน ถ้าส่งผิดคนให้ปิดทันที' },
  templates: { label: 'รายการ order ประจำ', url: '/api/order-templates', list: 'templates', render: renderTemplates, action: ['เพิ่มรายการ', createTemplate], hint: 'รายการที่ขึ้นให้เลือกตอนรับ order' },
  events: { label: 'เหตุการณ์ล่าสุด', url: '/api/admin/events', list: 'events', render: renderEvents, hint: 'การเข้าระบบ การใส่รหัสผิด และสิ่งที่ admin ทำ' }
};

/* ---------- วาดหน้าและรับคำสั่ง ---------- */

const loaded = {};
let section = 'users';
let shown = '', shownContent = '';

function render() {
  const current = SECTIONS[section];
  $('sections').innerHTML = Object.entries(SECTIONS).map(([key, { label, list }]) => `<a href="#${key}" ${key === section ? 'aria-current="true"' : ''}>${label}
    ${loaded[key] && key !== 'events' ? `<span>${loaded[key][list].length}</span>` : ''}</a>`).join('');
  if (shown !== section) {
    shown = section;
    shownContent = '';
    $('panel').innerHTML = `<div class="panel-head"><div><h2>${current.label}</h2><p>${current.hint}</p></div>
      ${current.action ? `<button class="btn btn-primary" type="button" id="mainAction">${current.action[0]}</button>` : ''}
      ${section === 'templates' ? `<input class="input search" type="search" id="search" placeholder="ค้นหารายการ" aria-label="ค้นหารายการ" value="${esc(search)}">` : ''}</div><div id="content"></div>`;
    if (current.action) $('mainAction').addEventListener('click', current.action[1]);
    if (section === 'templates') $('search').addEventListener('input', () => { search = $('search').value; render(); });
  }
  const html = loaded[section] ? current.render(loaded[section]) : '<p class="empty">กำลังโหลด</p>';
  const focused = $('content').contains(document.activeElement) ? document.activeElement.getAttribute('aria-label') : null;
  if (html === shownContent) return;
  shownContent = html;
  $('content').innerHTML = html;
  if (focused) $('content').querySelector(`[aria-label="${CSS.escape(focused)}"]`)?.focus({ preventScroll: true });
}

// โหลดทุกส่วนพร้อมกัน ตัวเลขในเมนูจึงตรงกันเสมอ
async function refresh() {
  const failures = [];
  await Promise.all(Object.entries(SECTIONS).map(async ([key, { url }]) => {
    try { loaded[key] = await api(url); } catch (error) { failures.push(error); }
  }));
  if (failures.length) showError(new Error(`โหลดข้อมูลไม่ครบ ที่เห็นอาจไม่เป็นปัจจุบัน (${failures[0].message})`));
  else $('notice').hidden = true;
  render();
}

$('panel').addEventListener('click', async (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  const { user, action, session, share, template } = button.dataset;
  if (user !== undefined) {
    try { await userActions[action](loaded.users.users[user]); } catch (error) { showError(error); }
  } else if (session !== undefined) {
    const target = loaded.sessions.sessions[session];
    confirmDialog(`ให้ ${target.username} ออกจากระบบ?`, `เครื่อง ${target.device} ต้องใส่รหัสใหม่ งานที่กำลังพิมพ์ค้างในเครื่องนั้นอาจหาย`, 'ให้ออกจากระบบ', async () => {
      await api(`/api/admin/sessions/${target.id}`, 'DELETE');
      toast(`${target.username} ออกจากระบบแล้ว`);
      refresh();
    });
  } else if (share !== undefined) {
    const target = loaded.shares.shares[share];
    confirmDialog(`ปิดลิงก์ ${shareName(target)}?`, 'คนที่เปิดลิงก์นี้อยู่จะดูและติ๊กงานไม่ได้ ถ้ายังต้องใช้ ให้สร้างลิงก์ใหม่จากกระดาน order', 'ปิดลิงก์', async () => {
      await api(`/api/admin/shares/${target.id}`, 'DELETE');
      toast('ปิดลิงก์แล้ว');
      refresh();
    });
  } else if (template !== undefined) {
    const target = loaded.templates.templates[template];
    confirmDialog(`ลบ ${target.name}?`, 'รายการนี้จะไม่ขึ้นให้เลือกตอนรับ order อีก order ที่บันทึกไปแล้วไม่เปลี่ยน', 'ลบรายการ', async () => {
      await api(`/api/order-templates/${encodeURIComponent(target.id)}`, 'DELETE');
      toast(`ลบ ${target.name} แล้ว`);
      refresh();
    });
  }
});

function openFromHash() {
  const wanted = location.hash.slice(1);
  section = Object.hasOwn(SECTIONS, wanted) ? wanted : 'users';
  render();
}
window.addEventListener('hashchange', openFromHash);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
setInterval(() => { if (!document.hidden && !$('dialog').open) refresh(); }, 30000);
openFromHash();
refresh();
