import Link from "next/link";
import { logout } from "./login/actions";

// The top of every logged-in page: Today / History / Wrapped, and Log out.
export function AppHeader({ current }: { current: "today" | "history" | "wrapped" }) {
  return (
    <header className="app-header">
      <nav className="tabs">
        <Link href="/" className="tab" aria-current={current === "today" ? "page" : undefined}>
          Today
        </Link>
        <Link href="/history" className="tab" aria-current={current === "history" ? "page" : undefined}>
          History
        </Link>
        <Link href="/wrapped" className="tab" aria-current={current === "wrapped" ? "page" : undefined}>
          Wrapped
        </Link>
      </nav>
      <form action={logout}>
        <button type="submit" className="link-button">
          Log out
        </button>
      </form>
    </header>
  );
}
