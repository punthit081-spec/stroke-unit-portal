require('dotenv').config(); // ดึงค่าจาก .env
const express = require('express');
const path = require('path');
const crypto = require('crypto');

const app = express();
const port = process.env.PORT || 3000; // ใช้ค่าที่ Render กำหนดมาให้ ถ้าไม่มีถึงจะใช้ 3000

const SESSION_COOKIE = 'stroke_portal_sid';
const SESSION_TTL_MS = 60 * 60 * 1000; // 1 ชั่วโมง
const sessions = new Map();
const orders = [];
const shareTokens = new Map();

app.set('trust proxy', 1);
app.use(express.json());

function applySecurityHeaders(req, res, next) {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; script-src 'self' 'unsafe-inline'; img-src 'self' data: https:; connect-src 'self'; object-src 'none'; frame-ancestors 'self'; form-action 'self'");
    next();
}

function enforceHttps(req, res, next) {
    if (process.env.NODE_ENV !== 'production') return next();
    if (req.secure || req.headers['x-forwarded-proto'] === 'https') return next();
    return res.redirect(`https://${req.headers.host}${req.url}`);
}

function parseCookies(req) {
    const header = req.headers.cookie;
    if (!header) return {};
    return header.split(';').reduce((cookies, pair) => {
        const [rawName, ...rest] = pair.trim().split('=');
        cookies[rawName] = decodeURIComponent(rest.join('='));
        return cookies;
    }, {});
}

function pruneExpiredSessions() {
    const now = Date.now();
    for (const [sessionId, session] of sessions.entries()) {
        if (session.expiresAt <= now) sessions.delete(sessionId);
    }
}

function getSessionFromRequest(req) {
    pruneExpiredSessions();
    const cookies = parseCookies(req);
    const sessionId = cookies[SESSION_COOKIE];
    if (!sessionId) return null;
    const session = sessions.get(sessionId);
    if (!session || session.expiresAt <= Date.now()) {
        sessions.delete(sessionId);
        return null;
    }
    return { sessionId, session };
}

function setSessionCookie(res, sessionId) {
    const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
    res.setHeader('Set-Cookie', `${SESSION_COOKIE}=${encodeURIComponent(sessionId)}; Max-Age=3600; HttpOnly; SameSite=Lax; Path=/${secure}`);
}

function clearSessionCookie(res) {
    const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
    res.setHeader('Set-Cookie', `${SESSION_COOKIE}=; Max-Age=0; HttpOnly; SameSite=Lax; Path=/${secure}`);
}

function requireAuth(req, res, next) {
    const sessionData = getSessionFromRequest(req);
    if (!sessionData) return res.redirect('/login.html');
    sessionData.session.expiresAt = Date.now() + SESSION_TTL_MS;
    req.user = sessionData.session.user;
    req.sessionId = sessionData.sessionId;
    return next();
}

function isValidShift(shift) {
    return ['morning', 'afternoon', 'night'].includes(shift);
}

function filterOrdersForPeriod(date, shift) {
    return orders.filter((x) => x.orderDate === date && x.shift === shift);
}

app.use(enforceHttps);
app.use(applySecurityHeaders);

app.get('/', (req, res) => getSessionFromRequest(req) ? res.redirect('/index.html') : res.redirect('/login.html'));
app.get('/login.html', (req, res) => getSessionFromRequest(req) ? res.redirect('/index.html') : res.sendFile(path.join(__dirname, 'login.html')));
app.get('/index.html', requireAuth, (req, res) => res.sendFile(path.join(__dirname, 'index.html')));
app.get('/sft.html', requireAuth, (req, res) => res.sendFile(path.join(__dirname, 'sft.html')));
app.get('/order.html', requireAuth, (req, res) => res.sendFile(path.join(__dirname, 'order.html')));
app.get('/order-view.html', (req, res) => res.sendFile(path.join(__dirname, 'order-view.html')));

app.get('/api/session', (req, res) => {
    const sessionData = getSessionFromRequest(req);
    if (!sessionData) return res.status(401).json({ authenticated: false });
    sessionData.session.expiresAt = Date.now() + SESSION_TTL_MS;
    return res.json({ authenticated: true, role: sessionData.session.user.role });
});

app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    const isAdmin = (username === process.env.USER1_USERNAME && password === process.env.USER1_PASSWORD);
    const isNurse = (username === process.env.USER2_USERNAME && password === process.env.USER2_PASSWORD);
    if (isAdmin || isNurse) {
        const sessionId = crypto.randomBytes(32).toString('hex');
        const role = isAdmin ? 'admin' : 'nurse';
        sessions.set(sessionId, { user: { username, role }, expiresAt: Date.now() + SESSION_TTL_MS });
        setSessionCookie(res, sessionId);
        return res.json({ success: true, role });
    }
    return res.status(401).json({ success: false, message: 'รหัสผ่านไม่ถูกต้อง' });
});

app.post('/api/logout', (req, res) => {
    const sessionData = getSessionFromRequest(req);
    if (sessionData) sessions.delete(sessionData.sessionId);
    clearSessionCookie(res);
    return res.json({ success: true });
});

app.get('/api/orders', (req, res) => {
    const { date, shift } = req.query;
    if (!date || !shift || !isValidShift(shift)) {
        return res.status(400).json({ success: false, message: 'ต้องระบุ date (YYYY-MM-DD) และ shift (morning|afternoon|night)' });
    }
    return res.json({ success: true, orders: filterOrdersForPeriod(date, shift) });
});

app.post('/api/orders', requireAuth, (req, res) => {
    const { patientName, bed, orderType, note, priority, shift, orderDate, scheduleTimes, orderItems } = req.body;
    if (!patientName || !orderDate || !isValidShift(shift)) {
        return res.status(400).json({ success: false, message: 'กรอกชื่อผู้ป่วย, วันที่ และเวร ให้ครบ' });
    }

    let normalizedItems = [];
    if (Array.isArray(orderItems) && orderItems.length > 0) {
        normalizedItems = orderItems
            .map((x) => ({
                orderType: String(x.orderType || '').trim(),
                scheduleTimes: Array.isArray(x.scheduleTimes) ? x.scheduleTimes.map((t) => String(t).trim()).filter(Boolean) : [],
                lineNote: String(x.lineNote || '').trim()
            }))
            .filter((x) => x.orderType);
    } else if (orderType) {
        normalizedItems = [{
            orderType: String(orderType).trim(),
            scheduleTimes: Array.isArray(scheduleTimes) ? scheduleTimes.map((t) => String(t).trim()).filter(Boolean) : [],
            lineNote: ''
        }];
    }

    if (normalizedItems.length === 0) {
        return res.status(400).json({ success: false, message: 'ต้องมีรายการ order อย่างน้อย 1 รายการ' });
    }

    const createdAt = new Date().toISOString();
    const createdOrders = normalizedItems.map((entry) => {
        const combinedNote = [entry.lineNote, note].filter(Boolean).join(' | ') || '-';
        const item = {
            id: crypto.randomUUID(),
            patientName,
            bed: bed || '-',
            orderType: entry.orderType,
            note: combinedNote,
            priority: priority || 'normal',
            shift,
            orderDate,
            scheduleTimes: entry.scheduleTimes,
            completedTimes: [],
            completionNotes: {},
            status: 'pending',
            createdAt,
            updatedAt: createdAt,
            createdBy: req.user.username
        };
        orders.unshift(item);
        return item;
    });

    return res.json({ success: true, orders: createdOrders });
});

app.patch('/api/orders/:id/status', requireAuth, (req, res) => {
    const { status } = req.body;
    const order = orders.find((x) => x.id === req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'ไม่พบรายการ' });
    if (!['pending', 'in_progress', 'done', 'cancelled'].includes(status)) {
        return res.status(400).json({ success: false, message: 'สถานะไม่ถูกต้อง' });
    }
    order.status = status;
    order.updatedAt = new Date().toISOString();
    return res.json({ success: true, order });
});

app.post('/api/orders/share', requireAuth, (req, res) => {
    const { date, shift } = req.body;
    if (!date || !shift || !isValidShift(shift)) {
        return res.status(400).json({ success: false, message: 'ต้องระบุวันที่และเวรที่จะส่งให้ member' });
    }
    const token = crypto.randomBytes(18).toString('base64url');
    const expiresAt = Date.now() + (24 * 60 * 60 * 1000);
    shareTokens.set(token, { createdBy: req.user.username, expiresAt, date, shift });
    return res.json({ success: true, token, shareUrl: `/order-view.html?token=${token}`, expiresAt, date, shift });
});

app.get('/api/orders/shared/:token', (req, res) => {
    const share = shareTokens.get(req.params.token);
    if (!share || share.expiresAt < Date.now()) {
        shareTokens.delete(req.params.token);
        return res.status(401).json({ success: false, message: 'ลิงก์หมดอายุหรือไม่ถูกต้อง' });
    }
    return res.json({ success: true, orders: filterOrdersForPeriod(share.date, share.shift), expiresAt: share.expiresAt, date: share.date, shift: share.shift });
});

app.patch('/api/orders/shared/:token/:id/times/:time/complete', express.json(), (req, res) => {
    const share = shareTokens.get(req.params.token);
    if (!share || share.expiresAt < Date.now()) {
        shareTokens.delete(req.params.token);
        return res.status(401).json({ success: false, message: 'ลิงก์หมดอายุหรือไม่ถูกต้อง' });
    }

    const order = orders.find((x) => x.id === req.params.id && x.orderDate === share.date && x.shift === share.shift);
    if (!order) return res.status(404).json({ success: false, message: 'ไม่พบรายการ' });
    if (order.status === 'cancelled') return res.status(400).json({ success: false, message: 'รายการนี้ถูกยกเลิกแล้ว' });

    const targetTime = decodeURIComponent(req.params.time);
    if (!order.scheduleTimes.includes(targetTime)) {
        return res.status(400).json({ success: false, message: 'ไม่พบเวลาที่ระบุใน order นี้' });
    }

    const noteText = String(req.body?.note || '').trim();
    order.completionNotes = order.completionNotes || {};

    const hasTime = order.completedTimes.includes(targetTime);
    if (hasTime) {
        order.completedTimes = order.completedTimes.filter((x) => x !== targetTime);
        delete order.completionNotes[targetTime];
    } else {
        order.completedTimes.push(targetTime);
        if (noteText) order.completionNotes[targetTime] = noteText;
    }

    if (order.completedTimes.length === order.scheduleTimes.length) {
        order.status = 'done';
    } else if (order.completedTimes.length > 0 && order.status !== 'cancelled') {
        order.status = 'in_progress';
    } else if (order.status !== 'cancelled') {
        order.status = 'pending';
    }

    order.updatedAt = new Date().toISOString();
    return res.json({ success: true, order });
});


app.patch('/api/orders/shared/:token/:id/times/:time/note', express.json(), (req, res) => {
    const share = shareTokens.get(req.params.token);
    if (!share || share.expiresAt < Date.now()) {
        shareTokens.delete(req.params.token);
        return res.status(401).json({ success: false, message: 'ลิงก์หมดอายุหรือไม่ถูกต้อง' });
    }

    const order = orders.find((x) => x.id === req.params.id && x.orderDate === share.date && x.shift === share.shift);
    if (!order) return res.status(404).json({ success: false, message: 'ไม่พบรายการ' });

    const targetTime = decodeURIComponent(req.params.time);
    if (!order.scheduleTimes.includes(targetTime)) {
        return res.status(400).json({ success: false, message: 'ไม่พบเวลาที่ระบุใน order นี้' });
    }

    order.completionNotes = order.completionNotes || {};
    const noteText = String(req.body?.note || '').trim();
    if (noteText) order.completionNotes[targetTime] = noteText;
    else delete order.completionNotes[targetTime];

    order.updatedAt = new Date().toISOString();
    return res.json({ success: true, order });
});

app.listen(port, () => {
    console.log(`Server is running at http://localhost:${port}/login.html`);
});
