import { useEffect, useState } from 'react';
import type { Formation } from '../stage/formations';
import type { ParticleStage } from '../stage/ParticleStage';
import { DEFAULTS, MAX_COUNT, MIN_COUNT, type Settings } from '../stage/settings';

const FORMATION_LABELS: Record<Formation, string> = {
  random: 'กระจายสุ่ม', network: 'เครือข่ายประสาท', brain: 'สมอง', knot: 'ปมทอรัส', helix: 'เกลียวคู่', cube: 'ลูกบาศก์ข้อมูล', wordmark: 'ชื่อหอผู้ป่วย'
};
type Dial = Exclude<keyof Settings, 'formation'>;
const DIALS: { key: Dial; label: string; min: number; max: number; step: number; show: (value: number) => string }[] = [
  { key: 'count', label: 'จำนวนอนุภาค', min: MIN_COUNT, max: MAX_COUNT, step: 1000, show: (v) => v.toLocaleString('th-TH') },
  { key: 'attraction', label: 'แรงดึงเข้ารูปทรง', min: 1, max: 60, step: 1, show: String },
  { key: 'link', label: 'ระยะที่จุดเชื่อมกัน', min: 0, max: 0.6, step: 0.02, show: (v) => v.toFixed(2) },
  { key: 'noise', label: 'ความแรงของ noise', min: 0, max: 0.6, step: 0.01, show: (v) => v.toFixed(2) },
  { key: 'speed', label: 'ความเร็ว', min: 0.1, max: 3, step: 0.1, show: (v) => `${v.toFixed(1)}×` }
];
const START: Settings = { ...DEFAULTS, formation: 'cube' };
const PRESETS: { name: string; settings: Settings }[] = [
  { name: 'ผลึก', settings: { count: 50000, attraction: 55, link: 0.14, noise: 0, speed: 0.7, formation: 'cube' } },
  { name: 'เซลล์คุยกัน', settings: { count: 26000, attraction: 14, link: 0.42, noise: 0.08, speed: 1, formation: 'network' } },
  { name: 'ความคิดฟุ้ง', settings: { count: 50000, attraction: 7, link: 0.2, noise: 0.42, speed: 1.4, formation: 'brain' } },
  { name: 'ลมวน', settings: { count: 40000, attraction: 4, link: 0.1, noise: 0.24, speed: 2.4, formation: 'knot' } }
];

export function Playground({ stage, active, paused }: { stage: ParticleStage | null; active: boolean; paused: boolean }) {
  const [settings, setSettings] = useState(START);
  const [count, setCount] = useState(0);
  // ค่าที่ปรับมีผลเฉพาะตอนอยู่ในส่วนนี้ ส่วนอื่นของหน้าเล่าเรื่องต่อได้ตามเดิม
  useEffect(() => { stage?.setSettings(active ? settings : DEFAULTS); }, [stage, active, settings]);
  useEffect(() => stage?.onCount(setCount), [stage]);
  const same = (a: Settings, b: Settings) => (Object.keys(a) as (keyof Settings)[]).every((key) => a[key] === b[key]);

  return (
    <>
      <h2>ทดลองกับโครงสร้างนี้</h2>
      <p className="lead">ทุกค่ามีผลกับภาพทันที ลากเพื่อหมุน คลิกเพื่อส่งคลื่น</p>
      {!stage && <p className="notice-inline">เครื่องนี้แสดงภาพ 3 มิติไม่ได้ ส่วนอื่นของเว็บใช้ได้ตามปกติ</p>}
      {stage && paused && <p className="notice-inline">ภาพหยุดอยู่ กด “เล่นภาพ” ด้านบนเพื่อเห็นการเคลื่อนไหว</p>}
      <fieldset disabled={!stage} className="playground">
        <legend className="sr-only">ค่าของการจำลอง</legend>
        <div className="presets" role="group" aria-label="ชุดค่าสำเร็จรูป">
          {PRESETS.map(({ name, settings: preset }) => <button key={name} type="button" className="btn" aria-pressed={same(settings, preset)} onClick={() => setSettings(preset)}>{name}</button>)}
        </div>
        <label className="slider"><span>รูปทรง</span>
          <select className="input" value={settings.formation!} onChange={(event) => setSettings({ ...settings, formation: event.target.value as Formation })}>
            {Object.entries(FORMATION_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        {DIALS.map(({ key, label, min, max, step, show }) => (
          <label className="slider" key={key}><span>{label}<output>{show(settings[key])}</output></span>
            <input type="range" min={min} max={max} step={step} value={settings[key]} aria-valuetext={show(settings[key])} onChange={(event) => setSettings({ ...settings, [key]: Number(event.target.value) })} />
          </label>
        ))}
        <button type="button" className="btn" disabled={same(settings, START)} onClick={() => setSettings(START)}>กลับค่าเริ่มต้น</button>
      </fieldset>
      {stage && <p className="source">กำลังวาด {count.toLocaleString('th-TH')} จุด{count < settings.count ? ' ลดลงให้พอดีกับกำลังของเครื่องนี้' : ''}</p>}
    </>
  );
}
