"use client";

import type { ReactNode } from "react";
import { Camera, Eye, EyeOff, Maximize2, RotateCcw, ZoomIn } from "lucide-react";
import { brainViews, type BrainExposure, type BrainView } from "@/lib/brainPresentation";

interface AnatomyInfo {
  labelThai: string;
  labelEnglish: string;
  group?: string;
  descriptionThai?: string;
  functionThai?: string;
  clinicalThai?: string;
}

interface Props {
  children: ReactNode;
  regions: Record<string, AnatomyInfo>;
  selectedName: string | null;
  selectedInfo?: AnatomyInfo;
  visibleNames: Set<string>;
  view: BrainView;
  exposure: BrainExposure;
  zoomed: boolean;
  onSelect: (name: string) => void;
  onView: (view: BrainView) => void;
  onExposure: (exposure: BrainExposure) => void;
  onToggle: (name: string) => void;
  onIsolate: () => void;
  onReset: () => void;
  onZoom: () => void;
  onSnapshot: () => void;
  onFullscreen: () => void;
  onArteries: () => void;
  onMode: (mode: "natural" | "lobes" | "anatomy" | "vascular") => void;
}

const exposures: { id: BrainExposure; title: string; note: string }[] = [
  { id: "surface", title: "ผิวสมอง", note: "ดูรูปร่างภายนอก" },
  { id: "open-left", title: "เปิดซีกซ้าย", note: "ซ่อนสมองใหญ่ซีกซ้าย" },
  { id: "open-right", title: "เปิดซีกขวา", note: "ซ่อนสมองใหญ่ซีกขวา" },
  { id: "deep", title: "โครงสร้างภายใน", note: "ซ่อนสมองใหญ่ทั้งสองซีก" }
];

export function AnatomyWorkspace(props: Props) {
  return (
    <>
      <div className="border-b border-white/10 px-4 py-5 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.2em] text-cyan-300">BRAIN ANATOMY / 3D ATLAS</p>
            <h2 className="mt-1 text-xl font-semibold text-white">สำรวจสมองทีละชั้น</h2>
            <p className="mt-2 text-sm leading-6 text-slate-300">เริ่มจากผิวสมอง เปิดดูด้านใน แล้วเลือกโครงสร้างเพื่ออ่านคำอธิบาย</p>
          </div>
          <div className="flex gap-1">
            <button type="button" onClick={props.onArteries} className="focus-ring flex min-h-11 items-center rounded-lg border border-rose-300/40 bg-rose-300/10 px-3 text-sm font-semibold text-rose-100">หลอดเลือด 3D</button>
          </div>
        </div>

      </div>

      <div className="grid min-w-0 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-end gap-3 border-b border-white/10 px-4 py-3">
            <label className="min-w-0 text-xs text-slate-400">ชั้นสมอง
              <select aria-label="ชั้นสมอง" value={props.exposure} onChange={(event) => props.onExposure(event.target.value as BrainExposure)} className="focus-ring mt-1 block min-h-10 rounded-lg border border-white/15 bg-slate-900 px-3 text-sm text-white">
                {exposures.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
              </select>
            </label>
            <label className="min-w-0 text-xs text-slate-400">มุมมอง
              <select aria-label="มุมมองสมอง" value={props.view} onChange={(event) => props.onView(event.target.value as BrainView)} className="focus-ring mt-1 block min-h-10 rounded-lg border border-white/15 bg-slate-900 px-3 text-sm text-white">
                {brainViews.map((view) => <option key={view.id} value={view.id}>{view.label}</option>)}
              </select>
            </label>
            <button type="button" onClick={props.onReset} className="focus-ring ml-auto flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm text-slate-300 hover:bg-white/5"><RotateCcw className="size-4" aria-hidden />เริ่มใหม่</button>
          </div>
          <div className="relative h-[460px] overflow-hidden bg-[radial-gradient(ellipse_at_50%_40%,#eef1f2_0%,#d7dfe3_70%,#c8d2d8_100%)] sm:h-[520px] lg:h-[clamp(360px,calc(100dvh-340px),620px)]">
            {props.children}
            <div className="pointer-events-none absolute left-4 top-4 max-w-[85%] rounded-lg border border-slate-400/25 bg-white/85 px-3 py-2 text-slate-700 shadow-sm">
              <p className="text-[10px] font-bold uppercase tracking-wider">{props.visibleNames.size === 1 ? "ISOLATED STRUCTURE" : props.exposure === "surface" ? "SURFACE ANATOMY" : "OPEN ANATOMY"}</p>
              <p className="mt-0.5 text-xs">{props.selectedInfo?.labelThai ?? "คลิกบนโมเดลเพื่อเลือกโครงสร้าง"}</p>
            </div>
            <p className="pointer-events-none absolute bottom-4 left-4 right-4 text-center text-xs font-medium text-slate-600">ลากเพื่อหมุน · เลื่อนหรือจีบเพื่อซูม · เลือกมุมมองด้านบนเพื่อกลับมุมมาตรฐาน</p>
          </div>
          <p className="border-t border-white/10 px-4 py-3 text-xs leading-6 text-slate-400">การเปิดซีกเป็นการซ่อนชิ้นส่วนเพื่อศึกษา ไม่ใช่ภาพตัดทางรังสี · ซ้าย/ขวาอ้างอิงตัวสมอง</p>
        </div>

        <aside className="min-w-0 border-t border-white/10 bg-slate-950/30 p-4 lg:border-l lg:border-t-0" aria-label="เลือกและเรียนรู้โครงสร้าง">
          <label htmlFor="atlas-structure" className="text-sm font-semibold text-white">โครงสร้างที่ต้องการศึกษา</label>
          <select id="atlas-structure" value={props.selectedName ?? ""} onChange={(event) => props.onSelect(event.target.value)} className="focus-ring mt-2 min-h-11 w-full rounded-lg border border-white/20 bg-slate-900 px-3 text-sm text-white">
            <option value="">ภาพรวมสมอง</option>
            {Object.entries(props.regions).map(([name, info]) => <option key={name} value={name}>{info.labelThai} · {info.labelEnglish}</option>)}
          </select>
          <p role="status" className="mt-3 text-xs text-slate-400">แสดง {props.visibleNames.size} จาก {Object.keys(props.regions).length} โครงสร้าง</p>
          <div aria-live="polite" className="mt-5">
            {props.selectedInfo ? <>
              <p className="text-xs font-semibold uppercase tracking-wider text-cyan-300">{props.selectedInfo.group}</p>
              <h3 className="mt-2 text-xl font-semibold text-white">{props.selectedInfo.labelThai}</h3>
              <p className="mt-1 text-sm text-slate-400">{props.selectedInfo.labelEnglish}</p>
              <p className="mt-3 text-xs text-cyan-200">สีฟ้าแสดงโครงสร้างที่เลือกเพื่อศึกษา</p>
              {[ ["ตำแหน่ง", props.selectedInfo.descriptionThai], ["หน้าที่สำคัญ", props.selectedInfo.functionThai], ["เชื่อมโยงกับอาการ", props.selectedInfo.clinicalThai] ].map(([title, text]) => text && <div key={title} className="mt-4"><h4 className="text-xs font-semibold text-cyan-200">{title}</h4><p className="mt-1 text-sm leading-7 text-slate-300">{text}</p></div>)}
              <button type="button" onClick={props.onIsolate} className="focus-ring mt-5 min-h-11 w-full rounded-lg border border-cyan-300/30 bg-cyan-300/10 px-3 text-sm text-cyan-100">แสดงเฉพาะโครงสร้างนี้</button>
            </> : <div className="rounded-xl border border-white/10 p-4 text-sm leading-7 text-slate-300"><p className="font-semibold text-white">ลองสำรวจตามลำดับ</p><ol className="mt-2 list-inside list-decimal space-y-2"><li>หมุนดูรูปร่างและร่องสมอง</li><li>เปิดซีกซ้ายหรือขวา</li><li>เลือกโครงสร้างจากรายการ</li></ol></div>}
          </div>
          <details className="mt-5 border-t border-white/10 pt-4">
            <summary className="focus-ring cursor-pointer rounded py-2 text-sm font-semibold text-slate-200">เครื่องมือเพิ่มเติม</summary>
            <div className="mt-3 grid gap-2">
              <button type="button" aria-pressed={props.zoomed} onClick={props.onZoom} className="focus-ring flex min-h-10 items-center gap-2 rounded-lg border border-white/15 px-3 text-sm text-slate-200"><ZoomIn className="size-4" aria-hidden />{props.zoomed ? "กลับขนาดปกติ" : "ขยายมุมมองสมอง"}</button>
              <button type="button" onClick={props.onSnapshot} className="focus-ring flex min-h-10 items-center gap-2 rounded-lg border border-white/15 px-3 text-sm text-slate-200"><Camera className="size-4" aria-hidden />บันทึกภาพสมอง</button>
              <button type="button" onClick={props.onFullscreen} className="focus-ring flex min-h-10 items-center gap-2 rounded-lg border border-white/15 px-3 text-sm text-slate-200"><Maximize2 className="size-4" aria-hidden />สลับเต็มจอ</button>
              <label className="mt-2 text-xs text-slate-400">รูปแบบการแสดง
                <select aria-label="รูปแบบการแสดงสมอง" value="anatomy" onChange={(event) => props.onMode(event.target.value as "natural" | "lobes" | "anatomy" | "vascular")} className="focus-ring mt-1 min-h-10 w-full rounded-lg border border-white/15 bg-slate-900 px-3 text-sm text-white">
                  <option value="anatomy">กายวิภาค</option><option value="natural">สีธรรมชาติ</option><option value="lobes">กลีบสมอง</option><option value="vascular">เขตหลอดเลือด</option>
                </select>
              </label>
            </div>
            <p className="mt-5 text-xs font-semibold text-slate-400">แสดง / ซ่อนแต่ละโครงสร้าง</p>
            <div className="mt-3 grid gap-1">
              {Object.entries(props.regions).map(([name, info]) => <button type="button" key={name} aria-pressed={props.visibleNames.has(name)} onClick={() => props.onToggle(name)} className="focus-ring flex min-h-10 items-center gap-2 rounded-lg px-2 text-left text-xs text-slate-300 hover:bg-white/5">{props.visibleNames.has(name) ? <Eye className="size-4 shrink-0 text-cyan-300" aria-hidden /> : <EyeOff className="size-4 shrink-0 text-slate-500" aria-hidden />}{info.labelThai}</button>)}
            </div>
          </details>
        </aside>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 px-4 py-4">

        <a href="https://www.brainfacts.org/3d-brain" target="_blank" rel="noreferrer" className="focus-ring rounded text-xs text-slate-400 underline">โมเดลต้นฉบับ: BrainFacts / SfN</a>
      </div>
    </>
  );
}
