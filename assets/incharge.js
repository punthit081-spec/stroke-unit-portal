// กระดาน order ของ Incharge (order.html) ส่วนฟอร์มอยู่ใน incharge-form.js
const {
  esc, SHIFT_LABELS, classifyDtx, splitDtx, isDtx, byBed, taskState,
  lateText, timesOf, isFinished, orderFlags, currentScope, previousScope, sameScope, scopeLabel
} = ShiftTasks;

const $ = (id) => document.getElementById(id);
const timeLabel = (time) => (time === 'done' ? 'ไม่ระบุเวลา' : time);

/* ---------- ติดต่อเซิร์ฟเวอร์ ---------- */

// ข้อความจากการโหลดหายเองเมื่อโหลดครั้งถัดไปสำเร็จ ข้อความจากคำสั่งอยู่จนกว่าคำสั่งถัดไปจะสำเร็จ
let noticeFromLoad = false;
function showNotice(message, { withLogin = false, fromLoad = false } = {}) {
  // โหลดไม่สำเร็จต้องไม่ทับข้อความว่าคำสั่งยังไม่ถูกบันทึก
  if (fromLoad && !noticeFromLoad && !$('notice').hidden) return;
  noticeFromLoad = fromLoad;
  $('notice').textContent = message;
  if (withLogin) {
    const link = document.createElement('a');
    link.href = 'login.html';
    link.target = '_blank';
    link.textContent = 'เข้าสู่ระบบใหม่ (เปิดแท็บใหม่)';
    $('notice').append(' ', link);
  }
  $('notice').hidden = false;
}
function hideNotice() { $('notice').hidden = true; }

// ทุกคำสั่งผ่านที่นี่ ถ้าไม่สำเร็จต้อง throw เสมอ ห้ามเงียบ
async function api(url, method = 'GET', body) {
  let response;
  try {
    response = await fetch(url, {
      method, credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout?.(15000)
    });
  } catch {
    // คำขออาจไปถึงแล้วแต่คำตอบหาย จึงบอกไม่ได้ว่าบันทึกหรือยัง
    throw Object.assign(new Error('เชื่อมต่อเซิร์ฟเวอร์ไม่ได้'), { unknown: true });
  }
  const data = await response.json().catch(() => null);
  if (response.status === 401) throw Object.assign(new Error('เซสชันหมดอายุ'), { sessionExpired: true });
  if (!response.ok || !data) throw new Error(data?.message || 'ทำรายการไม่สำเร็จ กรุณาลองใหม่');
  return data;
}

const saveErrorText = (error) => (error.unknown
  ? 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ ไม่แน่ใจว่าบันทึกแล้วหรือยัง ตรวจในรายการก่อนกดซ้ำ'
  : `ยังไม่ถูกบันทึก: ${error.message}`);

/* ---------- ข้อมูลของเวร ---------- */

let scope = currentScope(new Date());   // เวรที่กำลังดู
let orders = null;                      // null = ยังโหลดเวรนี้ไม่เสร็จ
let previousOpen = 0;                   // จำนวนงานค้างของเวรก่อนหน้า, null = โหลดไม่สำเร็จ จึงไม่รู้
let previousPatients = [];              // จากเวรก่อนหน้า ไว้เลือกแทนการพิมพ์ชื่อใหม่
let filter = 'all';
let shown = '';
let loadCount = 0;
let pointerDown = false, renderWaiting = false;
const openFinished = new Set();

async function loadOrders() {
  const loading = scope;
  const thisLoad = ++loadCount;
  try {
    const data = await api(`/api/orders?date=${encodeURIComponent(loading.date)}&shift=${loading.shift}`);
    // เปลี่ยนเวรหรือสั่งโหลดใหม่ระหว่างรอ ให้ใช้ผลของครั้งล่าสุดเท่านั้น
    if (thisLoad !== loadCount) return;
    orders = data.orders;
  } catch (error) {
    if (thisLoad !== loadCount) return;
    if (error.sessionExpired) showNotice('เซสชันหมดอายุ รายการด้านล่างอาจไม่เป็นปัจจุบัน', { withLogin: true, fromLoad: true });
    else showNotice(`โหลดรายการไม่สำเร็จ ข้อมูลด้านล่างอาจไม่เป็นปัจจุบัน (${error.message})`, { fromLoad: true });
    return;
  }
  if (noticeFromLoad) hideNotice();
  $('updated').textContent = `อัปเดต ${new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })}`;
  render();
  if ($('formDialog').open) renderPatientChoices();
}

async function loadPreviousPatients() {
  const loading = scope;
  previousPatients = [];
  previousOpen = 0;
  try {
    const { date, shift } = previousScope(loading);
    const data = await api(`/api/orders?date=${date}&shift=${shift}`);
    if (!sameScope(loading, scope)) return;
    previousPatients = data.orders;
    previousOpen = data.orders.filter((order) => orderFlags(order, { date, shift }, new Date()).open).length;
    if ($('formDialog').open) renderPatientChoices();
  } catch (error) {
    // ชื่อผู้ป่วยพิมพ์เองได้ แต่ต้องบอกว่าไม่รู้เรื่องงานค้าง ไม่ให้เข้าใจว่าไม่มี
    if (sameScope(loading, scope)) previousOpen = null;
    console.error(error);
  }
  renderScopeHint(new Date());
}

function openScope(next, view = 'all') {
  scope = next;
  orders = null;
  filter = view;
  $('orderDate').value = scope.date;
  $('shift').value = scope.shift;
  render();
  loadOrders();
  loadPreviousPatients();
}

// ผู้ป่วยที่เคยมี order ในเวรนี้หรือเวรก่อน รายการของเวรนี้มาก่อนเสมอ
function knownPatients() {
  const patients = new Map();
  for (const { bed, patientName } of [...(orders || []), ...previousPatients]) {
    const key = JSON.stringify([bed, patientName]);
    if (!patients.has(key)) patients.set(key, { bed, patientName });
  }
  return [...patients.values()].sort((a, b) => byBed(a.bed, b.bed));
}

/* ---------- ตัวกรอง ---------- */

const dtxLevel = (order, time) => (isDtx(order) ? classifyDtx(splitDtx(order.completionNotes?.[time]).value) : '');

const FILTERS = [
  { key: 'all', label: 'ทั้งหมด' },
  { key: 'late', label: 'เลยเวลา', alert: true },
  { key: 'urgent', label: 'ด่วน ยังไม่เสร็จ', alert: true },
  { key: 'dtx', label: 'DTX ผิดปกติ', alert: true },
  { key: 'confirm', label: 'รอยืนยัน' },
  { key: 'open', label: 'ยังไม่เสร็จ' }
];
const matches = (key, order, now) => key === 'all' || orderFlags(order, scope, now)[key];

function renderFilters(now) {
  const focused = document.activeElement?.dataset?.filter;
  $('filters').innerHTML = FILTERS.map(({ key, label, alert }) => {
    const count = (orders || []).filter((order) => matches(key, order, now)).length;
    return `<button class="btn filter" type="button" data-filter="${key}" data-alert="${Boolean(alert && count)}" aria-pressed="${filter === key}">${label} <b>${count}</b></button>`;
  }).join('');
  if (focused) $('filters').querySelector(`[data-filter="${focused}"]`)?.focus();
}
$('filters').addEventListener('click', (event) => {
  const button = event.target.closest('[data-filter]');
  if (!button) return;
  filter = button.dataset.filter;
  render();
});

/* ---------- วาดกระดาน ---------- */

function renderTime(order, time, now) {
  const state = taskState(order, time, scope, now);
  const note = order.completionNotes?.[time] || '';
  const ml = order.ivMl?.[time];
  const level = dtxLevel(order, time);
  const { value, action } = isDtx(order) ? splitDtx(note) : { value: note, action: '' };
  const parts = [
    `<b class="clock">${esc(timeLabel(time))}</b>`,
    state === 'done' && '<span class="check" role="img" aria-label="ทำแล้ว">✓</span>',
    state === 'late' && lateText(time, scope, now),
    state === 'elsewhere' && 'เวรอื่น',
    value && `<span class="${isDtx(order) ? 'result' : ''}">${esc(value)}</span>`,
    level === 'low' && '<span class="badge badge-low">↓ ต่ำ</span>',
    level === 'high' && '<span class="badge badge-high">↑ สูง</span>',
    action && esc(action),
    ml && `${esc(ml)} ml`,
    (note || ml) && state !== 'done' && state !== 'cancelled' && '(ยังไม่ติ๊ก)'
  ];
  return `<li data-state="${state}">${parts.filter(Boolean).join(' ')}</li>`;
}

function renderActions(order) {
  const button = (action, label, style = '') => `<button class="btn ${style}" type="button" data-action="${action}" aria-label="${label} ${esc(order.orderType)} เตียง ${esc(order.bed)}">${label}</button>`;
  if (order.status === 'confirmed') return button('reopen', 'เปิดใหม่');
  if (order.status === 'cancelled') return order.isContinue ? '' : button('restore', 'เอากลับมา') + button('delete', 'ลบถาวร', 'btn-danger');
  return [
    !order.isContinue && order.status === 'done' && button('confirm', 'ยืนยัน', 'btn-primary'),
    button('edit', 'แก้ไข'),
    !order.isContinue && button('cancel', 'ยกเลิก'),
    order.isContinue && order.continueActive && button('stop', 'หยุด')
  ].filter(Boolean).join('');
}

function renderOrder(order, now) {
  const badges = [
    order.status === 'cancelled' && '<span class="badge">ยกเลิกแล้ว</span>',
    order.status === 'confirmed' && '<span class="badge badge-ok">ยืนยันแล้ว</span>',
    order.priority === 'urgent' && !isFinished(order) && '<span class="badge badge-urgent">ด่วน</span>',
    order.isContinue && '<span class="badge">ต่อเนื่อง</span>'
  ].filter(Boolean).join(' ');
  const note = order.note && order.note !== '-' ? `<p class="order-note">${esc(order.note)}</p>` : '';
  const stopped = order.isContinue && !order.continueActive && order.status !== 'cancelled' ? '<p class="order-stopped">หยุดแล้ว เวรถัดไปไม่ขึ้น</p>' : '';
  return `<div class="order" data-id="${esc(order.id)}" data-status="${esc(order.status)}">
    <div class="order-main">
      <div>${badges} <span class="order-name">${esc(order.orderType || '-')}</span></div>${note}${stopped}
      <ul class="times">${timesOf(order).map((time) => renderTime(order, time, now)).join('')}</ul>
    </div>
    <div class="order-actions">${renderActions(order)}</div></div>`;
}

function renderPatient(patient, sharedBeds, now) {
  const active = patient.orders.filter((order) => !isFinished(order));
  const finished = patient.orders.filter(isFinished);
  // ด่วนก่อน แล้ว order ปกติ แล้ว DTX
  active.sort((a, b) => (b.priority === 'urgent') - (a.priority === 'urgent') || isDtx(a) - isDtx(b));
  const key = JSON.stringify([patient.bed, patient.patientName]);
  return `<article class="patient" data-bed="${esc(patient.bed)}" data-name="${esc(patient.patientName)}">
    <header><h2><strong>เตียง ${esc(patient.bed)}</strong> <span>${esc(patient.patientName)}</span></h2>
      <button class="btn" type="button" data-action="add" aria-label="เพิ่ม order เตียง ${esc(patient.bed)}">+ order</button></header>
    ${sharedBeds.has(patient.bed) ? '<p class="bed-warning">เตียงนี้มีมากกว่า 1 ชื่อ ตรวจว่าพิมพ์ชื่อตรงกันหรือไม่</p>' : ''}
    ${active.map((order) => renderOrder(order, now)).join('')}
    ${finished.length ? `<details class="finished" data-key="${esc(key)}" ${openFinished.has(key) || !active.length ? 'open' : ''}>
      <summary>ยืนยันหรือยกเลิกแล้ว ${finished.length} รายการ</summary>${finished.map((order) => renderOrder(order, now)).join('')}</details>` : ''}
  </article>`;
}

function renderBoard(now) {
  if (!orders) return '<p class="empty">กำลังโหลด</p>';
  const names = new Map();
  for (const { bed, patientName } of orders) names.set(bed, (names.get(bed) || new Set()).add(patientName));
  const sharedBeds = new Set([...names].filter(([bed, list]) => bed !== '-' && list.size > 1).map(([bed]) => bed));

  const patients = new Map();
  for (const order of orders.filter((item) => matches(filter, item, now))) {
    const key = JSON.stringify([order.bed, order.patientName]);
    if (!patients.has(key)) patients.set(key, { bed: order.bed, patientName: order.patientName, orders: [] });
    patients.get(key).orders.push(order);
  }
  const html = [...patients.values()].sort((a, b) => byBed(a.bed, b.bed)).map((patient) => renderPatient(patient, sharedBeds, now)).join('');
  if (html) return html;
  return filter === 'all'
    ? '<div class="empty"><h2>ยังไม่มี order ในเวรนี้</h2><p>กด "รับ order" เพื่อเพิ่มรายการแรก</p></div>'
    : '<div class="empty"><h2>ไม่มีรายการในกลุ่มนี้</h2></div>';
}

function render() {
  // กำลังกดปุ่มอยู่ ถ้าวาดใหม่ตอนนี้การกดจะหาย
  if (pointerDown) { renderWaiting = true; return; }
  renderWaiting = false;
  const now = new Date();
  renderFilters(now);
  renderScopeHint(now);
  const html = renderBoard(now);
  if (html === shown) return;
  shown = html;
  const active = document.activeElement;
  const focused = $('board').contains(active) ? { id: active.closest('.order')?.dataset.id, action: active.dataset.action } : null;
  $('board').innerHTML = html;
  if (focused?.id) $('board').querySelector(`.order[data-id="${CSS.escape(focused.id)}"] [data-action="${focused.action}"]`)?.focus({ preventScroll: true });
}
document.addEventListener('pointerdown', () => { pointerDown = true; });
for (const type of ['pointerup', 'pointercancel']) {
  document.addEventListener(type, () => setTimeout(() => { pointerDown = false; if (renderWaiting) render(); }));
}
$('board').addEventListener('toggle', (event) => {
  const { key } = event.target.dataset;
  if (!key || !event.target.isConnected) return;
  if (event.target.open) openFinished.add(key); else openFinished.delete(key);
}, true);

// เปิดหน้าค้างข้ามเวรแล้วรับ order ต่อ order จะไปลงเวรเก่า จึงต้องบอกให้ชัด
function renderScopeHint(now) {
  const current = currentScope(now);
  $('scopeHint').hidden = sameScope(scope, current);
  $('scopeHintText').textContent = `กำลังดู${scopeLabel(scope)} แต่ตอนนี้เป็น${scopeLabel(current)}`;
  $('goCurrent').textContent = `ไปเวร${SHIFT_LABELS[current.shift]}ปัจจุบัน`;
  // งานค้างของเวรก่อน บอกเฉพาะตอนดูเวรปัจจุบัน
  $('carry').hidden = previousOpen === 0 || !sameScope(scope, current);
  $('carryText').textContent = previousOpen === null
    ? `โหลดข้อมูล${scopeLabel(previousScope(scope))} ไม่สำเร็จ จึงยังไม่รู้ว่ามีงานค้างหรือไม่`
    : `${scopeLabel(previousScope(scope))} มี ${previousOpen} รายการที่ยังไม่ได้ติ๊กว่าทำครบ`;
}
$('goCurrent').addEventListener('click', () => openScope(currentScope(new Date())));
$('goPrevious').addEventListener('click', () => openScope(previousScope(scope), 'open'));

/* ---------- กล่องถามและข้อความพร้อมเลิกทำ ---------- */

// คืนค่าของตัวเลือกที่กด หรือ null ถ้าปิดกล่อง
function choose(title, text, choices) {
  const dialog = $('chooseDialog');
  $('chooseTitle').textContent = title;
  $('chooseText').textContent = text;
  $('chooseOptions').innerHTML = choices.map(({ value, label, hint, style = '' }) =>
    `<button class="btn ${style}" value="${value}">${esc(label)}${hint ? `<small>${esc(hint)}</small>` : ''}</button>`).join('') +
    '<button class="btn" value="" autofocus>ไม่ทำ กลับไปก่อน</button>';
  dialog.returnValue = '';
  dialog.showModal();
  return new Promise((resolve) => { dialog.addEventListener('close', () => resolve(dialog.returnValue || null), { once: true }); });
}

let toastTimer;
function showToast(message, undo) {
  clearTimeout(toastTimer);
  $('toastText').textContent = message;
  $('toastUndo').hidden = !undo;
  $('toastUndo').onclick = () => { $('toast').hidden = true; undo(); };
  $('toast').hidden = false;
  toastTimer = setTimeout(() => { $('toast').hidden = true; }, 8000);
}

/* ---------- คำสั่งบน order ---------- */

async function run(url, method, body, message, undo) {
  try {
    await api(url, method, body);
  } catch (error) {
    if (error.sessionExpired) showNotice('เซสชันหมดอายุ รายการนี้ยังไม่ถูกบันทึก', { withLogin: true });
    else showNotice(saveErrorText(error));
    return;
  }
  hideNotice();
  showToast(message, undo);
  loadOrders();
}
function setStatus(order, status, message, undoStatus) {
  const url = `/api/orders/${order.id}/status`;
  const undo = undoStatus && (() => run(url, 'PATCH', { status: undoStatus }, 'เลิกทำแล้ว'));
  return run(url, 'PATCH', { status }, `${message} ${order.orderType} เตียง ${order.bed}`, undo);
}

const ACTIONS = {
  confirm: (order) => setStatus(order, 'confirmed', 'ยืนยันแล้ว', 'done'),
  reopen: (order) => setStatus(order, 'done', 'เปิดใหม่แล้ว'),
  cancel: (order) => setStatus(order, 'cancelled', 'ยกเลิกแล้ว', 'pending'),
  restore: (order) => setStatus(order, 'pending', 'เอากลับมาแล้ว'),
  edit: (order) => openEditForm(order),
  async stop(order) {
    const viewed = scope;
    const stop = await choose('หยุด order ต่อเนื่อง', `เตียง ${order.bed} ${order.patientName}: ${order.orderType}`, [
      { value: 'after_shift', label: 'หยุดหลังจบเวรนี้', hint: 'เวรนี้ยังต้องทำต่อ เวรถัดไปไม่ขึ้น' },
      { value: 'now', label: 'หยุดทันที', hint: 'Member จะเห็นว่ายกเลิกแล้ว', style: 'btn-danger' }
    ]);
    if (stop) run(`/api/orders/${order.id}/continue`, 'PATCH', { stop, ...viewed }, `หยุดแล้ว ${order.orderType} เตียง ${order.bed}`);
  },
  async delete(order) {
    const sure = await choose('ลบ order นี้ถาวร', `เตียง ${order.bed} ${order.patientName}: ${order.orderType} ผลที่บันทึกไว้จะหายด้วย และเอากลับมาไม่ได้`, [
      { value: 'yes', label: 'ลบถาวร', style: 'btn-danger' }
    ]);
    if (sure) run(`/api/orders/${order.id}`, 'DELETE', undefined, `ลบแล้ว ${order.orderType} เตียง ${order.bed}`);
  }
};
$('board').addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const { bed, name } = button.closest('.patient').dataset;
  if (button.dataset.action === 'add') { openCreateForm({ bed, patientName: name }); return; }
  const order = orders.find(({ id }) => id === button.closest('.order').dataset.id);
  if (order) ACTIONS[button.dataset.action](order);
});

/* ---------- ลิงก์ส่งทีม ---------- */

const SHARE_PAGES = [
  ['order-view.html', 'Member', 'รายการงานทั้งหมด ติ๊กและกรอกผลได้'],
  ['dtx-view.html', 'ผล DTX', 'สำหรับ PN ดูอย่างเดียว'],
  ['io-view.html', 'Intake IV', 'สำหรับ PN ดูอย่างเดียว']
];
const shareLinks = new Map();   // เวรเดิมใช้ลิงก์เดิม ไม่สร้างใหม่ทุกครั้งที่เปิด

$('shareButton').addEventListener('click', async () => {
  const viewed = scope;
  const key = `${viewed.date}|${viewed.shift}`;
  $('shareButton').disabled = true;
  try {
    if (!(shareLinks.get(key)?.expiresAt > Date.now())) shareLinks.set(key, await api('/api/orders/share', 'POST', viewed));
  } catch (error) {
    if (error.sessionExpired) showNotice('เซสชันหมดอายุ ยังไม่ได้สร้างลิงก์', { withLogin: true });
    else showNotice(`สร้างลิงก์ไม่สำเร็จ: ${error.message}`);
    return;
  } finally {
    $('shareButton').disabled = false;
  }
  const link = shareLinks.get(key);
  const until = new Date(link.expiresAt).toLocaleString('th-TH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  $('shareTitle').textContent = `ลิงก์ ${scopeLabel(viewed)}`;
  $('shareHint').textContent = `ใช้ได้ถึง ${until} คนที่มีลิงก์เห็นชื่อผู้ป่วยโดยไม่ต้องล็อกอิน ส่งให้เฉพาะคนในเวร`;
  $('shareList').innerHTML = SHARE_PAGES.map(([page, label, hint]) => {
    const url = esc(location.origin + link.shareUrl.replace('order-view.html', page));
    return `<div class="share-item"><div><strong>${label}</strong><small>${hint}</small></div>
      <input class="input" readonly value="${url}" aria-label="ลิงก์ ${label}">
      <button class="btn btn-primary" type="button" data-copy aria-label="คัดลอกลิงก์ ${label}">คัดลอก</button><a class="btn" href="${url}" target="_blank" aria-label="เปิดลิงก์ ${label}">เปิด</a></div>`;
  }).join('');
  $('shareDialog').showModal();
});
$('shareList').addEventListener('click', async (event) => {
  const button = event.target.closest('[data-copy]');
  if (!button) return;
  const input = button.parentElement.querySelector('input');
  input.select();
  try {
    await navigator.clipboard.writeText(input.value);
    button.textContent = 'คัดลอกแล้ว';
  } catch {
    button.textContent = document.execCommand('copy') ? 'คัดลอกแล้ว' : 'กด Ctrl+C';
  }
  setTimeout(() => { button.textContent = 'คัดลอก'; }, 2000);
});

/* ---------- เริ่มต้น ---------- */

$('orderDate').addEventListener('change', () => {
  if ($('orderDate').value) openScope({ date: $('orderDate').value, shift: scope.shift });
});
$('shift').addEventListener('change', () => openScope({ date: scope.date, shift: $('shift').value }));
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.addEventListener('click', (event) => { if (event.target.closest('[data-close]')) dialog.close(); });
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) loadOrders(); });
setInterval(loadOrders, 10000);

// ลิงก์ที่ระบุตัวกรองหรือเวรที่ต้องการดู ใช้ครั้งเดียว รีเฟรชแล้วกลับมาเวรปัจจุบัน
const asked = Object.fromEntries(new URLSearchParams(location.search));
history.replaceState(null, '', location.pathname);
const askedScope = /^\d{4}-\d{2}-\d{2}$/.test(asked.date) && Object.hasOwn(SHIFT_LABELS, asked.shift || '');
openScope(askedScope ? { date: asked.date, shift: asked.shift } : scope, FILTERS.some(({ key }) => key === asked.view) ? asked.view : 'all');
