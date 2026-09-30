"use client";

import type { StrokeCase } from "@/types/stroke";
import { cn } from "@/lib/utils";

interface CaseCardProps {
  strokeCase: StrokeCase;
  selected: boolean;
  onSelect: () => void;
}

export function CaseCard({ strokeCase, selected, onSelect }: CaseCardProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={cn(
        "focus-ring w-full rounded-2xl border p-4 text-left transition duration-200",
        selected
          ? "border-ui-brand/[0.45] bg-ui-brand/[0.12] shadow-glow"
          : "border-ui-border bg-ui-muted hover:border-ui-border hover:bg-ui-muted"
      )}
    >
      <p className="text-sm font-semibold text-ui-heading">{strokeCase.title}</p>
      <p className="mt-2 text-xs leading-5 text-ui-subtle">{strokeCase.chiefComplaint}</p>
      <div className="mt-3 inline-flex rounded-full border border-ui-border px-3 py-1 text-xs text-ui-text">
        {strokeCase.ageRange}
      </div>
    </button>
  );
}
