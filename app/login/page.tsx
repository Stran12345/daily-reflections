"use client";

import { useActionState } from "react";
import { login, type LoginState } from "./actions";

export default function LoginPage() {
  const [state, formAction, pending] = useActionState<LoginState, FormData>(login, {});

  return (
    <main className="login">
      <h1>Daily Reflections</h1>
      <form action={formAction} className="login-form">
        {/* Lets iCloud Keychain save and fill the password. */}
        <input type="hidden" name="username" autoComplete="username" value="me" readOnly />
        <input
          type="password"
          name="password"
          autoComplete="current-password"
          placeholder="Password"
          aria-label="Password"
          required
          autoFocus
          className="input"
        />
        <button type="submit" disabled={pending} className="button">
          {pending ? "Checking…" : "Log in"}
        </button>
        {state.error && (
          <p role="alert" className="error">
            {state.error}
          </p>
        )}
      </form>
    </main>
  );
}
