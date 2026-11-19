"use client";

import dynamic from "next/dynamic";
import type { ReperfusionMode, StrokeTerritory } from "@/types/stroke";
import { formatTeachingIndex } from "@/lib/utils";
import { computeIschemiaSimulation } from "@/lib/ischemiaModel";

interface IschemiaTimelineProps {
  territory: StrokeTerritory;
  timeMinutes: number;
  reperfusionMode: ReperfusionMode;
}

const IschemicBrainViewer = dynamic(
  () =>
    import("@/components/simulation/IschemicBrainViewer").then(
      (module) => module.IschemicBrainViewer
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex min-h-[430px] items-center justify-center rounded-2xl border border-ui-border bg-ui-muted">
        <div className="flex flex-col items-center gap-3 text-ui-text">
          <div className="size-9 animate-spin rounded-full border-2 border-ui-border border-t-ui-border" />
          <p className="text-xs font-semibold">กำลังโหลดภาพ CT ทั้ง 3 ระนาบ...</p>
        </div>
      </div>
    )
  }
);

export function IschemiaTimeline({ territory, timeMinutes, reperfusionMode }: IschemiaTimelineProps) {
  const state = computeIschemiaSimulation(timeMinutes, reperfusionMode);

  return (
    <section className="glass-panel min-w-0 overflow-hidden rounded-2xl p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-ui-heading">ภาพ CT สมองและชั้นภาพจำลอง</h2>
          <p className="mt-2 text-sm leading-6 text-ui-text">บริเวณที่เลือกศึกษา: {territory.titleThai} · ภาพพื้นหลังมาจากการตรวจ CT สมองแบบไม่ฉีดสารทึบรังสีครั้งเดียวกันทั้งสามระนาบ รอยโรคและสีที่เปิดเพิ่มเป็นสิ่งที่โปรแกรมสร้างขึ้น</p>
        </div>
      </div>

      <div className="mt-7 grid min-w-0 gap-6">
        <IschemicBrainViewer
          territory={territory}
          timeMinutes={timeMinutes}
          reperfusionMode={reperfusionMode}
          state={state}
        />

        <div className="grid gap-3 sm:grid-cols-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500 sm:col-span-2">
            ดัชนีจากแบบจำลอง
          </p>
          <p className="text-[11px] leading-5 text-ui-subtle sm:col-span-2">
            ค่าทั้งสี่เป็น ดัชนีเปรียบเทียบ อิสระต่อกัน ไม่ใช่สัดส่วนเนื้อเยื่อ และไม่ได้บวกรวมเป็น 100
          </p>
          {[
            ["Hypoperfusion", state.hypoperfusion, "บริเวณที่การไหลเวียนเลือดลดลงในแบบจำลอง", "bg-med-cyan"],
            ["Penumbra", state.penumbra, "เนื้อเยื่อที่มีความเสี่ยงแต่ยังอาจช่วยได้ในกรอบการเรียน", "bg-med-amber"],
            ["Infarct core", state.core, "บริเวณบาดเจ็บถาวรตามแบบจำลองอย่างง่าย", "bg-med-artery"],
            ["การไหลเวียนเลือดกลับคืน", state.recovery, "แสดงการกลับมาเลี้ยงของเลือดตามสมมติฐานของแบบจำลอง", "bg-med-mint"]
          ].map(([label, value, detail, color]) => (
            <div key={String(label)} className="rounded-xl border border-ui-border bg-ui-muted p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className={`size-3 rounded-full ${color}`} aria-hidden />
                  <span className="font-semibold text-ui-heading">{label}</span>
                </div>
                <span className="text-sm text-ui-text">{formatTeachingIndex(Number(value))}</span>
              </div>
              <div className="mt-3 h-2 rounded-full bg-ui-border">
                <div className={`h-full rounded-full ${color}`} style={{ width: `${Number(value)}%` }} />
              </div>
              <p className="mt-3 text-sm leading-6 text-ui-text">{detail}</p>
            </div>
          ))}
          <p className="text-[11px] leading-5 text-amber-800 sm:col-span-2">
            ค่าจากแบบจำลองใช้เพื่อการศึกษา ไม่ใช่ผลการวัดจากภาพ CT
          </p>
        </div>
      </div>
    </section>
  );
}
