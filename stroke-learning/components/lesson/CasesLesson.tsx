"use client";

import { useRef, useState } from "react";
import { LazyStage } from "@/components/atlas/LazyStage";
import { strokeCases, caseStepTotal, type StrokeCase } from "@/data/cases";
import { sources } from "@/data/sources";
import { useLearningStore } from "@/stores/learningStore";
import { LessonPage, Section } from "./LessonPage";
import { OptionButton, ResultBox } from "./Quiz";

interface Played { tries: number[][] }

function CasePlayer({ item, played, onChange }: { item: StrokeCase; played: Played; onChange: (next: Played, finished: boolean) => void }) {
  const [step, setStep] = useState(Math.min(played.tries.length, item.steps.length));
  const top = useRef<HTMLDivElement>(null);
  const current = item.steps[step], tries = played.tries[step] ?? [], solved = Boolean(current) && tries.includes(current.answer);
  const last = tries[tries.length - 1];
  const choose = (choice: number) => {
    const next = [...played.tries]; next[step] = [...tries, choice];
    onChange({ tries: next }, choice === current.answer && step + 1 === item.steps.length);
  };
  const advance = () => { setStep(step + 1); top.current?.focus({ preventScroll: true }); top.current?.scrollIntoView({ block: "start" }); };

  return <div ref={top} tabIndex={-1} className="scroll-mt-32 outline-none">
    <p className="max-w-3xl border-l-2 border-ui-brand pl-4 leading-7">{item.intro}</p>
    <ol className="mt-6">
      {item.steps.slice(0, step).map((past, i) => <li key={past.time} className="border-t border-ui-border py-4 sm:grid sm:grid-cols-[11rem_1fr] sm:gap-6">
        <p className="text-sm text-ui-subtle">{past.time}</p>
        <div><p className="leading-7">{past.situation}</p><p className="mt-1 leading-7 text-ui-text"><strong className="font-semibold">สิ่งที่ทำ</strong> {past.choices[past.answer].text}{played.tries[i]?.length > 1 && <span className="text-ui-subtle"> (ลอง {played.tries[i].length} ครั้ง)</span>}</p></div>
      </li>)}
    </ol>
    {current ? <div className="border border-ui-border bg-white p-5 sm:p-7">
      <p className="text-sm font-semibold text-ui-brand">{current.time}</p>
      <p className="mt-2 text-lg leading-8">{current.situation}</p>
      <dl className="mt-5 grid gap-px border border-ui-border bg-ui-border sm:grid-cols-3">{current.vitals.map((vital) => <div key={vital.label} className="bg-white p-4">
        <dt className="text-sm text-ui-subtle">{vital.label}</dt><dd className={`mt-1 text-xl font-semibold tabular-nums ${vital.alert ? "text-[#c62a2f]" : ""}`}>{vital.value}{vital.alert && <span className="sr-only"> ผิดปกติ</span>}</dd></div>)}</dl>
      <h3 className="mt-6 text-xl font-semibold">{current.prompt}</h3>
      <div className="mt-3 grid gap-2">{current.choices.map((choice, i) => <OptionButton key={choice.text} text={choice.text} disabled={solved || tries.includes(i)} onClick={() => choose(i)}
        state={tries.includes(i) ? (i === current.answer ? "right" : "wrong") : solved ? "muted" : "idle"} />)}</div>
      <div aria-live="polite">{last !== undefined && <div className="mt-4 bg-ui-muted p-4">
        <p className="font-semibold">{solved ? "ผลที่ตามมา" : "ลองใหม่"}</p><p className="mt-1 leading-7">{current.choices[last].result}</p>
        {solved && <button type="button" onClick={advance} className="focus-ring mt-4 min-h-11 bg-ui-brand px-6 font-medium text-white hover:bg-ui-brandHover">{step + 1 === item.steps.length ? "จบเคส" : "เวลาผ่านไป"}</button>}
      </div>}</div>
    </div> : <div className="grid gap-px border border-ui-border bg-ui-border lg:grid-cols-2">
      <div className="bg-white p-6"><h3 className="text-xl font-semibold">สรุปเคสนี้</h3><p className="mt-3 text-lg leading-8">{item.lesson}</p></div>
      <LazyStage className="h-[320px] bg-white" mode="surface" view={item.site === "vertebral" ? "back" : item.side === "L" ? "left" : "right"} site={item.site} side={item.side} />
    </div>}
  </div>;
}

export function CasesLesson() {
  const [open, setOpen] = useState(0);
  const [round, setRound] = useState(0);
  const [played, setPlayed] = useState<Record<string, Played>>({});
  const finish = useLearningStore((state) => state.finish);
  const isDone = (all: Record<string, Played>, item: StrokeCase) => item.steps.every((step, i) => all[item.id]?.tries[i]?.includes(step.answer));
  const count = (all: Record<string, Played>) => strokeCases.reduce((sum, item) => sum + item.steps.filter((step, i) => all[item.id]?.tries[i]?.[0] === step.answer).length, 0);
  const allDone = strokeCases.every((item) => isDone(played, item)), item = strokeCases[open];

  return <LessonPage id="cases" sources={[sources.ais2026, sources.aisSummary, sources.nurse]}>
    <Section id="exercise" title="เลือกเคส" intro="ผู้ป่วยทุกคนในบทนี้เป็นผู้ป่วยสมมติ เลือกผิดได้ ระบบจะบอกผลที่ตามมาแล้วให้ลองใหม่ แต่จะนับคะแนนจากครั้งแรก">
      <div className="grid gap-px border border-ui-border bg-ui-border md:grid-cols-3">{strokeCases.map((entry, i) => <button key={entry.id} type="button" aria-pressed={i === open} onClick={() => setOpen(i)}
        className={`focus-ring p-5 text-left ${i === open ? "bg-ui-brand text-white" : "bg-white hover:bg-[#f3f6ff]"}`}><span className={`block text-sm ${i === open ? "text-white/85" : "text-ui-subtle"}`}>{isDone(played, entry) ? "ทำจบแล้ว" : `${entry.steps.length} ช่วงเวลา`}</span><span className="mt-1 block text-lg font-semibold leading-7">{entry.title}</span></button>)}</div>
      <div className="mt-8"><CasePlayer key={`${item.id}-${round}`} item={item} played={played[item.id] ?? { tries: [] }} onChange={(next, ended) => {
        const all = { ...played, [item.id]: next }; setPlayed(all);
        if (ended && strokeCases.every((entry) => isDone(all, entry))) finish("cases", count(all), caseStepTotal);
      }} /></div>
      {allDone && <div className="mt-8"><ResultBox score={count(played)} total={caseStepTotal} onRestart={() => { setPlayed({}); setOpen(0); setRound(round + 1); }} /></div>}
    </Section>
  </LessonPage>;
}
