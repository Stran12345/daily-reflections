import type { NextRequest } from "next/server";
import { requireSession } from "@/lib/auth/require-session";
import { searchSongs } from "@/lib/spotify";

// GET /api/songs/search?q=bohemian → the top Spotify tracks, as Song results.
// Runs on the server so the Spotify secret stays here.
export async function GET(request: NextRequest) {
  try {
    await requireSession();
  } catch {
    return Response.json({ error: "Not logged in." }, { status: 401 });
  }

  try {
    const songs = await searchSongs(request.nextUrl.searchParams.get("q") ?? "");
    return Response.json(songs);
  } catch (error) {
    console.error(error);
    return Response.json({ error: "Search failed." }, { status: 502 });
  }
}
