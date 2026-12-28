// หน้างานของ Member (order-view.html)
const {
  SHIFT_LABELS, DTX_LOW, DTX_HIGH, classifyDtx, splitDtx, joinDtx, isDtx, byBed,
  buildSections, isOpen, sectionState, groupByPatient
} = ShiftTasks;

const token = new URLSearchParams(location.search).get('token') || '';
const el = Object.fromEntries(
  ['notice', 'title', 'updated', 'tools', 'bedButton', 'overdueButton', 'progress', 'bedPanel', 'bedList', 'list', 'status']
    .map((id) => [id, document.getElementById(id)]));

function esc(value) {
  return String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function showNotice(message) { el.notice.textContent = message; el.notice.hidden = false; }
function hideNotice() { el.notice.hidden = true; }
function timeLabel(time) { return time === 'done' ? 'ไม่ระบุเวลา' : time; }

let shiftData = null;         // ข้อมูลล่าสุดจากเซิร์ฟเวอร์
let sections = [];            // งานที่แสดงอยู่ (กรองเตียงแล้ว)
let shown = '';               // สิ่งที่วาดอยู่บนจอ ถ้าไม่เปลี่ยนก็ไม่ต้องวาดใหม่
let myBeds = new Set();       // ว่าง = ทุกเตียง
const sectionOpen = new Map();
const openNotes = new Set();

/* ---------- ค่าที่พิมพ์และการบันทึก ---------- */

const unsaved = new Map();    // ค่าที่ยังไม่ถึงเซิร์ฟเวอร์ ห้ามหายตอนรีเฟรช
const failed = new Set();
const sending = new Map();
let pendingSaves = 0;
let saveCount = 0;
let saveQueue = Promise.resolve();
let composing = false, pointerDown = false, renderWaiting = false, rendering = false;

const SAVED_VALUE = {
  note: (order, time) => order.completionNotes?.[time] || '',
  ml: (order, time) => order.ivMl?.[time] || ''
};
const keyOf = (kind, id, time) => JSON.stringify([kind, id, time]);
const findOrder = (id) => shiftData?.orders.find((order) => order.id === id);
const taskOf = (node) => node.closest('.task').dataset;
const isDone = (order, time) => (order.completedTimes || []).includes(time);
const currentValue = (kind, order, time) => unsaved.get(keyOf(kind, order.id, time)) ?? SAVED_VALUE[kind](order, time);

// ส่งทีละคำสั่งตามลำดับที่กด ค่าที่แก้ทีหลังจึงไม่โดนค่าเก่าทับ
function send(path, body) {
  pendingSaves++;
  saveCount++;
  const result = saveQueue.then(async () => {
    let response;
    try {
      response = await fetch(`/api/orders/shared/${encodeURIComponent(token)}/${path}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
        signal: AbortSignal.timeout?.(15000)
      });
    } catch {
      throw new Error('เชื่อมต่อเซิร์ฟเวอร์ไม่ได้');
    }
    const data = await response.json().catch(() => null);
    if (!response.ok || !data?.order) throw new Error(data?.message || 'เซิร์ฟเวอร์ตอบกลับไม่ถูกต้อง');
    const index = shiftData.orders.findIndex((order) => order.id === data.order.id);
    if (index < 0) return;
    const inSync = shown === signature();
    shiftData.orders[index] = data.order;
    // หน้าจอตรงกับข้อมูลอยู่แล้ว อัปเดตเฉพาะรายการนี้ ไม่วาดใหม่ทั้งหน้า
    if (inSync) {
      sections = visibleSections();
      shown = signature();
      updateTasks(data.order);
      updateClock();
    }
  });
  saveQueue = result.catch(() => {});
  return result.finally(() => { pendingSaves--; if (renderWaiting) render(); });
}

async function saveTick(box) {
  const { id, time } = taskOf(box);
  const done = box.checked;
  const noteKey = keyOf('note', id, time);
  const typed = done ? unsaved.get(noteKey)?.trim() : '';
  box.disabled = true;
  try {
    await send(`${id}/times/${encodeURIComponent(time)}/complete`, typed ? { done, note: typed } : { done });
    if (typed && unsaved.get(noteKey)?.trim() === typed) clearUnsaved(noteKey);
    if (failed.size === 0) hideNotice();
    el.status.textContent = done ? 'บันทึกว่าทำแล้ว' : 'เอาเครื่องหมายทำแล้วออก';
  } catch (error) {
    box.checked = !done;
    showNotice(`เตียง ${findOrder(id)?.bed} เวลา ${timeLabel(time)} ยังไม่ถูกบันทึก: ${error.message}`);
    load();
  }
  box.disabled = false;
}

function clearUnsaved(key) {
  unsaved.delete(key);
  failed.delete(key);
  document.querySelectorAll('.field').forEach(markField);
  if (failed.size === 0) hideNotice();
}

async function saveField(field) {
  const { kind } = field.dataset;
  const { id, time } = taskOf(field);
  const key = keyOf(kind, id, time);
  const value = unsaved.get(key);
  // ออกจากช่องแล้วกดปุ่มบันทึก จะเรียกซ้ำด้วยค่าเดียวกัน
  if (value === undefined || sending.get(key) === value) return;

  const order = findOrder(id);
  let error = '';
  if (kind === 'ml' && value.trim() && !/^\d+(\.\d+)?$/.test(value.trim())) {
    error = 'ช่อง ml ต้องเป็นตัวเลขเท่านั้น';
  } else {
    // กรอกค่า DTX แล้วถือว่าทำแล้ว ไม่ต้องติ๊กซ้ำ
    const completes = kind === 'note' && order && isDtx(order) && splitDtx(value).value.trim() !== '';
    const path = kind === 'ml' ? `${id}/iv-ml/${encodeURIComponent(time)}` : `${id}/times/${encodeURIComponent(time)}/${completes ? 'complete' : 'note'}`;
    sending.set(key, value);
    try {
      await send(path, completes ? { done: true, note: value.trim() } : { [kind]: value.trim() });
    } catch (sendError) {
      error = sendError.message;
    }
    if (sending.get(key) === value) sending.delete(key);
  }
  if (error) {
    failed.add(key);
    document.querySelectorAll('.field').forEach(markField);
    showNotice(`เตียง ${order?.bed} เวลา ${timeLabel(time)} ค่ายังไม่ถูกบันทึก: ${error}`);
    return;
  }
  el.status.textContent = 'บันทึกค่าแล้ว';
  // ระหว่างรออาจพิมพ์แก้ต่อ ให้ล้างเฉพาะเมื่อค่ายังเหมือนที่ส่งไป
  if (unsaved.get(key) === value) clearUnsaved(key);
}

function readField(field) {
  const value = field.querySelector('.input').value;
  const action = field.querySelector('[data-part=action]');
  return action ? joinDtx(value, action.value) : value;
}

function fieldChanged(field) {
  const { kind } = field.dataset;
  const { id, time } = taskOf(field);
  const key = keyOf(kind, id, time);
  const value = readField(field);
  failed.delete(key);
  // ถ้ากำลังส่งอยู่ ค่าในเครื่องอาจยังเก่า จึงเก็บไว้ส่งเสมอ
  if (pendingSaves === 0 && value === SAVED_VALUE[kind](findOrder(id), time)) unsaved.delete(key);
  else unsaved.set(key, value);
  markField(field);
}

function markField(field) {
  const { kind, dtx } = field.dataset;
  const { id, time } = taskOf(field);
  const key = keyOf(kind, id, time);
  field.classList.toggle('unsaved', unsaved.has(key));
  field.classList.toggle('failed', failed.has(key));
  if (!dtx) return;
  const input = field.querySelector('[data-part=value]');
  const { value } = input;
  const badge = field.querySelector('.level');
  // ยังพิมพ์ไม่จบ อย่าเพิ่งตัดสินว่าต่ำหรือสูง (พิมพ์ 168 จะผ่าน 1 และ 16 ก่อน)
  if (document.activeElement === input && unsaved.has(key)) { badge.hidden = true; return; }
  const level = classifyDtx(value);
  badge.hidden = level !== 'low' && level !== 'high';
  badge.className = `level badge badge-${level}`;
  badge.textContent = level === 'low' ? `↓ ต่ำกว่า ${DTX_LOW}` : `↑ สูงกว่า ${DTX_HIGH}`;
  field.querySelectorAll('.quick').forEach((button) => { button.hidden = value !== ''; });
  const action = field.querySelector('[data-part=action]');
  action.hidden = badge.hidden && !action.value && !openNotes.has(key);
  field.querySelector('.add-note').hidden = !action.hidden || value === '';
}

el.list.addEventListener('change', (event) => { if (event.target.type === 'checkbox') saveTick(event.target); });
el.list.addEventListener('input', (event) => { if (event.target.matches('.input')) fieldChanged(event.target.closest('.field')); });
el.list.addEventListener('focusout', (event) => {
  if (rendering || !event.target.matches('.input')) return;
  markField(event.target.closest('.field'));
  saveField(event.target.closest('.field'));
});
el.list.addEventListener('keydown', (event) => { if (event.key === 'Enter' && event.target.matches('.input')) event.target.blur(); });
el.list.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  const field = button?.closest('.field');
  if (!field) return;
  if (button.matches('.save')) saveField(field);
  if (button.matches('.quick')) {
    field.querySelector('.input').value = button.textContent;
    fieldChanged(field);
    saveField(field);
  }
  if (button.matches('.add-note')) {
    const { id, time } = taskOf(field);
    openNotes.add(keyOf('note', id, time));
    const input = field.querySelector('[data-part=action]') || field.querySelector('.input');
    input.hidden = false;
    button.hidden = true;
    input.focus();
  }
});
window.addEventListener('beforeunload', (event) => { if (unsaved.size || pendingSaves) event.preventDefault(); });

// ห้ามวาดใหม่ระหว่างพิมพ์ไทยค้างคำหรือกำลังกดนิ้วอยู่ ไม่งั้นคำหรือการกดจะหาย
el.list.addEventListener('compositionstart', () => { composing = true; });
el.list.addEventListener('compositionend', () => { composing = false; setTimeout(() => { if (renderWaiting) render(); }); });
document.addEventListener('pointerdown', () => { pointerDown = true; });
for (const type of ['pointerup', 'pointercancel']) {
  document.addEventListener(type, () => setTimeout(() => { pointerDown = false; if (renderWaiting) render(); }));
}

/* ---------- เตียงของฉัน ---------- */

const BEDS_PREFIX = 'member-beds:';
const bedsKey = () => `${BEDS_PREFIX}${shiftData.date}:${shiftData.shift}`;

// เบราว์เซอร์บางโหมดปิด localStorage หน้านี้ต้องใช้ได้ต่อแม้จำเตียงไม่ได้
function restoreBeds() {
  try {
    Object.keys(localStorage).filter((key) => key.startsWith(BEDS_PREFIX) && key !== bedsKey()).forEach((key) => localStorage.removeItem(key));
    myBeds = new Set(JSON.parse(localStorage.getItem(bedsKey()) || '[]'));
  } catch { myBeds = new Set(); }
}
function rememberBeds() {
  try { localStorage.setItem(bedsKey(), JSON.stringify([...myBeds])); } catch { /* ใช้ต่อได้โดยไม่จำ */ }
}

function allBeds() {
  return [...new Set(shiftData.orders.filter((order) => order.status !== 'confirmed').map((order) => order.bed))].sort(byBed);
}

function renderBeds() {
  const beds = allBeds();
  const chosen = beds.filter((bed) => myBeds.has(bed));
  el.bedButton.textContent = myBeds.size === 0 ? `ทุกเตียง (${beds.length})` : `เตียง ${chosen.join(', ') || [...myBeds].join(', ')}`;
  el.bedList.innerHTML = `<button class="btn" type="button" data-all aria-pressed="${myBeds.size === 0}">ทุกเตียง</button>` +
    beds.map((bed) => `<button class="btn" type="button" data-bed="${esc(bed)}" aria-pressed="${myBeds.has(bed)}">${esc(bed)}</button>`).join('');
}

el.bedButton.addEventListener('click', () => {
  el.bedPanel.hidden = !el.bedPanel.hidden;
  el.bedButton.setAttribute('aria-expanded', String(!el.bedPanel.hidden));
});
function chooseBeds(change) {
  change();
  rememberBeds();
  render();
}
el.bedList.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  const { bed } = button.dataset;
  chooseBeds(() => {
    if (bed === undefined) myBeds.clear();
    else if (!myBeds.delete(bed)) myBeds.add(bed);
  });
  [...el.bedList.children].find((item) => item.dataset.bed === bed)?.focus();
});

/* ---------- วาดหน้าจอ ---------- */

function visibleSections() {
  const orders = myBeds.size ? shiftData.orders.filter((order) => myBeds.has(order.bed)) : shiftData.orders;
  return buildSections(orders, shiftData);
}
function signature() { return JSON.stringify([shiftData.orders, [...myBeds]]); }

function renderNote(order, time, disabled) {
  const key = keyOf('note', order.id, time);
  const value = currentValue('note', order, time);
  const label = `${order.orderType} เตียง ${order.bed} เวลา ${timeLabel(time)}`;
  const save = '<button class="btn btn-primary save" type="button">บันทึก</button><span class="failed-text">ยังไม่บันทึก กดบันทึกอีกครั้ง</span>';
  if (isDtx(order)) {
    const dtx = splitDtx(value);
    return `<div class="field" data-kind="note" data-dtx="1">
      <input class="input value" data-part="value" inputmode="decimal" autocomplete="off" placeholder="ค่า DTX" aria-label="ค่า DTX ${esc(label)}" value="${esc(dtx.value)}" ${disabled}>
      <span class="unit">mg/dL</span>
      ${disabled ? '' : '<button class="btn quick" type="button" aria-label="เครื่องอ่านได้ LO">LO</button><button class="btn quick" type="button" aria-label="เครื่องอ่านได้ HI">HI</button>'}
      <span class="level badge" hidden></span>
      <input class="input wide" data-part="action" autocomplete="off" placeholder="การดูแลที่ให้ / หมายเหตุ" aria-label="การดูแลหรือหมายเหตุ ${esc(label)}" value="${esc(dtx.action)}" ${disabled} hidden>
      <button class="add-note" type="button" ${disabled ? 'disabled' : ''}>+ หมายเหตุ</button>
      ${save}</div>`;
  }
  const open = value || openNotes.has(key);
  if (disabled && !value) return '';
  return `<div class="field" data-kind="note">
    <input class="input wide" autocomplete="off" placeholder="ผล / หมายเหตุ" aria-label="ผลหรือหมายเหตุ ${esc(label)}" value="${esc(value)}" ${disabled} ${open ? '' : 'hidden'}>
    <button class="add-note" type="button" ${open ? 'hidden' : ''}>+ ผล / หมายเหตุ</button>
    ${save}</div>`;
}

function renderMl(order, time) {
  return `<div class="field" data-kind="ml">
    <input class="input value" inputmode="decimal" autocomplete="off" placeholder="ปริมาณ" aria-label="ปริมาณ IV ml ${esc(order.orderType)} เตียง ${esc(order.bed)} เวลา ${esc(timeLabel(time))}" value="${esc(currentValue('ml', order, time))}">
    <span class="unit">ml</span>
    <button class="btn btn-primary save" type="button">บันทึก</button><span class="failed-text">ยังไม่บันทึก กดบันทึกอีกครั้ง</span></div>`;
}

function renderTask({ order, time, kind }) {
  const cancelled = order.status === 'cancelled';
  const badges = [
    cancelled && '<span class="badge">ยกเลิกแล้ว ไม่ต้องทำ</span>',
    !cancelled && order.priority === 'urgent' && '<span class="badge badge-urgent">ด่วน</span>',
    (kind === 'outside' || (kind === 'untimed' && time !== 'done')) && `<span class="badge">${esc(time)}</span>`
  ].filter(Boolean).join(' ');
  const note = order.note && order.note !== '-' ? `<div class="task-note">${esc(order.note)}</div>` : '';
  return `<div class="task" data-id="${esc(order.id)}" data-time="${esc(time)}" data-done="${isDone(order, time)}" data-cancelled="${cancelled}">
    <label class="tick"><input type="checkbox" aria-label="ทำแล้ว ${esc(order.orderType)} เตียง ${esc(order.bed)} เวลา ${esc(timeLabel(time))}" ${isDone(order, time) ? 'checked' : ''} ${cancelled ? 'disabled' : ''}></label>
    <div class="task-body">
      <div>${badges} <span class="task-name">${esc(order.orderType || '-')}</span></div>
      ${note}
      ${order.isIv ? renderMl(order, time) : ''}
      ${renderNote(order, time, cancelled ? 'disabled' : '')}
    </div></div>`;
}

function renderSection(section) {
  if (!sectionOpen.has(section.key)) sectionOpen.set(section.key, section.tasks.some(isOpen));
  const patients = groupByPatient(section.tasks).map((patient) => `<article class="patient">
      <h3><strong>เตียง ${esc(patient.bed)}</strong><span>${esc(patient.patientName)}</span></h3>
      ${patient.tasks.map(renderTask).join('')}</article>`).join('');
  return `<details class="section" data-key="${esc(section.key)}" ${sectionOpen.get(section.key) ? 'open' : ''}>
    <summary><h2>${esc(section.label)}</h2><span class="state badge"></span></summary>
    ${section.kind === 'outside' ? '<p class="section-hint">เวลาเหล่านี้ไม่อยู่ในเวรนี้ ถ้าเป็น order ต่อเนื่อง จะไปขึ้นตามเวลาในเวรของมันเอง</p>' : ''}
    <div class="patients">${patients}</div></details>`;
}

function renderEmpty() {
  return myBeds.size
    ? '<div class="empty"><h2>เตียงที่เลือกไม่มีงานในเวรนี้</h2><p><button class="btn" type="button" id="showAll">ดูทุกเตียง</button></p></div>'
    : '<div class="empty"><h2>ยังไม่มีงานในเวรนี้</h2><p>รายการจะขึ้นเองเมื่อ Incharge เพิ่ม order</p></div>';
}
el.list.addEventListener('click', (event) => { if (event.target.id === 'showAll') chooseBeds(() => myBeds.clear()); });
el.list.addEventListener('toggle', (event) => {
  if (!rendering && event.target.isConnected && event.target.matches('.section')) sectionOpen.set(event.target.dataset.key, event.target.open);
}, true);

function render() {
  if (composing || pointerDown || pendingSaves > 0) { renderWaiting = true; return; }
  renderWaiting = false;
  if (signature() === shown) return;
  shown = signature();
  sections = visibleSections();

  // จำช่องที่กำลังพิมพ์ แล้วคืนโฟกัสกับตำแหน่งเคอร์เซอร์หลังวาดใหม่
  const active = document.activeElement;
  const focus = el.list.contains(active) && active.matches('.input')
    ? { ...taskOf(active), kind: active.closest('.field').dataset.kind, part: active.dataset.part, start: active.selectionStart, end: active.selectionEnd } : null;

  rendering = true;
  el.list.innerHTML = sections.map(renderSection).join('') || renderEmpty();
  document.querySelectorAll('.field').forEach(markField);
  if (focus) {
    const next = [...el.list.querySelectorAll('.input')].find((input) => {
      const { id, time } = taskOf(input);
      return id === focus.id && time === focus.time && input.closest('.field').dataset.kind === focus.kind && input.dataset.part === focus.part;
    });
    if (next && !next.disabled) { next.focus({ preventScroll: true }); next.setSelectionRange(focus.start, focus.end); }
  }
  rendering = false;
  renderBeds();
  updateClock();
}

function updateTasks(order) {
  for (const task of el.list.querySelectorAll('.task')) {
    if (task.dataset.id !== order.id) continue;
    const done = isDone(order, task.dataset.time);
    task.dataset.done = done;
    task.querySelector('.tick input').checked = done;
  }
}

// ส่วนที่เปลี่ยนตามเวลา อัปเดตโดยไม่วาดรายการใหม่
function updateClock() {
  if (!shiftData) return;
  const now = new Date();
  let overdue = 0, remaining = 0, total = 0;
  for (const section of sections) {
    const state = sectionState(section, shiftData, now);
    const badge = [...el.list.children].find((node) => node.dataset.key === section.key)?.querySelector('.state');
    if (badge) { badge.textContent = state.text; badge.dataset.tone = state.tone; }
    if (state.overdue) overdue += state.remaining;
    remaining += state.remaining;
    total += section.tasks.filter((task) => isOpen(task) || (task.order.status !== 'cancelled' && isDone(task.order, task.time))).length;
  }
  el.overdueButton.hidden = overdue === 0;
  el.overdueButton.textContent = `เลยเวลา ${overdue}`;
  el.progress.textContent = total ? `ทำแล้ว ${total - remaining}/${total}` : '';
}
el.overdueButton.addEventListener('click', () => {
  const now = new Date();
  const first = sections.find((section) => sectionState(section, shiftData, now).overdue);
  const node = [...el.list.children].find((item) => item.dataset.key === first?.key);
  if (!node) return;
  node.open = true;
  node.style.scrollMarginTop = `${document.querySelector('.bar').offsetHeight + 8}px`;
  node.scrollIntoView();
  node.querySelector('summary').focus({ preventScroll: true });
});

/* ---------- โหลดข้อมูล ---------- */

let loadFailed = false;
let expired = false;

async function load() {
  if (expired) return;
  const savesBefore = saveCount;
  let response, data;
  try {
    response = await fetch(`/api/orders/shared/${encodeURIComponent(token)}`, { signal: AbortSignal.timeout?.(15000) });
    data = await response.json();
    if (!response.ok && response.status !== 401) throw new Error(data.message);
  } catch (error) {
    console.error(error);
    loadFailed = true;
    showNotice(shiftData ? 'โหลดข้อมูลใหม่ไม่ได้ รายการด้านล่างอาจไม่เป็นปัจจุบัน' : 'โหลดข้อมูลไม่สำเร็จ กำลังลองใหม่');
    return;
  }
  if (response.status === 401) {
    // ถ้ายังมีค่าที่ไม่ได้บันทึก อย่าเพิ่งล้างหน้าจอ
    if (unsaved.size) { showNotice('ลิงก์หมดอายุแล้ว ค่าที่ยังไม่บันทึกไม่ถูกส่ง กรุณาแจ้ง Incharge'); return; }
    expired = true;
    document.body.innerHTML = '<main class="wrap empty"><h2>ลิงก์หมดอายุหรือไม่ถูกต้อง</h2><p>ขอลิงก์ของเวรนี้จาก Incharge</p></main>';
    return;
  }
  if (loadFailed) { loadFailed = false; if (failed.size === 0) hideNotice(); }
  // มีการบันทึกระหว่างรอ คำตอบนี้อาจเก่ากว่าที่เห็นอยู่ ให้รอรอบถัดไป
  if (pendingSaves > 0 || savesBefore !== saveCount) return;

  const isFirst = !shiftData;
  shiftData = data;
  if (isFirst) {
    restoreBeds();
    const date = new Date(`${data.date}T00:00:00`).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' });
    el.title.textContent = `เวร${SHIFT_LABELS[data.shift]} ${date}`;
    el.tools.hidden = false;
  }
  el.updated.textContent = `อัปเดต ${new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })}`;
  render();
  updateClock();
}

load();
setInterval(load, 10000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) load(); });
