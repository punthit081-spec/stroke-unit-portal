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
                ? "border-ui-brand/50 bg-ui-brand/[0.12] shadow-glow"
                : "border-ui-border bg-ui-muted hover:border-ui-brand/25 hover:bg-ui-muted"
            )}
          >
            <span className="flex items-center gap-3">
              <span
                className="size-3 rounded-full shadow-glow"
                style={{ backgroundColor: territory.color }}
                aria-hidden
              />
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-ui-heading">{territory.titleThai}</span>
                <span className="block text-xs text-ui-subtle">{territory.titleEnglish}</span>
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
