import { Suspense } from "react";
import { connection } from "next/server";
import { AppHeader } from "../app-header";
import { HistoryList } from "./history-list";
import { entryDateFor, getAppTimeZone } from "@/lib/day";
import { getHistory } from "@/lib/entries";

export default function HistoryPage() {
  return (
    <main className="page">
      <AppHeader current="history" />
      <Suspense fallback={<p className="loading">Loading…</p>}>
        <PastDays />
      </Suspense>
    </main>
  );
}

// Reads the clock and the database, so it runs per request, behind the Suspense boundary.
async function PastDays() {
  await connection();
  const today = entryDateFor(new Date(), getAppTimeZone());
  const { days, hasMore } = await getHistory(null);
  if (days.length === 0) {
    return <p className="loading">Nothing here yet. Days you check in on will show up here.</p>;
  }
  return <HistoryList today={today} initialDays={days} initialHasMore={hasMore} />;
}
