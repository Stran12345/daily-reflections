import { logout } from "./login/actions";

export default function Home() {
  return (
    <main className="placeholder">
      <h1>Daily Reflections</h1>
      <form action={logout}>
        <button type="submit" className="link-button">
          Log out
        </button>
      </form>
    </main>
  );
}
