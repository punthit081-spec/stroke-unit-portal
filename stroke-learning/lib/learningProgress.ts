import { isLessonId, type LessonId } from "@/data/lessons";

export const LEARNING_PROGRESS_KEY = "stroke-learning-progress-v2";
/** ผ่านบทเมื่อตอบถูกตั้งแต่ครั้งแรกอย่างน้อย 80% */
export const PASS_RATIO = 0.8;

export interface LessonResult { best: number; total: number; attempts: number }
export interface LearningProgress { version: 2; results: Partial<Record<LessonId, LessonResult>>; lastVisited: LessonId | null }

export const emptyProgress = (): LearningProgress => ({ version: 2, results: {}, lastVisited: null });

const whole = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value) && value >= 0;

/** ข้อมูลในเครื่องถูกแก้ได้ จึงตรวจทุกช่องก่อนใช้ */
export function parseProgress(raw: string | null): LearningProgress {
  try {
    const value = JSON.parse(raw ?? "null") as { version?: unknown; results?: unknown; lastVisited?: unknown } | null;
    if (!value || typeof value !== "object" || value.version !== 2) return emptyProgress();
    const results: LearningProgress["results"] = {};
    if (value.results && typeof value.results === "object") {
      for (const [id, entry] of Object.entries(value.results as Record<string, Partial<LessonResult> | null>)) {
        if (isLessonId(id) && entry && whole(entry.best) && whole(entry.total) && whole(entry.attempts) && entry.total > 0 && entry.best <= entry.total) {
          results[id] = { best: entry.best, total: entry.total, attempts: entry.attempts };
        }
      }
    }
    return { version: 2, results, lastVisited: isLessonId(value.lastVisited) ? value.lastVisited : null };
  } catch {
    return emptyProgress();
  }
}

export const hasPassed = (result: LessonResult | undefined): boolean => Boolean(result && result.best / result.total >= PASS_RATIO);

export function recordResult(progress: LearningProgress, id: LessonId, score: number, total: number): LearningProgress {
  const before = progress.results[id];
  // เทียบเป็นสัดส่วน เพราะจำนวนข้ออาจเปลี่ยนเมื่อปรับบทเรียน
  const keep = before && before.total === total && before.best >= score;
  return { ...progress, results: { ...progress.results, [id]: { best: keep ? before.best : score, total, attempts: (before?.attempts ?? 0) + 1 } } };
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
