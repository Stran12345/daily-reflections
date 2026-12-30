import Link from "next/link";
import { notFound } from "next/navigation";
import { EnergyChart, TimeSpentChart } from "./charts";
import { getDays, getLearnedOptions, getPeople, photoUrls } from "@/lib/entries";
import { questionsWith } from "@/lib/learned";
import {
  addDays,
  addMonths,
  datesIn,
  monthLabel,
  monthOf,
  monthRange,
  rangeLabel,
  shortDate,
  weekdayShort,
  weekOf,
  type DateRange,
} from "@/lib/stats/range";
import { wrapped } from "@/lib/stats/wrapped";

// Day types as emoji: shapes, not colours, so they're told apart at a glance by everyone.
// The week strip puts the word under each one; the month calendar has a key.
const DAY_TYPE_EMOJI: Record<string, string> = {
  chill: "😌",
  grindy: "😤",
  fun: "🎉",
  stressful: "😫",
  meh: "😐",
  other: "✏️",
};
const DAY_TYPE_ORDER = ["chill", "grindy", "fun", "stressful", "meh", "other"];

// One week's Wrapped (Monday to Sunday). The current week shows the days so far.
export async function WeekWrapped({ date, today }: { date: string; today: string }) {
  const range = weekOf(date);
  if (range.start > today) notFound();
  const isCurrent = range.end >= today;
  const nextStart = addDays(range.start, 7);
  return (
    <WrappedView
      kind="week"
      range={range}
      today={today}
      title={rangeLabel(range)}
      subtitle={isCurrent ? "This week so far" : null}
      previous={`/wrapped/week/${addDays(range.start, -7)}`}
      next={nextStart > today ? null : addDays(nextStart, 6) >= today ? "/wrapped" : `/wrapped/week/${nextStart}`}
      weekHref={isCurrent ? "/wrapped" : `/wrapped/week/${range.start}`}
      monthHref={`/wrapped/month/${monthOf(isCurrent ? today : range.start)}`}
    />
  );
}

// One calendar month's Wrapped. The current month shows the days so far.
export async function MonthWrapped({ month, today }: { month: string; today: string }) {
  const range = monthRange(month);
  if (!range || range.start > today) notFound();
  const isCurrent = range.end >= today;
  const nextMonth = addMonths(month, 1);
  return (
    <WrappedView
      kind="month"
      range={range}
      today={today}
      title={monthLabel(month)}
      subtitle={isCurrent ? "This month so far" : null}
      previous={`/wrapped/month/${addMonths(month, -1)}`}
      next={`${nextMonth}-01` > today ? null : `/wrapped/month/${nextMonth}`}
      weekHref={isCurrent ? "/wrapped" : `/wrapped/week/${range.end}`} // the month's last week
      monthHref={`/wrapped/month/${month}`}
    />
  );
}

async function WrappedView({
  kind,
  range,
  today,
  title,
  subtitle,
  previous,
  next,
  weekHref,
  monthHref,
}: {
  kind: "week" | "month";
  range: DateRange;
  today: string;
  title: string;
  subtitle: string | null;
  previous: string;
  next: string | null;
  weekHref: string;
  monthHref: string;
}) {
  const days = await getDays(range);
  const personIds = days.flatMap((d) => [...(d.answers.who?.people ?? []), ...(d.answers.highlight?.people ?? [])]);
  const [people, learned] = await Promise.all([getPeople(personIds), getLearnedOptions()]);
  const w = wrapped(days, range, people, questionsWith(learned));
  const photos = await photoUrls(w.photos.map((p) => p.photoPath));

  const isWeek = kind === "week";
  const dayName = isWeek ? weekdayShort : shortDate; // "Mon" in a week, "Dec 3" in a month
  const hasDayTypes = w.dayTypes.some((c) => c.dayType !== null);
  const hasEnergy = w.energy.some((p) => p.energy !== null);
  const unit = isWeek ? "week" : "month";

  return (
    <>
      <nav className="wrapped-switch" aria-label="Week or month">
        <Link href={weekHref} aria-current={isWeek ? "page" : undefined}>
          Week
        </Link>
        <Link href={monthHref} aria-current={isWeek ? undefined : "page"}>
          Month
        </Link>
      </nav>

      <nav className="wrapped-nav" aria-label={isWeek ? "Weeks" : "Months"}>
        <Link href={previous} className="wrapped-arrow" aria-label={`Previous ${unit}`}>
          ←
        </Link>
        <div className="wrapped-title">
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {next ? (
          <Link href={next} className="wrapped-arrow" aria-label={`Next ${unit}`}>
            →
          </Link>
        ) : (
          <span className="wrapped-arrow" aria-hidden="true" />
        )}
      </nav>

      {w.dayCount === 0 && <p className="loading">Nothing here for this {unit}.</p>}

      {w.weekSentences.length > 0 && (
        <Section title="In one sentence">
          {w.weekSentences.map((s) => (
            <blockquote key={s.date} className="wrapped-quote">
              {s.text}
              {!isWeek && <span className="wrapped-quote-date">{shortDate(s.date)}</span>}
            </blockquote>
          ))}
        </Section>
      )}

      {w.songs.length > 0 && (
        <Section title="Songs of my days">
          {isWeek ? (
            <ul className="wrapped-list">
              {w.songs.map(({ date, song }) => (
                <li key={date} className="wrapped-song">
                  {/* eslint-disable-next-line @next/next/no-img-element -- album art from Spotify */}
                  {song.imageUrl ? <img className="song-cover" src={song.imageUrl} alt="" /> : <span className="song-cover" />}
                  <span className="song-text">
                    <span className="song-title">{song.title}</span>
                    <span className="song-artist">{song.artist}</span>
                  </span>
                  <span className="wrapped-day">{dayName(date)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <ul className="album-grid">
              {w.songs.map(({ date, song }) => (
                <li key={date}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- album art from Spotify */}
                  {song.imageUrl ? <img src={song.imageUrl} alt="" /> : <span className="album-blank" />}
                  <span className="album-title">{song.title}</span>
                  <span className="album-date">{shortDate(date)}</span>
                </li>
              ))}
            </ul>
          )}
        </Section>
      )}

      {w.photos.length > 0 && (
        <Section title="Photo reel">
          <div className="wrapped-reel">
            {w.photos.map(({ date, photoPath }) => (
              <figure key={date}>
                {/* eslint-disable-next-line @next/next/no-img-element -- a signed URL from the private bucket */}
                <img src={photos.get(photoPath)} alt={`Photo from ${dayName(date)}`} loading="lazy" />
                <figcaption>{dayName(date)}</figcaption>
              </figure>
            ))}
          </div>
        </Section>
      )}

      {(hasDayTypes || hasEnergy) && (
        <Section title="How my days felt">
          {hasDayTypes && (isWeek ? <WeekStrip cells={w.dayTypes} today={today} /> : <MonthCalendar cells={w.dayTypes} today={today} />)}
          {hasEnergy && (
            <>
              <h3 className="wrapped-subtitle">Energy</h3>
              <EnergyChart
                points={w.energy.map((p) => ({ day: isWeek ? weekdayShort(p.date) : String(Number(p.date.slice(8))), energy: p.energy }))}
                tickInterval={isWeek ? 0 : 6}
              />
            </>
          )}
        </Section>
      )}

      {w.timeSpent.length > 0 && (
        <Section title="How I spent my days">
          <TimeSpentChart rows={w.timeSpent.map(({ label, count }) => ({ label, count }))} />
        </Section>
      )}

      {(w.people.seen.length > 0 || w.people.highlights.length > 0) && (
        <Section title="People of my days">
          {w.people.seen.length > 0 && (
            <ul className="wrapped-list">
              {w.people.seen.map((person) => (
                <li key={person.personId} className="person-row">
                  <span className="person-name">{person.name}</span>
                  {/* A dot per day fits a week; a month just gets the count. */}
                  {isWeek && (
                    <span className="person-dots" aria-hidden="true">
                      {datesIn(range).map((d) => (
                        <span key={d} className="person-dot" data-on={person.dates.includes(d) || undefined} />
                      ))}
                    </span>
                  )}
                  <span className="person-count">
                    {person.dates.length} {person.dates.length === 1 ? "day" : "days"}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {w.people.highlights.length > 0 && (
            <div className="highlights">
              <h3 className="wrapped-subtitle">★ Highlights</h3>
              <ul className="wrapped-list">
                {w.people.highlights.map((person) => (
                  <li key={person.personId}>
                    {person.name}: <span className="history-muted">{person.dates.map(dayName).join(", ")}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Section>
      )}

      {w.oneLiners.length > 0 && (
        <Section title="My one-liners">
          <ul className="wrapped-list">
            {w.oneLiners.map((line) => (
              <li key={line.date} className="wrapped-line">
                <span className="wrapped-day">{dayName(line.date)}</span>
                <span>{line.text}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  );
}

type Cell = { date: string; dayType: string | null; label: string | null };

// A week: seven cells, each with the weekday, the emoji and its word.
function WeekStrip({ cells, today }: { cells: Cell[]; today: string }) {
  return (
    <ol className="day-strip">
      {cells.map((cell) => (
        <li key={cell.date} data-later={cell.date > today || undefined}>
          <span className="day-strip-day">{weekdayShort(cell.date)}</span>
          <span className="day-strip-emoji" aria-hidden="true">
            {cell.dayType ? DAY_TYPE_EMOJI[cell.dayType] : ""}
          </span>
          <span className="day-strip-label">{cell.label ?? ""}</span>
        </li>
      ))}
    </ol>
  );
}

// A month: a Monday-first calendar of emoji, with a key for the day types that appear.
function MonthCalendar({ cells, today }: { cells: Cell[]; today: string }) {
  const lead = (new Date(`${cells[0].date}T00:00:00Z`).getUTCDay() + 6) % 7; // blanks before the 1st
  const present = DAY_TYPE_ORDER.filter((type) => cells.some((c) => c.dayType === type));
  const labelFor = (type: string) => (type === "other" ? "your own words" : type);
  return (
    <>
      <div className="month-calendar">
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
          <span key={i} className="month-weekday">
            {d}
          </span>
        ))}
        {Array.from({ length: lead }, (_, i) => (
          <span key={`lead-${i}`} />
        ))}
        {cells.map((cell) => (
          <span
            key={cell.date}
            className="month-day"
            data-later={cell.date > today || undefined}
            title={cell.label ?? undefined}
            aria-label={`${shortDate(cell.date)}${cell.label ? `: ${cell.label}` : ""}`}
          >
            <span className="month-day-number">{Number(cell.date.slice(8))}</span>
            <span className="month-day-emoji" aria-hidden="true">
              {cell.dayType ? DAY_TYPE_EMOJI[cell.dayType] : ""}
            </span>
          </span>
        ))}
      </div>
      <p className="month-key">
        {present.map((type) => (
          <span key={type}>
            {DAY_TYPE_EMOJI[type]} {labelFor(type)}
          </span>
        ))}
      </p>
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
