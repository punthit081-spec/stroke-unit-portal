import { beforeEach, describe, expect, it, vi } from "vitest";
import { emptyProgress, hasPassed, LEARNING_PROGRESS_KEY, parseProgress, recordResult } from "@/lib/learningProgress";
import { useLearningStore } from "@/stores/learningStore";

describe("ผลการเรียน", () => {
  beforeEach(() => { window.localStorage.clear(); useLearningStore.setState({ progress: emptyProgress(), ready: false, storageAvailable: true }); });

  it("ผ่านเมื่อถูกอย่างน้อย 80%", () => {
    expect(hasPassed({ best: 8, total: 10, attempts: 1 })).toBe(true); expect(hasPassed({ best: 7, total: 10, attempts: 1 })).toBe(false); expect(hasPassed(undefined)).toBe(false);
  });
  it("เก็บคะแนนที่ดีที่สุดและนับจำนวนครั้ง", () => {
    let progress = recordResult(emptyProgress(), "nihss", 13, 15); progress = recordResult(progress, "nihss", 9, 15);
    expect(progress.results.nihss).toEqual({ best: 13, total: 15, attempts: 2 });
    expect(recordResult(progress, "nihss", 5, 10).results.nihss).toEqual({ best: 5, total: 10, attempts: 3 });
  });
  it("ทิ้งข้อมูลเสีย ค่าเกินจริง และรูปแบบเก่าที่กดจบเอง", () => {
    for (const raw of [null, "{", "[]", "3", '{"version":1,"completed":["nihss"]}']) expect(parseProgress(raw)).toEqual(emptyProgress());
    expect(parseProgress(JSON.stringify({ version: 2, lastVisited: "x", results: { nihss: { best: 99, total: 15, attempts: 1 }, brain: { best: 7, total: 8, attempts: 2 }, evil: { best: 1, total: 1, attempts: 1 }, cases: null } })))
      .toEqual({ version: 2, lastVisited: null, results: { brain: { best: 7, total: 8, attempts: 2 } } });
  });
  it("ไม่เขียนทับก่อนโหลดผลเดิม และยังใช้ได้เมื่อเครื่องไม่ให้บันทึก", () => {
    useLearningStore.getState().finish("brain", 8, 8); expect(window.localStorage.getItem(LEARNING_PROGRESS_KEY)).toBeNull();
    useLearningStore.getState().hydrate();
    const blocked = vi.spyOn(window.localStorage, "setItem").mockImplementation(() => { throw new Error("blocked"); });
    useLearningStore.getState().finish("brain", 8, 8); blocked.mockRestore();
    expect(useLearningStore.getState().storageAvailable).toBe(false); expect(hasPassed(useLearningStore.getState().progress.results.brain)).toBe(true);
  });
});
