"use client";

import { useEffect, useRef, useState } from "react";
import { addPersonAction, removePhotoAction, saveAnswerAction, saveLineAction, savePhotoAction } from "./actions";
import { MAX_NAME_LENGTH, type Person } from "@/lib/people";
import { fitWithin, MAX_PHOTO_SIDE } from "@/lib/photos";
import {
  answerLabels,
  checkInCards,
  EMPTY_ANSWER,
  isAnswered,
  isCardFilled,
  isEmptyAnswer,
  isLineKey,
  LINES,
  MAX_LINE_LENGTH,
  MAX_NOTE_LENGTH,
  MAX_OTHER_LENGTH,
  QUESTIONS,
  startingCard,
  toggleOption,
  type Answer,
  type Answers,
  type Card,
  type LineKey,
  type Lines,
  type QuestionKey,
} from "@/lib/questions";

// Save this long after the last change, so quick re-taps and typing become one save.
const SAVE_DELAY_MS = 500;

type SaveStatus = "idle" | "saving" | "saved" | "error";
const PHOTO_PROMPT = "A photo from today?";

// The nightly check-in: one question per card, then the photo and free-text lines, then a
// summary. Every change autosaves.
export function CheckIn({
  entryDate,
  sunday,
  initialAnswers,
  initialLines,
  initialPhotoUrl,
  initialPeople,
}: {
  entryDate: string;
  sunday: boolean;
  initialAnswers: Answers;
  initialLines: Lines;
  initialPhotoUrl: string | null;
  initialPeople: Person[];
}) {
  const cards = checkInCards(sunday);
  const [answers, setAnswers] = useState<Answers>(initialAnswers);
  const [lines, setLines] = useState<Lines>(initialLines);
  const [people, setPeople] = useState<Person[]>(initialPeople);
  const photo = usePhoto(entryDate, initialPhotoUrl);
  const [index, setIndex] = useState(() =>
    startingCard(cards, { answers: initialAnswers, lines: initialLines, hasPhoto: initialPhotoUrl !== null }),
  );
  const [direction, setDirection] = useState<"forward" | "back">("forward");
  const save = useAutosave(entryDate, answers, lines);

  function goTo(next: number) {
    setDirection(next < index ? "back" : "forward");
    setIndex(next);
  }

  function change(questionKey: QuestionKey, answer: Answer) {
    setAnswers((current) => ({ ...current, [questionKey]: answer }));
    save.changed(questionKey);
  }

  function changeLine(key: LineKey, text: string) {
    setLines((current) => ({ ...current, [key]: text }));
    save.changed(key);
  }

  // "+ someone new": saved straight away (not debounced), so the new chip has a real id.
  async function addPerson(name: string): Promise<Person> {
    const person = await addPersonAction(name);
    setPeople((list) => (list.some((p) => p.id === person.id) ? list : [...list, person]));
    return person;
  }

  const card: Card | undefined = cards[index]; // undefined: the summary
  const day = { answers, lines, hasPhoto: photo.url !== null };
  const isEmpty =
    !card || (card === "photo" || isLineKey(card) ? !isCardFilled(card, day) : isEmptyAnswer(answers[card] ?? EMPTY_ANSWER));

  return (
    <div className="stepper">
      <SaveIndicator status={save.status} onRetry={save.retry} />
      <nav className="progress" aria-label="Questions">
        {cards.map((c, i) => (
          <button
            key={c}
            type="button"
            className="progress-dot"
            data-state={i === index ? "current" : isCardFilled(c, day) ? "answered" : "empty"}
            aria-label={`Card ${i + 1}: ${promptFor(c)}`}
            aria-current={i === index ? "step" : undefined}
            onClick={() => goTo(i)}
          />
        ))}
      </nav>

      <div key={index} className="card" data-direction={direction}>
        {!card ? (
          <SummaryCard
            cards={cards}
            answers={answers}
            lines={lines}
            photoUrl={photo.url}
            people={people}
            onEdit={goTo}
          />
        ) : card === "photo" ? (
          <PhotoCard count={`${index + 1} of ${cards.length}`} photo={photo} />
        ) : isLineKey(card) ? (
          <LineCard
            lineKey={card}
            count={`${index + 1} of ${cards.length}`}
            text={lines[card]}
            onChange={(text) => changeLine(card, text)}
          />
        ) : (
          <QuestionCard
            questionKey={card}
            count={`${index + 1} of ${cards.length}`}
            answer={answers[card] ?? EMPTY_ANSWER}
            people={people}
            onChange={(answer) => change(card, answer)}
            onAddPerson={addPerson}
          />
        )}
      </div>

      <div className="stepper-nav">
        <button type="button" className="nav-button" onClick={() => goTo(index - 1)} disabled={index === 0}>
          Back
        </button>
        {card && (
          <button type="button" className="nav-button nav-button-primary" onClick={() => goTo(index + 1)}>
            {isEmpty ? "Skip" : "Next"}
          </button>
        )}
      </div>
    </div>
  );
}

function promptFor(card: Card): string {
  if (card === "photo") return PHOTO_PROMPT;
  return isLineKey(card) ? LINES[card].prompt : QUESTIONS.find((q) => q.key === card)!.prompt;
}

function QuestionCard({
  questionKey,
  count,
  answer,
  people,
  onChange,
  onAddPerson,
}: {
  questionKey: QuestionKey;
  count: string;
  answer: Answer;
  people: Person[];
  onChange: (answer: Answer) => void;
  onAddPerson: (name: string) => Promise<Person>;
}) {
  const question = QUESTIONS.find((q) => q.key === questionKey)!;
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
      <p className="card-count">{count}</p>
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

// "Anything specific?" and the Sunday week sentence: one open line of text, nothing required.
function LineCard({
  lineKey,
  count,
  text,
  onChange,
}: {
  lineKey: LineKey;
  count: string;
  text: string;
  onChange: (text: string) => void;
}) {
  const { prompt, placeholder } = LINES[lineKey];
  return (
    <section className="question">
      <p className="card-count">{count}</p>
      <h2 className="question-prompt">{prompt}</h2>
      <textarea
        className="input textarea"
        aria-label={prompt}
        placeholder={placeholder}
        value={text}
        maxLength={MAX_LINE_LENGTH}
        rows={3}
        enterKeyHint="done"
        onChange={(e) => onChange(e.target.value.replace(/[\r\n]+/g, " "))}
        onKeyDown={(e) => {
          // One line: Enter closes the keyboard instead of adding a new line.
          if (e.key === "Enter") {
            e.preventDefault();
            e.currentTarget.blur();
          }
        }}
      />
    </section>
  );
}

// The day's photo. Uploads and removals happen straight away (not debounced) and live here,
// above the cards, so moving to another card mid-upload doesn't lose them.
function usePhoto(entryDate: string, initialUrl: string | null) {
  const [url, setUrl] = useState(initialUrl);
  const [pending, setPending] = useState<string | null>(null); // preview while uploading
  const [busy, setBusy] = useState<"" | "uploading" | "removing">("");
  const [error, setError] = useState("");

  async function upload(file: File) {
    setBusy("uploading");
    setError("");
    let preview: string | null = null;
    try {
      const jpeg = await resizePhoto(file);
      preview = URL.createObjectURL(jpeg);
      setPending(preview);
      const form = new FormData();
      form.append("photo", jpeg, "photo.jpg");
      await savePhotoAction(entryDate, form);
      if (url?.startsWith("blob:")) URL.revokeObjectURL(url);
      setUrl(preview); // already on screen, so no reload
    } catch {
      if (preview) URL.revokeObjectURL(preview);
      setError("Couldn't upload the photo. Try again.");
    } finally {
      setPending(null);
      setBusy("");
    }
  }

  async function remove() {
    if (!window.confirm("Remove today's photo?")) return;
    setBusy("removing");
    setError("");
    try {
      await removePhotoAction(entryDate);
      if (url?.startsWith("blob:")) URL.revokeObjectURL(url);
      setUrl(null);
    } catch {
      setError("Couldn't remove the photo. Try again.");
    } finally {
      setBusy("");
    }
  }

  return { url, shown: pending ?? url, busy, error, upload, remove };
}

// Shrinks a photo to MAX_PHOTO_SIDE on its longest side and re-encodes it as JPEG, so uploads
// are a few hundred KB even on mobile data. The browser applies the photo's rotation when it
// decodes it, so the result is the right way up.
async function resizePhoto(file: File): Promise<Blob> {
  const source = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = source;
    await image.decode();
    const { width, height } = fitWithin(image.naturalWidth, image.naturalHeight, MAX_PHOTO_SIDE);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    canvas.getContext("2d")!.drawImage(image, 0, 0, width, height);
    return await new Promise((resolve, reject) =>
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Couldn't encode"))), "image/jpeg", 0.85),
    );
  } finally {
    URL.revokeObjectURL(source);
  }
}

function PhotoCard({ count, photo }: { count: string; photo: ReturnType<typeof usePhoto> }) {
  const input = useRef<HTMLInputElement>(null);
  const pick = () => input.current?.click();

  return (
    <section className="question">
      <p className="card-count">{count}</p>
      <h2 className="question-prompt">{PHOTO_PROMPT}</h2>
      {/* On a phone this offers the camera or the photo library. */}
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = ""; // so picking the same photo again still counts
          if (file) photo.upload(file);
        }}
      />
      {photo.shown ? (
        <>
          <div className="photo-frame" data-busy={photo.busy !== "" || undefined}>
            {/* eslint-disable-next-line @next/next/no-img-element -- a signed URL or local preview */}
            <img className="photo" src={photo.shown} alt="Today's photo" />
            {photo.busy && <p className="photo-busy">{photo.busy === "uploading" ? "Uploading…" : "Removing…"}</p>}
          </div>
          <div className="photo-actions">
            <button type="button" className="chip chip-small" onClick={pick} disabled={photo.busy !== ""}>
              Replace
            </button>
            <button type="button" className="chip chip-small" onClick={photo.remove} disabled={photo.busy !== ""}>
              Remove
            </button>
          </div>
        </>
      ) : (
        <button type="button" className="photo-add" onClick={pick} disabled={photo.busy !== ""}>
          {photo.busy === "uploading" ? "Getting it ready…" : "+ Add a photo"}
        </button>
      )}
      {photo.error && <p className="error">{photo.error}</p>}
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
  cards,
  answers,
  lines,
  photoUrl,
  people,
  onEdit,
}: {
  cards: Card[];
  answers: Answers;
  lines: Lines;
  photoUrl: string | null;
  people: Person[];
  onEdit: (index: number) => void;
}) {
  return (
    <section className="summary">
      <h2 className="question-prompt">That&apos;s today</h2>
      <p className="question-hint">Tap anything to change it.</p>
      <ul className="summary-list">
        {cards.map((card, i) => {
          if (card === "photo") {
            return (
              <li key={card}>
                <button type="button" className="summary-row" onClick={() => onEdit(i)}>
                  <span className="summary-prompt">Photo</span>
                  {photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- a signed URL or local preview
                    <img className="summary-photo" src={photoUrl} alt="Today's photo" />
                  ) : (
                    <span className="summary-answer summary-empty">skipped</span>
                  )}
                </button>
              </li>
            );
          }
          let shown: string;
          let note = "";
          if (isLineKey(card)) {
            shown = lines[card].trim();
          } else {
            const question = QUESTIONS.find((q) => q.key === card)!;
            const answer = answers[card] ?? EMPTY_ANSWER;
            shown = answerLabels(question, answer, people).join(", ");
            note = answer.note.trim();
          }
          return (
            <li key={card}>
              <button type="button" className="summary-row" onClick={() => onEdit(i)}>
                <span className="summary-prompt">{promptFor(card)}</span>
                <span className={shown ? "summary-answer" : "summary-answer summary-empty"}>{shown || "skipped"}</span>
                {note && <span className="summary-note">{note}</span>}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// Saves changed cards SAVE_DELAY_MS after the last tap or keystroke, one save at a time and in
// order. Unsaved changes are sent straight away when the app is closed or switched away from.
function useAutosave(entryDate: string, answers: Answers, lines: Lines) {
  const [status, setStatus] = useState<SaveStatus>("idle");
  const latest = useRef({ answers, lines });
  const dirty = useRef(new Set<QuestionKey | LineKey>()); // the photo saves on its own
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const queue = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    latest.current = { answers, lines };
  }, [answers, lines]);

  function flush() {
    clearTimeout(timer.current);
    if (dirty.current.size === 0) return;
    const keys = [...dirty.current];
    dirty.current.clear();
    setStatus("saving");

    queue.current = queue.current.then(async () => {
      try {
        for (const key of keys) {
          if (isLineKey(key)) await saveLineAction(entryDate, key, latest.current.lines[key]);
          else await saveAnswerAction(entryDate, key, latest.current.answers[key] ?? EMPTY_ANSWER);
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
    changed(key: QuestionKey | LineKey) {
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
