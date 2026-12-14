import { Suspense } from "react";
import { connection } from "next/server";
import { CheckIn } from "./check-in";
import { logout } from "./login/actions";
import { entryDateFor, getAppTimeZone, isSunday } from "@/lib/day";
import { getEntry, getPeople, photoUrl } from "@/lib/entries";

export default function Home() {
  return (
    <main className="check-in">
      <header className="check-in-header">
        <h1 className="check-in-title">Today</h1>
        <form action={logout}>
          <button type="submit" className="link-button">
            Log out
          </button>
        </form>
      </header>
      <Suspense fallback={<p className="loading">Loading…</p>}>
        <TodaysCheckIn />
      </Suspense>
    </main>
  );
}

// Reads the clock and the database, so it runs per request, behind the Suspense boundary.
async function TodaysCheckIn() {
  await connection();
  const entryDate = entryDateFor(new Date(), getAppTimeZone());
  const { answers, lines, photoPath, song } = await getEntry(entryDate);
  const pickedIds = [...(answers.who?.people ?? []), ...(answers.highlight?.people ?? [])];
  const [people, photo] = await Promise.all([getPeople(pickedIds), photoPath ? photoUrl(photoPath) : null]);
  // key: a new day starts a fresh check-in instead of reusing yesterday's state.
  return (
    <CheckIn
      key={entryDate}
      entryDate={entryDate}
      sunday={isSunday(entryDate)}
      initialAnswers={answers}
      initialLines={lines}
      initialPhotoUrl={photo}
      initialSong={song}
      initialPeople={people}
    />
  );
}
