// ฟอร์มรับ order ใหม่และแก้ไข order (order.html) ใช้ตัวแปรร่วมกับ incharge.js
const { normalizeTimes, timeWarnings, hoursOf } = ShiftTasks;

const form = $('orderForm');
const formDialog = $('formDialog');
const EMPTY_LINE = { orderType: '', times: '', note: '', isIv: false };
const emptyForm = (patient = {}) => ({ bed: '', patientName: '', ...patient, urgent: false, isContinue: false, note: '', lines: [EMPTY_LINE] });

let draft = emptyForm();      // order ใหม่ที่กรอกค้างไว้ ปิดฟอร์มแล้วเปิดใหม่ต้องยังอยู่
let editing = null;           // null = กำลังรับ order ใหม่
let formScope = scope;        // เวรตอนเปิดฟอร์ม
let acceptedWarnings = '';
let templates = [];

/* ---------- อ่านและเติมฟอร์ม ---------- */

const lineNodes = () => [...$('lines').children];
const field = (line, name) => line.querySelector(`[data-field=${name}]`);
const keptTimes = () => editing?.scheduleTimes || [];

function readForm() {
  return {
    bed: form.bed.value.trim(), patientName: form.patientName.value.trim(),
    urgent: form.urgent.checked, isContinue: form.isContinue.checked, note: form.note.value.trim(),
    lines: lineNodes().map((line) => ({
      orderType: field(line, 'orderType').value.trim(), times: field(line, 'times').value.trim(),
      note: field(line, 'note').value.trim(), isIv: field(line, 'isIv').checked
    }))
  };
}
const hasOrders = (state) => state.lines.some(({ orderType, times, note }) => orderType || times || note);

function fillForm(state) {
  for (const name of ['bed', 'patientName', 'note']) form[name].value = state[name];
  form.urgent.checked = state.urgent;
  form.isContinue.checked = state.isContinue;
  $('lines').innerHTML = '';
  state.lines.forEach(addLine);
  acceptedWarnings = '';
  $('formError').hidden = true;
  refreshForm();
}

function addLine(values = EMPTY_LINE) {
  const line = $('lineTemplate').content.firstElementChild.cloneNode(true);
  for (const name of ['orderType', 'times', 'note']) field(line, name).value = values[name];
  field(line, 'isIv').checked = values.isIv;
  $('lines').append(line);
  return line;
}

/* ---------- ส่วนที่เปลี่ยนตามค่าที่กรอก ---------- */

function warningsOf(line) {
  const times = normalizeTimes(field(line, 'times').value, keptTimes());
  const warnings = timeWarnings(times, formScope, form.isContinue.checked);
  const removed = keptTimes().filter((time) => editing.completedTimes.includes(time) && !times.includes(time));
  if (removed.length) warnings.push(`${removed.join(', ')} ทำไปแล้ว ถ้าเอาออก ผลจะไม่แสดงอีก`);
  return warnings;
}

function refreshLine(line) {
  const times = normalizeTimes(field(line, 'times').value, keptTimes());
  const locked = Boolean(editing?.isContinue);
  const hours = form.isContinue.checked ? ['night', 'morning', 'afternoon'].flatMap(hoursOf) : hoursOf(formScope.shift);
  const chips = line.querySelector('.time-chips');
  const focused = chips.contains(document.activeElement) ? document.activeElement.dataset.time : null;
  chips.hidden = locked;
  chips.innerHTML = [...hours, 'stat'].map((time) =>
    `<button class="btn" type="button" data-time="${time}" aria-pressed="${times.includes(time)}">${time}</button>`).join('');
  if (focused) chips.querySelector(`[data-time="${focused}"]`)?.focus();

  for (const name of ['orderType', 'times', 'isIv']) field(line, name).disabled = locked;
  const warnings = warningsOf(line);
  const warning = line.querySelector('.line-warning');
  warning.hidden = warnings.length === 0;
  warning.textContent = warnings.join(' · ');

  const name = field(line, 'orderType').value.trim();
  line.querySelector('[data-save-template]').hidden = locked || !name || templates.some((item) => item.name.toLowerCase() === name.toLowerCase());
  line.querySelector('[data-remove]').hidden = $('lines').children.length === 1;
}

function refreshForm() {
  // เก็บทันทีที่กรอก ไม่รอ event close ซึ่งมาช้ากว่าการเปิดฟอร์มใหม่ได้
  if (!editing) draft = readForm();
  lineNodes().forEach(refreshLine);
  $('addLine').hidden = Boolean(editing);
  $('continueField').hidden = Boolean(editing);
  $('commonNote').hidden = Boolean(editing);
  $('lockedHint').hidden = !editing?.isContinue;
  $('formTitle').textContent = editing ? 'แก้ไข order' : 'รับ order';
  $('formScope').textContent = editing?.isContinue ? 'order ต่อเนื่อง มีผลทุกเวร' : scopeLabel(formScope);
  renderPatientChoices();
  const reviewed = acceptedWarnings && acceptedWarnings === currentWarnings();
  $('submitForm').textContent = reviewed ? 'ตรวจแล้ว บันทึกเลย' : editing ? 'บันทึกการแก้ไข' : 'บันทึก order';
}
const currentWarnings = () => lineNodes().flatMap(warningsOf).join('|');

let shownPatients = '';
function renderPatientChoices() {
  const patients = editing ? [] : knownPatients();
  $('patientChoices').hidden = patients.length === 0;
  const html = patients.map(({ bed, patientName }) => {
    const chosen = form.bed.value.trim() === bed && form.patientName.value.trim() === patientName;
    return `<button class="btn" type="button" data-bed="${esc(bed)}" data-name="${esc(patientName)}" aria-pressed="${chosen}"><b>${esc(bed)}</b> ${esc(patientName)}</button>`;
  }).join('');
  if (html !== shownPatients) $('patientList').innerHTML = shownPatients = html;
  const names = new Set(patients.filter(({ bed }) => bed === form.bed.value.trim()).map(({ patientName }) => patientName));
  const typed = form.patientName.value.trim();
  $('nameWarning').hidden = !typed || names.size === 0 || names.has(typed);
  $('nameWarning').textContent = `เตียงนี้มีชื่อ ${[...names].join(', ')} อยู่แล้ว ตรวจว่าเป็นคนเดียวกันหรือไม่`;
}

/* ---------- เหตุการณ์ในฟอร์ม ---------- */

form.addEventListener('input', (event) => {
  // เลือกรายการประจำแล้วเติมเวลาให้ ถ้ายังไม่ได้กรอกเวลา
  if (event.target.dataset.field === 'orderType') {
    const template = templates.find(({ name }) => name === event.target.value);
    const times = field(event.target.closest('.line'), 'times');
    if (template?.times && !times.value) times.value = template.times;
  }
  refreshForm();
});
form.bed.addEventListener('change', () => {
  const matches = knownPatients().filter(({ bed }) => bed === form.bed.value.trim());
  if (!editing && !form.patientName.value.trim() && matches.length === 1) form.patientName.value = matches[0].patientName;
  refreshForm();
});
$('patientList').addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  const { bed, name } = button.dataset;
  form.bed.value = bed;
  form.patientName.value = name;
  refreshForm();
  field(lineNodes()[0], 'orderType').focus();
});
$('lines').addEventListener('click', async (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  const line = button.closest('.line');
  if (button.dataset.time) {
    const input = field(line, 'times');
    const times = normalizeTimes(input.value, keptTimes());
    const next = times.includes(button.dataset.time) ? times.filter((time) => time !== button.dataset.time) : [...times, button.dataset.time];
    input.value = next.sort((a, b) => (b === 'stat') - (a === 'stat') || a.localeCompare(b)).join(', ');
    refreshForm();
  }
  if (button.matches('[data-remove]')) {
    line.remove();
    refreshForm();
    field(lineNodes().at(-1), 'orderType').focus();
  }
  if (button.matches('[data-save-template]')) {
    const name = field(line, 'orderType').value.trim();
    button.disabled = true;
    try {
      const { template } = await api('/api/order-templates', 'POST', { name, sub: 'บันทึกโดยทีม', times: normalizeTimes(field(line, 'times').value).join(',') });
      templates.push(template);
      renderTemplates();
      refreshForm();
    } catch (error) {
      showFormError(`บันทึกเป็นรายการประจำไม่สำเร็จ: ${error.message}`, error.sessionExpired);
    }
    button.disabled = false;
  }
});
$('addLine').addEventListener('click', () => {
  const line = addLine();
  refreshForm();
  field(line, 'orderType').focus();
});

/* ---------- บันทึก ---------- */

function showFormError(message, sessionExpired) {
  const box = $('formError');
  box.textContent = sessionExpired ? 'เซสชันหมดอายุ ยังไม่ถูกบันทึก ข้อมูลที่กรอกยังอยู่ ' : message;
  if (sessionExpired) box.insertAdjacentHTML('beforeend', '<a href="login.html" target="_blank">เข้าสู่ระบบใหม่ในแท็บใหม่</a> แล้วกดบันทึกอีกครั้ง');
  box.hidden = false;
  box.scrollIntoView({ block: 'nearest' });
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  $('formError').hidden = true;
  const state = readForm();
  const lines = state.lines.filter(({ orderType }) => orderType);
  const unnamed = lineNodes().find((line, index) => !state.lines[index].orderType && (state.lines[index].times || state.lines[index].note));
  if (!lines.length || unnamed) {
    showFormError(unnamed ? 'มีรายการที่กรอกเวลาหรือหมายเหตุแล้วแต่ยังไม่มีชื่อ order' : 'ใส่ชื่อ order อย่างน้อย 1 รายการ');
    field(unnamed || lineNodes()[0], 'orderType').focus();
    return;
  }
  // เวลาแปลกให้ดูก่อน 1 ครั้ง กดซ้ำจึงบันทึก
  const warnings = currentWarnings();
  if (warnings && warnings !== acceptedWarnings) {
    acceptedWarnings = warnings;
    showFormError('เวลาบางรายการอาจไม่ถูกต้อง ดูข้อความใต้ช่องเวลา ถ้าถูกแล้วกดบันทึกอีกครั้ง');
    $('submitForm').textContent = 'ตรวจแล้ว บันทึกเลย';
    return;
  }

  const target = editing;
  const priority = state.urgent ? 'urgent' : 'normal';
  $('submitForm').disabled = true;
  try {
    if (target) {
      const [line] = lines;
      const changes = { patientName: state.patientName, bed: state.bed, priority, note: line.note || '-' };
      // เวลาและชื่อของ order ต่อเนื่องใช้ร่วมกันทุกเวร แก้แล้วผลเวรก่อนจะเพี้ยน
      if (!target.isContinue) Object.assign(changes, { orderType: line.orderType, scheduleTimes: normalizeTimes(line.times, keptTimes()), isIv: line.isIv });
      await api(`/api/orders/${target.id}`, 'PATCH', changes);
    } else {
      await api('/api/orders', 'POST', {
        patientName: state.patientName, bed: state.bed, note: state.note, priority, isContinue: state.isContinue,
        orderDate: formScope.date, shift: formScope.shift,
        orderItems: lines.map((line) => ({ orderType: line.orderType, scheduleTimes: normalizeTimes(line.times), lineNote: line.note, isIv: line.isIv }))
      });
      // ล้างให้หมด ไม่ให้ "ด่วน" หรือ "ต่อเนื่อง" ติดไปผู้ป่วยคนถัดไป
      fillForm(emptyForm());
    }
  } catch (error) {
    showFormError(saveErrorText(error), error.sessionExpired);
    // รายการหลังฟอร์มต้องเป็นปัจจุบัน เผื่อ order นี้ถูกบันทึกไปแล้ว
    if (error.unknown) loadOrders();
    return;
  } finally {
    $('submitForm').disabled = false;
  }
  formDialog.close();
  showToast(target ? `แก้ไขแล้ว เตียง ${state.bed}` : `บันทึกแล้ว ${lines.length} รายการ เตียง ${state.bed}`);
  loadOrders();
});

/* ---------- เปิดและปิด ---------- */

async function openCreateForm(patient) {
  const samePatient = patient && draft.bed === patient.bed && draft.patientName === patient.patientName;
  if (patient && !samePatient) {
    if (hasOrders(draft)) {
      const discard = await choose('มี order ที่ยังไม่บันทึก', `กรอกค้างไว้ของเตียง ${draft.bed || '-'} ${draft.patientName}`, [
        { value: 'discard', label: `ทิ้ง แล้วเริ่มของเตียง ${patient.bed}`, style: 'btn-danger' },
        { value: 'keep', label: 'กลับไปทำรายการที่ค้างไว้' }
      ]);
      if (!discard) return;
      if (discard === 'discard') draft = emptyForm(patient);
    } else {
      draft = emptyForm(patient);
    }
  }
  editing = null;
  formScope = scope;
  fillForm(draft);
  formDialog.showModal();
  if (form.patientName.value) field(lineNodes()[0], 'orderType').focus();
}
$('addButton').addEventListener('click', () => openCreateForm());

function openEditForm(order) {
  editing = order;
  formScope = { date: order.orderDate, shift: order.shift };
  fillForm({
    bed: order.bed, patientName: order.patientName, urgent: order.priority === 'urgent', isContinue: order.isContinue, note: '',
    lines: [{ orderType: order.orderType, times: (order.scheduleTimes || []).join(', '), note: order.note === '-' ? '' : order.note, isIv: order.isIv }]
  });
  formDialog.showModal();
}

/* ---------- รายการประจำ ---------- */

function renderTemplates() {
  $('templateList').innerHTML = templates.map(({ name, sub }) => `<option value="${esc(name)}">${esc(sub)}</option>`).join('');
}
api('/api/order-templates').then((data) => {
  templates = data.templates;
  renderTemplates();
}).catch((error) => console.error(error));

if (asked.new) openCreateForm();
