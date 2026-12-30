// หน้าแรก: ช่องเข้าใช้งานอยู่ใน index.html ไฟล์นี้เติมวิสัยทัศน์ เรื่องของหอ และข่าว จากเนื้อหาที่ admin ดูแลในหน้าข้อมูลหอ
const NEWS_SHOWN = 5;
const textLines = (text) => String(text || '').split('\n').map((line) => line.trim()).filter(Boolean);

function renderAbout(blocks) {
  const own = blocks.filter((block) => block.group === blocks[0]?.group);   // หมวดแรกคือของหอเอง หมวดถัดไปเป็นของโรงพยาบาล
  const vision = own.find((block) => block.title === 'วิสัยทัศน์');
  if (vision) {
    $('vision').innerHTML = `<small>วิสัยทัศน์</small>${esc(vision.text)}`;
    $('vision').hidden = false;
  }
  const rest = own.filter((block) => block !== vision);
  $('aboutList').innerHTML = rest.map(({ title, text }) => {
    const lines = textLines(text);
    return `<details><summary>${esc(title)}</summary>${lines.length > 1 ? `<ul>${lines.map((line) => `<li>${esc(line)}</li>`).join('')}</ul>` : `<p>${esc(lines[0])}</p>`}</details>`;
  }).join('');
  $('about').hidden = !rest.length;
}

function renderNews(images) {
  $('newsList').innerHTML = images.slice(0, NEWS_SHOWN).map(({ title, date, file }) => `<li><a href="ward.html#news">
    <img src="/api/content/files/${encodeURIComponent(file)}" alt="" loading="lazy">${esc(title)}${date ? `<small>${esc(date)}</small>` : ''}</a></li>`).join('');
  $('news').hidden = !images.length;
}

// โหลดไม่ได้ก็แค่ไม่มีส่วนนี้ ช่องเข้าใช้งานด้านบนยังใช้ได้ครบ
api('/api/content').then(({ sections }) => {
  renderAbout(sections.about?.data.blocks || []);
  renderNews(sections.news?.data.images || []);
}).catch((error) => console.error(error));
