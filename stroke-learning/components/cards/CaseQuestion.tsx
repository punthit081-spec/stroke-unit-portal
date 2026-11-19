"use client";

import Link from "next/link";
import { CheckCircle2, XCircle } from "lucide-react";
import type { CaseQuestion as CaseQuestionType } from "@/types/stroke";
import { cn } from "@/lib/utils";

interface CaseQuestionProps {
  question: CaseQuestionType;
  review?: { href: string; label: string };
  selectedAnswer?: string;
  onAnswer: (answer: string) => void;
}

export function CaseQuestion({ question, selectedAnswer, onAnswer, review }: CaseQuestionProps) {
  return (
    <section className="rounded-2xl border border-ui-border bg-ui-muted p-4">
      <h3 className="font-semibold text-ui-heading">{question.prompt}</h3>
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
                  ? "border-ui-brand/[0.45] bg-ui-brand/[0.12] text-ui-heading"
                  : "border-ui-border bg-ui-surface text-ui-text hover:border-ui-border",
                isCorrect && "border-med-mint/50 bg-med-mint/10",
                isIncorrectSelection && "border-med-artery/50 bg-med-artery/10"
              )}
            >
              <span>{option}</span>
              {isCorrect && <CheckCircle2 className="size-4 text-emerald-700" aria-hidden />}
              {isIncorrectSelection && <XCircle className="size-4 text-rose-700" aria-hidden />}
            </button>
          );
        })}
      </div>
      {selectedAnswer && (
        <div
          className={cn(
            "mt-4 rounded-xl border p-3 text-sm leading-6 text-ui-text",
            selectedAnswer === question.correctAnswer
              ? "border-med-mint/20 bg-med-mint/[0.08]"
              : "border-med-amber/25 bg-med-amber/[0.08]"
          )}
        >
          <p className="font-semibold text-ui-heading">
            {selectedAnswer === question.correctAnswer ? "Correct reasoning" : "Review this answer"}
          </p>
          <p className="mt-1">Correct answer: {question.correctAnswer}</p>
          <p className="mt-2">{question.feedback}</p>
          {selectedAnswer !== question.correctAnswer && review && (
            <Link href={review.href} target="_blank" rel="noopener noreferrer"
              className="focus-ring mt-3 inline-block rounded font-semibold text-ui-brand underline">
              ทบทวน{review.label} (เปิดแท็บใหม่)
            </Link>
          )}
        </div>
      )}
    </section>
  );
}
