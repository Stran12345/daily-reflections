// The day's photo: sizes, storage paths and file checks. Pure, so the browser and server share it.

export const PHOTO_BUCKET = "photos";
export const MAX_PHOTO_SIDE = 1600; // px, longest side after resizing in the browser
export const MAX_PHOTO_BYTES = 2_500_000; // a resized JPEG is a few hundred KB
export const PHOTO_URL_SECONDS = 60 * 60; // signed URLs to show it last an hour

// Scales a width × height down so the longest side is at most `max`. Never scales up.
export function fitWithin(width: number, height: number, max: number): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

// Where a day's photo lives in the bucket: "2026/12/13-<random>.jpg". The random part means a
// replaced photo never reuses the old file's name (and its cached copies).
export function photoPath(entryDate: string, random: string): string {
  const [year, month, day] = entryDate.split("-");
  return `${year}/${month}/${day}-${random}.jpg`;
}

// JPEG files start with FF D8 FF. The browser always sends a JPEG it made itself.
export function isJpeg(bytes: Uint8Array): boolean {
  return bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}
