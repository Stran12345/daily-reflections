import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { AppHeader } from "../../../app-header";
import { WeekWrapped } from "../../wrapped-view";
import { entryDateFor, getAppTimeZone, isValidDate } from "@/lib/day";

// Any week's Wrapped: /wrapped/week/2026-12-14 (any date in the week works).
export default function WeekPage({ params }: PageProps<"/wrapped/week/[date]">) {
  return (
    <main className="page">
      <AppHeader current="wrapped" />
      <Suspense fallback={<p className="loading">Loading…</p>}>
        {params.then(({ date }) => (
          <Week date={date} />
        ))}
      </Suspense>
    </main>
  );
}

async function Week({ date }: { date: string }) {
  await connection();
  if (!isValidDate(date)) notFound();
  const today = entryDateFor(new Date(), getAppTimeZone());
  return <WeekWrapped date={date} today={today} />;
}
