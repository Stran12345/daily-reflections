import Link from "next/link";

// The top of every logged-in page: Today / History / Wrapped, and Settings (where Log out is).
export function AppHeader({ current }: { current: "today" | "history" | "wrapped" | "settings" }) {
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
      <Link href="/settings" className="header-link" aria-current={current === "settings" ? "page" : undefined}>
        Settings
      </Link>
    </header>
  );
}
