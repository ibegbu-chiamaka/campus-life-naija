# Tracking your players 📊

Campus Life Naija keeps track of who is using the platform in your Supabase
project. Guests play in a single tab session (refresh = start afresh);
only signed-in players keep progress, in their cloud save. This page shows
where to see your users and how many people are playing.

## One-time setup

Run the tracking migration once in **Supabase Dashboard → SQL Editor**:

```
supabase/migrations/20261224221000_user_tracking.sql
```

(after the initial `20261224194500_campus_life_init.sql`). Until you run
it, the game still works perfectly — tracking calls just fail silently.

## Where to look (no SQL needed)

| Question | Where |
| --- | --- |
| Who has an account? | **Authentication → Users** — every signed-up email, created date, last sign-in |
| Who played recently / how often? | **Table Editor → `profiles`** — `last_seen_at` and `session_count` per signed-in player |
| How many saved stories exist? | **Table Editor → `player_saves`** — one row per player with a cloud save (day, money shown) |
| Raw usage events | **Table Editor → `analytics_events`** — one row per event (see below) |

## What gets recorded

Events in `analytics_events` (no emails, no names — `session_id` is a
random ID per browser tab):

- `session_started` — someone opened the game; `metadata.signed_in` says
  whether they were signed in or a guest.
- `character_created` — a new student was created; `metadata.department`
  only.
- `signed_in` — a player completed magic-link sign-in.
- `cloud_save_loaded` — a signed-in player's cloud save was loaded.

Players can only *insert* these events from the game; row-level security
gives them no way to read the table. You read it here in the dashboard as
project owner.

## Ready-made queries

Paste any of these into **SQL Editor → New query → Run**.

### Sessions per day (last 14 days), guest vs signed-in

```sql
select
  date_trunc('day', created_at)::date as day,
  count(*) filter (where (metadata ->> 'signed_in')::boolean)     as signed_in_sessions,
  count(*) filter (where not (metadata ->> 'signed_in')::boolean) as guest_sessions,
  count(*)                                                         as total_sessions
from public.analytics_events
where event_type = 'session_started'
  and created_at >= now() - interval '14 days'
group by 1
order by 1 desc;
```

### Characters created per day + most popular departments

```sql
select date_trunc('day', created_at)::date as day, count(*) as characters_created
from public.analytics_events
where event_type = 'character_created'
group by 1
order by 1 desc;

select metadata ->> 'department' as department, count(*) as students
from public.analytics_events
where event_type = 'character_created'
group by 1
order by 2 desc;
```

### Sign-ins and cloud loads per day

```sql
select
  date_trunc('day', created_at)::date as day,
  count(*) filter (where event_type = 'signed_in')         as sign_ins,
  count(*) filter (where event_type = 'cloud_save_loaded') as cloud_loads
from public.analytics_events
where event_type in ('signed_in', 'cloud_save_loaded')
group by 1
order by 1 desc;
```

### Your registered players at a glance

```sql
select
  (select count(*) from auth.users)        as registered_accounts,
  (select count(*) from public.player_saves) as players_with_cloud_save,
  (select count(*) from public.profiles
     where last_seen_at >= now() - interval '7 days') as active_signed_in_last_7_days;
```

### Most active signed-in players

```sql
select id, display_name, session_count, last_seen_at, created_at
from public.profiles
order by session_count desc, last_seen_at desc nulls last
limit 50;
```

### Guest → signed-in conversion (rough)

How many tab sessions stayed guest vs how many sign-ins happened, per day.
A guest who signs in via magic link lands in a fresh tab session, so treat
this as a trend, not an exact funnel.

```sql
select
  date_trunc('day', created_at)::date as day,
  count(*) filter (where event_type = 'session_started'
                     and not (metadata ->> 'signed_in')::boolean) as guest_sessions,
  count(*) filter (where event_type = 'signed_in')                as sign_ins
from public.analytics_events
group by 1
order by 1 desc;
```
