# Daily Reflections — Build Plan

Read [SPEC.md](SPEC.md) first. This file covers **how** it gets built: the data
model, the decisions behind it, and the step-by-step build order.

Each step is small enough to build, run and test on its own. Tick a step's box
when it's done and tested.

---

## 1. Working decisions

These fill gaps in the spec. Any of them can be changed; if one changes, update
this section and the schema below.

| Topic | Decision |
|-------|----------|
| **Which day an entry belongs to** | Days are counted in my timezone (`APP_TIMEZONE`, e.g. `America/New_York`). Anything before **4:00am** counts as the previous day, so a 12:30am check-in still lands on "today". |
| **Check-in flow** | One card per question, with a progress bar of one segment per card (tap to jump). Picking an answer only highlights it; nothing moves on by itself. Back / Next (Skip when the card is empty) at the bottom. "Other" (Q1, Q2, Q5) opens a text box; on single-choice questions it replaces the picked option and vice versa. "+ add a note" appears once a card is answered (an option or "Other" text). After the last question, a summary card lists every answer and note; tap a row to edit. After the six questions: the photo card, the song card, then "This week in one sentence." (Sundays only, by the 4am rule), then "Anything specific?": each line a card with one open line of text and a fixed placeholder (not tied to the answers; per-card notes already cover that). All show on the summary. |
| **Saving** | Autosave each change (~500ms after the last tap), one save at a time, and immediately when the app is hidden. No submit button. A quiet "Saving… / Saved" line, or "Couldn't save. Tap to retry." Reopening the check-in the same day edits the same entry, opening on the card after the last answered question (or the summary). |
| **When an entry exists** | A row is created on the first saved answer. Clearing everything again deletes the row, so an emptied day is just blank. |
| **Question definitions** | The six questions and their built-in options live in code (`lib/questions.ts`), not in the database. Answers store stable option keys (e.g. `coding_project`), not display labels. |
| **No mood rating** | Dropped: it overlapped with Q1 (overall day) and Q4 (energy). "How my days felt over time" in Wrapped is built from those two instead. |
| **"Other"** | Only on Q1, Q2 and Q5. Q4 (Energy) and Q6 (Tomorrow) have none, and Q3 uses "+ someone new" instead. All six get "add a note". |
| **Who you saw (Q3)** | Multi-select chips: each person I've named before, plus "nobody really", plus "+ someone new". A new name becomes a chip immediately. "nobody really" and people are mutually exclusive. |
| **Highlight person (Q5)** | Tapping "a person" reveals my people chips; picking one is optional (stored as `entries.highlight_person_id`). |
| **Tags** | A tag is any selected option on Q2 (time spent) and Q5 (highlight), and any person from Q3. Day type, energy and tomorrow are not tags (decided 2026-12-29: not useful as filters). Free "Other" text is not a tag until it becomes a learned option (V2). |
| **Song of the day** | No automatic suggestion and no Spotify login. I search and pick. Search runs through a server route (`/api/songs/search`, ~300ms after I stop typing; a newer search cancels an older one) that calls Spotify's search API with an app-only token (Client Credentials flow: just a client ID and secret, `SPOTIFY_CLIENT_ID` / `SPOTIFY_CLIENT_SECRET`). The token is cached until a minute before it expires. Picking saves straight away through a server action, which checks the track ID and that the cover art is from Spotify. The 300px cover is stored; results show the 64px one. |
| **Login** | One password stored as a scrypt hash in an env var (`APP_PASSWORD_HASH`). Logging in sets a one-year httpOnly cookie signed with `SESSION_SECRET` (no session table). `proxy.ts` (Next.js 16's renamed middleware) protects every route except `/login` and the icons/manifest. Server actions that touch data must also check the cookie themselves, not rely on the proxy alone. |
| **Database access** | All reads and writes go through server code (Server Actions / Route Handlers) using the Supabase secret key (`SUPABASE_SECRET_KEY`, the service role), which never reaches the browser. RLS is enabled on every table with no policies, so the publishable (public) key can't read or write anything. |
| **Keep-alive** | Supabase pauses free projects after ~7 quiet days (happened 2026-12-28). Vercel Cron (`vercel.json`) calls `/api/keep-alive` daily at 15:00 UTC; it runs one tiny query. Protected by `CRON_SECRET` (Vercel sends it as a Bearer token); the proxy's login check skips that path. |
| **Photos** | Private Supabase Storage bucket `photos` (JPEG only, 3 MB cap). Resized in the browser to 1600px JPEG before upload, then sent through a server action (`bodySizeLimit` raised to 3 MB), which uploads with the secret key. Uploads and removals happen straight away, not through the autosave queue. A replaced photo's old file is deleted. Shown through signed URLs that last an hour. |
| **Weeks** | A week runs Monday to Sunday. A month is a calendar month. |
| **Reminder** | The 10pm reminder is a phone alarm or Shortcut I set up myself. The app sends no notifications. |
| **Tests** | Vitest. Required for anything that computes stats (Wrapped, learned options, day boundary). Stats code is written as pure functions in `lib/stats/` so it can be tested without a database. |

---

## 2. Database schema (Supabase / Postgres)

Migrations live in `supabase/migrations/` as plain SQL files.

### `entries`: one row per day

| Field | Type | Notes |
|-------|------|-------|
| `id` | `uuid` PK | `default gen_random_uuid()` |
| `entry_date` | `date` **unique** | The day this entry is about (after the 4am rule) |
| `one_liner` | `text` null | "Anything specific?" |
| `week_sentence` | `text` null | "This week in one sentence." Sundays only |
| `highlight_person_id` | `uuid` null FK → `people.id` | Only when Q5 = "a person" and I picked who. `on delete set null` (migration 0002) |
| `photo_path` | `text` null | Path inside the `photos` bucket |
| `song_track_id` | `text` null | Spotify track ID |
| `song_title` | `text` null | |
| `song_artist` | `text` null | |
| `song_image_url` | `text` null | Album art |
| `filled_late` | `boolean` | `default false`. `true` when filled in through the morning catch-up (V2). Never shown as a negative |
| `created_at` | `timestamptz` | `default now()` |
| `updated_at` | `timestamptz` | `default now()`, set on update |

### `answers`: one row per question per entry

| Field | Type | Notes |
|-------|------|-------|
| `id` | `uuid` PK | |
| `entry_id` | `uuid` FK → `entries.id` | `on delete cascade` |
| `question_key` | `text` | `day_type`, `time_spent`, `who`, `energy`, `highlight`, `tomorrow` |
| `selected` | `text[]` | `default '{}'`. Option keys; one item for single-select questions, any number for multi-select. Learned option keys go here too (V2) |
| `other_text` | `text` null | What I typed under "Other" (Q1, Q2, Q5 only) |
| `note` | `text` null | "add a note" text |
| | | **unique** `(entry_id, question_key)` |
| | | GIN index on `selected` for tag filters (`selected @> array['gym']`) |

For Q3 (`who`), `selected` holds only `nobody`. The people I saw are stored in
`entry_people`.

### `people`: people I've named

| Field | Type | Notes |
|-------|------|-------|
| `id` | `uuid` PK | |
| `name` | `text` | 1–60 characters, spaces collapsed, as typed |
| `name_normalized` | `text` **unique** | lowercased and trimmed, to stop duplicates |
| `hidden` | `boolean` | `default false`. Hides someone from the chips without deleting history |
| `created_at` | `timestamptz` | |

### `entry_people`: who I saw each day

| Field | Type | Notes |
|-------|------|-------|
| `entry_id` | `uuid` FK → `entries.id` | `on delete cascade` |
| `person_id` | `uuid` FK → `people.id` | `on delete restrict`; indexed for "days I saw X" |
| | | PK `(entry_id, person_id)` |

### `learned_options` (Version 2)

| Field | Type | Notes |
|-------|------|-------|
| `id` | `uuid` PK | |
| `question_key` | `text` | `day_type`, `time_spent` or `highlight` |
| `option_key` | `text` | Slug stored in `answers.selected`, e.g. `learned_climbing` |
| `label` | `text` | Shown on the chip |
| `label_normalized` | `text` | |
| `hidden` | `boolean` | `default false` |
| `created_at` | `timestamptz` | |
| | | **unique** `(question_key, label_normalized)` |

### Storage

- Bucket `photos` (private). Object path: `YYYY/MM/DD-<random>.jpg`.

---

## 3. Build steps

Each step ends with **Test it:** how to check it by hand. Stop after each step.

### Version 1

#### Foundation

- [x] **1. Scaffold the app.** `create-next-app` with TypeScript, App Router,
  ESLint, `src/` dir off. Add Vitest with one trivial passing test. Add
  `.env.example`. Replace the home page with a placeholder that says "Daily
  Reflections".
  *(If `create-next-app` refuses because the folder isn't empty, scaffold in a
  temp folder and move the files in.)*
  **Test it:** `npm run dev` shows the page; `npm test` passes; `npm run build`
  succeeds.

- [x] **2. Deploy to Vercel.** Connect the repo and deploy.
  **Test it:** the Vercel URL loads on my phone.

- [x] **3. Mobile shell + home-screen install.** Web app manifest, icons,
  `apple-touch-icon`, theme color, viewport settings, safe-area padding, a basic
  mobile layout.
  **Test it:** "Add to Home Screen" on my phone opens full screen with the right
  icon and name.

- [x] **4. Password login.** `/login` page, server action that checks the
  password against `APP_PASSWORD_HASH`, signed httpOnly cookie, proxy
  that sends logged-out visitors to `/login`, and a logout button.
  **Test it:** a wrong password is rejected; the right one gets in; after
  closing and reopening the home-screen app I'm still logged in; logout works.

- [x] **5. Supabase + schema.** Create the Supabase project. Migration for
  `entries` and `answers` (with RLS on). A server-only Supabase client
  (`lib/db.ts`, imports `server-only`).
  **Test it:** the migration runs; a temporary server page reads `entries` and
  shows "0 entries"; the anon key can't read the table.

- [x] **6. Day boundary helper.** `lib/day.ts`: `entryDateFor(now, timezone)`
  applying the 4am rule, plus `isSunday(date)`. Unit tests, including 11:59pm,
  12:30am, 4:00am and daylight-saving changes.
  **Test it:** `npm test` passes.

#### Check-in page

- [x] **7. Question UI (no saving yet).** `lib/questions.ts` with the six
  questions. `/` shows the check-in as one card per question: big tappable
  chips, single-choice answers move on by themselves, Back / Next / Skip,
  tappable progress bar, and a summary card at the end. Q3 shows "nobody
  really" only for now.
  **Test it:** on my phone, taps select and deselect correctly; picking a
  single-choice answer moves to the next card; going back keeps my answers;
  one-handed use feels easy.

- [x] **8. Save and reload today's entry.** Autosave server action that
  upserts `entries` + `answers` for today's `entry_date`. Page loads today's
  answers if they exist.
  **Test it:** tap some answers, close the app, reopen it: the answers are
  still there. Check the rows in Supabase. Only one `entries` row per day.

- [x] **9. "Other" and "add a note".** "Other" chip (Q1, Q2, Q5) opens a text
  field; "add a note" link (all six, shown once the card is answered) opens a
  text box. Both autosave. Single-choice answers no longer move on by
  themselves.
  **Test it:** both save and reload; the note box stays collapsed until tapped;
  empty text is stored as null, not "".

- [x] **10. People for "Who you saw" and the Q5 highlight.** Migration for
  `people`, `entry_people` and `entries.highlight_person_id`. Q3: chips for
  previously named people, "nobody really", and "+ someone new"; picking
  "nobody really" clears the people and the other way round. Q5: tapping "a
  person" reveals the people chips to optionally pick one.
  **Test it:** add a new name tonight → it shows as a chip tomorrow; "Sam" and
  "sam " don't create two people; picking Sam as the highlight saves and
  reloads; switching Q5 away from "a person" clears it.

- [x] **11. Sunday sentence and one-liner.** Two cards after the six
  questions: "This week in one sentence." only on Sundays, then "Anything
  specific?", an open line with a fixed placeholder (decided: no adaptive
  placeholder, since each card already has its own note). Both autosave and
  show on the summary. Pure, unit-tested `checkInCards(sunday)`, `cleanLine`
  and `startingCard`. **Test it:** "Anything specific?" appears after Q6 and
  on the summary, and reopening keeps it; the week card appears only on a
  Sunday; `npm test` passes.

- **12. Weather: dropped** (decided 2026-12-12). Nothing in the plan would
  use it. Migration `0003_drop_weather.sql` removes the unused columns.

- [x] **13. Photo.** Private `photos` bucket. Pick or take one photo, resize in
  the browser, upload, store `photo_path`. Show a thumbnail via signed URL;
  replace or remove it.
  **Test it:** an iPhone photo uploads in a few seconds on mobile data and shows
  correctly; removing it deletes the file from storage.

- [x] **14. Song search.** Spotify developer app (client ID + secret in env).
  Route handler `/api/songs/search?q=` gets an app-only token (Client
  Credentials, cached until it expires) and returns the top ~8 tracks. The
  check-in has a song field: type → debounced results with album art → tap to
  pick, tap again to clear. Saved on the entry.
  **Test it:** searching "bohemian" on my phone shows results within a second;
  the picked song saves and reloads; the Spotify secret isn't visible in the
  browser's network tab.

#### History

- [x] **15. History list.** `/history`: past days, newest first. Each row shows
  date, day-type chip, song, photo thumbnail and one-liner (or, without one,
  the first note in question order: `historyLine`). Missed days are not
  shown or counted. Paginate or load more. (Built: 20 days a page with a "Load
  more" button; Today / History tabs in the header; `npm run seed-history`
  adds sample days in January 2000, `-- --remove` deletes them.)
  **Test it:** with a week of entries (seed script is fine), the list is
  readable on my phone and scrolls smoothly.

- [x] **16. Day detail and editing past days.** Tap a day to see the full entry
  and edit it with the same check-in form. (Built: `/day/[date]` opens on the
  day's summary, "That was Sun, Dec 13"; tapping a row edits that card. Today
  and past days share `DayCheckIn`. Today's date redirects to `/`; future or
  invalid dates are not found.)
  **Test it:** edit last Tuesday's note → it saves to Tuesday, not today.

- [x] **17. Tag filters.** Filter chips on `/history` built from the option
  keys and people. Picking a tag shows only matching days (GIN index query).
  Filter is in the URL so it survives reload. (Built: one tag at a time,
  `?tag=time_spent.gym` or `?tag=who.<person id>`; a "Filter by tag" panel
  groups the tags under their question (people, time spent, highlight); the active tag shows as a chip with ✕.
  Parsing and labels are pure and tested in `lib/tags.ts`.)
  **Test it:** "gym" shows exactly my gym days; a person filter shows the days I
  saw them; clearing the filter shows everything.

**Version 1 done:** use it nightly for a week or two before starting Version 2.

### Version 2

- [x] **18. Stats functions + tests.** `lib/stats/`: pure functions taking
  entries for a date range and returning: day-type per day, energy per day,
  time-spent counts, songs of my days, photo list, one-liners and week
  sentences, people seen (most days first) and highlight people with their
  dates, plus week and month date ranges. Full Vitest coverage, including empty
  ranges and partial entries.
  **Test it:** `npm test` passes.

- [x] **19. Weekly Wrapped.** `/wrapped/week/[date]`: songs of my days, photo
  reel, how my days felt (a strip of days showing each day type as an emoji
  with its word: 😌 chill, 😤 grindy, 🎉 fun, 😫 stressful, 😐 meh, ✏️ Other;
  decided 2026-12-29 because five colours can't be told apart on the dark
  background; plus an energy line chart in Recharts), how I spent my days (bar chart), people of my days
  (who I saw, most days first, with a dot per day of the week; then "★
  Highlights": who was the highlight and on which days; decided 2026-12-29),
  one-liners.
  Previous/next week navigation. Sections with no data are hidden, never shown
  as "0". A third header tab, **Wrapped** (decided 2026-12-29), opens the
  current week so far; the Week / Month switch arrives with step 20's page.
  Charts are one series in violet `#9887ef` (validated on the card surface),
  and static: no tooltips or tap highlights, every value printed on the chart
  (decided 2026-12-29).
  A Sunday week sentence shows at the top as "In one sentence". Nothing pops up on a schedule: Wrapped is only
  there when I open it.
  **Test it:** last week's Wrapped matches what I remember entering.

- [x] **20. Monthly Wrapped.** Same for `/wrapped/month/[yyyy-mm]`, reusing the
  week components (one shared `WrappedView`). Songs of my days shows as an
  album-art grid (3 across, title and date under each); how my days felt is a
  Monday-first calendar of day-type emoji with a key; people show a day count
  instead of dots. A Week / Month switch sits at the top of Wrapped. Also group
  History by month: a header per month ("December 2026") that links to that
  month's Wrapped (decided 2026-12-29). Grouping is a small pure function, unit
  tested; "Load more" continues the open month without a duplicate header.
  **Test it:** this month's Wrapped looks right; a month with 3 entries still
  looks good; History shows month headers and each opens that month's Wrapped.

- [x] **21. "Other" becomes an option.** Migration for `learned_options`. When
  the same normalized "Other" text is saved a second time on Q1, Q2 or Q5,
  create the learned option and add its key to `selected` on both answers (so
  old days get the tag too). `matchOther` in `lib/learned.ts` is the tested pure
  function. Learned options appear as chips after the built-in ones; a settings page can
  hide one. Details (decided 2026-12-30): "Other" text then becomes the chip
  (the text is cleared), on every day with the same text. Text matching an
  existing option's label (built-in like "gym", or a learned one, even hidden)
  just uses that option. A hidden chip stays off the check-in and the tag filter
  but still labels the days that have it. In Wrapped a learned day type shows
  as ✏️ with its word. The header's Log out moves to `/settings`, and the
  header links to Settings in its place.
  **Test it:** type "climbing" under Q2 on two days → a "climbing" chip appears
  and both days show up under a "climbing" tag filter.

- [ ] **22. Morning catch-up.** If it's before noon and yesterday has no entry,
  the home screen shows a gentle "Anything from yesterday?" card that opens
  yesterday's check-in (saved with `filled_late = true`). Dismissible, no
  counts, never shown for older days. Details (decided 2026-12-30): "before
  noon" means 4am (when the day turns over) to noon, by `catchUpDate` in
  `lib/day.ts`. "Not now" sets a cookie holding that date, so it hides the
  card for that morning only. Any entry first created after its day is over
  gets `filled_late = true`; editing an existing entry never changes it. A
  blank past day opens on its first card rather than the summary.
  **Test it:** skip a day → the card shows next morning; after noon or after
  dismissing, it's gone.

### Dropped (decided 2026-12-30)

The app ends at step 22.

- **23. Patterns: dropped.** Plain-sentence findings ("energy is higher on gym
  days") that needed weeks of data first. Wrapped already covers looking back.
- **24. Voice notes → text: dropped.**
