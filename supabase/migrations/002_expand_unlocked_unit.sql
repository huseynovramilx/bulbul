-- Bülbül (az -> en) Migration 002: Allow dynamic N-unit curriculum progression (Units 4+)
-- Safe to run idempotently against any Supabase project.

alter table public.learner_profiles
  drop constraint if exists learner_profiles_unlocked_unit_check;

alter table public.learner_profiles
  add constraint learner_profiles_unlocked_unit_check
  check (unlocked_unit >= 1);
