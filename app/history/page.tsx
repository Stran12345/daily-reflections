import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { AppHeader } from "../app-header";
import { HistoryList } from "./history-list";
import { entryDateFor, getAppTimeZone } from "@/lib/day";
import { getHistory, getLearnedOptions, getPeople } from "@/lib/entries";
import { questionsWith } from "@/lib/learned";
import type { Person } from "@/lib/people";
import type { Question } from "@/lib/questions";
import { parseTag, tagLabel, tagParam, tagQuestions, type Tag } from "@/lib/tags";

// ?tag=time_spent.gym shows only matching days. The filter lives in the URL, so it survives reload.
export default function HistoryPage({ searchParams }: PageProps<"/history">) {
  return (
    <main className="page">
      <AppHeader current="history" />
      <Suspense fallback={<p className="loading">Loading…</p>}>
        {searchParams.then(({ tag }) => (
          <PastDays rawTag={tag} />
        ))}
      </Suspense>
    </main>
  );
}

// Reads the clock and the database, so it runs per request, behind the Suspense boundary.
async function PastDays({ rawTag }: { rawTag: string | string[] | undefined }) {
  await connection();
  const today = entryDateFor(new Date(), getAppTimeZone());
  const questions = questionsWith(await getLearnedOptions()); // tags include learned options
  const tag = parseTag(rawTag, questions);
  const [{ days, hasMore }, people] = await Promise.all([getHistory(null, tag, questions), getPeople()]);
  const param = tag ? tagParam(tag) : null;

  return (
    <>
      <TagFilter tag={tag} param={param} people={people} questions={questions} />
      {days.length === 0 ? (
        <p className="loading">
          {tag
            ? `No days with “${tagLabel(tag, people, questions).label}” yet.`
            : "Nothing here yet. Days you check in on will show up here."}
        </p>
      ) : (
        // key: a new filter starts a fresh list instead of appending to the old one.
        <HistoryList key={param ?? "all"} today={today} tag={param} initialDays={days} initialHasMore={hasMore} />
      )}
    </>
  );
}

// "Filter by tag" opens every tag, grouped by question; tapping one filters, tapping it again
// (or the active chip's ✕) clears it. Plain links: no JavaScript needed.
function TagFilter({
  tag,
  param,
  people,
  questions,
}: {
  tag: Tag | null;
  param: string | null;
  people: Person[];
  questions: Question[];
}) {
  const active = tag ? tagLabel(tag, people, questions) : null;
  const href = (value: string) => (value === param ? "/history" : `/history?tag=${encodeURIComponent(value)}`);
  const groups = [
    {
      title: "Who you saw",
      tags: people.map((person) => ({ value: tagParam({ kind: "person", personId: person.id }), label: person.name })),
    },
    ...tagQuestions(questions).map((question) => ({
      title: question.prompt,
      // Learned options I've hidden aren't offered, like hidden people.
      tags: question.options.filter((option) => !option.hidden).map((option) => ({
        value: tagParam({ kind: "option", questionKey: question.key, optionKey: option.key }),
        label: option.label,
      })),
    })),
  ].filter((group) => group.tags.length > 0);

  return (
    <div className="filter">
      {active && (
        <div className="filter-active">
          <span className="filter-group">{active.group}</span>
          <Link href="/history" className="chip chip-small chip-link" aria-current="true" aria-label={`Clear filter ${active.label}`}>
            {active.label} ✕
          </Link>
        </div>
      )}
      {/* key: remounts closed after picking a tag, so the filtered days are in view. */}
      <details key={param ?? "all"} className="filter-panel">
        <summary className="filter-toggle">{active ? "Change filter" : "Filter by tag"}</summary>
        {groups.map((group) => (
          <div key={group.title} className="filter-section">
            <p className="filter-group">{group.title}</p>
            <div className="chips">
              {group.tags.map((t) => (
                <Link
                  key={t.value}
                  href={href(t.value)}
                  className="chip chip-small chip-link"
                  aria-current={t.value === param ? "true" : undefined}
                >
                  {t.label}
                </Link>
              ))}
            </div>
          </div>
        ))}
      </details>
    </div>
  );
}
