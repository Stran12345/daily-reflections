-- Weather was dropped from the plan (step 12): nothing would use it.
-- These columns were never filled in, so no data is lost.
alter table entries
  drop column if exists weather_code,
  drop column if exists weather_label,
  drop column if exists temp_max_c,
  drop column if exists temp_min_c;
