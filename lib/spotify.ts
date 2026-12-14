// Spotify song search with an app-only token (Client Credentials: no Spotify login).
// Server-only: the client secret never reaches the browser.
import "server-only";
import { MAX_QUERY_LENGTH, toSongResult, type SongResult, type SpotifyTrack } from "./songs";

const RESULTS = 8;
let token: { value: string; expiresAt: number } | undefined;

// A token lasts an hour; reuse it until a minute before it runs out.
async function getToken(): Promise<string> {
  if (token && Date.now() < token.expiresAt) return token.value;

  const id = process.env.SPOTIFY_CLIENT_ID?.trim();
  const secret = process.env.SPOTIFY_CLIENT_SECRET?.trim();
  if (!id || !secret) throw new Error("SPOTIFY_CLIENT_ID or SPOTIFY_CLIENT_SECRET is not set. See .env.example.");

  const response = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Spotify token: ${response.status}`);
  const data = (await response.json()) as { access_token: string; expires_in: number };
  token = { value: data.access_token, expiresAt: Date.now() + (data.expires_in - 60) * 1000 };
  return token.value;
}

export async function searchSongs(query: string): Promise<SongResult[]> {
  const q = query.trim().slice(0, MAX_QUERY_LENGTH);
  if (!q) return [];

  const url = `https://api.spotify.com/v1/search?type=track&limit=${RESULTS}&q=${encodeURIComponent(q)}`;
  const search = async () =>
    fetch(url, { headers: { Authorization: `Bearer ${await getToken()}` }, cache: "no-store" });

  let response = await search();
  if (response.status === 401) {
    token = undefined; // revoked early: get a fresh one and try once more
    response = await search();
  }
  if (!response.ok) throw new Error(`Spotify search: ${response.status}`);
  const data = (await response.json()) as { tracks: { items: (SpotifyTrack | null)[] } };
  return data.tracks.items.filter((track) => track !== null).map(toSongResult);
}
