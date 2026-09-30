import { isLearningModuleId, type LearningModuleId } from "@/data/learning";

export const LEARNING_PROGRESS_KEY = "stroke-learning-progress-v1";

export interface LearningProgress {
  version: 1;
  completed: LearningModuleId[];
  lastVisited: LearningModuleId | null;
}

export function emptyProgress(): LearningProgress {
  return { version: 1, completed: [], lastVisited: null };
}

// Treat browser storage as untrusted input, including older schema versions.
export function parseProgress(raw: string | null): LearningProgress {
  try {
    const value: unknown = JSON.parse(raw ?? "null");
    if (!value || typeof value !== "object" || !("version" in value) || value.version !== 1) {
      return emptyProgress();
    }
    const completed = "completed" in value && Array.isArray(value.completed)
      ? Array.from(new Set(value.completed.filter(isLearningModuleId))) : [];
    const lastVisited = "lastVisited" in value && isLearningModuleId(value.lastVisited)
      ? value.lastVisited : null;
    return { version: 1, completed, lastVisited };
  } catch {
    return emptyProgress();
  }
}

export function setModuleCompleted(progress: LearningProgress, id: LearningModuleId, completed: boolean): LearningProgress {
  return {
    ...progress,
    completed: completed ? Array.from(new Set([...progress.completed, id])) : progress.completed.filter((value) => value !== id)
  };
}

export function readProgress(): { progress: LearningProgress; storageAvailable: boolean } {
  try {
    return { progress: parseProgress(window.localStorage.getItem(LEARNING_PROGRESS_KEY)), storageAvailable: true };
  } catch {
    return { progress: emptyProgress(), storageAvailable: false };
  }
}

export function saveProgress(progress: LearningProgress): boolean {
  try {
    window.localStorage.setItem(LEARNING_PROGRESS_KEY, JSON.stringify(progress));
    return true;
  } catch {
    return false;
  }
}
