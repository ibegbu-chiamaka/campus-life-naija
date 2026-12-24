-- ═══════════════════════════════════════════════════════════════════════════
-- Campus Life Naija — initial database schema
-- ───────────────────────────────────────────────────────────────────────────
-- HOW TO RUN (once, in a NEW Supabase project created just for this game):
--   1. supabase.com → New project (do NOT reuse another app's project).
--   2. Dashboard → SQL Editor → New query → paste this whole file → Run.
--   3. Project Settings → API → copy the Project URL and the publishable
--      (anon) key into your hosting env vars:
--        VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY
--   4. Authentication → URL Configuration → add your site URL
--      (e.g. https://your-game.vercel.app) as Site URL + redirect URL,
--      plus http://localhost:5173 for local development.
--
-- The game is fully playable as guest with local saving when these env vars
-- are absent; Supabase only adds optional account + cloud save.
-- Safe to run once on a fresh project. RLS is enabled on every player table
-- with own-row policies; locations/missions are public read-only game data.
-- ═══════════════════════════════════════════════════════════════════════════

create extension if not exists pgcrypto;

-- ── Helpers ────────────────────────────────────────────────────────────────
create or replace function public.cln_set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ── profiles: one row per auth user ────────────────────────────────────────
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.cln_handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_cln on auth.users;
create trigger on_auth_user_created_cln
  after insert on auth.users
  for each row execute function public.cln_handle_new_user();

-- ── characters: student identity & appearance ──────────────────────────────
create table if not exists public.characters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  first_name text not null,
  last_name text not null default '',
  nickname text not null default '',
  gender_presentation text not null default 'Female',
  skin_tone text not null,
  hair_style text not null,
  hair_colour text not null,
  top_colour text not null,
  bottom_colour text not null,
  shoe_colour text not null,
  department text not null,
  personality text not null,
  background text not null check (background in ('comfortable', 'average', 'struggling')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists characters_user_id_idx on public.characters (user_id);

-- ── player_saves: cloud copy of the full game save ─────────────────────────
create table if not exists public.player_saves (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  character_id uuid references public.characters (id) on delete set null,
  save_data jsonb not null,
  day int not null default 1,
  money int not null default 0,
  level int not null default 100,
  semester int not null default 1,
  mission_index int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ── player_stats: needs & academics snapshot ───────────────────────────────
create table if not exists public.player_stats (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  hunger int not null default 78 check (hunger between 0 and 100),
  energy int not null default 85 check (energy between 0 and 100),
  hygiene int not null default 82 check (hygiene between 0 and 100),
  social int not null default 45 check (social between 0 and 100),
  fun int not null default 65 check (fun between 0 and 100),
  comfort int not null default 72 check (comfort between 0 and 100),
  academics int not null default 10 check (academics between 0 and 100),
  gpa numeric(3, 2) not null default 0.50 check (gpa between 0 and 5),
  attendance int not null default 0,
  updated_at timestamptz not null default now()
);

-- ── locations: static campus data (public read) ────────────────────────────
create table if not exists public.locations (
  id text primary key,
  name text not null,
  description text not null default '',
  grid_x int not null,
  grid_y int not null,
  sort_order int not null default 0
);

insert into public.locations (id, name, description, grid_x, grid_y, sort_order) values
  ('gate',      'Main Gate',               'Entry, security, transportation',          34, 34, 1),
  ('admin',     'Administrative Block',    'Registration, admission, student records',  7, 10, 2),
  ('faculty',   'Faculty & Lecture Hall',  'Lectures and departmental activities',     18,  9, 3),
  ('library',   'University Library',      'Studying, research and assignments',       30, 10, 4),
  ('hostel',    'Student Hostel',          'Sleeping, socialising, roommate life',      8, 22, 5),
  ('cafeteria', 'Campus Cafeteria',        'Food, conversations and purchases',        31, 21, 6),
  ('shops',     'Campus Shops',            'Shopping, data, printing and supplies',     7, 33, 7),
  ('sports',    'Sports Complex',          'Games, fitness and competitions',          20, 36, 8),
  ('centre',    'Student Centre',          'Associations, events and social life',     19, 21, 9)
on conflict (id) do nothing;

-- ── inventory ──────────────────────────────────────────────────────────────
create table if not exists public.inventory (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  item_id text not null,
  quantity int not null default 0 check (quantity >= 0),
  updated_at timestamptz not null default now(),
  unique (user_id, item_id)
);
create index if not exists inventory_user_id_idx on public.inventory (user_id);

-- ── transactions: virtual wallet ledger ────────────────────────────────────
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  label text not null,
  amount int not null, -- positive = income, negative = expense (naira)
  game_day int not null default 1,
  created_at timestamptz not null default now()
);
create index if not exists transactions_user_created_idx
  on public.transactions (user_id, created_at desc);

-- ── missions: static story chain (public read) ─────────────────────────────
create table if not exists public.missions (
  id text primary key,
  title text not null,
  hint text not null default '',
  reward int not null default 0,
  sort_order int not null default 0
);

insert into public.missions (id, title, hint, reward, sort_order) values
  ('register',  'Complete your admission registration', 'Go to the Administrative Block and register.', 2000, 1),
  ('hostel',    'Find your hostel',                     'Visit the Student Hostel and settle in.',      1000, 2),
  ('roommate',  'Meet your roommate',                   'Blessing is waiting near the hostel.',         1000, 3),
  ('lecture',   'Attend your first lecture',            'Head to the Faculty & Lecture Hall.',          1500, 4),
  ('friend',    'Make your first campus friend',        'Raise a relationship to 30.',                  1500, 5),
  ('assignment','Do your first assignment',             'Study at the University Library.',             2000, 6),
  ('allowance', 'Manage your first allowance',          'Buy a proper meal at the Cafeteria.',          2000, 7),
  ('test',      'Prepare for your first test',          'Raise academics to 40.',                       5000, 8)
on conflict (id) do nothing;

-- Per-player mission progress
create table if not exists public.player_missions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  mission_id text not null references public.missions (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'active', 'completed')),
  completed_at timestamptz,
  unique (user_id, mission_id)
);
create index if not exists player_missions_user_idx on public.player_missions (user_id);

-- ── relationships: NPC scores ──────────────────────────────────────────────
create table if not exists public.relationships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  npc_id text not null,
  npc_name text not null default '',
  score int not null default 10 check (score between 0 and 100),
  updated_at timestamptz not null default now(),
  unique (user_id, npc_id)
);
create index if not exists relationships_user_idx on public.relationships (user_id);

-- ── updated_at triggers ────────────────────────────────────────────────────
do $$
declare t text;
begin
  foreach t in array array['profiles','characters','player_saves','player_stats','inventory','relationships']
  loop
    execute format('drop trigger if exists %I on public.%I', t || '_set_updated_at', t);
    execute format(
      'create trigger %I before update on public.%I
         for each row execute function public.cln_set_updated_at()',
      t || '_set_updated_at', t);
  end loop;
end;
$$;

-- ── Row Level Security ─────────────────────────────────────────────────────
alter table public.profiles        enable row level security;
alter table public.characters      enable row level security;
alter table public.player_saves    enable row level security;
alter table public.player_stats    enable row level security;
alter table public.locations       enable row level security;
alter table public.inventory       enable row level security;
alter table public.transactions    enable row level security;
alter table public.missions        enable row level security;
alter table public.player_missions enable row level security;
alter table public.relationships   enable row level security;

-- Own-row policies for player tables (profiles keyed by id, rest by user_id)
do $$
declare t text;
begin
  foreach t in array array['characters','player_saves','player_stats','inventory',
                           'transactions','player_missions','relationships']
  loop
    execute format('drop policy if exists %I on public.%I', t || '_select_own', t);
    execute format('drop policy if exists %I on public.%I', t || '_insert_own', t);
    execute format('drop policy if exists %I on public.%I', t || '_update_own', t);
    execute format('drop policy if exists %I on public.%I', t || '_delete_own', t);
    execute format('create policy %I on public.%I for select to authenticated using (auth.uid() = user_id)', t || '_select_own', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (auth.uid() = user_id)', t || '_insert_own', t);
    execute format('create policy %I on public.%I for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id)', t || '_update_own', t);
    execute format('create policy %I on public.%I for delete to authenticated using (auth.uid() = user_id)', t || '_delete_own', t);
  end loop;
end;
$$;

drop policy if exists profiles_select_own on public.profiles;
drop policy if exists profiles_insert_own on public.profiles;
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_select_own on public.profiles
  for select to authenticated using (auth.uid() = id);
create policy profiles_insert_own on public.profiles
  for insert to authenticated with check (auth.uid() = id);
create policy profiles_update_own on public.profiles
  for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

-- Static game data: anyone may read, nobody writes from the client
drop policy if exists locations_read_all on public.locations;
create policy locations_read_all on public.locations for select to anon, authenticated using (true);
drop policy if exists missions_read_all on public.missions;
create policy missions_read_all on public.missions for select to anon, authenticated using (true);

-- ── Grants ─────────────────────────────────────────────────────────────────
grant select on public.locations, public.missions to anon, authenticated;
grant select, insert, update, delete on
  public.profiles, public.characters, public.player_saves, public.player_stats,
  public.inventory, public.transactions, public.player_missions, public.relationships
  to authenticated;
