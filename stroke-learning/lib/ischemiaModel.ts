import type { ReperfusionMode } from "@/types/stroke";

export interface IschemiaSimulationState {
  core: number;
  penumbra: number;
  recovery: number;
  hypoperfusion: number;
}

export const SIMULATION_MAX_MINUTES = 360;

export function clampSimulationMinutes(value: number): number {
  return Math.max(0, Math.min(value, SIMULATION_MAX_MINUTES));
}

const clampPercent = (value: number) => Math.max(0, Math.min(value, 100));

/**
 * Simplified teaching model for relative visual areas.
 * These values are not patient-specific tissue volumes or treatment predictions.
 */
export function computeIschemiaSimulation(
  timeMinutes: number,
  mode: ReperfusionMode
): IschemiaSimulationState {
  const time = clampSimulationMinutes(timeMinutes);
  const timeRatio = time / SIMULATION_MAX_MINUTES;

  // Without reperfusion, the core expands non-linearly while the penumbra contracts.
  const untreatedCore = 3 + 72 * Math.pow(timeRatio, 1.18);
  const untreatedPenumbra = 72 * (1 - 0.8 * Math.pow(timeRatio, 0.78));

  const reperfusionStart =
    mode === "early" ? 45 : mode === "delayed" ? 180 : Number.POSITIVE_INFINITY;
  const reperfusionProgress = Number.isFinite(reperfusionStart)
    ? Math.max(0, Math.min((time - reperfusionStart) / 120, 1))
    : 0;

  let core = untreatedCore;
  let penumbra = untreatedPenumbra;
  let recovery = 0;
  let hypoperfusion = 88;

  if (mode === "early" && time >= reperfusionStart) {
    const coreAtReperfusion = 3 + 72 * Math.pow(reperfusionStart / SIMULATION_MAX_MINUTES, 1.18);
    core = coreAtReperfusion + (untreatedCore - coreAtReperfusion) * (1 - 0.85 * reperfusionProgress);
    penumbra = untreatedPenumbra * (1 - 0.75 * reperfusionProgress);
    recovery = 65 * reperfusionProgress;
    hypoperfusion = 88 * (1 - 0.65 * reperfusionProgress);
  }

  if (mode === "delayed" && time >= reperfusionStart) {
    const coreAtReperfusion = 3 + 72 * Math.pow(reperfusionStart / SIMULATION_MAX_MINUTES, 1.18);
    core = coreAtReperfusion + (untreatedCore - coreAtReperfusion) * (1 - 0.5 * reperfusionProgress);
    penumbra = untreatedPenumbra * (1 - 0.45 * reperfusionProgress);
    recovery = 30 * reperfusionProgress;
    hypoperfusion = 88 * (1 - 0.35 * reperfusionProgress);
  }

  return {
    core: clampPercent(core),
    penumbra: clampPercent(penumbra),
    recovery: clampPercent(recovery),
    hypoperfusion: clampPercent(hypoperfusion)
  };
}
