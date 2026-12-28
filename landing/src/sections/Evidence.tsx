import { doiUrl, PUBLICATIONS } from '../content';

// จากบทคัดย่อของ Langhorne 2020: ต่อผู้ป่วย 100 คน
const OUTCOMES = [
  { extra: 2, label: 'รอดชีวิตเพิ่มขึ้น' },
  { extra: 6, label: 'ได้กลับไปอยู่บ้านเพิ่มขึ้น' },
  { extra: 6, label: 'ช่วยตัวเองได้เพิ่มขึ้น' }
];

export function Evidence() {
  const source = PUBLICATIONS.find(({ id }) => id === 'langhorne')!;
  return (
    <>
      <h2>ดูแลเป็นทีมในหน่วยเดียว ผลลัพธ์ต่างกันจริง</h2>
      <p className="lead">เทียบกับหอผู้ป่วยแบบอื่น ทุก 100 คนที่ได้ดูแลใน stroke unit ผลที่ 1 ปีเปลี่ยนไปดังนี้</p>
      <ul className="outcomes">
        {OUTCOMES.map(({ extra, label }) => (
          <li key={label}>
            <p><strong>+{extra} คน</strong> {label}</p>
            <div className="hundred" aria-hidden="true">{Array.from({ length: 100 }, (_, i) => <i key={i} data-on={i < extra} />)}</div>
          </li>
        ))}
      </ul>
      <p className="source">ที่มา <a href={doiUrl(source.doi)} target="_blank" rel="noopener noreferrer">{source.author} {source.journal} {source.year}</a></p>
    </>
  );
}
