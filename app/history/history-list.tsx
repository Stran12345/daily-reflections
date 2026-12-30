"use client";

import { useState } from "react";
import Link from "next/link";
import { loadHistoryAction } from "../actions";
import { formatDay } from "@/lib/day";
import type { HistoryDay } from "@/lib/entries";
import { groupByMonth } from "@/lib/stats/range";

// Past days, newest first (only those with `tag`, if set), grouped under month headers that open
// that month's Wrapped, with "Load more" for older ones.
export function HistoryList({
  today,
  tag,
  initialDays,
  initialHasMore,
}: {
  today: string;
  tag: string | null;
  initialDays: HistoryDay[];
  initialHasMore: boolean;
}) {
  const [days, setDays] = useState(initialDays);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function loadMore() {
    setLoading(true);
    setError("");
    try {
      const page = await loadHistoryAction(days.at(-1)!.date, tag);
      setDays((current) => [...current, ...page.days]);
      setHasMore(page.hasMore);
    } catch {
      setError("Couldn't load more. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {groupByMonth(days).map((group) => (
        <section key={group.month} className="history-month">
          <Link href={`/wrapped/month/${group.month}`} className="history-month-header">
            <h2>{group.label}</h2>
            <span>Wrapped →</span>
          </Link>
          <ul className="history">
            {group.items.map((day) => (
              <li key={day.date}>
                {/* Today's entry opens on Today; past days on their own page. */}
                <Link href={day.date === today ? "/" : `/day/${day.date}`} className="history-day">
                  <div className="history-text">
                    <p className="history-date">
                      {formatDay(day.date, today)}
                      {day.dayType && <span className="history-chip">{day.dayType}</span>}
                    </p>
                    {day.song && (
                      <p className="history-song">
                        {/* eslint-disable-next-line @next/next/no-img-element -- album art from Spotify */}
                        {day.song.imageUrl && <img className="history-song-cover" src={day.song.imageUrl} alt="" loading="lazy" />}
                        <span className="history-song-text">
                          {day.song.title}
                          {day.song.artist && <span className="history-muted"> · {day.song.artist}</span>}
                        </span>
                      </p>
                    )}
                    {day.line && <p className="history-line">{day.line}</p>}
                  </div>
                  {day.photoUrl && (
                    // eslint-disable-next-line @next/next/no-img-element -- a signed URL from the private bucket
                    <img className="history-photo" src={day.photoUrl} alt="" loading="lazy" />
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {error && <p className="error">{error}</p>}
      {hasMore && (
        <button type="button" className="nav-button" onClick={loadMore} disabled={loading}>
          {loading ? "Loading…" : "Load more"}
        </button>
      )}
    </>
  );
}
