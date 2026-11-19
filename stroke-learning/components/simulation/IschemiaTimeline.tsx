"use client";

import dynamic from "next/dynamic";
import type { ReperfusionMode } from "@/types/stroke";

interface IschemiaTimelineProps {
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

export function IschemiaTimeline({ timeMinutes, reperfusionMode }: IschemiaTimelineProps) {
  const returnTime = reperfusionMode === "early" ? 45 : reperfusionMode === "delayed" ? 180 : null;
  const description = returnTime === null
    ? "สถานการณ์นี้กำหนดให้การไหลเวียนเลือดยังไม่กลับคืน เนื้อสมองที่ขาดเลือดจึงยังเสี่ยงต่อการบาดเจ็บเพิ่มขึ้น"
    : timeMinutes < returnTime
      ? `ยังไม่ถึงเวลาที่กำหนดให้เลือดกลับมาเลี้ยงในสถานการณ์นี้ (นาทีที่ ${returnTime})`
      : `สถานการณ์นี้กำหนดให้เลือดกลับมาเลี้ยงตั้งแต่นาทีที่ ${returnTime} การไหลเวียนที่กลับคืนอาจช่วยรักษาเนื้อสมองที่ยังมีชีวิตอยู่ได้`;

  return (
    <section className="glass-panel min-w-0 overflow-hidden rounded-2xl p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-ui-heading">ภาพ CT สมองสำหรับศึกษากายวิภาค</h2>
          <p className="mt-2 text-sm leading-6 text-ui-text">ภาพทั้งสามระนาบมาจากการตรวจ CT สมองแบบไม่ฉีดสารทึบรังสีครั้งเดียวกัน การเลือกเขตหลอดเลือดจะเปลี่ยนคำอธิบายอาการด้านล่าง</p>
        </div>
      </div>

      <div className="mt-7 grid min-w-0 gap-6">
        <IschemicBrainViewer />

        <section className="rounded-xl border border-ui-border bg-ui-muted p-4">
          <h3 className="font-semibold text-ui-heading">การเปลี่ยนแปลงตามสถานการณ์สมมติ</h3>
          <p className="mt-2 text-sm leading-7 text-ui-text" role="status">นาทีที่ {timeMinutes} · {description}</p>
          <p className="mt-3 text-sm leading-7 text-ui-subtle">Infarct core หมายถึงบริเวณเนื้อสมองที่เสียหายจากการขาดเลือด ส่วน penumbra คือบริเวณที่ขาดเลือดและยังมีโอกาสฟื้นได้ บทนี้อธิบายแนวคิดโดยไม่คำนวณปริมาตรเนื้อสมองจากเวลา หรือวัดจากภาพ CT อ้างอิง</p>
        </section>
      </div>
    </section>
  );
}
