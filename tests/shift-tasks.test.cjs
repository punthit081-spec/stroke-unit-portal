const { test } = require('node:test');
const assert = require('node:assert/strict');
const tasks = require('../assets/shift-tasks.js');

const scope = { date: '2026-01-10', shift: 'morning' };
const at = (clock) => new Date(`2026-01-10T${clock}:00`);
let nextId = 1;
const order = (extra) => ({
  id: String(nextId++), bed: '1', patientName: 'ทดสอบ', orderType: 'CBC', status: 'pending', priority: 'normal',
  scheduleTimes: ['10:00'], completedTimes: [], isContinue: false, ...extra
});
const build = (...orders) => tasks.buildSections(orders, scope);

test('work is ordered stat, by time, untimed, then times outside the shift', () => {
  const sections = build(
    order({ scheduleTimes: ['22:00'] }), order({ scheduleTimes: [] }), order({ scheduleTimes: ['14:00', '9.00'] }), order({ scheduleTimes: ['STAT'] })
  );
  assert.deepEqual(sections.map((s) => s.key), ['stat', '09:00', '14:00', 'untimed', 'outside']);
});

test('the same clock time written differently is one section and keeps the original key', () => {
  const [section, ...rest] = build(order({ scheduleTimes: ['9:00'] }), order({ scheduleTimes: ['09.00'] }));
  assert.equal(rest.length, 0);
  assert.deepEqual(section.tasks.map((t) => t.time), ['9:00', '09.00']);
});

test('no order is ever dropped, whatever its time text says', () => {
  const texts = ['24:00', '25:00', '10:75', 'prn', 'ก่อนนอน', '0800', '08:00 น.'];
  const shown = build(...texts.map((t) => order({ scheduleTimes: [t] }))).flatMap((s) => s.tasks.map((t) => t.time));
  assert.deepEqual(shown.sort(), [...texts].sort());
});

test('overdue, due soon and later are told apart', () => {
  const [section] = build(order());
  const text = (clock) => tasks.sectionState(section, scope, at(clock)).text;
  assert.equal(text('08:30'), 'เหลือ 1');
  assert.equal(text('09:15'), 'อีก 45 นาที');
  assert.equal(text('10:00'), 'ถึงเวลาแล้ว');
  assert.equal(text('11:05'), 'เลยเวลา 1 ชม. 5 นาที');
  assert.equal(tasks.sectionState(section, scope, at('10:01')).overdue, true);
});

test('finished and cancelled work is not overdue', () => {
  const late = at('15:00');
  const [done] = build(order({ completedTimes: ['10:00'] }));
  const [cancelled] = build(order({ status: 'cancelled' }));
  assert.deepEqual(tasks.sectionState(done, scope, late), { remaining: 0, tone: 'ok', text: 'ครบแล้ว' });
  assert.deepEqual(tasks.sectionState(cancelled, scope, late), { remaining: 0, tone: 'ok', text: 'ไม่มีงานค้าง' });
});

test('a continue order time belonging to another shift is not this shift\'s work, a one-off is', () => {
  const open = (extra) => build(order({ scheduleTimes: ['22:00'], ...extra }))[0].tasks.filter(tasks.isOpen).length;
  assert.equal(open({ isContinue: true }), 0);
  assert.equal(open({ isContinue: false }), 1);
});

test('patients are grouped by bed number with urgent work first', () => {
  const [section] = build(
    order({ bed: '12' }), order({ bed: '3', orderType: 'DTX' }), order({ bed: '3' }),
    order({ bed: '20', priority: 'urgent' }), order({ bed: '1', priority: 'urgent', status: 'cancelled' })
  );
  assert.deepEqual(tasks.groupByPatient(section.tasks).map((p) => [p.bed, p.tasks.length]), [['20', 1], ['1', 1], ['3', 2], ['12', 1]]);
});

test('DTX values are classified on the ward thresholds, including meter LO and HI', () => {
  const expected = { 79: 'low', 80: 'normal', 180: 'normal', 181: 'high', LO: 'low', hi: 'high', '62 / 50% glucose': 'low', '': '', 'รอผล': '' };
  for (const [value, level] of Object.entries(expected)) assert.equal(tasks.classifyDtx(value), level, value);
});

test('a DTX value and its care note survive being split and joined', () => {
  for (const note of ['62 / 50% glucose', '245 / RI 4 u, NSS', '110', '- / NPO', '']) {
    const { value, action } = tasks.splitDtx(note);
    assert.equal(tasks.joinDtx(value, action), note);
  }
  assert.deepEqual(tasks.splitDtx('62, 50% glucose'), { value: '62', action: '50% glucose' });
});

test('the current and previous shifts follow the local clock across midnight and month ends', () => {
  const scopeAt = (text) => tasks.currentScope(new Date(text));
  assert.deepEqual(scopeAt('2026-01-10T00:00:00'), { date: '2026-01-10', shift: 'night' });
  assert.deepEqual(scopeAt('2026-01-10T08:00:00'), { date: '2026-01-10', shift: 'morning' });
  assert.deepEqual(scopeAt('2026-01-10T23:59:00'), { date: '2026-01-10', shift: 'afternoon' });
  assert.deepEqual(tasks.previousScope({ date: '2026-03-01', shift: 'night' }), { date: '2026-02-28', shift: 'afternoon' });
  assert.deepEqual(tasks.previousScope({ date: '2026-03-01', shift: 'afternoon' }), { date: '2026-03-01', shift: 'morning' });
});

test('typed times are normalised without breaking times that already have results', () => {
  assert.deepEqual(tasks.normalizeTimes('9.00, 14:00 14:00 STAT,prn'), ['09:00', '14:00', 'stat', 'prn']);
  assert.deepEqual(tasks.normalizeTimes('q 4 hr'), ['q 4 hr']);
  assert.deepEqual(tasks.normalizeTimes('9.00 10:00'), ['09:00', '10:00']);
  assert.deepEqual(tasks.normalizeTimes('9.00, 9:30', ['9.00']), ['9.00', '09:30']);
  assert.deepEqual(tasks.normalizeTimes(' , '), []);
});

test('the incharge is warned about unreadable times and times outside the shift', () => {
  assert.equal(tasks.timeWarnings(['10:00', 'stat'], scope, false).length, 0);
  assert.match(tasks.timeWarnings(['0800'], scope, false)[0], /0800 ไม่ใช่รูปแบบเวลา/);
  assert.match(tasks.timeWarnings(['22:00'], scope, false)[0], /22:00 ไม่อยู่ในเวรเช้า/);
  assert.equal(tasks.timeWarnings(['06:00', '22:00'], scope, true).length, 0);
});

test('each time on the board has one clear state', () => {
  const state = (extra, clock, time = '10:00') => tasks.taskState(order({ scheduleTimes: [time], ...extra }), time, scope, at(clock));
  assert.equal(state({}, '08:30'), 'later');
  assert.equal(state({}, '09:00'), 'due');
  assert.equal(state({}, '10:01'), 'late');
  assert.equal(state({ completedTimes: ['10:00'] }, '12:00'), 'done');
  assert.equal(state({ status: 'cancelled' }, '12:00'), 'cancelled');
  assert.equal(state({ isContinue: true }, '12:00', '22:00'), 'elsewhere');
  assert.equal(state({}, '12:00', '22:00'), 'later');
});
test('board filters and home counts come from the same flags', () => {
  const flags = (extra, clock = '12:00') => tasks.orderFlags(order(extra), scope, at(clock));
  assert.deepEqual(flags({}), { open: true, late: true, urgent: false, dtx: false, confirm: false });
  assert.equal(flags({}, '09:30').late, false);
  assert.equal(flags({ priority: 'urgent' }).urgent, true);
  assert.equal(flags({ priority: 'urgent', completedTimes: ['10:00'], status: 'done' }).urgent, false);
  assert.equal(flags({ completedTimes: ['10:00'], status: 'done' }).confirm, true);
  assert.equal(flags({ status: 'confirmed' }).open, false);
  assert.equal(flags({ status: 'cancelled', priority: 'urgent' }).urgent, false);
  assert.equal(flags({ isContinue: true, scheduleTimes: ['22:00'] }).open, false);
  assert.equal(flags({ orderType: 'DTX', completionNotes: { '10:00': '62 / 50% glucose' } }).dtx, true);
  assert.equal(flags({ orderType: 'DTX', completionNotes: { '10:00': '110' } }).dtx, false);
});

test('the shift overview puts urgent, late and abnormal work first and never lists a task twice', () => {
  const summary = tasks.shiftSummary([
    order({ bed: '1', orderType: 'DTX', completedTimes: ['10:00'], completionNotes: { '10:00': '245' }, status: 'done' }),
    order({ bed: '2', scheduleTimes: ['10:00', '12:30', '15:00'] }),
    order({ bed: '9', priority: 'urgent', scheduleTimes: ['stat'] }),
    order({ bed: '4', status: 'cancelled' }),
    order({ bed: '5', isContinue: true, scheduleTimes: ['12:30', '22:00'] })
  ], scope, at('12:00'));
  assert.deepEqual(summary.attention.map(({ bed }) => bed), ['9', '2', '1']);
  assert.deepEqual(summary.attention[1].items.map(({ time }) => time), ['10:00']);
  assert.deepEqual(summary.next.map(({ bed, items }) => [bed, items.map(({ time }) => time)]), [['2', ['12:30']], ['5', ['12:30']]]);
  assert.deepEqual([summary.done, summary.total], [1, 6]);
  assert.deepEqual(summary.counts, { open: 3, late: 1, urgent: 1, dtx: 1, confirm: 1 });
});

test('the shift timeline places each task once, with untimed work apart', () => {
  const line = tasks.shiftTimeline([
    order({ scheduleTimes: ['10:00', '14:00'], completedTimes: ['10:00'] }), order({ scheduleTimes: ['10.00'] }), order({ scheduleTimes: [] })
  ], scope, at('12:00'));
  assert.deepEqual(line.slots.map((slot) => [slot.time, slot.at, slot.states]), [['10:00', 0.25, ['done', 'late']], ['14:00', 0.75, ['later']]]);
  assert.equal(line.untimed.length, 1);
  assert.equal(line.now, 0.5);
  assert.deepEqual([line.hours[0], line.hours.at(-1)], [8, 16]);
});

test('the shift timeline has no "now" outside its own shift', () => {
  assert.equal(tasks.shiftTimeline([], scope, at('07:59')).now, null);
  assert.equal(tasks.shiftTimeline([], scope, at('16:01')).now, null);
});
