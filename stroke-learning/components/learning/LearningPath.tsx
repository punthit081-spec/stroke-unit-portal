"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { learningModules } from "@/data/learning";
import { GlassPanel } from "@/components/ui/GlassPanel";
import { useLearningStore } from "@/stores/learningStore";

export function LearningPath() {
  const { progress, ready, storageAvailable, reset } = useLearningStore();
  const [confirmReset, setConfirmReset] = useState(false);
  const lastModule = learningModules.find((module) => module.id === progress.lastVisited);
  const continueModule = lastModule && !progress.completed.includes(lastModule.id) ? lastModule
    : learningModules.find((module) => !progress.completed.includes(module.id));
  const completedCount = progress.completed.length;

  return (
    <GlassPanel className="p-5 sm:p-6">
      <section aria-labelledby="learning-path-heading">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ui-brand">{progress.lastVisited ? "เรียนต่อจากจุดล่าสุด" : "เริ่มต้นที่นี่"}</p>
            <h2 id="learning-path-heading" className="mt-3 text-2xl font-semibold text-ui-heading">{ready ? continueModule?.title ?? "ทบทวนครบทุกบทแล้ว" : "เส้นทางการเรียนรู้ของคุณ"}</h2>
            <p className="mt-2 max-w-2xl text-sm leading-7 text-ui-text">{ready ? continueModule?.description ?? "กลับไปฝึกกรณีศึกษา หรือเลือกบทที่ต้องการทบทวนจากรายการด้านล่าง" : "กำลังเตรียมบทเรียนของคุณ"}</p>
          </div>
          {ready && <Link href={continueModule?.href ?? "/cases"} className="focus-ring inline-flex min-h-12 w-fit items-center gap-3 rounded-xl bg-ui-brand px-6 py-3 text-base font-semibold text-white transition hover:bg-ui-brandHover">
            {continueModule ? (progress.lastVisited ? "เรียนต่อ" : "เริ่มเรียน") : "ทบทวนกรณีศึกษา"}<ArrowRight className="size-5" aria-hidden />
          </Link>}
        </div>
        <div className="mt-5" aria-live="polite">
          <p className="text-sm text-ui-text">{ready ? `เรียนจบแล้ว ${completedCount} จาก ${learningModules.length} บท` : "กำลังอ่านความคืบหน้า…"}</p>
          <progress aria-label="ความคืบหน้าการเรียน" max={learningModules.length} value={completedCount} className="learning-progress mt-2 h-2 w-full accent-ui-brand" />
          {ready && completedCount === learningModules.length && <p className="mt-2 text-sm text-emerald-700">ทบทวนครบทุกบทแล้ว สามารถกลับไปฝึกซ้ำได้เสมอ</p>}
        </div>
        <h3 className="mt-6 border-t border-ui-border pt-5 text-sm font-semibold text-ui-text">บทเรียนทั้งหมด <span className="ml-2 font-normal text-ui-subtle">เลือกเรียนหรือทบทวนได้ตามต้องการ</span></h3>
        <ol className="mt-3 divide-y divide-ui-border">
          {learningModules.map((module, index) => {
            const completed = progress.completed.includes(module.id);
            return (
              <li key={module.id}>
                <Link href={module.href} className="focus-ring grid gap-2 rounded-lg px-3 py-4 transition hover:bg-ui-muted lg:grid-cols-[160px_minmax(0,1fr)] lg:items-center lg:gap-x-6">
                  <div className="flex items-center justify-between gap-3 text-xs text-ui-brand">
                    <span>บทที่ {index + 1}</span>
                    {completed && <span className="inline-flex items-center gap-1 text-emerald-700"><CheckCircle2 className="size-4" aria-hidden />เรียนจบแล้ว</span>}
                  </div>
                  <div><h4 className="font-semibold text-ui-heading">{module.title}</h4><p className="mt-1 text-sm leading-6 text-ui-subtle">{module.description}</p></div>
                </Link>
              </li>
            );
          })}
        </ol>
        <p className="mt-4 text-xs leading-6 text-ui-subtle">ความคืบหน้าบันทึกเฉพาะเบราว์เซอร์นี้ ไม่ได้ผูกกับบัญชีผู้ใช้ สถานะเรียนจบเป็นการบันทึกด้วยตนเอง ไม่ใช่ผลสอบหรือการรับรองสมรรถนะ</p>
        {!storageAvailable && <p role="status" className="mt-2 text-sm text-amber-800">เบราว์เซอร์ไม่อนุญาตให้บันทึก ความคืบหน้าจะอยู่เฉพาะระหว่างเปิดหน้านี้</p>}
        {ready && (completedCount > 0 || progress.lastVisited) && (
          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
            {confirmReset ? <>
              <span>ล้างความคืบหน้าทุกบทในเบราว์เซอร์นี้?</span>
              <button type="button" onClick={() => { reset(); setConfirmReset(false); }} className="focus-ring min-h-11 rounded-lg border border-med-amber/40 px-3 text-amber-800">ยืนยันล้างข้อมูล</button>
              <button type="button" onClick={() => setConfirmReset(false)} className="focus-ring min-h-11 rounded-lg px-3">ยกเลิก</button>
            </> : <button type="button" onClick={() => setConfirmReset(true)} className="focus-ring min-h-11 rounded-lg px-2 text-ui-subtle hover:text-ui-heading">ล้างความคืบหน้า</button>}
          </div>
        )}
      </section>
    </GlassPanel>
  );
}
