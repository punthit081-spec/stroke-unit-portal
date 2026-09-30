import { AlertTriangle, CheckCircle2 } from "lucide-react";
import type { StrokeCase } from "@/types/stroke";
import { GlassPanel } from "@/components/ui/GlassPanel";

interface FeedbackPanelProps {
  strokeCase: StrokeCase;
}

export function FeedbackPanel({ strokeCase }: FeedbackPanelProps) {
  return (
    <GlassPanel className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold text-white">Clinical reasoning feedback</h2>
        {strokeCase.reviewRequired && (
          <span className="inline-flex items-center gap-2 rounded-full border border-med-amber/25 bg-med-amber/10 px-3 py-1 text-xs font-semibold text-med-amber">
            <AlertTriangle className="size-4" aria-hidden />
            Expert review
          </span>
        )}
      </div>
      <p className="mt-4 text-sm leading-7 text-slate-200">{strokeCase.feedbackSummary}</p>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-med-cyan/20 bg-med-cyan/[0.08] p-4">
          <h3 className="font-semibold text-white">Alternative considerations</h3>
          <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-300">
            {strokeCase.alternativeConsiderations.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
        <section className="rounded-xl border border-med-mint/20 bg-med-mint/[0.08] p-4">
          <h3 className="font-semibold text-white">Nursing priorities</h3>
          <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-300">
            {strokeCase.nursingPriorities.map((item) => (
              <li key={item} className="flex gap-2">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-med-mint" aria-hidden />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </GlassPanel>
  );
}
