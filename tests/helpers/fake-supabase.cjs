// In-memory stand-in for the few Supabase REST features the portal uses.
// Synthetic data only: tests never contact a real database.
const http = require('node:http');
const crypto = require('node:crypto');

function cellValue(row, column) {
  const [name, key] = column.split('->>');
  const value = key === undefined ? row[name] : (row[name] || {})[key];
  return value === undefined ? null : value;
}

function matches(row, params) {
  return params.every(([column, filter]) => {
    if (['select', 'order', 'limit', 'columns'].includes(column)) return true;
    const dot = filter.indexOf('.');
    const op = filter.slice(0, dot);
    const expected = filter.slice(dot + 1);
    const cell = cellValue(row, column);
    if (op === 'is') return expected === 'null' && cell === null;
    if (cell === null) return false;
    if (op === 'eq') return String(cell) === expected;
    if (op === 'gt') return Number(cell) > Number(expected);
    if (op === 'neq') return String(cell) !== expected;
    if (op === 'ilike') return String(cell).toLowerCase() === expected.toLowerCase();
    throw new Error(`fake-supabase: unsupported filter ${column}=${filter}`);
  });
}

// Like the real project: row-level security is on with no policies, so only the server key can use these tables.
const SERVER_ONLY_TABLES = ['orders', 'share_tokens', 'users', 'ward_content'];
const SERVER_KEY = 'synthetic-secret';

function createFakeSupabase() {
  const db = { orders: [], share_tokens: [], order_presets: [], users: [], ward_content: [] };
  const files = new Map();   // ที่เก็บรูปแบบไม่สาธารณะ: ชื่อไฟล์ -> Buffer
  // blockWritesFor / failNext let a test imitate row-level security and outages.
  const control = { blockWritesFor: null, failNext: null };
  const server = http.createServer((req, res) => {
    const chunks = [];
    req.on('data', (chunk) => { chunks.push(chunk); }).on('end', () => {
      const raw = Buffer.concat(chunks), body = raw.toString();
      const send = (status, data) => {
        res.writeHead(status, { 'content-type': 'application/json' });
        res.end(JSON.stringify(data));
      };
      const url = new URL(req.url, 'http://fake');
      const table = url.pathname.split('/').pop();
      if (url.pathname.startsWith('/storage/v1/object/')) {
        if (req.headers.apikey !== SERVER_KEY) return send(400, { statusCode: '403', error: 'Unauthorized', message: 'new row violates row-level security policy' });
        if (req.method === 'POST') { files.set(table, raw); return send(200, { Key: `ward-media/${table}`, Id: crypto.randomUUID() }); }
        if (req.method === 'DELETE') { JSON.parse(body).prefixes.forEach((name) => files.delete(name)); return send(200, []); }
        if (!files.has(table)) return send(400, { statusCode: '404', error: 'not_found', message: 'Object not found' });
        res.writeHead(200, { 'content-type': 'application/octet-stream' });
        return res.end(files.get(table));
      }
      // ฐานข้อมูลที่ยังไม่ได้รัน database/ward-content.sql
      if (control.missingTable === table) return send(404, { code: 'PGRST205', message: `Could not find the table 'public.${table}' in the schema cache` });
      const params = [...url.searchParams];
      if (!db[table]) return send(404, { message: `no table ${table}` });
      if (control.failNext === req.method) { control.failNext = null; return send(500, { message: 'synthetic outage' }); }

      const locked = SERVER_ONLY_TABLES.includes(table) && req.headers.apikey !== SERVER_KEY;
      if (locked && req.method === 'POST') return send(401, { message: `new row violates row-level security policy for table "${table}"` });
      let rows = locked ? [] : db[table].filter((row) => matches(row, params));
      if (req.method !== 'GET' && req.method !== 'POST' && control.blockWritesFor === req.headers.apikey) rows = [];
      if (req.method === 'POST') {
        rows = [].concat(JSON.parse(body)).map((row) => (table === 'users'
          ? { user_id: crypto.randomUUID(), created_at: new Date().toISOString(), deleted_at: null, ...row }
          : { id: crypto.randomUUID(), ...row }));
        if (table === 'users' && rows.some((row) => db.users.some((user) => user.username === row.username))) {
          return send(409, { code: '23505', message: 'duplicate key value violates unique constraint "users_username_key"' });
        }
        if (table === 'ward_content' && rows.some((row) => db.ward_content.some((old) => old.key === row.key))) {
          return send(409, { code: '23505', message: 'duplicate key value violates unique constraint "ward_content_pkey"' });
        }
        db[table].push(...rows);
      } else if (req.method === 'PATCH') {
        rows.forEach((row) => Object.assign(row, JSON.parse(body)));
      } else if (req.method === 'DELETE') {
        db[table] = db[table].filter((row) => !rows.includes(row));
      } else if (url.searchParams.has('order')) {
        const [column, direction] = url.searchParams.get('order').split(',')[0].split('.');
        const sign = direction === 'desc' ? -1 : 1;
        rows = [...rows].sort((a, b) => sign * String(a[column]).localeCompare(String(b[column])));
      }
      if ((req.headers.accept || '').includes('pgrst.object')) {
        return rows.length === 1 ? send(200, rows[0]) : send(406, { message: 'not a single row' });
      }
      return send(req.method === 'POST' ? 201 : 200, rows);
    });
  });
  return { db, files, control, server };
}

module.exports = { createFakeSupabase };
