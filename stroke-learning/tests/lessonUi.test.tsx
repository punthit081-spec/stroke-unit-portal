import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CasesLesson } from "@/components/lesson/CasesLesson";
import { NihssLesson } from "@/components/lesson/NihssLesson";
import { Quiz } from "@/components/lesson/Quiz";
import { treatmentQuestions } from "@/data/care";
import { strokeCases } from "@/data/cases";
import { nihssItems, practicePatient } from "@/data/nihss";
import { emptyProgress } from "@/lib/learningProgress";
import { useLearningStore } from "@/stores/learningStore";

vi.mock("@/components/atlas/LazyStage", () => ({ LazyStage: () => null }));
const click = (name: string | RegExp) => fireEvent.click(screen.getAllByRole("button", { name })[0]);
const results = () => useLearningStore.getState().progress.results;
beforeEach(() => { window.localStorage.clear(); Element.prototype.scrollIntoView = () => {}; useLearningStore.setState({ progress: emptyProgress(), ready: true }); });
afterEach(cleanup);

describe("แบบฝึก", () => {
  it("นับเฉพาะข้อที่ตอบถูก และบันทึกเมื่อทำครบเท่านั้น", () => {
    render(<Quiz lesson="after-treatment" questions={treatmentQuestions} />);
    treatmentQuestions.forEach((question, i) => {
      expect(results()["after-treatment"]).toBeUndefined();
      click(question.options[i === 0 ? (question.answer + 1) % 4 : question.answer]);
      expect(screen.getByText(question.explain)).toBeInTheDocument();
      click(i + 1 === treatmentQuestions.length ? "ดูผล" : "ข้อต่อไป");
    });
    expect(results()["after-treatment"]).toEqual({ best: treatmentQuestions.length - 1, total: treatmentQuestions.length, attempts: 1 });
  });
  it("NIHSS ให้คะแนนครบ 15 ข้อแล้วแสดงผลรวม", () => {
    render(<NihssLesson />);
    practicePatient.steps.forEach((step, i) => {
      const score = nihssItems.find((item) => item.code === step.code)?.scores.find((entry) => entry.value === step.answer);
      click(`${score?.value} · ${score?.meaning}`); click(i === 14 ? "ดูผลรวม" : "ข้อต่อไป");
    });
    expect(results().nihss).toEqual({ best: 15, total: 15, attempts: 1 }); expect(screen.getByText("20")).toBeInTheDocument();
  });
  it("เคสนับคะแนนครั้งแรก และผ่านได้เมื่อจบครบทุกเคส", () => {
    render(<CasesLesson />);
    strokeCases.forEach((item, c) => {
      click(new RegExp(item.title));
      item.steps.forEach((step, i) => {
        if (c === 0 && i === 0) { click(step.choices[0].text); expect(screen.getByText("ลองใหม่")).toBeInTheDocument(); }
        click(new RegExp(step.choices[step.answer].text.slice(0, 30).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))); click(i + 1 === item.steps.length ? "จบเคส" : "เวลาผ่านไป");
      });
    });
    expect(results().cases).toEqual({ best: 9, total: 10, attempts: 1 });
  });
});
