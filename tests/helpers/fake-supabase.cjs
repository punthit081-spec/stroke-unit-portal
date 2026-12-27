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
    if (op === 'neq') return String(cell) !== expected;
    if (op === 'ilike') return String(cell).toLowerCase() === expected.toLowerCase();
    throw new Error(`fake-supabase: unsupported filter ${column}=${filter}`);
  });
}

function createFakeSupabase() {
  const db = { orders: [], share_tokens: [], order_presets: [] };
  // blockWritesFor / failNext let a test imitate row-level security and outages.
  const control = { blockWritesFor: null, failNext: null };
  const server = http.createServer((req, res) => {
    let body = '';
    req.on('data', (chunk) => { body += chunk; }).on('end', () => {
      const send = (status, data) => {
        res.writeHead(status, { 'content-type': 'application/json' });
        res.end(JSON.stringify(data));
      };
      const url = new URL(req.url, 'http://fake');
      const table = url.pathname.split('/').pop();
      const params = [...url.searchParams];
      if (!db[table]) return send(404, { message: `no table ${table}` });
      if (control.failNext === req.method) { control.failNext = null; return send(500, { message: 'synthetic outage' }); }

      let rows = db[table].filter((row) => matches(row, params));
      if (req.method !== 'GET' && req.method !== 'POST' && control.blockWritesFor === req.headers.apikey) rows = [];
      if (req.method === 'POST') {
        rows = [].concat(JSON.parse(body)).map((row) => ({ id: crypto.randomUUID(), ...row }));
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
  return { db, control, server };
}

module.exports = { createFakeSupabase };
