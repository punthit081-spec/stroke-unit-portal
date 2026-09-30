import { describe, expect, it } from "vitest";
import { expectTypeOf } from "vitest";
import {
  clampSimulationMinutes,
  computeIschemiaSimulation,
  SIMULATION_MAX_MINUTES
} from "@/lib/ischemiaModel";
import { mapReperfusionMode } from "@/lib/content/mappers";
import type { ReperfusionMode } from "@/types/stroke";

describe("ischemia model contract", () => {
  it("exports max simulation minutes of 360", () => {
    expect(SIMULATION_MAX_MINUTES).toBe(360);
  });

  it("clamps simulation minutes below 0, above max, and preserves valid input", () => {
    expect(clampSimulationMinutes(-10)).toBe(0);
    expect(clampSimulationMinutes(0)).toBe(0);
    expect(clampSimulationMinutes(180)).toBe(180);
    expect(clampSimulationMinutes(SIMULATION_MAX_MINUTES)).toBe(360);
    expect(clampSimulationMinutes(500)).toBe(360);
  });

  it("returns indices within 0..100 for representative times and modes", () => {
    const modes: ReperfusionMode[] = ["none", "early", "delayed"];
    const times = [0, 45, 90, 180, 270, 360];

    for (const mode of modes) {
      for (const time of times) {
        const state = computeIschemiaSimulation(time, mode);
        expect(state.core, `core at ${time}/${mode}`).toBeGreaterThanOrEqual(0);
        expect(state.core, `core at ${time}/${mode}`).toBeLessThanOrEqual(100);
        expect(state.penumbra, `penumbra at ${time}/${mode}`).toBeGreaterThanOrEqual(0);
        expect(state.penumbra, `penumbra at ${time}/${mode}`).toBeLessThanOrEqual(100);
        expect(state.recovery, `recovery at ${time}/${mode}`).toBeGreaterThanOrEqual(0);
        expect(state.recovery, `recovery at ${time}/${mode}`).toBeLessThanOrEqual(100);
        expect(state.hypoperfusion, `hypoperfusion at ${time}/${mode}`).toBeGreaterThanOrEqual(0);
        expect(state.hypoperfusion, `hypoperfusion at ${time}/${mode}`).toBeLessThanOrEqual(100);
      }
    }
  });

  it("keeps untreated core non-decreasing and penumbra non-increasing", () => {
    const times = [0, 30, 60, 120, 180, 240, 300, 360];
    const states = times.map((time) => computeIschemiaSimulation(time, "none"));

    for (let index = 1; index < states.length; index++) {
      expect(states[index].core).toBeGreaterThanOrEqual(states[index - 1].core);
      expect(states[index].penumbra).toBeLessThanOrEqual(states[index - 1].penumbra);
    }
  });

  it("produces higher recovery for early reperfusion than delayed at 360 minutes", () => {
    const early = computeIschemiaSimulation(360, "early");
    const delayed = computeIschemiaSimulation(360, "delayed");

    expect(early.recovery).toBeGreaterThan(delayed.recovery);
  });

  it("types ReperfusionMode to exactly the implemented three values", () => {
    expectTypeOf<ReperfusionMode>().toEqualTypeOf<"none" | "early" | "delayed">();
  });

  it("maps storage modes safely and falls back to no reperfusion", () => {
    expect(mapReperfusionMode("early")).toBe("early");
    expect(mapReperfusionMode("delayed")).toBe("delayed");
    expect(mapReperfusionMode("none")).toBe("none");
    expect(mapReperfusionMode("unexpected-cms-value")).toBe("none");
  });
});
