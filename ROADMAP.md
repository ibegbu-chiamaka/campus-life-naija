# Campus Life Naija — Master Roadmap

Emily's 14-phase master development roadmap (v1.0), tracked against what is
actually playable in this repo. Rule: build in stages, test before expanding,
never rebuild working systems.

| Phase | Focus | Status |
| --- | --- | --- |
| 1 | Project foundation (React + Phaser 3 + TypeScript + Supabase) | ✅ Done — live on Vercel |
| 2 | Main menu & admission experience | ✅ Done — title, intro, admission letter intro, cloud sign-in on menu |
| 3 | Character creation | ✅ Done — appearance, clothing colours, department, personality, background |
| 4 | Campus world & movement | ✅ Done — isometric campus, WASD/tap-to-move, A* pathfinding, collision, camera |
| 5 | Campus locations & interactions | ✅ Done — 9 buildings with **playable interiors** (enter, walk inside, furniture/NPCs, exit), dialogue, transactions |
| 6 | Student profile, time & needs | ✅ Done — HUD, 6 needs, mood, day/clock, notifications feed |
| 7 | Academic & examination system | 🟡 In progress — courses/GPA/attendance + **impromptu tests & revision quizzes with real questions per department**; timetable, assignments, exam week, semester results pending |
| 8 | Finance & student economy | ✅ Done — categorised wallet (income/expenses/by-category), weekly allowance by background + delay events, savings goal, 5 playable side hustles (tutoring, freelance design, snack selling, campus delivery, part-time shifts), expense scenarios |
| 9 | Hostel & accommodation | ✅ Done — 4 accommodation types with semester fees/room assignment affecting sleep, comfort, hygiene, transport & events; roommate traits/interactions/events; furniture customisation drawn in the room interior |
| 10 | Relationships & social life | 🟡 In progress — relationship scores, dialogue, **phone with 1:1 NPC chats, class group chat, notifications**; romance/rivals/associations depth pending |
| 11 | Missions, stories & events | ✅ Done — 5 story chapters (24 missions with tracked objectives/rewards/reputation), 3 daily + 1 weekly rotating missions with claimable rewards, 6 choice storylines, 8-event campus calendar (orientation → end-of-semester) with registration, venue attendance and group-chat gist |
| 12 | Inventory, shopping & customisation | ✅ Done — 42-item catalogue across 6 shop sections, quantities, phone ordering with next-day delivery, categorised bag with use/sell, wardrobe equip (top/bottom/shoes/bag) reflected on the character in campus + interiors, furniture place/remove with comfort only when placed |
| 13 | Progression, semesters & graduation | ⬜ Pending — levels 100–500, semester results, achievements, graduation |
| 14 | Polish, optimisation & release | 🟡 Ongoing — procedural music/SFX, mobile layout; sprite art, day/night, performance, landing page pending |

## Emily's additions (this phase)

- **Building interiors** — entering a building fades into an isometric interior
  (lecture hall with board/desks/lecturer, library shelves, hostel beds,
  cafeteria counter, shops + cyber corner, sports court, admin/security desks,
  student centre couches). Actions happen inside; exit door returns to campus.
- **Impromptu tests** — announced in the class group chat and after lectures;
  the player chooses to take or dodge. 5 timed questions from their own
  department (+ GST), explanations, grade, GPA/academics effects, test history.
  Voluntary revision quizzes at the Lecture Hall and Library.
- **Phone chat** — 1:1 chats with all 9 NPCs (keyword-aware replies, typing
  indicator), department class group chat with ambient messages and test
  alerts, and a notifications feed. Unread badges throughout.
  Real-player messaging is **not** faked: 🌍 Live Chat (signed-in only,
  Campus General + department rooms, realtime, presence, report/block)
  runs on `supabase/migrations/20261224230000_live_chat.sql`, which
  supersedes the old `20261224210000_chat_future.sql` sketch (do not run
  the sketch). See docs/LIVE_CHAT.md.

## After the 14 phases

Multiplayer campus meetups (live chat rooms shipped; DMs/meetups next), student politics & elections,
advanced entrepreneurship, expanded off-campus town, post-graduation life.

## Database direction

Shared model per the roadmap (profiles, characters, player_saves, stats,
courses, registrations, timetable, attendance, assignments, examinations,
results, wallets, transactions, items, inventory, accommodations,
relationships, NPCs, messages, missions, events, achievements) with RLS
own-row policies. Current live schema: core tables + seeded locations/missions;
cloud save syncs the full save JSON. New tables are added per phase, never
duplicated.

## Phase 8 + 9 update

- **Needs percentages** — every need (Hunger, Energy, Hygiene, Social, Fun,
  Comfort) shows its exact % in the HUD and Profile, colour-coded when low.
- **Economy** — weekly allowance (₦25k/₦15k/₦8k by background, occasional
  delay with borrow/call-home/manage choices), categorised transactions,
  income/expense totals, savings goal with % progress, and five hustles with
  daily limits and energy costs. Every balance change writes a transaction.
- **Accommodation** — University Hostel ₦15k, Private Hostel ₦45k, Shared
  Off-Campus ₦60k (+₦400/day transport), Private Apartment ₦120k
  (+₦600/day). Existing players keep University Hostel free; switching pays
  the semester fee. Roommate events (food, noise, NEPA, water, visitors,
  cleaning) and 7 buyable furniture items that appear in your room.

## Phase 11 + 12 update

- **Story chapters** — Chapter 1 Freshman Arrival (original 8 missions) plus
  Chapters 2–5 (Finding Your Feet, Campus Life, Academic Pressure, The
  University Experience): 16 more missions whose objectives track real
  actions (lectures, study, hustles, events, quizzes, savings, reputation),
  with progress bars, ₦ rewards, reputation gains and chapter celebrations
  announced in the class group chat.
- **Daily & weekly missions** — 3 rotating daily objectives and 1 weekly
  objective, progress tracked from action counters, rewards claimed in the
  Missions panel.
- **Choice storylines** — lend-a-friend, rumour, party vs test, assignment
  help, association invite, lost wallet: choices move money, relationships,
  reputation, mood and academics, with follow-up notifications/gist.
- **Campus events calendar** — Freshers Orientation (Day 2), Departmental
  Week, Inter-Faculty Sports, Cultural Day, Talent Show, Association
  Elections, Campus Party, End-of-Semester Celebration, repeating every
  14 days. Register for reminders, go to the venue on the day, attend and
  choose how you spend it (prizes at Talent/Sports).
- **Shopping & wardrobe** — 42 items (ankara/senator wear, sneakers, bags,
  textbooks/past questions with study boosts, power bank, earbuds, food,
  toiletries, furniture) in Supermarket/Clothing/Bookshop/Electronics/
  Food/Personal Care sections at the Campus Shops or Bag → Shop. Buy in
  person or order by phone (+₦500, arrives tomorrow). Equip outfits in the
  Wardrobe; your character's look updates on campus and indoors. Furniture
  can be placed/removed in your room; comfort bonus only while placed.
- **Reputation** stat shown in Profile, earned from missions, events,
  storylines and good test scores.

## Guest/cloud persistence + user tracking update

- **Guests are session-only** (like LLM platforms): progress lives in memory
  for one tab session; refresh or closing the tab starts afresh. Continue
  only resumes the current tab's in-progress session ("Resume session")
  or a signed-in cloud save — never a previous guest play.
- **Signed-in players** (magic link) get cloud autosave (throttled, plus
  flush on tab hide/close), auto-load on sign-in, and a "☁️ Saved to cloud"
  indicator. A guest session in progress uploads on sign-in (confirming
  before replacing an existing cloud save).
- **Legacy device saves** are never silently deleted, but there is no
  continue-as-guest: sign in to claim the story into a cloud account and
  continue it, or discard it and start afresh as guest. If a cloud save already
  exists, cloud wins with a notice (unless the player explicitly claimed).
- **User tracking for the owner**: `profiles.last_seen_at` /
  `session_count` plus an insert-only `analytics_events` table
  (session_started guest vs signed-in, character_created by department,
  signed_in, cloud_save_loaded; no emails/names, players cannot read it).
  Migration `20261224221000_user_tracking.sql`; queries in `docs/TRACKING.md`.
  Tracking fails silently until the migration is run.
