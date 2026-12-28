// กติกาเรื่องเวร เวลา และ DTX ที่ทุกหน้าของระบบ order ใช้ร่วมกัน (ไม่แตะหน้าจอ จึงทดสอบด้วย node ได้)
const ShiftTasks = (() => {
  const SHIFT_LABELS = { night: 'ดึก', morning: 'เช้า', afternoon: 'บ่าย' };
  const SHIFT_START_HOUR = { night: 0, morning: 8, afternoon: 16 };
  const SECTION_ORDER = { stat: 0, timed: 1, untimed: 2, outside: 3 };

  // เกณฑ์ DTX (mg/dL) ใช้ร่วมกันทุกหน้า
  const DTX_LOW = 80;
  const DTX_HIGH = 180;

  function esc(value) {
    return String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /* ---------- เวร ---------- */

  // ใช้วันที่ตามเวลาเครื่อง ไม่ใช้ toISOString เพราะเป็นเวลา UTC ทำให้ช่วง 00:00-06:59 ได้วันเมื่อวาน
  function localDate(date) {
    return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
  }

  function currentScope(now) {
    const hour = now.getHours();
    return { date: localDate(now), shift: hour < 8 ? 'night' : hour < 16 ? 'morning' : 'afternoon' };
  }

  function previousScope({ date, shift }) {
    if (shift === 'afternoon') return { date, shift: 'morning' };
    if (shift === 'morning') return { date, shift: 'night' };
    const dayBefore = new Date(`${date}T12:00:00`);
    dayBefore.setDate(dayBefore.getDate() - 1);
    return { date: localDate(dayBefore), shift: 'afternoon' };
  }

  const sameScope = (a, b) => a.date === b.date && a.shift === b.shift;

  function scopeLabel({ date, shift }) {
    const day = new Date(`${date}T00:00:00`).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' });
    return `เวร${SHIFT_LABELS[shift]} ${day}`;
  }

  function hoursOf(shift) {
    return Array.from({ length: 8 }, (_, index) => clock((SHIFT_START_HOUR[shift] + index) * 60));
  }

  /* ---------- DTX ---------- */

  function classifyDtx(value) {
    const text = String(value ?? '').trim();
    if (/^lo\b/i.test(text)) return 'low';
    if (/^hi\b/i.test(text)) return 'high';
    const number = parseFloat(text);
    if (Number.isNaN(number)) return '';
    if (number < DTX_LOW) return 'low';
    return number > DTX_HIGH ? 'high' : 'normal';
  }

  // ผล DTX เก็บเป็นข้อความเดียว "62 / 50% glucose"
  function splitDtx(note) {
    const text = String(note ?? '');
    const separator = text.match(/\s*[/,]\s*/);
    if (!separator) return { value: text === '-' ? '' : text, action: '' };
    const value = text.slice(0, separator.index);
    return { value: value === '-' ? '' : value, action: text.slice(separator.index + separator[0].length) };
  }

  function joinDtx(value, action) {
    if (!action.trim()) return value;
    return `${value.trim() || '-'} / ${action}`;
  }

  function isDtx(order) {
    return `${order.orderType || ''} ${order.note || ''}`.toUpperCase().includes('DTX');
  }

  function bedNumber(bed) {
    return parseInt(String(bed).match(/\d+/)?.[0] ?? '9999', 10);
  }

  function byBed(a, b) {
    return bedNumber(a) - bedNumber(b) || String(a).localeCompare(String(b), 'th');
  }

  function parseMinutes(time) {
    const match = /^(\d{1,2})[:.](\d{2})(?:\s*น\.?)?$/.exec(String(time).trim());
    if (!match) return null;
    const hour = Number(match[1]) % 24;
    const minute = Number(match[2]);
    return Number(match[1]) <= 24 && minute < 60 ? hour * 60 + minute : null;
  }

  function clock(minutes) {
    return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
  }

  function placeTime(time, shift) {
    if (/^stat$/i.test(time)) return { kind: 'stat', key: 'stat', label: 'ทำทันที (stat)' };
    const minutes = parseMinutes(time);
    if (minutes === null) return { kind: 'untimed', key: 'untimed', label: 'ไม่ระบุเวลา' };
    const start = SHIFT_START_HOUR[shift] * 60;
    if (minutes < start || minutes >= start + 480) return { kind: 'outside', key: 'outside', label: 'เวลานอกช่วงเวรนี้' };
    return { kind: 'timed', key: clock(minutes), label: clock(minutes), minutes };
  }

  // แปลงข้อความเวลาที่พิมพ์เป็นรายการเวลา เวลาใน keep คงข้อความเดิมไว้ เพราะผลที่บันทึกแล้วผูกกับข้อความนั้น
  function normalizeTimes(text, keep = []) {
    const times = String(text).split(/,|\s+(?=\d{1,2}[:.]\d{2}|stat\b)/i).map((part) => part.trim()).filter(Boolean).map((part) => {
      if (keep.includes(part)) return part;
      if (/^stat$/i.test(part)) return 'stat';
      const minutes = parseMinutes(part);
      return minutes === null ? part : clock(minutes);
    });
    return [...new Set(times)];
  }

  function timeWarnings(times, scope, isContinue) {
    const kinds = times.map((time) => [time, placeTime(time, scope.shift).kind]);
    const list = (kind) => kinds.filter((entry) => entry[1] === kind).map((entry) => entry[0]).join(', ');
    const warnings = [];
    if (list('untimed')) warnings.push(`${list('untimed')} ไม่ใช่รูปแบบเวลา จะขึ้นเป็น "ไม่ระบุเวลา"`);
    // Continue ใส่เวลาของทุกเวรได้ แต่ละเวรจะเห็นเวลาของตัวเอง
    if (list('outside') && !isContinue) warnings.push(`${list('outside')} ไม่อยู่ในเวร${SHIFT_LABELS[scope.shift]}`);
    return warnings;
  }

  function buildSections(orders, scope) {
    const sections = new Map();
    for (const order of orders) {
      // Incharge ยืนยันแล้ว ไม่ต้องทำอะไรต่อ
      if (order.status === 'confirmed') continue;
      for (const time of order.scheduleTimes?.length ? order.scheduleTimes : ['done']) {
        const place = placeTime(time, scope.shift);
        if (!sections.has(place.key)) sections.set(place.key, { ...place, tasks: [] });
        sections.get(place.key).tasks.push({ order, time, kind: place.kind });
      }
    }
    return [...sections.values()].sort((a, b) =>
      SECTION_ORDER[a.kind] - SECTION_ORDER[b.kind] || (a.minutes ?? 0) - (b.minutes ?? 0));
  }

  const isDone = (order, time) => (order.completedTimes || []).includes(time);
  const taskKind = (time, shift) => placeTime(time, shift).kind;

  // งานที่เวรนี้ยังต้องทำ เวลาของ Continue ที่อยู่นอกเวรเป็นหน้าที่ของเวรอื่น
  function isOpen({ order, time, kind }) {
    if (order.status === 'cancelled' || isDone(order, time)) return false;
    return kind !== 'outside' || !order.isContinue;
  }

  function duration(minutes) {
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    return [hours && `${hours} ชม.`, (rest || !hours) && `${rest} นาที`].filter(Boolean).join(' ');
  }

  function minutesLate(key, scope, now) {
    return Math.floor((now - new Date(`${scope.date}T${key}:00`)) / 60000);
  }

  function lateText(time, scope, now) {
    return `เลยเวลา ${duration(minutesLate(placeTime(time, scope.shift).key, scope, now))}`;
  }

  // สถานะของ 1 เวลาใน 1 order: done, cancelled, elsewhere (ของเวรอื่น), late, due (ใน 60 นาที), later
  function taskState(order, time, scope, now) {
    const { kind, key } = placeTime(time, scope.shift);
    if (isDone(order, time)) return 'done';
    if (order.status === 'cancelled') return 'cancelled';
    if (!isOpen({ order, time, kind })) return 'elsewhere';
    if (kind === 'stat') return 'due';
    if (kind !== 'timed') return 'later';
    const late = minutesLate(key, scope, now);
    if (late > 0) return 'late';
    return late >= -60 ? 'due' : 'later';
  }

  /* ---------- ภาพรวมของเวร ---------- */

  const timesOf = (order) => (order.scheduleTimes?.length ? order.scheduleTimes : ['done']);
  const isFinished = (order) => order.status === 'cancelled' || order.status === 'confirmed';
  const isOpenTime = (order, time, scope) => !isFinished(order) && isOpen({ order, time, kind: taskKind(time, scope.shift) });
  const isAbnormalDtx = (order, time) => isDtx(order) && ['low', 'high'].includes(classifyDtx(splitDtx(order.completionNotes?.[time]).value));

  // เรื่องที่ต้องดูของ 1 order ตัวเลขหน้าแรกกับตัวกรองบนกระดานมาจากที่นี่ จึงตรงกันเสมอ
  function orderFlags(order, scope, now) {
    const openTimes = timesOf(order).filter((time) => isOpenTime(order, time, scope));
    return {
      open: openTimes.length > 0,
      late: openTimes.some((time) => taskState(order, time, scope, now) === 'late'),
      urgent: order.priority === 'urgent' && openTimes.length > 0,
      dtx: timesOf(order).some((time) => isAbnormalDtx(order, time)),
      confirm: !order.isContinue && order.status === 'done'
    };
  }

  // รวมรายการของผู้ป่วยคนเดียวกัน คนที่มีเรื่องสำคัญกว่าขึ้นก่อน
  function byPatient(items) {
    const patients = new Map();
    for (const item of [...items].sort((a, b) => a.rank - b.rank)) {
      const { bed, patientName } = item.order;
      const key = JSON.stringify([bed, patientName]);
      if (!patients.has(key)) patients.set(key, { bed, patientName, items: [] });
      patients.get(key).items.push(item);
    }
    return [...patients.values()].sort((a, b) => a.items[0].rank - b.items[0].rank || byBed(a.bed, b.bed));
  }

  function shiftSummary(orders, scope, now) {
    const counts = { open: 0, late: 0, urgent: 0, dtx: 0, confirm: 0 };
    const attention = [];
    const next = [];
    let done = 0, open = 0;
    for (const order of orders) {
      const flags = orderFlags(order, scope, now);
      for (const key of Object.keys(counts)) counts[key] += flags[key];
      for (const time of timesOf(order)) {
        const state = taskState(order, time, scope, now);
        const isOpenNow = isOpenTime(order, time, scope);
        if (isOpenNow) open += 1;
        else if (state === 'done' && order.status !== 'cancelled') done += 1;

        const urgent = isOpenNow && order.priority === 'urgent';
        const item = { order, time, state, urgent };
        if (urgent) attention.push({ ...item, rank: 0 });
        else if (isOpenNow && state === 'late') attention.push({ ...item, rank: 1 });
        else if (isAbnormalDtx(order, time)) attention.push({ ...item, rank: 2 });
        else if (isOpenNow && state === 'due') next.push({ ...item, rank: 0 });
      }
    }
    return { counts, done, total: done + open, attention: byPatient(attention), next: byPatient(next) };
  }

  // งานทั้งหมดของเวรบนแกนเวลา: slots = มีเวลาในเวร (at = 0 ถึง 1 ของเวร), untimed = stat และไม่ระบุเวลา
  function shiftTimeline(orders, scope, now) {
    const start = SHIFT_START_HOUR[scope.shift];
    const slots = new Map();
    const untimed = [];
    for (const order of orders) {
      for (const time of timesOf(order)) {
        const place = placeTime(time, scope.shift);
        let state = taskState(order, time, scope, now);
        if (state === 'cancelled' || state === 'elsewhere') continue;
        if (order.status === 'confirmed') state = 'done';
        if (place.kind !== 'timed') { untimed.push(state); continue; }
        if (!slots.has(place.key)) slots.set(place.key, { time: place.key, at: (place.minutes - start * 60) / 480, states: [] });
        slots.get(place.key).states.push(state);
      }
    }
    const rank = { done: 0, late: 1, due: 2, later: 3 };
    const sorted = (states) => states.sort((a, b) => rank[a] - rank[b]);
    slots.forEach((slot) => sorted(slot.states));
    const nowAt = (now - new Date(`${scope.date}T${clock(start * 60)}:00`)) / (480 * 60000);
    return {
      slots: [...slots.values()].sort((a, b) => a.at - b.at), untimed: sorted(untimed),
      now: nowAt >= 0 && nowAt <= 1 ? nowAt : null, hours: Array.from({ length: 9 }, (_, i) => (start + i) % 24)
    };
  }

  function sectionState(section, scope, now) {
    const remaining = section.tasks.filter(isOpen).length;
    if (remaining === 0) {
      return { remaining, tone: 'ok', text: section.tasks.some(({ order, time }) => isDone(order, time)) ? 'ครบแล้ว' : 'ไม่มีงานค้าง' };
    }
    if (section.kind !== 'timed') return { remaining, tone: section.kind === 'stat' ? 'late' : '', text: `เหลือ ${remaining}` };
    const late = minutesLate(section.key, scope, now);
    if (late > 0) return { remaining, overdue: true, tone: 'late', text: `เลยเวลา ${duration(late)}` };
    if (late === 0) return { remaining, tone: 'soon', text: 'ถึงเวลาแล้ว' };
    if (late >= -60) return { remaining, tone: 'soon', text: `อีก ${duration(-late)}` };
    return { remaining, tone: '', text: `เหลือ ${remaining}` };
  }

  // ผู้ป่วย 1 คน = 1 การ์ดในแต่ละเวลา คนที่มีงานด่วนขึ้นก่อน
  function groupByPatient(tasks) {
    const patients = new Map();
    for (const task of tasks) {
      const { bed, patientName } = task.order;
      const key = JSON.stringify([bed, patientName]);
      if (!patients.has(key)) patients.set(key, { bed, patientName, tasks: [] });
      patients.get(key).tasks.push(task);
    }
    const urgent = (task) => task.order.priority === 'urgent' && task.order.status !== 'cancelled';
    const groups = [...patients.values()];
    groups.forEach((group) => group.tasks.sort((a, b) => urgent(b) - urgent(a)));
    return groups.sort((a, b) => b.tasks.some(urgent) - a.tasks.some(urgent) || byBed(a.bed, b.bed));
  }

  return {
    esc, SHIFT_LABELS, currentScope, previousScope, sameScope, scopeLabel, hoursOf,
    DTX_LOW, DTX_HIGH, classifyDtx, splitDtx, joinDtx, isDtx, byBed,
    normalizeTimes, timeWarnings, buildSections, isDone, isOpen, taskKind, taskState, lateText,
    timesOf, isFinished, orderFlags, shiftSummary, shiftTimeline, sectionState, groupByPatient
  };
})();

if (typeof module !== 'undefined') module.exports = ShiftTasks;
