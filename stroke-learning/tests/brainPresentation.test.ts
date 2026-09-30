import { describe, expect, it } from "vitest";
import { fitBrainDistance, hemisphereNames, visibleStructures } from "@/lib/brainPresentation";

describe("anatomy presentation", () => {
  const names = [...hemisphereNames, "Brain-thalamus", "Brain-cerebellum"];
  it("opens the requested anatomical hemisphere while keeping internal context", () => {
    expect(visibleStructures(names, "open-left")).toEqual([hemisphereNames[1], "Brain-thalamus", "Brain-cerebellum"]);
    expect(visibleStructures(names, "open-right")).toEqual([hemisphereNames[0], "Brain-thalamus", "Brain-cerebellum"]);
    expect(visibleStructures(names, "deep")).toEqual(["Brain-thalamus", "Brain-cerebellum"]);
    expect(visibleStructures(names, "surface")).toEqual(names);
  });
  it("backs the camera away on narrow screens so the model fits horizontally", () => {
    const desktop = fitBrainDistance(1.6, 36, false);
    expect(fitBrainDistance(0.65, 36, false)).toBeGreaterThan(desktop);
    expect(fitBrainDistance(1.6, 36, true)).toBeLessThan(desktop);
    expect(Number.isFinite(fitBrainDistance(0, 36, false))).toBe(true);
  });
});
