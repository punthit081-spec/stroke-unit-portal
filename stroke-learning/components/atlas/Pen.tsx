"use client";

import { useEffect, useRef } from "react";

/** แผ่นใสทับภาพ ให้ผู้สอนวงหรือลากเส้นชี้จุดได้ รอยเขียนหายเมื่อปิดปากกา */
export function Pen() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const node = canvas.current!, ink = node.getContext("2d")!;
    const fit = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      node.width = node.clientWidth * ratio; node.height = node.clientHeight * ratio;
      ink.scale(ratio, ratio); ink.lineWidth = 4; ink.lineCap = "round"; ink.lineJoin = "round"; ink.strokeStyle = "#e5181f";
    };
    fit();
    const watch = new ResizeObserver(fit); watch.observe(node);
    let last: [number, number] | null = null;
    const point = (event: PointerEvent): [number, number] => { const box = node.getBoundingClientRect(); return [event.clientX - box.left, event.clientY - box.top]; };
    const down = (event: PointerEvent) => { node.setPointerCapture(event.pointerId); last = point(event); };
    const move = (event: PointerEvent) => {
      if (!last) return;
      const next = point(event);
      ink.beginPath(); ink.moveTo(...last); ink.lineTo(...next); ink.stroke(); last = next;
    };
    const up = () => { last = null; };
    node.addEventListener("pointerdown", down); node.addEventListener("pointermove", move); node.addEventListener("pointerup", up); node.addEventListener("pointercancel", up);
    return () => { watch.disconnect(); node.removeEventListener("pointerdown", down); node.removeEventListener("pointermove", move); node.removeEventListener("pointerup", up); node.removeEventListener("pointercancel", up); };
  }, []);
  return <div className="absolute inset-0 border-[3px] border-[#e5181f]">
    <canvas ref={canvas} className="size-full cursor-crosshair touch-none" aria-label="แผ่นวาดทับภาพ" />
    <span className="pointer-events-none absolute left-1/2 top-2 -translate-x-1/2 whitespace-nowrap bg-[#c62a2f] px-3 py-1 text-sm font-medium text-white">กำลังวาด กดปากกาอีกครั้งเพื่อเลิกและลบรอย</span>
  </div>;
}
