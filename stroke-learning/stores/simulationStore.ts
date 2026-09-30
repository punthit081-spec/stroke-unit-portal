import { create } from 'zustand';
import { clampSimulationMinutes } from '@/lib/ischemiaModel';
import type { TerritoryId, ReperfusionMode } from '@/types/stroke';

interface SimulationState {
  selectedTerritoryId: TerritoryId;
  timeMinutes: number;
  reperfusionMode: ReperfusionMode;
  setTerritory: (id: TerritoryId) => void;
  setTimeMinutes: (minutes: number) => void;
  setReperfusionMode: (mode: ReperfusionMode) => void;
  reset: () => void;
}

const initialState = {
  selectedTerritoryId: '' as TerritoryId,
  timeMinutes: 0,
  reperfusionMode: 'none' as ReperfusionMode,
};

export const useSimulationStore = create<SimulationState>((set) => ({
  ...initialState,
  setTerritory: (id) => set({ selectedTerritoryId: id }),
  setTimeMinutes: (minutes) => set({ timeMinutes: clampSimulationMinutes(minutes) }),
  setReperfusionMode: (mode) => set({ reperfusionMode: mode }),
  reset: () => set(initialState),
}));
