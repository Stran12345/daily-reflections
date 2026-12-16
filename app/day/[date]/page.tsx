import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { AppHeader } from "../../app-header";
import { DayCheckIn } from "../../day-check-in";
import { entryDateFor, formatDay, getAppTimeZone, isValidDate } from "@/lib/day";

// A past day, opened from History: /day/2026-12-13. Opens on the day's summary; tapping a row
// edits that card, and saves go to this day.
export default function DayPage({ params }: PageProps<"/day/[date]">) {
  return (
    <main className="page">
      <AppHeader current="history" />
      <Suspense fallback={<p className="loading">Loading…</p>}>
        {params.then(({ date }) => (
          <PastDay date={date} />
        ))}
      </Suspense>
    </main>
  );
}

async function PastDay({ date }: { date: string }) {
  await connection();
  const today = entryDateFor(new Date(), getAppTimeZone());
  if (!isValidDate(date) || date > today) notFound();
  if (date === today) redirect("/"); // today's entry lives on Today

  return (
    <>
      <div className="day-header">
        <Link href="/history" className="back-link">
          ← History
        </Link>
        <h1 className="day-title">{formatDay(date, today)}</h1>
      </div>
      <DayCheckIn entryDate={date} today={today} />
    </>
  );
}
