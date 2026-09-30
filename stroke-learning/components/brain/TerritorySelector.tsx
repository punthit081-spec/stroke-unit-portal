"use client";

import type { StrokeTerritory, TerritoryId } from "@/types/stroke";
import { cn } from "@/lib/utils";

interface TerritorySelectorProps {
  territories: StrokeTerritory[];
  selectedId: TerritoryId;
  onSelect: (id: TerritoryId) => void;
}

export function TerritorySelector({ territories, selectedId, onSelect }: TerritorySelectorProps) {
  return (
    <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-1">
      {territories.map((territory) => {
        const isSelected = territory.id === selectedId;

        return (
          <button
            key={territory.id}
            type="button"
            onClick={() => onSelect(territory.id)}
            aria-pressed={isSelected}
            className={cn(
              "focus-ring rounded-xl border px-4 py-3 text-left transition duration-200",
              isSelected
                ? "border-med-cyan/50 bg-med-cyan/[0.12] shadow-glow"
                : "border-white/10 bg-white/[0.035] hover:border-med-cyan/25 hover:bg-white/[0.06]"
            )}
          >
            <span className="flex items-center gap-3">
              <span
                className="size-3 rounded-full shadow-glow"
                style={{ backgroundColor: territory.color }}
                aria-hidden
              />
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-white">{territory.titleThai}</span>
                <span className="block text-xs text-slate-400">{territory.titleEnglish}</span>
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
