"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Maximize2, Minus, Plus, RotateCcw, X } from "lucide-react";
import { LazyStage } from "@/components/atlas/LazyStage";
import type { StageApi, StageMode, ViewId } from "@/components/atlas/BrainStage";
import { deepStructures, occlusionSites, siteById, type Side, type SiteId } from "@/data/atlas";
import { teachingFor } from "@/data/symptoms";
import { families, focusById, focusOfPart, segmentName, vesselFocuses, type FocusId } from "@/data/vessels";
import { cn } from "@/lib/utils";
import { Segmented } from "./LessonPage";

type Task = "learn" | "occlude";
const modes: { value: StageMode; label: string }[] = [{ value: "cta", label: "CTA 3 มิติ" }, { value: "mip", label: "CTA MIP" }, { value: "surface", label: "เนื้อสมอง" }, { value: "deep", label: "โครงสร้างลึก" }];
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
  const [mode, setMode] = useState<StageMode>("cta");
  const [view, setView] = useState<ViewId>("front");
  const [viewKey, setViewKey] = useState(0);
  const [region, setRegion] = useState<"head" | "full">("head");
  const [focus, setFocus] = useState<FocusId | null>(null);
  const [touched, setTouched] = useState<string | null>(null);
  const [site, setSite] = useState<SiteId>("m1");
  const [side, setSide] = useState<Side>("L");
  const [normal, setNormal] = useState(false);
  const [labels, setLabels] = useState(true);
  const [colors, setColors] = useState(true);
  const [bones, setBones] = useState(true);
  const [part, setPart] = useState<string | null>(null);
  const [full, setFull] = useState(false);
  const api = useRef<StageApi | null>(null), root = useRef<HTMLDivElement>(null), openButton = useRef<HTMLButtonElement>(null);

  const ready = useCallback((next: StageApi | null) => { api.current = next; }, []);
  const cta = mode === "cta" || mode === "mip";
  const go = useCallback((next: ViewId) => { setView(next); setViewKey((key) => key + 1); }, []);

  const pickFocus = useCallback((id: FocusId | null, fromPart: string | null = null) => {
    setTouched(fromPart); setPart(null); setFocus(id);
    if (!id) { setRegion("head"); go("front"); return; }
    const next = focusById(id);
    setRegion(next.region);
    // แตะจากโมเดล ให้คงมุมที่กำลังมองอยู่ กดจากปุ่ม ให้หมุนไปมุมที่เห็นชัดที่สุด
    if (!fromPart) go(next.view);
  }, [go]);
  const step = useCallback((by: number) => {
    const order: (FocusId | null)[] = [null, ...vesselFocuses.map((item) => item.id)];
    pickFocus(order[(order.indexOf(focus) + by + order.length) % order.length]);
  }, [focus, pickFocus]);

  const showSite = useCallback((id: SiteId, nextSide: Side, move = true) => {
    setSite(id); setSide(nextSide); setNormal(false);
    if (isSmall(id)) { setMode("deep"); setRegion("head"); if (move) go(nextSide === "L" ? "left" : "right"); }
    else if (cta) { setRegion(id === "ica-neck" ? "full" : "head"); if (move) go("front"); }
    else { setMode("surface"); if (move) go(bestView(id, nextSide)); }
  }, [cta, go]);

  const changeMode = (next: StageMode) => {
    setMode(next); setPart(null); setTouched(null);
    const nextCta = next === "cta" || next === "mip";
    if (task === "learn") {
      if (!nextCta) { setFocus(null); setRegion("head"); go("left"); } else if (!cta) { setFocus(null); go("front"); }
    } else { setRegion(nextCta && site === "ica-neck" ? "full" : "head"); go(nextCta ? "front" : next === "surface" ? bestView(site, side) : side === "L" ? "left" : "right"); }
  };
  const changeTask = (next: Task) => {
    setTask(next); setFocus(null); setPart(null); setTouched(null); setNormal(false); setRegion("head");
    if (next === "learn") { setMode("cta"); go("front"); } else { setMode("surface"); go(bestView(site, side)); }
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
      if ((event.target as HTMLElement).tagName === "INPUT" || task !== "learn" || !cta) return;
      if (event.key === "ArrowRight" || event.key === "PageDown") { event.preventDefault(); step(1); }
      if (event.key === "ArrowLeft" || event.key === "PageUp") { event.preventDefault(); step(-1); }
    };
    const left = () => { if (!document.fullscreenElement) setFull(false); };
    window.addEventListener("keydown", key); document.addEventListener("fullscreenchange", left);
    return () => { document.body.style.overflow = ""; window.removeEventListener("keydown", key); document.removeEventListener("fullscreenchange", left); };
  }, [full, task, cta, step, close]);

  const occluded = task === "occlude", active = siteById(site), teach = teachingFor(site, side), shown = focus ? focusById(focus) : null;
  const check = (label: string, value: boolean, set: (next: boolean) => void) => <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm"><input type="checkbox" className="size-5 accent-[#004cff]" checked={value} onChange={(event) => set(event.target.checked)} />{label}</label>;
  const tool = "focus-ring grid size-11 place-items-center border border-ui-border bg-white text-ui-heading hover:border-ui-brand hover:text-ui-brand";

  return <div ref={root} className={cn("bg-white", full ? "fixed inset-0 z-50 flex flex-col overflow-y-auto *:shrink-0 lg:overflow-hidden lg:[&>.grid]:shrink" : "border border-ui-border")}>
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-ui-border p-3">
      <Segmented label="สิ่งที่เรียน" value={task} options={[{ value: "learn", label: "รู้จักหลอดเลือด" }, { value: "occlude", label: "เมื่อเส้นนี้ตัน" }]} onChange={changeTask} />
      <div className="lg:ml-auto"><Segmented label="แบบภาพ" value={mode} options={modes} onChange={changeMode} /></div>
    </div>

    {!occluded && cta && <div role="group" aria-label="เลือกส่วนที่จะดู" className="flex gap-1.5 overflow-x-auto border-b sm:flex-wrap border-ui-border p-3">
      <button type="button" aria-pressed={!focus} onClick={() => pickFocus(null)} className={cn("focus-ring min-h-11 shrink-0 whitespace-nowrap border px-4 text-[15px] font-semibold", !focus ? "border-ui-heading bg-ui-heading text-white" : "border-ui-border bg-white hover:border-ui-heading")}>ทั้งหมด</button>
      {vesselFocuses.map((item) => <button key={item.id} type="button" aria-pressed={focus === item.id} onClick={() => pickFocus(item.id)}
        className={cn("focus-ring min-h-11 shrink-0 whitespace-nowrap border px-4 text-[15px] font-semibold", focus === item.id ? "border-ui-brand bg-ui-brand text-white" : item.id === "cow" ? "border-ui-brand bg-white text-ui-brand hover:bg-[#f3f6ff]" : "border-ui-border bg-white hover:border-ui-brand")}>{item.button}</button>)}
    </div>}

    <div className={cn("grid lg:grid-cols-[minmax(0,1.7fr)_minmax(300px,1fr)]", full && "lg:min-h-0 lg:flex-1 lg:grid-rows-[minmax(0,1fr)]")}>
      <div className={cn("relative min-w-0", full ? "h-[62svh] lg:h-auto" : "h-[430px] sm:h-[560px] lg:h-[clamp(440px,calc(100svh-270px),680px)]")}>
        <LazyStage className="size-full" mode={mode} view={view} viewKey={viewKey} region={region} labels={labels} colors={occluded ? cta : colors} bones={bones} onReady={ready}
          focus={occluded ? null : focus} site={occluded && !normal ? site : null} side={side} part={part}
          onPart={occluded ? undefined : setPart}
          onVessel={occluded ? undefined : (name) => { if (!cta) setMode("cta"); pickFocus(focusOfPart(name), name); }}
          onSite={occluded ? (id, picked) => showSite(id, picked, false) : undefined} />
        <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
          <button type="button" className={tool} aria-label="ซูมเข้า" title="ซูมเข้า" onClick={() => api.current?.zoom(0.75)}><Plus className="size-5" aria-hidden /></button>
          <button type="button" className={tool} aria-label="ซูมออก" title="ซูมออก" onClick={() => api.current?.zoom(1.33)}><Minus className="size-5" aria-hidden /></button>
          <button type="button" className={tool} aria-label="กลับมุมเดิม" title="กลับมุมเดิม" onClick={() => setViewKey(viewKey + 1)}><RotateCcw className="size-5" aria-hidden /></button>
          <button ref={openButton} type="button" className={cn(tool, "w-auto grid-flow-col gap-2 whitespace-nowrap px-3 text-sm font-medium")} onClick={full ? close : open}>{full ? <X className="size-5" aria-hidden /> : <Maximize2 className="size-5" aria-hidden />}{full ? "ปิดเต็มจอ" : "เต็มจอ"}</button>
        </div>
      </div>

      <div className={cn("min-w-0 border-t border-ui-border p-5 lg:border-l lg:border-t-0", full && "lg:overflow-y-auto lg:text-lg")} aria-live="polite">
        {!occluded && cta && (shown ? <>
          {touched && <p className="mb-3 bg-ui-muted px-3 py-2 text-[15px]">เส้นที่แตะ: <strong className="font-semibold">{segmentName(touched)}</strong></p>}
          <h3 className="text-2xl font-semibold leading-tight">{shown.title}</h3>
          <p className="mt-3 leading-8">{shown.about}</p>
          <h4 className="mt-5 font-semibold">หาอย่างไร</h4>
          <p className="mt-1 leading-8">{shown.find}</p>
        </> : <>
          <h3 className="text-2xl font-semibold leading-tight">เริ่มที่ Circle of Willis</h3>
          <p className="mt-3 leading-8">กดชื่อเส้นด้านบน เส้นนั้นจะเด่นขึ้นพร้อมป้ายชื่อ ส่วนเส้นอื่นจางลงแต่ยังเห็นอยู่ หรือแตะเส้นบนภาพเพื่อดูชื่อ</p>
          {colors && mode === "cta" && <ul className="mt-5 grid gap-2">{Object.entries(families).filter(([key]) => key !== "other" || region === "full").map(([key, item]) => <li key={key} className="flex items-center gap-3"><span aria-hidden className="h-1.5 w-8 border border-ui-border" style={{ background: item.dark }} />{item.name}</li>)}</ul>}
        </>)}
        {!occluded && cta && <div className="mt-6 flex gap-2">
          <button type="button" onClick={() => step(-1)} className="focus-ring min-h-11 flex-1 border border-ui-border px-4 text-[15px] font-medium hover:border-ui-brand">ก่อนหน้า</button>
          <button type="button" onClick={() => step(1)} className="focus-ring min-h-11 flex-1 bg-ui-brand px-4 text-[15px] font-medium text-white hover:bg-ui-brandHover">ถัดไป</button>
        </div>}
        {full && !occluded && cta && <p className="mt-3 hidden text-sm text-ui-subtle lg:block">ใช้ปุ่มลูกศรซ้ายขวาบนแป้นพิมพ์หรือรีโมตพรีเซนต์ได้</p>}

        {!occluded && mode === "surface" && <><h3 className="text-2xl font-semibold">ส่วนต่างๆ ของสมอง</h3><p className="mt-3 leading-8">หมุนเพื่อดูแต่ละด้าน ป้ายจะแสดงเฉพาะส่วนที่มองเห็น กดมุม “ผ่ากลาง” เพื่อดูด้านในซึ่งคุมขาและการมองเห็น แตะหลอดเลือดเพื่อเปิดดูเส้นนั้นในภาพ CTA</p></>}
        {!occluded && mode === "deep" && <><h3 className="text-2xl font-semibold">{part ? deepStructures[part].name : "โครงสร้างลึก"}</h3><p className="mt-3 min-h-16 leading-8">{part ? deepStructures[part].role : "กดชื่อหรือแตะบนโมเดลเพื่อดูทีละส่วน"}</p>
          <div className="mt-4 grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">{Object.entries(deepStructures).map(([key, item]) => <button key={key} type="button" aria-pressed={part === key} onClick={() => setPart(part === key ? null : key)} className={cn("focus-ring flex min-h-11 items-center gap-2 border px-3 text-left text-sm", part === key ? "border-ui-brand bg-[#f3f6ff] font-semibold" : "border-ui-border hover:border-ui-brand")}><span aria-hidden className="size-3 shrink-0" style={{ background: item.color }} />{item.name}</button>)}</div></>}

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
      </div>
    </div>

    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-ui-border p-3">
      <Segmented label="มุมมอง" value={view} options={mode === "surface" ? [...views, { value: "inside", label: "ผ่ากลาง" }] : views} onChange={go} />
      <div className="flex flex-wrap gap-x-5">
        {!occluded && check("ป้ายชื่อ", labels, setLabels)}
        {!occluded && check("แยกสี", colors, setColors)}
        {cta && region === "full" && check("กระดูกคอ", bones, setBones)}
      </div>
    </div>
    {occluded && <div className="grid gap-5 border-t border-ui-border p-4 md:grid-cols-3">{groups.map((group) => <div key={group}><h4 className="text-sm font-semibold text-ui-text">{group}</h4>
      <div className="mt-2 flex flex-wrap gap-1.5">{occlusionSites.filter((item) => item.group === group).map((item) => <button key={item.id} type="button" aria-pressed={site === item.id} onClick={() => showSite(item.id, side)}
        className={cn("focus-ring min-h-11 border px-3 text-sm", site === item.id ? "border-[#c62a2f] bg-[#c62a2f] text-white" : "border-ui-border bg-white hover:border-[#c62a2f]")}>{item.short}</button>)}</div></div>)}</div>}
    <p className="border-t border-ui-border px-3 py-2 text-xs leading-5 text-ui-subtle">{cta && "มองจากหน้าหรือฐาน ขวาของผู้ป่วยอยู่ทางซ้ายของภาพ "}โมเดลนี้ปั้นขึ้นเพื่อการสอน ไม่ใช่ภาพจากผู้ป่วย หลอดเลือดของคนจริงต่างกันได้</p>
  </div>;
}
