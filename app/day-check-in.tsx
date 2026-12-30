import { CheckIn } from "./check-in";
import { formatDay, isSunday } from "@/lib/day";
import { getEntry, getLearnedOptions, getPeople, photoUrl } from "@/lib/entries";

// Loads one day's entry and shows it in the check-in cards: tonight's check-in on Today, or a
// past day opened from History. Every save goes to `entryDate`, never to today.
export async function DayCheckIn({ entryDate, today }: { entryDate: string; today: string }) {
  const { answers, lines, photoPath, song } = await getEntry(entryDate);
  const pickedIds = [...(answers.who?.people ?? []), ...(answers.highlight?.people ?? [])];
  const [people, learned, photo] = await Promise.all([
    getPeople(pickedIds),
    getLearnedOptions(),
    photoPath ? photoUrl(photoPath) : null,
  ]);
  const label = formatDay(entryDate, today);
  const isToday = entryDate === today;

  // key: another day starts a fresh check-in instead of reusing this one's state.
  return (
    <CheckIn
      key={entryDate}
      entryDate={entryDate}
      sunday={isSunday(entryDate)}
      initialAnswers={answers}
      initialLines={lines}
      initialPhotoUrl={photo}
      initialSong={song}
      initialPeople={people}
      initialLearned={learned}
      summaryTitle={isToday ? "That's today" : `That was ${label === "Yesterday" ? "yesterday" : label}`}
      openOnSummary={!isToday}
    />
  );
}
