// API ของหน้า admin: ผู้ใช้ เซสชัน ลิงก์ทีม และเหตุการณ์ล่าสุด
const crypto = require('crypto');
const express = require('express');
const { ROLES, usernameProblem, passwordProblem, hashPassword } = require('./accounts');

// รหัสอ้างอิงของเซสชันและลิงก์ ใช้แทนตัวจริง เพราะใครได้ตัวจริงไปจะเข้าระบบหรือเปิดข้อมูลผู้ป่วยได้
const reference = (secret) => crypto.createHash('sha256').update(secret).digest('hex').slice(0, 24);
const USER_COLUMNS = 'user_id, username, role, created_at, deleted_at';

function createAdminRouter({ supabase, sessions, envAccounts, limiter, events, HttpError, apiRoute }) {
    const router = express.Router();
    const isEnvironmentName = (name) => envAccounts.some((account) => account.username.toLowerCase() === name.toLowerCase());

    const read = async (query) => {
        const { data, error } = await query;
        if (error) throw new HttpError(500, `ฐานข้อมูลตอบว่า: ${error.message}`);
        return data;
    };
    const endSessions = (test) => {
        let ended = 0;
        for (const [id, session] of sessions) if (test(session, id)) { sessions.delete(id); ended++; }
        return ended;
    };
    const toUser = (row) => ({
        id: row.user_id, username: row.username, role: row.role, active: !row.deleted_at,
        createdAt: row.created_at, source: 'database',
        online: [...sessions.values()].some((session) => session.user.username === row.username && session.expiresAt > Date.now())
    });

    router.use((req, res, next) => {
        res.setHeader('Cache-Control', 'no-store');
        if (supabase) return next();
        return res.status(503).json({ success: false, message: 'เซิร์ฟเวอร์ยังไม่มีคีย์ลับของฐานข้อมูล จึงจัดการบัญชีไม่ได้' });
    });

    router.get('/users', apiRoute(async (req, res) => {
        const rows = await read(supabase.from('users').select(USER_COLUMNS).order('created_at', { ascending: true }));
        const fixed = envAccounts.map(({ username, role }) => ({
            ...toUser({ user_id: null, username, role, created_at: null, deleted_at: null }), source: 'environment'
        }));
        // แถวที่ชื่อซ้ำกับบัญชีของเซิร์ฟเวอร์ใช้ล็อกอินไม่ได้ ต้องบอกให้เห็น
        const users = rows.map((row) => ({ ...toUser(row), shadowed: isEnvironmentName(row.username) }));
        return res.json({ success: true, users: [...fixed, ...users], me: req.user.username });
    }));

    router.post('/users', apiRoute(async (req, res) => {
        const { password, role } = req.body || {};
        const username = String(req.body?.username ?? '').trim().toLowerCase();
        const problem = usernameProblem(username) || passwordProblem(password, username);
        if (problem) throw new HttpError(400, problem);
        if (!ROLES.includes(role)) throw new HttpError(400, 'ต้องเลือกสิทธิ์ของผู้ใช้');
        const taken = new HttpError(409, `มีชื่อผู้ใช้ ${username} อยู่แล้ว`);
        if (isEnvironmentName(username)) throw taken;

        const { data, error } = await supabase.from('users')
            .insert({ username, role, password_hash: await hashPassword(password) }).select(USER_COLUMNS);
        if (error?.code === '23505') throw taken;
        if (error) throw new HttpError(500, `สร้างบัญชีไม่สำเร็จ: ${error.message}`);
        events.add('user-created', req.user.username, `${username} (${role})`);
        return res.status(201).json({ success: true, user: toUser(data[0]) });
    }));

    router.patch('/users/:id', apiRoute(async (req, res) => {
        const { role, active, password } = req.body || {};
        const [row] = await read(supabase.from('users').select(USER_COLUMNS).eq('user_id', req.params.id));
        if (!row) throw new HttpError(404, 'ไม่พบบัญชีนี้');
        // กันไม่ให้ admin ปิดทางเข้าของตัวเองโดยไม่ตั้งใจ
        if (row.username === req.user.username && (role !== undefined || active !== undefined)) {
            throw new HttpError(400, 'เปลี่ยนสิทธิ์หรือปิดบัญชีที่กำลังใช้อยู่ไม่ได้ ให้ admin คนอื่นทำให้');
        }

        const updates = {};
        const log = [];
        if (role !== undefined) {
            if (!ROLES.includes(role)) throw new HttpError(400, 'สิทธิ์ไม่ถูกต้อง');
            updates.role = role;
            log.push(['user-role', `${row.username} เป็น ${role}`]);
        }
        if (active !== undefined) {
            if (typeof active !== 'boolean') throw new HttpError(400, 'สถานะบัญชีไม่ถูกต้อง');
            updates.deleted_at = active ? null : new Date().toISOString();
            log.push([active ? 'user-enabled' : 'user-disabled', row.username]);
        }
        if (password !== undefined) {
            const problem = passwordProblem(password, row.username);
            if (problem) throw new HttpError(400, problem);
            updates.password_hash = await hashPassword(password);
            log.push(['user-password', row.username]);
        }
        if (!log.length) throw new HttpError(400, 'ไม่มีอะไรให้แก้ไข');

        const changed = await read(supabase.from('users').update(updates).eq('user_id', row.user_id).select(USER_COLUMNS));
        if (!changed.length) throw new HttpError(403, 'ฐานข้อมูลไม่อนุญาตให้บันทึก');
        log.forEach(([type, detail]) => events.add(type, req.user.username, detail));
        limiter.clear(row.username);
        // สิทธิ์เดิมต้องหมดทันที ไม่ใช่รอเซสชันหมดอายุ เครื่องที่ admin ใช้อยู่ไม่ต้องออก
        const endedSessions = endSessions((session, id) => session.user.username === row.username && id !== req.sessionId);
        return res.json({ success: true, user: toUser(changed[0]), endedSessions });
    }));

    router.get('/sessions', (req, res) => res.json({
        success: true,
        sessions: [...sessions].filter(([, session]) => session.expiresAt > Date.now()).map(([id, session]) => ({
            id: reference(id), username: session.user.username, role: session.user.role,
            startedAt: session.startedAt, lastSeenAt: session.lastSeenAt, device: session.device, current: id === req.sessionId
        })).sort((a, b) => b.lastSeenAt - a.lastSeenAt)
    }));

    router.delete('/sessions/:id', (req, res) => {
        let username;
        const ended = endSessions((session, id) => {
            const match = reference(id) === req.params.id && id !== req.sessionId;
            if (match) username = session.user.username;
            return match;
        });
        if (!ended) return res.status(404).json({ success: false, message: 'ไม่พบเซสชันนี้ อาจออกจากระบบไปแล้ว' });
        events.add('session-ended', req.user.username, username);
        return res.json({ success: true });
    });

    const activeShares = () => read(supabase.from('share_tokens')
        .select('token, created_by, expires_at, order_date, shift').gt('expires_at', Date.now()).order('expires_at', { ascending: false }));

    router.get('/shares', apiRoute(async (req, res) => {
        const rows = await activeShares();
        return res.json({ success: true, shares: rows.map((row) => ({
            id: reference(row.token), createdBy: row.created_by, expiresAt: Number(row.expires_at), date: row.order_date, shift: row.shift
        })) });
    }));

    router.delete('/shares/:id', apiRoute(async (req, res) => {
        const share = (await activeShares()).find((row) => reference(row.token) === req.params.id);
        if (!share) throw new HttpError(404, 'ไม่พบลิงก์นี้ อาจหมดอายุหรือถูกปิดไปแล้ว');
        const removed = await read(supabase.from('share_tokens').delete().eq('token', share.token).select('order_date'));
        if (!removed.length) throw new HttpError(403, 'ฐานข้อมูลไม่อนุญาตให้ปิดลิงก์');
        events.add('share-closed', req.user.username, `${share.order_date} ${share.shift}`);
        return res.json({ success: true });
    }));

    router.get('/events', (req, res) => res.json({ success: true, startedAt: events.startedAt, events: events.list() }));

    return router;
}

module.exports = { createAdminRouter };
