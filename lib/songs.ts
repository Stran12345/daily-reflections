// Song of the day: turning Spotify search results into songs, and checking a picked song before
// it is saved. Pure, so the browser and server share it.

export type Song = { trackId: string; title: string; artist: string; imageUrl: string | null };
// A search result also carries a small cover for the results list.
export type SongResult = Song & { thumbUrl: string | null };

export const MAX_QUERY_LENGTH = 100;
const MAX_TEXT_LENGTH = 300;
const SAVED_IMAGE_SIZE = 300; // px: big enough for the Wrapped album-art grid
const THUMB_SIZE = 64;

type SpotifyImage = { url: string; width: number | null };
export type SpotifyTrack = { id: string; name: string; artists: { name: string }[]; album: { images: SpotifyImage[] } };

// The smallest cover at least `size` px wide, or the biggest there is if none is that big.
export function pickImage(images: SpotifyImage[], size: number): string | null {
  const bySize = [...images].sort((a, b) => (a.width ?? 0) - (b.width ?? 0));
  return (bySize.find((image) => (image.width ?? 0) >= size) ?? bySize.at(-1))?.url ?? null;
}

export function toSongResult(track: SpotifyTrack): SongResult {
  return {
    trackId: track.id,
    title: track.name,
    artist: track.artists.map((a) => a.name).join(", "),
    imageUrl: pickImage(track.album.images, SAVED_IMAGE_SIZE),
    thumbUrl: pickImage(track.album.images, THUMB_SIZE),
  };
}

// Checks a song sent from the browser: a real-looking Spotify track ID, a title, and cover art
// only from Spotify's image server.
export function cleanSong(raw: unknown): Song {
  const song = raw as Partial<Song> | null;
  if (!song || typeof song.trackId !== "string" || !/^[0-9A-Za-z]{22}$/.test(song.trackId)) {
    throw new Error("Not a Spotify track.");
  }
  const title = typeof song.title === "string" ? song.title.trim() : "";
  const artist = typeof song.artist === "string" ? song.artist.trim() : "";
  if (!title || title.length > MAX_TEXT_LENGTH || artist.length > MAX_TEXT_LENGTH) {
    throw new Error("The song's title or artist is missing or too long.");
  }
  const imageUrl = song.imageUrl ?? null;
  if (imageUrl !== null && (typeof imageUrl !== "string" || !imageUrl.startsWith("https://i.scdn.co/image/"))) {
    throw new Error("The cover art isn't from Spotify.");
  }
  return { trackId: song.trackId, title, artist, imageUrl };
}
