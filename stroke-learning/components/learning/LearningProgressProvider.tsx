"use client";

import { useEffect, type ReactNode } from "react";
import { LEARNING_PROGRESS_KEY } from "@/lib/learningProgress";
import { useLearningStore } from "@/stores/learningStore";

export function LearningProgressProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    const hydrate = useLearningStore.getState().hydrate;
    hydrate();
    const onStorage = (event: StorageEvent) => {
      if ((event.key === LEARNING_PROGRESS_KEY || event.key === null) && event.storageArea === window.localStorage) hydrate();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  return children;
}
