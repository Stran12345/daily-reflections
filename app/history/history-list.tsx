"use client";

import { useState } from "react";
import { loadHistoryAction } from "../actions";
import { formatDay } from "@/lib/day";
import type { HistoryDay } from "@/lib/entries";

// Past days, newest first, with "Load more" for older ones.
export function HistoryList({
  today,
  initialDays,
  initialHasMore,
}: {
  today: string;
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
      const page = await loadHistoryAction(days.at(-1)!.date);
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
      <ul className="history">
        {days.map((day) => (
          <li key={day.date} className="history-day">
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
              {day.oneLiner && <p className="history-line">{day.oneLiner}</p>}
            </div>
            {day.photoUrl && (
              // eslint-disable-next-line @next/next/no-img-element -- a signed URL from the private bucket
              <img className="history-photo" src={day.photoUrl} alt="" loading="lazy" />
            )}
          </li>
        ))}
      </ul>
      {error && <p className="error">{error}</p>}
      {hasMore && (
        <button type="button" className="nav-button" onClick={loadMore} disabled={loading}>
          {loading ? "Loading…" : "Load more"}
        </button>
      )}
    </>
  );
}
