-- Bülbül (az -> en) Initial Database Schema & Row Level Security
-- Safe to run idempotently against any Supabase project.

create extension if not exists "pgcrypto";

-- 1. Learner Profiles (XP, streak, daily goal, streak freezes, onboarding state)
create table if not exists public.learner_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  total_xp integer not null default 0 check (total_xp >= 0),
  daily_goal_xp integer not null default 30 check (daily_goal_xp >= 10),
  current_streak integer not null default 0 check (current_streak >= 0),
  longest_streak integer not null default 0 check (longest_streak >= 0),
  last_active_date date,
  gems integer not null default 50 check (gems >= 0),
  streak_freezes integer not null default 0 check (streak_freezes >= 0),
  unlocked_unit integer not null default 1 check (unlocked_unit between 1 and 3),
  daily_xp_history jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table public.learner_profiles enable row level security;

create policy "Users can read own learner profile"
  on public.learner_profiles for select
  using (auth.uid() = user_id);

create policy "Users can insert own learner profile"
  on public.learner_profiles for insert
  with check (auth.uid() = user_id);

create policy "Users can update own learner profile"
  on public.learner_profiles for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 2. Completed Lessons (Union sync strategy)
create table if not exists public.completed_lessons (
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id text not null,
  best_accuracy numeric(5,2) not null default 100,
  xp_earned integer not null default 15,
  completed_count integer not null default 1,
  completed_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

alter table public.completed_lessons enable row level security;

create policy "Users can read own completed lessons"
  on public.completed_lessons for select
  using (auth.uid() = user_id);

create policy "Users can insert own completed lessons"
  on public.completed_lessons for insert
  with check (auth.uid() = user_id);

create policy "Users can update own completed lessons"
  on public.completed_lessons for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 3. Lexeme SRS State (SM-2 spaced repetition per lexeme, latest updated_at wins)
create table if not exists public.lexeme_srs (
  user_id uuid not null references auth.users(id) on delete cascade,
  lexeme_id text not null,
  repetitions integer not null default 0,
  interval_days integer not null default 0,
  ease_factor numeric(4,2) not null default 2.50,
  next_review_at timestamptz not null default now(),
  correct_count integer not null default 0,
  lapse_count integer not null default 0,
  last_reviewed_at timestamptz not null default now(),
  primary key (user_id, lexeme_id)
);

alter table public.lexeme_srs enable row level security;

create policy "Users can read own lexeme srs"
  on public.lexeme_srs for select
  using (auth.uid() = user_id);

create policy "Users can insert own lexeme srs"
  on public.lexeme_srs for insert
  with check (auth.uid() = user_id);

create policy "Users can update own lexeme srs"
  on public.lexeme_srs for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 4. Content Issue Reports ("Cavabım qəbul edilməli idi")
create table if not exists public.content_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  lesson_id text not null,
  exercise_id text not null,
  user_answer text not null,
  expected_answer text not null,
  reason text default 'my_answer_should_be_accepted',
  created_at timestamptz not null default now()
);

alter table public.content_reports enable row level security;

-- Allow both anonymous and authenticated learners to submit answer reports
create policy "Anyone can insert content reports"
  on public.content_reports for insert
  with check (true);

create policy "Users can view own content reports"
  on public.content_reports for select
  using (auth.uid() = user_id);
