"use client";

import { assetPath } from "@/lib/assetPath";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Layers3,
  Maximize2,
  Minus,
  Plus,
  X
} from "lucide-react";
import type {
  ReperfusionMode,
  StrokeTerritory,
  TerritoryId
} from "@/types/stroke";
import type { IschemiaSimulationState } from "@/lib/ischemiaModel";
import { cn, formatTeachingIndex } from "@/lib/utils";

interface IschemicBrainViewerProps {
  territory: StrokeTerritory;
  timeMinutes: number;
  reperfusionMode: ReperfusionMode;
  state: IschemiaSimulationState;
}

type Plane = "axial" | "coronal" | "sagittal";
type WindowPreset = "brain" | "narrow" | "bone";
type LesionMode = "ct-like" | "learning" | "off";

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
    orientation: "ด้านขวา → ด้านซ้าย"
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
const scanImagePromises = new Map<string, Promise<HTMLImageElement>>();

function imagePath(plane: Plane, windowPreset: WindowPreset, zeroBasedIndex: number) {
  const filename = String(zeroBasedIndex + 1).padStart(3, "0");
  return assetPath(`/ct-learning/${plane}/${windowPreset}/${filename}.webp`);
}

function loadScanImage(path: string) {
  if (!scanImagePromises.has(path)) {
    scanImagePromises.set(
      path,
      new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error(`Unable to load CT image: ${path}`));
        image.src = path;
      })
    );
  }
  return scanImagePromises.get(path)!;
}

function lesionPath(plane: Plane, territoryId: TerritoryId) {
  if (plane === "coronal") {
    switch (territoryId) {
      case "left-mca":
        return "M560 205 C685 176 821 245 851 390 C877 525 823 690 672 785 C629 758 595 695 581 622 C613 543 615 448 574 368 C548 316 541 254 560 205 Z";
      case "right-mca":
        return "M440 205 C315 176 179 245 149 390 C123 525 177 690 328 785 C371 758 405 695 419 622 C387 543 385 448 426 368 C452 316 459 254 440 205 Z";
      case "aca":
        return "M410 145 C458 113 542 113 590 145 C570 270 579 410 548 554 C534 616 466 616 452 554 C421 410 430 270 410 145 Z";
      case "pca":
        return "M260 565 C343 514 425 543 500 612 C575 543 657 514 740 565 C729 687 647 786 500 813 C353 786 271 687 260 565 Z";
      case "vertebrobasilar":
      case "brainstem":
        return "M414 522 C458 488 542 488 586 522 C612 623 584 744 500 804 C416 744 388 623 414 522 Z";
      case "cerebellum":
        return "M234 603 C319 548 416 586 470 685 C417 800 299 829 210 748 C187 697 196 647 234 603 Z M766 603 C681 548 584 586 530 685 C583 800 701 829 790 748 C813 697 804 647 766 603 Z";
      case "internal-capsule":
        return "M386 355 C421 328 460 352 468 421 L454 603 C426 630 391 596 394 533 Z M614 355 C579 328 540 352 532 421 L546 603 C574 630 609 596 606 533 Z";
      case "basal-ganglia":
        return "M315 349 C365 300 444 330 469 417 C454 505 381 547 319 493 C289 452 291 394 315 349 Z M685 349 C635 300 556 330 531 417 C546 505 619 547 681 493 C711 452 709 394 685 349 Z";
      default:
        return "";
    }
  }

  if (plane === "sagittal") {
    switch (territoryId) {
      case "left-mca":
      case "right-mca":
        return "M265 258 C360 174 553 159 713 236 C816 286 838 409 785 520 C741 611 647 665 535 688 C456 650 398 591 359 516 C310 422 273 343 265 258 Z";
      case "aca":
        return "M283 221 C397 151 578 151 696 211 C642 247 587 302 557 375 C525 449 458 477 371 446 C318 397 286 315 283 221 Z";
      case "pca":
        return "M568 351 C662 293 780 330 823 431 C845 530 786 635 665 681 C594 648 555 575 547 492 C541 432 548 385 568 351 Z";
      case "vertebrobasilar":
      case "brainstem":
        return "M466 468 C518 429 594 450 622 520 C634 615 586 716 516 769 C463 724 440 634 449 548 C451 513 456 486 466 468 Z";
      case "cerebellum":
        return "M612 530 C703 476 818 521 850 621 C849 726 770 803 653 797 C589 739 571 632 612 530 Z";
      case "internal-capsule":
        return "M414 365 C463 331 514 356 530 421 L513 604 C477 632 433 590 426 527 Z";
      case "basal-ganglia":
        return "M367 335 C426 290 515 316 550 399 C546 490 474 543 400 508 C353 470 340 389 367 335 Z";
      default:
        return "";
    }
  }

  switch (territoryId) {
    case "left-mca":
      return "M555 230 C690 190 835 275 846 442 C855 590 760 727 595 752 C650 642 637 538 584 451 C548 391 529 305 555 230 Z";
    case "right-mca":
      return "M445 230 C310 190 165 275 154 442 C145 590 240 727 405 752 C350 642 363 538 416 451 C452 391 471 305 445 230 Z";
    case "aca":
      return "M405 173 C456 142 544 142 595 173 C561 288 554 405 500 489 C446 405 439 288 405 173 Z";
    case "pca":
      return "M283 603 C348 548 424 548 500 614 C576 548 652 548 717 603 C692 733 606 806 500 801 C394 806 308 733 283 603 Z";
    case "vertebrobasilar":
      return "M355 604 C408 548 592 548 645 604 C620 747 567 821 500 825 C433 821 380 747 355 604 Z";
    case "brainstem":
      return "M427 542 C468 513 532 513 573 542 C594 626 564 729 500 766 C436 729 406 626 427 542 Z";
    case "cerebellum":
      return "M245 626 C327 561 413 611 463 689 C410 791 299 816 218 749 C195 706 205 661 245 626 Z M755 626 C673 561 587 611 537 689 C590 791 701 816 782 749 C805 706 795 661 755 626 Z";
    case "internal-capsule":
      return "M398 393 C430 360 463 376 474 425 L455 589 C429 620 394 586 400 534 Z M602 393 C570 360 537 376 526 425 L545 589 C571 620 606 586 600 534 Z";
    case "basal-ganglia":
      return "M326 381 C373 326 445 350 467 426 C455 505 388 539 329 493 C302 456 305 416 326 381 Z M674 381 C627 326 555 350 533 426 C545 505 612 539 671 493 C698 456 695 416 674 381 Z";
    default:
      return "";
  }
}

function lesionVisibility(plane: Plane, territoryId: TerritoryId, sliceIndex: number, sliceCount: number) {
  const position = sliceIndex / Math.max(sliceCount - 1, 1);
  const rangesByPlane: Record<Plane, Partial<Record<TerritoryId, [number, number]>>> = {
    axial: {
      "left-mca": [0.28, 0.88], "right-mca": [0.28, 0.88], aca: [0.5, 0.96],
      pca: [0.25, 0.72], vertebrobasilar: [0.05, 0.43], brainstem: [0.05, 0.35],
      cerebellum: [0.02, 0.32], "internal-capsule": [0.35, 0.68], "basal-ganglia": [0.33, 0.65]
    },
    coronal: {
      "left-mca": [0.16, 0.86], "right-mca": [0.16, 0.86], aca: [0.22, 0.82],
      pca: [0.38, 0.92], vertebrobasilar: [0.3, 0.74], brainstem: [0.31, 0.7],
      cerebellum: [0.35, 0.9], "internal-capsule": [0.25, 0.76], "basal-ganglia": [0.24, 0.78]
    },
    sagittal: {
      "left-mca": [0.38, 0.98], "right-mca": [0.02, 0.62], aca: [0.25, 0.75],
      pca: [0.24, 0.78], vertebrobasilar: [0.33, 0.69], brainstem: [0.36, 0.66],
      cerebellum: [0.2, 0.8], "internal-capsule": [0.34, 0.68], "basal-ganglia": [0.29, 0.72]
    }
  };
  const ranges = rangesByPlane[plane];
  const [start, end] = ranges[territoryId] ?? [0, 1];
  if (position < start || position > end) return 0;
  const normalized = (position - start) / Math.max(end - start, 0.001);
  return Math.max(0.12, Math.sin(Math.PI * normalized));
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
  territoryId: TerritoryId;
  state: IschemiaSimulationState;
  timeMinutes: number;
  lesionMode: LesionMode;
  className?: string;
}

function ScanImage({
  plane,
  windowPreset,
  sliceIndex,
  territoryId,
  state,
  timeMinutes,
  lesionMode,
  className
}: ScanImageProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const config = SERIES[plane];
  const visibility = lesionVisibility(plane, territoryId, sliceIndex, config.count);
  const path = lesionPath(plane, territoryId);
  const coreScale = 0.16 + Math.sqrt(state.core / 100) * 0.72;
  const atRiskScale = Math.max(
    coreScale + 0.07,
    0.3 + Math.sqrt(Math.min(100, state.core + state.penumbra) / 100) * 0.58
  );
  const recoveryScale = Math.min(0.96, atRiskScale + 0.06);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    const source = imagePath(plane, windowPreset, sliceIndex);

    loadScanImage(source).then((image) => {
      if (cancelled || !canvasRef.current) return;
      const activeCanvas = canvasRef.current;
      const context = activeCanvas.getContext("2d");
      if (!context) return;

      activeCanvas.width = image.naturalWidth;
      activeCanvas.height = image.naturalHeight;
      const width = activeCanvas.width;
      const height = activeCanvas.height;
      context.clearRect(0, 0, width, height);
      context.drawImage(image, 0, 0, width, height);

      if (lesionMode !== "ct-like" || !path || visibility <= 0) return;

      const lesion = new Path2D(path);
      const timeRatio = Math.max(0, Math.min(timeMinutes / 360, 1));
      const reperfusionFade = 1 - (state.recovery / 100) * 0.48;
      const effectStrength =
        (0.025 + 0.975 * Math.pow(timeRatio, 0.72)) *
        (0.58 + (state.core / 100) * 0.5) *
        reperfusionFade *
        visibility;
      const scaleX = width / 1000;
      const scaleY = height / 1000;

      // Regional blur and reduced contrast mimic loss of gray-white differentiation.
      context.save();
      context.scale(scaleX, scaleY);
      context.clip(lesion);
      context.setTransform(1, 0, 0, 1, 0, 0);
      const swelling = 1 + effectStrength * 0.012;
      const swollenWidth = width * swelling;
      const swollenHeight = height * swelling;
      context.globalAlpha = Math.min(0.82, 0.18 + effectStrength * 0.62);
      context.filter = `blur(${0.45 + effectStrength * 2.2}px) brightness(${1 - effectStrength * 0.11}) contrast(${1 - effectStrength * 0.24})`;
      context.drawImage(
        image,
        -(swollenWidth - width) / 2,
        -(swollenHeight - height) / 2,
        swollenWidth,
        swollenHeight
      );
      context.filter = "none";
      context.globalAlpha = 0.018 + effectStrength * 0.13;
      context.fillStyle = "#03090c";
      context.fillRect(0, 0, width, height);
      context.restore();

      // The infarct core becomes progressively more hypoattenuating than its surroundings.
      context.save();
      context.translate(width / 2, height / 2);
      context.scale(scaleX * coreScale, scaleY * coreScale);
      context.translate(-500, -500);
      context.clip(lesion);
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.globalAlpha = (0.015 + effectStrength * 0.095) * (0.35 + state.core / 100);
      context.fillStyle = "#020609";
      context.fillRect(0, 0, width, height);
      context.restore();

      // A softly feathered edge avoids the cartoon-like hard boundary of a color map.
      context.save();
      context.scale(scaleX, scaleY);
      context.globalAlpha = effectStrength * 0.055;
      context.filter = `blur(${5 + effectStrength * 9}px)`;
      context.fillStyle = "#02070a";
      context.fill(lesion);
      context.restore();
    });

    return () => {
      cancelled = true;
    };
  }, [
    coreScale,
    lesionMode,
    path,
    plane,
    sliceIndex,
    state.core,
    state.recovery,
    territoryId,
    timeMinutes,
    visibility,
    windowPreset
  ]);

  return (
    <div className={cn("relative overflow-hidden bg-black", className)}>
      <canvas
        ref={canvasRef}
        width={config.columns}
        height={config.rows}
        role="img"
        aria-label={`${config.label} non-contrast CT slice ${sliceIndex + 1} of ${config.count}`}
        className="block size-full select-none object-contain"
      />

      {lesionMode === "learning" && path && visibility > 0 && (
        <svg
          viewBox="0 0 1000 1000"
          preserveAspectRatio="xMidYMid meet"
          className="pointer-events-none absolute inset-0 size-full"
          aria-hidden="true"
        >
          <path
            d={path}
            fill={`rgba(34,211,238,${(state.hypoperfusion / 100) * 0.12 * visibility})`}
            stroke="rgba(103,232,249,0.82)"
            strokeWidth="5"
            strokeDasharray="13 10"
            vectorEffect="non-scaling-stroke"
            style={{ transition: "fill 300ms ease" }}
          />
          {state.recovery > 0.5 && (
            <g
              style={{
                transform: `scale(${recoveryScale})`,
                transformOrigin: "500px 500px",
                transition: "transform 300ms ease"
              }}
            >
              <path
                d={path}
                fill={`rgba(52,211,153,${(state.recovery / 100) * 0.13 * visibility})`}
                stroke="rgba(110,231,183,0.72)"
                strokeWidth="4"
                vectorEffect="non-scaling-stroke"
              />
            </g>
          )}
          <g
            style={{
              transform: `scale(${atRiskScale})`,
              transformOrigin: "500px 500px",
              transition: "transform 300ms ease"
            }}
          >
            <path
              d={path}
              fill={`rgba(251,191,36,${(state.penumbra / 100) * 0.2 * visibility})`}
              style={{ transition: "fill 300ms ease" }}
            />
          </g>
          <g
            style={{
              transform: `scale(${coreScale})`,
              transformOrigin: "500px 500px",
              transition: "transform 300ms ease"
            }}
          >
            <path
              d={path}
              fill={`rgba(244,63,94,${(0.04 + (state.core / 100) * 0.24) * visibility})`}
              style={{ transition: "fill 300ms ease" }}
            />
          </g>
        </svg>
      )}

      <div className="pointer-events-none absolute inset-0 font-mono text-xs font-semibold text-white/75 [text-shadow:0_1px_3px_#000]">
        <OrientationMarkers plane={plane} />
      </div>
    </div>
  );
}

export function IschemicBrainViewer({
  territory,
  timeMinutes,
  state
}: IschemicBrainViewerProps) {
  const [plane, setPlane] = useState<Plane>("axial");
  const [windowPreset, setWindowPreset] = useState<WindowPreset>("brain");
  const [sliceByPlane, setSliceByPlane] = useState<Record<Plane, number>>({
    axial: Math.floor(SERIES.axial.count / 2),
    coronal: Math.floor(SERIES.coronal.count / 2),
    sagittal: Math.floor(SERIES.sagittal.count / 2)
  });
  const [lesionMode, setLesionMode] = useState<LesionMode>("ct-like");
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

  const positionMm = useMemo(
    () => (selectedSlice - (config.count - 1) / 2) * config.spacingMm,
    [config.count, config.spacingMm, selectedSlice]
  );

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
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsExpanded(false);
      if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
        changeSlice((current) => current - 1);
      }
      if (event.key === "ArrowRight" || event.key === "ArrowUp") {
        changeSlice((current) => current + 1);
      }
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  });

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
      territoryId={territory.id}
      state={state}
      timeMinutes={timeMinutes}
      lesionMode={lesionMode}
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
              Real NCCT · Multiplanar study
            </p>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            {config.labelThai} · Slice {selectedSlice + 1}/{config.count} · {config.spacingMm.toFixed(1)} mm
          </p>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="รูปแบบการแสดงรอยโรคจำลอง">
          {([
            ["ct-like", "CT-like", Eye],
            ["learning", "แผนที่สี", Layers3],
            ["off", "ซ่อน", EyeOff]
          ] as const).map(([mode, label, Icon]) => (
            <button
              key={mode}
              type="button"
              onClick={() => setLesionMode(mode)}
              aria-pressed={lesionMode === mode}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-[11px] font-semibold transition",
                lesionMode === mode
                  ? "border-med-cyan/40 bg-med-cyan/15 text-med-cyan"
                  : "border-white/10 bg-white/5 text-slate-400"
              )}
            >
              <Icon className="size-3.5" aria-hidden />
              {label}
            </button>
          ))}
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

      {lesionMode === "ct-like" && (
        <div className="mt-3 rounded-lg border border-white/10 bg-white/[0.035] px-3 py-2.5 text-xs leading-5 text-slate-300">
          <span className="font-semibold text-white">
            {timeMinutes < 60
              ? "Hyperacute: รอยโรคอาจยังไม่ชัดบน NCCT"
              : timeMinutes < 180
                ? "Early change: เริ่มเห็นความหนาแน่นลดลงและ gray–white differentiation ลดลง"
                : "Progressing infarction: hypodensity และ tissue swelling ชัดขึ้นในแบบจำลอง"}
          </span>
          <span className="mt-1 block text-[10px] text-slate-500">
            รอยจำลองแสดงต่อเนื่องใน {config.label} และจะเปลี่ยนตาม slice กับ Time after onset
          </span>
        </div>
      )}

      <div
        className="relative mx-auto mt-4 aspect-square w-full max-w-[780px] overflow-hidden rounded-xl border border-white/10 bg-black outline-none"
        onWheel={handleWheel}
        tabIndex={0}
        aria-label="CT viewer ใช้ล้อเมาส์เพื่อเปลี่ยน slice"
      >
        {mainScan}
        <div className="pointer-events-none absolute left-3 top-3 rounded bg-black/70 px-2 py-1 font-mono text-[10px] text-white/75 backdrop-blur">
          {config.label.toUpperCase()} · IM {String(selectedSlice + 1).padStart(2, "0")}/{config.count}
        </div>
        <div className="pointer-events-none absolute bottom-3 left-3 rounded bg-black/70 px-2 py-1 font-mono text-[10px] text-white/65 backdrop-blur">
          {config.orientation}
        </div>
        <div className="pointer-events-none absolute bottom-3 right-3 rounded bg-black/70 px-2 py-1 font-mono text-[10px] text-white/65 backdrop-blur">
          {positionMm >= 0 ? "+" : ""}{positionMm.toFixed(1)} mm
        </div>
        <button
          type="button"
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
          Slice {selectedSlice + 1} / {config.count}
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
            {config.label} filmstrip · {config.count} real frames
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

      <div className="mt-3 grid grid-cols-2 gap-2 border-t border-white/10 pt-3 sm:grid-cols-4">
        {[
          ["Hypoperfusion", state.hypoperfusion],
          ["Penumbra", state.penumbra],
          ["Core", state.core],
          ["Recovery", state.recovery]
        ].map(([label, value]) => (
          <div key={String(label)} className="flex items-baseline justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{label}</span>
            <span className="text-[11px] text-slate-200">{formatTeachingIndex(Number(value))}</span>
          </div>
        ))}
      </div>

      <p className="mt-2 text-[11px] leading-5 text-slate-400">
        Relative teaching indices เป็นค่าอิสระต่อกัน ไม่ใช่สัดส่วนเนื้อเยื่อและไม่บวกรวมเป็น 100
      </p>
      <p className="mt-1 text-[11px] font-semibold text-med-amber">
        Conceptual model — not patient prediction
      </p>

      <p className="mt-3 text-[11px] leading-5 text-slate-500">
        ภาพเป็น pixel-only export จาก NCCT study เดียวกันทั้ง 3 ระนาบ ไม่มี DICOM metadata ในไฟล์เว็บ · CT-like mode จำลอง hypoattenuation, loss of gray–white differentiation และ swelling เพื่อการเรียน ไม่ใช่ผลอ่านภาพหรือเครื่องมือวินิจฉัย
      </p>

      {isExpanded && (
        <div
          className="fixed inset-0 z-[100] flex flex-col bg-black/95 p-3 backdrop-blur sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label={`ภาพ CT ขยาย ${config.label} slice ${selectedSlice + 1}`}
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-med-cyan">Expanded CT viewer</p>
              <p className="mt-1 text-xs text-slate-400">
                {config.label} · Slice {selectedSlice + 1}/{config.count} · {Math.round(zoom * 100)}%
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
        </div>
      )}
    </div>
  );
}
