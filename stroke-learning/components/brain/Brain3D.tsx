"use client";

import dynamic from "next/dynamic";
import type { StrokeTerritory, TerritoryId } from "@/types/stroke";

interface Brain3DProps {
  territories: StrokeTerritory[];
  selectedId: TerritoryId;
  onSelect: (id: TerritoryId) => void;
  compact?: boolean;
}

/**
 * Client-only wrapper for the 3D brain. three.js / react-three-fiber cannot run
 * during SSR or static export, so we load it with ssr:false and show a themed
 * skeleton while the WebGL bundle streams in.
 */
const Brain3DViewer = dynamic(
  () => import("@/components/brain/BrainFactsViewer").then((m) => m.BrainFactsViewer),
  {
    ssr: false,
    loading: () => (
      <div className="relative flex h-[460px] items-center justify-center overflow-hidden rounded-[1.75rem] border border-med-cyan/20 bg-med-deep/[0.78] shadow-glow">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-med-cyan/70 to-transparent" />
        <div className="flex flex-col items-center gap-3 text-med-cyan">
          <div className="size-10 animate-spin rounded-full border-2 border-med-cyan/30 border-t-med-cyan" />
          <p className="text-sm font-semibold">กำลังโหลดโมเดลสมอง 3 มิติ...</p>
        </div>
      </div>
    )
  }
);

export function Brain3D(props: Brain3DProps) {
  return <Brain3DViewer {...props} />;
}
