"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useThree, type ThreeEvent } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { CatmullRomCurve3, Group, TubeGeometry, Vector3 } from "three";
import { arteryGroups, cerebralArteries, visibleArteries, type ArteryLayers, type Point3 } from "@/data/cerebralArteries";

export interface ArterialLayerProps {
  selectedId: string | null;
  isolated: boolean;
  showBrain: boolean;
  layers: ArteryLayers;
  onSelect: (id: string) => void;
}

export function CerebralArteries({ selectedId, isolated, layers, onSelect }: ArterialLayerProps) {
  const group = useRef<Group>(null);
  const canvas = useThree((state) => state.gl.domElement);
  const [hover, setHover] = useState<{ id: string; segment: string; point: Point3 } | null>(null);
  const segments = useMemo(() => cerebralArteries.flatMap((artery) => artery.paths.map((path, index) => ({
    artery,
    key: `${artery.id}-${index}`,
    geometry: new TubeGeometry(new CatmullRomCurve3(path.points.map((point) => new Vector3(...point)), false, "centripetal"), 80, path.radius, 10, false)
  }))), []);
  useEffect(() => () => segments.forEach(({ geometry }) => geometry.dispose()), [segments]);
  const visible = visibleArteries(layers, isolated, selectedId);
  const visibleIds = new Set(visible.map((artery) => artery.id));
  const selected = visible.find((artery) => artery.id === selectedId);
  const hovered = visible.find((artery) => artery.id === hover?.id);

  useEffect(() => {
    const clear = () => setHover(null);
    canvas.addEventListener("pointerleave", clear);
    canvas.addEventListener("pointerdown", clear);
    canvas.addEventListener("pointercancel", clear);
    canvas.addEventListener("wheel", clear, { passive: true });
    return () => {
      canvas.removeEventListener("pointerleave", clear);
      canvas.removeEventListener("pointerdown", clear);
      canvas.removeEventListener("pointercancel", clear);
      canvas.removeEventListener("wheel", clear);
    };
  }, [canvas]);

  useEffect(() => {
    const previous = canvas.style.cursor;
    if (hovered) canvas.style.setProperty("cursor", "pointer");
    return () => { canvas.style.setProperty("cursor", previous); };
  }, [canvas, hovered]);

  const showHover = (event: ThreeEvent<PointerEvent>, id: string, segment: string, allowTouch = false) => {
    event.stopPropagation();
    // Mouse/pen previews without changing the lesson; touch can show it on tap.
    if ((!allowTouch && event.pointerType === "touch") || event.buttons !== 0 || !group.current) return;
    const point = group.current.worldToLocal(event.point.clone()).toArray() as Point3;
    setHover({ id, segment, point });
  };

  return <group ref={group}>
    {segments.filter(({ artery }) => visibleIds.has(artery.id)).map(({ artery, key, geometry }) => <mesh key={key} geometry={geometry} dispose={null}
      onPointerOver={(event) => showHover(event, artery.id, key)}
      onPointerMove={(event) => showHover(event, artery.id, key)}
      onPointerUp={(event) => showHover(event, artery.id, key, true)}
      onPointerOut={() => setHover((current) => current?.segment === key ? null : current)}
      onClick={(event) => {
        event.stopPropagation();
        if (group.current) setHover({ id: artery.id, segment: key, point: group.current.worldToLocal(event.point.clone()).toArray() as Point3 });
        onSelect(artery.id);
      }}>
      <meshStandardMaterial color={selectedId === artery.id ? "#ffe18b" : hovered?.id === artery.id ? "#a5f3fc" : arteryGroups[artery.group].color}
        emissive={selectedId === artery.id ? "#ffbb38" : hovered?.id === artery.id ? "#22d3ee" : arteryGroups[artery.group].color}
        emissiveIntensity={selectedId === artery.id || hovered?.id === artery.id ? 0.35 : 0.06} roughness={0.36} metalness={0.12} />
    </mesh>)}
    {hovered && hover && <Html position={hover.point} style={{ pointerEvents: "none" }}
      calculatePosition={(object, camera, size) => {
        const point = object.getWorldPosition(new Vector3()).project(camera);
        // Keep the preview within the canvas, even near its top/right edges.
        return [Math.max(8, Math.min((point.x + 1) * size.width / 2 + 14, size.width - 232)),
          Math.max(8, Math.min((1 - point.y) * size.height / 2 - 120, size.height - 132))];
      }}>
      <div role="tooltip" className="w-56 rounded-xl border border-cyan-200/60 bg-ui-surface px-3 py-2.5 text-left shadow-xl">
        <p className="text-sm font-semibold text-ui-brand">{hovered.label}</p>
        <p className="mt-1 text-xs leading-5 text-ui-text">{hovered.english}</p>
        <p className="mt-1 text-xs text-ui-brand">ตำแหน่ง: {hovered.side === "left" ? "ด้านซ้ายของสมอง" : hovered.side === "right" ? "ด้านขวาของสมอง" : "แนวกึ่งกลางสมอง"}</p>
        <p className="mt-1 text-[11px] text-ui-subtle">คลิกเพื่อเลือกดูรายละเอียด</p>
      </div>
    </Html>}
    {selected && !hovered && <Html position={selected.labelPosition} center style={{ pointerEvents: "none" }}>
      <span className="block -translate-y-8 whitespace-nowrap rounded-lg border border-amber-200/50 bg-ui-surface px-3 py-2 text-xs font-semibold text-amber-800 shadow-lg">{selected.label}</span>
    </Html>}
    <Html position={[9.5, 7, 0]} center style={{ pointerEvents: "none" }}><span className="rounded bg-ui-surface px-1.5 py-1 text-xs font-bold text-ui-text">L</span></Html>
    <Html position={[-9.5, 7, 0]} center style={{ pointerEvents: "none" }}><span className="rounded bg-ui-surface px-1.5 py-1 text-xs font-bold text-ui-text">R</span></Html>
  </group>;
}
