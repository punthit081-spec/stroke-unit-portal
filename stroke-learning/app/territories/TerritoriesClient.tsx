"use client";

import { useState } from "react";
import Link from "next/link";
import { Brain3D } from "@/components/brain/Brain3D";
import { TerritoryInfoPanel } from "@/components/brain/TerritoryInfoPanel";
import { TerritorySelector } from "@/components/brain/TerritorySelector";
import { GlassPanel } from "@/components/ui/GlassPanel";
import type { StrokeTerritory, TerritoryId } from "@/types/stroke";

interface TerritoriesClientProps {
  strokeTerritories: StrokeTerritory[];
}

export function TerritoriesClient({ strokeTerritories }: TerritoriesClientProps) {
  const [selectedId, setSelectedId] = useState<TerritoryId>(strokeTerritories[0]?.id ?? "left-mca");
  const selected = strokeTerritories.find((territory) => territory.id === selectedId) ?? strokeTerritories[0];

  if (!selected) {
    return (
      <GlassPanel className="p-5">
        <h1 className="text-2xl font-semibold text-ui-heading">No reviewed territory content is published yet.</h1>
        <p className="mt-3 text-sm leading-7 text-ui-text">
          Publish reviewed content in the adapter source before this module becomes visible.
        </p>
      </GlassPanel>
    );
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ui-brand">Interactive territory explorer</p>
        <h1 className="mt-2 text-3xl font-semibold text-ui-heading">แผนที่หลอดเลือดสมองและอาการสำคัญ</h1>
        <p className="mt-3 max-w-4xl text-sm leading-7 text-ui-text">
          เลือกสมองหรือหลอดเลือด → เลือกโครงสร้าง → อ่านคำอธิบาย · ใช้เพื่อการเรียนรู้ ไม่ใช่การวินิจฉัยผู้ป่วย
        </p>
      </header>

      <Link href="/atlas" className="focus-ring inline-flex min-h-11 items-center rounded-xl border border-cyan-400/30 bg-cyan-300/10 px-4 py-2 text-sm font-semibold text-ui-brand hover:bg-cyan-300/20">Specialist Brain Atlas V2 ? Research Preview (clinical review pending)</Link>

      <div className="space-y-5">
        <Brain3D territories={strokeTerritories} selectedId={selectedId} onSelect={setSelectedId} />
        <GlassPanel className="p-4">
          <details>
          <summary className="focus-ring cursor-pointer rounded text-lg font-semibold text-ui-heading">เลือกเขตหลอดเลือดเพื่อทบทวนอาการ</summary>
          <div className="mt-4">
          <TerritorySelector territories={strokeTerritories} selectedId={selectedId} onSelect={setSelectedId} />
          </div>
          </details>
        </GlassPanel>
      </div>

      <TerritoryInfoPanel territory={selected} />
    </div>
  );
}
