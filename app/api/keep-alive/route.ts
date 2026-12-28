import { timingSafeEqual } from "node:crypto";
import { db } from "@/lib/db";

// Called once a day by Vercel Cron (see vercel.json). One tiny query, so the free Supabase
// project never sees a quiet week and pauses. Vercel sends "Authorization: Bearer <CRON_SECRET>";
// anyone else gets a 401. The proxy's login check skips this path.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const expected = Buffer.from(`Bearer ${secret}`);
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  if (!secret || given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { error } = await db().from("entries").select("id", { count: "exact", head: true });
  if (error) {
    console.error(`Keep-alive query failed: ${error.message}`);
    return Response.json({ error: "Database query failed" }, { status: 500 });
  }
  return Response.json({ ok: true });
}
