// The only way the app talks to Supabase. Server-only: importing this from a
// Client Component fails the build, so the secret key can't reach the browser.
import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | undefined;

export function db(): SupabaseClient {
  if (!client) {
    const url = process.env.SUPABASE_URL;
    const secretKey = process.env.SUPABASE_SECRET_KEY;
    if (!url || !secretKey) {
      throw new Error("SUPABASE_URL or SUPABASE_SECRET_KEY is not set. See .env.example.");
    }
    client = createClient(url, secretKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}
