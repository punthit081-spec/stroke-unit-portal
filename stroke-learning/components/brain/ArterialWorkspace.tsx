"use client";

import { useState, type ReactNode } from "react";
import { ArrowLeft, Maximize2, RotateCcw } from "lucide-react";
import { arteryTerritoryLessons, arteryGroups, arterySources, cerebralArteries, visibleArteries, type ArteryLayer } from "@/data/cerebralArteries";
import { MicrocirculationPanel } from "./MicrocirculationPanel";
import { brainViews, type BrainView } from "@/lib/brainPresentation";
import type { ArterialLayerProps } from "./CerebralArteries";
import { cn } from "@/lib/utils";

interface Props extends ArterialLayerProps {
  children: ReactNode;
  onBack: () => void;
  onBrain: () => void;
  onIsolate: () => void;
  onReset: () => void;
  onFullscreen: () => void;
  view: BrainView;
  onView: (view: BrainView) => void;
  onLayer: (layer: ArteryLayer) => void;
}

export function ArterialWorkspace(props: Props) {
  const [micro, setMicro] = useState(false);
  const selected = cerebralArteries.find((item) => item.id === props.selectedId);
  const shown = visibleArteries(props.layers, props.isolated, props.selectedId);
  const parent = cerebralArteries.find((item) => item.id === selected?.parentId);
  return <>
    <header className="border-b border-ui-border px-4 py-5 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={props.onBack} className="focus-ring flex min-h-11 items-center gap-2 rounded-lg border border-ui-border px-3 text-sm text-ui-text"><ArrowLeft className="size-4" aria-hidden />กลับไปกายวิภาคสมอง</button>
        <span className="rounded-full border border-rose-300/20 bg-rose-300/10 px-3 py-1 text-[10px] font-bold tracking-widest text-rose-700">ARTERIAL ATLAS · 3D</span>
      </div>
      <h2 className="mt-4 text-xl font-semibold text-ui-heading">สำรวจหลอดเลือดสมอง</h2>
      <p className="mt-2 text-sm leading-6 text-ui-text">ชี้เพื่อดูชื่อ หรือเลือกจากรายการด้านข้าง แล้วอ่านคำอธิบายของเส้นที่เลือก</p>
      <p className="mt-3 rounded-lg border border-amber-200/15 bg-amber-100/5 px-3 py-2 text-xs leading-6 text-amber-800">แผนผัง 3D เพื่อการเรียนรู้ · ไม่ใช่ภาพ angiography หรือผลสร้างจาก CTA/MRA ของผู้ป่วย</p>
      <div className="mt-4 grid gap-2 sm:grid-cols-2" aria-label="ระดับการเรียนรู้หลอดเลือด">
        <button type="button" aria-pressed={!micro} onClick={() => setMicro(false)} className={cn("focus-ring min-h-12 rounded-xl border px-4 py-3 text-left text-sm", !micro ? "border-cyan-200/50 bg-cyan-300/10 text-ui-heading" : "border-ui-border text-ui-text")}>หลอดเลือดหลักและแขนงเจาะลึก</button>
        <button type="button" aria-pressed={micro} onClick={() => setMicro(true)} className={cn("focus-ring min-h-12 rounded-xl border px-4 py-3 text-left text-sm", micro ? "border-violet-200/50 bg-violet-300/10 text-ui-heading" : "border-ui-border text-ui-text")}>มุมขยายหลอดเลือดฝอย</button>
      </div>
    </header>
    {micro ? <MicrocirculationPanel /> : <div className="grid min-w-0 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="min-w-0">

        <div className="flex flex-wrap items-end gap-3 border-b border-ui-border px-4 py-3">
          <label className="text-xs text-ui-subtle">มุมมอง
            <select aria-label="มุมมองหลอดเลือด" value={props.view} onChange={(event) => props.onView(event.target.value as BrainView)} className="focus-ring mt-1 block min-h-10 rounded-lg border border-ui-border bg-ui-surface px-3 text-sm text-ui-heading">
              {brainViews.filter((view) => ["oblique", "front", "top", "base"].includes(view.id)).map((view) => <option key={view.id} value={view.id}>{view.label}</option>)}
            </select>
          </label>
          <button type="button" onClick={props.onReset} className="focus-ring ml-auto flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm text-ui-text hover:bg-ui-muted"><RotateCcw className="size-4" aria-hidden />เริ่มใหม่</button>
        </div>
        <div className="relative h-[460px] overflow-hidden bg-[radial-gradient(ellipse_at_50%_40%,#203647_0%,#101f30_65%,#091421_100%)] sm:h-[520px] lg:h-[clamp(360px,calc(100dvh-380px),620px)]">
          {props.children}
          {shown.length === 0 && <div role="status" className="pointer-events-none absolute inset-0 grid place-items-center p-6 text-center text-ui-text"><p className="rounded-xl bg-ui-surface px-5 py-4">เลือกหลอดเลือดจากรายการ หรือเปิดชั้นในเครื่องมือเพิ่มเติมเพื่อเริ่มสำรวจ</p></div>}
          <p className="pointer-events-none absolute left-4 top-4 rounded-lg bg-ui-surface px-3 py-2 text-[10px] font-semibold tracking-widest text-ui-text">{props.isolated ? "SELECTED VESSEL" : "CEREBRAL ARTERIES"} · SCHEMATIC</p>
          <p className="pointer-events-none absolute bottom-4 left-4 right-4 rounded-lg bg-ui-surface px-3 py-2 text-center text-xs text-ui-text">ชี้เพื่อดูชื่อ · คลิกเพื่อเลือก · ลากเพื่อหมุน · L ซ้าย / R ขวาของสมอง</p>
        </div>

      </div>
      <aside className="min-w-0 border-t border-ui-border bg-ui-surface p-4 lg:border-l lg:border-t-0" aria-label="เลือกหลอดเลือด">
        <label htmlFor="atlas-artery" className="text-sm font-semibold text-ui-heading">หลอดเลือดที่ต้องการศึกษา</label>
        <select id="atlas-artery" value={props.selectedId ?? ""} onChange={(event) => props.onSelect(event.target.value)} className="focus-ring mt-2 min-h-11 w-full rounded-lg border border-ui-border bg-ui-surface px-3 text-sm text-ui-heading">
          <option value="">ภาพรวมหลอดเลือด</option>
          {(["major", "perforators"] as const).map((layer) => <optgroup key={layer} label={layer === "major" ? "หลอดเลือดหลัก" : "แขนงเจาะลึก · เปิดชั้นให้อัตโนมัติเมื่อเลือก"}>{cerebralArteries.filter((artery) => artery.layer === layer).map((artery) => <option key={artery.id} value={artery.id}>{artery.label}</option>)}</optgroup>)}
        </select>
        <p className="mt-2 text-xs text-ui-subtle" role="status">แสดง {shown.length} กลุ่ม / เส้นตามชั้นที่เลือก</p>
        <div aria-live="polite" className="mt-4 rounded-xl border border-ui-border bg-ui-muted p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-800">{selected ? "หลอดเลือดที่เลือก" : "เริ่มสำรวจ"}</p>
          <h3 className="mt-2 text-lg font-semibold text-ui-heading">{selected?.label ?? "Circle of Willis"}</h3>
          {selected && <p className="mt-1 text-xs leading-5 text-ui-subtle">{selected.english}</p>}
          {parent && <div className="mt-3 rounded-lg border border-violet-200/20 p-3"><p className="text-xs text-violet-700">ต้นกำเนิด: {parent.label}{selected?.group === "LSA" ? " · ช่วง M1" : selected?.group === "TPA" ? " · ช่วง P1" : ""}</p><button type="button" onClick={() => props.onSelect(parent.id)} className="focus-ring mt-2 min-h-9 rounded text-xs text-ui-brand underline">เลือกหลอดเลือดต้นกำเนิด</button></div>}
          <p className="mt-3 text-sm leading-7 text-ui-text">{selected ? arteryGroups[selected.group].note : "ลองเลือกมุมฐานสมอง แล้วหาเส้นเชื่อม ACom และ PCom จากรายการ"}</p>
          {selected && !arteryTerritoryLessons[selected.id] && <p className="mt-3 border-t border-ui-border pt-3 text-xs leading-6 text-ui-subtle">ข้อมูลอาการด้านล่างหน้าเป็นบทเรียนของเขตเลือดเลี้ยงที่เลือกแยกต่างหาก ยังไม่มีบทอาการเฉพาะสำหรับหลอดเลือดเส้นนี้</p>}
          {selected && <p className="mt-3 text-xs text-amber-800">สีทองเน้นเส้นที่เลือก</p>}
        </div>
        {selected && <div className="mt-3"><label className={cn("flex min-h-10 items-center gap-2 text-sm", selected ? "cursor-pointer text-amber-800" : "text-slate-500")}><input type="checkbox" disabled={!selected} checked={props.isolated} onChange={props.onIsolate} className="focus-ring size-4 accent-amber-700" />แสดงเฉพาะเส้นที่เลือก</label></div>}
        <details className="mt-5 border-t border-ui-border pt-3">
          <summary className="focus-ring cursor-pointer rounded py-2 text-sm font-semibold text-ui-text">เครื่องมือเพิ่มเติม</summary>
                  <fieldset className="py-3">
          <legend className="sr-only">ชั้นหลอดเลือดที่แสดง</legend>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <label className="flex min-h-10 cursor-pointer items-center gap-2 text-sm text-ui-text"><input type="checkbox" checked={props.layers.major} onChange={() => props.onLayer("major")} className="focus-ring size-4 accent-ui-brand" />หลอดเลือดหลัก</label>
            <label className="flex min-h-10 cursor-pointer items-center gap-2 text-sm text-violet-700"><input type="checkbox" checked={props.layers.perforators} onChange={() => props.onLayer("perforators")} className="focus-ring size-4 accent-violet-700" />แขนงเจาะลึก (ตัวอย่าง)</label>
          </div>
          <p className="mt-1 text-xs leading-5 text-ui-subtle">แขนงเจาะลึกเป็นหลอดเลือดแดงเล็ก ไม่ใช่หลอดเลือดฝอย · ขยายเส้นให้มองเห็นง่าย</p>
        </fieldset>
                    <label className="flex min-h-10 cursor-pointer items-center gap-2 text-sm text-ui-text"><input type="checkbox" checked={props.showBrain} onChange={props.onBrain} className="focus-ring size-4 accent-ui-brand" />แสดงสมองโปร่งใสประกอบ</label>
          <button type="button" onClick={props.onFullscreen} className="focus-ring mt-3 flex min-h-10 items-center gap-2 rounded-lg border border-ui-border px-3 text-sm text-ui-text"><Maximize2 className="size-4" aria-hidden />สลับเต็มจอหลอดเลือด</button>
                  <h4 className="mt-5 text-xs font-semibold text-ui-text">สีช่วยแยกกลุ่มหลอดเลือด</h4>
        <div className="mt-3 grid grid-cols-2 gap-2">{Object.entries(arteryGroups).map(([group, info]) => <div key={group} className="flex items-center gap-2 text-xs text-ui-text"><span aria-hidden className="size-2.5 rounded-full" style={{ backgroundColor: info.color }} />{group}</div>)}</div>

        </details>
        <p className="mt-5 text-xs leading-6 text-ui-subtle">ตำแหน่ง ขนาดและจำนวนแขนงเป็นค่าประมาณ แสดงกายวิภาคบางส่วนแบบสมมาตร กายวิภาคจริงมีความแปรผัน ยังไม่ใช่แผนที่กายวิภาคที่ผ่านการตรวจรับรอง</p>
        <details className="mt-4 border-t border-ui-border pt-3"><summary className="focus-ring cursor-pointer rounded text-xs text-ui-text">แหล่งอ้างอิงกายวิภาค</summary><ul className="mt-2 space-y-2">{arterySources.map((source) => <li key={source.url}><a href={source.url} target="_blank" rel="noreferrer" className="focus-ring rounded text-xs text-ui-brand underline">{source.title}</a></li>)}</ul></details>
      </aside>
    </div>}
  </>;
}
