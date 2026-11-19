import { AlertTriangle, Siren } from "lucide-react";
import type { NursingTopic } from "@/types/stroke";

interface NursingTopicCardProps {
  topic: NursingTopic;
}

export function NursingTopicCard({ topic }: NursingTopicCardProps) {
  return (
    <article id={`topic-${topic.id}`} className="scroll-mt-28 rounded-2xl border border-ui-border bg-ui-muted p-5 transition duration-200 hover:border-ui-brand/25 hover:bg-ui-muted">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ui-brand">{topic.titleEnglish}</p>
          <h3 className="mt-2 text-lg font-semibold text-ui-heading">{topic.titleThai}</h3>
        </div>
        {topic.reviewRequired && <AlertTriangle className="size-5 shrink-0 text-amber-800" aria-hidden />}
      </div>
      <p className="mt-4 text-sm font-semibold text-ui-heading">{topic.keyPoint}</p>
      <p className="mt-3 text-sm leading-6 text-ui-text">{topic.whyItMatters}</p>
      <div className="mt-4 rounded-xl border border-med-mint/20 bg-med-mint/[0.08] p-3">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700">Bedside concern</p>
        <p className="mt-2 text-sm leading-6 text-ui-text">{topic.bedsideConcern}</p>
      </div>
      <div className="mt-4">
        <div className="flex items-center gap-2 text-rose-700">
          <Siren className="size-4" aria-hidden />
          <p className="text-sm font-semibold text-ui-heading">Warning signs</p>
        </div>
        <ul className="mt-2 space-y-1 text-sm leading-6 text-ui-text">
          {topic.warningSigns.map((sign) => (
            <li key={sign}>{sign}</li>
          ))}
        </ul>
      </div>
      <p className="mt-4 rounded-xl border border-med-amber/20 bg-med-amber/[0.08] p-3 text-xs leading-5 text-amber-800">
        {topic.localProtocolNote}
      </p>
    </article>
  );
}
