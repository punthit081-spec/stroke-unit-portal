"use client";

import { Activity } from "lucide-react";
import { TerritoryInfoPanel } from "@/components/brain/TerritoryInfoPanel";
import { IschemiaTimeline } from "@/components/simulation/IschemiaTimeline";
import { SimulationControlPanel } from "@/components/simulation/SimulationControlPanel";
import { GlassPanel } from "@/components/ui/GlassPanel";
import { useSimulationStore } from "@/stores/simulationStore";
import type { StrokeTerritory } from "@/types/stroke";

interface SimulatorClientProps {
  strokeTerritories: StrokeTerritory[];
}

export function SimulatorClient({ strokeTerritories }: SimulatorClientProps) {
  const {
    selectedTerritoryId,
    timeMinutes,
    reperfusionMode,
    setTerritory,
    setTimeMinutes,
    setReperfusionMode,
    reset
  } = useSimulationStore();
  const selected = strokeTerritories.find((territory) => territory.id === selectedTerritoryId) ?? strokeTerritories[0];

  if (!selected) {
    return (
      <GlassPanel className="p-5">
        <h1 className="text-2xl font-semibold text-ui-heading">ยังไม่มีเนื้อหาแบบจำลองสำหรับแสดงผล</h1>
        <p className="mt-3 text-sm leading-7 text-ui-text">
          โปรดกลับมาดูบทเรียนนี้อีกครั้ง
        </p>
      </GlassPanel>
    );
  }

  return (
    <div className="space-y-6">
      <GlassPanel className="p-5">
        <header className="max-w-3xl">
          <h1 className="text-3xl font-semibold text-ui-heading">แบบจำลองภาวะสมองขาดเลือด</h1>
          <h2 className="mt-5 text-lg font-semibold text-ui-brand">กรณีสมมติ · พูดลำบากและแขนขาขวาอ่อนแรง</h2>
          <p className="mt-2 leading-7 text-ui-text">ญาติสังเกตว่าผู้ป่วยพูดได้เพียงคำสั้น ๆ มีมุมปากขวาตก และแขนขวาอ่อนแรงมากกว่าขาขวา ลักษณะนี้อาจสัมพันธ์กับรอยโรคในสมองซีกซ้าย บริเวณที่หลอดเลือดสมองส่วนกลาง (MCA) เลี้ยง</p>
          <p className="mt-3 text-sm leading-6 text-ui-subtle">ภาพ CT ด้านล่างเป็นภาพอ้างอิงสำหรับศึกษากายวิภาค กรณีนี้เป็นเรื่องสมมติ เมื่อต้องการศึกษาภาวะขาดเลือด สามารถเปิดแผนที่สีเพื่อศึกษาตำแหน่งโดยประมาณบนภาพอ้างอิง</p>
        </header>
      </GlassPanel>

      <div className="grid items-start gap-6 xl:grid-cols-[300px_minmax(0,1fr)]">
        <SimulationControlPanel
          territories={strokeTerritories}
          selectedTerritoryId={selected.id}
          timeMinutes={timeMinutes}
          reperfusionMode={reperfusionMode}
          onTerritoryChange={setTerritory}
          onTimeChange={setTimeMinutes}
          onModeChange={setReperfusionMode}
          onReset={reset}
        />
        <IschemiaTimeline territory={selected} timeMinutes={timeMinutes} reperfusionMode={reperfusionMode} />
      </div>

      <GlassPanel className="p-5">
        <div className="flex items-center gap-2 text-ui-brand">
          <Activity className="size-5" aria-hidden />
          <h2 className="text-xl font-semibold text-ui-heading">อาการที่อาจพบในบริเวณที่เลือก</h2>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {selected.commonFindings.map((finding) => (
            <div key={finding.labelEnglish} className="rounded-xl border border-ui-border bg-ui-muted p-4">
              <p className="font-semibold text-ui-heading">{finding.labelThai}</p>
              <p className="mt-1 text-xs uppercase tracking-[0.16em] text-ui-brand">{finding.labelEnglish}</p>
              <p className="mt-3 text-sm leading-6 text-ui-text">{finding.description}</p>
            </div>
          ))}
        </div>
      </GlassPanel>

      <TerritoryInfoPanel territory={selected} />
    </div>
  );
}
