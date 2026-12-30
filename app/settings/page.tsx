import { Suspense } from "react";
import { connection } from "next/server";
import { setLearnedHiddenAction } from "../actions";
import { AppHeader } from "../app-header";
import { logout } from "../login/actions";
import { getLearnedOptions } from "@/lib/entries";
import { QUESTIONS } from "@/lib/questions";

// Settings: hide or show learned chips, and log out.
export default function SettingsPage() {
  return (
    <main className="page">
      <AppHeader current="settings" />
      <section className="settings-section">
        <h2 className="settings-heading">Learned chips</h2>
        <p className="settings-hint">
          Anything you type under “Other” twice becomes a chip. Hiding one takes it off the check-in; days that have it
          keep it.
        </p>
        <Suspense fallback={<p className="loading">Loading…</p>}>
          <LearnedChips />
        </Suspense>
      </section>
      <form action={logout}>
        <button type="submit" className="button settings-logout">
          Log out
        </button>
      </form>
    </main>
  );
}

// Reads the database, so it runs per request, behind the Suspense boundary.
async function LearnedChips() {
  await connection();
  const learned = await getLearnedOptions();
  if (learned.length === 0) return <p className="loading">None yet.</p>;

  return QUESTIONS.filter((q) => learned.some((o) => o.questionKey === q.key)).map((question) => (
    <div key={question.key} className="settings-group">
      <p className="filter-group">{question.prompt}</p>
      <ul className="settings-list">
        {learned
          .filter((o) => o.questionKey === question.key)
          .map((option) => (
            <li key={option.id} className="settings-row" data-hidden={option.hidden || undefined}>
              <span>{option.label}</span>
              <form action={setLearnedHiddenAction.bind(null, option.id, !option.hidden)}>
                <button type="submit" className="link-button" aria-label={`${option.hidden ? "Show" : "Hide"} ${option.label}`}>
                  {option.hidden ? "Show" : "Hide"}
                </button>
              </form>
            </li>
          ))}
      </ul>
    </div>
  ));
}
