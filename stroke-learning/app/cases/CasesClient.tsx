"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, ClipboardList } from "lucide-react";
import { CaseCard } from "@/components/cards/CaseCard";
import { CaseQuestion } from "@/components/cards/CaseQuestion";
import { FeedbackPanel } from "@/components/cards/FeedbackPanel";
import { GlassPanel } from "@/components/ui/GlassPanel";
import type { StrokeCase } from "@/types/stroke";

interface CasesClientProps {
  strokeCases: StrokeCase[];
}

export function CasesClient({ strokeCases }: CasesClientProps) {
  const [selectedCaseId, setSelectedCaseId] = useState(strokeCases[0]?.id ?? "");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const selectedCase = useMemo(
    () => strokeCases.find((strokeCase) => strokeCase.id === selectedCaseId) ?? strokeCases[0],
    [selectedCaseId, strokeCases]
  );

  const handleSelectCase = (caseId: string) => {
    setSelectedCaseId(caseId);
    setAnswers({});
  };

  if (!selectedCase) {
    return (
      <GlassPanel className="p-5">
        <h1 className="text-2xl font-semibold text-white">No reviewed case scenarios are published yet.</h1>
        <p className="mt-3 text-sm leading-7 text-slate-300">
          Case content must be reviewed and published before it is shown to learners.
        </p>
      </GlassPanel>
    );
  }

  return (
    <div className="space-y-6">
      <GlassPanel className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-med-cyan">Fictional clinical cases</p>
            <h1 className="mt-2 text-3xl font-semibold text-white">Case Simulator สำหรับฝึก clinical reasoning</h1>
            <p className="mt-3 max-w-4xl text-sm leading-7 text-slate-300">
              ทุกเคสเป็นสถานการณ์สมมติ ไม่มีข้อมูลผู้ป่วยจริง ใช้เพื่อฝึก localization, nursing priorities
              และการสื่อสารกับทีม stroke เท่านั้น
            </p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-med-amber/25 bg-med-amber/10 px-3 py-2 text-xs font-semibold text-med-amber">
            <AlertTriangle className="size-4" aria-hidden />
            Follow local protocol
          </div>
        </div>
      </GlassPanel>

      <div className="grid gap-6 xl:grid-cols-[340px_1fr]">
        <GlassPanel className="p-4">
          <h2 className="mb-4 text-lg font-semibold text-white">Case list</h2>
          <div className="space-y-3">
            {strokeCases.map((strokeCase) => (
              <CaseCard
                key={strokeCase.id}
                strokeCase={strokeCase}
                selected={strokeCase.id === selectedCaseId}
                onSelect={() => handleSelectCase(strokeCase.id)}
              />
            ))}
          </div>
        </GlassPanel>

        <div className="space-y-5">
          <GlassPanel className="p-5">
            <div className="flex items-center gap-3">
              <div className="grid size-11 place-items-center rounded-xl border border-med-cyan/25 bg-med-cyan/10">
                <ClipboardList className="size-5 text-med-cyan" aria-hidden />
              </div>
              <div>
                <h2 className="text-2xl font-semibold text-white">{selectedCase.title}</h2>
                <p className="text-sm text-slate-400">{selectedCase.syndrome}</p>
              </div>
            </div>

            <div className="mt-5 grid gap-4 lg:grid-cols-2">
              <section className="rounded-xl border border-white/10 bg-white/[0.035] p-4">
                <h3 className="font-semibold text-white">Presentation</h3>
                <p className="mt-2 text-sm leading-6 text-slate-300">{selectedCase.chiefComplaint}</p>
                <p className="mt-3 text-sm text-med-cyan">Last known well: {selectedCase.lastKnownWell}</p>
                <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-300">
                  {selectedCase.presentingSymptoms.map((symptom) => (
                    <li key={symptom}>{symptom}</li>
                  ))}
                </ul>
              </section>
              <section className="rounded-xl border border-white/10 bg-white/[0.035] p-4">
                <h3 className="font-semibold text-white">Exam and safety data</h3>
                <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-300">
                  {selectedCase.neuroFindings.map((finding) => (
                    <li key={finding}>{finding}</li>
                  ))}
                </ul>
                <p className="mt-4 rounded-xl border border-med-amber/20 bg-med-amber/[0.08] p-3 text-sm leading-6 text-amber-50/90">
                  CT summary: {selectedCase.ctSummary}
                </p>
              </section>
            </div>

            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <section className="rounded-xl border border-white/10 bg-white/[0.035] p-4">
                <h3 className="font-semibold text-white">Vital signs</h3>
                <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-300">
                  {selectedCase.vitalSigns.map((vital) => (
                    <li key={vital}>{vital}</li>
                  ))}
                </ul>
              </section>
              <section className="rounded-xl border border-white/10 bg-white/[0.035] p-4">
                <h3 className="font-semibold text-white">Risk factors</h3>
                <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-300">
                  {selectedCase.riskFactors.map((risk) => (
                    <li key={risk}>{risk}</li>
                  ))}
                </ul>
              </section>
            </div>
          </GlassPanel>

          <div className="space-y-4">
            {selectedCase.questions.map((question) => (
              <CaseQuestion
                key={question.id}
                question={question}
                selectedAnswer={answers[question.id]}
                onAnswer={(answer) => setAnswers((current) => ({ ...current, [question.id]: answer }))}
              />
            ))}
          </div>

          <FeedbackPanel strokeCase={selectedCase} />
        </div>
      </div>
    </div>
  );
}
