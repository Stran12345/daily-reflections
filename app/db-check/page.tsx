// TEMPORARY (step 5): proves the app can reach the database. Removed in step 8,
// once saving entries shows the same thing for real.
import { Suspense } from "react";
import { connection } from "next/server";
import { db } from "@/lib/db";

export default function DbCheckPage() {
  return (
    <main className="placeholder">
      <h1>Database check</h1>
      <Suspense fallback={<p>Checking…</p>}>
        <EntryCount />
      </Suspense>
    </main>
  );
}

async function EntryCount() {
  await connection(); // read at request time, never at build time
  const { count, error } = await db().from("entries").select("*", { count: "exact", head: true });

  if (error || count === null) {
    return <p className="error">Database error: {error?.message || "no count returned (check SUPABASE_URL)"}</p>;
  }
  return <p>{count} entries</p>;
}
