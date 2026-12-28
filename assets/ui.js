// ของที่หน้า admin และหน้าข้อมูลหอใช้ร่วมกัน: คุยกับเซิร์ฟเวอร์ แจ้งผล และกล่องโต้ตอบ (โหลดก่อนสคริปต์ของหน้า)
const $ = (id) => document.getElementById(id);
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/* ---------- ติดต่อเซิร์ฟเวอร์ ---------- */

async function api(url, method = 'GET', body) {
  let response;
  try {
    response = await fetch(url, {
      method, credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout?.(20000)
    });
  } catch {
    throw new Error(method === 'GET' ? 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้' : 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ ไม่แน่ใจว่าสำเร็จหรือยัง ตรวจในรายการก่อนกดซ้ำ');
  }
  if (response.status === 401) { location.href = 'login.html'; throw new Error('เซสชันหมดอายุ'); }
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error(data?.message || 'ทำรายการไม่สำเร็จ กรุณาลองใหม่');
  return data;
}

async function uploadFile(blob) {
  const response = await fetch('/api/admin/files', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': blob.type }, body: blob })
    .catch(() => { throw new Error('เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ รูปยังไม่ถูกบันทึก'); });
  if (response.status === 401) { location.href = 'login.html'; throw new Error('เซสชันหมดอายุ'); }
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error(data?.message || 'ส่งรูปไม่สำเร็จ กรุณาลองใหม่');
  return data.file;
}

let toastTimer;
function toast(message) {
  $('toast').textContent = message;
  $('toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('toast').hidden = true; }, 5000);
}
function showError(error) { $('notice').textContent = error.message; $('notice').hidden = false; }

const dateTime = (value) => new Date(value).toLocaleString('th-TH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
function ago(value) {
  const minutes = Math.floor((Date.now() - new Date(value)) / 60000);
  if (minutes < 1) return 'เมื่อสักครู่';
  if (minutes < 60) return `${minutes} นาทีที่แล้ว`;
  return minutes < 1440 ? `${Math.floor(minutes / 60)} ชม.ที่แล้ว` : dateTime(value);
}

/* ---------- กล่องโต้ตอบ ---------- */

// keep = ถามก่อนปิด ถ้าพิมพ์อะไรไว้แล้วยังไม่บันทึก
function openDialog(title, html, onSubmit, { keep = false, wide = false } = {}) {
  $('dialog').innerHTML = `<h2 id="dialogTitle">${esc(title)}</h2><form class="stack" autocomplete="off"><p class="form-error" role="alert" hidden></p>${html}</form>`;
  const form = $('dialog').querySelector('form'), error = form.querySelector('.form-error');
  let changed = false;
  const mayClose = () => !keep || !changed || confirm('ยังไม่ได้บันทึก ทิ้งที่แก้ไว้เลยไหม');
  $('dialog').classList.toggle('wide', wide);
  $('dialog').oncancel = (event) => { if (!mayClose()) event.preventDefault(); };
  form.addEventListener('input', () => { changed = true; });
  form.addEventListener('click', (event) => { if (event.target.closest('[data-close]') && mayClose()) $('dialog').close(); });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = form.querySelector('[data-submit]');
    if (button.disabled) return;
    button.disabled = true;
    error.hidden = true;
    try {
      await onSubmit(Object.fromEntries(new FormData(form)));
    } catch (problem) {
      error.textContent = problem.message;
      error.hidden = false;
      error.scrollIntoView({ block: 'nearest' });
    } finally {
      button.disabled = false;
    }
  });
  if ($('dialog').open) form.querySelector('[data-submit]').focus();
  else $('dialog').showModal();
  return form;
}

function confirmDialog(title, text, action, run) {
  openDialog(title, `<p style="margin:0">${esc(text)}</p>
    <div class="row-actions"><button class="btn btn-danger" data-submit>${esc(action)}</button><button class="btn" type="button" data-close>ยกเลิก</button></div>`,
  async () => { await run(); $('dialog').close(); });
}
