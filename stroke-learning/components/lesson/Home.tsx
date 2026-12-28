"use client";

import Link from "next/link";
import { LazyStage } from "@/components/atlas/LazyStage";
import { lessonById, lessons } from "@/data/lessons";
import { hasPassed } from "@/lib/learningProgress";
import { useLearningStore } from "@/stores/learningStore";

export function Home() {
  const { progress, ready, storageAvailable, reset } = useLearningStore();
  const passed = lessons.filter((lesson) => hasPassed(progress.results[lesson.id])).length;
  const resume = progress.lastVisited && !hasPassed(progress.results[progress.lastVisited]) ? lessonById(progress.lastVisited) : lessons.find((lesson) => !hasPassed(progress.results[lesson.id])) ?? lessons[0];
  const started = progress.lastVisited !== null;
  return <>
    <section className="grid items-center gap-8 lg:grid-cols-[1fr_1.15fr]">
      <div>
        <h1 className="text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">Stroke E-learning</h1>
        <p className="mt-4 max-w-xl text-lg leading-8 text-ui-text">เรียนจากสมองและหลอดเลือด ไปจนถึงการตัดสินใจข้างเตียง บทละ 10–20 นาที ผ่านบทเมื่อตอบแบบฝึกถูกตั้งแต่ครั้งแรกอย่างน้อย 80%</p>
        <Link href={resume.href} className="focus-ring mt-7 inline-flex min-h-12 items-center bg-ui-brand px-7 font-medium text-white hover:bg-ui-brandHover">{started ? "เรียนต่อ" : "เริ่มเรียน"}: {resume.short}</Link>
        <p className="mt-4 text-sm tabular-nums text-ui-subtle" aria-live="polite">{ready ? `ผ่านแล้ว ${passed} จาก ${lessons.length} บท` : "\u00a0"}</p>
      </div>
      <LazyStage className="h-[320px] border border-ui-border sm:h-[440px]" mode="surface" view="oblique" arteries={false} />
    </section>
    <section className="mt-14"><h2 className="text-2xl font-semibold tracking-tight">บทเรียน</h2>
      <ol className="mt-5 border-t border-ui-border">{lessons.map((lesson) => {
        const result = progress.results[lesson.id];
        return <li key={lesson.id} className="border-b border-ui-border"><Link href={lesson.href} className="focus-ring group grid gap-x-6 gap-y-1 py-6 sm:grid-cols-[3rem_1fr_auto] sm:items-baseline">
          <span className="text-2xl font-semibold tabular-nums text-ui-brand">{lesson.order}</span>
          <span><span className="block text-xl font-semibold group-hover:text-ui-brand">{lesson.title}</span><span className="mt-1 block max-w-2xl leading-7 text-ui-text">{lesson.summary}</span></span>
          <span className="text-sm tabular-nums text-ui-subtle">{hasPassed(result) ? <span className="font-semibold text-[#0a7d4b]">ผ่าน {result?.best}/{result?.total}</span> : result ? `ทำได้ ${result.best}/${result.total} ยังไม่ผ่าน` : `ประมาณ ${lesson.minutes} นาที`}</span>
        </Link></li>;
      })}</ol>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-4 text-sm leading-6 text-ui-subtle">
        <p>{storageAvailable ? "ผลเก็บไว้ในเครื่องนี้เท่านั้น ถ้าใช้เครื่องร่วมกัน ผลจะรวมกัน" : "เครื่องนี้ไม่ให้บันทึกผล ผลจะหายเมื่อปิดหน้านี้"}</p>
        {Object.keys(progress.results).length > 0 && <button type="button" onClick={() => { if (window.confirm("ล้างผลการเรียนทั้งหมดในเครื่องนี้หรือไม่")) reset(); }} className="focus-ring min-h-11 px-2 underline underline-offset-4 hover:text-ui-brand">ล้างผลในเครื่องนี้</button>}
      </div>
    </section>
  </>;
}
