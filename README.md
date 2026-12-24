# Campus Life Naija 🎓

**Your Admission. Your Hustle. Your Story.**

An isometric 2.5D Nigerian university life-simulation game, set at the fictional
**Naija State University (NSU)**. Create your student, explore campus, attend
lectures, make friends, manage your allowance, and survive first semester —
every decision has a consequence, and every player gets a different story.

Phase 1 is a genuinely playable browser game: **Phaser 3 owns the game world**
(isometric campus, movement, NPCs, collision), **React owns the interface**
(menus, character creator, HUD, phone-style panels), and guests can play instantly in a single tab session, and signing in
(Supabase magic link) saves your story to the cloud.

## What's playable now

- Title screen, admission intro, and a full character creator — name, nickname,
  gender presentation, skin tone, hairstyle/colour, outfit colours, department,
  personality, and starting background (Comfortable ₦80,000 / Average ₦40,000 /
  Struggling ₦15,000), with a live preview.
- An explorable isometric campus: Main Gate, Admin Block, Faculty & Lecture
  Hall, Library, Student Hostel, Cafeteria, Campus Shops, Sports Complex and
  Student Centre — with trees, lamps, paths, depth sorting and collision.
- Movement by **WASD / arrow keys** or **click/tap-to-move** (A\* pathfinding),
  smooth camera follow, mobile-friendly zoom and touch controls.
- 9 named NPC students wandering campus (Blessing your roommate, Tunde, Amara,
  Chidi, Fatima, Seun, Ngozi, Ibrahim, Temi) with dialogue choices that move
  relationship scores, needs and money.
- **Building interiors**: walk through the door of any of the 9 buildings into
  an isometric interior — lecture hall (board, desks, lecturer), library
  shelves and reading tables, hostel beds and your roommate, cafeteria counter,
  shops with a cyber corner, indoor sports court, admin/security desks,
  student-centre couches. Move inside, use furniture/NPCs, exit back to campus.
- Building interactions with real consequences: register at Admin, attend
  lectures, study at the Library, buy jollof at the Cafeteria, shop for data
  and snacks, play football, hang out at the Student Centre, sleep at the
  Hostel (day advances, allowance may land), take a keke from the Main Gate.
- **Impromptu tests**: announced in your class group chat and after lectures —
  take it or dodge it. 5 timed questions from *your* department (+ GST), with
  explanations, grades, GPA effects and test history. Voluntary revision
  quizzes at the Lecture Hall and Library. 115-question bank across all
  10 departments.
- **Phone**: 1:1 chats with all 9 NPCs (they reply), a department class group
  chat with ambient messages and test alerts, and a notifications feed —
  with unread badges.
- **🌍 Live Chat** (signed-in students only): real-time chat with real
  players in Campus General + your department room, online counts, unread
  badges, report/block, profanity masking and slow-mode. Guests see a
  locked sign-in prompt. Moderation guide: [docs/LIVE_CHAT.md](docs/LIVE_CHAT.md).
- HUD with portrait, day/clock, wallet, six decaying needs (Hunger, Energy,
  Hygiene, Social, Fun, Comfort), mood, and a mission tracker.
- **5 story chapters** (24 missions) with tracked objectives, progress bars,
  ₦ rewards and a reputation stat, plus 3 daily + 1 weekly rotating missions
  and 6 choice storylines (lend a friend, rumour, party vs test, lost wallet…).
- **Campus events calendar**: Freshers Orientation (Day 2), Departmental Week,
  Inter-Faculty Sports, Cultural Day, Talent Show, Association Elections,
  Campus Party and End-of-Semester Celebration every 14 days — register, go
  to the venue on the day, attend and choose how you spend it.
- **Shopping & wardrobe**: 42-item catalogue (ankara, senator wear, sneakers,
  bags, textbooks, power bank, earbuds, food, furniture…) across 6 shop
  sections; buy at Campus Shops or order by phone for next-day delivery.
  Equip outfits in the Wardrobe — your character's look changes in-world.
  Furniture can be placed/removed in your room.
- Panels: Profile (reputation, needs %), Academics, Wallet + Side Hustles,
  Phone (campus chats/class group/live chat/notifications), Bag/Shop/Wardrobe, Map,
  Missions (story chapters / daily & weekly / events calendar).
- Random campus events: allowance alerts, cracked phone screen, surprise
  tests, rain, free hostel rice, friends asking to borrow.
- **Guest vs cloud saving** — like most LLM platforms: guests play in one
  tab session, and refreshing or closing the tab starts afresh. Sign in
  (magic link) and your story autosaves to the cloud, following you across
  devices. A saved story from a previous play can only be continued by
  signing in (claiming it into a cloud account) or discarded — there is
  no continue-as-guest; guest play always starts afresh. Only settings (music/sound) persist on the device.

## Controls

| Action | Desktop | Mobile |
| --- | --- | --- |
| Move | WASD / arrow keys, or click a spot | Tap a spot |
| Interact / talk | Walk close, press **E** or click the prompt | Tap the prompt, or tap a student |
| Panels | Bottom toolbar | Bottom toolbar |

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build into dist/
npm run preview    # preview the production build
```

No environment variables are needed to play — guest mode (single tab
session, resets on refresh) is the default. Add the Supabase variables
below to enable sign-in, cloud saving and user tracking.

## Host it on Vercel

1. Go to [vercel.com](https://vercel.com) → **Add New → Project** → import this
   GitHub repository.
2. Framework preset: **Vite** (auto-detected). Build command `npm run build`,
   output directory `dist` (a `vercel.json` with the SPA rewrite is included).
3. Deploy. The game is live and fully playable as guest immediately.
4. (For sign-in + cloud save) Add the two environment variables below in
   **Project → Settings → Environment Variables**, then redeploy.

## Economy & accommodation (Phases 8–9)

Needs show exact percentages in the HUD/Profile. Wallet tracks categorised
income/expenses, weekly allowance by background, and a savings goal.
Side hustles (Wallet → Side hustles): tutoring, freelance design, snack
selling, campus delivery, part-time shifts. Accommodation (Profile or
Hostel/Admin → Accommodation): four housing types with fees that affect
sleep/comfort/transport, roommate interactions/events, and furniture you
can buy and see in your room.

## Supabase sign-in, cloud save & user tracking

Use a **new Supabase project created just for this game** — don't reuse
another app's project.

1. [supabase.com](https://supabase.com) → **New project**.
2. **SQL Editor → New query** → paste
   [`supabase/migrations/20261224194500_campus_life_init.sql`](supabase/migrations/20261224194500_campus_life_init.sql)
   → **Run**. This creates `profiles`, `characters`, `player_saves`,
   `player_stats`, `locations` (seeded), `inventory`, `transactions`,
   `missions` (seeded), `player_missions` and `relationships`, with RLS
   own-row policies.
3. **Project Settings → API** → copy the Project URL and publishable (anon) key
   into your environment (Vercel env vars, or a local `.env` based on
   `.env.example` — never commit real keys):

   ```bash
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
   ```

4. **Authentication → URL Configuration** → set the Site URL to your deployed
   URL and add it (plus `http://localhost:5173`) as redirect URLs, so magic
   links land back in the game.
5. Also run
   [`supabase/migrations/20261224221000_user_tracking.sql`](supabase/migrations/20261224221000_user_tracking.sql)
   in the SQL Editor to enable owner analytics (last-seen/session counts +
   anonymous usage events). The game works fine before you run it —
   tracking just stays silent.
6. Also run
   [`supabase/migrations/20261224230000_live_chat.sql`](supabase/migrations/20261224230000_live_chat.sql)
   to enable 🌍 Live Chat (real-player rooms, signed-in only). Until then
   players see "launching soon" and nothing breaks. Do **not** run the old
   `20261224210000_chat_future.sql` sketch — it is superseded.
7. In-game: **Sign in / Load cloud save** on the menu (or **Profile →
   Cloud save**) → enter your email → click the magic link. From then on
   your story autosaves to the cloud; a guest session in progress moves
   into your account on sign-in.

### Tracking your users

See **[docs/TRACKING.md](docs/TRACKING.md)**: where to see registered
accounts (Authentication → Users), recently active players (`profiles`
last-seen/session count), cloud saves (`player_saves`), and ready-made SQL
for sessions per day, guest vs signed-in, characters created and popular
departments. Events store no emails or names, and players cannot read the
analytics table — only you, in the dashboard.

## Project structure

```
src/
  App.tsx                        Menus, creator, HUD, panels, game systems
  styles.css                     All UI styling (responsive, mobile-first HUD)
  components/CharacterPreview.tsx  Live SVG character preview
  components/PhonePanel.tsx        Phone: campus chats, class group, live chat, notifications
  components/LiveChat.tsx          Real-player live chat (Supabase Realtime)
  components/QuizModal.tsx         Timed quiz + results
  game/
    data.ts                      Types, world layout, NPCs, missions, items, save migration
    CampusScene.ts               Phaser isometric campus (rendering, A*, NPC AI)
    InteriorScene.ts             Phaser building interiors
    questions.ts                 Quiz banks per department + GST
    chatData.ts                  NPC chat seeds/replies, group chat content
    createGame.ts                Phaser boot + React bridge
  lib/supabase.ts                Supabase client (null if env vars absent)
  lib/tracking.ts                Anonymous usage events + profile last-seen
supabase/migrations/             Database schema for a fresh Supabase project
```

Game logic (economy, needs, missions, relationships) is kept separate from
rendering so future multiplayer or new systems don't require a rebuild.

## Roadmap

See [ROADMAP.md](ROADMAP.md) for Emily's full 14-phase master roadmap with
per-phase status. Next up: lecture timetable & assignments, side hustles,
hostel allocation/customisation, story chapters, then semester progression
toward graduation.

## Notes

- All characters, the university, and prices are fictional and made with love
  for Nigerian campus culture.
- The repo is private by default to protect the project's IP; make it public
  whenever you're ready to share.
