import { Suspense } from "react";
import { connection } from "next/server";
import { AppHeader } from "./app-header";
import { CatchUp } from "./catch-up";
import { DayCheckIn } from "./day-check-in";
import { entryDateFor, getAppTimeZone } from "@/lib/day";

export default function Home() {
  return (
    <main className="page">
      <AppHeader current="today" />
      <Suspense fallback={<p className="loading">Loading…</p>}>
        <TodaysCheckIn />
      </Suspense>
    </main>
  );
}

// Reads the clock and the database, so it runs per request, behind the Suspense boundary.
async function TodaysCheckIn() {
  await connection();
  const today = entryDateFor(new Date(), getAppTimeZone());
  return (
    <>
      <CatchUp />
      <DayCheckIn entryDate={today} today={today} />
    </>
  );
}
