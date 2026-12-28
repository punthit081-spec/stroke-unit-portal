// เนื้อหาของหอ (ward.html): คนที่ล็อกอินอ่านได้ทุกคน แก้ได้เฉพาะ admin
const crypto = require('crypto');
const express = require('express');
const { SECTIONS, FILE_NAME, cleanSection, filesIn } = require('../assets/ward-schema');

const BUCKET = 'ward-media';
const MAX_IMAGE = 8 * 1024 * 1024;
const TYPES = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

// ดูจากข้อมูลจริงของไฟล์ ไม่เชื่อชนิดที่เบราว์เซอร์แจ้งมา
function imageKind(bytes) {
    if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpg';
    if (bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
    if (bytes.toString('latin1', 0, 4) === 'RIFF' && bytes.toString('latin1', 8, 12) === 'WEBP') return 'webp';
    return null;
}

function createContentRouters({ supabase, events, HttpError, apiRoute }) {
    const databaseError = (error) => (['42P01', 'PGRST205'].includes(error.code)
        ? new HttpError(503, 'ฐานข้อมูลยังไม่มีตารางเนื้อหาของหอ ให้รัน database/ward-content.sql ก่อน')
        : new HttpError(500, `ฐานข้อมูลตอบว่า: ${error.message}`));
    const needDatabase = (req, res, next) => (supabase ? next()
        : res.status(503).json({ success: false, message: 'เซิร์ฟเวอร์ยังไม่มีคีย์ลับของฐานข้อมูล จึงเปิดข้อมูลหอไม่ได้' }));
    const loadRows = async () => {
        const { data, error } = await supabase.from('ward_content').select('key, data, updated_at, updated_by');
        if (error) throw databaseError(error);
        return data.filter((row) => Object.hasOwn(SECTIONS, row.key));
    };
    const toSection = (row) => ({ data: row.data, version: row.updated_at, updatedBy: row.updated_by });

    /* ---------- อ่าน ---------- */
    const reader = express.Router();
    reader.use(needDatabase);

    reader.get('/', apiRoute(async (req, res) => {
        res.setHeader('Cache-Control', 'no-store');
        return res.json({ success: true, sections: Object.fromEntries((await loadRows()).map((row) => [row.key, toSection(row)])) });
    }));

    reader.get('/files/:name', apiRoute(async (req, res) => {
        const { name } = req.params;
        if (!FILE_NAME.test(name)) throw new HttpError(404, 'ไม่พบรูปนี้');
        const { data, error } = await supabase.storage.from(BUCKET).download(name);
        if (error) throw [400, 404].includes(error.status) ? new HttpError(404, 'ไม่พบรูปนี้') : new HttpError(502, 'ที่เก็บรูปไม่ตอบ กรุณาลองใหม่');
        res.setHeader('Content-Type', TYPES[name.split('.').pop()]);
        // รูปต้องล็อกอินถึงเห็น เบราว์เซอร์จึงเก็บไว้ได้แต่ต้องถามเซิร์ฟเวอร์ก่อนใช้ทุกครั้ง
        res.setHeader('Cache-Control', 'private, no-cache');
        return res.send(Buffer.from(await data.arrayBuffer()));
    }));

    /* ---------- แก้ไข (ต่อหลัง requireAdmin) ---------- */
    const editor = express.Router();

    editor.put('/content/:key', needDatabase, apiRoute(async (req, res) => {
        const { key } = req.params;
        const { data: input, version } = req.body || {};
        if (!Object.hasOwn(SECTIONS, key)) throw new HttpError(404, 'ไม่มีหมวดนี้');
        let data;
        try { data = cleanSection(key, input); } catch (error) { throw new HttpError(400, error.message); }

        const rows = await loadRows();
        const current = rows.find((row) => row.key === key);
        // บันทึกได้เฉพาะเมื่อยังไม่มีใครแก้หลังจากที่หน้านี้โหลดไป
        const conflict = new HttpError(409, 'มีคนแก้หมวดนี้ไปก่อนแล้ว โหลดหน้าใหม่เพื่อดูของล่าสุด แล้วแก้อีกครั้ง');
        if ((current?.updated_at ?? null) !== (version ?? null)) throw conflict;

        const last = current ? new Date(current.updated_at).getTime() : 0;
        const values = { data, updated_by: req.user.username, updated_at: new Date(Math.max(Date.now(), last + 1)).toISOString() };
        const table = supabase.from('ward_content');
        const { data: saved, error } = await (current
            ? table.update(values).eq('key', key).eq('updated_at', current.updated_at)
            : table.insert({ key, ...values })).select('key, data, updated_at, updated_by');
        if (error?.code === '23505') throw conflict;
        if (error) throw databaseError(error);
        if (!saved.length) throw conflict;

        // รูปที่ถูกเอาออกและไม่มีหมวดไหนใช้แล้วให้ลบจริง ลบไม่สำเร็จก็แค่เปลืองที่เก็บ
        const inUse = new Set([data, ...rows.filter((row) => row.key !== key).map((row) => row.data)].flatMap(filesIn));
        const unused = filesIn(current?.data).filter((name) => !inUse.has(name));
        if (unused.length) await supabase.storage.from(BUCKET).remove(unused).catch(() => {});

        events.add('content-updated', req.user.username, SECTIONS[key].label);
        return res.json({ success: true, section: toSection(saved[0]) });
    }));

    editor.post('/files', needDatabase, express.raw({ type: () => true, limit: MAX_IMAGE }), apiRoute(async (req, res) => {
        const kind = Buffer.isBuffer(req.body) ? imageKind(req.body) : null;
        if (!kind) throw new HttpError(400, 'ใช้ได้เฉพาะรูป JPG, PNG หรือ WebP');
        const name = `${crypto.randomUUID()}.${kind}`;
        const { error } = await supabase.storage.from(BUCKET).upload(name, req.body, { contentType: TYPES[kind] });
        if (error) throw new HttpError(500, `เก็บรูปไม่สำเร็จ: ${error.message}`);
        return res.status(201).json({ success: true, file: name });
    }));
    // express.raw แจ้งไฟล์ใหญ่เกินผ่าน error handler ไม่ใช่ผ่าน route
    editor.use((error, req, res, next) => {
        if (error.type !== 'entity.too.large') return next(error);
        return res.status(413).json({ success: false, message: 'รูปใหญ่เกิน 8 MB' });
    });

    return { reader, editor };
}

module.exports = { createContentRouters };
