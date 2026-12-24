# 🌍 Live Chat — owner & moderation guide

Real-player chat for **signed-in students only**. Guests see a locked
"Sign in to join live chat" view and have no database access at all.

## Rooms

- **Campus General** (`general`) — everybody.
- **Department rooms** (`dept:<slug>`, e.g. `dept:computer-science`) — the
  player joins their own character's department room.

Messages show the character nickname + department tag. History loads the
last 100 messages per room; new messages arrive in real time (Supabase
Realtime), with a presence-based "online here" count and unread badges.

## One-time setup

Run [`supabase/migrations/20261224230000_live_chat.sql`](../supabase/migrations/20261224230000_live_chat.sql)
in the Supabase **SQL Editor**. Until you do, signed-in players see a
friendly "Live chat is launching soon" message and nothing breaks.

> ⚠️ Do **not** run the old sketch `20261224210000_chat_future.sql` — it is
> superseded. The live-chat migration adapts its tables if it was ever run.

## Built-in safety

- **Signed-in only** (RLS: no anon access; players post only as themselves).
- **Rate limit** in the database: 1 message per 2 seconds, max 30/minute.
- **500-character** limit; display names capped at 40 characters.
- **Report** button on every message (Spam / Harassment / Inappropriate /
  Scam / Other). Players cannot read reports — only you can.
- **Block** button: blocked students' messages are hidden for the blocker
  (stored in `chat_blocks`, with a device fallback). Unblock from the 🚫 list.
- **Profanity masking** in the client (small built-in list).
- **Link warnings** under messages containing links.
- Players can **delete their own** messages (soft delete).

## Moderating from the Supabase dashboard

**See recent reports** (SQL Editor):

```sql
select r.created_at, r.reason, m.room, m.display_name, m.body, m.user_id
from public.chat_reports r
join public.chat_messages m on m.id = r.message_id
order by r.created_at desc
limit 50;
```

**See recent messages in a room:**

```sql
select created_at, display_name, department, body, user_id
from public.chat_messages
where room = 'general' and deleted_at is null
order by created_at desc
limit 100;
```

**Remove a message** (soft delete — disappears from the game immediately):

```sql
update public.chat_messages
set deleted_at = now()
where id = '<message-id>';
```

**Remove everything a user posted:**

```sql
update public.chat_messages
set deleted_at = now()
where user_id = '<user-id>' and deleted_at is null;
```

**Find who a user is:** the `user_id` matches **Authentication → Users**
(email, created date, last sign-in).

**Ban a player:** Authentication → Users → select the user → **Ban user**
(or delete the user). Banned/deleted users can no longer sign in, so they
cannot chat or load their cloud save. There is no in-game ban list yet —
the dashboard is the control panel.

## Chat activity in analytics

Each sent message logs a count-only `chat_message_sent` analytics event
(room type only — no message text, no names). See
[TRACKING.md](TRACKING.md) for queries, e.g. messages per day.

## Not yet included

- Direct messages (1:1 real-player DMs) — rooms only for now.
- Image/file sharing, voice notes, typing indicators for live chat.
- In-game admin/moderator roles — moderation is via the dashboard.
