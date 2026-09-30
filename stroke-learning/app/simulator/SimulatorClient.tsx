"use client";

import { Activity, AlertTriangle } from "lucide-react";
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
        <h1 className="text-2xl font-semibold text-ui-heading">No reviewed simulator content is published yet.</h1>
        <p className="mt-3 text-sm leading-7 text-ui-text">
          Publish reviewed territory content before the simulator can render safely.
        </p>
      </GlassPanel>
    );
  }

  return (
    <div className="space-y-6">
      <GlassPanel className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ui-brand">Stroke localization simulator</p>
            <h1 className="mt-2 text-3xl font-semibold text-ui-heading">จำลอง lesion-to-symptom และ ischemia progression</h1>
            <p className="mt-3 max-w-4xl text-sm leading-7 text-ui-text">
              เลือก territory, ปรับเวลา และดู visual metaphor ของ hypoperfusion, penumbra และ infarct core
              เพื่อฝึก reasoning แบบปลอดภัยทางการศึกษา
            </p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-med-amber/25 bg-med-amber/10 px-3 py-2 text-xs font-semibold text-amber-800">
            <AlertTriangle className="size-4" aria-hidden />
            Simplified model
          </div>
        </div>
      </GlassPanel>

      <div className="grid items-start gap-6 xl:grid-cols-[300px_minmax(0,1fr)]">
        <SimulationControlPanel
          territories={strokeTerritories}
          selectedTerritoryId={selectedTerritoryId}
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
          <h2 className="text-xl font-semibold text-ui-heading">Symptom mapping focus</h2>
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
