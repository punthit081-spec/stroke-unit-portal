"use client";

import { useState } from "react";
import { avoid24h, bedsideQuestions, bedsideTopics, bpLimits, checksIn, checkTimes, monitoring, redFlags, treatmentQuestions } from "@/data/care";
import { sources } from "@/data/sources";
import { LessonPage, Section, Segmented } from "./LessonPage";
import { Quiz } from "./Quiz";

function MonitoringTimeline() {
  const [hour, setHour] = useState(1);
  const band = monitoring.find((item) => hour < item.to) ?? monitoring[monitoring.length - 1];
  const done = checkTimes.filter((minute) => minute <= hour * 60).length;
  return <div className="border border-ui-border bg-white p-5 sm:p-7">
    <div className="grid gap-5 sm:grid-cols-3">
      <div><p className="text-sm text-ui-subtle">เวลาหลังให้ยา</p><p className="mt-1 text-3xl font-semibold tabular-nums">{hour} <span className="text-lg font-normal">ชั่วโมง</span></p></div>
      <div><p className="text-sm text-ui-subtle">ตรวจ neuro sign และวัด BP</p><p className="mt-1 text-3xl font-semibold text-ui-brand">{band.text}</p></div>
      <div><p className="text-sm text-ui-subtle">ครบรอบตรวจแล้ว</p><p className="mt-1 text-3xl font-semibold tabular-nums">{done} <span className="text-lg font-normal">จาก {checkTimes.length} รอบ</span></p></div>
    </div>
    <div className="mt-7" aria-hidden>
      <div className="relative h-14 border-b border-ui-heading">{checkTimes.map((minute) => <span key={minute} className={`absolute bottom-0 w-[2px] ${minute <= hour * 60 ? "bg-ui-brand" : "bg-[#b9c0cc]"}`} style={{ left: `${(minute / 1440) * 100}%`, height: minute <= 120 ? 48 : minute <= 480 ? 34 : 22 }} />)}</div>
    </div>
    <input type="range" min={0} max={24} step={1} value={hour} onChange={(event) => setHour(Number(event.target.value))} aria-label="เวลาหลังให้ยา เป็นชั่วโมง" aria-valuetext={`${hour} ชั่วโมง ตรวจ${band.text}`} className="mt-2 h-11 w-full accent-[#004cff]" />
    <div className="flex justify-between text-xs tabular-nums text-ui-subtle" aria-hidden><span>0</span><span>6</span><span>12</span><span>18</span><span>24 ชม.</span></div>
    <table className="mt-6 w-full text-left"><thead className="text-sm text-ui-subtle"><tr><th className="py-2 font-normal">ช่วงเวลา</th><th className="py-2 font-normal">ความถี่</th><th className="py-2 text-right font-normal">จำนวนรอบ</th></tr></thead>
      <tbody>{monitoring.map((item) => <tr key={item.label} className={`border-t border-ui-border ${item === band ? "font-semibold" : ""}`}><td className="py-2.5 tabular-nums">{item.label}</td><td className="py-2.5">{item.text}</td><td className="py-2.5 text-right tabular-nums">{checksIn(item)}</td></tr>)}</tbody></table>
  </div>;
}

export function TreatmentLesson() {
  return <LessonPage id="after-treatment" sources={[sources.ais2026, sources.aisSummary, { ...sources.nurse, note: "ความถี่การตรวจมาจากแหล่งนี้ ให้เทียบกับ protocol ของหอ" }]}>
    <Section title="ตรวจถี่แค่ไหน" intro="เลื่อนเวลาเพื่อดูรอบตรวจหลังให้ยาละลายลิ่มเลือด รอบตรวจหลัง EVT ให้ใช้ตาม protocol ของหอ"><MonitoringTimeline /></Section>
    <Section title="BP ต้องอยู่เท่าไร">
      <div className="grid gap-px border border-ui-border bg-ui-border md:grid-cols-3">{bpLimits.map((item) => <div key={item.when} className="bg-white p-5"><p className="text-sm text-ui-subtle">{item.when}</p><p className="mt-2 text-xl font-semibold leading-8">{item.limit}</p><p className="mt-2 text-[15px] leading-7 text-ui-text">{item.why}</p></div>)}</div>
      <p className="mt-3 text-sm leading-6 text-ui-subtle">หน่วย mmHg ผู้ป่วยที่ไม่ได้ยาและไม่ได้ทำ EVT ใช้เกณฑ์ต่างกัน ให้ถามแพทย์เป็นรายคน</p>
    </Section>
    <Section title="อาการที่ต้องรายงานทันที" intro="พบเพียงข้อเดียวก็รายงาน ไม่รอรอบตรวจถัดไป">
      <div className="grid gap-px border border-ui-border bg-ui-border lg:grid-cols-3">{redFlags.map((flag) => <div key={flag.title} className="bg-white p-5"><h3 className="text-lg font-semibold">{flag.title}</h3>
        <ul className="mt-3 space-y-2 leading-7">{flag.signs.map((text) => <li key={text} className="border-l-2 border-[#c62a2f] pl-3">{text}</li>)}</ul>
        <h4 className="mt-5 font-semibold">ทำทันที</h4><ol className="mt-2 list-decimal space-y-1.5 pl-5 leading-7">{flag.action.map((text) => <li key={text}>{text}</li>)}</ol></div>)}</div>
    </Section>
    <Section title="สิ่งที่เลี่ยงใน 24 ชั่วโมงแรก"><ul className="divide-y divide-ui-border border-y border-ui-border">{avoid24h.map((text) => <li key={text} className="py-3 leading-7">{text}</li>)}</ul></Section>
    <Section id="exercise" title="แบบฝึก"><Quiz lesson="after-treatment" questions={treatmentQuestions} /></Section>
  </LessonPage>;
}

export function BedsideLesson() {
  const [topic, setTopic] = useState(bedsideTopics[0].id);
  const current = bedsideTopics.find((item) => item.id === topic) ?? bedsideTopics[0];
  return <LessonPage id="bedside" sources={[sources.ais2026, sources.aisSummary, sources.rehab2026, sources.mobility]}>
    <Section title="หกเรื่องที่ต้องดูทุกเวร">
      <Segmented label="หัวข้อ" value={topic} options={bedsideTopics.map((item) => ({ value: item.id, label: item.title }))} onChange={setTopic} />
      <div className="mt-4 border border-ui-border bg-white p-5 sm:p-7" aria-live="polite">
        <p className="max-w-3xl text-xl font-semibold leading-9">{current.rule}</p>
        <ul className="mt-5 space-y-3 leading-7">{current.points.map((text) => <li key={text} className="border-l-2 border-ui-brand pl-3">{text}</li>)}</ul>
        <p className="mt-6 border-l-2 border-[#c62a2f] pl-3 leading-7"><strong className="font-semibold">รายงานเมื่อ</strong> {current.report}</p>
      </div>
    </Section>
    <Section id="exercise" title="แบบฝึก"><Quiz lesson="bedside" questions={bedsideQuestions} /></Section>
  </LessonPage>;
}
