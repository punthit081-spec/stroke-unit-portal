import { AlertTriangle, CheckCircle2, Stethoscope } from "lucide-react";
import type { StrokeTerritory } from "@/types/stroke";
import { GlassPanel } from "@/components/ui/GlassPanel";

interface TerritoryInfoPanelProps {
  territory: StrokeTerritory;
}

export function TerritoryInfoPanel({ territory }: TerritoryInfoPanelProps) {
  return (
    <GlassPanel className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ui-brand">{territory.territory}</p>
          <h2 className="mt-2 text-2xl font-semibold text-ui-heading">{territory.titleThai}</h2>
          <p className="mt-1 text-sm text-ui-text">{territory.titleEnglish}</p>
        </div>
        {territory.reviewRequired && (
          <div className="inline-flex items-center gap-2 rounded-full border border-med-amber/25 bg-med-amber/10 px-3 py-1 text-xs font-semibold text-amber-800">
            <AlertTriangle className="size-4" aria-hidden />
            Expert review
          </div>
        )}
      </div>

      <p className="mt-5 text-sm leading-7 text-ui-text">{territory.summary}</p>

      <div className="mt-6 grid gap-3 md:grid-cols-2">
        {territory.commonFindings.map((finding) => (
          <div key={`${finding.category}-${finding.labelEnglish}`} className="rounded-xl border border-ui-border bg-ui-muted p-4">
            <p className="text-sm font-semibold text-ui-heading">{finding.labelThai}</p>
            <p className="mt-1 text-xs font-medium uppercase tracking-[0.16em] text-ui-brand">{finding.labelEnglish}</p>
            <p className="mt-3 text-sm leading-6 text-ui-text">{finding.description}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-med-mint/20 bg-med-mint/[0.08] p-4">
          <div className="flex items-center gap-2 text-emerald-700">
            <Stethoscope className="size-5" aria-hidden />
            <h3 className="font-semibold text-ui-heading">Nursing concerns</h3>
          </div>
          <ul className="mt-3 space-y-2 text-sm leading-6 text-ui-text">
            {territory.nursingConcerns.map((concern) => (
              <li key={concern} className="flex gap-2">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-700" aria-hidden />
                <span>{concern}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-xl border border-ui-brand/20 bg-ui-brand/[0.08] p-4">
          <h3 className="font-semibold text-ui-heading">Localization pearls</h3>
          <ul className="mt-3 space-y-2 text-sm leading-6 text-ui-text">
            {territory.localizationPearls.map((pearl) => (
              <li key={pearl} className="flex gap-2">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-ui-brand" aria-hidden />
                <span>{pearl}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="mt-4 rounded-xl border border-med-amber/20 bg-med-amber/[0.08] p-4">
        <h3 className="font-semibold text-ui-heading">Caution notes</h3>
        <ul className="mt-3 space-y-2 text-sm leading-6 text-amber-800">
          {territory.cautionNotes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      </section>
    </GlassPanel>
  );
}
