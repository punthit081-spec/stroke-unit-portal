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
import { Brain, RotateCcw, Search, ShieldAlert } from "lucide-react";
import { assetPath } from "@/lib/assetPath";
import sourceManifest from "@/public/models/specialist-v2/manifest.json";

type Region = (typeof sourceManifest.structures)[number];
type Side = "both" | "left" | "right";
type ClipAxis = "none" | "x" | "y" | "z";
type LayerId = "cortex" | "deepNuclei" | "whiteMatter" | "brainstem" | "cerebellum" | "ventricles" | "other";

const MODEL = assetPath("/models/specialist-v2/allen-human-brain-v1.4.glb");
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
const PRIMARY: LayerId[] = ["cortex", "brainstem", "cerebellum", "other"];

interface ModelProps {
  selectedId: string | null;
  onSelect: (name: string) => void;
  onHover: (name: string | null) => void;
  selectedLayers: ReadonlySet<string>;
  laterality: Side;
  clipAxis: ClipAxis;
  clipAmount: number;
  isolate: boolean;
  tissueOpacity: number;
}

function AtlasModel({ selectedId, onSelect, onHover, selectedLayers, laterality, clipAxis, clipAmount, isolate, tissueOpacity }: ModelProps) {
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
        roughness: 0.78, metalness: 0.02, side: THREE.DoubleSide
      });
    });
    const bounds = new THREE.Box3().setFromObject(scene);
    const center = bounds.getCenter(new THREE.Vector3());
    const size = bounds.getSize(new THREE.Vector3());
    const scale = 3.1 / Math.max(size.x, size.y, size.z, 1);
    scene.position.sub(center);
    return { scene, byId, scale };
  }, [gltf]);

  useEffect(() => {
    const normal = clipAxis === "x" ? new THREE.Vector3(1, 0, 0) :
      clipAxis === "y" ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, 1);
    const planes = clipAxis === "none" ? [] : [new THREE.Plane(normal, clipAmount)];
    for (const [id, mesh] of base.byId.entries()) {
      const r = regionMap.get(id);
      if (!r) { mesh.visible = false; continue; }
      const visible = selectedLayers.has(r.group) &&
        (laterality === "both" || r.side === laterality || r.side === "midline") &&
        (!isolate || !selectedId || id === selectedId);
      mesh.visible = visible;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      const active = id === selectedId;
      mat.color.set(active ? "#3bdae2" : groupColors[r.group] ?? "#9eb8b4");
      mat.emissive.set(active ? "#086d77" : "#000000");
      mat.emissiveIntensity = active ? 0.28 : 0;
      mat.opacity = active ? 1 : selectedId && !isolate ? Math.min(tissueOpacity, 0.33) : tissueOpacity;
      mat.transparent = mat.opacity < 1;
      mat.depthWrite = mat.opacity >= 0.85;
      mat.clippingPlanes = planes;
      mat.needsUpdate = true;
    }
  }, [base, selectedId, selectedLayers, laterality, clipAxis, clipAmount, isolate, tissueOpacity]);

  useEffect(() => () => {
    for (const mesh of base.byId.values()) {
      (mesh.material as THREE.Material).dispose();
    }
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

function Scene(props: ModelProps & { spin: boolean; resetCount: number }) {
  const controls = useRef<OrbitControlsImpl>(null);
  useEffect(() => {
    controls.current?.reset();
  }, [props.resetCount]);
  return <>
    <ambientLight intensity={1.05} />
    <hemisphereLight args={["#ffffff", "#b1c9d5", 0.9]} />
    <directionalLight position={[2, 4, 5]} intensity={1.8} />
    <directionalLight position={[-3, 1, -3]} intensity={0.55} color="#bbdff6" />
    <AtlasErrorBoundary>
      <Suspense fallback={<Html center><div className="rounded-lg bg-white p-3 text-sm text-slate-800">กำลังโหลด Atlas 3 มิติ...</div></Html>}>
        <AtlasModel {...props} />
      </Suspense>
    </AtlasErrorBoundary>
    <OrbitControls ref={controls} enablePan enableDamping dampingFactor={0.09}
      minDistance={2.3} maxDistance={9} autoRotate={props.spin} autoRotateSpeed={0.35} />
  </>;
}

export default function SpecialistAtlas3D() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [layers, setLayers] = useState<LayerId[]>(PRIMARY);
  const [laterality, setLaterality] = useState<Side>("both");
  const [clipAxis, setClipAxis] = useState<ClipAxis>("none");
  const [clipAmount, setClipAmount] = useState(0);
  const [isolate, setIsolate] = useState(false);
  const [opacity, setOpacity] = useState(1);
  const [spin, setSpin] = useState(false);
  const [resetCount, setResetCount] = useState(0);
  const [search, setSearch] = useState("");
  const canvasWrap = useRef<HTMLDivElement>(null);
  const selectedLayers = useMemo(() => new Set(layers), [layers]);
  const selected = selectedId ? regionMap.get(selectedId) : undefined;
  const hovered = hoverId ? regionMap.get(hoverId) : undefined;
  const matches = useMemo(() => regions.filter((r) => {
    const q = search.trim().toLowerCase();
    return (!q || [r.id, r.label, r.ontologyId].some((s) => s.toLowerCase().includes(q))) &&
      (laterality === "both" || r.side === laterality || r.side === "midline");
  }).slice(0, 110), [search, laterality]);

  const choose = (id: string) => {
    const region = regionMap.get(id);
    if (!region) return;
    setLayers((current) => current.includes(region.group as LayerId) ? current : [...current, region.group as LayerId]);
    setLaterality((current) => current !== "both" && region.side !== "midline" && current !== region.side ? "both" : current);
    setSelectedId(id);
  };

  const reset = () => {
    setSelectedId(null); setHoverId(null); setLaterality("both"); setLayers(PRIMARY);
    setIsolate(false); setOpacity(1); setSpin(false); setClipAxis("none"); setClipAmount(0);
    setResetCount((n) => n + 1);
  };

  return <div className="space-y-5">
    <div className="rounded-2xl border border-amber-300/50 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">
      <div className="flex gap-2"><ShieldAlert className="mt-1 size-5 shrink-0" />
        <div><strong>Specialist Atlas V2 · Research Preview</strong>
          <p>ยังไม่ได้ผ่านการตรวจรับจากแพทย์เฉพาะทาง ไม่ใช้วินิจฉัย รักษา วัดระยะ หรือวางแผนหัตถการ ชุดนี้เป็น anatomical parcellation จาก reference brain ไม่ใช่ภาพ CT/MRI ผู้ป่วย</p>
        </div>
      </div>
    </div>
    <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
      <section className="min-w-0 overflow-hidden rounded-2xl border border-ui-border bg-ui-surface">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ui-border px-4 py-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-ui-brand">Allen Human Reference Atlas · 3D</p>
            <h2 className="mt-1 text-lg font-semibold text-ui-heading">สำรวจกายวิภาคสมองความละเอียดสูง</h2>
          </div>
          <button type="button" onClick={reset} className="focus-ring flex min-h-10 items-center gap-2 rounded-lg border border-ui-border px-3 text-xs text-ui-text"><RotateCcw className="size-4" />รีเซ็ตมุมมอง</button>
        </div>
        <div ref={canvasWrap} className="relative h-[420px] bg-[radial-gradient(circle_at_50%_40%,#eef5f7_0%,#cfdde5_80%)] sm:h-[570px]">
          <Canvas camera={{ position: [0, 0.45, 4.5], fov: 42, near: 0.1, far: 100 }}
            gl={{ antialias: true, alpha: true }} dpr={[1, 1.7]}
            onCreated={({ gl }) => { gl.localClippingEnabled = true; }}>
            <Scene selectedId={selectedId} onSelect={choose} onHover={setHoverId}
              selectedLayers={selectedLayers} laterality={laterality} clipAxis={clipAxis}
              clipAmount={clipAmount} isolate={isolate} tissueOpacity={opacity}
              spin={spin} resetCount={resetCount} />
          </Canvas>
          <div className="pointer-events-none absolute left-3 top-3 rounded-lg bg-white/90 px-3 py-2 text-xs text-slate-800 shadow">
            <span className="font-semibold">{hovered?.label ?? selected?.label ?? "เลือกบริเวณสมอง"}</span>
            <span className="block text-[10px]">{hovered?.side ?? selected?.side ?? "หมุน · ซูม · คลิก"}</span>
          </div>
          <p className="pointer-events-none absolute bottom-3 left-3 right-3 text-center text-xs text-slate-700">ลากเพื่อหมุน · เลื่อนเพื่อซูม · คลิก Mesh เพื่อดูรายละเอียด · ซ้าย/ขวาอ้างอิงตัวสมอง</p>
        </div>
        <div className="space-y-3 border-t border-ui-border p-4">
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-xs text-ui-text">ซีกสมอง
              <select value={laterality} onChange={(e) => setLaterality(e.target.value as Side)} className="focus-ring ml-2 rounded-lg border border-ui-border bg-ui-surface px-2 py-2 text-sm">
                <option value="both">ทั้งสองซีก</option><option value="left">ซ้าย</option><option value="right">ขวา</option>
              </select>
            </label>
            <label className="flex items-center gap-2 text-xs text-ui-text">
              <input type="checkbox" checked={spin} onChange={(e) => setSpin(e.target.checked)} />หมุนอัตโนมัติ
            </label>
            <label className="flex items-center gap-2 text-xs text-ui-text">
              <input type="checkbox" checked={isolate} onChange={(e) => setIsolate(e.target.checked)} disabled={!selectedId} />แยกโครงสร้างที่เลือก
            </label>
          </div>
          <fieldset>
            <legend className="text-xs font-semibold text-ui-heading">ชั้นกายวิภาค</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {GROUPS.map((g) => <label key={g.id} className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-ui-border px-2 py-2 text-xs text-ui-text">
                <input type="checkbox" checked={layers.includes(g.id)} onChange={() => setLayers((old) => old.includes(g.id) ? old.filter((x) => x !== g.id) : [...old, g.id])} />
                <span className="size-2 rounded-full" style={{ backgroundColor: g.color }} />{g.title}
              </label>)}
            </div>
          </fieldset>
          <label className="block text-xs text-ui-text">ความโปร่งใสของ Mesh ที่ไม่ได้เลือก: {Math.round(opacity * 100)}%
            <input className="mt-1 w-full accent-sky-600" aria-label="ความโปร่งใสของสมอง" type="range" min="0.15" max="1" step="0.05" value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} />
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-xs text-ui-text">ตัดภาพตามแกนเรขาคณิต
              <select value={clipAxis} onChange={(e) => setClipAxis(e.target.value as ClipAxis)} className="focus-ring ml-2 rounded-lg border border-ui-border bg-ui-surface px-2 py-2 text-sm">
                <option value="none">ไม่ตัด</option><option value="x">X</option><option value="y">Y</option><option value="z">Z</option>
              </select>
            </label>
            {clipAxis !== "none" && <label className="min-w-36 flex-1 text-xs text-ui-text">ตำแหน่งตัด
              <input className="ml-2 w-full accent-sky-600" aria-label="ตำแหน่งตัดโมเดล" type="range" min="-1.6" max="1.6" step="0.05" value={clipAmount} onChange={(e) => setClipAmount(Number(e.target.value))} />
            </label>}
          </div>
          <p className="text-xs leading-5 text-ui-subtle">การตัดภาพเป็น clipping geometry ตามแกนโมเดล ไม่ใช่ภาพตัด MRI/CT และไม่ได้สร้างพื้นผิวปิดรอยตัด</p>
        </div>
      </section>
      <aside className="min-w-0 space-y-4">
        <div className="rounded-2xl border border-ui-border bg-ui-surface p-4">
          <div className="flex items-center gap-2"><Brain className="size-5 text-ui-brand" /><h3 className="font-semibold text-ui-heading">Anatomical Structures</h3></div>
          <p className="mt-2 text-xs text-ui-subtle">โครงสร้างจากโมเดลจริง {sourceManifest.structureCount} รายการ · {sourceManifest.totalTriangles.toLocaleString()} triangles</p>
          <label className="relative mt-4 block">
            <Search className="pointer-events-none absolute left-3 top-3 size-4 text-ui-subtle" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="ค้นหา gyrus, thalamus, UBERON..." aria-label="ค้นหาโครงสร้างสมอง"
              className="focus-ring min-h-11 w-full rounded-xl border border-ui-border bg-ui-surface pl-9 pr-3 text-sm text-ui-heading" />
          </label>
          <div className="clinical-scrollbar mt-3 max-h-[300px] overflow-y-auto rounded-lg border border-ui-border">
            {matches.map((r) => <button type="button" key={r.id} onClick={() => choose(r.id)}
              className={"focus-ring flex min-h-10 w-full items-center gap-2 border-b border-ui-border px-3 py-2 text-left text-xs hover:bg-ui-muted " + (selectedId === r.id ? "bg-cyan-50 text-sky-900" : "text-ui-text")}>
              <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: groupColors[r.group] }} />
              <span className="min-w-0">{r.label}<span className="block text-[10px] text-ui-subtle">{r.side}</span></span>
            </button>)}
            {matches.length === 0 && <p className="p-3 text-xs text-ui-subtle">ไม่พบโครงสร้างตามคำค้น</p>}
          </div>
          <p className="mt-2 text-xs text-ui-subtle">แสดงไม่เกิน 110 รายการต่อการค้นหา กรุณาระบุชื่อเพื่อจำกัดผลลัพธ์</p>
        </div>
        <div aria-live="polite" className="rounded-2xl border border-ui-border bg-ui-surface p-4">
          <h3 className="text-sm font-semibold text-ui-heading">ข้อมูลโครงสร้างที่เลือก</h3>
          {selected ? <>
            <h4 className="mt-3 text-base font-semibold text-ui-brand">{selected.label}</h4>
            <p className="mt-2 break-words text-xs text-ui-text">Mesh: {selected.id}</p>
            <p className="mt-1 text-xs text-ui-text">Laterality: {selected.side}</p>
            <p className="mt-1 text-xs text-ui-text">Layer: {GROUPS.find((g) => g.id === selected.group)?.title}</p>
            <p className="mt-1 text-xs text-ui-text">Triangles: {selected.triangles.toLocaleString()}</p>
            {selected.ontologyId && <p className="mt-1 text-xs text-ui-text">Ontology: {selected.ontologyId}</p>}
            <p className="mt-3 rounded-lg bg-amber-50 p-2 text-xs leading-5 text-amber-900">การระบุตำแหน่งและความสัมพันธ์กับอาการ stroke ยังต้องผ่านการตรวจโดยผู้เชี่ยวชาญ จึงยังไม่แสดง clinical localization ที่ไม่ได้รับรอง</p>
          </> : <p className="mt-3 text-sm leading-6 text-ui-text">เลือก Mesh บนสมองหรือค้นหาชื่อโครงสร้างเพื่อดูป้ายกำกับและ Ontology ID จากต้นทาง</p>}
          <div className="mt-4 border-t border-ui-border pt-3 text-xs leading-5 text-ui-subtle">
            <strong>ที่มา:</strong> Allen Human Reference Atlas – 3D, 2020; Human Reference Atlas Brain Male v1.4 · CC BY 4.0
            <a className="mt-2 block break-all text-ui-brand underline" href={sourceManifest.source.reference} target="_blank" rel="noreferrer">ดูที่มาและเงื่อนไขสิทธิ์ใช้งาน</a>
          </div>
          <Link className="focus-ring mt-4 block text-xs text-ui-brand underline" href="/territories">กลับไป Vascular Territory / Arterial Schematic</Link>
        </div>
      </aside>
    </div>
  </div>;
}
