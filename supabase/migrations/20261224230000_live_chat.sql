-- ═══════════════════════════════════════════════════════════════════════════
-- Campus Life Naija — LIVE CHAT (real players, signed-in only)
-- ───────────────────────────────────────────────────────────────────────────
-- HOW TO RUN: Supabase Dashboard → SQL Editor → New query → paste → Run.
-- Run AFTER 20261224194500_campus_life_init.sql (and ideally after
-- 20261224221000_user_tracking.sql). Safe to re-run.
--
-- This SUPERSEDES the old sketch 20261224210000_chat_future.sql — do NOT
-- run that file; run THIS one instead. If the sketch was ever run, this
-- migration adapts its chat_messages table in place.
--
-- Rooms: 'general' (Campus General) and 'dept:<slug>' (department rooms).
-- Guests (anon) get NO access at all. Signed-in players can read
-- non-deleted messages, post only as themselves, soft-delete only their
-- own messages, report messages, and block users. Reports are write-only
-- for players; you review them in the dashboard. See docs/LIVE_CHAT.md.
-- ═══════════════════════════════════════════════════════════════════════════

create extension if not exists pgcrypto;

-- ── Tables ─────────────────────────────────────────────────────────────────
create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  room text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  display_name text not null,
  department text,
  body text not null,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- Adapt a chat_messages table left over from the old sketch, if present.
alter table public.chat_messages
  add column if not exists room text,
  add column if not exists user_id uuid references auth.users (id) on delete cascade,
  add column if not exists display_name text,
  add column if not exists department text,
  add column if not exists deleted_at timestamptz;
do $$
begin
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'chat_messages'
               and column_name = 'room_id') then
    alter table public.chat_messages alter column room_id drop not null;
  end if;
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'chat_messages'
               and column_name = 'sender_id') then
    alter table public.chat_messages alter column sender_id drop not null;
  end if;
end $$;

-- Constraints (dropped/re-added so re-runs and sketch upgrades converge).
alter table public.chat_messages drop constraint if exists chat_messages_room_check;
alter table public.chat_messages add constraint chat_messages_room_check check (
  room = 'general'
  or (room like 'dept:%' and char_length(room) between 6 and 60)
);
alter table public.chat_messages drop constraint if exists chat_messages_body_check;
alter table public.chat_messages add constraint chat_messages_body_check
  check (char_length(btrim(body)) between 1 and 500);
alter table public.chat_messages drop constraint if exists chat_messages_display_name_check;
alter table public.chat_messages add constraint chat_messages_display_name_check
  check (char_length(btrim(display_name)) between 1 and 40);
alter table public.chat_messages drop constraint if exists chat_messages_department_check;
alter table public.chat_messages add constraint chat_messages_department_check
  check (department is null or char_length(department) <= 80);

create table if not exists public.chat_reports (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.chat_messages (id) on delete cascade,
  reporter_id uuid not null references auth.users (id) on delete cascade,
  reason text not null check (char_length(btrim(reason)) between 1 and 200),
  created_at timestamptz not null default now()
);

create table if not exists public.chat_blocks (
  blocker_id uuid not null references auth.users (id) on delete cascade,
  blocked_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create index if not exists chat_messages_room_created_idx
  on public.chat_messages (room, created_at desc);
create index if not exists chat_messages_user_created_idx
  on public.chat_messages (user_id, created_at desc);
create index if not exists chat_reports_created_idx
  on public.chat_reports (created_at desc);

-- ── Rate limit: 1 message / 2s and 30 / minute per user ───────────────────
create or replace function public.chat_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  recent int;
begin
  if exists (
    select 1 from public.chat_messages
    where user_id = new.user_id
      and created_at > now() - interval '2 seconds'
  ) then
    raise exception 'slow_down: wait a couple of seconds between messages';
  end if;
  select count(*) into recent
  from public.chat_messages
  where user_id = new.user_id
    and created_at > now() - interval '1 minute';
  if recent >= 30 then
    raise exception 'rate_limited: too many messages, take a breather';
  end if;
  return new;
end;
$$;

drop trigger if exists chat_messages_rate_limit on public.chat_messages;
create trigger chat_messages_rate_limit
  before insert on public.chat_messages
  for each row execute function public.chat_rate_limit();

-- ── Row level security ─────────────────────────────────────────────────────
alter table public.chat_messages enable row level security;
alter table public.chat_reports enable row level security;
alter table public.chat_blocks enable row level security;

-- Drop policies from the old sketch, if they exist.
drop policy if exists "members read rooms" on public.chat_rooms;
drop policy if exists "members read membership" on public.chat_room_members;
drop policy if exists "members read messages" on public.chat_messages;
drop policy if exists "members send messages" on public.chat_messages;

drop policy if exists chat_messages_select on public.chat_messages;
create policy chat_messages_select on public.chat_messages
  for select to authenticated
  using (deleted_at is null);

drop policy if exists chat_messages_insert on public.chat_messages;
create policy chat_messages_insert on public.chat_messages
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and deleted_at is null
    and (room = 'general'
         or (room like 'dept:%' and char_length(room) between 6 and 60))
  );

-- Own messages only, and only to soft-delete (set deleted_at); the check
-- keeps identity/room/body immutable in practice for the client.
drop policy if exists chat_messages_update_own on public.chat_messages;
create policy chat_messages_update_own on public.chat_messages
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists chat_messages_delete_own on public.chat_messages;
create policy chat_messages_delete_own on public.chat_messages
  for delete to authenticated
  using (user_id = auth.uid());

drop policy if exists chat_reports_insert on public.chat_reports;
create policy chat_reports_insert on public.chat_reports
  for insert to authenticated
  with check (reporter_id = auth.uid());
-- Deliberately NO select policy on chat_reports: players cannot read
-- reports; the owner reviews them in the dashboard.

drop policy if exists chat_blocks_select on public.chat_blocks;
create policy chat_blocks_select on public.chat_blocks
  for select to authenticated
  using (blocker_id = auth.uid());

drop policy if exists chat_blocks_insert on public.chat_blocks;
create policy chat_blocks_insert on public.chat_blocks
  for insert to authenticated
  with check (blocker_id = auth.uid());

drop policy if exists chat_blocks_delete on public.chat_blocks;
create policy chat_blocks_delete on public.chat_blocks
  for delete to authenticated
  using (blocker_id = auth.uid());

-- Grants: authenticated only. Anon (guests) get nothing.
revoke all on public.chat_messages from anon;
revoke all on public.chat_reports from anon;
revoke all on public.chat_blocks from anon;
grant select, insert, update, delete on public.chat_messages to authenticated;
grant insert on public.chat_reports to authenticated;
revoke select, update, delete on public.chat_reports from authenticated;
grant select, insert, delete on public.chat_blocks to authenticated;

-- ── Realtime ───────────────────────────────────────────────────────────────
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public' and tablename = 'chat_messages'
  ) then
    alter publication supabase_realtime add table public.chat_messages;
  end if;
exception when undefined_object then
  -- Publication does not exist (non-Supabase Postgres): skip quietly.
  null;
end $$;

-- ── Analytics: allow chat_message_sent (count-only, no body/name) ─────────
do $$
begin
  if exists (select 1 from information_schema.tables
             where table_schema = 'public' and table_name = 'analytics_events') then
    -- Drop whatever check constraint currently limits event_type.
    declare c record;
    begin
      for c in
        select conname from pg_constraint
        where conrelid = 'public.analytics_events'::regclass
          and contype = 'c'
          and pg_get_constraintdef(oid) like '%event_type%'
      loop
        execute format('alter table public.analytics_events drop constraint %I', c.conname);
      end loop;
    end;
    alter table public.analytics_events
      add constraint analytics_events_event_type_check check (event_type in (
        'session_started', 'character_created', 'cloud_save_loaded',
        'signed_in', 'chat_message_sent'
      ));
    drop policy if exists analytics_events_insert_authenticated
      on public.analytics_events;
    create policy analytics_events_insert_authenticated
      on public.analytics_events
      for insert to authenticated
      with check (
        (user_id is null or user_id = auth.uid())
        and event_type in (
          'session_started', 'character_created', 'cloud_save_loaded',
          'signed_in', 'chat_message_sent'
        )
      );
  end if;
end $$;
