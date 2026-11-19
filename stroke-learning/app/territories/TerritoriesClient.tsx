"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Brain3D } from "@/components/brain/Brain3D";
import { TerritoryInfoPanel } from "@/components/brain/TerritoryInfoPanel";
import { TerritorySelector } from "@/components/brain/TerritorySelector";
import { GlassPanel } from "@/components/ui/GlassPanel";
import type { StrokeTerritory, TerritoryId } from "@/types/stroke";

interface TerritoriesClientProps {
  strokeTerritories: StrokeTerritory[];
}

export function TerritoriesClient(props: TerritoriesClientProps) {
  return <Suspense fallback={<p role="status">กำลังเปิดแผนที่หลอดเลือด…</p>}><TerritoryExplorer {...props} /></Suspense>;
}

function TerritoryExplorer({ strokeTerritories }: TerritoriesClientProps) {
  const region = useSearchParams().get("region");
  const [selectedId, setSelectedId] = useState<TerritoryId>(strokeTerritories.find((item) => item.id === region)?.id ?? strokeTerritories[0]?.id ?? "left-mca");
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

      <div className="space-y-5">
        <Brain3D territories={strokeTerritories} selectedId={selectedId} onSelect={setSelectedId} />
        <GlassPanel className="p-4">
          <details>
          <summary className="focus-ring cursor-pointer rounded text-lg font-semibold text-ui-heading">เลือกเขตหลอดเลือดหรือโครงสร้างเพื่อทบทวนอาการ</summary>
          <div className="mt-4">
          <TerritorySelector territories={strokeTerritories} selectedId={selectedId} onSelect={setSelectedId} />
          </div>
          </details>
        </GlassPanel>
      </div>

      <section id="territory-notes" className="scroll-mt-28">
        <p className="mb-2 text-sm font-semibold text-ui-brand">บททบทวนอาการ · {selected.titleThai}</p>
        {selected.id === "internal-capsule" && <p className="mb-3 text-sm leading-6 text-ui-text">ศึกษาหัวข้อนี้จากคำอธิบายด้านล่าง โมเดลยังไม่มีชิ้นส่วนแคปซูลภายในให้เลือกแยก</p>}
        <TerritoryInfoPanel territory={selected} /></section>
    </div>
  );
}
