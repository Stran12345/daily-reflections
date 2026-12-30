import { Suspense } from "react";
import { connection } from "next/server";
import { AppHeader } from "../../../app-header";
import { MonthWrapped } from "../../wrapped-view";
import { entryDateFor, getAppTimeZone } from "@/lib/day";

// A calendar month's Wrapped: /wrapped/month/2026-12.
export default function MonthPage({ params }: PageProps<"/wrapped/month/[month]">) {
  return (
    <main className="page">
      <AppHeader current="wrapped" />
      <Suspense fallback={<p className="loading">Loading…</p>}>
        {params.then(({ month }) => (
          <Month month={month} />
        ))}
      </Suspense>
    </main>
  );
}

async function Month({ month }: { month: string }) {
  await connection();
  const today = entryDateFor(new Date(), getAppTimeZone());
  return <MonthWrapped month={month} today={today} />;
}
