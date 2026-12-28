"use client";

import { useRef, useState, type ReactNode } from "react";
import { Check, X } from "lucide-react";
import type { LessonId } from "@/data/lessons";
import type { Question } from "@/data/questions";
import { hasPassed } from "@/lib/learningProgress";
import { cn } from "@/lib/utils";
import { useLearningStore } from "@/stores/learningStore";

export function OptionButton({ text, state, onClick, disabled }: { text: string; state: "idle" | "right" | "wrong" | "muted"; onClick: () => void; disabled?: boolean }) {
  return <button type="button" onClick={onClick} disabled={disabled} className={cn(
    "focus-ring flex min-h-12 w-full items-start gap-3 border px-4 py-3 text-left text-[15px] leading-6 transition-colors",
    state === "idle" && "border-ui-border bg-white hover:border-ui-brand hover:bg-[#f3f6ff]",
    state === "right" && "border-[#0a7d4b] bg-[#eaf7f0] text-ui-heading", state === "wrong" && "border-[#c62a2f] bg-[#fdf0f0] text-ui-heading",
    state === "muted" && "border-ui-border bg-white text-ui-subtle")}>
    <span className="flex-1">{text}</span>
    {state === "right" && <Check className="mt-0.5 size-5 shrink-0 text-[#0a7d4b]" aria-label="ถูก" />}
    {state === "wrong" && <X className="mt-0.5 size-5 shrink-0 text-[#c62a2f]" aria-label="ไม่ถูก" />}
  </button>;
}

export function ResultBox({ score, total, onRestart }: { score: number; total: number; onRestart: () => void }) {
  const passed = hasPassed({ best: score, total, attempts: 1 });
  return <div className="border border-ui-border bg-white p-6">
    <p className="text-sm text-ui-subtle">ตอบถูกตั้งแต่ครั้งแรก</p>
    <p className="mt-1 text-4xl font-semibold tabular-nums">{score}<span className="text-xl text-ui-subtle"> จาก {total} ข้อ</span></p>
    <p className="mt-3 leading-7">{passed ? "ผ่านบทนี้แล้ว" : "ยังไม่ผ่าน ต้องตอบถูกอย่างน้อย 80% ทบทวนเนื้อหาแล้วลองใหม่ได้ไม่จำกัดครั้ง"}</p>
    <button type="button" onClick={onRestart} className="focus-ring mt-4 min-h-11 border border-ui-brand px-5 font-medium text-ui-brand hover:bg-[#f3f6ff]">ทำใหม่</button>
  </div>;
}

export function Quiz({ lesson, questions, visual }: { lesson?: LessonId; questions: Question[]; visual?: (question: Question, answered: boolean) => ReactNode }) {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const finish = useLearningStore((state) => state.finish);
  const question = questions[index], answered = picked !== null;

  const choose = (option: number) => { if (answered) return; setPicked(option); if (option === question.answer) setScore(score + 1); };
  const next = () => {
    if (index + 1 === questions.length) { if (lesson) finish(lesson, score, questions.length); setDone(true); }
    else { setIndex(index + 1); setPicked(null); }
    top.current?.focus({ preventScroll: true }); top.current?.scrollIntoView({ block: "start" });
  };
  const restart = () => { setIndex(0); setPicked(null); setScore(0); setDone(false); };

  return <div ref={top} tabIndex={-1} className="scroll-mt-32 outline-none">
    {done ? <ResultBox score={score} total={questions.length} onRestart={restart} /> : <>
      <div className="flex items-center gap-4 text-sm text-ui-subtle">
        <span className="shrink-0 tabular-nums">ข้อ {index + 1} จาก {questions.length}</span>
        <progress className="learning-progress h-1 w-full" value={index + (answered ? 1 : 0)} max={questions.length} aria-label="ความคืบหน้าแบบฝึก" />
      </div>
      <div className={cn("mt-5", question.image && visual && "grid gap-6 lg:grid-cols-2")}>
        {question.image && visual?.(question, answered)}
        <div>
          {question.scene && <p className="mb-3 border-l-2 border-ui-brand pl-4 leading-7 text-ui-text">{question.scene}</p>}
          <h3 className="text-xl font-semibold leading-8">{question.prompt}</h3>
          <div className="mt-4 grid gap-2">
            {question.options.map((option, i) => <OptionButton key={option} text={option} disabled={answered} onClick={() => choose(i)}
              state={!answered ? "idle" : i === question.answer ? "right" : i === picked ? "wrong" : "muted"} />)}
          </div>
          <div aria-live="polite">{answered && <div className="mt-4 bg-ui-muted p-4">
            <p className="font-semibold">{picked === question.answer ? "ถูกต้อง" : "ยังไม่ถูก"}</p>
            <p className="mt-1 leading-7 text-ui-text">{question.explain}</p>
            <button type="button" onClick={next} className="focus-ring mt-4 min-h-11 bg-ui-brand px-6 font-medium text-white hover:bg-ui-brandHover">{index + 1 === questions.length ? "ดูผล" : "ข้อต่อไป"}</button>
          </div>}</div>
        </div>
      </div>
    </>}
  </div>;
}
