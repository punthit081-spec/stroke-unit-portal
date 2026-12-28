"use client";

import { create } from "zustand";
import type { LessonId } from "@/data/lessons";
import { emptyProgress, readProgress, recordResult, saveProgress, type LearningProgress } from "@/lib/learningProgress";

interface LearningState {
  progress: LearningProgress;
  ready: boolean;
  storageAvailable: boolean;
  hydrate: () => void;
  visit: (id: LessonId) => void;
  finish: (id: LessonId, score: number, total: number) => void;
  reset: () => void;
}

export const useLearningStore = create<LearningState>((set, get) => {
  const persist = (progress: LearningProgress) => set({ progress, storageAvailable: saveProgress(progress) });
  return {
    progress: emptyProgress(), ready: false, storageAvailable: true,
    hydrate: () => {
      const result = readProgress();
      // ถ้าเครื่องไม่ให้บันทึก ให้เก็บผลที่อยู่ในหน้านี้ไว้
      set({ ...result, progress: result.storageAvailable ? result.progress : get().progress, ready: true });
    },
    visit: (id) => { if (get().ready && get().progress.lastVisited !== id) persist({ ...get().progress, lastVisited: id }); },
    finish: (id, score, total) => { if (get().ready) persist(recordResult(get().progress, id, score, total)); },
    reset: () => { if (get().ready) persist(emptyProgress()); }
  };
});
