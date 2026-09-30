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
          ? "border-med-cyan/[0.45] bg-med-cyan/[0.12] shadow-glow"
          : "border-white/10 bg-white/[0.035] hover:border-white/20 hover:bg-white/[0.055]"
      )}
    >
      <p className="text-sm font-semibold text-white">{strokeCase.title}</p>
      <p className="mt-2 text-xs leading-5 text-slate-400">{strokeCase.chiefComplaint}</p>
      <div className="mt-3 inline-flex rounded-full border border-white/10 px-3 py-1 text-xs text-slate-300">
        {strokeCase.ageRange}
      </div>
    </button>
  );
}
