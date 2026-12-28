"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Maximize2, Minus, Pencil, Plus, RotateCcw, X } from "lucide-react";
import { LazyStage } from "@/components/atlas/LazyStage";
import { Pen } from "@/components/atlas/Pen";
import type { StageApi, StageMode, ViewId } from "@/components/atlas/BrainStage";
import { baseName, occlusionSites, siteById, type Side, type SiteId } from "@/data/atlas";
import { brainParts, partGroups, partTitle, peelStage, peelSteps, tissueSteps } from "@/data/brainParts";
import { teachingFor } from "@/data/symptoms";
import { families, focusById, focusOfPart, segmentName, vesselFocuses, type FocusId } from "@/data/vessels";
import { cn } from "@/lib/utils";
import { Segmented } from "./LessonPage";

type Task = "learn" | "occlude";
/** ภาพที่เลือกดู: สมองล้วนไม่มีหลอดเลือด หรือหลอดเลือดเป็นหลัก หรือภาพ CTA */
type Scene = StageMode | "vessels";
const ctaModes: { value: Scene; label: string }[] = [{ value: "cta", label: "CTA 3 มิติ" }, { value: "mip", label: "CTA MIP" }];
const modes: Record<Task, { value: Scene; label: string }[]> = {
  learn: [{ value: "surface", label: "สมอง" }, { value: "vessels", label: "หลอดเลือด" }, ...ctaModes],
  occlude: [{ value: "surface", label: "เนื้อสมอง" }, { value: "deep", label: "โครงสร้างลึก" }, ...ctaModes]
};
/** ปุ่มลัดของภาพสมอง กลีบใหญ่ก่อน */
const partShortcuts = ["cortex_frontal", "cortex_parietal", "cortex_temporal", "cortex_occipital", "cerebellum", "midbrain", "pons", "medulla"];
const allParts = partGroups.flatMap((group) => group.parts);
const views: { value: ViewId; label: string }[] = [{ value: "front", label: "หน้า" }, { value: "left", label: "ซ้าย" }, { value: "right", label: "ขวา" }, { value: "back", label: "หลัง" }, { value: "top", label: "บน" }, { value: "base", label: "ฐาน" }];
const groups = Array.from(new Set(occlusionSites.map((site) => site.group)));

/** มุมที่เห็นเขตขาดเลือดของเส้นนั้นชัดที่สุด */
function bestView(id: SiteId, side: Side): ViewId {
  if (id === "aca" || id === "pca") return side === "L" ? "inside" : "back";
  if (["basilar", "vertebral", "aica", "sca"].includes(id)) return "back";
  return side === "L" ? "left" : "right";
}
const isSmall = (id: SiteId) => siteById(id).group.startsWith("หลอดเลือดเล็ก");

export function BrainWorkspace() {
  const [task, setTask] = useState<Task>("learn");
  const [scene, setScene] = useState<Scene>("surface");
  const [view, setView] = useState<ViewId>("oblique");
  const [viewKey, setViewKey] = useState(0);
  const [region, setRegion] = useState<"head" | "full">("head");
  const [focus, setFocus] = useState<FocusId | null>(null);
  const [touched, setTouched] = useState<string | null>(null);
  const [site, setSite] = useState<SiteId>("m1");
  const [side, setSide] = useState<Side>("L");
  const [normal, setNormal] = useState(false);
  /** null = ให้ระบบเลือกให้: ภาพรวมไม่ขึ้นป้าย ชี้หรือแตะแล้วจึงขึ้นชื่อ */
  const [labelChoice, setLabels] = useState<boolean | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [colors, setColors] = useState(true);
  const [bones, setBones] = useState(true);
  const [part, setPart] = useState<string | null>(null);
  const [removed, setRemoved] = useState<string[]>([]);
  const [peel, setPeel] = useState(0);
  const [isolate, setIsolate] = useState(0);
  const [pen, setPen] = useState(false);
  const [tissue, setTissue] = useState(0.5);
  const [full, setFull] = useState(false);
  const api = useRef<StageApi | null>(null), root = useRef<HTMLDivElement>(null), openButton = useRef<HTMLButtonElement>(null);

  const ready = useCallback((next: StageApi | null) => { api.current = next; }, []);
  const mode: StageMode = scene === "vessels" ? "surface" : scene, cta = mode === "cta" || mode === "mip";
  const anatomy = task === "learn" && scene === "surface";
  const go = useCallback((next: ViewId) => { setView(next); setViewKey((key) => key + 1); }, []);

  const pickFocus = useCallback((id: FocusId | null, fromPart: string | null = null) => {
    setTouched(fromPart); setPart(null); setIsolate(0); setFocus(id);
    if (!id) { setRegion("head"); go(cta ? "front" : "oblique"); return; }
    const next = focusById(id);
    setRegion(next.region);
    // แตะจากโมเดล ให้คงมุมที่กำลังมองอยู่ กดจากปุ่ม ให้หมุนไปมุมที่เห็นชัดที่สุด
    if (!fromPart) go(next.view);
  }, [go, cta]);
  const pickPart = (id: string | null) => { setFocus(null); setTouched(null); setIsolate(0); setPart(id); if (id) setRemoved(removed.filter((item) => baseName(item) !== baseName(id))); };
  /** รายการเลือกของภาพที่กำลังดู ภาพสมองมีชิ้นสมอง ภาพหลอดเลือดมีเส้นเลือด */
  const choose = (value: string) => {
    const [kind, id] = value.split(":");
    if (kind === "vessel") pickFocus(id as FocusId);
    else if (kind === "part") pickPart(id);
    else if (anatomy) { pickPart(null); go("oblique"); } else pickFocus(null);
  };
  const reset = () => { setPeel(0); setRemoved([]); setPen(false); setTissue(0.5); if (occluded) setViewKey((key) => key + 1); else pickFocus(null); };
  const step = useCallback((by: number) => {
    const next = <T,>(order: T[], at: T) => order[(order.indexOf(at) + by + order.length) % order.length];
    if (anatomy) { const id = next<string | null>([null, ...allParts], part && baseName(part)); setIsolate(0); setPart(id); setRemoved((list) => list.filter((item) => baseName(item) !== id)); }
    else pickFocus(next<FocusId | null>([null, ...vesselFocuses.map((item) => item.id)], focus));
  }, [anatomy, part, focus, pickFocus]);

  const showSite = useCallback((id: SiteId, nextSide: Side, move = true) => {
    setSite(id); setSide(nextSide); setNormal(false);
    if (isSmall(id)) { setScene("deep"); setRegion("head"); if (move) go(nextSide === "L" ? "left" : "right"); }
    else if (cta) { setRegion(id === "ica-neck" ? "full" : "head"); if (move) go("front"); }
    else { setScene("surface"); if (move) go(bestView(id, nextSide)); }
  }, [cta, go]);

  const changeScene = (next: Scene) => {
    setScene(next); setPart(null); setIsolate(0); setTouched(null); setPen(false); setHover(null); setLabels(null);
    const nextCta = next === "cta" || next === "mip";
    if (task === "learn") {
      // เส้นที่เลือกไว้ตามไปทั้งภาพหลอดเลือดและภาพ CTA ส่วนภาพสมองไม่มีหลอดเลือด
      if (next === "surface") { setFocus(null); setRegion("head"); go("oblique"); }
      else if (focus) { setRegion(focusById(focus).region); if (nextCta !== cta) go(focusById(focus).view); }
      else { setRegion("head"); if (nextCta !== cta) go(nextCta ? "front" : "oblique"); }
    } else { setRegion(nextCta && site === "ica-neck" ? "full" : "head"); go(nextCta ? "front" : next === "surface" ? bestView(site, side) : side === "L" ? "left" : "right"); }
  };
  const changeTask = (next: Task) => {
    setTask(next); setFocus(null); setPart(null); setTouched(null); setNormal(false); setRegion("head");
    setRemoved([]); setPeel(0); setIsolate(0); setPen(false); setTissue(0.5); setLabels(null); setHover(null); setScene("surface");
    go(next === "learn" ? "oblique" : bestView(site, side));
  };

  const close = useCallback(() => {
    setFull(false);
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    openButton.current?.focus();
  }, []);
  const open = () => {
    setFull(true);
    // iPhone ไม่มีคำสั่งเต็มจอ ก็ยังขยายเต็มหน้าเว็บให้
    void root.current?.requestFullscreen?.().catch(() => undefined);
  };
  useEffect(() => {
    if (!full) return;
    document.body.style.overflow = "hidden";
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
      if ((event.target as HTMLElement).tagName === "INPUT" || task !== "learn") return;
      if (event.key === "ArrowRight" || event.key === "PageDown") { event.preventDefault(); step(1); }
      if (event.key === "ArrowLeft" || event.key === "PageUp") { event.preventDefault(); step(-1); }
    };
    const left = () => { if (!document.fullscreenElement) setFull(false); };
    window.addEventListener("keydown", key); document.addEventListener("fullscreenchange", left);
    return () => { document.body.style.overflow = ""; window.removeEventListener("keydown", key); document.removeEventListener("fullscreenchange", left); };
  }, [full, task, step, close]);

  const occluded = task === "occlude", brainMode = !occluded && mode === "surface", stage = peelStage(peel), vascular = brainMode && !anatomy, labels = labelChoice ?? !(anatomy && stage === "whole" && !removed.length), active = siteById(site), teach = teachingFor(site, side), shown = focus ? focusById(focus) : null;
  const heading = hover ? (hover in brainParts || baseName(hover) in brainParts ? partTitle(hover) : segmentName(hover)) : shown ? shown.title : vascular ? "หลอดเลือดสมอง" : part ? partTitle(part) : stage === "whole" && removed.length ? "ถอดบางชิ้นแล้ว" : peelSteps.find((item) => item.id === stage)!.title;
  // แถบเลื่อนใต้ภาพทำงานตามสิ่งที่ดู: แยกชิ้นที่เลือก แยกสมองทั้งก้อน หรือปรับเนื้อสมองหลังหลอดเลือด
  const slider = vascular ? { title: "เนื้อสมอง", value: tissue, set: setTissue, steps: tissueSteps } : part ? { title: `แยก ${partTitle(part)} ออกมา`, value: isolate, set: setIsolate, steps: [{ at: 0, label: "อยู่ในสมอง" }, { at: 1, label: "เหลือชิ้นนี้ชิ้นเดียว" }] } : { title: "แยกชิ้นสมอง", value: peel, set: setPeel, steps: peelSteps };
  const nearest = slider.steps.reduce((best, item) => Math.abs(item.at - slider.value) < Math.abs(best.at - slider.value) ? item : best);
  const check = (label: string, value: boolean, set: (next: boolean) => void) => <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm"><input type="checkbox" className="size-5 accent-[#004cff]" checked={value} onChange={(event) => set(event.target.checked)} />{label}</label>;
  const tool = "focus-ring grid size-11 place-items-center border border-ui-border bg-white text-ui-heading hover:border-ui-brand hover:text-ui-brand";

  return <div ref={root} className={cn("bg-white", full ? "fixed inset-0 z-50 flex flex-col overflow-y-auto *:shrink-0 lg:overflow-hidden lg:[&>.grid]:shrink" : "border border-ui-border")}>
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-ui-border p-3">
      <Segmented label="สิ่งที่เรียน" value={task} options={[{ value: "learn", label: "ดูโครงสร้าง" }, { value: "occlude", label: "เมื่อเส้นนี้ตัน" }]} onChange={changeTask} />
      <div className="lg:ml-auto"><Segmented label="แบบภาพ" value={scene} options={modes[task]} onChange={changeScene} /></div>
    </div>

    {!occluded && <div className="flex flex-col gap-2 border-b border-ui-border p-3 lg:flex-row lg:items-start">
      <select aria-label="เลือกส่วนที่จะดู" value={focus ? `vessel:${focus}` : part && anatomy ? `part:${baseName(part)}` : "all"} onChange={(event) => choose(event.target.value)}
        className="focus-ring min-h-11 shrink-0 border border-ui-heading bg-white px-3 text-[15px] font-semibold lg:w-48">
        <option value="all">{anatomy ? "สมองทั้งก้อน" : "หลอดเลือดทั้งหมด"}</option>
        {anatomy ? partGroups.map((group) => <optgroup key={group.title} label={group.title}>{group.parts.map((id) => <option key={id} value={`part:${id}`}>{brainParts[id].name}</option>)}</optgroup>)
          : vesselFocuses.map((item) => <option key={item.id} value={`vessel:${item.id}`}>{item.button}</option>)}
      </select>
      <div role="group" aria-label={anatomy ? "ปุ่มลัดส่วนของสมอง" : "ปุ่มลัดหลอดเลือด"} className="flex min-w-0 gap-1.5 overflow-x-auto sm:flex-wrap">
      {anatomy && partShortcuts.map((id) => { const on = part !== null && baseName(part) === id; return <button key={id} type="button" aria-pressed={on} onClick={() => pickPart(on ? null : id)}
        className={cn("focus-ring min-h-11 shrink-0 whitespace-nowrap border px-3 text-[15px] font-semibold lg:px-2.5 lg:text-sm", on ? "border-ui-brand bg-ui-brand text-white" : "border-ui-border bg-white hover:border-ui-brand")}>{brainParts[id].name}</button>; })}
      {!anatomy && vesselFocuses.map((item) => <button key={item.id} type="button" aria-pressed={focus === item.id} onClick={() => pickFocus(focus === item.id ? null : item.id)}
        className={cn("focus-ring min-h-11 shrink-0 whitespace-nowrap border px-3 text-[15px] font-semibold lg:px-2.5 lg:text-sm", focus === item.id ? "border-ui-brand bg-ui-brand text-white" : item.id === "cow" ? "border-ui-brand bg-white text-ui-brand hover:bg-[#f3f6ff]" : "border-ui-border bg-white hover:border-ui-brand")}>{item.button}</button>)}
      </div>
    </div>}

    <div className={cn("grid lg:grid-cols-[minmax(0,1.7fr)_minmax(300px,1fr)]", full && "lg:min-h-0 lg:flex-1 lg:grid-rows-[minmax(0,1fr)]")}>
      <div className="flex min-h-0 min-w-0 flex-col">
      <div className={cn("relative", full ? "h-[56svh] lg:h-auto lg:min-h-0 lg:flex-1" : brainMode ? "h-[400px] sm:h-[520px] lg:h-[clamp(420px,calc(100svh-360px),620px)]" : "h-[430px] sm:h-[560px] lg:h-[clamp(440px,calc(100svh-270px),680px)]")}>
        <LazyStage className="size-full" mode={mode} view={view} viewKey={viewKey} region={region} labels={labels} colors={occluded ? cta : colors && !anatomy} removed={anatomy ? removed : undefined} peel={anatomy ? peel : 0} isolate={isolate} arteries={!anatomy} tissue={vascular ? tissue : undefined} bones={bones} onReady={ready} wheel={full} onHover={anatomy ? setHover : undefined}
          focus={occluded ? null : focus} site={occluded && !normal ? site : null} side={side} part={part}
          onPart={!anatomy ? undefined : (id) => { if (id !== part) pickPart(id); }}
          onVessel={occluded || anatomy ? undefined : (name) => { pickFocus(focusOfPart(name), name); }}
          onSite={occluded ? (id, picked) => showSite(id, picked, false) : undefined} />
        {pen && <Pen />}
        <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
          <button type="button" className={cn(tool, pen && "border-[#c62a2f] bg-[#c62a2f] text-white hover:border-[#c62a2f] hover:text-white")} aria-label="ปากกาวาดทับภาพ" title="ปากกาวาดทับภาพ" aria-pressed={pen} onClick={() => setPen(!pen)}><Pencil className="size-5" aria-hidden /></button>
          <button type="button" className={tool} aria-label="ซูมเข้า" title="ซูมเข้า" onClick={() => api.current?.zoom(0.75)}><Plus className="size-5" aria-hidden /></button>
          <button type="button" className={tool} aria-label="ซูมออก" title="ซูมออก" onClick={() => api.current?.zoom(1.33)}><Minus className="size-5" aria-hidden /></button>
          <button type="button" className={tool} aria-label="เริ่มใหม่" title="เริ่มใหม่ ใส่ทุกชิ้นกลับ" onClick={reset}><RotateCcw className="size-5" aria-hidden /></button>
          <button ref={openButton} type="button" className={cn(tool, "w-auto grid-flow-col gap-2 whitespace-nowrap px-3 text-sm font-medium")} onClick={full ? close : open}>{full ? <X className="size-5" aria-hidden /> : <Maximize2 className="size-5" aria-hidden />}{full ? "ปิดเต็มจอ" : "เต็มจอ"}</button>
        </div>
      </div>
    {brainMode && <div className="border-t border-ui-border bg-ui-muted px-4 pb-2 pt-3 sm:px-6">
      <div className="lg:flex lg:items-start lg:gap-6">
        <label htmlFor="peel" className="block shrink-0 pb-1 font-semibold lg:w-40 lg:pt-0.5">{slider.title}</label>
        <div className="min-w-0 flex-1">
          <input id="peel" type="range" min={0} max={100} value={Math.round(slider.value * 100)} onChange={(event) => slider.set(Number(event.target.value) / 100)}
            aria-valuetext={`${Math.round(slider.value * 100)}% ${nearest.label}`} className="focus-ring block h-8 w-full cursor-pointer accent-[#004cff]" />
          <div className="relative h-11">{slider.steps.map((item) => <button key={item.label} type="button" onClick={() => slider.set(item.at)}
            style={{ left: `${item.at * 100}%`, transform: `translateX(-${item.at * 100}%)` }}
            className={cn("focus-ring absolute top-0 min-h-11 whitespace-nowrap px-1 text-sm sm:text-[15px]", nearest === item ? "font-semibold text-ui-brand" : "text-ui-text hover:text-ui-brand")}>{item.label}</button>)}</div>
        </div>
      </div>
    </div>}
      </div>

      <div className={cn("min-w-0 border-t border-ui-border p-5 lg:border-t-0", brainMode ? "lg:bg-[linear-gradient(#efece8,#d8d4cf)]" : "lg:border-l", full && "lg:overflow-y-auto lg:text-lg")} aria-live="polite">
        {/* หัวข้ออยู่ที่เดิมเสมอ เส้นใต้สูงเท่ากับ CALLOUT เส้นชี้จากภาพจึงลากมาต่อกันพอดี */}
        {brainMode && <h3 className={cn("text-2xl font-semibold leading-tight transition-colors duration-300 lg:-mx-5 lg:-mt-5 lg:mb-4 lg:flex lg:h-[73px] lg:items-end lg:border-b lg:px-5 lg:pb-2.5", hover || part ? "lg:border-ui-heading/60" : "lg:border-transparent")}><span key={heading} className="soft-in lg:line-clamp-2">{heading}</span></h3>}
        <div className={cn("transition-opacity duration-300", hover && "opacity-25")}><div key={`${scene}|${focus}|${part}|${stage}|${task}|${task === "occlude" ? site + side : ""}`} className="soft-in">
        {!occluded && (shown ? <>
          {touched && <p className="mb-3 bg-ui-muted px-3 py-2 text-[15px]">เส้นที่แตะ: <strong className="font-semibold">{segmentName(touched)}</strong></p>}
          {!brainMode && <h3 className="text-2xl font-semibold leading-tight">{shown.title}</h3>}
          <p className="mt-3 leading-8">{shown.about}</p>
          <h4 className="mt-5 font-semibold">หาอย่างไร</h4>
          <p className="mt-1 leading-8">{shown.find}</p>
          <button type="button" onClick={() => pickFocus(null)} className="focus-ring mt-4 min-h-11 border border-ui-border bg-white px-4 text-[15px] font-medium hover:border-ui-brand">ดูทั้งหมด</button>
        </> : anatomy ? (part ? <>
          <p className="mt-4 leading-8">{brainParts[baseName(part)]?.role}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <button type="button" onClick={() => { setRemoved([...removed, part]); setPart(null); setIsolate(0); }} className="focus-ring min-h-11 border border-ui-brand bg-white px-4 text-[15px] font-medium text-ui-brand hover:bg-[#f3f6ff]">ถอดชิ้นนี้ออก</button>
            <button type="button" onClick={() => pickPart(null)} className="focus-ring min-h-11 border border-ui-border bg-white px-4 text-[15px] font-medium hover:border-ui-brand">ดูทั้งหมด</button>
          </div>
        </> : <>
          <p className="mt-3 leading-8">{peelSteps.find((item) => item.id === stage)!.about}</p>
          {removed.length > 0 && <><p className="mt-5 text-sm font-semibold text-ui-text">ชิ้นที่ถอดออก กดเพื่อใส่กลับ</p><div className="mt-2 flex flex-wrap gap-1.5">{removed.map((id) => <button key={id} type="button" onClick={() => setRemoved(removed.filter((item) => item !== id))} className="focus-ring inline-flex min-h-11 items-center gap-2 border border-ui-border bg-white px-3 text-sm hover:border-ui-brand"><Plus className="size-4" aria-hidden />{partTitle(id)}</button>)}</div></>}
        </>) : <>
          {!brainMode && <h3 className="text-2xl font-semibold leading-tight">เริ่มที่ Circle of Willis</h3>}
          <p className="mt-3 leading-8">เริ่มที่ Circle of Willis กดชื่อเส้นด้านบน เส้นนั้นจะเด่นขึ้นพร้อมป้ายชื่อ ส่วนเส้นอื่นจางลงแต่ยังเห็นอยู่ หรือแตะเส้นบนภาพเพื่อดูชื่อ</p>
          {colors && (vascular || mode === "cta") && <ul className="mt-5 grid gap-2">{Object.entries(families).filter(([key]) => key !== "other" || region === "full").map(([key, item]) => <li key={key} className="flex items-center gap-3"><span aria-hidden className="h-1.5 w-8 border border-ui-border" style={{ background: vascular ? item.light : item.dark }} />{item.name}</li>)}</ul>}
        </>)}
        {!occluded && !anatomy && <div className="mt-6 flex gap-2">
          <button type="button" onClick={() => step(-1)} className="focus-ring min-h-11 flex-1 border border-ui-border bg-white px-4 text-[15px] font-medium hover:border-ui-brand">ก่อนหน้า</button>
          <button type="button" onClick={() => step(1)} className="focus-ring min-h-11 flex-1 bg-ui-brand px-4 text-[15px] font-medium text-white hover:bg-ui-brandHover">ถัดไป</button>
        </div>}
        {full && !occluded && (cta || shown) && <p className="mt-3 hidden text-sm text-ui-subtle lg:block">ใช้ปุ่มลูกศรซ้ายขวาบนแป้นพิมพ์หรือรีโมตพรีเซนต์ได้</p>}

        {occluded && <>
          <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="text-2xl font-semibold">{active.short}</h3>
            {!active.midline && <Segmented label="ข้างที่ตัน" value={side} options={[{ value: "L", label: "ซ้าย" }, { value: "R", label: "ขวา" }]} onChange={(next) => showSite(site, next)} />}</div>
          <p className="mt-2 leading-7 text-ui-text">{teach.headline}</p>
          <button type="button" aria-pressed={normal} onClick={() => setNormal(!normal)} className="focus-ring mt-4 min-h-11 border border-ui-brand px-4 text-[15px] font-medium text-ui-brand hover:bg-[#f3f6ff]">{normal ? "ดูแบบเส้นตัน" : "เทียบกับแบบปกติ"}</button>
          <h4 className="mt-5 font-semibold">อาการที่พบ</h4>
          <ul className="mt-2 space-y-2 leading-7">{teach.symptoms.map((text) => <li key={text} className="border-l-2 border-[#c62a2f] pl-3">{text}</li>)}</ul>
          <h4 className="mt-5 font-semibold">พยาบาลต้องเฝ้าระวัง</h4>
          <ul className="mt-2 space-y-2 leading-7">{teach.watch.map((text) => <li key={text} className="border-l-2 border-ui-brand pl-3">{text}</li>)}</ul>
          {teach.note && <p className="mt-5 bg-ui-muted p-3 text-sm leading-6">{teach.note}</p>}
        </>}
        </div></div>
      </div>
    </div>

    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-ui-border p-3">
      <Segmented label="มุมมอง" value={view} options={occluded && mode === "surface" ? [...views, { value: "inside", label: "ผ่ากลาง" }] : brainMode ? [{ value: "oblique", label: "เฉียง" }, ...views] : views} onChange={go} />
      <div className="flex flex-wrap gap-x-5">
        {!occluded && check("ป้ายชื่อ", labels, setLabels)}
        {!occluded && !anatomy && check("แยกสี", colors, setColors)}
        {cta && region === "full" && check("กระดูกคอ", bones, setBones)}
      </div>
    </div>
    {occluded && <div className="grid gap-5 border-t border-ui-border p-4 md:grid-cols-3">{groups.map((group) => <div key={group}><h4 className="text-sm font-semibold text-ui-text">{group}</h4>
      <div className="mt-2 flex flex-wrap gap-1.5">{occlusionSites.filter((item) => item.group === group).map((item) => <button key={item.id} type="button" aria-pressed={site === item.id} onClick={() => showSite(item.id, side)}
        className={cn("focus-ring min-h-11 border px-3 text-sm", site === item.id ? "border-[#c62a2f] bg-[#c62a2f] text-white" : "border-ui-border bg-white hover:border-[#c62a2f]")}>{item.short}</button>)}</div></div>)}</div>}
    <p className="border-t border-ui-border px-3 py-2 text-xs leading-5 text-ui-subtle">{cta && "มองจากหน้าหรือฐาน ขวาของผู้ป่วยอยู่ทางซ้ายของภาพ "}โมเดลนี้ปั้นขึ้นเองเพื่อการสอน ไม่ใช่ภาพจากผู้ป่วย หลอดเลือดของคนจริงต่างกันได้</p>
  </div>;
}
