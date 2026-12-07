import { CheckIn } from "./check-in";
import { logout } from "./login/actions";

export default function Home() {
  return (
    <main className="check-in">
      <h1 className="check-in-title">Today</h1>
      <CheckIn />
      <form action={logout} className="footer">
        <button type="submit" className="link-button">
          Log out
        </button>
      </form>
    </main>
  );
}
