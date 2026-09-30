import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { moduleForPath } from "@/data/learning";
import { emptyProgress, LEARNING_PROGRESS_KEY, parseProgress, readProgress, saveProgress, setModuleCompleted } from "@/lib/learningProgress";
import { useLearningStore } from "@/stores/learningStore";

beforeEach(() => {
  localStorage.clear();
  useLearningStore.setState({ progress: emptyProgress(), ready: false, storageAvailable: true });
});
afterEach(() => vi.restoreAllMocks());

describe("learning progress persistence", () => {
  it.each([null, "broken JSON", "null", "[]", '{"version":2,"completed":["cases"]}'])("recovers safely from %s", (raw) => {
    expect(parseProgress(raw)).toEqual(emptyProgress());
  });
  it("deduplicates modules and rejects unknown modules and resume URLs", () => {
    expect(parseProgress(JSON.stringify({ version: 1, completed: ["cases", "cases", "fake", null], lastVisited: "https://example.com" })))
      .toEqual({ version: 1, completed: ["cases"], lastVisited: null });
  });
  it("loads before saving and preserves existing progress on hydration", () => {
    const progress = { version: 1 as const, completed: ["nihss" as const], lastVisited: "cases" as const };
    localStorage.setItem(LEARNING_PROGRESS_KEY, JSON.stringify(progress));
    const write = vi.spyOn(Storage.prototype, "setItem");
    useLearningStore.getState().visit("territories");
    useLearningStore.getState().hydrate();
    expect(useLearningStore.getState().progress).toEqual(progress);
    expect(write).not.toHaveBeenCalled();
  });
  it("restores visits and completion after a reload, and supports undo and reset", () => {
    const store = useLearningStore.getState();
    store.hydrate();
    store.visit("cases");
    store.complete("cases", true);
    useLearningStore.setState({ progress: emptyProgress(), ready: false });
    store.hydrate();
    expect(useLearningStore.getState().progress).toEqual({ version: 1, completed: ["cases"], lastVisited: "cases" });
    store.complete("cases", false);
    expect(readProgress().progress.completed).toEqual([]);
    store.reset();
    expect(readProgress().progress).toEqual(emptyProgress());
  });
  it("keeps progress usable and reports quota failures", () => {
    useLearningStore.getState().hydrate();
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("Full", "QuotaExceededError"); });
    expect(saveProgress(emptyProgress())).toBe(false);
    useLearningStore.getState().complete("cases", true);
    expect(useLearningStore.getState().progress.completed).toEqual(["cases"]);
    expect(useLearningStore.getState().storageAvailable).toBe(false);
  });
  it("handles a blocked localStorage getter without throwing", () => {
    vi.spyOn(window, "localStorage", "get").mockImplementation(() => { throw new DOMException("Blocked", "SecurityError"); });
    expect(readProgress()).toEqual({ progress: emptyProgress(), storageAvailable: false });
    expect(saveProgress(emptyProgress())).toBe(false);
  });
  it("completion is idempotent and leaves the input unchanged", () => {
    const initial = emptyProgress();
    const completed = setModuleCompleted(initial, "cases", true);
    expect(setModuleCompleted(completed, "cases", true).completed).toEqual(["cases"]);
    expect(initial.completed).toEqual([]);
  });
  it("maps both development and static-export paths without treating review as a lesson", () => {
    expect(moduleForPath("/nihss/")?.id).toBe("nihss");
    expect(moduleForPath("/nihss")?.id).toBe("nihss");
    expect(moduleForPath("/content-review/")).toBeUndefined();
    expect(moduleForPath("/")).toBeUndefined();
  });
});
