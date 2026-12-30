# Daily Reflections — Spec

## 1. Idea

A private web app that captures each day in about 20 seconds, so a week or a
month can be looked back on as real days instead of a blur.

- **Single user** (me). No social features, no sharing.
- Used on my phone, installed to the home screen, opened by a phone reminder
  around 10pm.

### Principles

1. **As little work as possible.** Tapping beats typing.
2. **No pressure.** No streaks, no guilt, no countdowns. A missed day is just
   blank.
3. **Every entry makes looking back more rewarding.** What I put in should come
   back to me as something worth seeing.

### What it won't do

- No streaks.
- No "you missed X days" messages.
- No random-time prompts.
- No required fields.
- No sharing.
- No weather. Dropped: nothing would use it.

---

## 2. Nightly check-in

**Exactly one entry per day.** Every part is optional; filling in any single
part counts as an entry for that day.

**One question at a time.** Each question is its own card. Picking an answer
highlights it; I move on with Next (or Skip). Once a card is answered, an
"add a note" link appears under it. I can always go back (Back button, tapping
the progress bar, or the summary card at the end) to change an answer.

### 2.1 Six tap questions

Shown every night, always in this order.

Each question has:
- its options (tap to pick);
- an **"Other"** option with a free-text field (questions 1, 2 and 5 only);
- a collapsed **"add a note"** link that opens a text box only when tapped
  (all six).

| # | Question | Options | Select |
|---|----------|---------|--------|
| 1 | Overall the day was | chill, grindy, fun, stressful, meh, Other | one |
| 2 | Most of the day went to | class, studying, coding/project, work/job hunt, friends, gym, resting, Other | many |
| 3 | Who you saw | a chip for each person I've named before, nobody really, + someone new | many |
| 4 | Energy | low, medium, high | one |
| 5 | Highlight was | a person, food, getting something done, something random, nothing in particular, Other | one |
| 6 | Tomorrow I'm | looking forward to it, dreading it, neutral | one |

**Question details**

- **Q3 Who you saw:** typing a new name under "+ someone new" adds that person
  as a chip straight away (no "twice" rule needed). "nobody really" and people
  are mutually exclusive.
- **Q5 "a person":** tapping it shows my people chips so I can *optionally*
  pick who the highlight was.

### 2.2 Other parts of the check-in

- **Song of the day:** I search for the song myself (search powered by
  Spotify) and pick it. There's no automatic suggestion.
- **Photo:** one, optional.
- **Sundays only:** an extra free-text prompt, "This week in one sentence."
- **"Anything specific?"** An optional, open-ended one-line text field at the
  end. It isn't tied to any question (each card already has its own note).
- **Automatic:** the date is added without me doing anything.

### 2.3 Morning catch-up (Version 2)

If I skipped yesterday, the next morning the app offers "Anything from
yesterday?" so I can fill in yesterday's entry.

---

## 3. The app learns

Anything I type under "Other" **twice** becomes a regular option for that
question, and the days I typed it get that chip too. (People in Q3 are the
exception: a new name becomes a chip immediately.) A settings page can hide a
learned chip from the check-in; days that have it keep it.

---

## 4. What I get back

### 4.1 History and tag filters

- A history page listing past days.
- Tag filters: e.g. every "friends" day or every "gym" day in one view.
- Tags come from my tap answers. There is no manual tagging.

### 4.2 Wrapped (weekly and monthly)

- Songs of my days (the song I picked each day)
- Photo reel
- How my days felt over time (from "Overall the day was" and Energy)
- How I spent my days
- People of my days: who I saw most, and who was the highlight of a day
- My one-liners

---

## 5. Build order

| Version | Features |
|---------|----------|
| **Version 1** | Check-in page (questions, notes, photo, one line); Spotify song search; history page listing past days with tag filters |
| **Version 2** | Weekly and monthly Wrapped; "Other" answers becoming options; morning catch-up for yesterday |
| **Dropped** | Patterns; voice notes turned into text (decided 2026-12-30: the app ends with Version 2) |

---

## 6. Stack and constraints

- **Framework:** Next.js (App Router, TypeScript).
- **Backend:** Supabase (Postgres database + photo storage).
- **Hosting:** Vercel.
- **Charts:** Recharts.
- **Auth:** single user, a simple password login is enough.
- **Mobile-first:** designed for a phone, installable to the home screen.
