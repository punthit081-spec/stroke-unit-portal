"use client";

import Link from "next/link";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { learningModules, moduleForPath } from "@/data/learning";
import { useLearningStore } from "@/stores/learningStore";

export function ModuleLearningPanel() {
  const pathname = usePathname();
  const currentModule = moduleForPath(pathname);
  const { progress, ready, storageAvailable, visit, complete } = useLearningStore();
  useEffect(() => { if (ready && currentModule) visit(currentModule.id); }, [ready, currentModule, visit]);
  if (!currentModule) return null;
  const completed = progress.completed.includes(currentModule.id);
  const nextModule = learningModules[learningModules.findIndex((item) => item.id === currentModule.id) + 1];

  return (
    <section aria-labelledby="module-checklist-heading" className="mt-8 rounded-2xl border border-med-cyan/20 bg-med-night/70 p-5">
      <h2 id="module-checklist-heading" className="text-lg font-semibold text-white">ทบทวนก่อนจบบท</h2>
      <ul className="mt-3 list-inside list-disc space-y-2 text-sm leading-6 text-slate-300">
        {currentModule.objectives.map((objective) => <li key={objective}>{objective}</li>)}
      </ul>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="button" disabled={!ready} aria-pressed={completed} onClick={() => complete(currentModule.id, !completed)} className="focus-ring min-h-11 rounded-xl border border-med-cyan/40 bg-med-cyan/10 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">
          {completed ? "ยกเลิกสถานะเรียนจบ" : "บันทึกว่าเรียนจบ"}
        </button>
        <Link href={nextModule?.href ?? "/"} className="focus-ring min-h-11 rounded-xl px-4 py-3 text-sm text-med-cyan">{nextModule ? `บทถัดไป: ${nextModule.title}` : "กลับไปดูความคืบหน้า"}</Link>
      </div>
      <p role="status" className="mt-3 text-sm text-slate-300">{!ready ? "กำลังอ่านความคืบหน้า…" : completed ? "บันทึกว่าเรียนจบแล้ว" : "ยังไม่ได้บันทึกว่าเรียนจบ"}</p>
      {!storageAvailable && <p role="status" className="mt-2 text-sm text-med-amber">บันทึกลงเบราว์เซอร์ไม่ได้ สถานะนี้จะหายเมื่อโหลดหน้าใหม่</p>}
      <p className="mt-2 text-xs leading-6 text-slate-400">สถานะนี้บันทึกด้วยตนเองเพื่อช่วยเรียนต่อ ไม่ใช่การประเมินหรือรับรองสมรรถนะ</p>
    </section>
  );
}
