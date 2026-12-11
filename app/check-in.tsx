"use client";

import { useEffect, useRef, useState } from "react";
import { addPersonAction, saveAnswerAction } from "./actions";
import { MAX_NAME_LENGTH, type Person } from "@/lib/people";
import {
  answerLabels,
  EMPTY_ANSWER,
  isAnswered,
  isEmptyAnswer,
  MAX_NOTE_LENGTH,
  MAX_OTHER_LENGTH,
  QUESTIONS,
  startingCard,
  toggleOption,
  type Answer,
  type Answers,
  type QuestionKey,
} from "@/lib/questions";

// Save this long after the last change, so quick re-taps and typing become one save.
const SAVE_DELAY_MS = 500;
const SUMMARY = QUESTIONS.length; // the card after the last question

type SaveStatus = "idle" | "saving" | "saved" | "error";

// The nightly check-in: one question per card, then a summary. Every change autosaves.
export function CheckIn({
  entryDate,
  initialAnswers,
  initialPeople,
}: {
  entryDate: string;
  initialAnswers: Answers;
  initialPeople: Person[];
}) {
  const [answers, setAnswers] = useState<Answers>(initialAnswers);
  const [people, setPeople] = useState<Person[]>(initialPeople);
  const [index, setIndex] = useState(() => startingCard(initialAnswers));
  const [direction, setDirection] = useState<"forward" | "back">("forward");
  const save = useAutosave(entryDate, answers);

  function goTo(next: number) {
    setDirection(next < index ? "back" : "forward");
    setIndex(next);
  }

  function change(questionKey: QuestionKey, answer: Answer) {
    setAnswers((current) => ({ ...current, [questionKey]: answer }));
    save.changed(questionKey);
  }

  // "+ someone new": saved straight away (not debounced), so the new chip has a real id.
  async function addPerson(name: string): Promise<Person> {
    const person = await addPersonAction(name);
    setPeople((list) => (list.some((p) => p.id === person.id) ? list : [...list, person]));
    return person;
  }

  const current = index < SUMMARY ? (answers[QUESTIONS[index].key] ?? EMPTY_ANSWER) : undefined;

  return (
    <div className="stepper">
      <SaveIndicator status={save.status} onRetry={save.retry} />
      <nav className="progress" aria-label="Questions">
        {QUESTIONS.map((question, i) => (
          <button
            key={question.key}
            type="button"
            className="progress-dot"
            data-state={i === index ? "current" : isAnswered(answers[question.key]) ? "answered" : "empty"}
            aria-label={`Question ${i + 1}: ${question.prompt}`}
            aria-current={i === index ? "step" : undefined}
            onClick={() => goTo(i)}
          />
        ))}
      </nav>

      <div key={index} className="card" data-direction={direction}>
        {current ? (
          <QuestionCard
            index={index}
            answer={current}
            people={people}
            onChange={(answer) => change(QUESTIONS[index].key, answer)}
            onAddPerson={addPerson}
          />
        ) : (
          <SummaryCard answers={answers} people={people} onEdit={goTo} />
        )}
      </div>

      <div className="stepper-nav">
        <button type="button" className="nav-button" onClick={() => goTo(index - 1)} disabled={index === 0}>
          Back
        </button>
        {current && (
          <button type="button" className="nav-button nav-button-primary" onClick={() => goTo(index + 1)}>
            {isEmptyAnswer(current) ? "Skip" : "Next"}
          </button>
        )}
      </div>
    </div>
  );
}

function QuestionCard({
  index,
  answer,
  people,
  onChange,
  onAddPerson,
}: {
  index: number;
  answer: Answer;
  people: Person[];
  onChange: (answer: Answer) => void;
  onAddPerson: (name: string) => Promise<Person>;
}) {
  const question = QUESTIONS[index];
  // The card remounts on every move, so these start from what's saved.
  const [otherOpen, setOtherOpen] = useState(answer.other !== "");
  const [noteOpen, setNoteOpen] = useState(answer.note !== "");

  function tapOption(optionKey: string) {
    const selected = toggleOption(answer.selected, optionKey, question.multi);
    const next: Answer = { ...answer, selected };
    // "nobody really" and people clear each other.
    if (question.key === "who" && selected.includes("nobody")) next.people = [];
    // The highlight person only goes with "a person".
    if (question.key === "highlight" && !selected.includes("person")) next.people = [];
    // Single choice: picking an option replaces "Other".
    if (!question.multi && selected.length > 0) {
      setOtherOpen(false);
      next.other = "";
    }
    onChange(next);
  }

  function tapOther() {
    if (otherOpen) {
      // Tapping a picked chip clears it, "Other" included.
      setOtherOpen(false);
      onChange({ ...answer, other: "" });
    } else {
      setOtherOpen(true);
      // Single choice: "Other" replaces the picked option (and any highlight person).
      if (!question.multi && answer.selected.length > 0) onChange({ ...answer, selected: [], people: [] });
    }
  }

  // "who": any number of people. Highlight: one person, tap again to clear.
  function tapPerson(personId: string) {
    if (question.key === "who") {
      const picked = answer.people.includes(personId)
        ? answer.people.filter((id) => id !== personId)
        : [...answer.people, personId];
      onChange({ ...answer, people: picked, selected: answer.selected.filter((key) => key !== "nobody") });
    } else {
      onChange({ ...answer, people: answer.people[0] === personId ? [] : [personId] });
    }
  }

  async function addAndPick(name: string) {
    const person = await onAddPerson(name);
    if (!answer.people.includes(person.id)) tapPerson(person.id);
  }

  const showHighlightPeople = question.key === "highlight" && answer.selected.includes("person");

  return (
    <section className="question">
      <p className="card-count">
        {index + 1} of {QUESTIONS.length}
      </p>
      <h2 className="question-prompt">{question.prompt}</h2>
      {question.multi && <p className="question-hint">pick any</p>}
      <div className="chips">
        {question.key === "who" &&
          people.map((person) => (
            <button
              key={person.id}
              type="button"
              className="chip"
              aria-pressed={answer.people.includes(person.id)}
              onClick={() => tapPerson(person.id)}
            >
              {person.name}
            </button>
          ))}
        {question.options.map((option) => (
          <button
            key={option.key}
            type="button"
            className="chip"
            aria-pressed={answer.selected.includes(option.key)}
            onClick={() => tapOption(option.key)}
          >
            {option.label}
          </button>
        ))}
        {question.hasOther && (
          <button type="button" className="chip" aria-pressed={otherOpen} onClick={tapOther}>
            Other
          </button>
        )}
        {question.key === "who" && <AddPerson onAdd={addAndPick} />}
      </div>

      {showHighlightPeople && (
        <div className="sub-question">
          <p className="question-hint">Who was it? (optional)</p>
          <div className="chips">
            {people.map((person) => (
              <button
                key={person.id}
                type="button"
                className="chip chip-small"
                aria-pressed={answer.people.includes(person.id)}
                onClick={() => tapPerson(person.id)}
              >
                {person.name}
              </button>
            ))}
            <AddPerson onAdd={addAndPick} small />
          </div>
        </div>
      )}

      {otherOpen && (
        <input
          className="input"
          aria-label={`${question.prompt}: other`}
          placeholder="Type it"
          value={answer.other}
          maxLength={MAX_OTHER_LENGTH}
          autoFocus
          enterKeyHint="done"
          onChange={(e) => onChange({ ...answer, other: e.target.value })}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        />
      )}

      {noteOpen ? (
        <textarea
          className="input textarea"
          aria-label={`Note for ${question.prompt}`}
          placeholder="Add a note"
          value={answer.note}
          maxLength={MAX_NOTE_LENGTH}
          rows={3}
          autoFocus={answer.note === ""}
          onChange={(e) => onChange({ ...answer, note: e.target.value })}
        />
      ) : (
        isAnswered(answer) && (
          <button type="button" className="add-note" onClick={() => setNoteOpen(true)}>
            + add a note
          </button>
        )
      )}
    </section>
  );
}

// "+ someone new" chip: turns into a name box with an Add button.
function AddPerson({ onAdd, small = false }: { onAdd: (name: string) => Promise<void>; small?: boolean }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit() {
    if (!name.trim() || busy) return;
    setBusy(true);
    setError("");
    try {
      await onAdd(name);
      setName("");
      setOpen(false);
    } catch {
      setError("Couldn't add. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button type="button" className={small ? "chip chip-small chip-add" : "chip chip-add"} onClick={() => setOpen(true)}>
        + someone new
      </button>
    );
  }
  return (
    <div className="add-person">
      <input
        className="input"
        aria-label="New person's name"
        placeholder="Name"
        value={name}
        maxLength={MAX_NAME_LENGTH}
        autoFocus
        autoCapitalize="words"
        enterKeyHint="done"
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") submit();
          if (e.key === "Escape") setOpen(false);
        }}
      />
      <button type="button" className="add-person-button" onClick={submit} disabled={busy || !name.trim()}>
        {busy ? "…" : "Add"}
      </button>
      <button type="button" className="add-person-cancel" onClick={() => setOpen(false)} aria-label="Cancel">
        ✕
      </button>
      {error && <p className="error add-person-error">{error}</p>}
    </div>
  );
}

function SummaryCard({
  answers,
  people,
  onEdit,
}: {
  answers: Answers;
  people: Person[];
  onEdit: (index: number) => void;
}) {
  return (
    <section className="summary">
      <h2 className="question-prompt">That&apos;s today</h2>
      <p className="question-hint">Tap anything to change it.</p>
      <ul className="summary-list">
        {QUESTIONS.map((question, i) => {
          const answer = answers[question.key] ?? EMPTY_ANSWER;
          const labels = answerLabels(question, answer, people);
          const note = answer.note.trim();
          return (
            <li key={question.key}>
              <button type="button" className="summary-row" onClick={() => onEdit(i)}>
                <span className="summary-prompt">{question.prompt}</span>
                <span className={labels.length ? "summary-answer" : "summary-answer summary-empty"}>
                  {labels.length ? labels.join(", ") : "skipped"}
                </span>
                {note && <span className="summary-note">{note}</span>}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// Saves changed questions SAVE_DELAY_MS after the last tap, one save at a time and in order.
// Unsaved changes are sent straight away when the app is closed or switched away from.
function useAutosave(entryDate: string, answers: Answers) {
  const [status, setStatus] = useState<SaveStatus>("idle");
  const latest = useRef(answers);
  const dirty = useRef(new Set<QuestionKey>());
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const queue = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    latest.current = answers;
  }, [answers]);

  function flush() {
    clearTimeout(timer.current);
    if (dirty.current.size === 0) return;
    const keys = [...dirty.current];
    dirty.current.clear();
    setStatus("saving");

    queue.current = queue.current.then(async () => {
      try {
        for (const key of keys) {
          await saveAnswerAction(entryDate, key, latest.current[key] ?? EMPTY_ANSWER);
        }
        if (dirty.current.size === 0) setStatus("saved");
      } catch {
        keys.forEach((key) => dirty.current.add(key)); // keep them for the retry
        setStatus("error");
      }
    });
  }

  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") flush();
    };
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      clearTimeout(timer.current);
    };
    // flush only reads refs, so the listener never goes stale.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    status,
    changed(key: QuestionKey) {
      dirty.current.add(key);
      clearTimeout(timer.current);
      timer.current = setTimeout(flush, SAVE_DELAY_MS);
    },
    retry: flush,
  };
}

function SaveIndicator({ status, onRetry }: { status: SaveStatus; onRetry: () => void }) {
  if (status === "error") {
    return (
      <button type="button" className="save-status save-status-error" onClick={onRetry}>
        Couldn&apos;t save. Tap to retry.
      </button>
    );
  }
  return (
    <p className="save-status" aria-live="polite">
      {status === "saving" ? "Saving…" : status === "saved" ? "Saved" : " "}
    </p>
  );
}
