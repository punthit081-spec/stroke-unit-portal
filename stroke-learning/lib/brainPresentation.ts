export type BrainView = "oblique" | "front" | "left" | "right" | "top" | "base";
export type BrainExposure = "surface" | "open-left" | "open-right" | "deep";

export const hemisphereNames = ["Brain-cerebral_hemisphere-left", "Brain-cerebral_hemisphere-right"];

// The bundled geometry has anatomical left at +X, superior at +Y,
// and anterior at +Z (cerebellum lies posterior at -Z).
export const brainViews: { id: BrainView; label: string; direction: [number, number, number] }[] = [
  { id: "oblique", label: "มุมเฉียง", direction: [1, 0.35, 1.5] },
  { id: "front", label: "ด้านหน้า", direction: [0, 0, 1] },
  { id: "left", label: "ด้านซ้าย", direction: [1, 0, 0] },
  { id: "right", label: "ด้านขวา", direction: [-1, 0, 0] },
  { id: "top", label: "ด้านบน", direction: [0, 1, 0.001] },
  { id: "base", label: "ฐานสมอง", direction: [0, -1, 0.001] }
];

export function visibleStructures(names: string[], exposure: BrainExposure) {
  return names.filter((name) => {
    if (exposure === "open-left") return name !== hemisphereNames[0];
    if (exposure === "open-right") return name !== hemisphereNames[1];
    if (exposure === "deep") return !hemisphereNames.includes(name);
    return true;
  });
}

export function fitBrainDistance(aspect: number, fov: number, zoomed: boolean) {
  const vertical = fov * Math.PI / 360;
  const horizontal = Math.atan(Math.tan(vertical) * Math.max(0.25, aspect));
  return (1.55 / Math.sin(Math.min(vertical, horizontal))) * (zoomed ? 0.78 : 1);
}
