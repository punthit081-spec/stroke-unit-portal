"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

export interface LabelItem { key: string; text: string; at: THREE.Vector3; color?: string; facing?: THREE.Vector3; alert?: boolean; callout?: boolean }

/** กล้องหรือชิ้นส่วนกำลังเคลื่อนเองอยู่หรือไม่ */
export class Motion {
  camera = false;
  parts = false;
  mark(what: "camera" | "parts", moving: boolean) { this[what] = moving; }
}

function fadeTo(host: HTMLElement, opacity: number, ms: number) { host.style.transition = ms ? `opacity ${ms}ms ease-out` : "none"; host.style.opacity = String(opacity); }

/** ความสูงของเส้นใต้หัวข้อคำอธิบายข้างภาพ (px) ต้องตรงกับหัวข้อใน BrainWorkspace */
export const CALLOUT = 72;

/**
 * วางป้ายชื่อเป็นสองแถวชิดขอบภาพ แล้วลากเส้นชี้ไปที่ตำแหน่งจริง
 * ป้ายจึงไม่ทับหลอดเลือดและไม่ทับกันเองไม่ว่าจะหมุนไปมุมใด
 */
export function LabelLayer({ layer, items, dark, motion }: { motion: Motion; layer: RefObject<HTMLDivElement | null>; items: LabelItem[]; dark: boolean }) {
  const { camera, size, invalidate } = useThree();
  const nodes = useRef<{ item: LabelItem; tag: HTMLSpanElement; line: SVGPolylineElement; dot: SVGCircleElement; width: number }[]>([]);
  const signature = items.map((item) => `${item.key}:${item.text}:${item.color ?? ""}`).join("|") + dark;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const stable = useMemo(() => items, [signature]);
  // ตำแหน่งขยับได้ตอนชิ้นเลื่อน โดยไม่ต้องสร้างป้ายใหม่
  const latest = useRef(items);
  useEffect(() => { latest.current = items; invalidate(); }, [items, invalidate]);

  const timer = useRef(0), seen = useRef({ at: new THREE.Vector3(), turn: new THREE.Quaternion() });
  const show = useRef((wait: number) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      if (motion.camera || motion.parts) { show.current(120); return; }
      const host = layer.current; if (host) fadeTo(host, 1, 320);
    }, wait);
  });
  useEffect(() => () => window.clearTimeout(timer.current), []);

  useEffect(() => {
    const host = layer.current;
    if (!host) return;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "absolute inset-0 size-full"); host.append(svg);
    nodes.current = stable.map((item) => {
      const make = <K extends "polyline" | "circle">(name: K) => { const el = document.createElementNS("http://www.w3.org/2000/svg", name); svg.append(el); return el; };
      const line = make("polyline"), dot = make("circle"), tag = document.createElement("span");
      const stroke = item.alert ? "#ff6b61" : dark ? "#ffffff" : "#101114";
      line.setAttribute("fill", "none"); line.setAttribute("stroke", stroke); line.setAttribute("stroke-width", item.alert ? "2" : "1.25"); line.setAttribute("stroke-opacity", dark ? "0.75" : "0.6");
      dot.setAttribute("r", item.alert ? "5" : "3.5"); dot.setAttribute("fill", item.color ?? stroke); dot.setAttribute("stroke", dark ? "#000" : "#fff"); dot.setAttribute("stroke-width", "1.5");
      tag.textContent = item.text;
      tag.className = `absolute left-0 top-0 whitespace-nowrap px-2 py-0.5 text-[13px] font-semibold leading-5 sm:text-[15px] sm:leading-6 ${item.alert ? "bg-[#c62a2f] text-white" : dark ? "bg-[#15181d] text-white" : "bg-white text-ui-heading"}`;
      tag.style.borderLeft = `4px solid ${item.color ?? (item.alert ? "#c62a2f" : dark ? "#5a6170" : "#b9c0cc")}`;
      host.append(tag);
      return { item, tag, line, dot, width: tag.offsetWidth };
    });
    // ป้ายขึ้นหลังจากภาพนิ่งแล้ว ตาจึงตามการเคลื่อนไหวได้โดยไม่มีตัวหนังสือกระโดด
    fadeTo(host, 0, 0);
    show.current(stable.length === 1 && stable[0].callout ? 30 : 140);
    invalidate();
    return () => { nodes.current = []; host.replaceChildren(); };
  }, [stable, dark, layer, invalidate]);

  useFrame(() => {
    const host = layer.current, was = seen.current, single = nodes.current.length === 1 && nodes.current[0].item.callout;
    const auto = motion.camera || motion.parts, turned = was.at.distanceToSquared(camera.position) > 1e-7 || Math.abs(was.turn.dot(camera.quaternion)) < 0.9999999;
    was.at.copy(camera.position); was.turn.copy(camera.quaternion);
    // เส้นชี้เส้นเดียวตามชิ้นไปได้ตอนหมุนด้วยมือ ป้ายหลายป้ายจางออกก่อนแล้วกลับมาเมื่อหยุด
    if (host && (auto || (turned && !single))) { fadeTo(host, 0, 140); show.current(170); }
    const row = size.width < 640 ? 26 : 32, look = camera.getWorldDirection(new THREE.Vector3());
    const beside = window.innerWidth >= 1024;
    const live = nodes.current.map((node, index) => {
      const p = (latest.current[index] ?? node.item).at.clone().project(camera);
      const seen = Math.abs(p.x) < 1 && Math.abs(p.y) < 1 && p.z < 1 && (!node.item.facing || node.item.facing.dot(look) < -0.3);
      for (const el of [node.tag, node.line, node.dot]) (el as HTMLElement | SVGElement).style.display = seen ? "" : "none";
      return { node, seen, x: ((p.x + 1) / 2) * size.width, y: ((1 - p.y) / 2) * size.height };
    }).filter((entry) => entry.seen).sort((a, b) => a.x - b.x);
    // แบ่งซ้ายขวาตามตำแหน่ง และเกลี่ยให้แต่ละฝั่งไม่แน่นเกินไป
    let split = live.filter((entry) => entry.x < size.width / 2).length;
    const cap = Math.max(Math.ceil(live.length * 0.66), Math.ceil(live.length / 2));
    split = Math.min(cap, Math.max(live.length - cap, split));
    [live.slice(0, split), live.slice(split)].forEach((column, right) => {
      column.sort((a, b) => a.y - b.y);
      const top = row / 2 + 6, bottom = size.height - row / 2 - 62, ys = column.map((entry) => entry.y);
      for (let i = 0; i < ys.length; i++) ys[i] = Math.max(ys[i], i ? ys[i - 1] + row : top);
      for (let i = ys.length - 1; i >= 0; i--) ys[i] = Math.min(ys[i], i === ys.length - 1 ? bottom : ys[i + 1] - row);
      column.forEach(({ node, x, y }, i) => {
        // ชิ้นที่เลือก: เส้นชี้ลากไปต่อกับหัวข้อคำอธิบายข้างภาพ
        if (node.item.callout && beside) {
          node.tag.style.display = "none";
          node.line.setAttribute("points", `${x},${y} ${Math.max(x + 24, size.width - 90)},${CALLOUT} ${size.width},${CALLOUT}`);
          node.dot.setAttribute("cx", `${x}`); node.dot.setAttribute("cy", `${y}`);
          return;
        }
        const left = right ? size.width - node.width - 8 : 8, edge = right ? left : left + node.width;
        node.tag.style.transform = `translate(${left}px, ${ys[i] - row / 2 + 2}px)`;
        node.line.setAttribute("points", `${edge},${ys[i]} ${x},${y}`);
        node.dot.setAttribute("cx", `${x}`); node.dot.setAttribute("cy", `${y}`);
      });
    });
  });
  return null;
}
