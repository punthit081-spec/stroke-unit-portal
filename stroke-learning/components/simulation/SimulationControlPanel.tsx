"use client";

import { Clock3, RotateCcw } from "lucide-react";
import type { StrokeTerritory, TerritoryId, ReperfusionMode } from "@/types/stroke";
import { SIMULATION_MAX_MINUTES } from "@/lib/ischemiaModel";
import { GlassPanel } from "@/components/ui/GlassPanel";
import { cn } from "@/lib/utils";

interface SimulationControlPanelProps {
  territories: StrokeTerritory[];
  selectedTerritoryId: TerritoryId;
  timeMinutes: number;
  reperfusionMode: ReperfusionMode;
  onTerritoryChange: (id: TerritoryId) => void;
  onTimeChange: (time: number) => void;
  onModeChange: (mode: ReperfusionMode) => void;
  onReset: () => void;
}

const modes: { value: ReperfusionMode; label: string; detail: string }[] = [
  { value: "none", label: "ไม่มีเลือดกลับมาเลี้ยง", detail: "ตลอดช่วงเวลาที่จำลอง" },
  { value: "early", label: "เริ่มที่ 45 นาที", detail: "สถานการณ์สมมติที่เลือดกลับมาเลี้ยงเร็วกว่า" },
  { value: "delayed", label: "เริ่มที่ 180 นาที", detail: "สถานการณ์สมมติที่เลือดกลับมาเลี้ยงช้ากว่า" }
];

function formatTime(timeMinutes: number) {
  if (timeMinutes < 60) return `${timeMinutes} นาที`;
  const hours = Math.floor(timeMinutes / 60);
  const minutes = timeMinutes % 60;
  return minutes === 0 ? `${hours} ชั่วโมง` : `${hours} ชม. ${minutes} นาที`;
}

export function SimulationControlPanel({
  territories,
  selectedTerritoryId,
  timeMinutes,
  reperfusionMode,
  onTerritoryChange,
  onTimeChange,
  onModeChange,
  onReset
}: SimulationControlPanelProps) {
  return (
    <GlassPanel className="p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ui-brand">การสำรวจแบบจำลอง</p>
          <h2 className="mt-1 text-xl font-semibold text-ui-heading">ตั้งค่าสถานการณ์</h2>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="focus-ring grid size-10 place-items-center rounded-xl border border-ui-border bg-ui-muted text-ui-text transition hover:border-ui-brand/30 hover:text-ui-heading"
          aria-label="คืนค่าเริ่มต้น"
          title="คืนค่าเริ่มต้น"
        >
          <RotateCcw className="size-5" aria-hidden />
        </button>
      </div>

      <label className="mt-5 block text-sm font-semibold text-ui-text" htmlFor="territory-select">
        บริเวณสมองหรือเขตหลอดเลือด
      </label>
      <select
        id="territory-select"
        value={selectedTerritoryId}
        onChange={(event) => onTerritoryChange(event.target.value as TerritoryId)}
        className="focus-ring mt-2 w-full rounded-xl border border-ui-border bg-ui-surface px-4 py-3 text-sm text-ui-heading"
      >
        {territories.map((territory) => (
          <option key={territory.id} value={territory.id}>
            {territory.titleThai} ({territory.shortLabel})
          </option>
        ))}
      </select>

      <div className="mt-5">
        <div className="flex items-center justify-between gap-3 text-sm">
          <label className="font-semibold text-ui-text" htmlFor="time-slider">
            เวลาที่ผ่านไปในแบบจำลอง
          </label>
          <span className="rounded-full border border-ui-brand/25 bg-ui-brand/10 px-3 py-1 text-xs font-semibold text-ui-brand">
            {formatTime(timeMinutes)}
          </span>
        </div>

        <div className="mt-3 flex items-center gap-2 rounded-xl border border-ui-border bg-ui-muted px-3 py-2.5">
          <Clock3 className="size-4 shrink-0 text-ui-brand" aria-hidden />
          <div>
            <p className="text-xs font-semibold text-ui-heading">เวลาสมมติสำหรับเปรียบเทียบ</p>
            <p className="mt-0.5 text-[11px] leading-4 text-ui-subtle">
              ปรับเวลาเพื่ออ่านคำอธิบายสถานการณ์ ณ เวลาที่เลือก ภาพ CT อ้างอิงยังคงเดิม
            </p>
          </div>
        </div>

        <input
          id="time-slider"
          type="range"
          min={0}
          max={SIMULATION_MAX_MINUTES}
          step={5}
          value={timeMinutes}
          onChange={(event) => onTimeChange(Number(event.target.value))}
          className="mt-4 w-full accent-ui-brand"
        />
        <div className="mt-2 flex justify-between text-xs text-slate-500">
          <span>0</span>
          <span>3 ชม.</span>
          <span>6 ชม.</span>
        </div>

      </div>

      <div className="mt-5">
        <p className="text-sm font-semibold text-ui-text">การไหลเวียนเลือดกลับคืนในแบบจำลอง</p>
        <div className="mt-3 grid gap-2">
          {modes.map((mode) => {
            const selected = mode.value === reperfusionMode;
            return (
              <button
                key={mode.value}
                type="button"
                onClick={() => onModeChange(mode.value)}
                aria-pressed={selected}
                className={cn(
                  "focus-ring rounded-xl border px-4 py-3 text-left transition",
                  selected
                    ? "border-ui-brand/[0.45] bg-ui-brand/[0.12] shadow-glow"
                    : "border-ui-border bg-ui-muted hover:border-ui-border"
                )}
              >
                <span className="block text-sm font-semibold text-ui-heading">{mode.label}</span>
                <span className="block text-xs text-ui-subtle">{mode.detail}</span>
              </button>
            );
          })}
        </div>
      </div>

      <p className="mt-4 text-[11px] leading-5 text-slate-500">
        แบบจำลองนี้ใช้เปรียบเทียบแนวโน้มเพื่อการเรียนเท่านั้น ไม่ใช้กำหนดเวลารักษาหรือประเมินเนื้อสมองของผู้ป่วยรายบุคคล
      </p>
    </GlassPanel>
  );
}
