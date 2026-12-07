import { CheckIn } from "./check-in";
import { logout } from "./login/actions";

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
      <CheckIn />
    </main>
  );
}
