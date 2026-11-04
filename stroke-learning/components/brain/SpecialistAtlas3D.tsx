"use client";

import { Component, Suspense, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { Canvas, useLoader } from "@react-three/fiber";
import type { ThreeEvent } from "@react-three/fiber";
import { OrbitControls, Html } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as THREE from "three";
import { Brain, RotateCcw, Search, ShieldAlert, ChevronDown, Eye, EyeOff } from "lucide-react";
import { specialistAtlasGuides } from "@/data/specialistAtlasGuides";
import { CorticalSurfaceModel, corticalRegionMap, corticalStudyLandmarks } from "./CorticalSurfaceModel";
import corticalManifest from "@/public/models/specialist-v2/cortical-surface-manifest.json";
import { assetPath } from "@/lib/assetPath";
import sourceManifest from "@/public/models/specialist-v2/manifest.json";

type Region = (typeof sourceManifest.structures)[number];
type Side = "both" | "left" | "right";
type ViewMode = "surface" | "deep" | "focus";
type SurfaceSource = "detail" | "hra";
type CameraPreset = "oblique" | "front" | "back" | "left" | "right" | "top";
type ClipAxis = "none" | "x" | "y" | "z";
type LayerId = "cortex" | "deepNuclei" | "whiteMatter" | "brainstem" | "cerebellum" | "ventricles" | "other";

const MODEL = assetPath("/models/specialist-v2/allen-human-brain-v1.4.glb");
const SURFACE_LAYERS: LayerId[] = ["cortex", "cerebellum", "brainstem", "other"];
const DEEP_LAYERS: LayerId[] = ["deepNuclei", "cerebellum", "brainstem", "other"];
const CAMERA_POSITIONS: Record<CameraPreset, [number, number, number]> = {
  oblique: [3.2, 1.15, 4.1],
  front: [0, 0.35, 4.5], back: [0, 0.35, -4.5],
  left: [-4.5, 0.25, 0], right: [4.5, 0.25, 0], top: [0, 4.5, 0.01]
};
const GROUPS: { id: LayerId; title: string; color: string }[] = [
  { id: "cortex", title: "Cortex / Gyri", color: "#dc9da1" },
  { id: "deepNuclei", title: "Deep nuclei", color: "#e2af65" },
  { id: "whiteMatter", title: "White matter", color: "#b7c8df" },
  { id: "brainstem", title: "Brainstem", color: "#7cc6cb" },
  { id: "cerebellum", title: "Cerebellum", color: "#afa8d9" },
  { id: "ventricles", title: "Ventricles", color: "#74b9eb" },
  { id: "other", title: "Other regions", color: "#9eb8b4" }
];

const groupColors: Record<string, string> = Object.fromEntries(GROUPS.map((g) => [g.id, g.color]));
const regions = sourceManifest.structures as Region[];
const regionMap = new Map(regions.map((region) => [region.id, region]));


interface ModelProps {
  selectedId: string | null;
  onSelect: (name: string) => void;
  onHover: (name: string | null) => void;
  selectedLayers: ReadonlySet<string>;
  laterality: Side;
  clipAxis: ClipAxis;
  clipAmount: number;
  viewMode: ViewMode;
  ghostCortex: boolean;
}

function AtlasModel({ selectedId, onSelect, onHover, selectedLayers, laterality, clipAxis, clipAmount, viewMode, ghostCortex }: ModelProps) {
  const gltf = useLoader(GLTFLoader, MODEL);
  const base = useMemo(() => {
    // Clone the original cached GLTF scene, never mutate source materials or geometry.
    const scene = gltf.scene.clone(true);
    const byId = new Map<string, THREE.Mesh>();
    scene.traverse((part) => {
      if (!(part instanceof THREE.Mesh)) return;
      byId.set(part.name, part);
      part.material = new THREE.MeshStandardMaterial({
        color: groupColors[regionMap.get(part.name)?.group ?? "other"],
        roughness: 0.88, metalness: 0, side: THREE.FrontSide
      });
    });
    const bounds = new THREE.Box3().setFromObject(scene);
    const center = bounds.getCenter(new THREE.Vector3());
    const size = bounds.getSize(new THREE.Vector3());
    const scale = 3.1 / (Math.max(size.x, size.y, size.z) || 1);
    scene.position.sub(center);
    return { scene, byId, scale };
  }, [gltf]);

  useEffect(() => {
    const normal = clipAxis === "x" ? new THREE.Vector3(1, 0, 0) :
      clipAxis === "y" ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, 1);
    const planes = clipAxis === "none" ? [] : [new THREE.Plane(normal, clipAmount)];
    base.byId.forEach((mesh, id) => {
      const r = regionMap.get(id);
      if (!r) { mesh.visible = false; return; }
      const visible = (viewMode === "focus" ? id === selectedId :
        selectedLayers.has(r.group) || (ghostCortex && viewMode === "deep" && r.group === "cortex")) &&
        (laterality === "both" || r.side === laterality || r.side === "midline");
      mesh.visible = visible;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      const active = id === selectedId;
      mat.color.set(active ? "#087f88" : groupColors[r.group] ?? "#9eb8b4");
      mat.emissive.set(active ? "#154e53" : "#000000");
      mat.emissiveIntensity = active ? 0.14 : 0;
      mat.opacity = ghostCortex && viewMode === "deep" && r.group === "cortex" && !active ? 0.12 : 1;
      mat.transparent = mat.opacity < 1;
      mat.depthWrite = mat.opacity >= 0.85;
      mat.clippingPlanes = planes;
      mat.needsUpdate = true;
    });
  }, [base, selectedId, selectedLayers, laterality, clipAxis, clipAmount, viewMode, ghostCortex]);

  useEffect(() => () => {
    base.byId.forEach((mesh) => {
      (mesh.material as THREE.Material).dispose();
    });
  }, [base]);

  const handlePick = (event: ThreeEvent<MouseEvent>) => {
    const id = event.object.name;
    if (regionMap.has(id) && event.object.visible) {
      event.stopPropagation();
      onSelect(id);
    }
  };
  const handleHover = (event: ThreeEvent<PointerEvent>) => {
    const id = event.object.name;
    onHover(regionMap.has(id) && event.object.visible ? id : null);
  };

  return <group scale={base.scale}>
    <primitive object={base.scene} onClick={handlePick} onPointerMove={handleHover} onPointerOut={() => onHover(null)} />
  </group>;
}

class AtlasErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { failed: false };
  }
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (this.state.failed) return <Html center><div className="w-64 rounded-xl bg-white p-4 text-sm text-red-800 shadow-lg">
      ไม่สามารถเปิดโมเดล 3D ได้ โปรดตรวจสอบ WebGL และไฟล์ Atlas
    </div></Html>;
    return this.props.children;
  }
}

function Scene(props: ModelProps & {
  cameraPreset: CameraPreset;
  resetCount: number;
  showCorticalDetail: boolean;
  corticalSelectedId: string | null;
  corticalIsolated: boolean;
  onCorticalSelect: (id: string) => void;
  onCorticalHover: (id: string | null) => void;
}) {
  const controls = useRef<OrbitControlsImpl>(null);
  useEffect(() => {
    if (!controls.current) return;
    controls.current.target.set(0, 0, 0);
    controls.current.object.position.set(...CAMERA_POSITIONS[props.cameraPreset]);
    controls.current.update();
  }, [props.resetCount, props.cameraPreset]);
  return <>
    <ambientLight intensity={0.78} />
    <hemisphereLight args={["#fff9f5", "#a7bfcc", 0.7]} />
    <directionalLight position={[3, 4, 6]} intensity={1.85} />
    <directionalLight position={[-3, 1, -3]} intensity={0.5} color="#c4dce5" />
    <AtlasErrorBoundary>
      <Suspense fallback={<Html center><div className="rounded-lg bg-white p-3 text-sm text-slate-800">กำลังโหลด Atlas 3 มิติ...</div></Html>}>
        {props.showCorticalDetail
          ? <CorticalSurfaceModel laterality={props.laterality}
              selectedId={props.corticalSelectedId} isolateSelected={props.corticalIsolated}
              onSelect={props.onCorticalSelect} onHover={props.onCorticalHover} />
          : <AtlasModel {...props} />}
      </Suspense>
    </AtlasErrorBoundary>
    <OrbitControls ref={controls} enablePan enableDamping dampingFactor={0.09}
      minDistance={2.3} maxDistance={9} />
  </>;
}

export default function SpecialistAtlas3D() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mode, setMode] = useState<ViewMode>("surface");
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>("oblique");
  const [surfaceSource, setSurfaceSource] = useState<SurfaceSource>("detail");
  const [corticalId, setCorticalId] = useState<string | null>(null);
  const [corticalIsolated, setCorticalIsolated] = useState(false);
  const [corticalHoverId, setCorticalHoverId] = useState<string | null>(null);
  const [ghostCortex, setGhostCortex] = useState(false);
  const [guideId, setGuideId] = useState<string | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [layerOverride, setLayerOverride] = useState<LayerId[] | null>(null);
  const [laterality, setLaterality] = useState<Side>("both");
  const [clipAxis, setClipAxis] = useState<ClipAxis>("none");
  const [clipAmount, setClipAmount] = useState(0);

  const [resetCount, setResetCount] = useState(0);
  const [search, setSearch] = useState("");
  const selectedLayers = useMemo(() => new Set<LayerId>(
    layerOverride ?? (mode === "surface" ? SURFACE_LAYERS : mode === "deep" ? DEEP_LAYERS : GROUPS.map((g) => g.id))
  ), [layerOverride, mode]);
  const detailed = mode === "surface" && surfaceSource === "detail";
  const corticalSelected = corticalId ? corticalRegionMap.get(corticalId) : undefined;
  const corticalHovered = corticalHoverId ? corticalRegionMap.get(corticalHoverId) : undefined;
  const selected = selectedId ? regionMap.get(selectedId) : undefined;
  const guide = specialistAtlasGuides.find((item) => item.id === guideId && item.meshId === selectedId);
  const hovered = hoverId ? regionMap.get(hoverId) : undefined;
  const matches = useMemo(() => regions.filter((r) => {
    const q = search.trim().toLowerCase();
    return (!q || [r.id, r.label, r.ontologyId].some((s) => s.toLowerCase().includes(q))) &&
      (laterality === "both" || r.side === laterality || r.side === "midline");
  }).slice(0, 110), [search, laterality]);

  const choose = (id: string, desiredMode?: ViewMode, desiredGuide?: string) => {
    const region = regionMap.get(id);
    if (!region) return;
    setMode(desiredMode ?? (region.group === "cortex" ? "surface" : "deep"));
    setSurfaceSource("hra");
    setCorticalId(null);
    setLayerOverride(null);
    setGhostCortex(false);
    setLaterality("both");
    setSelectedId(id);
    setGuideId(desiredGuide ?? null);
    setClipAxis("none");
  };

  const reset = () => {
    setSelectedId(null); setHoverId(null); setLaterality("both"); setLayerOverride(null);
    setMode("surface"); setCameraPreset("oblique"); setGhostCortex(false); setGuideId(null);
    setSurfaceSource("detail"); setCorticalId(null); setCorticalHoverId(null); setCorticalIsolated(false);
    setClipAxis("none"); setClipAmount(0); setSearch("");
    setResetCount((n) => n + 1);
  };


  const changeMode = (next: ViewMode) => {
    setMode(next);
    if (next === "surface") {
      setSurfaceSource("detail");
      setSelectedId(null);
      setGuideId(null);
      setCorticalId(null);
    }
    setLayerOverride(null);
    setGhostCortex(false);
    setClipAxis("none");
    if ((next === "surface" && selected?.group !== "cortex") ||
        (next === "deep" && selected?.group === "cortex")) {
      setSelectedId(null);
      setGuideId(null);
    }
  };

  const chooseCortex = (id: string) => {
    if (!corticalRegionMap.has(id)) return;
    setMode("surface");
    setSurfaceSource("detail");
    setCorticalId(id);
    setCorticalIsolated(false);
    setSelectedId(null);
    setGuideId(null);
    setLaterality("both");
    setClipAxis("none");
  };
  const selectedLandmark = corticalStudyLandmarks.find((landmark) => landmark.id === corticalId);

  return <div className="space-y-4">
    <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4" aria-label="บทเรียนตัวอย่าง">
      {specialistAtlasGuides.map((item, i) => <button type="button" key={item.id}
        onClick={() => choose(item.meshId, item.learningMode, item.id)}
        aria-pressed={guideId === item.id}
        className={"focus-ring flex min-h-20 flex-col justify-center rounded-2xl border px-4 py-3 text-left transition " +
          (guideId === item.id ? "border-cyan-600 bg-cyan-50 text-slate-900 shadow-sm" : "border-ui-border bg-ui-surface text-ui-text hover:border-cyan-400/50 hover:bg-ui-muted")}>
        <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ui-brand">0{i + 1} · {item.subtitle}</span>
        <span className="mt-1 text-sm font-semibold">{item.label}</span>
      </button>)}
    </div>
    <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_330px]">
      <section className="min-w-0 overflow-hidden rounded-2xl border border-ui-border bg-ui-surface shadow-panel">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ui-border px-4 py-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ui-brand">Atlas · Anatomical Study</p>
            <h2 className="mt-1 text-base font-semibold text-ui-heading">สำรวจสมองทีละชั้น</h2>
          </div>
          <button type="button" onClick={reset} className="focus-ring flex min-h-10 items-center gap-2 rounded-lg border border-ui-border px-3 text-xs text-ui-text"><RotateCcw className="size-4" />คืนค่าเริ่มต้น</button>
        </div>
        <div className="flex flex-wrap items-center gap-2 border-b border-ui-border bg-ui-muted/60 p-3" role="group" aria-label="โหมดศึกษากายวิภาค">
          {([["surface", "ผิวสมอง"], ["deep", "โครงสร้างภายใน"], ["focus", "เฉพาะที่เลือก"]] as const).map(([id, label]) =>
            <button type="button" key={id} onClick={() => changeMode(id)}
              disabled={id === "focus" && !selectedId} aria-pressed={mode === id}
              className={"focus-ring min-h-10 rounded-xl border px-3 text-xs font-semibold transition disabled:opacity-40 " +
                (mode === id ? "border-cyan-700 bg-cyan-700 text-white" : "border-ui-border bg-white text-ui-heading hover:bg-slate-50")}>
              {label}
            </button>)}
          <span className="ml-auto text-xs text-ui-subtle">
            {mode === "surface" ? (detailed ? "Cortical detail · Z-Anatomy" : "HRA parcellation") : mode === "deep" ? "HRA deep anatomy" : "Isolate HRA mesh"}
          </span>
        </div>
        {mode === "surface" && <div className="flex flex-wrap items-center gap-2 border-b border-ui-border px-3 py-2 text-xs">
          <span className="text-ui-subtle">แหล่งกายวิภาค:</span>
          <button type="button" aria-pressed={detailed}
            onClick={() => {setSurfaceSource("detail"); setSelectedId(null); setGuideId(null); setCorticalId(null);}}
            className={"focus-ring rounded-lg border px-3 py-2 " + (detailed ? "border-cyan-700 bg-cyan-50 font-semibold text-cyan-900" : "border-ui-border text-ui-text")}>Gyri / Sulci ละเอียด</button>
          <button type="button" aria-pressed={!detailed}
            onClick={() => {setSurfaceSource("hra"); setCorticalId(null);}}
            className={"focus-ring rounded-lg border px-3 py-2 " + (!detailed ? "border-cyan-700 bg-cyan-50 font-semibold text-cyan-900" : "border-ui-border text-ui-text")}>HRA parcellation</button>
          <span className="basis-full text-[11px] text-ui-subtle">ต่างแหล่งข้อมูลและต่างพิกัด · ดูทีละชุด ไม่ซ้อนทับกัน</span>
        </div>}
        <div className="relative h-[370px] bg-[radial-gradient(ellipse_at_55%_35%,#f8f9f9_0%,#dfe9ea_65%,#cbd8de_100%)] sm:h-[510px]" data-testid="atlas-viewport">
          <Canvas camera={{position:[0,0.35,4.5],fov:42,near:0.1,far:100}}
            gl={{antialias:true,alpha:true}} dpr={[1,1.7]}
            onCreated={({gl})=>{gl.localClippingEnabled=true;}}>
            <Scene selectedId={selectedId} onSelect={(id)=>choose(id)} onHover={setHoverId}
              selectedLayers={selectedLayers} laterality={laterality}
              viewMode={mode} ghostCortex={ghostCortex} clipAxis={clipAxis} clipAmount={clipAmount}
              cameraPreset={cameraPreset} resetCount={resetCount}
              showCorticalDetail={detailed} corticalSelectedId={corticalId} corticalIsolated={corticalIsolated}
              onCorticalSelect={chooseCortex} onCorticalHover={setCorticalHoverId} />
          </Canvas>
          <div className="pointer-events-none absolute left-3 top-3 max-w-[85%] rounded-xl border border-slate-200 bg-white/95 px-3 py-2 text-slate-900 shadow-sm">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">{detailed ? (corticalSelected?.side ?? "CORTICAL SURFACE") : (selected?.side ?? "HRA ANATOMY")} · {mode}</p>
            <p className="mt-0.5 text-sm font-semibold">{detailed ? (corticalHovered?.label ?? corticalSelected?.label ?? "สำรวจ Gyri / Sulci หรือกด Landmark") : (hovered?.label ?? selected?.label ?? "เลือกบทเรียนด้านบนหรือคลิกสมอง")}</p>
          </div>
          <div className="pointer-events-none absolute bottom-3 left-3 right-3 text-center text-[11px] font-medium text-slate-700">ลากเพื่อหมุน · เลื่อนเพื่อซูม · คลิกเลือกโครงสร้าง · L/R อ้างอิงจากข้อมูลโมเดล</div>
        </div>
        <div className="space-y-3 border-t border-ui-border bg-ui-surface p-4">
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-xs text-ui-text">กล้องตามแกนโมเดล
              <select aria-label="มุมกล้องโมเดล" value={cameraPreset}
                onChange={(e)=>setCameraPreset(e.target.value as CameraPreset)}
                className="focus-ring ml-2 min-h-10 rounded-lg border border-ui-border bg-ui-surface px-2 text-sm text-ui-heading">
                <option value="oblique">3/4 Perspective</option>
                <option value="front">Z+ หน้า</option><option value="back">Z- หลัง</option>
                <option value="left">-X</option><option value="right">+X</option><option value="top">+Y บน</option>
              </select>
            </label>
            <label className="text-xs text-ui-text">เลือกซีกสมอง
              <select aria-label="เลือกซีกสมอง" value={laterality}
                onChange={(e)=>{setLaterality(e.target.value as Side);setSelectedId(null);setGuideId(null);}}
                className="focus-ring ml-2 min-h-10 rounded-lg border border-ui-border bg-ui-surface px-2 text-sm text-ui-heading">
                <option value="both">ทั้งสองซีก</option><option value="left">ซ้าย</option><option value="right">ขวา</option>
              </select>
            </label>
          </div>
          {!detailed && <details className="rounded-xl border border-ui-border px-3 py-2">
            <summary className="focus-ring flex cursor-pointer list-none items-center gap-2 text-xs font-semibold text-ui-heading">
              <Eye className="size-4"/> เครื่องมือขั้นสูง / Geometry <ChevronDown className="ml-auto size-4"/>
            </summary>
            <div className="mt-3 space-y-3 border-t border-ui-border pt-3">
              {mode === "deep" && <label className="flex items-center gap-2 text-xs text-ui-text">
                <input type="checkbox" checked={ghostCortex} onChange={(e)=>setGhostCortex(e.target.checked)} />
                แสดง Cortex โปร่งใส (X-ray context)
              </label>}
              <fieldset>
                <legend className="text-xs font-semibold text-ui-heading">ชั้นกายวิภาค</legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {GROUPS.map((g)=><label key={g.id} className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-ui-border px-2 py-2 text-xs text-ui-text">
                    <input type="checkbox" checked={selectedLayers.has(g.id)}
                      onChange={()=>setLayerOverride((old)=>{
                        const cur = old ?? (mode === "surface" ? SURFACE_LAYERS : mode === "deep" ? DEEP_LAYERS : GROUPS.map((x)=>x.id));
                        const next = new Set<LayerId>(cur);
                        if(next.has(g.id)) next.delete(g.id); else next.add(g.id);
                        return Array.from(next);
                      })}/>
                    <span className="size-2 rounded-full" style={{backgroundColor:g.color}}/>{g.title}
                  </label>)}
                </div>
              </fieldset>
              <label className="text-xs text-ui-text">Clipping Plane
                <select aria-label="ตัดภาพตามแกนเรขาคณิต" value={clipAxis}
                  onChange={(e)=>setClipAxis(e.target.value as ClipAxis)}
                  className="focus-ring ml-2 rounded-lg border border-ui-border bg-ui-surface px-2 py-2 text-sm">
                  <option value="none">ไม่ตัด</option><option value="x">X</option><option value="y">Y</option><option value="z">Z</option>
                </select>
              </label>
              {clipAxis !== "none" && <label className="block text-xs text-ui-text">ตำแหน่งตัด
                <input aria-label="ตำแหน่งตัดโมเดล" className="ml-2 w-full" type="range"
                  min="-1.6" max="1.6" step="0.05" value={clipAmount}
                  onChange={(e)=>setClipAmount(Number(e.target.value))}/>
              </label>}
              <p className="text-xs leading-5 text-ui-subtle">Clipping เป็นการตัด Mesh ทางเรขาคณิต ไม่ใช่ภาพ CT หรือ MRI และไม่มีพื้นผิวปิดรอยตัด</p>
            </div>
          </details>}
        </div>
      </section>
      <aside className="min-w-0 space-y-4">
        <section className="rounded-2xl border border-ui-border bg-ui-surface p-4 shadow-panel" aria-label="ข้อมูลการเรียนรู้กายวิภาค">
          <div className="flex items-center gap-2"><Brain className="size-5 text-ui-brand"/><h3 className="text-base font-semibold text-ui-heading">เรียนจากโครงสร้างที่เลือก</h3></div>
          {detailed ? <div className="mt-3 space-y-3">
            {corticalSelected ? <>
              <div className="rounded-xl border border-cyan-200/70 bg-cyan-50 p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-cyan-900">{corticalSelected.side} · {corticalSelected.category}</p>
                <h4 className="mt-1 text-lg font-semibold text-slate-900">{corticalSelected.label}</h4>
                <p className="mt-1 text-xs leading-5 text-slate-700">ชื่อ Mesh จาก Z-Anatomy · ไม่ใช่ตำแหน่ง Vascular Territory ที่รับรองแล้ว</p>
              </div>
              <button type="button" onClick={() => setCorticalIsolated((value) => !value)}
                aria-pressed={corticalIsolated}
                className="focus-ring w-full rounded-lg border border-cyan-300 bg-cyan-50 px-3 py-2 text-left text-xs font-semibold text-cyan-900">
                {corticalIsolated ? "กลับมาแสดงสมองทั้งหมด" : "แสดงเฉพาะโครงสร้างที่เลือก"}
              </button>
              {selectedLandmark && <div className="space-y-2 text-sm leading-6 text-ui-text">
                <p className="font-semibold text-ui-brand">Anatomical landmark</p>
                <p>{selectedLandmark.prompt}</p>
                <p className="rounded-lg bg-ui-muted p-3"><strong>คำถามทบทวน:</strong> {selectedLandmark.question}</p>
              </div>}
            </> : <p className="text-sm leading-6 text-ui-text">คลิกบนผิวสมองหรือเลือก Landmark เพื่อฝึกระบุ Gyri / Sulci จากโครงสร้าง 3D ที่ละเอียดขึ้น</p>}
            <div className="border-t border-ui-border pt-3">
              <p className="mb-2 text-xs font-semibold text-ui-heading">Landmarks สำหรับเริ่มเรียน</p>
              <div className="grid grid-cols-2 gap-2">
                {corticalStudyLandmarks.map((item) => <button key={item.id} type="button"
                  aria-pressed={corticalId === item.id} onClick={() => chooseCortex(item.id)}
                  className={"focus-ring min-h-10 rounded-lg border px-2 py-2 text-left text-xs " + (corticalId === item.id ? "border-cyan-700 bg-cyan-50 font-semibold text-cyan-900" : "border-ui-border text-ui-text hover:bg-ui-muted")}>{item.title}</button>)}
              </div>
            </div>
            <p className="text-xs leading-5 text-ui-subtle">โมเดลนี้แสดงผิวสมองจากอีกแหล่งหนึ่ง ไม่ซ้อนพิกัดกับ HRA deep anatomy; คำอธิบายเป็นร่างเพื่อการเรียน ยังไม่ได้ตรวจรับทางการแพทย์</p>
          </div> : selected ? <>
            <div className="mt-3 border-b border-ui-border pb-3">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-ui-brand">{selected.side} · {selected.group}</p>
              <h4 className="mt-1 text-lg font-semibold text-ui-heading">{selected.label}</h4>
              <p className="mt-1 text-[11px] text-ui-subtle">{selected.ontologyId ? `Ontology: ${selected.ontologyId}` : "Ontology ID: ไม่ระบุในข้อมูลต้นทาง"}</p>
            </div>
            {guide ? <div className="mt-4 space-y-3 text-sm leading-6 text-ui-text">
              <div><p className="font-semibold text-ui-brand">ตำแหน่งกายวิภาค</p><p>{guide.location}</p></div>
              <div><p className="font-semibold text-ui-brand">หน้าที่สำคัญ</p><p>{guide.role}</p></div>
              <div><p className="font-semibold text-ui-brand">ความสัมพันธ์กับ Stroke</p><p>{guide.clinicalCorrelation}</p></div>
              <div className="rounded-xl bg-ui-muted p-3"><p className="text-xs font-semibold text-ui-heading">คำถามทบทวน</p><p className="mt-1">{guide.reviewQuestion}</p></div>
              <a href={guide.reference.url} target="_blank" rel="noopener noreferrer" className="block text-xs text-ui-brand underline">{guide.reference.label}</a>
            </div> : <div className="mt-4 rounded-xl bg-ui-muted p-3 text-sm leading-6 text-ui-text">
              <p className="font-semibold text-ui-heading">รายการ Anatomy จาก Atlas</p>
              <p className="mt-1">โครงสร้างนี้ยังไม่มีบทเรียน Clinical Localization ที่ผ่านการตรวจรับ จึงไม่สร้างข้อมูลทางคลินิกขึ้นเอง</p>
            </div>}
          </> : <div className="mt-4 rounded-xl bg-ui-muted p-4 text-sm leading-6 text-ui-text">
            <p className="font-semibold text-ui-heading">เริ่มจาก 4 บทเรียนด้านบน</p>
            <p className="mt-1">เลือก Motor cortex, Thalamus, Putamen หรือ Pons เพื่อเชื่อมตำแหน่ง 3D กับหน้าที่และอาการทางระบบประสาท</p>
          </div>}
          <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-900"><ShieldAlert className="mr-1 inline size-4"/> เนื้อหายังเป็นฉบับรอตรวจรับจากผู้เชี่ยวชาญ ห้ามใช้วินิจฉัยหรือวางแผนการรักษา</p>
        </section>
        {!detailed && <details className="rounded-2xl border border-ui-border bg-ui-surface p-4 shadow-panel">
          <summary className="focus-ring flex cursor-pointer list-none items-center gap-2 text-sm font-semibold text-ui-heading">
            <Search className="size-4 text-ui-brand"/> ค้นหาโครงสร้างทั้งหมด ({sourceManifest.structureCount}) <ChevronDown className="ml-auto size-4"/>
          </summary>
          <label className="relative mt-4 block">
            <Search className="pointer-events-none absolute left-3 top-3 size-4 text-ui-subtle"/>
            <input aria-label="ค้นหาโครงสร้างสมอง" value={search} onChange={(e)=>setSearch(e.target.value)}
              placeholder="ชื่อโครงสร้าง / Ontology..." className="focus-ring min-h-11 w-full rounded-xl border border-ui-border bg-ui-surface pl-9 pr-3 text-sm text-ui-heading"/>
          </label>
          <div className="clinical-scrollbar mt-3 max-h-[270px] overflow-y-auto rounded-lg border border-ui-border">
            {matches.map((item)=><button type="button" key={item.id} onClick={()=>choose(item.id)}
              className={"focus-ring flex min-h-10 w-full items-start gap-2 border-b border-ui-border px-3 py-2 text-left text-xs hover:bg-ui-muted "+(selectedId===item.id?"bg-cyan-50 text-sky-900":"text-ui-text")}>
              <span className="mt-1 size-2 shrink-0 rounded-full" style={{backgroundColor:groupColors[item.group]}}/>
              <span>{item.label}<span className="block text-[10px] text-ui-subtle">{item.side}</span></span>
            </button>)}
          </div>
          <p className="mt-2 text-[11px] text-ui-subtle">แสดงสูงสุด 110 รายการ · ค้นหาชื่อเพื่อกรองผลลัพธ์</p>
        </details>}
        <div className="rounded-2xl border border-ui-border bg-ui-surface p-4 text-xs leading-5 text-ui-subtle">
          <p className="flex items-center gap-2 font-semibold text-ui-heading"><EyeOff className="size-4"/> ข้อจำกัดของข้อมูล</p>
          {detailed ? <p className="mt-2">{corticalManifest.meshCount} Mesh · {corticalManifest.triangles.toLocaleString()} Triangles · Brain Project / Z-Anatomy / BodyParts3D · CC BY-SA 4.0</p> :
            <p className="mt-2">{sourceManifest.structureCount} Mesh · แหล่งอ้างอิง Allen Human Reference Atlas 3D / HRA · CC BY 4.0</p>}
          {!detailed && <p className="mt-2">มี Ontology ID จากต้นทาง {sourceManifest.ontologyMappedCount}/{sourceManifest.structureCount} Mesh · รายการที่ไม่มี ID จะไม่ถูกเติมข้อมูลโดยคาดเดา</p>}
          <p className="mt-2">เป็นโมเดลกายวิภาคอ้างอิง ไม่ใช่ CTA/MRA ไม่ผ่านการทำ Vascular Registration และไม่ใช่สมองของผู้ป่วย</p>
          <a className="mt-3 block text-ui-brand underline" href={detailed ? corticalManifest.sourceUrl : sourceManifest.source.reference} target="_blank" rel="noopener noreferrer">ดูข้อมูลแหล่งที่มาและลิขสิทธิ์</a>
          <Link className="mt-3 block text-ui-brand underline" href="/territories">กลับไป Vascular Territory แบบ Schematic</Link>
        </div>
      </aside>
    </div>
  </div>;
}