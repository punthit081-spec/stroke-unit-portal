// แปลง order ของเวรเป็นงานเรียงตามเวลา (ไม่แตะหน้าจอ จึงทดสอบด้วย node ได้)
const ShiftTasks = (() => {
  const SHIFT_LABELS = { night: 'ดึก', morning: 'เช้า', afternoon: 'บ่าย' };
  const SHIFT_START_HOUR = { night: 0, morning: 8, afternoon: 16 };
  const SECTION_ORDER = { stat: 0, timed: 1, untimed: 2, outside: 3 };

  // เกณฑ์ DTX (mg/dL) ใช้ร่วมกันทุกหน้า
  const DTX_LOW = 80;
  const DTX_HIGH = 180;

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

  // งานที่เวรนี้ยังต้องทำ เวลาของ Continue ที่อยู่นอกเวรเป็นหน้าที่ของเวรอื่น
  function isOpen({ order, time, kind }) {
    if (order.status === 'cancelled' || (order.completedTimes || []).includes(time)) return false;
    return kind !== 'outside' || !order.isContinue;
  }

  function duration(minutes) {
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    return [hours && `${hours} ชม.`, (rest || !hours) && `${rest} นาที`].filter(Boolean).join(' ');
  }

  function sectionState(section, scope, now) {
    const remaining = section.tasks.filter(isOpen).length;
    if (remaining === 0) {
      return { remaining, tone: 'ok', text: section.tasks.some(({ order, time }) => (order.completedTimes || []).includes(time)) ? 'ครบแล้ว' : 'ไม่มีงานค้าง' };
    }
    if (section.kind !== 'timed') return { remaining, tone: section.kind === 'stat' ? 'late' : '', text: `เหลือ ${remaining}` };
    const due = new Date(`${scope.date}T${section.key}:00`);
    const late = Math.floor((now - due) / 60000);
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
    SHIFT_LABELS, DTX_LOW, DTX_HIGH, classifyDtx, splitDtx, joinDtx, isDtx, byBed,
    buildSections, isOpen, sectionState, groupByPatient
  };
})();

if (typeof module !== 'undefined') module.exports = ShiftTasks;
