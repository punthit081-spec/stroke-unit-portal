require('dotenv').config();
const express = require('express');
const path = require('path');
const crypto = require('crypto');
const { createClient } = require('@supabase/supabase-js');
const { createLearningRouter } = require('./src/learning-router');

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
    if (!sessionData) return res.redirect('/login.html');
    sessionData.session.expiresAt = Date.now() + SESSION_TTL_MS;
    req.user = sessionData.session.user;
    req.sessionId = sessionData.sessionId;
    return next();
}

function isValidShift(shift) {
    return ['morning', 'afternoon', 'night'].includes(shift);
}

// แปลง column DB (snake_case) → client (camelCase)
function toClientOrder(row) {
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
        completedTimes: row.completed_times || [],
        completionNotes: row.completion_notes || {},
        status: row.status,
        isIv: row.is_iv || false,
        ivMl: row.iv_ml || {},
        isContinue: row.is_continue || false,
        continueActive: row.continue_active !== false,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        createdBy: row.created_by
    };
}

app.use(enforceHttps);
app.use(applySecurityHeaders);
// Use the existing ward login for lessons and their exported assets.
app.use('/learning', requireAuth, createLearningRouter(path.join(__dirname, 'stroke-learning', 'out')));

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
/* API หยุด/เปิด continue */
app.patch('/api/orders/:id/continue', requireAuth, async (req, res) => {
    const { continueActive } = req.body;
    const { data, error } = await supabase
        .from('orders')
        .update({ continue_active: continueActive, updated_at: new Date().toISOString() })
        .eq('id', req.params.id)
        .select().single();
    if (error) return res.status(500).json({ success: false, message: error.message });
    return res.json({ success: true, order: toClientOrder(data) });
});

app.get('/api/orders', requireAuth, async (req, res) => {
    const { date, shift } = req.query;
    if (!date || !shift || !isValidShift(shift)) {
        return res.status(400).json({ success: false, message: 'ต้องระบุ date (YYYY-MM-DD) และ shift (morning|afternoon|night)' });
    }

    if (!dashboardOrdersClient) {
        return res.status(503).json({ success: false, message: 'กรุณาติดต่อผู้ดูแลระบบเพื่อตั้งค่าสิทธิ์อ่าน Order' });
    }

    /* ดึง orders ของเวรนี้ */
    const { data: todayOrders, error } = await dashboardOrdersClient
        .from('orders')
        .select('*')
        .eq('order_date', date)
        .eq('shift', shift)
        .order('created_at', { ascending: false });
    if (error) return res.status(500).json({ success: false, message: error.message });

    /* ดึง continue orders ที่ยัง active อยู่ (จากทุกวันทุกเวร) */
    const { data: continueOrders, error: continueError } = await dashboardOrdersClient
        .from('orders')
        .select('*')
        .eq('is_continue', true)
        .eq('continue_active', true)
        .neq('status', 'cancelled')
        .order('created_at', { ascending: true });

    if (continueError) return res.status(500).json({ success: false, message: continueError.message });

    /* กรอง continue orders ที่ยังไม่อยู่ในเวรนี้ */
    const todayIds = new Set(todayOrders.map(o => `${o.patient_name}__${o.order_type}`));
    const extraContinue = (continueOrders || []).filter(o =>
        !(o.order_date === date && o.shift === shift) &&
        !todayIds.has(`${o.patient_name}__${o.order_type}`)
    );

    /* รวมทั้งหมด */
    const allOrders = [...todayOrders, ...extraContinue];
    return res.json({ success: true, orders: allOrders.map(toClientOrder) });
});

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
    return res.json({ success: true, orders: data.map(toClientOrder) });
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
    const { error } = await supabase
        .from('orders')
        .delete()
        .eq('id', req.params.id);

    if (error) return res.status(404).json({ success: false, message: error.message });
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
    if (!date || !shift || !isValidShift(shift)) {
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

app.get('/api/orders/shared/:token/dtx', async (req, res) => {
    const { data: share, error } = await supabase
        .from('share_tokens')
        .select('*')
        .eq('token', req.params.token)
        .single();

    if (error || !share || share.expires_at < Date.now()) {
        return res.status(401).json({ success: false, message: 'ลิงก์หมดอายุหรือไม่ถูกต้อง' });
    }

    const { data: orders, error: ordersError } = await supabase
        .from('orders')
        .select('*')
        .eq('order_date', share.order_date)
        .eq('shift', share.shift)
        .order('created_at', { ascending: false });

    if (ordersError) return res.status(500).json({ success: false, message: ordersError.message });

    /* กรองเฉพาะ DTX orders */
    const dtxOrders = orders
        .map(toClientOrder)
        .filter(o => {
            const normalized = `${o.orderType||''} ${o.note||''}`.trim().toUpperCase();
            return normalized.includes('DTX');
        });

    return res.json({ success: true, orders: dtxOrders, date: share.order_date, shift: share.shift });
});

app.get('/api/orders/shared/:token', async (req, res) => {
    const { data: share, error } = await supabase
        .from('share_tokens')
        .select('*')
        .eq('token', req.params.token)
        .single();

    if (error || !share || share.expires_at < Date.now()) {
        return res.status(401).json({ success: false, message: 'ลิงก์หมดอายุหรือไม่ถูกต้อง' });
    }

    const { data: orders, error: ordersError } = await supabase
        .from('orders')
        .select('*')
        .eq('order_date', share.order_date)
        .eq('shift', share.shift)
        .order('created_at', { ascending: false });

    if (ordersError) return res.status(500).json({ success: false, message: ordersError.message });
    return res.json({ success: true, orders: orders.map(toClientOrder), expiresAt: share.expires_at, date: share.order_date, shift: share.shift });
});

app.patch('/api/orders/shared/:token/:id/times/:time/complete', async (req, res) => {
    const { data: share, error: shareError } = await supabase
        .from('share_tokens')
        .select('*')
        .eq('token', req.params.token)
        .single();

    if (shareError || !share || share.expires_at < Date.now()) {
        return res.status(401).json({ success: false, message: 'ลิงก์หมดอายุหรือไม่ถูกต้อง' });
    }

    const { data: order, error: orderError } = await supabase
        .from('orders')
        .select('*')
        .eq('id', req.params.id)
        .eq('order_date', share.order_date)
        .eq('shift', share.shift)
        .single();

    if (orderError || !order) return res.status(404).json({ success: false, message: 'ไม่พบรายการ' });
    if (order.status === 'cancelled') return res.status(400).json({ success: false, message: 'รายการนี้ถูกยกเลิกแล้ว' });

    const targetTime = decodeURIComponent(req.params.time);
    /* ถ้ามี schedule_times ต้องตรวจว่าเวลานั้นอยู่ใน list
       ถ้าไม่มี schedule_times (order ไม่ระบุเวลา) ให้ใช้ key 'done' ได้เลย */
    if (order.schedule_times.length > 0 && !order.schedule_times.includes(targetTime)) {
        return res.status(400).json({ success: false, message: 'ไม่พบเวลาที่ระบุใน order นี้' });
    }

    const noteText = String(req.body?.note || '').trim();
    let completedTimes = [...(order.completed_times || [])];
    let completionNotes = { ...(order.completion_notes || {}) };

    const hasTime = completedTimes.includes(targetTime);
    if (hasTime) {
        completedTimes = completedTimes.filter((x) => x !== targetTime);
        delete completionNotes[targetTime];
    } else {
        completedTimes.push(targetTime);
        if (noteText) completionNotes[targetTime] = noteText;
    }

    /* ถ้าไม่มี schedule_times ให้เช็คจาก completedTimes แทน */
    let status = order.status;
    const totalTimes = order.schedule_times.length > 0 ? order.schedule_times.length : 1;
    if (completedTimes.length >= totalTimes) {
        status = 'done';
    } else if (completedTimes.length > 0 && status !== 'cancelled') {
        status = 'in_progress';
    } else if (status !== 'cancelled') {
        status = 'pending';
    }

    const { data: updated, error: updateError } = await supabase
        .from('orders')
        .update({ completed_times: completedTimes, completion_notes: completionNotes, status, updated_at: new Date().toISOString() })
        .eq('id', req.params.id)
        .select()
        .single();

    if (updateError) return res.status(500).json({ success: false, message: updateError.message });
    return res.json({ success: true, order: toClientOrder(updated) });
});

app.patch('/api/orders/shared/:token/:id/times/:time/note', async (req, res) => {
    const { data: share, error: shareError } = await supabase
        .from('share_tokens')
        .select('*')
        .eq('token', req.params.token)
        .single();

    if (shareError || !share || share.expires_at < Date.now()) {
        return res.status(401).json({ success: false, message: 'ลิงก์หมดอายุหรือไม่ถูกต้อง' });
    }

    const { data: order, error: orderError } = await supabase
        .from('orders')
        .select('*')
        .eq('id', req.params.id)
        .eq('order_date', share.order_date)
        .eq('shift', share.shift)
        .single();

    if (orderError || !order) return res.status(404).json({ success: false, message: 'ไม่พบรายการ' });

    const targetTime = decodeURIComponent(req.params.time);
    if (order.schedule_times.length > 0 && !order.schedule_times.includes(targetTime)) {
        return res.status(400).json({ success: false, message: 'ไม่พบเวลาที่ระบุใน order นี้' });
    }

    const completionNotes = { ...(order.completion_notes || {}) };
    const noteText = String(req.body?.note || '').trim();
    if (noteText) completionNotes[targetTime] = noteText;
    else delete completionNotes[targetTime];

    const { data: updated, error: updateError } = await supabase
        .from('orders')
        .update({ completion_notes: completionNotes, updated_at: new Date().toISOString() })
        .eq('id', req.params.id)
        .select()
        .single();

    if (updateError) return res.status(500).json({ success: false, message: updateError.message });
    return res.json({ success: true, order: toClientOrder(updated) });
});

/* บันทึก ml ของ iv order */
app.patch('/api/orders/shared/:token/:id/iv-ml/:time', async (req, res) => {
    const { data: share, error: shareError } = await supabase
        .from('share_tokens').select('*').eq('token', req.params.token).single();
    if (shareError || !share || share.expires_at < Date.now())
        return res.status(401).json({ success: false, message: 'ลิงก์หมดอายุหรือไม่ถูกต้อง' });

    const { data: order, error: orderError } = await supabase
        .from('orders').select('*').eq('id', req.params.id)
        .eq('order_date', share.order_date).eq('shift', share.shift).single();
    if (orderError || !order) return res.status(404).json({ success: false, message: 'ไม่พบรายการ' });

    const targetTime = decodeURIComponent(req.params.time);
    const ml = String(req.body?.ml || '').trim();
    const ivMl = { ...(order.iv_ml || {}) };
    if (ml) ivMl[targetTime] = ml;
    else delete ivMl[targetTime];

    const { data: updated, error: updateError } = await supabase
        .from('orders').update({ iv_ml: ivMl, updated_at: new Date().toISOString() })
        .eq('id', req.params.id).select().single();
    if (updateError) return res.status(500).json({ success: false, message: updateError.message });
    return res.json({ success: true, order: toClientOrder(updated) });
});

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
