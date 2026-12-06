-- Step 5: one row per day (entries) and one row per question per day (answers).
-- See docs/PLAN.md §2. Run in Supabase: SQL Editor → paste → Run.

-- ── entries ────────────────────────────────────────────────────────────────
create table public.entries (
  id               uuid primary key default gen_random_uuid(),
  entry_date       date not null unique,          -- the day this entry is about (4am rule)
  one_liner        text,                          -- "Anything specific?"
  week_sentence    text,                          -- Sundays: "This week in one sentence."
  photo_path       text,                          -- path in the private "photos" bucket
  song_track_id    text,                          -- Spotify track ID
  song_title       text,
  song_artist      text,
  song_image_url   text,
  weather_code     smallint,                      -- WMO code from Open-Meteo
  weather_label    text,
  temp_max_c       numeric(4, 1),
  temp_min_c       numeric(4, 1),
  filled_late      boolean not null default false, -- filled in via the morning catch-up (V2)
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- Keep updated_at current on every change.
create function public.set_updated_at() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger entries_set_updated_at
  before update on public.entries
  for each row execute function public.set_updated_at();

-- ── answers ────────────────────────────────────────────────────────────────
create table public.answers (
  id            uuid primary key default gen_random_uuid(),
  entry_id      uuid not null references public.entries (id) on delete cascade,
  question_key  text not null check (
    question_key in ('day_type', 'time_spent', 'who', 'energy', 'highlight', 'tomorrow')
  ),
  selected      text[] not null default '{}',     -- option keys (learned option keys too, in V2)
  other_text    text,                             -- typed under "Other" (Q1, Q2, Q5)
  note          text,                             -- "add a note"
  unique (entry_id, question_key)
);

-- Tag filters: answers where selected contains e.g. 'gym'.
create index answers_selected_gin on public.answers using gin (selected);

-- ── access ─────────────────────────────────────────────────────────────────
-- Row-level security on, with no policies: the public (publishable/anon) key can read
-- and write nothing. The app talks to the database only from the server, with the
-- secret key, which bypasses RLS.
alter table public.entries enable row level security;
alter table public.answers enable row level security;

-- Explicit grants for the secret key's role, in case this project doesn't grant
-- new tables to it by default.
grant select, insert, update, delete on public.entries, public.answers to service_role;
