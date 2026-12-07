"use client";

import { useState } from "react";
import { QUESTIONS, toggleOption, type QuestionKey } from "@/lib/questions";

type Answers = Partial<Record<QuestionKey, string[]>>;

// The nightly check-in. Step 7: tapping only, nothing is saved yet (step 8).
export function CheckIn() {
  const [answers, setAnswers] = useState<Answers>({});

  return (
    <div className="questions">
      {QUESTIONS.map((question) => {
        const selected = answers[question.key] ?? [];
        return (
          <section key={question.key} className="question">
            <h2 className="question-prompt">
              {question.prompt}
              {question.multi && <span className="question-hint"> · pick any</span>}
            </h2>
            <div className="chips">
              {question.options.map((option) => {
                const isSelected = selected.includes(option.key);
                return (
                  <button
                    key={option.key}
                    type="button"
                    className="chip"
                    aria-pressed={isSelected}
                    onClick={() =>
                      setAnswers((current) => ({
                        ...current,
                        [question.key]: toggleOption(current[question.key] ?? [], option.key, question.multi),
                      }))
                    }
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
