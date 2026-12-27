require('dotenv').config();
const express = require('express');
const path = require('path');
const crypto = require('crypto');
const { createClient } = require('@supabase/supabase-js');
const { createLearningRouter } = require('./src/learning-router');
const {
    LAST_SHIFT_KEY, isValidShift, isValidScope, isOrderInShift,
    shiftKey, resultKey, resultsForShift, requiredTimes
} = require('./src/order-shifts');

const app = express();
const port = process.env.PORT || 3000;

// ===== SUPABASE SETUP =====
const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_ANON_KEY
);

// Used only by authenticated order creation and dashboard listing.
const orderWriteKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const dashboardOrdersClient = orderWriteKey ? createClient(process.env.SUPABASE_URL, orderWriteKey, {
    auth: { persistSession: false, autoRefreshToken: false }
}) : null;

// ===== SESSION (เก็บใน memory — session สั้น ไม่จำเป็นต้อง persist) =====
const SESSION_COOKIE = 'stroke_portal_sid';
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const sessions = new Map();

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
    res.setHeader('Set-Cookie', `${SESSION_COOKIE}=${encodeURIComponent(sessionId)}; Max-Age=28800; HttpOnly; SameSite=Lax; Path=/${secure}`);
}

function clearSessionCookie(res) {
    const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
    res.setHeader('Set-Cookie', `${SESSION_COOKIE}=; Max-Age=0; HttpOnly; SameSite=Lax; Path=/${secure}`);
}

function requireAuth(req, res, next) {
    const sessionData = getSessionFromRequest(req);
    if (!sessionData) {
        // หน้าเว็บต้องรู้ว่าบันทึกไม่สำเร็จ ถ้า redirect ไปหน้า login จะได้ 200 กลับไปแทน
        if (req.originalUrl.startsWith('/api/')) {
            return res.status(401).json({ success: false, message: 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่' });
        }
        return res.redirect('/login.html');
    }
    sessionData.session.expiresAt = Date.now() + SESSION_TTL_MS;
    req.user = sessionData.session.user;
    req.sessionId = sessionData.sessionId;
    return next();
}

// แปลง column DB (snake_case) → client (camelCase) โดยใช้ผลของเวรที่กำลังดู
function toClientOrder(row, scope = { date: row.order_date, shift: row.shift }) {
    const results = resultsForShift(row, scope);
    return {
        id: row.id,
        patientName: row.patient_name,
        bed: row.bed,
        orderType: row.order_type,
        note: row.note,
        priority: row.priority,
        shift: row.shift,
        orderDate: row.order_date,
        scheduleTimes: row.schedule_times || [],
        completedTimes: results.completedTimes,
        completionNotes: results.completionNotes,
        status: results.status,
        isIv: row.is_iv || false,
        ivMl: results.ivMl,
        isContinue: row.is_continue || false,
        continueActive: row.continue_active !== false,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        createdBy: row.created_by
    };
}

class HttpError extends Error {
    constructor(status, message) { super(message); this.status = status; }
}

function apiRoute(handler) {
    return async (req, res) => {
        try {
            return await handler(req, res);
        } catch (error) {
            return res.status(error.status || 500).json({ success: false, message: error.message });
        }
    };
}

// Order ทั้งหมดที่ต้องเห็นในเวรหนึ่ง: ของเวรนั้นเอง + Continue จากเวรก่อนหน้า
async function fetchShiftOrders(client, scope) {
    const continued = () => client.from('orders').select('*').eq('is_continue', true).order('created_at', { ascending: true });
    const results = await Promise.all([
        client.from('orders').select('*').eq('order_date', scope.date).eq('shift', scope.shift).order('created_at', { ascending: false }),
        continued().eq('continue_active', true).neq('status', 'cancelled'),
        // ที่กดหยุดในเวรนี้ ยังต้องเห็นจนจบเวร
        continued().eq('continue_active', false).eq(`completion_notes->>${LAST_SHIFT_KEY}`, shiftKey(scope))
    ]);
    const failed = results.find((result) => result.error);
    if (failed) throw new HttpError(500, failed.error.message);

    const rows = new Map();
    for (const row of results.flatMap((result) => result.data)) {
        if (isOrderInShift(row, scope)) rows.set(row.id, row);
    }
    return [...rows.values()];
}

// อ่าน-แก้-เขียน โดยไม่ทับของคนอื่น: เขียนได้เฉพาะเมื่อแถวยังไม่ถูกแก้หลังจากที่อ่าน ถ้าถูกแก้แล้วให้อ่านใหม่
async function updateOrderSafely(client, id, buildUpdates) {
    let previousVersion;
    for (let attempt = 0; attempt < 15; attempt++) {
        const { data: row, error } = await client.from('orders').select('*').eq('id', id).maybeSingle();
        if (error) throw new HttpError(500, error.message);
        if (!row) throw new HttpError(404, 'ไม่พบรายการ');
        // แถวไม่เปลี่ยนแต่เขียนไม่ลง แปลว่าฐานข้อมูลไม่ให้สิทธิ์ ไม่ใช่ชนกับคนอื่น
        if (attempt > 0 && row.updated_at === previousVersion) {
            throw new HttpError(403, 'ฐานข้อมูลไม่อนุญาตให้บันทึก กรุณาติดต่อผู้ดูแลระบบ');
        }
        previousVersion = row.updated_at;

        const updates = buildUpdates(row);
        const lastTime = row.updated_at ? new Date(row.updated_at).getTime() : 0;
        const query = client.from('orders')
            .update({ ...updates, updated_at: new Date(Math.max(Date.now(), lastTime + 1)).toISOString() })
            .eq('id', id);
        const { data, error: updateError } = await (row.updated_at
            ? query.eq('updated_at', row.updated_at)
            : query.is('updated_at', null)).select();
        if (updateError) throw new HttpError(500, updateError.message);
        if (data.length > 0) return data[0];
        await new Promise((resolve) => setTimeout(resolve, Math.random() * 25 * (attempt + 1)));
    }
    throw new HttpError(409, 'มีหลายคนบันทึกรายการนี้พร้อมกัน กรุณาลองอีกครั้ง');
}

app.use(enforceHttps);
app.use(applySecurityHeaders);
// Use the existing ward login for lessons and their exported assets.
app.use('/learning', requireAuth, createLearningRouter(path.join(__dirname, 'stroke-learning', 'out')));

// CSS/JS ที่หน้าเว็บใช้ร่วมกัน ไม่มีข้อมูลผู้ป่วย หน้าจากลิงก์แชร์จึงโหลดได้โดยไม่ต้องล็อกอิน
app.use('/assets', express.static(path.join(__dirname, 'assets'), { index: false }));

app.get('/', (req, res) => getSessionFromRequest(req) ? res.redirect('/index.html') : res.redirect('/login.html'));
app.get('/login.html', (req, res) => getSessionFromRequest(req) ? res.redirect('/index.html') : res.sendFile(path.join(__dirname, 'login.html')));
app.get('/index.html', requireAuth, (req, res) => res.sendFile(path.join(__dirname, 'index.html')));
app.get('/sft.html', requireAuth, (req, res) => res.sendFile(path.join(__dirname, 'sft.html')));
app.get('/order.html', requireAuth, (req, res) => res.sendFile(path.join(__dirname, 'order.html')));
app.get('/order-view.html', (req, res) => res.sendFile(path.join(__dirname, 'order-view.html')));
app.get('/dtx-view.html', (req, res) => res.sendFile(path.join(__dirname, 'dtx-view.html')));
app.get('/io-view.html', (req, res) => res.sendFile(path.join(__dirname, 'io-view.html')));

app.get('/api/session', (req, res) => {
    const sessionData = getSessionFromRequest(req);
    if (!sessionData) return res.status(401).json({ authenticated: false });
    sessionData.session.expiresAt = Date.now() + SESSION_TTL_MS;
    return res.json({ authenticated: true, role: sessionData.session.user.role });
});

app.post('/api/login', (req, res) => {
    const { username, password } = req.body || {};
    if (typeof username !== 'string' || !username || typeof password !== 'string' || !password) {
        return res.status(401).json({ success: false, message: 'กรุณากรอกชื่อผู้ใช้และรหัสผ่าน' });
    }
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

// ===== ORDERS API =====
/* หยุด continue: stop = 'now' (ยกเลิกทันที) หรือ 'after_shift' (เวรนี้ยังทำต่อ เวรถัดไปไม่ขึ้น) */
app.patch('/api/orders/:id/continue', requireAuth, apiRoute(async (req, res) => {
    const { stop, date, shift, continueActive } = req.body || {};
    const isStop = ['now', 'after_shift'].includes(stop) && isValidScope(date, shift);
    // continueActive: หน้าเวอร์ชันเก่าที่ยังเปิดค้างอยู่
    if (!isStop && typeof continueActive !== 'boolean') {
        throw new HttpError(400, 'ต้องระบุว่าจะหยุดทันทีหรือหยุดหลังจบเวรนี้');
    }
    const updated = await updateOrderSafely(supabase, req.params.id, (row) => {
        if (!isStop) return { continue_active: continueActive };
        return {
            continue_active: false,
            completion_notes: { ...(row.completion_notes || {}), [LAST_SHIFT_KEY]: shiftKey({ date, shift }) },
            ...(stop === 'now' ? { status: 'cancelled' } : {})
        };
    });
    return res.json({ success: true, order: toClientOrder(updated, isStop ? { date, shift } : undefined) });
}));

app.get('/api/orders', requireAuth, apiRoute(async (req, res) => {
    const { date, shift } = req.query;
    if (!isValidScope(date, shift)) {
        throw new HttpError(400, 'ต้องระบุ date (YYYY-MM-DD) และ shift (morning|afternoon|night)');
    }
    if (!dashboardOrdersClient) {
        throw new HttpError(503, 'กรุณาติดต่อผู้ดูแลระบบเพื่อตั้งค่าสิทธิ์อ่าน Order');
    }
    const scope = { date, shift };
    const rows = await fetchShiftOrders(dashboardOrdersClient, scope);
    return res.json({ success: true, orders: rows.map((row) => toClientOrder(row, scope)) });
}));

app.post('/api/orders', requireAuth, async (req, res) => {
    const { patientName, bed, orderType, note, priority, shift, orderDate, scheduleTimes, orderItems } = req.body;
    if (!patientName || !orderDate || !isValidShift(shift)) {
        return res.status(400).json({ success: false, message: 'กรอกชื่อผู้ป่วย, วันที่ และเวร ให้ครบ' });
    }

    let normalizedItems = [];
    let isContinue = false;
    if (Array.isArray(orderItems) && orderItems.length > 0) {
        normalizedItems = orderItems
            .map((x) => ({
                orderType: String(x.orderType || '').trim(),
                scheduleTimes: Array.isArray(x.scheduleTimes) ? x.scheduleTimes.map((t) => String(t).trim()).filter(Boolean) : [],
                lineNote: String(x.lineNote || '').trim(),
                isIv: x.isIv === true
            }))
            .filter((x) => x.orderType);
        isContinue = req.body.isContinue === true;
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
    const rows = normalizedItems.map((entry) => {
        const combinedNote = [entry.lineNote, note].filter(Boolean).join(' | ') || '-';
        return {
            id: crypto.randomUUID(),
            patient_name: patientName,
            bed: bed || '-',
            order_type: entry.orderType,
            note: combinedNote,
            priority: priority || 'normal',
            shift,
            order_date: orderDate,
            schedule_times: entry.scheduleTimes,
            completed_times: [],
            completion_notes: {},
            status: 'pending',
            is_iv: entry.isIv || false,
            iv_ml: {},
            is_continue: isContinue,
            continue_active: true,
            created_at: createdAt,
            updated_at: createdAt,
            created_by: req.user.username
        };
    });

    if (!dashboardOrdersClient) {
        return res.status(503).json({ success: false, message: 'ยังไม่ได้ตั้งค่าสิทธิ์บันทึก Order บนเซิร์ฟเวอร์ กรุณาติดต่อผู้ดูแลระบบ' });
    }
    const { data, error } = await dashboardOrdersClient.from('orders').insert(rows).select();
    if (error) return res.status(500).json({ success: false, message: error.message });
    return res.json({ success: true, orders: data.map((row) => toClientOrder(row)) });
});

// แก้ไขข้อมูล order
app.patch('/api/orders/:id', requireAuth, async (req, res) => {
    const { patientName, bed, priority, orderType, scheduleTimes, note, isIv } = req.body;
    const updates = {};
    if (patientName !== undefined) updates.patient_name = patientName;
    if (bed !== undefined) updates.bed = bed;
    if (priority !== undefined) updates.priority = priority;
    if (orderType !== undefined) updates.order_type = orderType;
    if (scheduleTimes !== undefined) updates.schedule_times = scheduleTimes;
    if (note !== undefined) updates.note = note;
    if (isIv !== undefined) updates.is_iv = isIv;
    updates.updated_at = new Date().toISOString();

    const { data, error } = await supabase
        .from('orders')
        .update(updates)
        .eq('id', req.params.id)
        .select()
        .single();

    if (error) return res.status(404).json({ success: false, message: error.message });
    return res.json({ success: true, order: toClientOrder(data) });
});

// ลบ order
app.delete('/api/orders/:id', requireAuth, async (req, res) => {
    const { data, error } = await supabase
        .from('orders')
        .delete()
        .eq('id', req.params.id)
        .select('id');

    if (error) return res.status(500).json({ success: false, message: error.message });
    // ฐานข้อมูลที่ไม่ให้สิทธิ์ลบจะไม่แจ้ง error แต่ลบ 0 แถว
    if (data.length === 0) return res.status(404).json({ success: false, message: 'ลบไม่สำเร็จ: ไม่พบรายการ หรือฐานข้อมูลไม่อนุญาตให้ลบ' });
    return res.json({ success: true });
});

app.patch('/api/orders/:id/status', requireAuth, async (req, res) => {
    const { status } = req.body;
    if (!['pending', 'in_progress', 'done', 'cancelled', 'confirmed'].includes(status)) {
        return res.status(400).json({ success: false, message: 'สถานะไม่ถูกต้อง' });
    }
    const { data, error } = await supabase
        .from('orders')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', req.params.id)
        .select()
        .single();

    if (error) return res.status(404).json({ success: false, message: 'ไม่พบรายการ' });
    return res.json({ success: true, order: toClientOrder(data) });
});

// ===== SHARE TOKENS API =====
app.post('/api/orders/share', requireAuth, async (req, res) => {
    const { date, shift } = req.body;
    if (!isValidScope(date, shift)) {
        return res.status(400).json({ success: false, message: 'ต้องระบุวันที่และเวรที่จะส่งให้ member' });
    }
    const token = crypto.randomBytes(18).toString('base64url');
    const expiresAt = Date.now() + (24 * 60 * 60 * 1000);

    const { error } = await supabase.from('share_tokens').insert({
        token,
        created_by: req.user.username,
        expires_at: expiresAt,
        order_date: date,
        shift
    });

    if (error) return res.status(500).json({ success: false, message: error.message });
    return res.json({ success: true, token, shareUrl: `/order-view.html?token=${token}`, expiresAt, date, shift });
});

async function requireShare(token) {
    const { data: share, error } = await supabase
        .from('share_tokens')
        .select('*')
        .eq('token', token)
        .single();
    if (error || !share || share.expires_at < Date.now()) {
        throw new HttpError(401, 'ลิงก์หมดอายุหรือไม่ถูกต้อง');
    }
    return { share, scope: { date: share.order_date, shift: share.shift } };
}

app.get('/api/orders/shared/:token/dtx', apiRoute(async (req, res) => {
    const { scope } = await requireShare(req.params.token);
    const rows = await fetchShiftOrders(supabase, scope);
    const dtxOrders = rows
        .map((row) => toClientOrder(row, scope))
        .filter((o) => `${o.orderType || ''} ${o.note || ''}`.toUpperCase().includes('DTX'));
    return res.json({ success: true, orders: dtxOrders, date: scope.date, shift: scope.shift });
}));

app.get('/api/orders/shared/:token', apiRoute(async (req, res) => {
    const { share, scope } = await requireShare(req.params.token);
    const rows = await fetchShiftOrders(supabase, scope);
    return res.json({ success: true, orders: rows.map((row) => toClientOrder(row, scope)), expiresAt: share.expires_at, date: scope.date, shift: scope.shift });
}));

// บันทึกจากลิงก์ member: ตรวจลิงก์ เวร และเวลา แล้วให้ buildUpdates แก้เฉพาะช่องของเวรนั้น
function sharedOrderRoute(buildUpdates) {
    return apiRoute(async (req, res) => {
        const { scope } = await requireShare(req.params.token);
        const { time } = req.params;
        const updated = await updateOrderSafely(supabase, req.params.id, (row) => {
            if (!isOrderInShift(row, scope)) throw new HttpError(404, 'ไม่พบรายการ');
            if (!requiredTimes(row).includes(time)) throw new HttpError(400, 'ไม่พบเวลาที่ระบุใน order นี้');
            return buildUpdates(row, resultKey(row, scope, time), req.body || {}, scope);
        });
        return res.json({ success: true, order: toClientOrder(updated, scope) });
    });
}

function withValue(values, key, rawValue) {
    const next = { ...(values || {}) };
    const value = String(rawValue ?? '').trim();
    if (value) next[key] = value;
    else delete next[key];
    return next;
}

app.patch('/api/orders/shared/:token/:id/times/:time/complete', sharedOrderRoute((row, key, body, scope) => {
    if (row.status === 'cancelled') throw new HttpError(400, 'รายการนี้ถูกยกเลิกแล้ว');
    if (row.status === 'confirmed') throw new HttpError(400, 'Incharge ยืนยันรายการนี้แล้ว');

    const completed = new Set(row.completed_times || []);
    // ส่งสถานะที่ต้องการมาตรง ๆ คนที่สองที่ติ๊กจึงไม่ไปยกเลิกของคนแรก (หน้าเวอร์ชันเก่าไม่ส่ง done มา)
    const done = typeof body.done === 'boolean' ? body.done : !completed.has(key);
    if (done) completed.add(key);
    else completed.delete(key);

    const updates = { completed_times: [...completed] };
    if (done && String(body.note ?? '').trim()) updates.completion_notes = withValue(row.completion_notes, key, body.note);
    // status ของ Continue คิดแยกตามเวรตอนอ่าน จึงไม่เก็บลงแถวที่ทุกเวรใช้ร่วมกัน
    if (!row.is_continue) updates.status = resultsForShift({ ...row, ...updates }, scope).status;
    return updates;
}));

app.patch('/api/orders/shared/:token/:id/times/:time/note', sharedOrderRoute((row, key, body) => ({
    completion_notes: withValue(row.completion_notes, key, body.note)
})));

/* บันทึก ml ของ iv order */
app.patch('/api/orders/shared/:token/:id/iv-ml/:time', sharedOrderRoute((row, key, body) => ({
    iv_ml: withValue(row.iv_ml, key, body.ml)
})));

// ===== ORDER TEMPLATES API =====

// ดึงรายการทั้งหมด (default + ที่บันทึกเพิ่ม)
app.get('/api/order-templates', requireAuth, async (req, res) => {
    try {
        const r = await fetch(
            `${process.env.SUPABASE_URL}/rest/v1/order_presets?order=is_default.desc,created_at.asc`,
            { headers: {
                'apikey': process.env.SUPABASE_ANON_KEY,
                'Authorization': `Bearer ${process.env.SUPABASE_ANON_KEY}`
            }}
        );
        const data = await r.json();
        if (!r.ok) return res.status(500).json({ success: false, message: JSON.stringify(data) });
        return res.json({ success: true, templates: data });
    } catch(e) { return res.status(500).json({ success: false, message: e.message }); }
});

app.post('/api/order-templates', requireAuth, async (req, res) => {
    const { name, sub, times } = req.body;
    if (!name || !name.trim()) return res.status(400).json({ success: false, message: 'ต้องระบุชื่อ order' });
    try {
        // เช็คซ้ำ
        const chk = await fetch(
            `${process.env.SUPABASE_URL}/rest/v1/order_presets?name=ilike.${encodeURIComponent(name.trim())}&limit=1`,
            { headers: {
                'apikey': process.env.SUPABASE_ANON_KEY,
                'Authorization': `Bearer ${process.env.SUPABASE_ANON_KEY}`
            }}
        );
        const existing = await chk.json();
        if (Array.isArray(existing) && existing.length > 0) return res.status(409).json({ success: false, message: 'มีรายการนี้อยู่แล้ว' });

        const r = await fetch(
            `${process.env.SUPABASE_URL}/rest/v1/order_presets`,
            { method: 'POST',
              headers: {
                'apikey': process.env.SUPABASE_ANON_KEY,
                'Authorization': `Bearer ${process.env.SUPABASE_ANON_KEY}`,
                'Content-Type': 'application/json',
                'Prefer': 'return=representation'
              },
              body: JSON.stringify({ name: name.trim(), sub: sub || '', times: times || '', is_default: false })
            }
        );
        const data = await r.json();
        if (!r.ok) return res.status(500).json({ success: false, message: JSON.stringify(data) });
        return res.json({ success: true, template: Array.isArray(data) ? data[0] : data });
    } catch(e) { return res.status(500).json({ success: false, message: e.message }); }
});

app.delete('/api/order-templates/:id', requireAuth, async (req, res) => {
    try {
        const chk = await fetch(
            `${process.env.SUPABASE_URL}/rest/v1/order_presets?id=eq.${req.params.id}&limit=1`,
            { headers: {
                'apikey': process.env.SUPABASE_ANON_KEY,
                'Authorization': `Bearer ${process.env.SUPABASE_ANON_KEY}`
            }}
        );
        const rows = await chk.json();
        if (!Array.isArray(rows) || rows.length === 0) return res.status(404).json({ success: false, message: 'ไม่พบรายการ' });
        if (rows[0].is_default) return res.status(403).json({ success: false, message: 'ไม่สามารถลบรายการ default ได้' });

        const r = await fetch(
            `${process.env.SUPABASE_URL}/rest/v1/order_presets?id=eq.${req.params.id}`,
            { method: 'DELETE',
              headers: {
                'apikey': process.env.SUPABASE_ANON_KEY,
                'Authorization': `Bearer ${process.env.SUPABASE_ANON_KEY}`
              }
            }
        );
        if (!r.ok) return res.status(500).json({ success: false, message: 'ลบไม่สำเร็จ' });
        return res.json({ success: true });
    } catch(e) { return res.status(500).json({ success: false, message: e.message }); }
});

if (require.main === module) app.listen(port, () => {
    console.log(`Server is running at http://localhost:${port}/login.html`);
});

module.exports = app;
