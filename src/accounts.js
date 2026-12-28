// บัญชีผู้ใช้: ตัวตรวจรหัสผ่าน การจำกัดการลองรหัสผิด และบันทึกเหตุการณ์
const crypto = require('crypto');
const bcrypt = require('bcryptjs');

const ROLES = ['admin', 'nurse'];
const BCRYPT_COST = 11;
const MIN_PASSWORD_LENGTH = 10;
const USERNAME_PATTERN = /^[a-z0-9][a-z0-9._-]{2,31}$/;

const sameText = (a, b) => crypto.timingSafeEqual(
    crypto.createHash('sha256').update(String(a)).digest(),
    crypto.createHash('sha256').update(String(b)).digest()
);

// บัญชีที่ตั้งไว้ใน Environment ของเซิร์ฟเวอร์ ใช้เข้าได้แม้ฐานข้อมูลล่ม และแก้จากหน้าเว็บไม่ได้
function environmentAccounts(env = process.env) {
    return [
        { username: env.USER1_USERNAME, password: env.USER1_PASSWORD, role: 'admin' },
        { username: env.USER2_USERNAME, password: env.USER2_PASSWORD, role: 'nurse' }
    ].filter((account) => account.username && account.password);
}

function usernameProblem(username) {
    if (typeof username !== 'string' || !USERNAME_PATTERN.test(username)) {
        return 'ชื่อผู้ใช้ต้องมี 3-32 ตัว ใช้ได้เฉพาะ a-z, 0-9, จุด ขีดกลาง และขีดล่าง โดยขึ้นต้นด้วยตัวอักษรหรือตัวเลข';
    }
    return null;
}

function passwordProblem(password, username = '') {
    if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
        return `รหัสผ่านต้องมีอย่างน้อย ${MIN_PASSWORD_LENGTH} ตัว`;
    }
    // bcrypt อ่านแค่ 72 ไบต์แรก ที่เกินจะถูกตัดทิ้งโดยไม่มีใครรู้
    if (bcrypt.truncates(password)) return 'รหัสผ่านยาวเกินไป (อักษรไทยนับเป็น 3 ตัว รวมแล้วไม่เกิน 72)';
    if (username && password.toLowerCase().includes(username.toLowerCase())) return 'รหัสผ่านต้องไม่มีชื่อผู้ใช้อยู่ข้างใน';
    if (new Set(password).size < 5) return 'รหัสผ่านเดาง่ายเกินไป ใช้ตัวอักษรให้หลากหลายกว่านี้';
    return null;
}

const hashPassword = (password) => bcrypt.hash(password, BCRYPT_COST);
// เทียบกับ hash หลอกเมื่อไม่มีบัญชีนั้น เวลาที่ใช้ตอบจึงไม่บอกว่ามีชื่อผู้ใช้นี้หรือไม่
const decoyHash = hashPassword(crypto.randomBytes(16).toString('hex'));
async function checkPassword(password, hash) {
    const matched = await bcrypt.compare(password, hash || await decoyHash);
    return Boolean(hash) && matched;
}

// ใส่รหัสผิดติดกันหลายครั้งต้องรอ นับแยกตามชื่อผู้ใช้และเครือข่าย คนนอกจึงล็อกบัญชีของคนในวอร์ดไม่ได้
function createLoginLimiter({ maxFailures = 8, windowMs = 10 * 60 * 1000, maxKeys = 5000 } = {}) {
    const failures = new Map();
    const keyOf = (username, ip) => `${username.toLowerCase()}|${ip}`;
    const current = (key) => {
        const entry = failures.get(key);
        if (entry && entry.until <= Date.now()) { failures.delete(key); return null; }
        return entry || null;
    };
    return {
        minutesLeft(username, ip) {
            const entry = current(keyOf(username, ip));
            return entry && entry.count >= maxFailures ? Math.ceil((entry.until - Date.now()) / 60000) : 0;
        },
        fail(username, ip) {
            const key = keyOf(username, ip);
            const count = (current(key)?.count || 0) + 1;
            failures.delete(key);
            failures.set(key, { count, until: Date.now() + windowMs });
            if (failures.size > maxKeys) failures.delete(failures.keys().next().value);
            return count;
        },
        clear(username) {
            const prefix = `${username.toLowerCase()}|`;
            for (const key of failures.keys()) if (key.startsWith(prefix)) failures.delete(key);
        }
    };
}

// เก็บในหน่วยความจำ จึงหายเมื่อเซิร์ฟเวอร์เริ่มใหม่ หน้า admin ต้องบอกเรื่องนี้ไว้ด้วย
function createEventLog(limit = 200) {
    const events = [];
    const startedAt = new Date().toISOString();
    return {
        startedAt,
        add(type, actor, detail = '') {
            events.unshift({ at: new Date().toISOString(), type, actor, detail });
            events.length = Math.min(events.length, limit);
        },
        list: () => events
    };
}

module.exports = {
    ROLES, environmentAccounts, usernameProblem, passwordProblem,
    hashPassword, checkPassword, sameText, createLoginLimiter, createEventLog
};
