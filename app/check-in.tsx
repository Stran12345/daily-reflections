"use client";

import { useEffect, useRef, useState } from "react";
import { answerLabels, QUESTIONS, toggleOption, type QuestionKey } from "@/lib/questions";

type Answers = Partial<Record<QuestionKey, string[]>>;

// After a single-choice tap, wait this long before moving on, so the highlight is seen.
const ADVANCE_DELAY_MS = 350;
const SUMMARY = QUESTIONS.length; // the card after the last question

// The nightly check-in: one question per card, then a summary.
// Step 7: tapping only, nothing is saved yet (step 8).
export function CheckIn() {
  const [answers, setAnswers] = useState<Answers>({});
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState<"forward" | "back">("forward");
  const advanceTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(advanceTimer.current), []);

  function goTo(next: number) {
    clearTimeout(advanceTimer.current);
    setDirection(next < index ? "back" : "forward");
    setIndex(next);
  }

  function tap(questionIndex: number, optionKey: string) {
    const question = QUESTIONS[questionIndex];
    const current = answers[question.key] ?? [];
    const updated = toggleOption(current, optionKey, question.multi);
    setAnswers({ ...answers, [question.key]: updated });

    clearTimeout(advanceTimer.current);
    // Single choice picked (not cleared): move on by itself.
    if (!question.multi && updated.length > 0) {
      advanceTimer.current = setTimeout(() => {
        setDirection("forward");
        setIndex(questionIndex + 1);
      }, ADVANCE_DELAY_MS);
    }
  }

  return (
    <div className="stepper">
      <nav className="progress" aria-label="Questions">
        {QUESTIONS.map((question, i) => (
          <button
            key={question.key}
            type="button"
            className="progress-dot"
            data-state={i === index ? "current" : (answers[question.key]?.length ?? 0) > 0 ? "answered" : "empty"}
            aria-label={`Question ${i + 1}: ${question.prompt}`}
            aria-current={i === index ? "step" : undefined}
            onClick={() => goTo(i)}
          />
        ))}
      </nav>

      <div key={index} className="card" data-direction={direction}>
        {index < SUMMARY ? (
          <QuestionCard
            index={index}
            selected={answers[QUESTIONS[index].key] ?? []}
            onTap={(optionKey) => tap(index, optionKey)}
          />
        ) : (
          <SummaryCard answers={answers} onEdit={goTo} />
        )}
      </div>

      <div className="stepper-nav">
        <button type="button" className="nav-button" onClick={() => goTo(index - 1)} disabled={index === 0}>
          Back
        </button>
        {index < SUMMARY && (
          <button type="button" className="nav-button nav-button-primary" onClick={() => goTo(index + 1)}>
            {(answers[QUESTIONS[index].key]?.length ?? 0) > 0 ? "Next" : "Skip"}
          </button>
        )}
      </div>
    </div>
  );
}

function QuestionCard({
  index,
  selected,
  onTap,
}: {
  index: number;
  selected: string[];
  onTap: (optionKey: string) => void;
}) {
  const question = QUESTIONS[index];
  return (
    <section className="question">
      <p className="card-count">
        {index + 1} of {QUESTIONS.length}
      </p>
      <h2 className="question-prompt">{question.prompt}</h2>
      {question.multi && <p className="question-hint">pick any</p>}
      <div className="chips">
        {question.options.map((option) => (
          <button
            key={option.key}
            type="button"
            className="chip"
            aria-pressed={selected.includes(option.key)}
            onClick={() => onTap(option.key)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </section>
  );
}

function SummaryCard({ answers, onEdit }: { answers: Answers; onEdit: (index: number) => void }) {
  return (
    <section className="summary">
      <h2 className="question-prompt">That&apos;s today</h2>
      <p className="question-hint">Tap anything to change it.</p>
      <ul className="summary-list">
        {QUESTIONS.map((question, i) => {
          const labels = answerLabels(question, answers[question.key] ?? []);
          return (
            <li key={question.key}>
              <button type="button" className="summary-row" onClick={() => onEdit(i)}>
                <span className="summary-prompt">{question.prompt}</span>
                <span className={labels.length ? "summary-answer" : "summary-answer summary-empty"}>
                  {labels.length ? labels.join(", ") : "skipped"}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
