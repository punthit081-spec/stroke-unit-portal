// หน้าแรก: ภาพรวมของเวรปัจจุบัน (index.html)
const { esc, splitDtx, classifyDtx, currentScope, previousScope, sameScope, scopeLabel, orderFlags, shiftSummary, shiftTimeline, lateText } = ShiftTasks;

const $ = (id) => document.getElementById(id);
let shownScope = null;
let previousOpen = null;   // จำนวนงานค้างของเวรก่อน, null = ยังไม่รู้
let shown = '';

async function fetchOrders({ date, shift }) {
  let response;
  try {
    response = await fetch(`/api/orders?date=${date}&shift=${shift}`, { credentials: 'same-origin', signal: AbortSignal.timeout?.(15000) });
  } catch {
    throw new Error('เชื่อมต่อเซิร์ฟเวอร์ไม่ได้');
  }
  if (response.status === 401) { location.href = 'login.html'; throw new Error('เซสชันหมดอายุ'); }
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error(data?.message || 'เซิร์ฟเวอร์ไม่ตอบข้อมูล');
  return data.orders;
}

/* ---------- วาดหน้า ---------- */

const TILES = [
  { key: 'late', label: 'เลยเวลา', alert: true },
  { key: 'urgent', label: 'ด่วน ยังไม่เสร็จ', alert: true },
  { key: 'dtx', label: 'DTX ผิดปกติ', alert: true },
  { key: 'confirm', label: 'รอยืนยัน' }
];

function renderItem({ order, time, state, urgent }, scope, now) {
  const { value, action } = splitDtx(order.completionNotes?.[time]);
  const level = state === 'done' ? classifyDtx(value) : '';
  const parts = [
    urgent && '<span class="badge badge-urgent">ด่วน</span>',
    `<b>${esc(order.orderType || '-')}</b>`,
    time === 'done' ? 'ไม่ระบุเวลา' : esc(time),
    state === 'late' && `<span class="late">${lateText(time, scope, now)}</span>`,
    level && `<b>${esc(value)}</b>`,
    level === 'low' && '<span class="badge badge-low">↓ ต่ำ</span>',
    level === 'high' && '<span class="badge badge-high">↑ สูง</span>',
    level && action && esc(action)
  ];
  return `<li>${parts.filter(Boolean).join(' ')}</li>`;
}

function renderPatients(patients, scope, now, emptyText) {
  if (!patients.length) return `<p class="empty">${emptyText}</p>`;
  return `<ul class="patients">${patients.map(({ bed, patientName, items }) => `<li>
    <h3><strong>เตียง ${esc(bed)}</strong> ${esc(patientName)}</h3>
    <ul>${items.map((item) => renderItem(item, scope, now)).join('')}</ul></li>`).join('')}</ul>`;
}

// ตัวเลขในคำอธิบายบอกข้อมูลเดียวกับจุด โปรแกรมอ่านหน้าจอจึงข้ามจุดไปได้
function renderTimeline(orders, scope, now, done, total) {
  const timeline = shiftTimeline(orders, scope, now);
  const dots = (states) => states.map((state) => `<i class="dot" data-state="${state}"></i>`).join('');
  const percent = (value) => `${(value * 100).toFixed(2)}%`;
  return `<figure class="timeline"><div class="plot" aria-hidden="true">
      ${timeline.untimed.length ? `<div class="untimed"><div class="slots">${dots(timeline.untimed)}</div><p>ไม่มีเวลา</p></div>` : ''}
      <div class="axis"><div class="slots">${timeline.slots.map(({ at, time, states }) => `<div class="slot" style="left:${percent(at)}" title="${time} มี ${states.length} งาน">${dots(states)}</div>`).join('')}</div>
        <div class="hours">${timeline.hours.map((hour, i) => `<span style="left:${percent(i / 8)}">${String(hour).padStart(2, '0')}</span>`).join('')}</div>
        ${timeline.now === null ? '' : `<div class="now" data-flip="${timeline.now > .8}" style="left:${percent(timeline.now)}"><span>ตอนนี้</span></div>`}</div>
    </div>
    <figcaption><b>ทำแล้ว ${done} จาก ${total} งานของเวรนี้</b>
      <span class="key"><i class="dot" data-state="done"></i>ทำแล้ว</span><span class="key"><i class="dot" data-state="late"></i>เลยเวลา</span>
      <span class="key"><i class="dot" data-state="due"></i>ใน 1 ชั่วโมง</span><span class="key"><i class="dot"></i>ยังไม่ถึงเวลา</span></figcaption></figure>`;
}

function render(orders, scope, now) {
  const { counts, done, total, attention, next } = shiftSummary(orders, scope, now);
  const previous = previousScope(scope);
  const html = `
    ${previousOpen === null ? `<p class="carry">โหลดข้อมูล${scopeLabel(previous)} ไม่สำเร็จ จึงยังไม่รู้ว่ามีงานค้างหรือไม่</p>` : ''}
    ${previousOpen ? `<p class="carry">${scopeLabel(previous)} มี ${previousOpen} รายการที่ยังไม่ได้ติ๊กว่าทำครบ
      <a href="order.html?date=${previous.date}&amp;shift=${previous.shift}&amp;view=open">ดูรายการ</a></p>` : ''}
    ${renderTimeline(orders, scope, now, done, total)}
    <ul class="tiles">${TILES.map(({ key, label, alert }) => `<li><a href="order.html?view=${key}" data-alert="${Boolean(alert && counts[key])}">
      <strong>${counts[key]}</strong> ${label}</a></li>`).join('')}</ul>
    <div class="columns">
      <section aria-labelledby="attentionTitle"><h2 id="attentionTitle">ต้องดูก่อน</h2>
        ${renderPatients(attention, scope, now, 'ไม่มีงานด่วน งานเลยเวลา หรือ DTX ผิดปกติ')}</section>
      <section aria-labelledby="nextTitle"><h2 id="nextTitle">งานอื่นที่ต้องทำใน 1 ชั่วโมงนี้</h2>
        ${renderPatients(next, scope, now, 'ไม่มีงานอื่นใน 1 ชั่วโมงนี้')}</section>
    </div>`;
  if (html === shown) return;
  shown = html;
  const focused = $('overview').contains(document.activeElement) ? document.activeElement.getAttribute('href') : null;
  $('overview').innerHTML = html;
  if (focused) $('overview').querySelector(`a[href="${CSS.escape(focused)}"]`)?.focus({ preventScroll: true });
}

/* ---------- โหลดข้อมูล ---------- */

async function loadPrevious(scope) {
  try {
    const previous = previousScope(scope);
    const orders = await fetchOrders(previous);
    previousOpen = orders.filter((order) => orderFlags(order, previous, new Date()).open).length;
  } catch (error) {
    // คงเป็น null หน้าจอจะบอกว่าไม่รู้ ต้องไม่ทำให้เข้าใจว่าไม่มีงานค้าง
    previousOpen = null;
    console.error(error);
  }
}

let loadCount = 0;
async function load() {
  const thisLoad = ++loadCount;
  const now = new Date();
  const scope = currentScope(now);
  if (!shownScope || !sameScope(shownScope, scope)) {
    shownScope = scope;
    previousOpen = null;
    shown = '';
    $('title').textContent = scopeLabel(scope);
    $('overview').innerHTML = '<p class="empty">กำลังโหลด</p>';
  }
  try {
    const [orders] = await Promise.all([fetchOrders(scope), loadPrevious(scope)]);
    if (thisLoad !== loadCount) return;
    render(orders, scope, now);
    $('updated').textContent = `อัปเดต ${now.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })}`;
    $('notice').hidden = true;
  } catch (error) {
    if (thisLoad !== loadCount) return;
    $('notice').textContent = `โหลดข้อมูลเวรไม่สำเร็จ ตัวเลขด้านล่างอาจไม่เป็นปัจจุบัน (${error.message})`;
    $('notice').hidden = false;
  }
}

document.addEventListener('visibilitychange', () => { if (!document.hidden) load(); });
setInterval(() => { if (!document.hidden) load(); }, 30000);
load();
