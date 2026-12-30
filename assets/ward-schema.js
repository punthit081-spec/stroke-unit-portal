// โครงของหน้า "ข้อมูลหอ" ใช้ร่วมกันสามที่: เซิร์ฟเวอร์ตรวจก่อนบันทึก หน้าเว็บใช้วาด และฟอร์มของ admin ใช้สร้างช่องกรอก
// เพิ่มช่องหรือหมวดใหม่ให้แก้ที่ไฟล์นี้ที่เดียว ไฟล์นี้เปิดอ่านได้โดยไม่ล็อกอิน ห้ามใส่เนื้อหาจริงของหอ
const WardSchema = (() => {
  const TOTAL_BEDS = 32;
  const title = { key: 'title', label: 'ชื่อ', required: true, max: 200 };
  const note = { key: 'note', label: 'คำอธิบาย (ไม่บังคับ)', max: 400 };

  // แต่ละชนิดเป็นรายการของช่องกรอก ยกเว้น tables กับ beds ที่มีหน้าตาเฉพาะ
  const PARTS = {
    images: { label: 'รูป', item: 'รูป', max: 60, fields: [title, { key: 'date', label: 'วันที่หรือปี (ไม่บังคับ)', max: 60 }, note, { key: 'file', label: 'ไฟล์รูป', type: 'file', required: true }] },
    links: { label: 'ลิงก์', item: 'ลิงก์', max: 200, fields: [title, { key: 'group', label: 'หมวด (ไม่บังคับ)', max: 80, suggest: true }, note, { key: 'url', label: 'ที่อยู่ลิงก์', type: 'url', required: true, max: 1000 }] },
    scores: { label: 'คะแนนล่าสุด', item: 'คะแนน', max: 30, fields: [title, { key: 'score', label: 'คะแนน (ร้อยละ)', type: 'number', required: true, min: 0, limit: 100 }, note] },
    positions: { label: 'ผังตำแหน่ง', item: 'ตำแหน่ง', max: 30, fields: [{ ...title, label: 'ตำแหน่ง' }, { key: 'names', label: 'รายชื่อ บรรทัดละหนึ่งคน (ไม่บังคับ)', type: 'lines', max: 4000 }] },
    blocks: { label: 'ข้อความ', item: 'หัวข้อ', max: 60, fields: [title, { key: 'group', label: 'หมวด (ไม่บังคับ)', max: 80, suggest: true }, { key: 'text', label: 'ข้อความ ขึ้นบรรทัดใหม่เพื่อแยกข้อ', type: 'lines', required: true, max: 6000 }] },
    tables: { label: 'ตัวเลขรายปี', item: 'ตาราง', max: 20 },
    beds: { label: 'แผนผังโซนเชื้อดื้อยา' }
  };

  const SECTIONS = {
    fasttrack: { label: 'Fast Track', hint: 'แตะที่รูปเพื่อดูขนาดเต็ม', parts: ['images', 'links'] },
    documents: { label: 'คลังเอกสาร', hint: 'CPG, WI, SP, มาตรฐาน HA จริยธรรม 5 ส. และรายงานการประชุม', parts: ['links'], search: true },
    kpi: { label: 'ตัวชี้วัด', hint: 'เส้นประคือเป้าหมาย สีจางหรือจุดโปร่งคือปีที่ข้อมูลยังไม่ครบ แต่ละกราฟใช้มาตราส่วนของตัวเอง', parts: ['tables', 'links'] },
    ic: { label: 'ควบคุมการติดเชื้อ', hint: 'เตียงที่อยู่ในโซนเชื้อดื้อยาตอนนี้ และจำนวนการติดเชื้อรายปี', parts: ['beds', 'tables', 'images', 'links'] },
    quality: { label: 'คุณภาพการพยาบาล', hint: 'การบันทึกตาม ICD10-TM และ NQA', parts: ['tables', 'links'] },
    risk: { label: 'ความเสี่ยง', hint: 'Risk Profile ของหอ แตะที่รูปเพื่อดูขนาดเต็ม', parts: ['images', 'links'] },
    voice: { label: 'ความพึงพอใจ', hint: 'คะแนนล่าสุดจากแบบประเมินของโรงพยาบาล', parts: ['scores', 'links'] },
    team: { label: 'ผังตำแหน่ง', hint: 'เรียงตามสายบังคับบัญชา', parts: ['positions'] },
    about: { label: 'วิสัยทัศน์และพันธกิจ', hint: 'ของหอ กลุ่มภารกิจด้านการพยาบาล และโรงพยาบาล', parts: ['blocks'] },
    news: { label: 'ข่าวและสวัสดิการ', hint: 'กิจกรรมของคนในหอ', parts: ['images'] }
  };

  const FILE_NAME = /^[a-z0-9][a-z0-9-]{2,80}\.(jpg|png|webp)$/;
  const fail = (message) => { throw new Error(message); };
  const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

  function text(value, label, { max, required } = {}) {
    if (value === undefined || value === null) value = '';
    if (typeof value !== 'string') fail(`${label} ต้องเป็นข้อความ`);
    const clean = value.replace(/\r\n?/g, '\n').trim();
    if (required && !clean) fail(`ต้องกรอก${label}`);
    if (clean.length > max) fail(`${label} ยาวเกินไป ใส่ได้ไม่เกิน ${max} ตัวอักษร`);
    return clean;
  }

  function cleanField(field, value) {
    const label = field.label.replace(/ \(ไม่บังคับ\)$/, '');
    if (field.type === 'number') {
      const number = typeof value === 'string' && value.trim() ? Number(value) : value;
      if (typeof number !== 'number' || !Number.isFinite(number)) fail(`${label} ต้องเป็นตัวเลข`);
      if (number < field.min || number > field.limit) fail(`${label} ต้องอยู่ระหว่าง ${field.min} ถึง ${field.limit}`);
      return number;
    }
    if (field.type === 'file') {
      if (typeof value !== 'string' || !value) fail('ต้องเลือกไฟล์รูป');
      if (!FILE_NAME.test(value)) fail('ชื่อไฟล์รูปไม่ถูกต้อง');
      return value;
    }
    const clean = text(value, label, field);
    if (field.type === 'url') {
      let protocol = '';
      try { protocol = new URL(clean).protocol; } catch { /* ไม่ใช่ URL */ }
      // กัน javascript: และ data: ที่จะรันโค้ดตอนมีคนกด
      if (protocol !== 'https:' && protocol !== 'http:') fail('ลิงก์ต้องขึ้นต้นด้วย https://');
    }
    return clean;
  }

  function cleanItem(part, item) {
    if (!isObject(item)) fail('รูปแบบข้อมูลไม่ถูกต้อง');
    return Object.fromEntries(PARTS[part].fields.map((field) => [field.key, cleanField(field, item[field.key])]));
  }

  function cleanTable(table) {
    if (!isObject(table) || !Array.isArray(table.columns) || !Array.isArray(table.rows)) fail('รูปแบบตารางไม่ถูกต้อง');
    if (!table.columns.length || table.columns.length > 12) fail('ตารางต้องมี 1 ถึง 12 คอลัมน์');
    if (!table.rows.length || table.rows.length > 60) fail('ตารางต้องมี 1 ถึง 60 แถว');
    const columns = table.columns.map((column) => text(column, 'หัวคอลัมน์', { max: 40, required: true }));
    if (new Set(columns).size !== columns.length) fail('หัวคอลัมน์ซ้ำกัน');
    return {
      title: text(table.title, 'ชื่อตาราง', { max: 200, required: true }),
      note: text(table.note, 'คำอธิบาย', { max: 600 }),
      columns,
      rows: table.rows.map((row) => {
        if (!isObject(row) || !Array.isArray(row.values) || row.values.length !== columns.length) fail('จำนวนตัวเลขไม่ตรงกับจำนวนคอลัมน์');
        const name = text(row.name, 'ชื่อตัวชี้วัด', { max: 300, required: true });
        return {
          name, unit: text(row.unit, 'หน่วย', { max: 40 }), target: text(row.target, 'เป้าหมาย', { max: 40 }),
          values: row.values.map((value) => {
            if (value === null || value === '') return null;   // ไม่มีข้อมูล ไม่เท่ากับศูนย์
            const number = typeof value === 'string' ? Number(value.replace(/,/g, '')) : value;
            if (typeof number !== 'number' || !Number.isFinite(number) || number < 0) fail(`ตัวเลขของ "${name}" ไม่ถูกต้อง`);
            return number;
          })
        };
      })
    };
  }

  function cleanBeds(beds) {
    if (!isObject(beds) || !Array.isArray(beds.zone)) fail('รูปแบบแผนผังเตียงไม่ถูกต้อง');
    if (beds.zone.some((bed) => !Number.isInteger(bed) || bed < 1 || bed > TOTAL_BEDS)) fail(`เตียงต้องอยู่ระหว่าง 1 ถึง ${TOTAL_BEDS}`);
    // confirmed = admin เคยบันทึกแล้ว ใช้แยก "ไม่มีเตียงในโซน" ออกจาก "ยังไม่มีใครระบุ"
    return { zone: [...new Set(beds.zone)].sort((a, b) => a - b), note: text(beds.note, 'หมายเหตุ', { max: 400 }), confirmed: beds.confirmed === true };
  }

  const emptyPart = (part) => (part === 'beds' ? { zone: [], note: '', confirmed: false } : []);

  // คืนข้อมูลที่มีเฉพาะช่องที่รู้จัก หรือ throw ข้อความที่แสดงให้ admin อ่านได้
  function cleanSection(key, data) {
    if (!Object.hasOwn(SECTIONS, key)) fail('ไม่มีหมวดนี้');
    if (!isObject(data)) fail('รูปแบบข้อมูลไม่ถูกต้อง');
    return Object.fromEntries(SECTIONS[key].parts.map((part) => {
      const value = data[part] ?? emptyPart(part);
      if (part === 'beds') return [part, cleanBeds(value)];
      if (!Array.isArray(value)) fail('รูปแบบข้อมูลไม่ถูกต้อง');
      if (value.length > PARTS[part].max) fail(`${PARTS[part].label} มีได้ไม่เกิน ${PARTS[part].max} รายการ`);
      return [part, value.map((item) => (part === 'tables' ? cleanTable(item) : cleanItem(part, item)))];
    }));
  }

  const filesIn = (data) => (data?.images || []).map((image) => image.file);

  // ตัวเลขแรกในข้อความเป้าหมาย เช่น "≥ 80" ใช้วาดเส้นเป้าหมาย
  function targetNumber(target) {
    const match = String(target || '').replace(/,/g, '').match(/\d+(\.\d+)?/);
    return match ? Number(match[0]) : null;
  }

  return { TOTAL_BEDS, PARTS, SECTIONS, FILE_NAME, cleanSection, emptyPart, filesIn, targetNumber };
})();

if (typeof module !== 'undefined') module.exports = WardSchema;
