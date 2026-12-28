// กติกาว่า order ไหนอยู่ในเวรไหน และผลของเวรไหนเป็นของเวรนั้น
//
// Order แบบ Continue เป็นแถวเดียวในฐานข้อมูลแต่ขึ้นทุกเวร ผลของเวรแรกเก็บด้วย key เวลาเดิม ("10:00")
// ผลของเวรถัดไปเก็บด้วย key ที่มีวันและเวรนำหน้า ("2026-01-11|morning|10:00") จึงไม่ต้องแก้โครงสร้างตาราง

const SHIFT_SEQUENCE = { night: 0, morning: 1, afternoon: 2 };
const SHIFT_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}\|(night|morning|afternoon)\|/;
const LAST_SHIFT_KEY = '__last_shift';
const UNTIMED_KEY = 'done';

function isValidShift(shift) {
    return Object.hasOwn(SHIFT_SEQUENCE, shift);
}

function isValidScope(date, shift) {
    return /^\d{4}-\d{2}-\d{2}$/.test(date) && isValidShift(shift);
}

function shiftKey({ date, shift }) {
    return `${date}|${shift}`;
}

function isOriginShift(row, scope) {
    return row.order_date === scope.date && row.shift === scope.shift;
}

function rank(date, shift) {
    return `${date}#${SHIFT_SEQUENCE[shift]}`;
}

function isOrderInShift(row, scope) {
    if (isOriginShift(row, scope)) return true;
    if (!row.is_continue || rank(scope.date, scope.shift) < rank(row.order_date, row.shift)) return false;
    if (row.continue_active !== false && row.status !== 'cancelled') return true;
    return (row.completion_notes || {})[LAST_SHIFT_KEY] === shiftKey(scope);
}

function resultKey(row, scope, time) {
    return row.is_continue && !isOriginShift(row, scope) ? `${shiftKey(scope)}|${time}` : time;
}

// คืน [เวลา, key ที่เก็บจริง] เฉพาะผลที่เป็นของเวรนี้
function ownKeys(row, scope, keys) {
    if (!row.is_continue || isOriginShift(row, scope)) {
        return keys.filter((key) => key !== LAST_SHIFT_KEY && !SHIFT_KEY_PATTERN.test(key)).map((key) => [key, key]);
    }
    const prefix = `${shiftKey(scope)}|`;
    return keys.filter((key) => key.startsWith(prefix)).map((key) => [key.slice(prefix.length), key]);
}

function resultsForShift(row, scope) {
    const pick = (values) => Object.fromEntries(ownKeys(row, scope, Object.keys(values)).map(([time, key]) => [time, values[key]]));
    const completedTimes = ownKeys(row, scope, row.completed_times || []).map(([time]) => time);
    return {
        completedTimes,
        completionNotes: pick(row.completion_notes || {}),
        ivMl: pick(row.iv_ml || {}),
        status: statusFor(row, completedTimes)
    };
}

function requiredTimes(row) {
    const times = row.schedule_times || [];
    return times.length > 0 ? times : [UNTIMED_KEY];
}

function statusFor(row, completedTimes) {
    if (row.status === 'cancelled' || row.status === 'confirmed') return row.status;
    const times = requiredTimes(row);
    const doneCount = times.filter((time) => completedTimes.includes(time)).length;
    if (doneCount === times.length) return 'done';
    return doneCount > 0 ? 'in_progress' : 'pending';
}

module.exports = {
    LAST_SHIFT_KEY, isValidShift, isValidScope, isOrderInShift,
    shiftKey, resultKey, resultsForShift, requiredTimes
};
