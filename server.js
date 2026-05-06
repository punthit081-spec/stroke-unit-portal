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

// บังคับ HTTPS เมื่อรัน production หลัง reverse proxy
function enforceHttps(req, res, next) {
    if (process.env.NODE_ENV !== 'production') return next();
    if (req.secure || req.headers['x-forwarded-proto'] === 'https') {
        return next();
    }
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
        if (session.expiresAt <= now) {
            sessions.delete(sessionId);
        }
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
    if (!sessionData) {
        return res.redirect('/login.html');
    }

    sessionData.session.expiresAt = Date.now() + SESSION_TTL_MS; // ต่ออายุเมื่อใช้งาน
    req.user = sessionData.session.user;
    req.sessionId = sessionData.sessionId;
    return next();
}

app.use(enforceHttps);
app.use(applySecurityHeaders);

app.get('/', (req, res) => {
    if (getSessionFromRequest(req)) return res.redirect('/index.html');
    return res.redirect('/login.html');
});

app.get('/login.html', (req, res) => {
    if (getSessionFromRequest(req)) return res.redirect('/index.html');
    return res.sendFile(path.join(__dirname, 'login.html'));
});

app.get('/index.html', requireAuth, (req, res) => {
    return res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/sft.html', requireAuth, (req, res) => {
    return res.sendFile(path.join(__dirname, 'sft.html'));
});

app.get('/order.html', requireAuth, (req, res) => {
    return res.sendFile(path.join(__dirname, 'order.html'));
});

app.get('/order-view.html', (req, res) => {
    return res.sendFile(path.join(__dirname, 'order-view.html'));
});


app.get('/api/session', (req, res) => {
    const sessionData = getSessionFromRequest(req);
    if (!sessionData) {
        return res.status(401).json({ authenticated: false });
    }

    sessionData.session.expiresAt = Date.now() + SESSION_TTL_MS;
    return res.json({ authenticated: true, role: sessionData.session.user.role });
});

// สร้างจุดเช็ครหัสผ่าน (API)
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;

    // ตรวจสอบกับค่าใน .env
    const isAdmin = (username === process.env.USER1_USERNAME && password === process.env.USER1_PASSWORD);
    const isNurse = (username === process.env.USER2_USERNAME && password === process.env.USER2_PASSWORD);

    if (isAdmin || isNurse) {
        const sessionId = crypto.randomBytes(32).toString('hex');
        const role = isAdmin ? 'admin' : 'nurse';

        sessions.set(sessionId, {
            user: { username, role },
            expiresAt: Date.now() + SESSION_TTL_MS
        });

        setSessionCookie(res, sessionId);
        return res.json({ success: true, role });
    }

    return res.status(401).json({ success: false, message: 'รหัสผ่านไม่ถูกต้อง' });
});

app.post('/api/logout', (req, res) => {
    const sessionData = getSessionFromRequest(req);
    if (sessionData) {
        sessions.delete(sessionData.sessionId);
    }

    clearSessionCookie(res);
    return res.json({ success: true });
});

app.get('/api/orders', (req, res) => {
    return res.json({ orders });
});

app.post('/api/orders', requireAuth, (req, res) => {
    const { patientName, bed, orderType, note, priority } = req.body;
    if (!patientName || !orderType) {
        return res.status(400).json({ success: false, message: 'กรอกชื่อผู้ป่วยและประเภทออเดอร์' });
    }

    const item = {
        id: crypto.randomUUID(),
        patientName,
        bed: bed || '-',
        orderType,
        note: note || '-',
        priority: priority || 'normal',
        status: 'pending',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        createdBy: req.user.username
    };
    orders.unshift(item);
    return res.json({ success: true, order: item });
});

app.patch('/api/orders/:id/status', requireAuth, (req, res) => {
    const { status } = req.body;
    const order = orders.find((x) => x.id === req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'ไม่พบรายการ' });
    if (!['pending', 'in_progress', 'done'].includes(status)) {
        return res.status(400).json({ success: false, message: 'สถานะไม่ถูกต้อง' });
    }
    order.status = status;
    order.updatedAt = new Date().toISOString();
    return res.json({ success: true, order });
});

app.post('/api/orders/share', requireAuth, (req, res) => {
    const token = crypto.randomBytes(18).toString('base64url');
    const expiresAt = Date.now() + (24 * 60 * 60 * 1000);
    shareTokens.set(token, { createdBy: req.user.username, expiresAt });
    return res.json({ success: true, token, shareUrl: `/order-view.html?token=${token}`, expiresAt });
});

app.get('/api/orders/shared/:token', (req, res) => {
    const share = shareTokens.get(req.params.token);
    if (!share || share.expiresAt < Date.now()) {
        shareTokens.delete(req.params.token);
        return res.status(401).json({ success: false, message: 'ลิงก์หมดอายุหรือไม่ถูกต้อง' });
    }
    return res.json({ success: true, orders, expiresAt: share.expiresAt });
});

app.listen(port, () => {
    console.log(`Server is running at http://localhost:${port}/login.html`);
});
