"use client";

import { LazyStage } from "@/components/atlas/LazyStage";
import { brainQuestions } from "@/data/brainQuiz";
import { sources } from "@/data/sources";
import { BrainWorkspace } from "./BrainWorkspace";
import { LessonPage, Section } from "./LessonPage";
import { Quiz } from "./Quiz";

export function BrainLesson() {
  return <LessonPage id="brain" sources={[sources.ais2026, { ...sources.nihss, note: "ใช้เทียบชื่ออาการ" }]}>
    <div className="mt-8"><BrainWorkspace /></div>
    <Section id="exercise" title="แบบฝึก" intro="มีทั้งข้ออ่านภาพ CTA จำลอง และข้อจับคู่อาการกับหลอดเลือด">
      <Quiz lesson="brain" questions={brainQuestions} visual={(question, answered) => question.image && <LazyStage key={question.id} className="h-[340px] sm:h-[440px]" mode="mip" view={question.image.view} region={question.image.region ?? "head"}
        site={question.image.site} side={question.image.side} showTerritory={answered} bones={false} />} />
    </Section>
  </LessonPage>;
}
