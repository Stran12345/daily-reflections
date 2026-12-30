-- Step 21: "Other" text typed twice becomes a regular option (a learned chip).
-- See docs/PLAN.md §2. Run in Supabase: SQL Editor → paste → Run.

create table public.learned_options (
  id                uuid primary key default gen_random_uuid(),
  question_key      text not null check (question_key in ('day_type', 'time_spent', 'highlight')),
  option_key        text not null,                   -- stored in answers.selected, e.g. learned_climbing
  label             text not null check (char_length(label) between 1 and 100),
  label_normalized  text not null,                   -- lowercased, spaces collapsed: "Climbing " = "climbing"
  hidden            boolean not null default false,  -- off the check-in chips; days keep it
  created_at        timestamptz not null default now(),
  unique (question_key, label_normalized),
  unique (question_key, option_key)
);

-- ── access ─────────────────────────────────────────────────────────────────
-- Same as 0001: RLS on with no policies, so only the server's secret key gets in.
alter table public.learned_options enable row level security;

grant select, insert, update, delete on public.learned_options to service_role;
