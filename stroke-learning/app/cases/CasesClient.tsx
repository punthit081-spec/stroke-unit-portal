"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, ClipboardList } from "lucide-react";
import { CaseCard } from "@/components/cards/CaseCard";
import { CaseQuestion } from "@/components/cards/CaseQuestion";
import { FeedbackPanel } from "@/components/cards/FeedbackPanel";
import { GlassPanel } from "@/components/ui/GlassPanel";
import type { StrokeCase } from "@/types/stroke";

const nursingReview: Record<string, { topic: string; label: string }> = {
  swallow: { topic: "dysphagia", label: "การคัดกรองการกลืน" },
  discussion: { topic: "escalation", label: "การแจ้งทีม Stroke" },
  priority: { topic: "fall-prevention", label: "การป้องกันการพลัดตกหกล้ม" },
  warning: { topic: "escalation", label: "สัญญาณเตือนที่ต้องแจ้งทีม" }
};

interface CasesClientProps {
  strokeCases: StrokeCase[];
}

export function CasesClient({ strokeCases }: CasesClientProps) {
  const [selectedCaseId, setSelectedCaseId] = useState(strokeCases[0]?.id ?? "");
  const [answersByCase, setAnswersByCase] = useState<Record<string, Record<string, string>>>({});
  const selectedCase = useMemo(
    () => strokeCases.find((strokeCase) => strokeCase.id === selectedCaseId) ?? strokeCases[0],
    [selectedCaseId, strokeCases]
  );



  if (!selectedCase) {
    return (
      <GlassPanel className="p-5">
        <h1 className="text-2xl font-semibold text-ui-heading">No reviewed case scenarios are published yet.</h1>
        <p className="mt-3 text-sm leading-7 text-ui-text">
          Case content must be reviewed and published before it is shown to learners.
        </p>
      </GlassPanel>
    );
  }

  const answers = answersByCase[selectedCase.id] ?? {};
  const answeredCount = selectedCase.questions.filter((q) => answers[q.id] !== undefined).length;
  const complete = answeredCount > 0 && answeredCount === selectedCase.questions.length;

  return (
    <div className="space-y-6">
      <GlassPanel className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ui-brand">Fictional clinical cases</p>
            <h1 className="mt-2 text-3xl font-semibold text-ui-heading">Case Simulator สำหรับฝึก clinical reasoning</h1>
            <p className="mt-3 max-w-4xl text-sm leading-7 text-ui-text">
              ทุกเคสเป็นสถานการณ์สมมติ ไม่มีข้อมูลผู้ป่วยจริง ใช้เพื่อฝึก localization, nursing priorities
              และการสื่อสารกับทีม stroke เท่านั้น
            </p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-med-amber/25 bg-med-amber/10 px-3 py-2 text-xs font-semibold text-amber-800">
            <AlertTriangle className="size-4" aria-hidden />
            Follow local protocol
          </div>
        </div>
      </GlassPanel>

      <div className="grid gap-6 xl:grid-cols-[340px_1fr]">
        <GlassPanel className="p-4">
          <h2 className="mb-4 text-lg font-semibold text-ui-heading">Case list</h2>
          <div className="space-y-3">
            {strokeCases.map((strokeCase) => (
              <CaseCard
                key={strokeCase.id}
                strokeCase={strokeCase}
                selected={strokeCase.id === selectedCaseId}
                onSelect={() => setSelectedCaseId(strokeCase.id)}
              />
            ))}
          </div>
        </GlassPanel>

        <div className="space-y-5">
          <GlassPanel className="p-5">
            <div className="flex items-center gap-3">
              <div className="grid size-11 place-items-center rounded-xl border border-ui-brand/25 bg-ui-brand/10">
                <ClipboardList className="size-5 text-ui-brand" aria-hidden />
              </div>
              <div>
                <h2 className="text-2xl font-semibold text-ui-heading">{selectedCase.title}</h2>
                {complete && <p className="text-sm text-ui-subtle">{selectedCase.syndrome}</p>}
              </div>
            </div>

            <div className="mt-5 grid gap-4 lg:grid-cols-2">
              <section className="rounded-xl border border-ui-border bg-ui-muted p-4">
                <h3 className="font-semibold text-ui-heading">Presentation</h3>
                <p className="mt-2 text-sm leading-6 text-ui-text">{selectedCase.chiefComplaint}</p>
                <p className="mt-3 text-sm text-ui-brand">Last known well: {selectedCase.lastKnownWell}</p>
                <ul className="mt-3 space-y-2 text-sm leading-6 text-ui-text">
                  {selectedCase.presentingSymptoms.map((symptom) => (
                    <li key={symptom}>{symptom}</li>
                  ))}
                </ul>
              </section>
              <section className="rounded-xl border border-ui-border bg-ui-muted p-4">
                <h3 className="font-semibold text-ui-heading">Exam and safety data</h3>
                <ul className="mt-3 space-y-2 text-sm leading-6 text-ui-text">
                  {selectedCase.neuroFindings.map((finding) => (
                    <li key={finding}>{finding}</li>
                  ))}
                </ul>
                <p className="mt-4 rounded-xl border border-med-amber/20 bg-med-amber/[0.08] p-3 text-sm leading-6 text-amber-800">
                  CT summary: {selectedCase.ctSummary}
                </p>
              </section>
            </div>

            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <section className="rounded-xl border border-ui-border bg-ui-muted p-4">
                <h3 className="font-semibold text-ui-heading">Vital signs</h3>
                <ul className="mt-3 space-y-2 text-sm leading-6 text-ui-text">
                  {selectedCase.vitalSigns.map((vital) => (
                    <li key={vital}>{vital}</li>
                  ))}
                </ul>
              </section>
              <section className="rounded-xl border border-ui-border bg-ui-muted p-4">
                <h3 className="font-semibold text-ui-heading">Risk factors</h3>
                <ul className="mt-3 space-y-2 text-sm leading-6 text-ui-text">
                  {selectedCase.riskFactors.map((risk) => (
                    <li key={risk}>{risk}</li>
                  ))}
                </ul>
              </section>
            </div>
          </GlassPanel>

          <div className="space-y-4">
            <p role="status" className="text-sm text-ui-subtle">ตอบแล้ว {answeredCount} จาก {selectedCase.questions.length} ข้อ · ตอบครบเพื่อดูสรุปเคส</p>
            {selectedCase.questions.map((question) => {
              const topic = nursingReview[question.id];
              const review = question.id === "territory"
                ? { href: `/territories/?region=${encodeURIComponent(selectedCase.likelyTerritory)}#territory-notes`, label: "เขตหลอดเลือดและอาการ" }
                : topic && { href: `/nursing/#topic-${topic.topic}`, label: topic.label };
              return (
              <CaseQuestion
                key={selectedCase.id + question.id}
                review={review}
                question={question}
                selectedAnswer={answers[question.id]}
                onAnswer={(answer) => setAnswersByCase((current) => ({
                  ...current,
                  [selectedCase.id]: { ...current[selectedCase.id], [question.id]: answer }
                }))}
              />
            );
            })}
          </div>

          {complete && <FeedbackPanel strokeCase={selectedCase} />}
        </div>
      </div>
    </div>
  );
}
