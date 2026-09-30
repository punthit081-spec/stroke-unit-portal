"use client";

import { assetPath } from "@/lib/assetPath";

import { Component, Suspense, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import type { ThreeEvent } from "@react-three/fiber";
import { OrbitControls, Html, ContactShadows } from "@react-three/drei";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as THREE from "three";
import type { StrokeTerritory, TerritoryId } from "@/types/stroke";
import { cn } from "@/lib/utils";

interface Brain3DViewerProps {
  territories: StrokeTerritory[];
  selectedId: TerritoryId;
  onSelect: (id: TerritoryId) => void;
  compact?: boolean;
}

const MODEL_PATH = assetPath("/models/brain.glb");

const territoryDefs: Record<TerritoryId, { label: string; pos: [number, number, number]; size: number; color: string; accent: string }> = {
  "left-mca":     { label: "Left MCA",   pos: [-0.58, 0.14, 0.05], size: 0.50, color: "#37d7ff", accent: "#ff6b5f" },
  "right-mca":    { label: "Right MCA",  pos: [0.58, 0.14, 0.05],  size: 0.50, color: "#ff8a95", accent: "#ffb3bb" },
  aca:            { label: "ACA",        pos: [0, 0.55, 0.55],     size: 0.34, color: "#64f0c8", accent: "#37d7ff" },
  pca:            { label: "PCA",        pos: [0, 0.15, -0.72],    size: 0.34, color: "#b39ddb", accent: "#ce93d8" },
  vertebrobasilar:{ label: "VB System",  pos: [0, -0.40, -0.42],   size: 0.20, color: "#ffcc80", accent: "#ff9800" },
  brainstem:      { label: "Brainstem",  pos: [0, -0.60, -0.12],   size: 0.17, color: "#ab47bc", accent: "#ce93d8" },
  cerebellum:     { label: "Cerebellum", pos: [0, -0.48, -0.70],   size: 0.36, color: "#ffcc80", accent: "#ff9800" },
  "internal-capsule":{ label: "Int. Capsule", pos: [-0.22, 0.04, 0.04], size: 0.14, color: "#ef5350", accent: "#f44336" },
  "basal-ganglia":{ label: "Basal Ganglia", pos: [0.22, 0.06, 0.10], size: 0.17, color: "#66bb6a", accent: "#4caf50" },
};

function AlignedBrain({ color, emissive, opacity }: { color: string; emissive: string; opacity: number }) {
  const gltf = useLoader(GLTFLoader, MODEL_PATH);
  const scene = useMemo(() => {
    const c = gltf.scene.clone(true);
    const box = new THREE.Box3().setFromObject(c);
    const s = new THREE.Vector3(); const ct = new THREE.Vector3(); box.getSize(s); box.getCenter(ct);
    const sc = 2.6 / (Math.max(s.x, s.y, s.z) || 1);
    c.traverse((ch) => {
      if (ch instanceof THREE.Mesh) {
        ch.material = new THREE.MeshStandardMaterial({ color: new THREE.Color(color), roughness: 0.62, metalness: 0.04, transparent: true, opacity, emissive: new THREE.Color(emissive), emissiveIntensity: 0.08, side: THREE.FrontSide, depthWrite: opacity > 0.5 });
        ch.castShadow = true; ch.receiveShadow = true;
      }
    });
    return { obj: c, s: sc, off: ct.clone().multiplyScalar(-1) };
  }, [gltf, color, emissive, opacity]);
  return <group scale={scene.s}><primitive object={scene.obj} position={scene.off.toArray()} /></group>;
}

class ModelErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  constructor(p: { fallback: ReactNode; children: ReactNode }) { super(p); this.state = { failed: false }; }
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

function TerritoryOverlay({ def, isSelected, onSelect, anySelected }: { def: typeof territoryDefs[keyof typeof territoryDefs]; isSelected: boolean; onSelect: () => void; anySelected: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);
  const active = isSelected || hovered;
  const dimmed = anySelected && !isSelected;

  useFrame(() => {
    if (!ref.current) return;
    const mat = ref.current.material as THREE.MeshStandardMaterial;
    const target = dimmed ? 0.05 : isSelected ? 0.52 : hovered ? 0.40 : 0.22;
    mat.opacity = THREE.MathUtils.lerp(mat.opacity, target, 0.12);
    mat.emissiveIntensity = THREE.MathUtils.lerp(mat.emissiveIntensity, dimmed ? 0.02 : isSelected ? 0.65 : hovered ? 0.40 : 0.12, 0.12);
  });

  return (
    <group>
      <mesh ref={ref} position={def.pos}
        onClick={(e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); onSelect(); }}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); if (!dimmed) { setHovered(true); document.body.style.cursor = "pointer"; } }}
        onPointerOut={() => { setHovered(false); document.body.style.cursor = "auto"; }}>
        <sphereGeometry args={[def.size, 36, 28]} />
        <meshStandardMaterial color={def.color} emissive={def.accent} emissiveIntensity={0.12} roughness={0.55} metalness={0.05} transparent opacity={0.22} depthWrite={false} side={THREE.FrontSide} />
      </mesh>
      {active && !dimmed && (
        <mesh position={def.pos}><sphereGeometry args={[def.size * 1.06, 20, 14]} /><meshBasicMaterial color={def.accent} transparent opacity={0.28} wireframe /></mesh>
      )}
      <Html position={[def.pos[0] * 1.55, def.pos[1] * 1.45, def.pos[2] * 1.35]} center distanceFactor={8}>
        <div className={cn("pointer-events-none select-none whitespace-nowrap rounded-lg px-2 py-0.5 text-[11px] font-semibold backdrop-blur border transition-all",
          isSelected ? "border-cyan-400/50 bg-cyan-500/20 text-ui-heading shadow-glow" : active ? "border-ui-border bg-ui-surface text-ui-heading" : dimmed ? "border-ui-border bg-ui-surface text-slate-600" : "border-ui-border bg-ui-surface text-ui-subtle"
        )}>{def.label}</div>
      </Html>
    </group>
  );
}

function BrainScene({ territories, selectedId, onSelect }: { territories: StrokeTerritory[]; selectedId: TerritoryId; onSelect: (id: TerritoryId) => void }) {
  const selDef = territoryDefs[selectedId];
  const has = !!selDef;

  return (<>
    <ambientLight intensity={0.5} /><directionalLight position={[3, 4, 5]} intensity={1.0} /><directionalLight position={[-4, 2, -3]} intensity={0.35} color="#7edcff" />
    <group rotation={[0.1, 0, 0]}>
      <ModelErrorBoundary fallback={null}>
        <Suspense fallback={null}>
          <AlignedBrain color="#d4a6ad" emissive="#2a1520" opacity={has ? 0.42 : 0.82} />
          {has && selDef && <AlignedBrain color={selDef.color} emissive={selDef.accent} opacity={0.40} />}
        </Suspense>
      </ModelErrorBoundary>
      {territories.map(t => { const d = territoryDefs[t.id]; return d ? <TerritoryOverlay key={t.id} def={d} isSelected={t.id===selectedId} anySelected={has} onSelect={()=>onSelect(t.id)} /> : null; })}
    </group>
    <ContactShadows position={[0,-1.1,0]} opacity={0.3} scale={5} blur={2} far={2} />
    <OrbitControls enablePan={false} minDistance={2} maxDistance={7} autoRotate autoRotateSpeed={0.45} enableDamping dampingFactor={0.08} />
  </>);
}

export function Brain3DViewer({ territories, selectedId, onSelect, compact = false }: Brain3DViewerProps) {
  const sel = territories.find(t=>t.id===selectedId)??territories[0];
  return (
    <section className={cn("relative overflow-hidden rounded-[1.75rem] border border-ui-brand/20 bg-ui-surface shadow-glow", compact?"p-2":"p-3 sm:p-4")} aria-label="Interactive 3D brain">
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-ui-brand/70 to-transparent" />
      <div className={cn("relative w-full", compact?"h-[320px]":"h-[460px]")}>
        <Canvas shadows camera={{position:[0,0.3,3.6],fov:40}} gl={{antialias:true,alpha:true}} dpr={[1,2]}>
          <BrainScene territories={territories} selectedId={selectedId} onSelect={onSelect} />
        </Canvas>
        <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg border border-ui-border bg-ui-surface px-3 py-1.5 text-[11px] text-ui-text backdrop-blur">ลากเพื่อหมุน · scroll เพื่อซูม · คลิกเลือก territory</div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 px-1">
        <div><p className="text-xs font-semibold uppercase tracking-[0.2em] text-ui-brand">Selected territory</p><h2 className="mt-1 text-lg font-semibold text-ui-heading">{sel?.titleThai} <span className="text-sm text-ui-text">({sel?.shortLabel})</span></h2></div>
        <div className="flex flex-wrap gap-1.5">
          {territories.map(t=>{const d=territoryDefs[t.id];return d?<button key={t.id} onClick={()=>onSelect(t.id)} className={cn("rounded-full border px-2 py-0.5 text-[10px] font-semibold transition",t.id===selectedId?"text-ui-heading shadow-glow":"border-ui-border text-ui-subtle hover:border-ui-border hover:text-ui-text")} style={t.id===selectedId?{borderColor:d.color,background:d.color+"20"}:{}}><span className="mr-1 inline-block size-1.5 rounded-full" style={{background:d.color}} />{d.label}</button>:null})}
        </div>
      </div>
    </section>
  );
}
