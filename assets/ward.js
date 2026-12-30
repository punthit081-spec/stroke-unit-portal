// หน้าข้อมูลหอ: วาดเนื้อหาจาก /api/content ตามโครงใน ward-schema.js
// ปุ่มแก้ไขทำงานใน ward-edit.js ซึ่งโหลดเฉพาะเมื่อผู้ใช้เป็น admin
const ward = { sections: null, key: 'fasttrack', editing: false, admin: false, search: '', dirty: false };   // dirty = แตะเตียงแล้วยังไม่ได้บันทึก
const COLOR = { fasttrack: 'amber', documents: 'violet', kpi: 'pink', ic: 'teal', quality: 'blue', risk: 'coral', voice: 'violet', team: 'teal', about: 'blue', news: 'pink' };
const art = (key) => `<svg class="art" aria-hidden="true"><use href="/assets/art.svg#${key}"/></svg>`;
const fileUrl = (name) => `/api/content/files/${encodeURIComponent(name)}`;
const lines = (text) => String(text || '').split('\n').map((line) => line.trim()).filter(Boolean);
const dataOf = (key) => ward.sections?.[key]?.data || {};
const partOf = (key, part) => dataOf(key)[part] ?? WardSchema.emptyPart(part);

function tools(part, index, count, name) {
  if (!ward.editing) return '';
  const button = (action, label, disabled) => `<button type="button" data-edit="${action}" data-part="${part}" data-index="${index}" aria-label="${label} ${esc(name)}" ${disabled ? 'disabled' : ''}>${label}</button>`;
  return `<div class="tools">${button('change', 'แก้ไข')}${button('up', 'เลื่อนขึ้น', index === 0)}${button('down', 'เลื่อนลง', index === count - 1)}${button('remove', 'ลบ')}</div>`;
}

// จัดกลุ่มตามหมวดโดยรักษาลำดับที่ admin เรียงไว้ และจำตำแหน่งเดิมไว้ให้ปุ่มแก้ไข
function grouped(items) {
  const groups = new Map();
  items.forEach((item, index) => {
    const name = item.group || '';
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push({ item, index });
  });
  return [...groups];
}

// ไอคอนบอกชนิดของปลายทางจากที่อยู่ลิงก์
const LINK_KINDS = [
  [/docs\.google\.com\/spreadsheets/, 'teal', '<path d="M4 4h16v16H4zM4 10h16M4 15h16M10 4v16"/>'],
  [/docs\.google\.com\/forms|forms\.gle/, 'violet', '<path d="M5 3h14v18H5zM9 9l1.500 1.500L13 8M9 15l1.500 1.500L13 14M15.500 9.500h.1M15.500 15.500h.1"/>'],
  [/lookerstudio/, 'pink', '<path d="M4 20h16M7 16v-5M12 16V6M17 16v-8"/>'],
  [/drive\.google\.com\/drive\/folders/, 'amber', '<path d="M3 19V5h6l2 3h10v11z"/>'],
  [/drive\.google\.com|docs\.google\.com|\.pdf/, 'blue', '<path d="M6 3h8l5 5v13H6zM14 3v5h5M9 13h6M9 17h6"/>'],
  [/./, 'coral', '<path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>']
];
const linkIcon = (url) => { const [, color, path] = LINK_KINDS.find(([test]) => test.test(url)) || LINK_KINDS.at(-1); return `<svg class="kind ${color}" viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`; };

const RENDER = {
  images: (images) => `<ul class="shots">${images.map((image, index) => `<li>
    <button class="open" type="button" data-image="${index}" aria-label="ดูรูป ${esc(image.title)} ขนาดเต็ม"><img src="${fileUrl(image.file)}" alt="" loading="lazy"></button>
    <h4>${esc(image.title)}</h4>${image.date ? `<p>${esc(image.date)}</p>` : ''}${image.note ? `<p>${esc(image.note)}</p>` : ''}${tools('images', index, images.length, image.title)}</li>`).join('')}</ul>`,

  links: (links) => {
    const word = WardSchema.SECTIONS[ward.key].search ? ward.search.trim().toLowerCase() : '';
    const groups = grouped(links).map(([name, entries]) => [name, entries.filter(({ item }) => !word || `${item.title} ${item.group} ${item.note}`.toLowerCase().includes(word))]).filter(([, entries]) => entries.length);
    if (!groups.length) return `<p class="empty" role="status">ไม่พบเอกสารที่มีคำว่า “${esc(ward.search.trim())}”</p>`;
    return groups.map(([name, entries]) => `${name ? `<h4 class="group">${esc(name)}</h4>` : ''}<ul class="linklist">${entries.map(({ item, index }) => `<li>
      <a href="${esc(item.url)}" target="_blank" rel="noopener noreferrer">${linkIcon(item.url)}<span>${esc(item.title)}${item.note ? `<small>${esc(item.note)}</small>` : ''}</span></a>${tools('links', index, links.length, item.title)}</li>`).join('')}</ul>`).join('');
  },

  scores: (scores) => `<ul class="scores">${scores.map((score, index) => `<li><h4>${esc(score.title)}</h4><strong>${score.score.toLocaleString('th-TH')}%</strong><span class="meter" aria-hidden="true"><i style="width:${score.score}%"></i></span>${score.note ? `<p>${esc(score.note)}</p>` : ''}${tools('scores', index, scores.length, score.title)}</li>`).join('')}</ul>`,

  positions: (positions) => `<ol class="positions" style="margin:0;list-style:none;padding-left:0">${positions.map((position, index) => {
    const names = lines(position.names);
    return `<li><h4>${esc(position.title)}${names.length > 1 ? ` <span class="badge">${names.length} คน</span>` : ''}</h4>
      ${names.length ? `<ul class="names">${names.map((name) => `<li>${esc(name)}</li>`).join('')}</ul>` : ''}${tools('positions', index, positions.length, position.title)}</li>`;
  }).join('')}</ol>`,

  blocks: (blocks) => grouped(blocks).map(([name, entries]) => `${name ? `<h4 class="group">${esc(name)}</h4>` : ''}${entries.map(({ item, index }) => {
    const text = lines(item.text);
    return `<div class="topic"><h4>${esc(item.title)}</h4>${text.length > 1 ? `<ul>${text.map((line) => `<li>${esc(line)}</li>`).join('')}</ul>` : `<p>${esc(text[0])}</p>`}${tools('blocks', index, blocks.length, item.title)}</div>`;
  }).join('')}`).join(''),

  tables: (tables) => tables.map((table, index) => `<div class="part figures-part" data-hue="${index % 5}"><div class="part-head"><h3>${esc(table.title)}</h3>${tools('tables', index, tables.length, table.title)}</div>
    ${table.note ? `<p class="figure-note">${esc(table.note)}</p>` : ''}${WardCharts.html(table, index)}
    ${table.columns.length > 1 ? `<details class="as-table"><summary>ดูเป็นตาราง</summary><div><table class="figures"><thead><tr><th scope="col">ตัวชี้วัด</th>${table.columns.map((column) => `<th scope="col">${esc(column)}</th>`).join('')}</tr></thead>
    <tbody>${table.rows.map(renderRow).join('')}</tbody></table></div></details>` : ''}</div>`).join(''),

  beds: (beds) => renderBeds(beds)
};

function renderRow(row) {
  const detail = [row.unit, row.target && `เป้าหมาย ${row.target}`].filter(Boolean).join(' · ');
  return `<tr><th scope="row">${esc(row.name)}${detail ? `<small>${esc(detail)}</small>` : ''}</th>${row.values.map((value) => `<td>${value === null ? '<span aria-label="ไม่มีข้อมูล">–</span>' : value.toLocaleString('th-TH')}</td>`).join('')}</tr>`;
}

// ผังตามห้องจริง: 4 ล็อก ล็อกละ 8 เตียง สองแถวหันหน้าเข้าหากัน
function renderBeds(beds) {
  const cell = (bed) => {
    const inZone = beds.zone.includes(bed), inside = `${bed}${inZone ? '<small>เชื้อดื้อยา</small>' : ''}`;
    return ward.editing ? `<button class="bed" type="button" data-bed="${bed}" data-zone="${inZone}" aria-pressed="${inZone}" aria-label="เตียง ${bed} โซนเชื้อดื้อยา">${inside}</button>`
      : `<div class="bed" data-zone="${inZone}">${inside}</div>`;
  };
  const summary = !beds.confirmed ? 'ยังไม่มีใครระบุเตียงในโซนนี้'
    : beds.zone.length ? `โซนเชื้อดื้อยา: เตียง ${beds.zone.join(', ')}` : 'ตอนนี้ไม่มีเตียงในโซนเชื้อดื้อยา';
  return `<div class="part"><div class="part-head"><h3>แผนผังโซนเชื้อดื้อยา</h3></div>
    <p class="zone-line" id="zoneLine">${summary}</p>${beds.note && !ward.editing ? `<p class="zone-note">${esc(beds.note)}</p>` : ''}
    <div class="locks">${Array.from({ length: WardSchema.TOTAL_BEDS / 8 }, (_, lock) => `<div class="lock"><h4>ล็อก ${lock + 1}</h4><div>${Array.from({ length: 8 }, (_, i) => cell(lock * 8 + i + 1)).join('')}</div></div>`).join('')}</div>
    ${ward.editing ? `<div class="save-bar"><label class="field-label">หมายเหตุ (ห้ามใส่ชื่อหรือ HN ผู้ป่วย)<input class="input" id="bedNote" maxlength="400" value="${esc(beds.note)}"></label><button class="btn btn-primary" type="button" id="saveBeds">บันทึกแผนผัง</button></div>` : ''}</div>`;
}

function renderPart(part) {
  const value = partOf(ward.key, part), { label, item } = WardSchema.PARTS[part];
  if (part === 'beds') return RENDER.beds(value);
  const add = ward.editing ? `<div class="tools"><button type="button" data-edit="add" data-part="${part}">+ เพิ่ม${item}</button></div>` : '';
  if (part === 'tables') return `${RENDER.tables(value)}${add}`;
  if (!value.length && !ward.editing) return '';
  const alone = WardSchema.SECTIONS[ward.key].parts.length === 1;   // ชื่อหมวดบอกอยู่แล้ว ไม่ต้องมีหัวข้อซ้ำ
  return `<div class="part">${alone && !ward.editing ? '' : `<div class="part-head"><h3>${label}</h3>${add}</div>`}${value.length ? RENDER[part](value) : '<p class="empty">ยังไม่มีรายการ</p>'}</div>`;
}

function renderContent() {
  const section = WardSchema.SECTIONS[ward.key], saved = ward.sections[ward.key];
  const parts = section.parts.map(renderPart).join('');
  $('content').innerHTML = (saved || ward.editing ? parts : `<p class="empty">ยังไม่มีข้อมูลในหมวดนี้${ward.admin ? ' กด “แก้ไขหมวดนี้” เพื่อเริ่มใส่' : ''}</p>`)
    + (saved ? `<p class="stamp">แก้ล่าสุด ${new Date(saved.version).toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric' })} โดย ${esc(saved.updatedBy)}</p>` : '');
  if (section.parts.includes('tables')) WardCharts.mount($('content'), partOf(ward.key, 'tables'));
}

function render() {
  const section = WardSchema.SECTIONS[ward.key];
  document.title = `${section.label} | Stroke Unit`;
  document.querySelector('.admin').className = `admin ${COLOR[ward.key]}`;
  $('panel').dataset.section = ward.key;
  $('sections').innerHTML = Object.entries(WardSchema.SECTIONS).map(([key, { label }]) => `<a href="#${key}" class="${COLOR[key]}" ${key === ward.key ? 'aria-current="true"' : ''}>${art(key)}<span>${label}</span></a>`).join('');
  $('sections').querySelector('[aria-current]').scrollIntoView({ block: 'nearest', inline: 'center' });
  $('panel').innerHTML = `<div class="panel-head">${art(ward.key)}<div><h2>${section.label}</h2><p>${section.hint}</p></div>
    ${ward.admin && ward.sections ? `<button class="btn" type="button" id="toggleEdit">${ward.editing ? 'เสร็จแล้ว' : 'แก้ไขหมวดนี้'}</button>` : ''}
    ${section.search ? `<input class="input search" type="search" id="search" placeholder="ค้นหาเอกสาร" aria-label="ค้นหาเอกสาร" value="${esc(ward.search)}">` : ''}</div><div id="content"><p class="empty">กำลังโหลด</p></div>`;
  $('search')?.addEventListener('input', () => { ward.search = $('search').value; renderContent(); });
  $('toggleEdit')?.addEventListener('click', () => { if (!mayLeave()) return; ward.editing = !ward.editing; render(); $('toggleEdit').focus(); });
  if (ward.sections) renderContent();
}

/* ---------- ดูรูปขนาดเต็ม ---------- */

let viewing = 0;
function showImage(index) {
  const images = partOf(ward.key, 'images');
  viewing = (index + images.length) % images.length;
  const image = images[viewing];
  $('viewerTitle').textContent = image.title;
  $('viewerImage').src = fileUrl(image.file);
  $('viewerImage').alt = image.title;
  $('viewerPrevious').hidden = $('viewerNext').hidden = images.length < 2;
  setZoom(false);
  if (!$('viewer').open) $('viewer').showModal();
}
function setZoom(on, x = 0.5, y = 0) {
  $('viewer').dataset.zoom = on;
  $('viewerZoom').textContent = on ? 'พอดีจอ' : 'ขยาย';
  const canvas = $('viewerCanvas');
  canvas.scrollTo(on ? canvas.scrollWidth * x - canvas.clientWidth / 2 : 0, on ? canvas.scrollHeight * y - canvas.clientHeight / 2 : 0);
}
const zoomed = () => $('viewer').dataset.zoom === 'true';
$('viewerPrevious').addEventListener('click', () => showImage(viewing - 1));
$('viewerNext').addEventListener('click', () => showImage(viewing + 1));
$('viewerZoom').addEventListener('click', () => setZoom(!zoomed()));
$('viewerClose').addEventListener('click', () => $('viewer').close());
// ขยายตรงจุดที่แตะ คิดจากตัวรูปจริง ไม่ใช่กรอบที่มีขอบว่าง
$('viewerImage').addEventListener('click', (event) => {
  const image = $('viewerImage'), box = image.getBoundingClientRect();
  const scale = Math.min(box.width / image.naturalWidth, box.height / image.naturalHeight);
  const place = (at, start, size, natural) => Math.min(1, Math.max(0, (at - start - (size - natural * scale) / 2) / (natural * scale)));
  setZoom(!zoomed(), place(event.clientX, box.left, box.width, image.naturalWidth), place(event.clientY, box.top, box.height, image.naturalHeight));
});
$('viewer').addEventListener('keydown', (event) => {
  if (zoomed()) return;
  if (event.key === 'ArrowLeft') showImage(viewing - 1);
  if (event.key === 'ArrowRight') showImage(viewing + 1);
});
$('panel').addEventListener('click', (event) => {
  const open = event.target.closest('[data-image]');
  if (open) showImage(Number(open.dataset.image));
});

/* ---------- เริ่มหน้า ---------- */

function mayLeave() {
  if (ward.dirty && !confirm('แผนผังเตียงยังไม่ได้บันทึก ทิ้งที่แก้ไว้เลยไหม')) return false;
  ward.dirty = false;
  return true;
}
document.addEventListener('click', (event) => { if (event.target.closest('#sections a, #siteMenu a') && !mayLeave()) event.preventDefault(); });
window.addEventListener('beforeunload', (event) => { if (ward.dirty) event.preventDefault(); });

function openFromHash() {
  $('viewer').close();   // ปุ่มย้อนกลับของมือถือเปลี่ยนหมวด รูปต้องไม่ค้างบังหน้า
  const wanted = location.hash.slice(1);
  ward.key = Object.hasOwn(WardSchema.SECTIONS, wanted) ? wanted : 'fasttrack';
  render();
}
async function load() {
  const [content, session] = await Promise.all([api('/api/content'), api('/api/session')]);
  ward.sections = content.sections;
  ward.admin = session.role === 'admin';
  if (ward.admin && !document.getElementById('wardEdit')) {
    const script = Object.assign(document.createElement('script'), { id: 'wardEdit', src: '/assets/ward-edit.js' });
    document.body.append(script);
    ward.editing = new URLSearchParams(location.search).has('edit');
  }
  render();
}
window.addEventListener('hashchange', openFromHash);
openFromHash();
load().catch((error) => {
  showError(error);
  $('content').innerHTML = '<p class="empty">เปิดข้อมูลหอไม่ได้ <button class="btn" type="button" onclick="location.reload()">ลองใหม่</button></p>';
});
