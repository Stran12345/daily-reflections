import Link from "next/link";
import { cookies } from "next/headers";
import { dismissCatchUpAction } from "./actions";
import { CATCH_UP_COOKIE, catchUpDate, getAppTimeZone } from "@/lib/day";
import { hasEntry } from "@/lib/entries";

// "Anything from yesterday?" on Today, in the morning (4am to noon), when yesterday is blank.
// Only ever yesterday, never older days, and no counts. "Not now" hides it until tomorrow.
export async function CatchUp() {
  const yesterday = catchUpDate(new Date(), getAppTimeZone());
  if (!yesterday) return null;
  if ((await cookies()).get(CATCH_UP_COOKIE)?.value === yesterday) return null;
  if (await hasEntry(yesterday)) return null;

  return (
    <section className="catch-up" aria-label="Yesterday">
      <p>Anything from yesterday?</p>
      <div className="catch-up-actions">
        <form action={dismissCatchUpAction.bind(null, yesterday)}>
          <button type="submit" className="link-button">
            Not now
          </button>
        </form>
        <Link href={`/day/${yesterday}`} className="catch-up-open">
          Fill it in
        </Link>
      </div>
    </section>
  );
}
