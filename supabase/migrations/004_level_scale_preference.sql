-- Bülbül (az -> en) Migration 004: Persist preferred proficiency display scale ('cefr' | 'ielts')
-- Safe to run idempotently against any Supabase project.

alter table public.learner_profiles
  add column if not exists level_scale text not null default 'cefr';

alter table public.learner_profiles
  drop constraint if exists learner_profiles_level_scale_check;

alter table public.learner_profiles
  add constraint learner_profiles_level_scale_check
  check (level_scale in ('cefr', 'ielts'));
