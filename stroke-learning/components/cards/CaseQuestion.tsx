"use client";

import { CheckCircle2, XCircle } from "lucide-react";
import type { CaseQuestion as CaseQuestionType } from "@/types/stroke";
import { cn } from "@/lib/utils";

interface CaseQuestionProps {
  question: CaseQuestionType;
  selectedAnswer?: string;
  onAnswer: (answer: string) => void;
}

export function CaseQuestion({ question, selectedAnswer, onAnswer }: CaseQuestionProps) {
  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.035] p-4">
      <h3 className="font-semibold text-white">{question.prompt}</h3>
      <div className="mt-4 grid gap-2">
        {question.options.map((option) => {
          const isAnswered = Boolean(selectedAnswer);
          const isSelected = option === selectedAnswer;
          const isCorrect = isAnswered && option === question.correctAnswer;
          const isIncorrectSelection = isSelected && option !== question.correctAnswer;

          return (
            <button
              key={option}
              type="button"
              onClick={() => onAnswer(option)}
              aria-pressed={isSelected}
              className={cn(
                "focus-ring flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-sm transition",
                isSelected
                  ? "border-med-cyan/[0.45] bg-med-cyan/[0.12] text-white"
                  : "border-white/10 bg-med-night/40 text-slate-300 hover:border-white/20",
                isCorrect && "border-med-mint/50 bg-med-mint/10",
                isIncorrectSelection && "border-med-artery/50 bg-med-artery/10"
              )}
            >
              <span>{option}</span>
              {isCorrect && <CheckCircle2 className="size-4 text-med-mint" aria-hidden />}
              {isIncorrectSelection && <XCircle className="size-4 text-med-artery" aria-hidden />}
            </button>
          );
        })}
      </div>
      {selectedAnswer && (
        <div
          className={cn(
            "mt-4 rounded-xl border p-3 text-sm leading-6 text-slate-200",
            selectedAnswer === question.correctAnswer
              ? "border-med-mint/20 bg-med-mint/[0.08]"
              : "border-med-amber/25 bg-med-amber/[0.08]"
          )}
        >
          <p className="font-semibold text-white">
            {selectedAnswer === question.correctAnswer ? "Correct reasoning" : "Review this answer"}
          </p>
          <p className="mt-1">Correct answer: {question.correctAnswer}</p>
          <p className="mt-2">{question.feedback}</p>
        </div>
      )}
    </section>
  );
}
