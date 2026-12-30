// กราฟของตัวเลขรายปีในหน้าข้อมูลหอ วาดเป็น SVG ตามความกว้างจริง ตัวหนังสือจึงขนาดเท่าเดิมทุกจอ
// ทุกค่ามีตัวเลขกำกับบนกราฟ และดูเป็นตารางได้ใต้กราฟ
const WardCharts = (() => {
  const number = (value) => value.toLocaleString('th-TH');
  const known = (row) => row.values.filter((value) => value !== null);
  const isCount = (row) => ['ราย', 'ครั้ง', 'คน', ''].includes(row.unit || '') && known(row).every(Number.isInteger);
  const isPartial = (column) => /ครึ่ง|ถึง/.test(column);   // ปีที่ข้อมูลยังไม่ครบ เทียบกับปีเต็มตรงๆ ไม่ได้
  const yearOf = (column) => { const [year, ...rest] = column.split(' '); return [year, rest.join(' ')]; };

  // เทียบเป้าหมายได้เฉพาะเมื่อเขียนทิศทางไว้ (<, ≤, >, ≥) ตัวเลขเปล่าไม่บอกว่ามากหรือน้อยดีกว่า จึงตัดสินเฉพาะตอนเท่ากันพอดี
  function reached(target, value) {
    const goal = WardSchema.targetNumber(target);
    if (goal === null || value === undefined || value === null) return null;
    const sign = String(target).trim().match(/^(<=|>=|[<>≤≥])/)?.[1];
    if (!sign) return value === goal ? true : null;
    return { '<': value < goal, '≤': value <= goal, '<=': value <= goal, '>': value > goal, '≥': value >= goal, '>=': value >= goal }[sign];
  }

  // แต่ละตารางเลือกหน้าตาจากข้อมูล: รวมกราฟเดียว, กราฟละตัวชี้วัด, สรุปค่าคงที่ หรือแถบคะแนนของปีเดียว
  function plan(table) {
    if (table.columns.length === 1) return { form: 'meters' };
    const { rows } = table;
    const together = rows.length >= 2 && rows.length <= 3 && rows.every((row) => row.unit && row.unit === rows[0].unit && !row.target);
    if (together) return { form: 'together' };
    const steady = rows.filter((row) => new Set(known(row)).size <= 1);
    return { form: 'cards', steady, moving: rows.filter((row) => !steady.includes(row)) };
  }

  const status = (ok) => (ok === null ? '' : `<span class="goal" data-ok="${ok}">${ok ? '✓ ถึงเป้าหมาย' : '! ยังไม่ถึงเป้าหมาย'}</span>`);
  const goalText = (row) => (row.target ? `<span class="goal-key">เป้าหมาย ${esc(row.target)}</span>` : '');

  function card(row, table, tableIndex) {
    const last = row.values.findLastIndex((value) => value !== null);
    return `<li class="chart"><h4>${esc(row.name)}</h4>
      <p class="latest"><strong>${number(row.values[last])}</strong> ${esc(row.unit || '')}<small>ปี ${esc(table.columns[last])}</small></p>
      <p class="goals">${goalText(row)}${status(reached(row.target, row.values[last]))}</p>
      <div class="plot" data-table="${tableIndex}" data-row="${table.rows.indexOf(row)}"></div></li>`;
  }

  function steadyItem(row, table) {
    const values = known(row), years = table.columns.filter((column, i) => row.values[i] !== null);
    return `<li><strong>${values.length ? number(values[0]) : '–'}${row.unit === 'ร้อยละ' && values.length ? '%' : ''}</strong><div><h4>${esc(row.name)}</h4>
      <p>${values.length ? (years.length === 1 ? `มีข้อมูลเฉพาะปี ${esc(years[0])}` : `เท่ากันทุกปี ${esc(years[0])}–${esc(years.at(-1))}`) : 'ไม่มีข้อมูล'}${row.unit && row.unit !== 'ร้อยละ' ? ` · ${esc(row.unit)}` : ''}</p>
      <p class="goals">${goalText(row)}${status(reached(row.target, values[0]))}</p></div></li>`;
  }

  function html(table, tableIndex) {
    const { form, steady, moving } = plan(table);
    if (form === 'meters') {
      return `<ul class="meters">${table.rows.map((row) => `<li><h4>${esc(row.name)}</h4><strong>${row.values[0] === null ? '–' : number(row.values[0])}</strong>
        <span class="meter" aria-hidden="true"><i style="width:${Math.min(100, Math.max(0, row.values[0] || 0))}%"></i></span></li>`).join('')}</ul>`;
    }
    if (form === 'together') {
      return `<div class="chart wide"><ul class="legend">${table.rows.map((row, i) => `<li data-series="${i}">${esc(row.name)}</li>`).join('')}<li class="unit">หน่วย: ${esc(table.rows[0].unit)}</li></ul>
        <div class="plot" data-table="${tableIndex}" data-row="all"></div></div>`;
    }
    return `${moving.length ? `<ul class="charts">${moving.map((row) => card(row, table, tableIndex)).join('')}</ul>` : ''}
      ${steady.length ? `<ul class="steady">${steady.map((row) => steadyItem(row, table)).join('')}</ul>` : ''}`;
  }

  /* ---------- วาด ---------- */

  function draw(box, table) {
    const all = box.dataset.row === 'all', rows = all ? table.rows : [table.rows[box.dataset.row]];
    const width = box.clientWidth, height = all ? 300 : 176;
    if (!width) return;
    const partial = table.columns.map(isPartial), hasNote = partial.some(Boolean);
    const top = 26, bottom = height - (hasNote ? 42 : 26), band = width / table.columns.length;
    const goal = all ? null : WardSchema.targetNumber(rows[0].target);
    const max = Math.max(...rows.flatMap(known), goal || 0) || 1;
    const x = (i) => band * (i + 0.5), y = (value) => bottom - (value / max) * (bottom - top);
    const columns = !all && isCount(rows[0]);
    let marks = '';
    if (goal) marks += `<line class="goal-line" x1="0" x2="${width}" y1="${y(goal)}" y2="${y(goal)}"/>`;
    rows.forEach((row, series) => {
      let shape = '', labels = '', path = '';
      row.values.forEach((value, i) => {
        if (value === null) { path += ' '; labels += `<text class="none" x="${x(i)}" y="${bottom - 8}">–</text>`; return; }
        const at = y(value);
        if (columns) {
          const w = Math.min(28, band * 0.56), r = Math.min(4, bottom - at);
          if (value > 0) shape += `<path class="column" data-partial="${partial[i]}" d="M${x(i) - w / 2} ${bottom}V${at + r}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}V${bottom}z"/>`;
        } else {
          path += `${path === '' || path.endsWith(' ') ? 'M' : 'L'}${x(i)} ${at}`;
          shape += `<circle data-partial="${partial[i]}" cx="${x(i)}" cy="${at}" r="4.5"/>`;
        }
        // เส้นอื่นอยู่ชิดเหนือจุดนี้ ย้ายตัวเลขลงใต้จุดไม่ให้ทับกัน
        const crowded = rows.some((other) => other !== row && other.values[i] !== null && other.values[i] >= value && at - y(other.values[i]) < 40);
        // จุดต่ำกว่าปีข้างเคียง เส้นจะพาดผ่านด้านบน ตัวเลขจึงอยู่ใต้จุดถ้ามีที่พอ
        const beside = [row.values[i - 1], row.values[i + 1]].filter((other) => other !== null && other !== undefined);
        const dip = !columns && beside.length > 0 && beside.every((other) => y(other) < at - 6) && at + 26 < bottom
          && rows.every((other) => other === row || other.values[i] === null || other.values[i] >= value || y(other.values[i]) - at > 40);
        labels += `<text class="value" x="${x(i)}" y="${crowded || dip ? at + 21 : at - 10}">${number(value)}</text>`;
      });
      marks += `<g data-series="${series}">${path.trim() ? `<path class="line" d="${path}"/>` : ''}${shape}${labels}</g>`;
    });
    const years = table.columns.map((column, i) => { const [year, note] = yearOf(column); return `<text class="year" x="${x(i)}" y="${bottom + 19}">${esc(year)}</text>${note ? `<text class="year note" x="${x(i)}" y="${bottom + 35}">${esc(note)}</text>` : ''}`; }).join('');
    const bands = table.columns.map((column, i) => `<rect class="band" data-column="${i}" x="${band * i}" y="0" width="${band}" height="${height}"/>`).join('');
    box.innerHTML = `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" aria-hidden="true">${bands}<line class="base" x1="0" x2="${width}" y1="${bottom}" y2="${bottom}"/>${marks}${years}</svg>`;
  }

  // กล่องบอกค่าตอนชี้: ปี ค่าของทุกเส้น และเป้าหมาย
  function tip(box, table, column) {
    const rows = box.dataset.row === 'all' ? table.rows : [table.rows[box.dataset.row]];
    const note = document.createElement('div');
    note.className = 'tip';
    const add = (tag, text) => { const node = document.createElement(tag); node.textContent = text; note.append(node); };
    add('b', `ปี ${table.columns[column]}`);
    for (const row of rows) add('span', `${row.values[column] === null ? 'ไม่มีข้อมูล' : `${number(row.values[column])} ${row.unit || ''}`}${rows.length > 1 ? `  ${row.name}` : ''}`);
    if (rows.length === 1 && rows[0].target) add('span', `เป้าหมาย ${rows[0].target}`);
    box.append(note);
    const center = (box.clientWidth / table.columns.length) * (column + 0.5);
    note.style.left = `${Math.min(box.clientWidth - note.offsetWidth, Math.max(0, center - note.offsetWidth / 2))}px`;
  }

  let watcher;
  function mount(root, tables) {
    watcher?.disconnect();
    watcher = new ResizeObserver((entries) => entries.forEach(({ target }) => draw(target, tables[target.dataset.table])));
    root.querySelectorAll('.plot').forEach((box) => {
      watcher.observe(box);
      let shown = null;
      const clear = () => { shown = null; box.querySelector('.tip')?.remove(); };
      box.addEventListener('pointermove', (event) => {
        const column = event.target.dataset?.column ?? Math.floor((event.clientX - box.getBoundingClientRect().left) / (box.clientWidth / tables[box.dataset.table].columns.length));
        if (column === shown || !tables[box.dataset.table].columns[column]) return;
        clear(); shown = column; tip(box, tables[box.dataset.table], Number(column));
      });
      box.addEventListener('pointerleave', clear);
    });
  }

  return { html, mount, plan, reached };
})();

if (typeof module !== 'undefined') module.exports = WardCharts;
