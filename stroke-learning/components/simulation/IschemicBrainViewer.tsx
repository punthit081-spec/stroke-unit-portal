"use client";

import { assetPath } from "@/lib/assetPath";

import { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Layers3,
  Maximize2,
  Minus,
  Plus,
  X
} from "lucide-react";
import { cn } from "@/lib/utils";


type Plane = "axial" | "coronal" | "sagittal";
type WindowPreset = "brain" | "narrow" | "bone";

const SERIES: Record<
  Plane,
  {
    label: string;
    labelThai: string;
    count: number;
    spacingMm: number;
    rows: number;
    columns: number;
    orientation: string;
  }
> = {
  axial: {
    label: "Axial",
    labelThai: "ภาพตัดขวาง",
    count: 59,
    spacingMm: 3.014,
    rows: 960,
    columns: 954,
    orientation: "ฐานกะโหลก → กระหม่อม"
  },
  coronal: {
    label: "Coronal",
    labelThai: "ภาพตัดด้านหน้า",
    count: 64,
    spacingMm: 2.964,
    rows: 548,
    columns: 574,
    orientation: "ด้านหน้า → ด้านหลัง"
  },
  sagittal: {
    label: "Sagittal",
    labelThai: "ภาพตัดด้านข้าง",
    count: 51,
    spacingMm: 2.993,
    rows: 550,
    columns: 608,
    orientation: "ซ้ายของผู้ป่วย → ขวาของผู้ป่วย"
  }
};

const WINDOWS: Record<
  WindowPreset,
  { label: string; shortLabel: string; center: number; width: number }
> = {
  brain: { label: "Brain window", shortLabel: "Brain", center: 40, width: 80 },
  narrow: { label: "Narrow brain window", shortLabel: "Narrow", center: 35, width: 35 },
  bone: { label: "Bone window", shortLabel: "Bone", center: 600, width: 2800 }
};

const PLANES: Plane[] = ["axial", "coronal", "sagittal"];
const WINDOW_PRESETS: WindowPreset[] = ["brain", "narrow", "bone"];

function imagePath(plane: Plane, windowPreset: WindowPreset, zeroBasedIndex: number) {
  const filename = String(zeroBasedIndex + 1).padStart(3, "0");
  return assetPath(`/ct-learning/${plane}/${windowPreset}/${filename}.webp`);
}

function OrientationMarkers({ plane }: { plane: Plane }) {
  if (plane === "sagittal") {
    return (
      <>
        <span className="absolute left-1/2 top-3 -translate-x-1/2">S</span>
        <span className="absolute bottom-3 left-1/2 -translate-x-1/2">I</span>
        <span className="absolute left-3 top-1/2 -translate-y-1/2">A</span>
        <span className="absolute right-3 top-1/2 -translate-y-1/2">P</span>
      </>
    );
  }

  return (
    <>
      <span className="absolute left-3 top-1/2 -translate-y-1/2">R</span>
      <span className="absolute right-3 top-1/2 -translate-y-1/2">L</span>
      {plane === "axial" && <><span className="absolute left-1/2 top-3 -translate-x-1/2">A</span><span className="absolute bottom-3 left-1/2 -translate-x-1/2">P</span></>}
      {plane === "coronal" && (
        <>
          <span className="absolute left-1/2 top-3 -translate-x-1/2">S</span>
          <span className="absolute bottom-3 left-1/2 -translate-x-1/2">I</span>
        </>
      )}
    </>
  );
}

interface ScanImageProps {
  plane: Plane;
  windowPreset: WindowPreset;
  sliceIndex: number;
  className?: string;
}

function ScanImage({
  plane,
  windowPreset,
  sliceIndex,
  className
}: ScanImageProps) {
  const config = SERIES[plane];
  return (
    <div className={cn("relative overflow-hidden bg-black", className)}>
      {/* Static CT frames are exported at the teaching series resolution. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={imagePath(plane, windowPreset, sliceIndex)}
        width={config.columns}
        height={config.rows}
        alt={`${config.label} non-contrast CT slice ${sliceIndex + 1} of ${config.count}`}
        className="block size-full select-none object-contain"
      />


      <div className="pointer-events-none absolute inset-0 font-mono text-xs font-semibold text-white/75 [text-shadow:0_1px_3px_#000]">
        <OrientationMarkers plane={plane} />
      </div>
    </div>
  );
}

export function IschemicBrainViewer() {
  const [plane, setPlane] = useState<Plane>("axial");
  const [windowPreset, setWindowPreset] = useState<WindowPreset>("brain");
  const [sliceByPlane, setSliceByPlane] = useState<Record<Plane, number>>({
    axial: Math.floor(SERIES.axial.count / 2),
    coronal: Math.floor(SERIES.coronal.count / 2),
    sagittal: Math.floor(SERIES.sagittal.count / 2)
  });
  const viewLabel = "ภาพ CT อ้างอิง";
  const [isExpanded, setIsExpanded] = useState(false);
  const [zoom, setZoom] = useState(1);
  const filmstripRef = useRef<HTMLDivElement>(null);
  const wheelLockRef = useRef(false);

  const config = SERIES[plane];
  const selectedSlice = sliceByPlane[plane];
  const selectedWindow = WINDOWS[windowPreset];

  const changeSlice = (next: number | ((current: number) => number)) => {
    setSliceByPlane((current) => {
      const raw = typeof next === "function" ? next(current[plane]) : next;
      const bounded = Math.max(0, Math.min(config.count - 1, raw));
      return { ...current, [plane]: bounded };
    });
  };

  // Projected slice spacing verified against ImagePositionPatient in export order.
  const distanceFromFirstMm = selectedSlice * config.spacingMm;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const expandRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const filmstrip = filmstripRef.current;
    const selectedFrame = filmstrip?.querySelector<HTMLElement>(
      `[data-slice-index="${selectedSlice}"]`
    );
    if (!filmstrip || !selectedFrame) return;
    filmstrip.scrollTo({
      left: selectedFrame.offsetLeft - (filmstrip.clientWidth - selectedFrame.clientWidth) / 2,
      behavior: "smooth"
    });
  }, [plane, selectedSlice]);

  useEffect(() => {
    [-1, 1].forEach((offset) => {
      const next = selectedSlice + offset;
      if (next < 0 || next >= config.count) return;
      const image = new Image();
      image.src = imagePath(plane, windowPreset, next);
    });
  }, [config.count, plane, selectedSlice, windowPreset]);

  useEffect(() => {
    if (!isExpanded) return;
    const previousOverflow = document.body.style.overflow;
    const dialog = dialogRef.current;
    const opener = expandRef.current;
    if (!dialog) return;
    dialog.showModal();
    closeRef.current?.focus();
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
      opener?.focus({ preventScroll: true });
    };
  }, [isExpanded]);

  const handleWheel = (event: React.WheelEvent) => {
    event.preventDefault();
    if (wheelLockRef.current || Math.abs(event.deltaY) < 2) return;
    wheelLockRef.current = true;
    changeSlice((current) => current + (event.deltaY > 0 ? 1 : -1));
    window.setTimeout(() => {
      wheelLockRef.current = false;
    }, 38);
  };

  const mainScan = (
    <ScanImage
      plane={plane}
      windowPreset={windowPreset}
      sliceIndex={selectedSlice}
      className="aspect-square size-full"
    />
  );

  return (
    <div className="ct-viewer text-slate-100 overflow-hidden rounded-2xl border border-white/10 bg-[#030506] p-3 sm:p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Layers3 className="size-4 text-med-cyan" aria-hidden />
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-300">
              {viewLabel}
            </p>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            {config.labelThai} · ภาพที่ {selectedSlice + 1}/{config.count} · {config.spacingMm.toFixed(1)} mm
          </p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2" role="group" aria-label="เลือกระนาบภาพ CT">
        {PLANES.map((item) => {
          const itemConfig = SERIES[item];
          return (
            <button
              key={item}
              type="button"
              onClick={() => setPlane(item)}
              aria-pressed={plane === item}
              className={cn(
                "rounded-xl border px-2 py-3 text-left transition sm:px-3",
                plane === item
                  ? "border-med-cyan/55 bg-med-cyan/15 text-white shadow-glow"
                  : "border-white/10 bg-white/[0.035] text-slate-400 hover:border-white/25"
              )}
            >
              <span className="block text-sm font-semibold">{itemConfig.label}</span>
              <span className="mt-1 block text-[10px]">{itemConfig.labelThai} · {itemConfig.count} ภาพ</span>
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label="เลือก CT window">
        <span className="mr-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">Window</span>
        {WINDOW_PRESETS.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setWindowPreset(item)}
            aria-pressed={windowPreset === item}
            className={cn(
              "rounded-lg border px-3 py-2 text-[11px] font-semibold transition",
              windowPreset === item
                ? "border-white/30 bg-white/15 text-white"
                : "border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/25"
            )}
          >
            {WINDOWS[item].shortLabel}
          </button>
        ))}
        <span className="ml-auto text-[10px] text-slate-500">
          W {selectedWindow.width} · L {selectedWindow.center}
        </span>
      </div>


      <div
        className="relative mx-auto mt-4 aspect-square w-full max-w-[780px] overflow-hidden rounded-xl border border-white/10 bg-black outline-none"
        onWheel={handleWheel}
        tabIndex={0}
        aria-label="CT viewer ใช้ล้อเมาส์เพื่อเปลี่ยน slice"
      >
        {mainScan}
        <div className="pointer-events-none absolute left-3 top-3 rounded bg-black/70 px-2 py-1 font-mono text-[10px] text-white/75 backdrop-blur">
          {viewLabel} · {config.label.toUpperCase()} · IM {String(selectedSlice + 1).padStart(2, "0")}/{config.count}
        </div>
        <div className="pointer-events-none absolute bottom-3 left-3 rounded bg-black/70 px-2 py-1 font-mono text-[10px] text-white/65 backdrop-blur">
          {config.orientation}
        </div>
        <div className="pointer-events-none absolute bottom-3 right-3 rounded bg-black/70 px-2 py-1 font-mono text-[10px] text-white/65 backdrop-blur">
          ห่างจากชั้นแรก {distanceFromFirstMm.toFixed(1)} มม.
        </div>
        <button
          type="button"
          ref={expandRef}
          onClick={() => {
            setZoom(1);
            setIsExpanded(true);
          }}
          className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-black/75 px-2.5 py-2 text-[10px] font-semibold text-white backdrop-blur transition hover:border-med-cyan/40"
        >
          <Maximize2 className="size-3.5" aria-hidden />
          ขยายภาพ
        </button>
      </div>

      <div className="mt-4 flex items-center gap-3">
        <button
          type="button"
          onClick={() => changeSlice((current) => current - 1)}
          disabled={selectedSlice === 0}
          aria-label="ดูภาพก่อนหน้า"
          className="rounded-lg border border-white/10 bg-white/5 p-2 text-slate-300 transition hover:border-white/25 disabled:opacity-30"
        >
          <ChevronLeft className="size-4" aria-hidden />
        </button>
        <label className="min-w-0 flex-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
          ภาพที่ {selectedSlice + 1} / {config.count}
          <input
            type="range"
            min={0}
            max={config.count - 1}
            value={selectedSlice}
            onChange={(event) => changeSlice(Number(event.target.value))}
            aria-label={`${config.label} slice level`}
            className="mt-2 block w-full accent-cyan-400"
          />
        </label>
        <button
          type="button"
          onClick={() => changeSlice((current) => current + 1)}
          disabled={selectedSlice === config.count - 1}
          aria-label="ดูภาพถัดไป"
          className="rounded-lg border border-white/10 bg-white/5 p-2 text-slate-300 transition hover:border-white/25 disabled:opacity-30"
        >
          <ChevronRight className="size-4" aria-hidden />
        </button>
      </div>

      <div className="mt-4 border-t border-white/10 pt-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
            {config.label} · ภาพอ้างอิง {config.count} ภาพ
          </p>
          <p className="text-[10px] text-slate-600">เลื่อนแถบหรือใช้ล้อเมาส์บนภาพใหญ่</p>
        </div>
        <div
          ref={filmstripRef}
          className="flex snap-x gap-2 overflow-x-auto pb-2"
          aria-label={`${config.label} CT filmstrip`}
        >
          {Array.from({ length: config.count }, (_, index) => (
            <button
              key={`${plane}-${index}`}
              type="button"
              data-slice-index={index}
              onClick={() => changeSlice(index)}
              aria-label={`เลือก ${config.label} slice ${index + 1}`}
              aria-pressed={selectedSlice === index}
              className={cn(
                "relative aspect-square w-24 shrink-0 snap-center overflow-hidden rounded-lg border bg-black p-0.5 transition sm:w-28",
                selectedSlice === index
                  ? "border-med-cyan shadow-glow"
                  : "border-white/10 hover:border-white/30"
              )}
            >
              {/* Native images are intentional for the lightweight static CT filmstrip. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imagePath(plane, "brain", index)}
                alt=""
                width={config.columns}
                height={config.rows}
                loading="lazy"
                className="size-full object-contain"
              />
              <span className="absolute bottom-1 right-1 rounded bg-black/75 px-1.5 py-0.5 font-mono text-[8px] text-white/70">
                {index + 1}
              </span>
            </button>
          ))}
        </div>
      </div>

      <p className="mt-3 text-xs text-slate-300">ทิศหลักอ้างอิงผู้ป่วย: R ขวา · L ซ้าย · A หน้า · P หลัง · S ศีรษะ · I เท้า</p>
      {isExpanded && (
        <dialog
          ref={dialogRef}
          className="fixed inset-0 m-0 flex h-dvh max-h-none w-screen max-w-none flex-col bg-black/95 p-3 backdrop:bg-black sm:p-5"
          onCancel={(event) => { event.preventDefault(); setIsExpanded(false); }}
          onKeyDown={(event) => {
            if (event.key === "Tab") {
              const controls = event.currentTarget.querySelectorAll<HTMLElement>("button:enabled, input:enabled");
              const first = controls[0], last = controls[controls.length - 1];
              if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
              else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
            } else if (!(event.target instanceof HTMLInputElement)) {
              if (["ArrowLeft", "ArrowDown", "ArrowRight", "ArrowUp"].includes(event.key)) {
                event.preventDefault();
                const step = event.key === "ArrowLeft" || event.key === "ArrowDown" ? -1 : 1;
                changeSlice((current) => current + step);
              }
            }
          }}
          aria-modal="true"
          aria-label={`ภาพ CT ขยาย ${config.label} slice ${selectedSlice + 1}`}
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-med-cyan">{viewLabel}</p>
              <p className="mt-1 text-xs text-slate-400">
                {config.label} · ภาพที่ {selectedSlice + 1}/{config.count} · ห่างจากชั้นแรก {distanceFromFirstMm.toFixed(1)} มม. · {Math.round(zoom * 100)}%
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setZoom((current) => Math.max(1, current - 0.5))}
                disabled={zoom <= 1}
                aria-label="ซูมออก"
                className="rounded-lg border border-white/15 bg-white/5 p-2 text-white disabled:opacity-30"
              >
                <Minus className="size-4" aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => setZoom((current) => Math.min(4, current + 0.5))}
                disabled={zoom >= 4}
                aria-label="ซูมเข้า"
                className="rounded-lg border border-white/15 bg-white/5 p-2 text-white disabled:opacity-30"
              >
                <Plus className="size-4" aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => setIsExpanded(false)}
                ref={closeRef}
                aria-label="ปิดภาพขยาย"
                className="ml-2 rounded-lg border border-white/15 bg-white/5 p-2 text-white"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-auto rounded-xl border border-white/10 bg-black" onWheel={handleWheel}>
            <div className="mx-auto aspect-square min-w-[320px]" style={{ width: `${zoom * 100}%` }}>
              {mainScan}
            </div>
          </div>

          <div className="mt-3 flex items-center gap-3">
            <button
              type="button"
              onClick={() => changeSlice((current) => current - 1)}
              disabled={selectedSlice === 0}
              aria-label="ดูภาพก่อนหน้าในโหมดขยาย"
              className="rounded-lg border border-white/15 bg-white/5 p-2 text-white disabled:opacity-30"
            >
              <ChevronLeft className="size-4" aria-hidden />
            </button>
            <input
              type="range"
              min={0}
              max={config.count - 1}
              value={selectedSlice}
              onChange={(event) => changeSlice(Number(event.target.value))}
              aria-label={`${config.label} slice level in expanded view`}
              className="block min-w-0 flex-1 accent-cyan-400"
            />
            <button
              type="button"
              onClick={() => changeSlice((current) => current + 1)}
              disabled={selectedSlice === config.count - 1}
              aria-label="ดูภาพถัดไปในโหมดขยาย"
              className="rounded-lg border border-white/15 bg-white/5 p-2 text-white disabled:opacity-30"
            >
              <ChevronRight className="size-4" aria-hidden />
            </button>
          </div>
        </dialog>
      )}
    </div>
  );
}
