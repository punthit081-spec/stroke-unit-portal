"use client";

import { create } from "zustand";
import type { LearningModuleId } from "@/data/learning";
import { emptyProgress, readProgress, saveProgress, setModuleCompleted, type LearningProgress } from "@/lib/learningProgress";

interface LearningState {
  progress: LearningProgress;
  ready: boolean;
  storageAvailable: boolean;
  hydrate: () => void;
  visit: (id: LearningModuleId) => void;
  complete: (id: LearningModuleId, completed: boolean) => void;
  reset: () => void;
}

export const useLearningStore = create<LearningState>((set, get) => {
  function persist(progress: LearningProgress) {
    const storageAvailable = saveProgress(progress);
    set({ progress, storageAvailable });
  }
  return {
    progress: emptyProgress(), ready: false, storageAvailable: true,
    hydrate: () => {
      const result = readProgress();
      // Keep unsaved in-memory progress if a storage event arrives while storage is blocked.
      set({ ...result, progress: result.storageAvailable ? result.progress : get().progress, ready: true });
    },
    visit: (id) => {
      if (get().ready && get().progress.lastVisited !== id) persist({ ...get().progress, lastVisited: id });
    },
    complete: (id, completed) => {
      if (get().ready) persist(setModuleCompleted(get().progress, id, completed));
    },
    reset: () => { if (get().ready) persist(emptyProgress()); }
  };
});
