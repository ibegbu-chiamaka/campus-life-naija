# Campus Life Naija 🎓

**Your Admission. Your Hustle. Your Story.**

An isometric 2.5D Nigerian university life-simulation game, set at the fictional
**Naija State University (NSU)**. Create your student, explore campus, attend
lectures, make friends, manage your allowance, and survive first semester —
every decision has a consequence, and every player gets a different story.

Phase 1 is a genuinely playable browser game: **Phaser 3 owns the game world**
(isometric campus, movement, NPCs, collision), **React owns the interface**
(menus, character creator, HUD, phone-style panels), and saving works out of
the box as guest. Supabase cloud save is optional.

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
  with unread badges. (Real-player chat comes with multiplayer.)
- HUD with portrait, day/clock, wallet, six decaying needs (Hunger, Energy,
  Hygiene, Social, Fun, Comfort), mood, and a mission tracker.
- An 8-mission first-semester story chain with rewards, then free play.
- Panels: Profile, Academics (courses, GPA, credit units, test history),
  Wallet (transaction log), Phone (chats/group/notifications), Bag/inventory,
  Map (walk-to or go-to), Missions.
- Random campus events: allowance alerts, cracked phone screen, surprise
  tests, rain, free hostel rice, friends asking to borrow.
- **Autosave to localStorage** — refresh and Continue exactly where you left
  off. Optional Supabase magic-link sign-in + cloud save when configured.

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

No environment variables are needed to play — guest mode with local saving is
the default.

## Host it on Vercel

1. Go to [vercel.com](https://vercel.com) → **Add New → Project** → import this
   GitHub repository.
2. Framework preset: **Vite** (auto-detected). Build command `npm run build`,
   output directory `dist` (a `vercel.json` with the SPA rewrite is included).
3. Deploy. The game is live and fully playable as guest immediately.
4. (Optional, for cloud save) Add the two environment variables below in
   **Project → Settings → Environment Variables**, then redeploy.

## Economy & accommodation (Phases 8–9)

Needs show exact percentages in the HUD/Profile. Wallet tracks categorised
income/expenses, weekly allowance by background, and a savings goal.
Side hustles (Wallet → Side hustles): tutoring, freelance design, snack
selling, campus delivery, part-time shifts. Accommodation (Profile or
Hostel/Admin → Accommodation): four housing types with fees that affect
sleep/comfort/transport, roommate interactions/events, and furniture you
can buy and see in your room.

## Optional: Supabase cloud save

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
5. In-game: **Profile → Cloud save** → enter your email, click the magic link,
   then **Save to cloud / Load from cloud**.

## Project structure

```
src/
  App.tsx                        Menus, creator, HUD, panels, game systems
  styles.css                     All UI styling (responsive, mobile-first HUD)
  components/CharacterPreview.tsx  Live SVG character preview
  components/PhonePanel.tsx        Phone: chats, class group, notifications
  components/QuizModal.tsx         Timed quiz + results
  game/
    data.ts                      Types, world layout, NPCs, missions, items, save migration
    CampusScene.ts               Phaser isometric campus (rendering, A*, NPC AI)
    InteriorScene.ts             Phaser building interiors
    questions.ts                 Quiz banks per department + GST
    chatData.ts                  NPC chat seeds/replies, group chat content
    createGame.ts                Phaser boot + React bridge
  lib/supabase.ts                Optional Supabase client (null in guest mode)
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
