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
| 8 | Finance & student economy | 🟡 Partial — wallet, transactions, allowance, expenses, volunteer stipend; side hustles/businesses pending |
| 9 | Hostel & accommodation | 🟡 Partial — hostel interior, roommate, sleep/bathe/tidy; allocation choices, room customisation pending |
| 10 | Relationships & social life | 🟡 In progress — relationship scores, dialogue, **phone with 1:1 NPC chats, class group chat, notifications**; romance/rivals/associations depth pending |
| 11 | Missions, stories & events | 🟡 Partial — 8-mission first-semester chain, random events, choice consequences; chapters/daily missions/campus events pending |
| 12 | Inventory, shopping & customisation | 🟡 Partial — bag, usable items, campus shops; clothing equip, furniture placement pending |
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
  Real-player messaging is multiplayer and deliberately **not** faked;
  `supabase/migrations/20261224210000_chat_future.sql` sketches the future
  tables (not yet activated).

## After the 14 phases

Multiplayer campus (real-player chat/meetups), student politics & elections,
advanced entrepreneurship, expanded off-campus town, post-graduation life.

## Database direction

Shared model per the roadmap (profiles, characters, player_saves, stats,
courses, registrations, timetable, attendance, assignments, examinations,
results, wallets, transactions, items, inventory, accommodations,
relationships, NPCs, messages, missions, events, achievements) with RLS
own-row policies. Current live schema: core tables + seeded locations/missions;
cloud save syncs the full save JSON. New tables are added per phase, never
duplicated.
