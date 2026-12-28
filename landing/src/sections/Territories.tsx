import { useEffect, useRef, useState } from 'react';
import { TERRITORIES } from '../content';
import type { ParticleStage } from '../stage/ParticleStage';

export function Territories({ stage, active }: { stage: ParticleStage | null; active: boolean }) {
  const [index, setIndex] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const territory = TERRITORIES[index];
  useEffect(() => { stage?.setRegion(active ? territory.id : null); }, [stage, active, territory.id]);

  const move = (event: React.KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (index + step + TERRITORIES.length) % TERRITORIES.length;
    setIndex(next);
    tabs.current[next]?.focus();
  };
  return (
    <>
      <h2>อาการบอกได้ว่าเกิดที่ไหน</h2>
      <p className="lead">เลือกหลอดเลือด แล้วดูบริเวณสมองที่เกี่ยวข้องเปลี่ยนเป็นสีน้ำเงิน</p>
      <div className="tabs" role="tablist" aria-label="หลอดเลือดสมอง" onKeyDown={move}>
        {TERRITORIES.map(({ id, short, name }, i) => (
          <button key={id} ref={(node) => { tabs.current[i] = node; }} role="tab" type="button" id={`tab-${id}`} aria-label={`${short} ${name}`}
            aria-selected={i === index} aria-controls="territory" tabIndex={i === index ? 0 : -1} onClick={() => setIndex(i)}>{short}</button>
        ))}
      </div>
      <div className="territory" role="tabpanel" id="territory" aria-labelledby={`tab-${territory.id}`}>
        <h3>{territory.name}</h3>
        <p className="english" lang="en">{territory.english}</p>
        <ul>{territory.signs.map((sign) => <li key={sign}>{sign}</li>)}</ul>
      </div>
      <p className="source">แบบย่อเพื่อการเรียนรู้ อาการจริงต่างกันไปในแต่ละคน</p>
      <div className="elearning">
        <h3 lang="en">Stroke E-learning</h3>
        <p>แผนที่หลอดเลือด จำลองสมองขาดเลือด NIHSS การพยาบาล stroke และฝึกเคส</p>
        <a className="btn btn-primary" href="/learning/">เข้าเรียน</a>
        <small>เข้าสู่ระบบก่อนเข้าเรียน</small>
      </div>
    </>
  );
}
