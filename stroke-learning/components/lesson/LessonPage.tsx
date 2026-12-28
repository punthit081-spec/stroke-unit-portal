"use client";

import Link from "next/link";
import { useEffect, type ReactNode } from "react";
import { lessonById, lessons, physicianReviewed, type LessonId } from "@/data/lessons";
import type { Source } from "@/data/sources";
import { useLearningStore } from "@/stores/learningStore";

export function LessonPage({ id, sources, children }: { id: LessonId; sources: Source[]; children: ReactNode }) {
  const lesson = lessonById(id), next = lessons.find((item) => item.order === lesson.order + 1);
  const ready = useLearningStore((state) => state.ready), visit = useLearningStore((state) => state.visit);
  useEffect(() => { if (ready) visit(id); }, [ready, id, visit]);
  return <article>
    <header className="max-w-3xl">
      <h1 className="text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{lesson.title}</h1>
      <p className="mt-3 text-lg leading-8 text-ui-text">{lesson.summary}</p>
      {!physicianReviewed && <p className="mt-4 border-l-2 border-[#b45309] pl-3 text-sm leading-6 text-[#7c3a06]">เนื้อหานี้รอแพทย์ของหอตรวจ ใช้ฝึกเท่านั้น การดูแลจริงให้ทำตามคำสั่งแพทย์และ protocol ของหอ</p>}
    </header>
    {children}
    <footer className="mt-16 border-t border-ui-border pt-6 text-sm leading-6 text-ui-subtle">
      <h2 className="font-semibold text-ui-heading">แหล่งข้อมูล</h2>
      <ul className="mt-2 space-y-1">{sources.map((source) => <li key={source.href}><a className="focus-ring underline decoration-ui-border underline-offset-4 hover:text-ui-brand" href={source.href} target="_blank" rel="noreferrer">{source.label}</a>{source.note && ` ${source.note}`}</li>)}</ul>
      {next && <Link href={next.href} className="focus-ring mt-8 flex items-center justify-between gap-4 border border-ui-border bg-white px-5 py-4 text-base font-semibold text-ui-heading hover:border-ui-brand">
        <span><span className="block text-sm font-normal text-ui-subtle">บทต่อไป</span>{next.title}</span><span aria-hidden className="text-ui-brand">→</span>
      </Link>}
    </footer>
  </article>;
}

export function Section({ title, intro, children, id }: { title: string; intro?: string; children: ReactNode; id?: string }) {
  return <section id={id} className="mt-14 scroll-mt-32">
    <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
    {intro && <p className="mt-2 max-w-3xl leading-7 text-ui-text">{intro}</p>}
    <div className="mt-6">{children}</div>
  </section>;
}

export function Segmented<T extends string>({ label, value, options, onChange, tone = "light" }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (value: T) => void; tone?: "light" | "dark" }) {
  return <div role="group" aria-label={label} className="flex flex-wrap gap-1 sm:gap-1.5">
    {options.map((option) => <button key={option.value} type="button" aria-pressed={value === option.value} onClick={() => onChange(option.value)}
      className={`focus-ring min-h-11 border px-2 text-sm sm:px-3.5 font-medium transition-colors ${value === option.value ? "border-ui-brand bg-ui-brand text-white" : tone === "dark" ? "border-white/30 bg-black/50 text-white hover:border-white" : "border-ui-border bg-white text-ui-text hover:border-ui-brand"}`}>{option.label}</button>)}
  </div>;
}
