-- ═══════════════════════════════════════════════════════════════════════════
-- Campus Life Naija — user tracking (owner analytics)
-- ───────────────────────────────────────────────────────────────────────────
-- HOW TO RUN: Supabase Dashboard → SQL Editor → New query → paste → Run.
-- Run AFTER 20261224194500_campus_life_init.sql. Safe to re-run.
--
-- What this adds:
--   • profiles.last_seen_at / profiles.session_count — updated by the game
--     each tab session a signed-in player shows up.
--   • analytics_events — anonymous usage events (session_started,
--     character_created, cloud_save_loaded, signed_in). No emails or names
--     are stored; session_id is random per tab.
--
-- Privacy / RLS: players (anon + authenticated) may only INSERT events of
-- the allowed types, and may not read them back. You view the data in the
-- Supabase dashboard (Table Editor / SQL Editor) as project owner, which
-- bypasses RLS. See docs/TRACKING.md for ready-made queries.
-- ═══════════════════════════════════════════════════════════════════════════

create extension if not exists pgcrypto;

-- ── profiles: last seen + session count ────────────────────────────────────
alter table public.profiles
  add column if not exists last_seen_at timestamptz,
  add column if not exists session_count int not null default 0;

-- ── analytics_events ───────────────────────────────────────────────────────
create table if not exists public.analytics_events (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  event_type text not null check (event_type in (
    'session_started', 'character_created', 'cloud_save_loaded', 'signed_in'
  )),
  user_id uuid references auth.users (id) on delete set null,
  session_id text not null,
  metadata jsonb not null default '{}'::jsonb
);

create index if not exists analytics_events_type_created_idx
  on public.analytics_events (event_type, created_at desc);
create index if not exists analytics_events_session_idx
  on public.analytics_events (session_id);

alter table public.analytics_events enable row level security;

-- Insert-only for players. Guests may only log anonymous events
-- (user_id null); signed-in players may only log events as themselves.
-- There is deliberately NO select/update/delete policy for anon or
-- authenticated, so nobody can read the analytics from the game client.
drop policy if exists analytics_events_insert_anon on public.analytics_events;
create policy analytics_events_insert_anon on public.analytics_events
  for insert to anon
  with check (
    user_id is null
    and event_type in ('session_started', 'character_created')
  );

drop policy if exists analytics_events_insert_authenticated on public.analytics_events;
create policy analytics_events_insert_authenticated on public.analytics_events
  for insert to authenticated
  with check (
    (user_id is null or user_id = auth.uid())
    and event_type in (
      'session_started', 'character_created', 'cloud_save_loaded', 'signed_in'
    )
  );

grant insert on public.analytics_events to anon, authenticated;
-- No select grant: the dashboard (service role) reads it, players cannot.
revoke select, update, delete on public.analytics_events from anon, authenticated;
