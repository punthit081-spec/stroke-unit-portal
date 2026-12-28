"use client";

import { useRef, useState } from "react";
import { NIHSS_MAX, nihssItems, nihssQuestions, nihssRules, practicePatient, practiceTotal } from "@/data/nihss";
import { sources } from "@/data/sources";
import { useLearningStore } from "@/stores/learningStore";
import { LessonPage, Section } from "./LessonPage";
import { OptionButton, Quiz, ResultBox } from "./Quiz";

function PracticePatient() {
  const [index, setIndex] = useState(0);
  const [picks, setPicks] = useState<string[]>([]);
  const top = useRef<HTMLDivElement>(null);
  const finish = useLearningStore((state) => state.finish);
  const steps = practicePatient.steps, step = steps[index], item = nihssItems.find((entry) => entry.code === step?.code);
  const picked = picks[index], correct = picks.filter((value, i) => value === steps[i].answer).length;
  const mine = picks.reduce((sum, value) => sum + (Number(value) || 0), 0);
  const next = () => {
    if (index + 1 === steps.length) finish("nihss", correct, steps.length);
    setIndex(index + 1);
    top.current?.focus({ preventScroll: true }); top.current?.scrollIntoView({ block: "start" });
  };

  return <div ref={top} tabIndex={-1} className="scroll-mt-32 outline-none">
    <p className="border-l-2 border-ui-brand pl-4 leading-7">{practicePatient.intro}</p>
    <ol className="mt-5 grid grid-cols-8 gap-px border border-ui-border bg-ui-border sm:[grid-template-columns:repeat(15,minmax(0,1fr))]" aria-label="ความคืบหน้ารายข้อ">
      {steps.map((entry, i) => <li key={entry.code} aria-current={i === index ? "step" : undefined} className={`py-1.5 text-center text-xs tabular-nums ${i === index ? "bg-ui-brand text-white" : "bg-white text-ui-text"}`}>
        <span className="block">{entry.code}</span><span className={`block font-semibold ${i !== index && picks[i] !== undefined && picks[i] !== entry.answer ? "text-[#c62a2f]" : ""}`}>{picks[i] ?? "–"}</span></li>)}
    </ol>
    {!step || !item ? <div className="mt-6 grid gap-6 lg:grid-cols-2">
      <ResultBox score={correct} total={steps.length} onRestart={() => { setIndex(0); setPicks([]); }} />
      <div className="border border-ui-border bg-white p-6">
        <p className="text-sm text-ui-subtle">คะแนน NIHSS ที่คุณให้</p><p className="mt-1 text-4xl font-semibold tabular-nums">{mine}</p>
        <p className="mt-3 leading-7">คะแนนที่ถูกคือ {practiceTotal} จากเต็ม {NIHSS_MAX} อาการทั้งหมดเข้ากับ MCA ซ้าย (M1) ตัน</p>
      </div>
    </div> : <div className="mt-6 grid gap-6 lg:grid-cols-2">
      <div>
        <p className="text-sm text-ui-subtle">ข้อ {item.code} · {item.english}</p>
        <h3 className="mt-1 text-2xl font-semibold">{item.name}</h3>
        <p className="mt-2 leading-7 text-ui-text">วิธีตรวจ: {item.how}</p>
        <p className="mt-5 bg-white p-4 text-lg leading-8 outline outline-1 outline-ui-border">{step.finding}</p>
      </div>
      <div>
        <p className="mb-3 font-semibold">ให้กี่คะแนน</p>
        <div className="grid gap-2">{item.scores.map((score) => <OptionButton key={score.value} text={`${score.value} · ${score.meaning}`} disabled={picked !== undefined}
          state={picked === undefined ? "idle" : score.value === step.answer ? "right" : score.value === picked ? "wrong" : "muted"}
          onClick={() => setPicks([...picks.slice(0, index), score.value])} />)}</div>
        <div aria-live="polite">{picked !== undefined && <div className="mt-4 bg-ui-muted p-4">
          <p className="font-semibold">{picked === step.answer ? "ถูกต้อง" : `ข้อนี้ได้ ${step.answer}`}</p>
          <p className="mt-1 leading-7">{step.why}</p>
          <p className="mt-2 text-sm leading-6 text-ui-text">กติกา: {item.rule}</p>
          <button type="button" onClick={next} className="focus-ring mt-4 min-h-11 bg-ui-brand px-6 font-medium text-white hover:bg-ui-brandHover">{index + 1 === steps.length ? "ดูผลรวม" : "ข้อต่อไป"}</button>
        </div>}</div>
      </div>
    </div>}
  </div>;
}

export function NihssLesson() {
  return <LessonPage id="nihss" sources={[{ ...sources.nihss, note: "ก่อนใช้จริงให้ยึดฉบับทางการและการ์ดภาพของหอ" }]}>
    <Section title="กติกาก่อนเริ่ม">
      <ul className="grid gap-px border border-ui-border bg-ui-border sm:grid-cols-2">{nihssRules.map((rule) => <li key={rule} className="bg-white p-4 leading-7">{rule}</li>)}</ul>
      <p className="mt-3 text-sm leading-6 text-ui-subtle">คะแนนเต็ม {NIHSS_MAX} บทนี้ไม่ใช่การสอบรับรองผู้ประเมิน NIHSS</p>
    </Section>
    <Section id="exercise" title="ให้คะแนนผู้ป่วยสมมติครบทุกข้อ" intro="อ่านสิ่งที่ตรวจพบแล้วเลือกคะแนน ผลจากส่วนนี้ใช้นับว่าผ่านบท"><PracticePatient /></Section>
    <Section title="กติกาที่พลาดบ่อย" intro="ข้อเสริม ไม่นับคะแนนผ่านบท"><Quiz questions={nihssQuestions} /></Section>
    <Section title="เกณฑ์ทุกข้อ" intro="เปิดดูทีละข้อเมื่อต้องการทบทวน">
      <div className="border-t border-ui-border">{nihssItems.map((item) => <details key={item.code} className="group border-b border-ui-border bg-white">
        <summary className="focus-ring flex min-h-14 cursor-pointer items-center gap-4 px-4 py-3"><span className="w-8 font-semibold tabular-nums text-ui-brand">{item.code}</span><span className="flex-1"><span className="font-semibold">{item.name}</span> <span className="text-sm text-ui-subtle">{item.english}</span></span><span aria-hidden className="text-ui-subtle group-open:rotate-45">+</span></summary>
        <div className="px-4 pb-5 sm:pl-16"><p className="leading-7">{item.how}</p>
          <table className="mt-3 w-full text-left text-[15px]"><tbody>{item.scores.map((score) => <tr key={score.value} className="border-t border-ui-border align-top"><th scope="row" className="w-12 py-2 font-semibold tabular-nums">{score.value}</th><td className="py-2 leading-6">{score.meaning}</td></tr>)}</tbody></table>
          <p className="mt-3 text-sm leading-6 text-ui-text">กติกา: {item.rule}</p></div>
      </details>)}</div>
    </Section>
  </LessonPage>;
}
