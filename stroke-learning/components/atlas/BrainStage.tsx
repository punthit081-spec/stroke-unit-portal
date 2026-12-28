"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Html, OrbitControls, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { assetPath } from "@/lib/assetPath";
import { baseName, deepStructures, forSide, siteById, type Side, type SiteId } from "@/data/atlas";
import { brainLabels, families, familyOf, focusById, overviewLabels, segmentName, type FocusId } from "@/data/vessels";
import { LabelLayer, type LabelItem } from "./LabelLayer";
import { cortexMaterial, mipMaterial, type PaintUniforms } from "./material";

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
  /** ทำให้กลุ่มนี้เด่น ซูมเข้าไป และทำให้เส้นอื่นจางลง */
  focus?: FocusId | null;
  /** แตะหลอดเลือดแล้วได้ชื่อชิ้น */
  onVessel?: (part: string) => void;
  /** ปุ่มซูมจากนอกภาพ */
  onReady?: (api: StageApi | null) => void;
  className?: string;
}

const DIRECTION: Record<ViewId, [number, number, number]> = {
  left: [1, 0.08, 0.02], right: [-1, 0.08, 0.02], front: [0, 0.04, 1], back: [0, 0.1, -1],
  top: [0, 1, -0.001], base: [0, -1, 0.001], oblique: [0.86, 0.34, 0.72], inside: [-1, 0.04, 0.02]
};
const FRAME = {
  head: { center: [0, 0.6, -1.7], size: 9.6 }, neck: { center: [0, -16.4, -1.2], size: 15.5 }, full: { center: [0, -9.4, -1], size: 26.5 }
} as const;

type Part = THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
const meshes = (root: THREE.Object3D) => { const list: Part[] = []; root.traverse((o) => { if ((o as Part).isMesh) list.push(o as Part); }); return list; };
const WHITE = new THREE.Color("#ffffff");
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
  const side: Side = cerebellum ? (event.point.x >= 0 ? "L" : "R") : mesh.name === "cortex_left" ? "L" : "R";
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

function Rig({ view, viewKey, region, focus, onReady }: { view: ViewId; viewKey: number; region: "head" | "neck" | "full"; focus?: FocusId | null; onReady?: (api: StageApi | null) => void }) {
  const { camera, size, invalidate } = useThree();
  const vessels = useGLTF(VESSELS, false, false);
  const controls = useThree((state) => state.controls) as unknown as { target: THREE.Vector3; update: () => void } | null;
  const goal = useRef<{ position: THREE.Vector3; target: THREE.Vector3 } | null>(null);
  const first = useRef(true);
  const area = useMemo(() => {
    if (!focus) return null;
    const box = new THREE.Box3(), frame = focusById(focus).frame;
    vessels.scene.updateMatrixWorld(true);
    for (const mesh of meshes(vessels.scene)) if (frame.test(mesh.name)) box.expandByObject(mesh);
    return box;
  }, [focus, vessels]);

  useEffect(() => {
    const frame = FRAME[region], cam = camera as THREE.PerspectiveCamera, tan = Math.tan((cam.fov * Math.PI) / 360), aspect = size.width / size.height;
    const target = area ? area.getCenter(new THREE.Vector3()) : new THREE.Vector3(...frame.center);
    const wide = view === "left" || view === "right" || view === "inside" ? 1 : 0.86;
    const need = region === "head" ? frame.size * wide : frame.size * 0.62;
    let distance = Math.max((frame.size * (region === "head" ? 0.84 : 0.72)) / tan, need / (tan * aspect));
    if (area) {
      // จัดกรอบจากขนาดที่เห็นจริงในมุมนั้น เผื่อที่ว่างด้านข้างไว้ให้ป้ายชื่อ
      const look = new THREE.Vector3(...DIRECTION[view]).normalize(), right = new THREE.Vector3(0, 1, 0).cross(look).normalize(), up = look.clone().cross(right), half = area.getSize(new THREE.Vector3()).multiplyScalar(0.5);
      const reach = (axis: THREE.Vector3) => Math.abs(axis.x) * half.x + Math.abs(axis.y) * half.y + Math.abs(axis.z) * half.z;
      distance = Math.max((reach(up) * 1.22) / tan, (reach(right) * 1.42) / (tan * aspect)) + reach(look) * 0.6;
    }
    const position = target.clone().add(new THREE.Vector3(...DIRECTION[view]).normalize().multiplyScalar(distance));
    goal.current = { position, target };
    if (first.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      camera.position.copy(position); controls?.target.copy(target); controls?.update();
      if (controls) { first.current = false; goal.current = null; }
    }
    invalidate();
  }, [view, viewKey, region, area, camera, size.width, size.height, controls, invalidate]);

  useEffect(() => {
    if (!onReady || !controls) return;
    onReady({ zoom: (factor) => {
      const from = goal.current ?? { position: camera.position.clone(), target: controls.target.clone() };
      const arm = from.position.clone().sub(from.target);
      goal.current = { target: from.target.clone(), position: from.target.clone().add(arm.setLength(THREE.MathUtils.clamp(arm.length() * factor, 5, 110))) };
      invalidate();
    } });
    return () => onReady(null);
  }, [onReady, camera, controls, invalidate]);

  // ผู้ใช้เริ่มหมุนเองเมื่อไร ให้หยุดกล้องอัตโนมัติทันที
  const canvas = useThree((state) => state.gl.domElement);
  useEffect(() => {
    const stop = () => { goal.current = null; };
    canvas.addEventListener("pointerdown", stop); canvas.addEventListener("wheel", stop, { passive: true });
    return () => { canvas.removeEventListener("pointerdown", stop); canvas.removeEventListener("wheel", stop); };
  }, [canvas]);

  useFrame((_, dt) => {
    if (!goal.current || !controls) return;
    const k = 1 - Math.exp(-Math.min(dt, 0.05) * 7), { position, target } = goal.current;
    // หมุนรอบสมองแทนการพุ่งทะลุ
    const from = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    const to = new THREE.Spherical().setFromVector3(position.clone().sub(target));
    let turn = to.theta - from.theta; turn -= Math.PI * 2 * Math.round(turn / (Math.PI * 2));
    from.theta += turn * k; from.phi += (to.phi - from.phi) * k; from.radius += (to.radius - from.radius) * k; from.makeSafe();
    controls.target.lerp(target, k);
    camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(from));
    controls.update();
    if (camera.position.distanceTo(position) < 0.03) goal.current = null;
    invalidate();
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

function Model(props: StageProps & { layer: RefObject<HTMLDivElement | null>; tip: RefObject<HTMLDivElement | null> }) {
  const { mode, site: siteId, side = "L", showTerritory = true, labels, bones = true, part, onPart, onSite, region = "head", view, colors = false, focus = null, onVessel, layer, tip } = props;
  const brain = useGLTF(BRAIN, false, false), vessels = useGLTF(VESSELS, false, false);
  const { invalidate } = useThree();
  const flat = mode === "mip";

  const kit = useMemo(() => {
    const tissue = brain.scene.clone(true), tree = vessels.scene.clone(true);
    const paints = new Map<string, PaintUniforms>(), solid = new Map<string, THREE.Material>();
    for (const mesh of meshes(tissue)) {
      const name = mesh.name, base = baseName(name);
      if (name.startsWith("cortex") || name === "cerebellum") {
        const made = cortexMaterial(name === "cerebellum" ? "#b9806c" : "#cf9584");
        paints.set(name, made.uniforms); solid.set(name, made.material);
      } else {
        const look = deepStructures[base];
        solid.set(name, new THREE.MeshPhysicalMaterial({ color: look?.color ?? "#ccc", roughness: 0.55, clearcoat: 0.2, envMapIntensity: 0.5 }));
      }
    }
    const vessel = new Map<string, THREE.MeshStandardMaterial>(), mip = new Map<string, THREE.ShaderMaterial>();
    for (const mesh of meshes(tree)) {
      const bone = mesh.name === "spine", big = /^(arch|brachio|subclav|cca|ica|va_|basilar|mca_m1|eca)/.test(mesh.name);
      vessel.set(mesh.name, new THREE.MeshPhysicalMaterial({ color: bone ? "#e6dcc6" : "#b3271f", roughness: bone ? 0.8 : 0.38, clearcoat: bone ? 0 : 0.4, envMapIntensity: 0.5 }));
      mip.set(mesh.name, mipMaterial(bone ? 0.2 : /^eca/.test(mesh.name) ? 0.6 : big ? 1 : /m2|a1|a2|p1|p2|acom/.test(mesh.name) ? 0.88 : 0.66, bone ? "#c9d2dc" : "#ffffff"));
    }
    const glass = new THREE.MeshPhysicalMaterial({ color: "#dfb9ae", transparent: true, opacity: 0.13, roughness: 0.6, depthWrite: false });
    return { tissue, tree, paints, solid, vessel, mip, glass };
  }, [brain, vessels]);

  useEffect(() => () => {
    for (const group of [kit.solid, kit.vessel, kit.mip]) (group as Map<string, THREE.Material>).forEach((m) => m.dispose());
    kit.glass.dispose();
  }, [kit]);

  const site = siteId ? siteById(siteId) : null;
  const anchors = useMemo(() => {
    // จุดบนผิวเส้นที่ใกล้กึ่งกลางของชิ้นที่สุด เส้นชี้จึงแตะเส้นเลือดจริงเสมอ
    const map = new Map<string, THREE.Vector3>(), p = new THREE.Vector3();
    for (const root of [kit.tree, kit.tissue]) {
      root.updateMatrixWorld(true);
      for (const mesh of meshes(root)) {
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

  useEffect(() => {
    const spot = focus ? focusById(focus).match : null;
    const hidden = new Set(site ? forSide(site.hidden, side) : []), dimmed = new Set(site ? forSide(site.dimmed ?? [], side) : []);
    const deepHit = new Set(site && showTerritory ? forSide(site.deep, side) : []);
    for (const mesh of meshes(kit.tree)) {
      const name = mesh.name, whole = name.replace("_fine", ""), bone = name === "spine";
      mesh.material = flat ? kit.mip.get(name)! : kit.vessel.get(name)!;
      const neckOnly = /^(arch|brachio|subclav|cca|eca|ica_bulb|ica_cervical|va_v1|va_v2|va_v3)/.test(name) || bone;
      const cta = mode === "cta" || flat;
      mesh.visible = bone ? cta && bones && region !== "head" : cta ? !(flat && isFine(name)) && !(region === "head" && /^(arch|subclav|brachio|cca|ica_bulb|va_v1|va_v2|eca)/.test(name)) : !neckOnly;
      if (mode === "surface" && isFine(name)) mesh.visible = false;
      // โครงสร้างลึก: เก็บเฉพาะเส้นหลักกับเส้นเล็กที่เข้าเนื้อสมองส่วนลึก ไม่ให้แขนงผิวสมองบัง
      if (mode === "deep" && /^(aca_a[34]|pca_p[34]|mca_m[24]|sca|aica|pica)/.test(name)) mesh.visible = false;
      // มุมผ่ากลาง: ซีกขวาถูกเอาออก เส้นเลือดข้างขวาจึงต้องออกด้วย
      if (view === "inside" && /_R$/.test(name)) mesh.visible = false;
      const gone = hidden.has(whole), weak = dimmed.has(whole);
      if (gone && cta) mesh.visible = false;
      const lit = !spot || spot.test(name), palette = families[familyOf(name)];
      mesh.userData.faded = !lit;
      if (flat) {
        const m = mesh.material as THREE.ShaderMaterial;
        m.uniforms.dim.value = bone ? (spot && region === "head" ? 0 : 1) : weak ? 0.55 : lit ? 1 : 0.26;
        if (!bone) m.uniforms.tint.value.set(spot && lit && colors ? palette.dark : "#ffffff").lerp(WHITE, spot && lit && colors ? 0.35 : 0);
      } else {
        const m = mesh.material as THREE.MeshPhysicalMaterial, fade = !bone && !lit;
        if (!bone) m.color.set(gone ? "#4b4f58" : weak ? "#a8645d" : colors ? (cta ? palette.dark : palette.light) : "#b3271f");
        // สีของกลุ่มต้องอ่านออกแม้อยู่ในเงา
        m.emissive.set(!bone && colors ? m.color : "#000"); m.emissiveIntensity = cta ? 0.22 : 0.1; m.envMapIntensity = cta ? 0.1 : 0.5; m.clearcoat = cta || bone ? 0 : 0.4; m.roughness = cta ? 0.6 : bone ? 0.8 : 0.38;
        // แขนงปลายอยู่ครบ แต่เข้มน้อยกว่าเส้นหลัก ตาจึงจับเส้นหลักก่อน
        if (!bone && colors && !spot && /_fine|m4|a4|p4/.test(name)) { m.color.multiplyScalar(cta ? 0.62 : 1); m.emissive.copy(m.color); }
        const clear = bone && spot && focus !== "neck" ? 0.12 : fade ? (/^(ica|va_|basilar|eca|cca)/.test(name) ? 0.1 : 0.24) : 1;
        if (m.transparent !== clear < 1) { m.transparent = clear < 1; m.needsUpdate = true; }
        m.opacity = clear; m.depthWrite = clear === 1; mesh.renderOrder = clear < 1 ? 1 : 0;
      }
    }
    for (const mesh of meshes(kit.tissue)) {
      const name = mesh.name, base = baseName(name), cortex = name.startsWith("cortex");
      const mine = cortex && (name === "cortex_left") === (side === "L");
      const paint = kit.paints.get(name);
      if (paint) {
        const w = !site || !showTerritory ? null : cortex ? (mine || site.bothCortex ? site.cortex : null) : site.cerebellum;
        paint.paint.value.set(w?.[0] ?? 0, w?.[1] ?? 0, w?.[2] ?? 0, (w as number[] | undefined)?.[3] ?? 0);
      }
      mesh.renderOrder = 0;
      if (flat || mode === "cta") { mesh.visible = false; continue; }
      const outer = cortex || name === "cerebellum";
      mesh.visible = mode === "surface" ? (outer || ["midbrain", "pons", "medulla", "corpus_callosum"].includes(name) || (view === "inside" && base === "thalamus")) : true;
      if (view === "inside" && name === "cortex_right") mesh.visible = false;
      if (view === "inside" && mode === "surface" && name === "thalamus_R") mesh.visible = false;
      mesh.material = mode === "deep" && outer ? kit.glass : kit.solid.get(name)!;
      if (mode === "deep" && outer) mesh.renderOrder = 2;
      if (!outer) {
        const m = mesh.material as THREE.MeshPhysicalMaterial, picked = part === base;
        const plain = mode === "surface" ? (name === "corpus_callosum" ? "#e6cfc2" : "#d3a894") : deepStructures[base]?.color ?? "#ccc";
        m.color.set(deepHit.has(name) ? "#e5484d" : plain);
        m.emissive.set(picked ? "#004cff" : "#000"); m.emissiveIntensity = picked ? 0.45 : 0;
        const fade = mode === "deep" && ((site && !deepHit.has(name)) || (part && !picked) || name === "ventricles");
        m.transparent = Boolean(fade); m.opacity = fade ? (name === "ventricles" ? 0.3 : 0.32) : 1; m.depthWrite = !fade; m.needsUpdate = true;
      }
    }
    invalidate();
  }, [kit, site, side, mode, flat, view, bones, region, showTerritory, part, focus, colors, invalidate]);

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
    else if (labels && mode === "surface" && !site) for (const l of brainLabels) {
      if (l.only === (view === "inside" ? "outside" : "inside")) continue;
      for (const flip of l.leftOnly || view === "inside" ? [1] : [1, -1]) list.push({ key: `${l.text}${flip}`, text: l.text, at: new THREE.Vector3(l.at[0] * flip, l.at[1], l.at[2]), facing: new THREE.Vector3(l.facing[0] * flip, l.facing[1], l.facing[2]).normalize() });
    }
    if (mode === "deep" && !site) for (const [key, look] of Object.entries(deepStructures)) {
      if (part ? part !== key : !labels || focus) continue;
      const at = anchors.get(key) ?? anchors.get(`${key}_L`); if (at) list.push({ key, text: look.name, at, color: look.color });
    }
    return list;
  }, [site, cutAt, showTerritory, labels, focus, dark, region, mode, view, part, anchors, colors]);
  return <>
    <primitive object={kit.tissue} onClick={(event: ThreeEvent<MouseEvent>) => {
      if (event.delta > 6) return;
      if (mode === "deep") {
        const hit = event.intersections.find((i) => i.object.visible && !/^(cortex|cerebellum|ventricles)/.test(i.object.name) && deepStructures[baseName(i.object.name)]);
        event.stopPropagation(); onPart?.(hit ? baseName(hit.object.name) : null);
        return;
      }
      const found = siteOnTissue(event);
      if (found) { event.stopPropagation(); onSite?.(...found); }
    }} />
    <primitive object={kit.tree} onClick={dark ? undefined : (event: ThreeEvent<MouseEvent>) => {
      if (event.delta > 6 || !event.object.visible) return;
      event.stopPropagation(); vesselHit(event.object.name);
    }} />
    <VesselPicker tree={kit.tree} enabled={dark && Boolean(onVessel || onSite)} tip={tip} onVessel={vesselHit} />
    <LabelLayer layer={layer} items={items} dark={dark} />
  </>;
}

const hasWebGL = () => Boolean(document.createElement("canvas").getContext("webgl2"));

export function BrainStage(props: StageProps) {
  const { mode, view, viewKey = 0, region = "head", focus, onReady, className = "" } = props;
  const [supported] = useState(hasWebGL);
  const layer = useRef<HTMLDivElement>(null), tip = useRef<HTMLDivElement>(null);
  const dark = mode === "cta" || mode === "mip";
  if (!supported) return <div role="status" className={`grid place-items-center bg-ui-muted p-6 text-center text-sm text-ui-text ${className}`}>เครื่องนี้เปิดภาพ 3D ไม่ได้ อ่านคำอธิบายได้ตามปกติ</div>;
  return <div className={`relative overflow-hidden ${className}`} style={{ background: dark ? "#000" : "linear-gradient(#f3f5f8,#dfe4ec)" }}>
    <Canvas frameloop="demand" dpr={[1, 2]} flat={dark} camera={{ fov: 26, near: 0.5, far: 200, position: [40, 14, 34] }} gl={{ antialias: true, powerPreference: "high-performance" }}
      onCreated={({ gl, scene }) => { const pmrem = new THREE.PMREMGenerator(gl); scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; pmrem.dispose(); }}
      aria-label="โมเดลสมองและหลอดเลือดสามมิติ ลากเพื่อหมุน">
      <Studio dark={dark} />
      <Suspense fallback={<Html center><span className={`whitespace-nowrap text-sm ${dark ? "text-white" : "text-ui-text"}`}>กำลังโหลดโมเดล…</span></Html>}>
        <Model {...props} layer={layer} tip={tip} />
        <Rig view={view} viewKey={viewKey} region={region} focus={focus} onReady={onReady} />
      </Suspense>
      <OrbitControls makeDefault enableDamping dampingFactor={0.12} minDistance={5} maxDistance={110} rotateSpeed={0.8} />
    </Canvas>
    <div ref={layer} className="pointer-events-none absolute inset-0" aria-hidden />
    <div ref={tip} hidden className="pointer-events-none absolute left-0 top-0 whitespace-nowrap bg-white px-2 py-1 text-sm font-semibold text-ui-heading" aria-hidden />
  </div>;
}

useGLTF.preload(BRAIN, false, false);
useGLTF.preload(VESSELS, false, false);
