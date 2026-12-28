"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Html, OrbitControls, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { assetPath } from "@/lib/assetPath";
import { baseName, deepStructures, forSide, siteById, type Side, type SiteId } from "@/data/atlas";
import { brainParts, explodeOffset, isPart, isRemoved, lobeSpots, partTitle, peelOf, peelStage } from "@/data/brainParts";
import { brainLabels, families, familyOf, focusById, overviewLabels, segmentName, type FocusId } from "@/data/vessels";
import { LabelLayer, Motion, type LabelItem } from "./LabelLayer";
import { Glide } from "@/lib/glide";
import { cortexMaterial, fadable, mipMaterial, type PaintUniforms } from "./material";

const BRAIN = assetPath("/models/su-brain.glb");
const VESSELS = assetPath("/models/su-vessels.glb");

export type StageMode = "surface" | "deep" | "cta" | "mip";
export type ViewId = "left" | "right" | "front" | "back" | "top" | "base" | "oblique" | "inside";
export interface StageApi { zoom: (factor: number) => void }
export interface StageProps {
  mode: StageMode;
  view: ViewId;
  /** เปลี่ยนเลขเพื่อสั่งกลับมุมเดิมแม้เลือกมุมซ้ำ */
  viewKey?: number;
  region?: "head" | "neck" | "full";
  site?: SiteId | null;
  side?: Side;
  /** แสดงเขตขาดเลือดบนเนื้อสมอง */
  showTerritory?: boolean;
  labels?: boolean;
  bones?: boolean;
  part?: string | null;
  onPart?: (part: string | null) => void;
  onSite?: (site: SiteId, side: Side) => void;
  /** แยกสีตามกลุ่มหลอดเลือด */
  colors?: boolean;
  /** ชิ้นที่ถอดออกแล้ว ใช้กับภาพเนื้อสมอง */
  removed?: readonly string[];
  /** ถอดเนื้อสมอง 0 = ทั้งก้อน 1 = เหลือแต่หลอดเลือด */
  peel?: number;
  /** ดันส่วนอื่นออกจากชิ้นที่เลือก 0 = อยู่ในสมอง 1 = เหลือชิ้นนั้นชิ้นเดียว */
  isolate?: number;
  /** แสดงหลอดเลือด */
  arteries?: boolean;
  /** ทำให้กลุ่มนี้เด่น ซูมเข้าไป และทำให้เส้นอื่นจางลง */
  focus?: FocusId | null;
  /** แตะหลอดเลือดแล้วได้ชื่อชิ้น */
  /** ชี้เมาส์ที่ชิ้นใด ได้ชื่อชิ้นนั้น */
  onHover?: (part: string | null) => void;
  /** ล้อเมาส์ซูมภาพ ถ้าปิดไว้ล้อเมาส์จะเลื่อนหน้าเว็บตามปกติ */
  wheel?: boolean;
  onVessel?: (part: string) => void;
  /** ปุ่มซูมจากนอกภาพ */
  onReady?: (api: StageApi | null) => void;
  className?: string;
}

const DIRECTION: Record<ViewId, [number, number, number]> = {
  left: [1, 0.08, 0.02], right: [-1, 0.08, 0.02], front: [0, 0.04, 1], back: [0, 0.1, -1],
  top: [0, 1, -0.001], base: [0, -1, 0.001], oblique: [0.9, 0.3, 0.62], inside: [-1, 0.04, 0.02]
};
const FRAME = {
  head: { center: [0, 0.2, -1.7], size: 9.6 }, neck: { center: [0, -16.4, -1.2], size: 15.5 }, full: { center: [0, -9.4, -1], size: 26.5 }
} as const;

/** จังหวะการเคลื่อนไหว (มิลลิวินาที) */
const MOVE = 1100, FOLLOW = 320;
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
interface Home { at: THREE.Vector3; move: THREE.Vector3; gone: number; out: Glide; clear: Glide; shell: THREE.Mesh; tint: THREE.Color; paint: THREE.Vector4 }
interface Flow { clear: Glide; tint: THREE.Color }
type Part = THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
const meshes = (root: THREE.Object3D) => { const list: Part[] = []; root.traverse((o) => { if ((o as Part).isMesh) list.push(o as Part); }); return list; };
const all = (list: Part[]) => list.slice();
const WHITE = new THREE.Color("#ffffff");
const NONE: readonly string[] = [];
const CORTEX = /^cortex_/;
/** ส่วนที่ไม่เห็นจากภายนอกจนกว่าจะเปิดสมองใหญ่ */
const INSIDE = /^(thalamus|caudate|putamen|globus_pallidus|internal_capsule|hippocampus|amygdala|ventricles)/;
const NERVE = /^(optic|olfactory|cranial_nerves)$/;
/** กลุ่มที่เห็นได้จากฐานสมองโดยไม่ต้องทำเนื้อสมองให้ใส */
const OPEN_VIEW: FocusId[] = ["cow", "acom", "pcom", "vb"];
/** ความทึบของชิ้น สลับโหมดโปร่งใสเฉพาะตอนจำเป็น */
function setClear(material: THREE.Material, clear: number) { material.transparent = clear < 0.999; material.opacity = clear; }
const isFine = (name: string) => /^(lsa|thalamoperf|pontine_perf)/.test(name);

const VESSEL_SITE: [RegExp, SiteId][] = [
  [/^(ica_bulb|ica_cervical|ica_petrous|cca)/, "ica-neck"], [/^(ica_cavernous|ica_supraclinoid|ophthalmic|acha)/, "ica-t"], [/^mca_m1/, "m1"], [/^mca_m[24]_sup/, "m2-sup"], [/^mca_m[24]_inf/, "m2-inf"],
  [/^aca/, "aca"], [/^pca/, "pca"], [/^basilar/, "basilar"], [/^(va_|pica)/, "vertebral"], [/^aica/, "aica"], [/^sca/, "sca"], [/^lsa/, "lsa"], [/^thalamoperf/, "thalamic"], [/^pontine/, "pontine"]
];
const siteOfVessel = (name: string) => VESSEL_SITE.find(([pattern]) => pattern.test(name))?.[1];

/** แตะเนื้อสมอง: หาเขตเลี้ยงที่จุดนั้นจากน้ำหนักที่ฝังมากับโมเดล */
function siteOnTissue(event: ThreeEvent<MouseEvent>): [SiteId, Side] | null {
  const mesh = event.object as THREE.Mesh, region = mesh.geometry.getAttribute("_region"), cerebellum = mesh.name === "cerebellum";
  if (!event.face || !region || !(cerebellum || mesh.name.startsWith("cortex"))) return null;
  const a = event.face.a, weights = [region.getX(a), region.getY(a), region.getZ(a), cerebellum ? 0 : region.getW(a)];
  const order: SiteId[] = cerebellum ? ["sca", "aica", "vertebral"] : ["aca", "m2-sup", "m2-inf", "pca"];
  const side: Side = cerebellum ? (event.point.x >= 0 ? "L" : "R") : mesh.name.endsWith("_L") ? "L" : "R";
  return [order[weights.indexOf(Math.max(...weights))], side];
}

/** บนพื้นดำใช้แสงนุ่มและไม่ปรับโทน สีของแต่ละกลุ่มจึงไม่ซีดเข้าหากัน */
function Studio({ dark }: { dark: boolean }) {
  if (dark) return <><hemisphereLight args={["#ffffff", "#6b7280", 1.1]} /><directionalLight position={[5, 8, 10]} intensity={1.5} /><directionalLight position={[-6, -8, -8]} intensity={0.9} /></>;
  return <>
    <hemisphereLight args={["#ffffff", "#6d5a58", 0.35]} />
    <directionalLight position={[6, 9, 8]} intensity={1.35} />
    <directionalLight position={[-8, 3, -5]} intensity={0.7} color="#cfe0ff" />
  </>;
}

interface Eye { theta: Glide; phi: Glide; far: Glide; x: Glide; y: Glide; z: Glide }
interface Orbit { target: THREE.Vector3; update: () => void; enableDamping: boolean; dampingFactor: number }
function damp(orbit: Orbit, factor: number) { orbit.enableDamping = factor > 0; orbit.dampingFactor = factor; }

function Rig({ view, viewKey, region, focus, part, wide: spread, context, wheel, motion, onReady }: { wide: boolean; wheel: boolean; motion: Motion; part?: string | null; context: boolean; view: ViewId; viewKey: number; region: "head" | "neck" | "full"; focus?: FocusId | null; onReady?: (api: StageApi | null) => void }) {
  const { camera, size, invalidate, setDpr } = useThree();
  const vessels = useGLTF(VESSELS, false, false), brain = useGLTF(BRAIN, false, false);
  const pose = useRef("");
  const controls = useThree((state) => state.controls) as unknown as Orbit | null;
  const eye = useRef<Eye>({ theta: new Glide(0), phi: new Glide(1), far: new Glide(1), x: new Glide(0), y: new Glide(0), z: new Glide(0) });
  const first = useRef(true);
  /** แรงเฉื่อยหลังปล่อยมือ หน่วยเรเดียนต่อมิลลิวินาที */
  const spin = useRef({ held: false, theta: 0, phi: 0, seen: 0, lastTheta: 0, lastPhi: 0, time: 0 });
  const pace = useRef({ mean: 0.016, count: 0 });
  const area = useMemo(() => {
    const box = new THREE.Box3();
    if (part) {
      brain.scene.updateMatrixWorld(true);
      for (const mesh of meshes(brain.scene)) if (isPart(part, mesh.name)) box.expandByObject(mesh);
      return box.isEmpty() ? null : box;
    }
    if (!focus) return null;
    const frame = focusById(focus).frame;
    vessels.scene.updateMatrixWorld(true);
    for (const mesh of meshes(vessels.scene)) if (frame.test(mesh.name)) box.expandByObject(mesh);
    return box;
  }, [focus, part, vessels, brain]);

  // จอใหญ่มากไม่ต้องวาดละเอียดเกินตาเห็น เครื่องทั่วไปจึงหมุนได้ลื่น
  useEffect(() => { setDpr(Math.max(1, Math.min(window.devicePixelRatio, 2, Math.sqrt(2.2e6 / Math.max(1, size.width * size.height))))); }, [setDpr, size.width, size.height]);

  /** ส่งกล้องไปยังมุมใหม่ ระยะเป็นลอการิทึม การซูมจึงรู้สึกสม่ำเสมอ */
  const send = useCallback((orbit: Orbit, target: THREE.Vector3, arm: THREE.Vector3, span: number) => {
    const e = eye.current, now = new THREE.Spherical().setFromVector3(camera.position.clone().sub(orbit.target)), to = new THREE.Spherical().setFromVector3(arm);
    if (!motion.camera) { e.theta.set(now.theta); e.phi.set(now.phi); e.far.set(Math.log(now.radius)); e.x.set(orbit.target.x); e.y.set(orbit.target.y); e.z.set(orbit.target.z); }
    const turn = to.theta - e.theta.value;
    e.theta.to(e.theta.value + turn - Math.PI * 2 * Math.round(turn / (Math.PI * 2)), span); e.phi.to(THREE.MathUtils.clamp(to.phi, 0.002, Math.PI - 0.002), span); e.far.to(Math.log(to.radius), span);
    e.x.to(target.x, span); e.y.to(target.y, span); e.z.to(target.z, span);
    motion.mark("camera", true); spin.current.theta = 0; spin.current.phi = 0;
    invalidate();
  }, [camera, motion, invalidate]);

  useEffect(() => {
    if (!controls) return;
    const frame = FRAME[region], cam = camera as THREE.PerspectiveCamera, tan = Math.tan((cam.fov * Math.PI) / 360), aspect = size.width / size.height;
    const target = area ? area.getCenter(new THREE.Vector3()) : new THREE.Vector3(...frame.center);
    // ไม่ได้สั่งเปลี่ยนมุม ให้คงมุมที่ผู้ใช้หมุนไว้
    const next = `${view}|${viewKey}`, e = eye.current;
    const kept = motion.camera ? new THREE.Vector3().setFromSphericalCoords(1, e.phi.goal, e.theta.goal) : camera.position.clone().sub(controls.target).normalize();
    const look = pose.current === next ? kept : new THREE.Vector3(...DIRECTION[view]).normalize();
    pose.current = next;
    const wide = view === "left" || view === "right" || view === "inside" ? 1 : 0.96;
    const need = region === "head" ? frame.size * wide : frame.size * 0.62;
    const zoomOut = spread ? 1.62 : 1.1;
    let distance = zoomOut * Math.max((frame.size * (region === "head" ? 0.84 : 0.72)) / tan, need / (tan * aspect));
    if (area) {
      // จัดกรอบจากขนาดที่เห็นจริงในมุมนั้น เผื่อที่ว่างด้านข้างไว้ให้ป้ายชื่อ
      const right = new THREE.Vector3(0, 1, 0).cross(look).normalize(), up = look.clone().cross(right), half = area.getSize(new THREE.Vector3()).multiplyScalar(0.5);
      const reach = (axis: THREE.Vector3) => Math.abs(axis.x) * half.x + Math.abs(axis.y) * half.y + Math.abs(axis.z) * half.z;
      const close = Math.max((reach(up) * 1.22) / tan, (reach(right) * 1.42) / (tan * aspect)) + reach(look) * 0.6;
      // ยังมีเนื้อสมองอยู่ ให้ถอยออกมาพอเห็นว่าอยู่ตรงไหนของสมอง
      distance = part ? Math.min(distance, close * 2.6) : context ? Math.min(distance, close * 2.7) : close;
    }
    const arm = look.multiplyScalar(distance);
    if (first.current || calm()) {
      first.current = false; motion.mark("camera", false);
      camera.position.copy(target).add(arm); controls.target.copy(target); controls.update(); invalidate();
    } else send(controls, target, arm, MOVE);
  }, [view, viewKey, region, area, part, spread, context, camera, size.width, size.height, controls, motion, send, invalidate]);

  const zoom = useCallback((factor: number, span: number) => {
    if (!controls) return;
    const e = eye.current, gliding = motion.camera;
    const target = gliding ? new THREE.Vector3(e.x.goal, e.y.goal, e.z.goal) : controls.target.clone();
    const arm = gliding ? new THREE.Vector3().setFromSphericalCoords(Math.exp(e.far.goal), e.phi.goal, e.theta.goal) : camera.position.clone().sub(controls.target);
    send(controls, target, arm.setLength(THREE.MathUtils.clamp(arm.length() * factor, 5, 110)), calm() ? 0 : span);
  }, [camera, controls, motion, send]);
  useEffect(() => {
    if (!onReady || !controls) return;
    onReady({ zoom: (factor) => zoom(factor, 600) });
    return () => onReady(null);
  }, [onReady, controls, zoom]);

  // จับแล้วหมุนตามมือทันที ปล่อยแล้วไหลต่อจนหยุดเอง
  const canvas = useThree((state) => state.gl.domElement);
  useEffect(() => {
    const down = () => { motion.mark("camera", false); Object.assign(spin.current, { held: true, theta: 0, phi: 0, time: 0 }); };
    const up = () => { const s = spin.current; s.held = false; if (performance.now() - s.seen > 70 || calm()) { s.theta = 0; s.phi = 0; } invalidate(); };
    const roll = (event: WheelEvent) => {
      event.stopPropagation();
      if (!wheel && !event.ctrlKey) return;
      event.preventDefault(); zoom(Math.exp(THREE.MathUtils.clamp(event.deltaY, -120, 120) * 0.0016), FOLLOW);
    };
    const box = canvas.parentElement!;
    canvas.addEventListener("pointerdown", down); canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up); box.addEventListener("wheel", roll, { capture: true, passive: false });
    return () => { canvas.removeEventListener("pointerdown", down); canvas.removeEventListener("pointerup", up); canvas.removeEventListener("pointercancel", up); box.removeEventListener("wheel", roll, { capture: true }); };
  }, [canvas, motion, wheel, zoom, invalidate]);

  useFrame((_, dt) => {
    if (!controls) return;
    const e = eye.current, s = spin.current, now = performance.now(), ms = Math.min(dt * 1000, 50);
    // เครื่องที่วาดไม่ทันตอนเคลื่อนไหว ลดความละเอียดลงเพื่อให้ยังลื่น
    const busy = motion.camera || s.held;
    pace.current = busy && dt < 0.25 ? { mean: pace.current.mean + (dt - pace.current.mean) * 0.08, count: pace.current.count + 1 } : { mean: 0.016, count: 0 };
    if (pace.current.count > 25 && pace.current.mean > 0.03) { pace.current.count = 0; setDpr(size.width * size.height > 9e5 ? 0.8 : 1); }
    if (motion.camera) {
      const moving = [e.theta, e.phi, e.far, e.x, e.y, e.z].map((glide) => glide.step(now)).some(Boolean);
      damp(controls, 0); controls.target.set(e.x.value, e.y.value, e.z.value);
      camera.position.setFromSphericalCoords(Math.exp(e.far.value), THREE.MathUtils.clamp(e.phi.value, 0.002, Math.PI - 0.002), e.theta.value).add(controls.target); controls.update();
      motion.mark("camera", moving); invalidate();
      return;
    }
    const at = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    if (s.held) {
      // ตามมือแบบนุ่มเท่ากันทุกจอ ไม่ว่าจอจะวาดกี่ภาพต่อวินาที
      damp(controls, 1 - Math.exp(-ms / 45));
      if (s.time && now > s.time) {
        const gap = Math.min(now - s.time, 50), mix = 1 - Math.exp(-gap / 40), turn = at.theta - s.lastTheta;
        s.theta += ((turn - Math.PI * 2 * Math.round(turn / (Math.PI * 2))) / gap - s.theta) * mix; s.phi += ((at.phi - s.lastPhi) / gap - s.phi) * mix;
        if (Math.abs(turn) + Math.abs(at.phi - s.lastPhi) > 1e-5) s.seen = now;
      }
      s.lastTheta = at.theta; s.lastPhi = at.phi; s.time = now;
    } else if (Math.abs(s.theta) + Math.abs(s.phi) > 2e-5) {
      damp(controls, 0);
      at.theta += s.theta * ms; at.phi = THREE.MathUtils.clamp(at.phi + s.phi * ms, 0.02, Math.PI - 0.02);
      camera.position.setFromSpherical(at).add(controls.target); controls.update();
      const fade = Math.exp(-ms / 230); s.theta *= fade; s.phi *= fade;
      invalidate();
    }
  });
  return null;
}

/** หาเส้นที่ใกล้นิ้วหรือเมาส์ที่สุดบนจอ เส้นเล็กจึงแตะโดนได้ */
function VesselPicker({ tree, enabled, tip, onVessel }: { tree: THREE.Object3D; enabled: boolean; tip: RefObject<HTMLDivElement | null>; onVessel?: (part: string) => void }) {
  const { camera, gl } = useThree();
  const samples = useMemo(() => {
    tree.updateMatrixWorld(true);
    return meshes(tree).filter((mesh) => mesh.name !== "spine").map((mesh) => {
      const position = mesh.geometry.getAttribute("position"), step = Math.max(1, Math.floor(position.count / 160)), points: THREE.Vector3[] = [];
      for (let i = 0; i < position.count; i += step) points.push(new THREE.Vector3().fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld));
      return { mesh, points };
    });
  }, [tree]);
  useEffect(() => {
    if (!enabled) return;
    const canvas = gl.domElement, p = new THREE.Vector3();
    const near = (event: PointerEvent, reach: number) => {
      const box = canvas.getBoundingClientRect(), x = event.clientX - box.left, y = event.clientY - box.top;
      let best = reach, name: string | null = null;
      for (const { mesh, points } of samples) {
        if (!mesh.visible) continue;
        // เส้นที่กำลังสอนอยู่ได้เปรียบเส้นที่จางกว่า
        const handicap = (mesh.userData.faded ? 8 : 0) + (isFine(mesh.name) || mesh.name.includes("_fine") ? 6 : 0);
        for (const point of points) {
          p.copy(point).project(camera);
          const gap = Math.hypot(((p.x + 1) / 2) * box.width - x, ((1 - p.y) / 2) * box.height - y) + handicap;
          if (gap < best) { best = gap; name = mesh.name; }
        }
      }
      return { name, x, y, width: box.width };
    };
    let start: { x: number; y: number } | null = null, queued = 0;
    const down = (event: PointerEvent) => { start = { x: event.clientX, y: event.clientY }; };
    const up = (event: PointerEvent) => {
      if (!start || Math.hypot(event.clientX - start.x, event.clientY - start.y) > 6) { start = null; return; }
      start = null;
      const hit = near(event, event.pointerType === "touch" ? 26 : 16);
      if (hit.name) onVessel?.(hit.name);
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType === "touch" || event.buttons || queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0; const node = tip.current; if (!node) return;
        const hit = near(event, 14);
        canvas.style.cursor = hit.name ? "pointer" : "grab"; node.hidden = !hit.name;
        if (hit.name) { node.textContent = segmentName(hit.name); node.style.transform = `translate(${Math.min(hit.x + 16, hit.width - node.offsetWidth - 8)}px, ${Math.max(hit.y - 38, 4)}px)`; }
      });
    };
    const leave = () => { if (tip.current) tip.current.hidden = true; };
    canvas.addEventListener("pointerdown", down); canvas.addEventListener("pointerup", up); canvas.addEventListener("pointermove", move); canvas.addEventListener("pointerleave", leave);
    return () => { cancelAnimationFrame(queued); leave(); canvas.style.cursor = ""; canvas.removeEventListener("pointerdown", down); canvas.removeEventListener("pointerup", up); canvas.removeEventListener("pointermove", move); canvas.removeEventListener("pointerleave", leave); };
  }, [enabled, samples, camera, gl, tip, onVessel]);
  return null;
}

/** ชี้เมาส์ที่ส่วนใดก็ขึ้นชื่อทันที ไม่ต้องกดก่อน */
function TissueHover({ list, homes, motion, onName }: { list: Part[]; homes: Map<string, Home>; motion: Motion; onName: (name: string | null) => void }) {
  const { camera, gl } = useThree();
  useEffect(() => {
    const canvas = gl.domElement, ray = new THREE.Raycaster(), at = new THREE.Vector2();
    let timer = 0, x = 0, y = 0;
    const look = () => {
      timer = 0; if (motion.camera || motion.parts) return;
      const box = canvas.getBoundingClientRect(); at.set(((x - box.left) / box.width) * 2 - 1, 1 - ((y - box.top) / box.height) * 2); ray.setFromCamera(at, camera);
      const hit = ray.intersectObjects(list.filter((mesh) => mesh.visible && mesh.name !== "ventricles" && (homes.get(mesh.name)?.gone ?? 0) < 0.4), false)[0]?.object.name ?? null;
      canvas.style.cursor = hit ? "pointer" : "grab"; onName(hit);
    };
    const move = (event: PointerEvent) => { if (event.pointerType === "touch" || event.buttons) return; x = event.clientX; y = event.clientY; timer ||= window.setTimeout(look, 60); };
    const leave = () => { window.clearTimeout(timer); timer = 0; onName(null); };
    canvas.addEventListener("pointermove", move); canvas.addEventListener("pointerdown", leave); canvas.addEventListener("pointerleave", leave);
    return () => { leave(); canvas.style.cursor = ""; canvas.removeEventListener("pointermove", move); canvas.removeEventListener("pointerdown", leave); canvas.removeEventListener("pointerleave", leave); };
  }, [list, homes, motion, onName, camera, gl]);
  return null;
}

function Model(props: StageProps & { motion: Motion; layer: RefObject<HTMLDivElement | null>; tip: RefObject<HTMLDivElement | null> }) {
  const { mode, site: siteId, side = "L", showTerritory = true, labels, bones = true, part, onPart, onSite, region = "head", view, colors = false, focus = null, onVessel, onHover, layer, tip, motion, removed = NONE, peel = 0, isolate = 0, arteries = true } = props;
  const stage = peelStage(peel);
  const brain = useGLTF(BRAIN, false, false), vessels = useGLTF(VESSELS, false, false);
  const { invalidate } = useThree();
  const flat = mode === "mip", plain = mode === "cta" || flat;
  const [hover, setHover] = useState<string | null>(null);

  const kit = useMemo(() => {
    const tissue = brain.scene.clone(true), tree = vessels.scene.clone(true);
    const paints = new Map<string, PaintUniforms>(), solid = new Map<string, THREE.Material>();
    for (const mesh of meshes(tissue)) {
      const name = mesh.name, base = baseName(name);
      if (CORTEX.test(name) || name === "cerebellum") {
        const made = cortexMaterial(name === "cerebellum" ? "#c98573" : "#dc9a87");
        paints.set(name, made.uniforms); solid.set(name, made.material);
      } else {
        const look = brainParts[base];
        solid.set(name, fadable(new THREE.MeshPhysicalMaterial({ color: look?.color ?? "#ccc", roughness: 0.62, envMapIntensity: 0.45 })));
      }
    }
    const vessel = new Map<string, THREE.MeshStandardMaterial>(), mip = new Map<string, THREE.ShaderMaterial>();
    for (const mesh of meshes(tree)) {
      const bone = mesh.name === "spine", big = /^(arch|brachio|subclav|cca|ica|va_|basilar|mca_m1|eca)/.test(mesh.name);
      vessel.set(mesh.name, fadable(new THREE.MeshStandardMaterial({ color: bone ? "#e6dcc6" : "#b3271f", roughness: bone ? 0.8 : 0.5, envMapIntensity: 0.5 })));
      mip.set(mesh.name, mipMaterial(bone ? 0.2 : /^eca/.test(mesh.name) ? 0.6 : big ? 1 : /m2|a1|a2|p1|p2|acom/.test(mesh.name) ? 0.88 : 0.66, bone ? "#c9d2dc" : "#ffffff"));
    }
    // เปลือกที่มองไม่เห็น บอกความลึกก่อน ชิ้นที่จางจึงเห็นแค่ผิวนอกชั้นเดียว ไม่ซ้อนกันเป็นปื้น
    const shade = new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    const flesh = meshes(tissue), pipes = meshes(tree);
    const homes = new Map(flesh.map((mesh) => {
      const shell = new THREE.Mesh(mesh.geometry, shade); shell.raycast = () => undefined; shell.visible = false; mesh.add(shell);
      mesh.material = solid.get(mesh.name)!;
      const tint = (mesh.material as THREE.MeshPhysicalMaterial).color.clone();
      return [mesh.name, { at: mesh.position.clone(), move: new THREE.Vector3(...(explodeOffset(mesh.name) ?? [0, 0, 0])), gone: 0, out: new Glide(0), clear: new Glide(1), shell, tint, paint: new THREE.Vector4() }] as [string, Home];
    }));
    const flows = new Map(pipes.map((mesh) => [mesh.name, { clear: new Glide(1), tint: new THREE.Color("#b3271f") }] as [string, Flow]));
    return { tissue, tree, flesh, pipes, every: [...flesh, ...pipes], paints, solid, vessel, mip, shade, homes, flows };
  }, [brain, vessels]);

  useEffect(() => () => {
    for (const group of [kit.solid, kit.vessel, kit.mip]) (group as Map<string, THREE.Material>).forEach((m) => m.dispose());
    kit.shade.dispose();
  }, [kit]);

  const site = siteId ? siteById(siteId) : null;
  const anchors = useMemo(() => {
    // จุดบนผิวเส้นที่ใกล้กึ่งกลางของชิ้นที่สุด เส้นชี้จึงแตะเส้นเลือดจริงเสมอ
    const map = new Map<string, THREE.Vector3>(), p = new THREE.Vector3();
    for (const [root, list] of [[kit.tree, kit.pipes], [kit.tissue, kit.flesh]] as const) {
      root.updateMatrixWorld(true);
      for (const mesh of list) {
        const center = new THREE.Box3().setFromObject(mesh).getCenter(new THREE.Vector3()), position = mesh.geometry.getAttribute("position");
        let best = Infinity; const found = new THREE.Vector3();
        for (let i = 0; i < position.count; i += position.count > 9000 ? 7 : 1) {
          const gap = p.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld).distanceToSquared(center);
          if (gap < best) { best = gap; found.copy(p); }
        }
        map.set(mesh.name, found);
      }
    }
    return map;
  }, [kit]);

  const layered = mode === "surface" && !siteId;
  /** ภาพรวมที่ยังไม่ได้เลือกอะไร หลอดเลือดใช้สีนุ่มกว่า สมองจึงเด่นและดูสบายตา แต่ทุกเส้นยังอยู่ครบ */
  const quiet = layered && !focus && !part && stage !== "vessels";
  const last = useRef("");
  useEffect(() => {
    const spot = focus ? focusById(focus).match : null;
    const open = layered && (stage !== "whole" || removed.some((name) => /^(cortex|corpus)/.test(name)));
    const hidden = new Set(site ? forSide(site.hidden, side) : []), dimmed = new Set(site ? forSide(site.dimmed ?? [], side) : []);
    const deepHit = new Set(site && showTerritory ? forSide(site.deep, side) : []);
    // สลับระหว่างภาพสมองกับภาพ CTA เปลี่ยนทันที นอกนั้นค่อยๆ เปลี่ยน
    const kind = plain ? mode : "tissue", snap = last.current !== kind || calm(), span = snap ? 0 : MOVE * 0.8;
    last.current = kind;
    for (const mesh of all(kit.pipes)) {
      const name = mesh.name, whole = name.replace("_fine", ""), bone = name === "spine", flow = kit.flows.get(name)!;
      mesh.material = flat ? kit.mip.get(name)! : kit.vessel.get(name)!;
      const neckOnly = /^(arch|brachio|subclav|cca|eca|ica_bulb|ica_cervical|va_v1|va_v2|va_v3)/.test(name) || bone;
      let show = bone ? (plain || focus === "neck") && bones && region !== "head" : plain ? !(flat && isFine(name)) && !(region === "head" && /^(arch|subclav|brachio|cca|ica_bulb|va_v1|va_v2|eca)/.test(name)) : !neckOnly || focus === "neck";
      if (mode === "surface" && (!arteries || (isFine(name) && !open))) show = false;
      // ส่วนที่อยู่ในกระดูกฐานกะโหลก ไม่ติดมากับสมอง
      if (mode === "surface" && /^ica_petrous/.test(name) && focus !== "ica" && focus !== "neck") show = false;
      // โครงสร้างลึก: เก็บเฉพาะเส้นหลักกับเส้นเล็กที่เข้าเนื้อสมองส่วนลึก ไม่ให้แขนงผิวสมองบัง
      if (mode === "deep" && /^(aca_a[34]|pca_p[34]|mca_m[24]|sca|aica|pica)/.test(name)) show = false;
      // มุมผ่ากลาง: ซีกขวาถูกเอาออก เส้นเลือดข้างขวาจึงต้องออกด้วย
      if (view === "inside" && /_R$/.test(name)) show = false;
      const gone = hidden.has(whole), weak = dimmed.has(whole);
      if (gone && plain) show = false;
      const lit = spot ? spot.test(name) : !(layered && part), palette = families[familyOf(name)], twig = /_fine|m4|a4|p4/.test(name);
      mesh.userData.faded = !lit; mesh.userData.show = show;
      if (flat) {
        const m = mesh.material as THREE.ShaderMaterial;
        mesh.visible = show;
        m.uniforms.dim.value = bone ? (spot && region === "head" ? 0 : 1) : weak ? 0.55 : lit ? 1 : 0.26;
        if (!bone) m.uniforms.tint.value.set(spot && lit && colors ? palette.dark : "#ffffff").lerp(WHITE, spot && lit && colors ? 0.35 : 0);
        continue;
      }
      const m = mesh.material as THREE.MeshStandardMaterial;
      if (bone) flow.tint.set("#e6dcc6");
      else flow.tint.set(gone ? "#4b4f58" : weak ? "#a8645d" : colors ? (plain ? palette.dark : palette.light) : quiet ? (twig ? "#b8675c" : "#ad4a40") : "#b3271f");
      // แขนงปลายอยู่ครบ แต่เข้มน้อยกว่าเส้นหลัก ตาจึงจับเส้นหลักก่อน
      if (!bone && colors && !spot && twig && plain) flow.tint.multiplyScalar(0.62);
      // สีของกลุ่มต้องอ่านออกแม้อยู่ในเงา
      m.emissiveIntensity = bone || !colors ? 0 : plain ? 0.22 : 0.1; m.envMapIntensity = plain ? 0.1 : 0.5; m.roughness = plain ? 0.6 : bone ? 0.8 : 0.5;
      const clear = !show ? 0 : bone && spot && focus !== "neck" ? 0.12 : bone || lit ? (quiet && twig ? 0.6 : 1) : layered && part ? 0.08 : layered && spot && OPEN_VIEW.includes(focus!) ? 0.4 : /^(ica|va_|basilar|eca|cca)/.test(name) ? 0.1 : 0.2;
      flow.clear.to(clear, span); if (snap) m.color.copy(flow.tint);
    }
    for (const mesh of all(kit.flesh)) {
      const name = mesh.name, base = baseName(name), cortex = CORTEX.test(name), outer = cortex || name === "cerebellum", home = kit.homes.get(name)!, paint = kit.paints.get(name);
      const own = layered && Boolean(part) && isPart(part ?? "", name);
      if (paint) {
        const w = !site || !showTerritory ? null : cortex ? (name.endsWith(`_${side}`) || site.bothCortex ? site.cortex : null) : site.cerebellum;
        home.paint.set(w?.[0] ? 1 : 0, w?.[1] ? 1 : 0, w?.[2] ? 1 : 0, (w as number[] | undefined)?.[3] ? 1 : 0);
        if (snap) paint.paint.value.copy(home.paint);
      }
      let clear = 1;
      if (plain) clear = 0;
      else if (mode === "surface") {
        if (view === "inside" ? name.endsWith("_R") || name === "ventricles" : INSIDE.test(name) && !open && !own) clear = 0;
        else if (layered) {
          // เลือกชิ้นหนึ่งแล้วชิ้นอื่นเป็นเงาจาง เลือกหลอดเลือดที่อยู่ลึกแล้วเนื้อสมองทั้งก้อนเป็นเงาจาง
          const ghost = part ? !own : Boolean(focus && (OPEN_VIEW.includes(focus) ? NERVE.test(name) : true));
          clear = ghost ? 0.17 : name === "ventricles" && !own ? 0.35 : 1;
        }
        if (!paint) home.tint.set(own ? brainParts[base].color : /^(midbrain|pons|medulla)$/.test(name) ? "#dca694" : name === "corpus_callosum" ? "#efdfcf" : brainParts[base]?.color ?? "#ccc");
      } else {
        const picked = part === base;
        clear = NERVE.test(name) || (view === "inside" && cortex && name.endsWith("_R")) ? 0 : outer ? 0.15 : name === "ventricles" ? 0.3 : (site && !deepHit.has(name)) || (part && !picked) ? 0.32 : 1;
        if (!outer) home.tint.set(deepHit.has(name) ? "#e5484d" : deepStructures[base]?.color ?? "#ccc");
      }
      // ชิ้นในวาดก่อนชิ้นนอก ชิ้นในจึงมองทะลุเห็นได้
      home.shell.renderOrder = outer ? 4 : 2; mesh.renderOrder = outer ? 5 : 3;
      home.clear.to(clear, span);
      if (snap && !paint) (mesh.material as THREE.MeshPhysicalMaterial).color.copy(home.tint);
    }
    invalidate();
  }, [kit, site, side, mode, flat, plain, layered, quiet, view, bones, region, showTerritory, part, focus, colors, removed, stage, arteries, invalidate]);

  // ทุกอย่างค่อยๆ เปลี่ยนพร้อมกับกล้อง: ชิ้นเลื่อนออก ชิ้นที่ไม่ได้เลือกจางลง สีเปลี่ยน
  const flow = useRef({ peel: new Glide(peel), isolate: new Glide(0) });
  useEffect(() => {
    const f = flow.current, aim = (glide: Glide, to: number) => glide.to(to, calm() || !layered ? 0 : Math.abs(to - glide.value) > 0.2 ? MOVE : FOLLOW);
    aim(f.peel, layered ? peel : 0); aim(f.isolate, layered && part ? isolate : 0);
    for (const mesh of all(kit.flesh)) kit.homes.get(mesh.name)!.out.to(layered && isRemoved(removed, mesh.name) ? 1 : 0, calm() ? 0 : MOVE);
    invalidate();
  }, [kit, peel, isolate, part, removed, layered, invalidate]);
  useFrame((_, dt) => {
    const f = flow.current, now = performance.now(), k = calm() ? 1 : 1 - Math.exp(-Math.min(dt, 0.05) * 5);
    let slide = f.peel.step(now), moving = false; slide = f.isolate.step(now) || slide;
    const mix = (color: THREE.Color, to: THREE.Color) => { if (Math.abs(color.r - to.r) + Math.abs(color.g - to.g) + Math.abs(color.b - to.b) > 0.004) { color.lerp(to, k); moving = true; } else color.copy(to); };
    for (const mesh of all(kit.flesh)) {
      const home = kit.homes.get(mesh.name)!, own = layered && Boolean(part) && isPart(part ?? "", mesh.name), base = peelOf(mesh.name, f.peel.value), paint = kit.paints.get(mesh.name);
      slide = home.out.step(now) || slide; moving = home.clear.step(now) || moving;
      const out = THREE.MathUtils.clamp(home.out.value, 0, 1), away = THREE.MathUtils.clamp(f.isolate.value, 0, 1);
      // ชิ้นที่เลือกอยู่กับที่เสมอ ชิ้นอื่นถอยออกไป
      home.gone = own ? out : 1 - (1 - base.gone) * (1 - out) * (1 - away);
      mesh.position.copy(home.at).addScaledVector(home.move, own ? 0 : base.apart + base.gone * 0.4 + out * 0.8 + away * 1.4);
      const clear = THREE.MathUtils.clamp(home.clear.value, 0, 1) * (1 - home.gone);
      mesh.visible = clear > 0.008; home.shell.visible = mesh.visible && clear < 0.999;
      setClear(mesh.material as THREE.Material, clear);
      if (paint) {
        const gap = Math.abs(paint.paint.value.x - home.paint.x) + Math.abs(paint.paint.value.y - home.paint.y) + Math.abs(paint.paint.value.z - home.paint.z) + Math.abs(paint.paint.value.w - home.paint.w);
        if (gap > 0.004) { paint.paint.value.lerp(home.paint, k); moving = true; } else paint.paint.value.copy(home.paint);
      } else mix((mesh.material as THREE.MeshPhysicalMaterial).color, home.tint);
    }
    if (!flat) for (const mesh of all(kit.pipes)) {
      const own = kit.flows.get(mesh.name)!, m = mesh.material as THREE.MeshStandardMaterial;
      moving = own.clear.step(now) || moving; mix(m.color, own.tint); m.emissive.copy(m.color);
      const clear = THREE.MathUtils.clamp(own.clear.value, 0, 1) * (layered ? 1 - THREE.MathUtils.clamp(f.isolate.value, 0, 1) : 1);
      mesh.visible = clear > 0.008; mesh.renderOrder = clear < 0.999 ? 1 : 0; setClear(m, clear); m.depthWrite = clear > 0.5;
    }
    motion.mark("parts", slide);
    if (slide || moving) invalidate();
  });

  const cutAt = useMemo(() => {
    if (!site) return null;
    const name = forSide([site.marker], side)[0], sign = side === "L" ? 1 : -1;
    const exact: Partial<Record<SiteId, [number, number, number]>> = {
      "ica-neck": [3.2 * sign, -10.2, -1.2], "ica-t": [1.2 * sign, -1.5, 0.7], m1: [2.1 * sign, -1.06, 0.4], "m2-sup": [4.0 * sign, -0.35, 0.95], "m2-inf": [4.1 * sign, -0.3, -0.3],
      aca: [0.2 * sign, -1.22, 1.6], pca: [1.4 * sign, -1.15, -1.3], basilar: [0.09, -3.3, -0.78], vertebral: [1.2 * sign, -6.0, -3.5]
    };
    return exact[site.id] ? new THREE.Vector3(...exact[site.id]!) : anchors.get(name) ?? null;
  }, [site, side, anchors]);

  const dark = mode === "cta" || flat;
  const vesselHit = useCallback((name: string) => {
    if (onVessel) { onVessel(name); return; }
    const found = siteOfVessel(name);
    if (found) onSite?.(found, /_R$/.test(name) ? "R" : "L");
  }, [onVessel, onSite]);

  const items = useMemo<LabelItem[]>(() => {
    const list: LabelItem[] = [], hue = (name: string) => (colors ? families[familyOf(name)][dark ? "dark" : "light"] : undefined);
    if (site && cutAt && showTerritory) list.push({ key: "cut", text: site.invisibleOnCta ? site.short : `ตันที่ ${site.short}`, at: cutAt, alert: true });
    if (labels && focus) for (const l of focusById(focus).labels) { const at = anchors.get(l.part); if (at) list.push({ key: l.part, text: l.text, at, color: hue(l.part) }); }
    else if (labels && dark && !site) for (const l of region === "head" ? overviewLabels : focusById("neck").labels) { const at = anchors.get(l.part); if (at) list.push({ key: l.part, text: l.text, at, color: hue(l.part) }); }
    else if (mode === "surface" && !site && part) {
      const own = brainParts[baseName(part)], mesh = anchors.has(part) ? part : anchors.has(`${part}_L`) ? `${part}_L` : null, spot = lobeSpots[baseName(part)], left = /_R$/.test(part) ? -1 : 1;
      const at = spot ? new THREE.Vector3(spot[0] * left, spot[1], spot[2]) : mesh ? anchors.get(mesh)!.clone() : null;
      if (own && at && !isRemoved(removed, mesh ?? part)) list.push({ key: part, text: partTitle(part), at, color: own.color, callout: true });
    } else if (labels && mode === "surface" && !site && stage === "vessels") for (const l of overviewLabels) { const at = anchors.get(l.part); if (at && arteries) list.push({ key: l.part, text: l.text, at, color: hue(l.part) }); }
    else if (labels && mode === "surface" && !site && (stage === "apart" || (stage === "whole" && removed.some((name) => CORTEX.test(name))))) for (const [key, spot] of Object.entries(lobeSpots)) for (const end of ["_L", "_R"]) {
      if (isRemoved(removed, key + end)) continue;
      const move = explodeOffset(key + end)!.map((v) => v * peelOf(key, peel).apart), flip = end === "_L" ? 1 : -1;
      list.push({ key: key + end, text: partTitle(key + end), at: new THREE.Vector3(spot[0] * flip + move[0], spot[1] + move[1], spot[2] + move[2]), facing: new THREE.Vector3(flip, 0.25, 0.2).normalize() });
    } else if (labels && mode === "surface" && !site && stage === "deep") for (const [key, look] of Object.entries(brainParts)) {
      const mesh = anchors.has(key) ? key : `${key}_L`, at = anchors.get(mesh);
      if (at && !CORTEX.test(key) && !NERVE.test(key) && !isRemoved(removed, mesh)) list.push({ key, text: look.name, at, color: look.color });
    } else if (labels && mode === "surface" && !site) for (const l of brainLabels) {
      if (l.only === (view === "inside" ? "outside" : "inside")) continue;
      for (const flip of l.leftOnly || view === "inside" ? [1] : [1, -1]) list.push({ key: `${l.text}${flip}`, text: l.text, at: new THREE.Vector3(l.at[0] * flip, l.at[1], l.at[2]), facing: new THREE.Vector3(l.facing[0] * flip, l.facing[1], l.facing[2]).normalize() });
    }
    // ชี้เมาส์: เส้นเดียวจากชิ้นที่ชี้ไปยังหัวข้อข้างภาพ
    if (layered && hover && !(part && isPart(part, hover))) {
      const lobe = lobeSpots[baseName(hover)], flip = /_R$/.test(hover) ? -1 : 1, move = kit.homes.has(hover) ? explodeOffset(hover) : null, apart = peelOf(hover, peel).apart;
      const at = lobe ? new THREE.Vector3(lobe[0] * flip, lobe[1], lobe[2]) : anchors.get(hover)?.clone();
      if (at) { if (move) at.add(new THREE.Vector3(...move).multiplyScalar(apart)); return [...list.filter((item) => !item.callout), { key: "hover", text: kit.homes.has(hover) ? partTitle(hover) : segmentName(hover), at, callout: true }]; }
    }
    if (mode === "deep" && !site) for (const [key, look] of Object.entries(deepStructures)) {
      if (part ? part !== key : !labels || focus) continue;
      const at = anchors.get(key) ?? anchors.get(`${key}_L`); if (at) list.push({ key, text: look.name, at, color: look.color });
    }
    return list;
  }, [site, cutAt, showTerritory, labels, focus, dark, region, mode, view, part, anchors, colors, removed, stage, peel, arteries, hover, layered, kit]);
  const named = useCallback((name: string | null) => { setHover(name); onHover?.(name); }, [onHover]);
  return <>
    <primitive object={kit.tissue} onClick={(event: ThreeEvent<MouseEvent>) => {
      if (event.delta > 6) return;
      if (mode === "deep") {
        const hit = event.intersections.find((i) => i.object.visible && !/^(cortex|cerebellum|ventricles)/.test(i.object.name) && deepStructures[baseName(i.object.name)]);
        event.stopPropagation(); onPart?.(hit ? baseName(hit.object.name) : null);
        return;
      }
      if (layered && onPart) {
        const name = event.object.name;
        // ชิ้นที่จางไปแล้วไม่รับการแตะ ให้ทะลุไปโดนของที่อยู่ข้างหลัง
        if (!event.object.visible || name === "ventricles" || kit.homes.get(name)!.gone > 0.4 || !brainParts[baseName(name)]) return;
        event.stopPropagation(); onPart(name);
        return;
      }
      const found = siteOnTissue(event);
      if (found) { event.stopPropagation(); onSite?.(...found); }
    }} />
    <primitive object={kit.tree} onClick={dark || (layered && stage === "vessels") ? undefined : (event: ThreeEvent<MouseEvent>) => {
      if (event.delta > 6 || !event.object.visible || (layered && part && isolate > 0.6)) return;
      event.stopPropagation(); vesselHit(event.object.name);
    }} />
    <VesselPicker tree={kit.tree} enabled={(dark || (layered && stage === "vessels" && !part)) && Boolean(onVessel || onSite)} tip={tip} onVessel={vesselHit} />
    {layered && onPart && stage !== "vessels" && <TissueHover list={kit.every} homes={kit.homes} motion={motion} onName={named} />}
    <LabelLayer layer={layer} items={items} dark={dark} motion={motion} />
  </>;
}

const hasWebGL = () => Boolean(document.createElement("canvas").getContext("webgl2"));

export function BrainStage(props: StageProps) {
  const { mode, view, viewKey = 0, region = "head", focus, onReady, wheel = false, className = "" } = props;
  const [motion] = useState(() => new Motion());
  const [supported] = useState(hasWebGL);
  const layer = useRef<HTMLDivElement>(null), tip = useRef<HTMLDivElement>(null);
  const dark = mode === "cta" || mode === "mip";
  if (!supported) return <div role="status" className={`grid place-items-center bg-ui-muted p-6 text-center text-sm text-ui-text ${className}`}>เครื่องนี้เปิดภาพ 3D ไม่ได้ อ่านคำอธิบายได้ตามปกติ</div>;
  return <div className={`relative overflow-hidden ${className}`} style={{ background: dark ? "#000" : "linear-gradient(#efece8,#d8d4cf)" }}>
    <Canvas frameloop="demand" dpr={[1, 2]} flat={dark} camera={{ fov: 26, near: 0.5, far: 200, position: [40, 14, 34] }} gl={{ antialias: true, powerPreference: "high-performance" }}
      onCreated={({ gl, scene }) => { const pmrem = new THREE.PMREMGenerator(gl); scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; pmrem.dispose(); }}
      aria-label="โมเดลสมองและหลอดเลือดสามมิติ ลากเพื่อหมุน">
      <Studio dark={dark} />
      <Suspense fallback={<Html center><span className={`whitespace-nowrap text-sm ${dark ? "text-white" : "text-ui-text"}`}>กำลังโหลดโมเดล…</span></Html>}>
        <Model {...props} layer={layer} tip={tip} motion={motion} />
        <Rig view={view} viewKey={viewKey} region={region} focus={focus} part={mode === "surface" && !props.site ? props.part : null} wide={mode === "surface" && !focus && !props.part && peelStage(props.peel ?? 0) === "apart"} wheel={wheel} motion={motion} context={mode === "surface" && peelStage(props.peel ?? 0) !== "vessels"} onReady={onReady} />
      </Suspense>
      <OrbitControls makeDefault enableDamping enablePan={false} minDistance={5} maxDistance={110} rotateSpeed={0.75} />
    </Canvas>
    <div ref={layer} className="pointer-events-none absolute inset-0" aria-hidden />
    <div ref={tip} hidden className="pointer-events-none absolute left-0 top-0 whitespace-nowrap bg-white px-2 py-1 text-sm font-semibold text-ui-heading" aria-hidden />
  </div>;
}

useGLTF.preload(BRAIN, false, false);
useGLTF.preload(VESSELS, false, false);
