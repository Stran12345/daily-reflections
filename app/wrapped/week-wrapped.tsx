import Link from "next/link";
import { notFound } from "next/navigation";
import { EnergyChart, TimeSpentChart } from "./charts";
import { getDays, getPeople, photoUrls } from "@/lib/entries";
import { addDays, datesIn, rangeLabel, weekdayShort, weekOf } from "@/lib/stats/range";
import { wrapped } from "@/lib/stats/wrapped";

// Day types as emoji in the strip: shapes, not colours, so they're told apart at a glance by
// everyone. The word sits under each one too.
const DAY_TYPE_EMOJI: Record<string, string> = {
  chill: "😌",
  grindy: "😤",
  fun: "🎉",
  stressful: "😫",
  meh: "😐",
  other: "✏️",
};

// One week's Wrapped. The current week shows the days so far; later days are left blank.
export async function WeekWrapped({ date, today }: { date: string; today: string }) {
  const range = weekOf(date);
  if (range.start > today) notFound();

  const days = await getDays(range);
  const personIds = days.flatMap((d) => [...(d.answers.who?.people ?? []), ...(d.answers.highlight?.people ?? [])]);
  const people = await getPeople(personIds);
  const week = wrapped(days, range, people);
  const photos = await photoUrls(week.photos.map((p) => p.photoPath));

  const isCurrent = range.end >= today;
  const previous = `/wrapped/week/${addDays(range.start, -7)}`;
  const nextStart = addDays(range.start, 7);
  const next = nextStart > today ? null : addDays(nextStart, 6) >= today ? "/wrapped" : `/wrapped/week/${nextStart}`;
  const hasDayTypes = week.dayTypes.some((c) => c.dayType !== null);
  const hasEnergy = week.energy.some((p) => p.energy !== null);
  const dates = datesIn(range);

  return (
    <>
      <nav className="wrapped-nav" aria-label="Weeks">
        <Link href={previous} className="wrapped-arrow" aria-label="Previous week">
          ←
        </Link>
        <div className="wrapped-title">
          <h1>{rangeLabel(range)}</h1>
          {isCurrent && <p>This week so far</p>}
        </div>
        {next ? (
          <Link href={next} className="wrapped-arrow" aria-label="Next week">
            →
          </Link>
        ) : (
          <span className="wrapped-arrow" aria-hidden="true" />
        )}
      </nav>

      {week.dayCount === 0 && <p className="loading">Nothing here for this week.</p>}

      {week.weekSentences.length > 0 && (
        <Section title="In one sentence">
          {week.weekSentences.map((s) => (
            <blockquote key={s.date} className="wrapped-quote">
              {s.text}
            </blockquote>
          ))}
        </Section>
      )}

      {week.songs.length > 0 && (
        <Section title="Songs of my days">
          <ul className="wrapped-list">
            {week.songs.map(({ date: d, song }) => (
              <li key={d} className="wrapped-song">
                {/* eslint-disable-next-line @next/next/no-img-element -- album art from Spotify */}
                {song.imageUrl ? <img className="song-cover" src={song.imageUrl} alt="" /> : <span className="song-cover" />}
                <span className="song-text">
                  <span className="song-title">{song.title}</span>
                  <span className="song-artist">{song.artist}</span>
                </span>
                <span className="wrapped-day">{weekdayShort(d)}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {week.photos.length > 0 && (
        <Section title="Photo reel">
          <div className="wrapped-reel">
            {week.photos.map(({ date: d, photoPath }) => (
              <figure key={d}>
                {/* eslint-disable-next-line @next/next/no-img-element -- a signed URL from the private bucket */}
                <img src={photos.get(photoPath)} alt={`Photo from ${weekdayShort(d)}`} loading="lazy" />
                <figcaption>{weekdayShort(d)}</figcaption>
              </figure>
            ))}
          </div>
        </Section>
      )}

      {(hasDayTypes || hasEnergy) && (
        <Section title="How my days felt">
          {hasDayTypes && (
            <ol className="day-strip">
              {week.dayTypes.map((cell) => (
                <li key={cell.date} data-later={cell.date > today || undefined}>
                  <span className="day-strip-day">{weekdayShort(cell.date)}</span>
                  <span className="day-strip-emoji" aria-hidden="true">
                    {cell.dayType ? DAY_TYPE_EMOJI[cell.dayType] : ""}
                  </span>
                  <span className="day-strip-label">{cell.label ?? ""}</span>
                </li>
              ))}
            </ol>
          )}
          {hasEnergy && (
            <>
              <h3 className="wrapped-subtitle">Energy</h3>
              <EnergyChart points={week.energy.map((p) => ({ day: weekdayShort(p.date), energy: p.energy }))} />
            </>
          )}
        </Section>
      )}

      {week.timeSpent.length > 0 && (
        <Section title="How I spent my days">
          <TimeSpentChart rows={week.timeSpent.map(({ label, count }) => ({ label, count }))} />
        </Section>
      )}

      {(week.people.seen.length > 0 || week.people.highlights.length > 0) && (
        <Section title="People of my days">
          {week.people.seen.length > 0 && (
            <ul className="wrapped-list">
              {week.people.seen.map((person) => (
                <li key={person.personId} className="person-row">
                  <span className="person-name">{person.name}</span>
                  <span className="person-dots" aria-hidden="true">
                    {dates.map((d) => (
                      <span key={d} className="person-dot" data-on={person.dates.includes(d) || undefined} />
                    ))}
                  </span>
                  <span className="person-count">
                    {person.dates.length} {person.dates.length === 1 ? "day" : "days"}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {week.people.highlights.length > 0 && (
            <div className="highlights">
              <h3 className="wrapped-subtitle">★ Highlights</h3>
              <ul className="wrapped-list">
                {week.people.highlights.map((person) => (
                  <li key={person.personId}>
                    {person.name}: <span className="history-muted">{person.dates.map(weekdayShort).join(", ")}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Section>
      )}

      {week.oneLiners.length > 0 && (
        <Section title="My one-liners">
          <ul className="wrapped-list">
            {week.oneLiners.map((line) => (
              <li key={line.date} className="wrapped-line">
                <span className="wrapped-day">{weekdayShort(line.date)}</span>
                <span>{line.text}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="wrapped-section">
      <h2 className="wrapped-heading">{title}</h2>
      {children}
    </section>
  );
}
