"use client";

import { useId, useState } from "react";
import { cn } from "@/lib/utils";

const stages = [
  { id: "arteriole", title: "1 · หลอดเลือดแดงเล็ก", english: "Arteriole", color: "#fb7185", text: "นำเลือดเข้าสู่เครือข่ายหลอดเลือดฝอย การเปลี่ยนขนาดของหลอดเลือดแดงเล็กมีบทบาทควบคุมการไหลเวียนในเนื้อสมอง" },
  { id: "capillary", title: "2 · หลอดเลือดฝอย", english: "Capillary network", color: "#c4b5fd", text: "เครือข่ายขนาดเล็กภายในเนื้อสมอง เป็นบริเวณสำคัญของการแลกเปลี่ยนออกซิเจนและสารอาหารกับเนื้อเยื่อ" },
  { id: "venule", title: "3 · หลอดเลือดดำเล็ก", english: "Venule", color: "#7dd3fc", text: "รับเลือดจากเครือข่ายหลอดเลือดฝอยและระบายต่อเข้าสู่ระบบหลอดเลือดดำ" }
] as const;

export function MicrocirculationPanel() {
  const [selected, setSelected] = useState(1);
  const uid = useId().replace(/:/g, "");
  const stage = stages[selected];
  const rows = [130, 190, 250, 310];
  return <div className="p-4 sm:p-6" aria-label="มุมขยายจุลไหลเวียน">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><p className="text-[11px] font-semibold tracking-widest text-violet-700">MICROCIRCULATION / CONCEPT VIEW</p><h3 className="mt-2 text-xl font-semibold text-ui-heading">จากหลอดเลือดแดงเล็ก สู่หลอดเลือดฝอย</h3></div>
      <span className="rounded-full border border-violet-300/25 px-3 py-1 text-xs text-violet-700">ภาพขยายเชิงแนวคิด · ไม่แสดงมาตราส่วนจริง</span>
    </div>
    <p className="mt-3 text-sm leading-7 text-ui-text">ภาพนี้ขยายระบบจุลไหลเวียนแยกจากสมอง 3D เพื่อเห็นความต่อเนื่องของหลอดเลือด เลือกแต่ละส่วนเพื่อเรียนรู้หน้าที่</p>
    <div className="mt-4 grid gap-2 sm:grid-cols-3">{stages.map((item, index) => <button type="button" key={item.id} aria-pressed={selected === index} onClick={() => setSelected(index)} className={cn("focus-ring min-h-12 rounded-xl border px-3 py-3 text-left text-sm", selected === index ? "border-violet-200/70 bg-violet-300/15 text-ui-heading" : "border-ui-border text-ui-text hover:bg-ui-muted")}><span aria-hidden style={{ color: item.color }}>● </span>{item.title}</button>)}</div>
    <div className="mt-4 overflow-hidden rounded-2xl border border-ui-border bg-[#101f30]">
      <svg viewBox="0 0 760 430" className="block w-full" role="img" aria-labelledby={`${uid}-title ${uid}-description`}>
        <title id={`${uid}-title`}>แผนผังหลอดเลือดแดงเล็ก ต่อกับเครือข่ายหลอดเลือดฝอย แล้วเข้าสู่หลอดเลือดดำเล็ก</title>
        <desc id={`${uid}-description`}>ลูกศรแสดงทิศทางการไหลโดยสังเขปจากซ้ายไปขวา ส่วนกลางอยู่ในเนื้อสมอง ไม่ใช่ภาพจากผู้ป่วย ไม่ได้แสดงความเร็วหรือปริมาณเลือด</desc>
        <defs>
          <linearGradient id={`${uid}-capillary`}><stop stopColor="#fb7185" /><stop offset=".5" stopColor="#c4b5fd" /><stop offset="1" stopColor="#7dd3fc" /></linearGradient>
          <marker id={`${uid}-arrow`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10Z" fill="#cbd5e1" /></marker>
        </defs>
        <rect x="265" y="82" width="290" height="285" rx="28" fill="#c4b5fd" fillOpacity=".045" stroke="#c4b5fd" strokeOpacity=".2" strokeDasharray="5 7" />
        <text x="410" y="62" textAnchor="middle" fill="#ddd6fe" fontSize="17">เนื้อสมอง / brain tissue</text>
        <g stroke="#fb7185" strokeWidth={selected === 0 ? 14 : 10} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={selected === 0 ? 1 : .8}>
          <path d="M55 220 H175" />
          {rows.map((y) => <path key={y} d={`M175 220 C210 220 210 ${y} 290 ${y}`} />)}
        </g>
        <g stroke={`url(#${uid}-capillary)`} strokeWidth={selected === 1 ? 5 : 3} fill="none" strokeLinecap="round" opacity={selected === 1 ? 1 : .7}>
          {rows.map((y) => <path key={y} d={`M290 ${y} Q310 ${y - 15} 330 ${y} T390 ${y} T470 ${y} T530 ${y}`} />)}
          {[0, 1, 2].flatMap((row) => [330, 390, 470].map((x) => <path key={`${row}-${x}`} d={`M${x} ${rows[row]} C${x + 20} ${rows[row] + 22} ${x - 20} ${rows[row + 1] - 22} ${x} ${rows[row + 1]}`} />))}
        </g>
        <g stroke="#7dd3fc" strokeWidth={selected === 2 ? 14 : 10} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={selected === 2 ? 1 : .8}>
          {rows.map((y) => <path key={y} d={`M530 ${y} C585 ${y} 595 220 625 220`} />)}
          <path d="M625 220 H710" />
        </g>
        <g stroke="#cbd5e1" strokeWidth="2" fill="none" markerEnd={`url(#${uid}-arrow)`}><path d="M70 260 H135" /><path d="M645 260 H705" /></g>
        <g fill="#e2e8f0" fontSize="17" textAnchor="middle"><text x="140" y="390">Arteriole</text><text x="410" y="390">Capillaries</text><text x="650" y="390">Venule</text></g>
      </svg>
    </div>
    <div className="mt-4 grid gap-4 lg:grid-cols-2">
      <div className="rounded-xl border border-violet-200/25 bg-violet-300/5 p-4" aria-live="polite"><p className="text-xs font-semibold text-violet-700">{stage.english}</p><h4 className="mt-1 text-lg font-semibold text-ui-heading">{stage.title}</h4><p className="mt-2 text-sm leading-7 text-ui-text">{stage.text}</p></div>
      <div className="rounded-xl border border-ui-border p-4"><h4 className="text-sm font-semibold text-ui-heading">แยกจากแขนงเจาะลึกในโมเดล 3D</h4><p className="mt-2 text-sm leading-7 text-ui-text">Perforating arteries เป็นหลอดเลือดแดงแขนงเล็กที่เข้าสู่เนื้อสมอง ยังไม่ใช่เครือข่ายหลอดเลือดฝอยในภาพนี้ จำนวนและขนาดเส้นที่วาดใช้เพื่ออธิบายแนวคิดเท่านั้น</p></div>
    </div>
    <p className="mt-4 text-xs leading-6 text-ui-subtle">สีและลูกศรช่วยอ่านภาพ ไม่แทนค่าความอิ่มตัวออกซิเจน ความเร็วเลือด หรือผลจำลองภาวะขาดเลือด · <a className="focus-ring rounded text-ui-brand underline" href="https://www.ncbi.nlm.nih.gov/books/NBK53086/" target="_blank" rel="noreferrer">อ้างอิง: The Cerebral Circulation</a></p>
  </div>;
}
