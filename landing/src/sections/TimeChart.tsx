import { scaleLinear } from 'd3-scale';
import { area, line } from 'd3-shape';
import { useState } from 'react';
import { doiUrl, EVOLUTION_HOURS, NEURONS_PER_MINUTE, PUBLICATIONS, TRIAL_WINDOWS } from '../content';
import { useWidth } from '../useWidth';

const HEIGHT = 330, BAR = 26, PLOT_TOP = TRIAL_WINDOWS.length * BAR + 26, BOTTOM = 28;
const lost = (hours: number) => Math.min(hours, EVOLUTION_HOURS) * 60 * NEURONS_PER_MINUTE;
const million = (value: number) => Math.round(value / 1e6).toLocaleString('th-TH');
const duration = (minutes: number) => [Math.floor(minutes / 60) && `${Math.floor(minutes / 60)} ชม.`, (minutes % 60 || !minutes) && `${minutes % 60} นาที`].filter(Boolean).join(' ');

export function TimeChart() {
  const [minutes, setMinutes] = useState(90);
  const [ref, width] = useWidth<HTMLDivElement>();
  const hours = minutes / 60, count = lost(hours), beyond = hours > EVOLUTION_HOURS;
  const x = scaleLinear([0, 24], [0, width]), y = scaleLinear([0, lost(EVOLUTION_HOURS)], [HEIGHT - BOTTOM, PLOT_TOP]);
  const curve = [0, EVOLUTION_HOURS];
  const shape = area<number>().x((h) => x(h)).y0(HEIGHT - BOTTOM).y1((h) => y(lost(h)));
  const edge = line<number>().x((h) => x(h)).y((h) => y(lost(h)));
  const until = [0, Math.min(hours, EVOLUTION_HOURS)];
  const open = TRIAL_WINDOWS.filter(({ from, to }) => hours >= from && hours <= to);
  const saver = PUBLICATIONS.find(({ id }) => id === 'saver')!;

  return (
    <>
      <h2>ทุกนาทีที่รอ นับเป็นเซลล์ประสาทได้</h2>
      <p className="readout" aria-live="polite"><strong>{million(count)} ล้านเซลล์</strong>
        {beyond ? `ค่าเฉลี่ยที่เสียไปเมื่อครบ ${EVOLUTION_HOURS} ชั่วโมง หลังจากนั้นงานวิจัยไม่ได้ประมาณไว้` : `ค่าเฉลี่ยที่เสียไปเมื่อผ่านไป ${duration(minutes)} โดยไม่ได้รักษา`}</p>
      <label className="slider wide">เวลาตั้งแต่เริ่มมีอาการ
        <input type="range" min={0} max={1440} step={15} value={minutes} onChange={(event) => setMinutes(Number(event.target.value))} aria-valuetext={duration(minutes)} />
      </label>
      <div ref={ref} className="chart">
        {width > 0 && (
          <svg width={width} height={HEIGHT} role="img" aria-label={`เซลล์ประสาทที่เสียไปสะสมตามเวลา และช่วงเวลาที่งานวิจัยศึกษา: ${TRIAL_WINDOWS.map((w) => `${w.label} ${w.from}–${w.to} ชั่วโมง`).join(', ')}`}>
            {TRIAL_WINDOWS.map((trial, i) => {
              const on = open.includes(trial), end = x(trial.to), size = end - x(trial.from);
              const full = `${trial.label} ${trial.treatment}`, inside = size > 165 || end + 165 > width;
              const text = inside && size <= 165 ? trial.label : full;
              return (
                <g key={trial.id} transform={`translate(0 ${i * BAR})`} className="trial" data-on={on}>
                  <rect x={x(trial.from)} width={end - x(trial.from) - 1} height={BAR - 5} />
                  <text x={inside ? x(trial.from) + 8 : end + 8} y={15} data-inside={inside}>{text}</text>
                </g>
              );
            })}
            <path className="loss" d={shape(curve) ?? ''} />
            <path className="loss-now" d={shape(until) ?? ''} />
            <path className="loss-edge" d={edge(curve) ?? ''} />
            <text className="mark" x={x(EVOLUTION_HOURS) + 8} y={PLOT_TOP + 10}>{million(lost(EVOLUTION_HOURS))} ล้านเซลล์</text>
            <line className="axis" x1={0} x2={width} y1={HEIGHT - BOTTOM} y2={HEIGHT - BOTTOM} />
            {[0, 6, 12, 18, 24].map((hour) => (
              <text key={hour} className="tick" x={x(hour)} y={HEIGHT - 8} textAnchor={hour === 0 ? 'start' : hour === 24 ? 'end' : 'middle'}>{hour === 24 ? '24 ชม.' : hour}</text>
            ))}
            <line className="cursor" x1={x(hours)} x2={x(hours)} y1={0} y2={HEIGHT - BOTTOM} />
          </svg>
        )}
      </div>
      <p className="source">แถบด้านบนคือช่วงเวลาที่แต่ละงานวิจัยศึกษา ไม่ใช่เกณฑ์ตัดสินการรักษา ตัวเลขเซลล์เป็นค่าเฉลี่ยของหลอดเลือดใหญ่อุดตัน จาก <a href={doiUrl(saver.doi)} target="_blank" rel="noopener noreferrer">Saver 2006</a></p>
    </>
  );
}
