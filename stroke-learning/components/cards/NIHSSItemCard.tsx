"use client";

import { AlertTriangle, ChevronDown } from "lucide-react";
import type { NIHSSItem } from "@/types/stroke";
import { cn } from "@/lib/utils";

interface NIHSSItemCardProps {
  item: NIHSSItem;
  expanded: boolean;
  onToggle: () => void;
}

export function NIHSSItemCard({ item, expanded, onToggle }: NIHSSItemCardProps) {
  return (
    <article className="rounded-2xl border border-white/10 bg-white/[0.035]">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className="focus-ring flex w-full items-center justify-between gap-4 rounded-2xl px-5 py-4 text-left"
      >
        <span className="flex min-w-0 items-center gap-4">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-med-cyan/25 bg-med-cyan/10 text-sm font-semibold text-med-cyan">
            {item.order}
          </span>
          <span className="min-w-0">
            <span className="block font-semibold text-white">{item.titleThai}</span>
            <span className="block text-sm text-slate-400">{item.titleEnglish}</span>
          </span>
        </span>
        <span className="flex items-center gap-2">
          {item.reviewRequired && <AlertTriangle className="size-4 text-med-amber" aria-hidden />}
          <ChevronDown className={cn("size-5 text-slate-400 transition", expanded && "rotate-180")} aria-hidden />
        </span>
      </button>

      {expanded && (
        <div className="border-t border-white/10 px-5 py-4">
          <p className="text-sm leading-7 text-slate-200">{item.purpose}</p>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <section>
              <h3 className="text-sm font-semibold text-white">Common mistakes</h3>
              <ul className="mt-2 space-y-2 text-sm leading-6 text-slate-300">
                {item.commonMistakes.map((mistake) => (
                  <li key={mistake}>{mistake}</li>
                ))}
              </ul>
            </section>
            <section>
              <h3 className="text-sm font-semibold text-white">Localization relevance</h3>
              <p className="mt-2 text-sm leading-6 text-slate-300">{item.localizationRelevance}</p>
            </section>
          </div>
          <div className="mt-4 rounded-xl border border-med-amber/20 bg-med-amber/[0.08] p-3 text-sm leading-6 text-amber-50/90">
            {item.cautionNotes.join(" ")}
          </div>
        </div>
      )}
    </article>
  );
}
