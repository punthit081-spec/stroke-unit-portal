import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Territories } from './sections/Territories';
import { TimeChart } from './sections/TimeChart';
import type { ParticleStage } from './stage/ParticleStage';

gsap.registerPlugin(ScrollTrigger);

// ตำแหน่งของโครงสร้างในแต่ละตอน [แนวนอน, แนวตั้ง] จอกว้างอยู่ฝั่งตรงข้ามเนื้อหา จอแคบอยู่เหนือเนื้อหา
const WIDE: [number, number][] = [[0.44, 0], [0.44, 0], [-0.5, 0]];
const NARROW: [number, number] = [0, 0.42];
// จอแคบ: ชื่อหออยู่กลางช่องว่างใต้ช่องล็อกอิน ไม่ว่าจอจะสูงเท่าไร
function belowLogin(): [number, number] {
  const login = document.querySelector('.hero-body')!.getBoundingClientRect().bottom + scrollY;
  return [0, -Math.min(login, innerHeight) / innerHeight];
}
const CHAPTERS = [
  { id: 'brain', side: 'left', figure: 'ภาพที่ 2 สมองแบบนามธรรม' },
  { id: 'time', side: 'right', figure: 'ภาพที่ 3 ปมทอรัส เส้นเดียวที่วนไม่มีจุดจบ' }
] as const;
const MOTION_KEY = 'stroke-landing-motion';

function initiallyPaused() {
  try {
    const saved = localStorage.getItem(MOTION_KEY);
    if (saved) return saved === 'off';
  } catch { /* เก็บค่าไม่ได้ก็ใช้ค่าของเครื่อง */ }
  return matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function App() {
  const [stage, setStage] = useState<ParticleStage | null>(null);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(initiallyPaused);
  const root = useRef<HTMLDivElement>(null);

  // three.js โหลดแยกหลังหน้าเปิดแล้ว การเข้าสู่ระบบจึงไม่ต้องรอ
  useEffect(() => {
    let created: ParticleStage | null = null, stopped = false;
    const canvas = document.getElementById('stage') as HTMLCanvasElement;
    Promise.all([import('./stage/ParticleStage'), document.fonts.load('700 40px "IBM Plex Sans Thai"').catch(() => null)]).then(([module]) => {
      if (stopped) return;
      created = new module.ParticleStage(canvas);
      created.setPaused(paused);
      created.prepare();
      setStage(created);
    }).catch((error) => { console.warn('ไม่แสดงภาพ 3 มิติ:', error); canvas.hidden = true; });
    return () => { stopped = true; created?.dispose(); };
  }, []);

  useEffect(() => { stage?.setPaused(paused); }, [stage, paused]);

  useEffect(() => {
    if (!stage) return;
    const query = matchMedia('(min-width: 900px)');
    const apply = () => stage.setShifts(query.matches ? WIDE : [belowLogin(), NARROW, NARROW]);
    apply();
    addEventListener('resize', apply);
    return () => removeEventListener('resize', apply);
  }, [stage]);

  useLayoutEffect(() => {
    const parts = new Array(CHAPTERS.length).fill(0), state = { value: 0 };
    const glide = gsap.quickTo(state, 'value', { duration: 0.7, ease: 'power2.out', onUpdate: () => stage?.setProgress(state.value) });
    const update = () => {
      const progress = parts.reduce((sum, part) => sum + part, 0);
      setActive(Math.round(progress));
      if (paused) { state.value = Math.round(progress); stage?.setProgress(state.value); } else glide(progress);
    };
    const context = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('.chapter').forEach((chapter, i) => {
        ScrollTrigger.create({
          trigger: chapter, start: 'top 85%', end: 'top 15%',
          onUpdate: (self) => { parts[i] = self.progress; update(); },
          onRefresh: (self) => { parts[i] = self.progress; update(); }
        });
      });
    }, root);
    // กราฟและรายการเปลี่ยนความสูงได้ ตำแหน่งของตอนถัดไปต้องคิดใหม่
    const observer = new ResizeObserver(() => ScrollTrigger.refresh());
    root.current!.querySelectorAll('.chapter-body').forEach((body) => observer.observe(body));
    return () => { observer.disconnect(); context.revert(); glide.tween.kill(); };
  }, [stage, paused]);

  const toggle = () => {
    try { localStorage.setItem(MOTION_KEY, paused ? 'on' : 'off'); } catch { /* ใช้ได้เฉพาะครั้งนี้ */ }
    setPaused(!paused);
  };
  const bodies = [<Territories stage={stage} active={active === 1} />, <TimeChart />];
  return (
    <>
      {createPortal(<button type="button" className="link-button" onClick={toggle} hidden={!stage}>{paused ? 'เล่นภาพ' : 'หยุดภาพ'}</button>, document.getElementById('motion')!)}
      <div ref={root}>
        {CHAPTERS.map(({ id, side, figure }, i) => (
          <section className={`chapter ${side}`} id={id} key={id} data-stage>
            <div className="chapter-body">{bodies[i]}</div>
            <p className="figure-caption" data-stage>{figure}</p>
          </section>
        ))}
      </div>
    </>
  );
}
