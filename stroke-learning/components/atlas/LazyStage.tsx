"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import type { StageProps } from "./BrainStage";

const Stage = dynamic(() => import("./BrainStage").then((module) => module.BrainStage), {
  ssr: false, loading: () => <div className="grid size-full place-items-center bg-ui-muted text-sm text-ui-subtle">กำลังเปิดโมเดล…</div>
});
/** เปิดโมเดลเมื่อใกล้ถึงจอ และปิดเมื่อเลื่อนไปไกล มือถือจึงไม่ต้องวาดหลายภาพพร้อมกัน */
export function LazyStage({ className, ...props }: StageProps) {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!box.current) return;
    const watch = new IntersectionObserver(([entry]) => setNear(entry.isIntersecting), { rootMargin: "300px" });
    watch.observe(box.current);
    return () => watch.disconnect();
  }, []);
  return <div ref={box} className={cn("relative overflow-hidden", className)}>{near && <Stage {...props} className="size-full" />}</div>;
}
