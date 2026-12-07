// For server actions: check the login cookie again inside the action itself,
// rather than relying only on proxy.ts having run first.
import "server-only";
import { cookies } from "next/headers";
import { getSessionSecret, isValidSessionToken, SESSION_COOKIE } from "./session";

export async function requireSession(): Promise<void> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!isValidSessionToken(token, getSessionSecret())) {
    throw new Error("Not logged in.");
  }
}
