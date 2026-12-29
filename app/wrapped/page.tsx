import { Suspense } from "react";
import { connection } from "next/server";
import { AppHeader } from "../app-header";
import { WeekWrapped } from "./week-wrapped";
import { entryDateFor, getAppTimeZone } from "@/lib/day";

// The Wrapped tab: this week so far.
export default function WrappedPage() {
  return (
    <main className="page">
      <AppHeader current="wrapped" />
      <Suspense fallback={<p className="loading">Loading…</p>}>
        <ThisWeek />
      </Suspense>
    </main>
  );
}

// Reads the clock and the database, so it runs per request, behind the Suspense boundary.
async function ThisWeek() {
  await connection();
  const today = entryDateFor(new Date(), getAppTimeZone());
  return <WeekWrapped date={today} today={today} />;
}
