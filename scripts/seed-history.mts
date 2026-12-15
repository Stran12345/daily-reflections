// Adds sample days across January 2000, to see how History looks (and loads more) with plenty
// of entries. They're clearly fake (year 2000) and sit at the bottom of the list. Real days are
// never touched: the script only writes and deletes dates in 2000-01-01 … 2000-01-31.
//   npm run seed-history             add the sample days
//   npm run seed-history -- --remove remove them again
import { createClient } from "@supabase/supabase-js";

const FIRST = "2000-01-01";
const LAST = "2000-01-31";

const url = process.env.SUPABASE_URL?.trim().replace(/\/(rest\/v1\/?)?$/, "");
const key = process.env.SUPABASE_SECRET_KEY?.trim();
if (!url || !key) {
  console.error("SUPABASE_URL and SUPABASE_SECRET_KEY must be set (they're read from .env.local).");
  process.exit(1);
}
const db = createClient(url, key, { auth: { persistSession: false } });

const removed = await db.from("entries").delete().gte("entry_date", FIRST).lte("entry_date", LAST).select("id");
if (removed.error) throw removed.error;
if (process.argv.includes("--remove")) {
  console.log(`Removed ${removed.data.length} sample days.`);
  process.exit(0);
}

// A handful of kinds of day, repeated through the month.
type SampleDay = { dayType: string[]; other?: string; energy: string[]; oneLiner: string | null; song: [string, string] | null };
const kinds: SampleDay[] = [
  { dayType: ["fun"], energy: ["high"], oneLiner: "Fireworks from the roof, then pancakes at 2am.", song: ["Bohemian Rhapsody", "Queen"] },
  { dayType: ["chill"], energy: ["low"], oneLiner: null, song: null },
  { dayType: ["grindy"], energy: ["medium"], oneLiner: "Finally fixed the bug that's been bugging me all week, and it was a typo.", song: ["Under Pressure", "Queen, David Bowie"] },
  { dayType: [], other: "beach day", energy: ["high"], oneLiner: "Cold water, warm sand.", song: null },
  { dayType: ["stressful"], energy: ["low"], oneLiner: null, song: ["Everybody Hurts", "R.E.M."] },
  { dayType: [], energy: ["medium"], oneLiner: "Only answered energy today.", song: null },
  { dayType: ["meh"], energy: ["medium"], oneLiner: null, song: ["Mr. Brightside", "The Killers"] },
];
// Every 5th day (Jan 4, 9, 14, …) is left out on purpose: a missed day should simply not appear.
const days = Array.from({ length: 31 }, (_, i) => i + 1)
  .filter((day) => day % 5 !== 4)
  .map((day, i) => ({ date: `2000-01-${String(day).padStart(2, "0")}`, ...kinds[i % kinds.length] }));

for (const day of days) {
  const entry = await db
    .from("entries")
    .insert({
      entry_date: day.date,
      one_liner: day.oneLiner,
      song_track_id: day.song ? "0000000000000000000000" : null,
      song_title: day.song?.[0] ?? null,
      song_artist: day.song?.[1] ?? null,
    })
    .select("id")
    .single();
  if (entry.error) throw entry.error;

  const answers = [
    { entry_id: entry.data.id, question_key: "energy", selected: day.energy },
    ...(day.dayType.length || day.other
      ? [{ entry_id: entry.data.id, question_key: "day_type", selected: day.dayType, other_text: day.other ?? null }]
      : []),
  ];
  const saved = await db.from("answers").insert(answers);
  if (saved.error) throw saved.error;
}
console.log(`Added ${days.length} sample days in January 2000. Remove them with: npm run seed-history -- --remove`);
