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
    <article className="rounded-2xl border border-ui-border bg-ui-muted">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className="focus-ring flex w-full items-center justify-between gap-4 rounded-2xl px-5 py-4 text-left"
      >
        <span className="flex min-w-0 items-center gap-4">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-ui-brand/25 bg-ui-brand/10 text-sm font-semibold text-ui-brand">
            {item.order}
          </span>
          <span className="min-w-0">
            <span className="block font-semibold text-ui-heading">{item.titleThai}</span>
            <span className="block text-sm text-ui-subtle">{item.titleEnglish}</span>
          </span>
        </span>
        <span className="flex items-center gap-2">
          {item.reviewRequired && <AlertTriangle className="size-4 text-amber-800" aria-hidden />}
          <ChevronDown className={cn("size-5 text-ui-subtle transition", expanded && "rotate-180")} aria-hidden />
        </span>
      </button>

      {expanded && (
        <div className="border-t border-ui-border px-5 py-4">
          <p className="text-sm leading-7 text-ui-text">{item.purpose}</p>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <section>
              <h3 className="text-sm font-semibold text-ui-heading">Common mistakes</h3>
              <ul className="mt-2 space-y-2 text-sm leading-6 text-ui-text">
                {item.commonMistakes.map((mistake) => (
                  <li key={mistake}>{mistake}</li>
                ))}
              </ul>
            </section>
            <section>
              <h3 className="text-sm font-semibold text-ui-heading">Localization relevance</h3>
              <p className="mt-2 text-sm leading-6 text-ui-text">{item.localizationRelevance}</p>
            </section>
          </div>
          <div className="mt-4 rounded-xl border border-med-amber/20 bg-med-amber/[0.08] p-3 text-sm leading-6 text-amber-800">
            {item.cautionNotes.join(" ")}
          </div>
        </div>
      )}
    </article>
  );
}
