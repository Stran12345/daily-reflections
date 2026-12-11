-- Step 10: people I've named, who I saw each day, and the highlight person.
-- See docs/PLAN.md §2. Run in Supabase: SQL Editor → paste → Run.

-- ── people ─────────────────────────────────────────────────────────────────
create table public.people (
  id               uuid primary key default gen_random_uuid(),
  name             text not null check (char_length(name) between 1 and 60),
  name_normalized  text not null unique,           -- lowercased, trimmed: "Sam" = "sam "
  hidden           boolean not null default false, -- hide a chip without losing history
  created_at       timestamptz not null default now()
);

-- ── entry_people: who I saw each day (Q3) ──────────────────────────────────
create table public.entry_people (
  entry_id   uuid not null references public.entries (id) on delete cascade,
  person_id  uuid not null references public.people (id) on delete restrict,
  primary key (entry_id, person_id)
);

-- Tag filter "days I saw Sam".
create index entry_people_person_id on public.entry_people (person_id);

-- ── highlight person (Q5 "a person", optional) ─────────────────────────────
alter table public.entries
  add column highlight_person_id uuid references public.people (id) on delete set null;

-- ── access ─────────────────────────────────────────────────────────────────
-- Same as 0001: RLS on with no policies, so only the server's secret key gets in.
alter table public.people enable row level security;
alter table public.entry_people enable row level security;

grant select, insert, update, delete on public.people, public.entry_people to service_role;
