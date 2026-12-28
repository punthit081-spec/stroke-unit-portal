// เครื่องมือแก้เนื้อหาหอของ admin ทุกครั้งที่กดบันทึกจะส่งทั้งหมวด เซิร์ฟเวอร์ไม่รับถ้ามีคนแก้ไปก่อน
async function saveSection(change, message) {
  const key = ward.key, data = structuredClone(dataOf(key));
  for (const part of WardSchema.SECTIONS[key].parts) data[part] ??= WardSchema.emptyPart(part);
  change(data);
  const clean = WardSchema.cleanSection(key, data);
  const { section } = await api(`/api/admin/content/${key}`, 'PUT', { data: clean, version: ward.sections[key]?.version ?? null });
  ward.sections[key] = section;
  ward.dirty = false;
  if (ward.key === key) renderContent();
  toast(message);
}

/* ---------- รูป ---------- */

// ย่อรูปใหญ่ก่อนส่ง และวาดรูปถ่ายใหม่ทุกครั้งเพื่อทิ้งพิกัดและข้อมูลเครื่องที่ติดมากับไฟล์
async function prepareImage(file) {
  const MAX_SIDE = 2400;
  let bitmap;
  try { bitmap = await createImageBitmap(file); } catch { throw new Error('เปิดไฟล์นี้เป็นรูปไม่ได้ ใช้ JPG, PNG หรือ WebP'); }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  if (scale === 1 && file.type === 'image/png' && file.size < 3e6) return file;
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(bitmap.width * scale), height: Math.round(bitmap.height * scale) });
  const context = canvas.getContext('2d');
  context.fillStyle = '#fff';   // JPEG ไม่มีพื้นใส
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('ย่อรูปไม่สำเร็จ'))), 'image/jpeg', 0.9));
}
const uploadImage = async (file) => uploadFile(await prepareImage(file));

/* ---------- ฟอร์มจากโครงใน ward-schema.js ---------- */

function fieldInput(field, item, part) {
  const value = item?.[field.key] ?? '', required = field.required ? 'required' : '';
  if (field.type === 'file') {
    return `${value ? `<img class="preview" src="${fileUrl(value)}" alt="รูปที่ใช้อยู่">` : ''}
      <label>${value ? 'เปลี่ยนรูป (ไม่บังคับ)' : field.label}<input class="input" type="file" name="${field.key}" accept="image/jpeg,image/png,image/webp" ${value ? '' : 'required'}></label>`;
  }
  if (field.type === 'lines') return `<label>${field.label}<textarea class="input" name="${field.key}" rows="7" maxlength="${field.max}" ${required}>${esc(value)}</textarea></label>`;
  if (field.type === 'number') return `<label>${field.label}<input class="input" type="number" name="${field.key}" step="any" min="${field.min}" max="${field.limit}" value="${esc(value)}" ${required}></label>`;
  const known = field.suggest ? [...new Set(partOf(ward.key, part).map((entry) => entry[field.key]).filter(Boolean))] : [];
  return `<label>${field.label}<input class="input" type="${field.type === 'url' ? 'url' : 'text'}" name="${field.key}" maxlength="${field.max}" value="${esc(value)}" ${known.length ? `list="known-${field.key}"` : ''} ${field.type === 'url' ? 'placeholder="https://"' : ''} ${required}></label>
    ${known.length ? `<datalist id="known-${field.key}">${known.map((name) => `<option value="${esc(name)}">`).join('')}</datalist>` : ''}`;
}

const formButtons = '<div class="row-actions"><button class="btn btn-primary" data-submit>บันทึก</button><button class="btn" type="button" data-close>ยกเลิก</button></div>';

function editItem(part, index) {
  const { item: noun, fields } = WardSchema.PARTS[part];
  const current = index === undefined ? null : partOf(ward.key, part)[index];
  openDialog(current ? `แก้ไข${noun}` : `เพิ่ม${noun}`, fields.map((field) => fieldInput(field, current, part)).join('') + formButtons, async (values) => {
    if (fields.some((field) => field.type === 'file')) values.file = values.file?.size ? await uploadImage(values.file) : current?.file;
    await saveSection((data) => { if (current) data[part][index] = values; else data[part].push(values); }, current ? 'บันทึกแล้ว' : `เพิ่ม${noun}แล้ว`);
    $('dialog').close();
  }, { keep: true });
}

/* ---------- ตารางตัวเลข ---------- */

function editTable(index) {
  const current = index === undefined ? null : partOf(ward.key, 'tables')[index];
  const year = new Date().getFullYear() + 543;
  const draft = structuredClone(current) || { title: '', note: '', columns: [String(year)], rows: [{ name: '', unit: '', target: '', values: [null] }] };
  const form = openDialog(current ? 'แก้ไขตาราง' : 'เพิ่มตาราง', `
    <label>ชื่อตาราง<input class="input" name="title" maxlength="200" value="${esc(draft.title)}" required></label>
    <label>คำอธิบาย (ไม่บังคับ)<input class="input" name="note" maxlength="600" value="${esc(draft.note)}"></label>
    <p class="hint">ช่องที่ไม่มีข้อมูลให้เว้นว่าง อย่าใส่ 0 ตัวเลขแรกในช่องเป้าหมายใช้วาดเส้นประ เช่น ≥ 80</p>
    <div class="grid-scroll"><table class="grid-edit" id="gridEdit"></table></div>
    <div class="row-actions"><button class="btn" type="button" data-grid="column">+ เพิ่มปี</button><button class="btn" type="button" data-grid="row">+ เพิ่มตัวชี้วัด</button></div>${formButtons}`, async () => {
    read();
    await saveSection((data) => { if (current) data.tables[index] = draft; else data.tables.push(draft); }, 'บันทึกตารางแล้ว');
    $('dialog').close();
  }, { keep: true, wide: true });

  const grid = $('gridEdit'), cell = (name, value, label, extra = '') => `<input class="input ${extra}" data-cell="${name}" value="${esc(value)}" aria-label="${esc(label)}" ${name.includes('value') ? 'inputmode="decimal"' : ''}>`;
  function read() {
    draft.title = form.elements.title.value;
    draft.note = form.elements.note.value;
    grid.querySelectorAll('[data-cell]').forEach((input) => {
      const [kind, row, column] = input.dataset.cell.split('-');
      if (kind === 'column') draft.columns[row] = input.value;
      else if (kind === 'value') draft.rows[row].values[column] = input.value.trim() === '' ? null : input.value;
      else draft.rows[row][kind] = input.value;
    });
  }
  function draw() {
    grid.innerHTML = `<thead><tr><th>ตัวชี้วัด</th><th>หน่วย</th><th>เป้าหมาย</th>${draft.columns.map((column, i) => `<th>${cell(`column-${i}`, column, `หัวคอลัมน์ที่ ${i + 1}`)}</th>`).join('')}<th></th></tr></thead>
      <tbody>${draft.rows.map((row, r) => `<tr><td>${cell(`name-${r}`, row.name, `ชื่อตัวชี้วัดแถว ${r + 1}`, 'name')}</td><td>${cell(`unit-${r}`, row.unit, `หน่วยแถว ${r + 1}`)}</td><td>${cell(`target-${r}`, row.target, `เป้าหมายแถว ${r + 1}`)}</td>
        ${row.values.map((value, c) => `<td>${cell(`value-${r}-${c}`, value ?? '', `${row.name || `แถว ${r + 1}`} ${draft.columns[c]}`)}</td>`).join('')}
        <td><button class="btn" type="button" data-grid="remove-row" data-at="${r}" aria-label="ลบแถว ${esc(row.name || r + 1)}" ${draft.rows.length === 1 ? 'disabled' : ''}>ลบ</button></td></tr>`).join('')}</tbody>
      <tfoot><tr><td></td><td></td><td></td>${draft.columns.map((column, i) => `<td><button class="btn" type="button" data-grid="remove-column" data-at="${i}" aria-label="ลบคอลัมน์ ${esc(column)}" ${draft.columns.length === 1 ? 'disabled' : ''}>ลบปี</button></td>`).join('')}<td></td></tr></tfoot>`;
  }
  form.addEventListener('click', (event) => {
    const button = event.target.closest('[data-grid]');
    if (!button) return;
    read();
    const at = Number(button.dataset.at), action = button.dataset.grid;
    if (action === 'column') {
      const last = Number.parseInt(draft.columns.at(-1), 10);
      draft.columns.push(Number.isNaN(last) ? '' : String(last + 1));
      draft.rows.forEach((row) => row.values.push(null));
    } else if (action === 'row') draft.rows.push({ name: '', unit: '', target: '', values: draft.columns.map(() => null) });
    else if (action === 'remove-row') draft.rows.splice(at, 1);
    else { draft.columns.splice(at, 1); draft.rows.forEach((row) => row.values.splice(at, 1)); }
    draw();
    form.dispatchEvent(new Event('input'));
    if (action === 'column') grid.querySelector(`[data-cell="value-0-${draft.columns.length - 1}"]`).focus();
    if (action === 'row') grid.querySelector(`[data-cell="name-${draft.rows.length - 1}"]`).focus();
  });
  draw();
}

/* ---------- รับคำสั่งจากหน้า ---------- */

function move(part, index, step) {
  const items = partOf(ward.key, part);
  // รายการที่แสดงแยกหมวด ต้องสลับกับรายการก่อนหน้าหรือถัดไปในหมวดเดียวกัน ไม่อย่างนั้นกดแล้วไม่เห็นอะไรเปลี่ยน
  let target = index + step;
  while (items[target] && (items[target].group || '') !== (items[index].group || '')) target += step;
  if (!items[target]) return toast('อยู่ริมสุดของหมวดแล้ว');
  return saveSection((data) => { [data[part][index], data[part][target]] = [data[part][target], data[part][index]]; }, 'เลื่อนแล้ว');
}

$('panel').addEventListener('click', async (event) => {
  const bed = event.target.closest('[data-bed]'), button = event.target.closest('[data-edit]');
  if (bed && ward.editing) {
    ward.dirty = true;
    const on = bed.getAttribute('aria-pressed') !== 'true';
    bed.setAttribute('aria-pressed', on);
    bed.dataset.zone = on;
    bed.innerHTML = `${bed.dataset.bed}${on ? '<small>เชื้อดื้อยา</small>' : ''}`;
    $('zoneLine').textContent = 'มีการแก้ไขที่ยังไม่ได้บันทึก';
    return;
  }
  try {
    if (event.target.id === 'saveBeds') {
      const zone = [...$('panel').querySelectorAll('[data-bed][aria-pressed="true"]')].map((cell) => Number(cell.dataset.bed));
      event.target.disabled = true;
      try { await saveSection((data) => { data.beds = { zone, note: $('bedNote').value, confirmed: true }; }, 'บันทึกแผนผังแล้ว'); } finally { event.target.disabled = false; }
      return;
    }
    if (!button || !mayLeave()) return;
    const { edit, part } = button.dataset, index = Number(button.dataset.index);
    if (edit === 'add') return part === 'tables' ? editTable() : editItem(part);
    if (edit === 'change') return part === 'tables' ? editTable(index) : editItem(part, index);
    if (edit === 'remove') {
      const item = partOf(ward.key, part)[index];
      return confirmDialog(`ลบ “${item.title}”?`, part === 'images' ? 'รูปจะถูกลบออกจากที่เก็บด้วย กู้คืนไม่ได้' : 'ลบแล้วกู้คืนไม่ได้ ต้องใส่ใหม่เอง', 'ลบ',
        () => saveSection((data) => { data[part].splice(index, 1); }, 'ลบแล้ว'));
    }
    button.disabled = true;
    await move(part, index, edit === 'up' ? -1 : 1);
  } catch (error) {
    if (button) button.disabled = false;
    showError(error);
  }
});
