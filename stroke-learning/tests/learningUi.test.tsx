import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { LearningPath } from "@/components/learning/LearningPath";
import { ModuleLearningPanel } from "@/components/learning/ModuleLearningPanel";
import { emptyProgress, readProgress } from "@/lib/learningProgress";
import { useLearningStore } from "@/stores/learningStore";

vi.mock("next/navigation", () => ({ usePathname: () => "/territories/" }));
beforeEach(() => {
  localStorage.clear();
  useLearningStore.setState({ progress: emptyProgress(), ready: true, storageAvailable: true });
});
afterEach(cleanup);

describe("learner journey", () => {
  it("records a lesson, updates home progress, resumes the next lesson and supports undo", () => {
    render(<><LearningPath /><ModuleLearningPanel /></>);
    fireEvent.click(screen.getByRole("button", { name: "บันทึกว่าเรียนจบ" }));
    expect(screen.getByText("เรียนจบแล้ว 1 จาก 5 บท")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "เรียนต่อ" })).toHaveAttribute("href", "/simulator");
    expect(readProgress().progress.completed).toEqual(["territories"]);
    fireEvent.click(screen.getByRole("button", { name: "ยกเลิกสถานะเรียนจบ" }));
    expect(screen.getByText("เรียนจบแล้ว 0 จาก 5 บท")).toBeInTheDocument();
  });
  it("requires a separate confirmation to reset and lets the learner cancel", () => {
    useLearningStore.getState().complete("nihss", true);
    render(<LearningPath />);
    fireEvent.click(screen.getByRole("button", { name: "ล้างความคืบหน้า" }));
    fireEvent.click(screen.getByRole("button", { name: "ยกเลิก" }));
    expect(readProgress().progress.completed).toEqual(["nihss"]);
    fireEvent.click(screen.getByRole("button", { name: "ล้างความคืบหน้า" }));
    fireEvent.click(screen.getByRole("button", { name: "ยืนยันล้างข้อมูล" }));
    expect(readProgress().progress).toEqual(emptyProgress());
    expect(screen.getByRole("link", { name: "เริ่มเรียน" })).toHaveAttribute("href", "/territories");
  });
});
