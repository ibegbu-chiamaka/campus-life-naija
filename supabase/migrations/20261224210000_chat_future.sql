-- Campus Life Naija — FUTURE real-player chat tables (multiplayer phase).
-- ⚠️ NOT YET ACTIVATED: the game currently uses NPC/class group chat stored
-- in the save JSON. Do not run this until real-player messaging is built;
-- it is kept here so the schema direction is agreed in advance.

create table if not exists public.chat_rooms (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('dm', 'class_group', 'association')),
  title text not null,
  department text,
  created_at timestamptz not null default now()
);

create table if not exists public.chat_room_members (
  room_id uuid not null references public.chat_rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  last_read_at timestamptz,
  primary key (room_id, user_id)
);

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.chat_rooms(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index if not exists chat_messages_room_created_idx
  on public.chat_messages (room_id, created_at desc);

alter table public.chat_rooms enable row level security;
alter table public.chat_room_members enable row level security;
alter table public.chat_messages enable row level security;

-- Members can read their rooms/messages and post as themselves.
create policy "members read rooms" on public.chat_rooms
  for select to authenticated using (
    exists (select 1 from public.chat_room_members m
            where m.room_id = id and m.user_id = auth.uid()));
create policy "members read membership" on public.chat_room_members
  for select to authenticated using (user_id = auth.uid());
create policy "members read messages" on public.chat_messages
  for select to authenticated using (
    exists (select 1 from public.chat_room_members m
            where m.room_id = room_id and m.user_id = auth.uid()));
create policy "members send messages" on public.chat_messages
  for insert to authenticated with check (
    sender_id = auth.uid() and
    exists (select 1 from public.chat_room_members m
            where m.room_id = room_id and m.user_id = auth.uid()));
