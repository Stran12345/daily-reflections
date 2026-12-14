import { describe, expect, it } from "vitest";
import { cleanSong, pickImage, toSongResult } from "./songs";

const images = [
  { url: "https://i.scdn.co/image/big", width: 640 },
  { url: "https://i.scdn.co/image/mid", width: 300 },
  { url: "https://i.scdn.co/image/small", width: 64 },
];
const TRACK_ID = "4u7EnebtmKWzUH433cf5Qv";

describe("pickImage", () => {
  it("picks the smallest cover that's big enough", () => {
    expect(pickImage(images, 300)).toBe("https://i.scdn.co/image/mid");
    expect(pickImage(images, 64)).toBe("https://i.scdn.co/image/small");
    expect(pickImage(images, 100)).toBe("https://i.scdn.co/image/mid");
  });

  it("falls back to the biggest cover, or none", () => {
    expect(pickImage(images, 1000)).toBe("https://i.scdn.co/image/big");
    expect(pickImage([], 300)).toBeNull();
  });
});

describe("toSongResult", () => {
  it("joins the artists and keeps a saved cover and a thumbnail", () => {
    const track = {
      id: TRACK_ID,
      name: "Under Pressure",
      artists: [{ name: "Queen" }, { name: "David Bowie" }],
      album: { images },
    };
    expect(toSongResult(track)).toEqual({
      trackId: TRACK_ID,
      title: "Under Pressure",
      artist: "Queen, David Bowie",
      imageUrl: "https://i.scdn.co/image/mid",
      thumbUrl: "https://i.scdn.co/image/small",
    });
  });
});

describe("cleanSong", () => {
  const song = { trackId: TRACK_ID, title: " Bohemian Rhapsody ", artist: "Queen", imageUrl: "https://i.scdn.co/image/mid" };

  it("accepts a Spotify song and trims it", () => {
    expect(cleanSong(song)).toEqual({ ...song, title: "Bohemian Rhapsody" });
    expect(cleanSong({ ...song, imageUrl: null }).imageUrl).toBeNull();
  });

  it("rejects bad track IDs, missing titles and outside images", () => {
    expect(() => cleanSong({ ...song, trackId: "abc" })).toThrow();
    expect(() => cleanSong({ ...song, trackId: "../../etc/passwd/xxxxxx" })).toThrow();
    expect(() => cleanSong({ ...song, title: "  " })).toThrow();
    expect(() => cleanSong({ ...song, title: "x".repeat(301) })).toThrow();
    expect(() => cleanSong({ ...song, imageUrl: "https://evil.example/x.jpg" })).toThrow();
    expect(() => cleanSong(null)).toThrow();
  });
});
