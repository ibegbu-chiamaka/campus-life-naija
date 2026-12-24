// ─────────────────────────────────────────────────────────────────────────────
// storyData.ts — Chapters 2–5 story content for Campus Life Naija.
//
// This module is deliberately self-contained (no imports) so the App layer can
// wire it into the save state however it likes. The shapes here mirror the
// existing save fields:
//   day, minutes, money, academics, attendance,
//   relationships: Record<string, number>, flags: Record<string, boolean>,
//   savings: { saved }, stats: Record<string, number>, reputation: number
//
// How goals are evaluated (App integration notes):
//   • 'stat' goals are INCREMENTS: when a mission becomes active, snapshot the
//     current stats[key] as a baseline and complete the mission once
//     stats[key] - baseline >= target. That is why, e.g., the Chapter 5 events
//     mission can use target 2 ("attend 2 more events") even though the player
//     already attended one in Chapter 3.
//   • 'academics', 'reputation', 'relationship' (best single relationship) and
//     'savings' (savings.saved) goals are ABSOLUTE values.
//   • 'flag' goals complete when flags[flag] === true.
//   • Daily/weekly templates use the same baseline trick against stats[stat],
//     snapshotted at the start of the day/week.
//
// Stat keys used across the game:
//   lectures, studies, socials, hustles, hustleEarnings, events, quizzes,
//   storylines, purchases, meals, exercises, groupPosts
// ─────────────────────────────────────────────────────────────────────────────

// ── Shared effect shape ──────────────────────────────────────────────────────

/**
 * A bundle of consequences from a choice (event or storyline).
 * `label` is a short human-readable summary for toasts/history, e.g.
 * "-₦5,000 · Blessing +12". `money` is signed naira (negative = spend) and
 * `category` tags the transaction for the wallet history. `minutes` is time
 * the activity takes. `followUp` is a phone notification (and optionally a
 * class-group message) delivered after the choice resolves.
 */
export interface EffectLike {
  label: string;
  money?: number;
  category?: string;
  needs?: Partial<Record<'hunger' | 'energy' | 'hygiene' | 'social' | 'fun' | 'comfort', number>>;
  academics?: number;
  reputation?: number;
  relationship?: { id: string; delta: number };
  minutes?: number;
  flags?: Record<string, boolean>;
  followUp?: { icon: string; title: string; body: string; groupFrom?: string; groupText?: string };
}

// ── Chapters & story missions ────────────────────────────────────────────────

export type MissionGoal =
  | { type: 'stat'; key: string; target: number }
  | { type: 'flag'; flag: string }
  | { type: 'academics'; target: number }
  | { type: 'reputation'; target: number }
  | { type: 'relationship'; target: number }
  | { type: 'savings'; target: number };

export interface StoryMission {
  id: string;
  chapter: number;
  title: string;
  hint: string;
  reward: number;     // naira paid on completion
  reputation: number; // reputation gained on completion
  goal: MissionGoal;
}

/** All five chapters. Chapter 1 missions live in data.ts (MISSIONS). */
export const CHAPTERS: { n: number; title: string; blurb: string }[] = [
  { n: 1, title: 'Freshman Arrival', blurb: 'You don land for Naija State University. Register, find your hostel, meet your roommate and survive your first lecture.' },
  { n: 2, title: 'Finding Your Feet', blurb: 'Course registration, association dues, first savings — time to stop looking like a fresher and start moving like a student.' },
  { n: 3, title: 'Campus Life', blurb: 'Events, hustles, real friendships and small-small drama. This is the campus life everybody warned you about.' },
  { n: 4, title: 'Academic Pressure', blurb: 'Tests are coming, lecturers are not smiling, and your CGPA is watching you. Books first — mostly.' },
  { n: 5, title: 'The University Experience', blurb: 'A name on campus, money from your own hustle, and grades to be proud of. You are no longer a fresher.' },
];

/**
 * Chapters 2–5, four sequential missions each (16 total). They unlock in array
 * order after the eight Chapter 1 missions in data.ts.
 */
export const STORY_MISSIONS: StoryMission[] = [
  // ── Chapter 2 · Finding Your Feet ──────────────────────────────────────────
  {
    id: 'ch2-register-courses', chapter: 2,
    title: 'Register your courses',
    hint: 'Go to the Administrative Block (or your department at the Faculty & Lecture Hall) and choose "Register courses" before the portal closes.',
    reward: 2000, reputation: 2,
    goal: { type: 'flag', flag: 'coursesRegistered' },
  },
  {
    id: 'ch2-join-association', chapter: 2,
    title: 'Join a student association',
    hint: 'Head to the Student Centre and choose "Join association" — departmental association, faculty society, anything. Just belong somewhere.',
    reward: 2000, reputation: 3,
    goal: { type: 'flag', flag: 'joinedAssociation' },
  },
  {
    id: 'ch2-first-savings', chapter: 2,
    title: 'Save your first ₦5,000',
    hint: 'Open your Wallet, tap Savings and move money in until your savings reach ₦5,000. Future you says thank you.',
    reward: 2500, reputation: 2,
    goal: { type: 'savings', target: 5000 },
  },
  {
    id: 'ch2-socialise', chapter: 2,
    title: 'Socialise with 5 students',
    hint: 'Walk up to students around campus, tap them and choose Chat/Gist. Do it 5 times — names and faces matter here.',
    reward: 1500, reputation: 3,
    goal: { type: 'stat', key: 'socials', target: 5 },
  },

  // ── Chapter 3 · Campus Life ────────────────────────────────────────────────
  {
    id: 'ch3-attend-event', chapter: 3,
    title: 'Attend a campus event',
    hint: 'Check the Events list on your phone for the next event day, then go to that venue on the day and join in.',
    reward: 3000, reputation: 4,
    goal: { type: 'stat', key: 'events', target: 1 },
  },
  {
    id: 'ch3-hustle', chapter: 3,
    title: 'Run 3 hustles',
    hint: 'Open the Hustle menu (or visit the Campus Shops / Main Gate) and complete 3 side hustles — deliveries, printing runs, data resale.',
    reward: 3000, reputation: 3,
    goal: { type: 'stat', key: 'hustles', target: 3 },
  },
  {
    id: 'ch3-close-friend', chapter: 3,
    title: 'Build a close friendship (50)',
    hint: 'Keep chatting with one person — Blessing, Tunde, Amara… — and help them in storylines until a relationship reaches 50.',
    reward: 3500, reputation: 4,
    goal: { type: 'relationship', target: 50 },
  },
  {
    id: 'ch3-storyline', chapter: 3,
    title: 'Handle your first campus drama',
    hint: 'Storyline moments pop up as you play — a friend in need, a rumour, a lost wallet. When one appears, make your choice.',
    reward: 2500, reputation: 3,
    goal: { type: 'stat', key: 'storylines', target: 1 },
  },

  // ── Chapter 4 · Academic Pressure ──────────────────────────────────────────
  {
    id: 'ch4-study', chapter: 4,
    title: 'Study 3 times',
    hint: 'Go inside the University Library and choose Study. Three solid sessions — no phone, no gist.',
    reward: 4000, reputation: 3,
    goal: { type: 'stat', key: 'studies', target: 3 },
  },
  {
    id: 'ch4-quizzes', chapter: 4,
    title: 'Take 2 quizzes',
    hint: 'Open Revision/Quiz from your phone (or the Library) and complete 2 department quizzes — impromptu tests count too.',
    reward: 4000, reputation: 4,
    goal: { type: 'stat', key: 'quizzes', target: 2 },
  },
  {
    id: 'ch4-lectures', chapter: 4,
    title: 'Attend 5 lectures',
    hint: 'Show up at the Faculty & Lecture Hall and attend lectures 5 times. Front seat no dey bite.',
    reward: 4500, reputation: 4,
    goal: { type: 'stat', key: 'lectures', target: 5 },
  },
  {
    id: 'ch4-academics-60', chapter: 4,
    title: 'Raise your academics to 60',
    hint: 'Lectures, library study sessions and good quiz scores all push academics up. Get the meter to 60 before tests humble you.',
    reward: 6000, reputation: 6,
    goal: { type: 'academics', target: 60 },
  },

  // ── Chapter 5 · The University Experience ──────────────────────────────────
  {
    id: 'ch5-reputation-40', chapter: 5,
    title: 'Become a known name (reputation 40)',
    hint: 'Events, association work, helping people in storylines and finishing missions all build reputation. Reach 40.',
    reward: 6000, reputation: 5,
    goal: { type: 'reputation', target: 40 },
  },
  {
    id: 'ch5-hustle-earnings', chapter: 5,
    title: 'Earn ₦20,000 from hustling',
    hint: 'Keep running hustles from the Hustle menu until your total hustle earnings grow by ₦20,000. Soft life no be by mouth.',
    reward: 7000, reputation: 5,
    goal: { type: 'stat', key: 'hustleEarnings', target: 20000 },
  },
  {
    id: 'ch5-events', chapter: 5,
    title: 'Attend 2 more campus events',
    hint: 'Check the Events list on your phone and show face at 2 more events — orientation, cultural day, party, any of them.',
    reward: 5000, reputation: 6,
    goal: { type: 'stat', key: 'events', target: 2 },
  },
  {
    id: 'ch5-academics-75', chapter: 5,
    title: 'Raise your academics to 75',
    hint: 'Lectures plus library sessions plus strong quiz scores. Push academics to 75 and finish the semester like a scholar.',
    reward: 8000, reputation: 8,
    goal: { type: 'academics', target: 75 },
  },
];

// ── Daily & weekly challenges ────────────────────────────────────────────────

export interface DailyTemplate {
  id: string;
  title: string;
  hint: string;
  stat: string;   // stats key tracked against a start-of-period baseline
  target: number; // increment needed within the day/week
  reward: number; // naira
}

export const DAILY_TEMPLATES: DailyTemplate[] = [
  { id: 'daily-lecture', title: 'Attend a lecture', hint: 'Go to the Faculty & Lecture Hall and attend a lecture today.', stat: 'lectures', target: 1, reward: 500 },
  { id: 'daily-meal', title: 'Eat a cafeteria meal', hint: 'Buy and eat a proper meal at the Campus Cafeteria.', stat: 'meals', target: 1, reward: 400 },
  { id: 'daily-study', title: 'Study once', hint: 'Do one study session inside the University Library.', stat: 'studies', target: 1, reward: 500 },
  { id: 'daily-gist', title: 'Gist with 2 students', hint: 'Tap two different students around campus and chat with them.', stat: 'socials', target: 2, reward: 400 },
  { id: 'daily-hustle', title: 'Complete a hustle', hint: 'Finish one side hustle from the Hustle menu.', stat: 'hustles', target: 1, reward: 600 },
  { id: 'daily-exercise', title: 'Exercise at the Sports Complex', hint: 'Head to the Sports Complex and work out or join a kickabout.', stat: 'exercises', target: 1, reward: 400 },
  { id: 'daily-buy', title: 'Buy something useful', hint: 'Purchase any item at the Campus Shops — snacks, data, toiletries.', stat: 'purchases', target: 1, reward: 300 },
  { id: 'daily-quiz', title: 'Take a quiz', hint: 'Complete one revision quiz from your phone or the Library.', stat: 'quizzes', target: 1, reward: 600 },
  { id: 'daily-group-post', title: 'Post in the class group', hint: 'Open your phone chats and send a message to the class group.', stat: 'groupPosts', target: 1, reward: 300 },
  { id: 'daily-event', title: 'Attend a campus event', hint: 'If an event is on today, go to its venue and join in. Check the Events list.', stat: 'events', target: 1, reward: 1000 },
];

export const WEEKLY_TEMPLATES: DailyTemplate[] = [
  { id: 'weekly-hustle-earnings', title: 'Earn ₦10,000 hustling', hint: 'Run hustles from the Hustle menu until you have earned ₦10,000 this week.', stat: 'hustleEarnings', target: 10000, reward: 5000 },
  { id: 'weekly-lectures', title: 'Attend 5 lectures', hint: 'Show up at the Faculty & Lecture Hall for 5 lectures this week.', stat: 'lectures', target: 5, reward: 4000 },
  { id: 'weekly-quizzes', title: 'Take 3 quizzes', hint: 'Complete 3 revision quizzes this week — small small, CGPA dey build.', stat: 'quizzes', target: 3, reward: 4000 },
  { id: 'weekly-socials', title: 'Socialise 10 times', hint: 'Chat and gist with students around campus 10 times this week.', stat: 'socials', target: 10, reward: 3500 },
  { id: 'weekly-studies', title: 'Study 5 times', hint: 'Do 5 study sessions in the University Library this week.', stat: 'studies', target: 5, reward: 4500 },
];

/**
 * The 3 daily challenges for a given day. Deterministic rotation: each day
 * takes the next 3 templates in the list (wrapping around), so every template
 * comes up regularly and the same day always yields the same set.
 */
export function dailyForDay(day: number): DailyTemplate[] {
  const n = DAILY_TEMPLATES.length;
  const start = (((Math.floor(day) - 1) * 3) % n + n) % n;
  return [0, 1, 2].map((i) => DAILY_TEMPLATES[(start + i) % n]);
}

/** The weekly challenge for a given week (week 1 = days 1–7). Deterministic. */
export function weeklyForWeek(week: number): DailyTemplate {
  const n = WEEKLY_TEMPLATES.length;
  const idx = (((Math.floor(week) - 1) % n) + n) % n;
  return WEEKLY_TEMPLATES[idx];
}

// ── Campus events ────────────────────────────────────────────────────────────

export interface CampusEventDef {
  id: string;
  name: string;
  icon: string;
  blurb: string;
  locationId: string;   // building id from data.ts BUILDINGS
  locationName: string;
  dayOffset: number;    // day within the 14-day cycle (1–14)
  cost: number;         // entry cost in naira (0 = free); charged once on entry
  choices: { label: string; desc: string; effect: EffectLike; result: string }[];
}

/** Events repeat on a 14-day cycle: cycle 0 = days 1–14, cycle 1 = days 15–28… */
export const EVENT_CYCLE = 14;

export const CAMPUS_EVENTS: CampusEventDef[] = [
  {
    id: 'freshers-orientation', name: 'Freshers Orientation', icon: '🎓',
    blurb: 'The full welcome package: speeches, campus tour, free jotter and the famous "know your lecturers" session.',
    locationId: 'centre', locationName: 'Student Centre', dayOffset: 2, cost: 0,
    choices: [
      {
        label: 'Sit in front & take notes', desc: 'Absorb everything — rules, deadlines, where to complain.',
        effect: { label: 'Academics +3 · Reputation +2', academics: 3, reputation: 2, minutes: 120, needs: { energy: -6, social: 4 } },
        result: 'You leave with a full jotter and zero confusion. The Dean even nods at you. Solid start.',
      },
      {
        label: 'Gist with fellow freshers', desc: 'Skip the speeches, collect phone numbers instead.',
        effect: { label: 'Social +14 · Fun +8 · Amara +6', needs: { social: 14, fun: 8, energy: -4 }, relationship: { id: 'amara', delta: 6 }, minutes: 120 },
        result: 'By the end you know half your department by name. Amara already added you to three group chats.',
      },
      {
        label: 'Volunteer to help organise', desc: 'Carry chairs, share jotters, be visible.',
        effect: { label: 'Reputation +4 · Ngozi +8 · Energy -10', reputation: 4, relationship: { id: 'ngozi', delta: 8 }, needs: { energy: -10, social: 6 }, minutes: 150 },
        result: 'Ngozi the association exec marks your face. "This one get sense," she tells the other execs.',
      },
    ],
  },
  {
    id: 'departmental-week', name: 'Departmental Week', icon: '🏛️',
    blurb: 'Your department takes over the faculty: seminars, quiz competition, Ankara day and plenty small chops.',
    locationId: 'faculty', locationName: 'Faculty & Lecture Hall', dayOffset: 4, cost: 500,
    choices: [
      {
        label: 'Enter the quiz competition', desc: 'Rep your level in front of the whole department.',
        effect: { label: 'Academics +4 · Reputation +3', academics: 4, reputation: 3, minutes: 90, needs: { energy: -8, fun: 6 } },
        result: 'You don\'t win it all, but your answers get applause. Even the HOD smiles small.',
      },
      {
        label: 'Rock Ankara & take pictures', desc: 'Dress code: loud. Camera: everywhere.',
        effect: { label: 'Fun +12 · Social +10 · Temi +6', needs: { fun: 12, social: 10 }, relationship: { id: 'temi', delta: 6 }, minutes: 90 },
        result: 'Your Ankara is the talk of the faculty corridor. Temi posts the pictures before you even reach hostel.',
      },
      {
        label: 'Attend the career seminar', desc: 'Alumni talk about jobs, NYSC and life after school.',
        effect: { label: 'Academics +3 · Ibrahim +5', academics: 3, relationship: { id: 'ibrahim', delta: 5 }, minutes: 90, needs: { energy: -5 } },
        result: 'Real talk about internships and skills. Ibrahim shares his notes with you afterwards.',
      },
    ],
  },
  {
    id: 'inter-faculty-sports', name: 'Inter-Faculty Sports', icon: '⚽',
    blurb: 'Faculty vs faculty. Drums, vuvuzelas, departmental jerseys and bragging rights for the whole semester.',
    locationId: 'sports', locationName: 'Sports Complex', dayOffset: 6, cost: 0,
    choices: [
      {
        label: 'Play for your faculty', desc: 'Boots on. Seun needs players and you volunteered.',
        effect: { label: 'Reputation +4 · Seun +10 · Energy -18', reputation: 4, relationship: { id: 'seun', delta: 10 }, needs: { energy: -18, fun: 12, hygiene: -10 }, minutes: 120 },
        result: 'You run your lungs out and set up the winning goal. Seun is already calling you "my winger".',
      },
      {
        label: 'Join the supporters club', desc: 'Drum, dance and sing your faculty to victory.',
        effect: { label: 'Fun +14 · Social +10 · Energy -8', needs: { fun: 14, social: 10, energy: -8, hygiene: -6 }, minutes: 120 },
        result: 'Your voice is gone by full time but your faculty won. Worth every crack in your throat.',
      },
      {
        label: 'Sell cold drinks pitch-side', desc: 'Thirsty crowd + cold drinks = business.',
        effect: { label: '+₦3,500 hustle money · Chidi +5', money: 3500, category: 'hustle', relationship: { id: 'chidi', delta: 5 }, needs: { energy: -10, social: 6 }, minutes: 120 },
        result: 'Sold out before half time. Chidi looks at you with new respect: "You sabi this campus game."',
      },
    ],
  },
  {
    id: 'cultural-day', name: 'Cultural Day', icon: '🥁',
    blurb: 'Aso-oke, isiagu, babban riga, gele on fleek — every culture on campus shows out, with food from everywhere.',
    locationId: 'centre', locationName: 'Student Centre', dayOffset: 8, cost: 1000,
    choices: [
      {
        label: 'Dance with your cultural group', desc: 'Steps you practised in the hostel corridor, now live.',
        effect: { label: 'Fun +14 · Reputation +3 · Energy -12', needs: { fun: 14, energy: -12, social: 8 }, reputation: 3, minutes: 120 },
        result: 'The crowd sprays you with small-small notes and loud cheers. Your culture, your pride.',
      },
      {
        label: 'Tour the food stands', desc: 'Amala, tuwo, abacha, banga — taste everything.',
        effect: { label: '-₦1,500 food tour · Hunger +25 · Fun +10', money: -1500, category: 'food', needs: { hunger: 25, fun: 10, comfort: 6 }, minutes: 90 },
        result: 'You eat across Nigeria in one afternoon. Temi declares you an honorary food critic.',
      },
      {
        label: 'Help Fatima with her stand', desc: 'She is running the northern fabric display alone.',
        effect: { label: 'Fatima +10 · Reputation +2 · Social +8', relationship: { id: 'fatima', delta: 10 }, reputation: 2, needs: { social: 8, energy: -8 }, minutes: 120 },
        result: 'Fatima teaches you how to tie a proper headwrap between customers. Friendship level up.',
      },
    ],
  },
  {
    id: 'talent-show', name: 'Campus Talent Show', icon: '🎤',
    blurb: 'Singers, dancers, comedians and one guy who juggles. First prize: ₦15,000 and campus fame.',
    locationId: 'centre', locationName: 'Student Centre', dayOffset: 10, cost: 500,
    choices: [
      {
        label: 'Perform! Go for the prize', desc: 'Your moment. Whole hall watching.',
        effect: { label: '+₦15,000 prize · Reputation +6 · Fun +14', money: 15000, category: 'prize', reputation: 6, needs: { fun: 14, social: 10, energy: -10 }, minutes: 150 },
        result: 'The hall goes MAD for your performance. First prize, ₦15,000, and your name on everybody\'s lips.',
      },
      {
        label: 'Cheer from the audience', desc: 'Front row, loudest claps, zero stage fright.',
        effect: { label: 'Fun +12 · Social +8 · Blessing +6', needs: { fun: 12, social: 8 }, relationship: { id: 'blessing', delta: 6 }, minutes: 120 },
        result: 'Blessing screams for every act like she knows them personally. Best night in a while.',
      },
      {
        label: 'Work backstage crew', desc: 'Cables, lights, cue sheets — the real MVPs.',
        effect: { label: '+₦2,000 crew pay · Reputation +3 · Energy -12', money: 2000, category: 'hustle', reputation: 3, needs: { energy: -12, social: 6 }, minutes: 150 },
        result: 'Show runs smooth because of you. The organisers pay you and beg you to return next edition.',
      },
    ],
  },
  {
    id: 'association-elections', name: 'Association Elections', icon: '🗳️',
    blurb: 'Posters everywhere, manifestos flying, free gala for voters. Democracy, campus edition.',
    locationId: 'centre', locationName: 'Student Centre', dayOffset: 12, cost: 0,
    choices: [
      {
        label: 'Campaign for Ngozi', desc: 'Share flyers, convince undecideds, guard the ballot box.',
        effect: { label: 'Ngozi +12 · Reputation +4 · Energy -10', relationship: { id: 'ngozi', delta: 12 }, reputation: 4, needs: { energy: -10, social: 8 }, minutes: 150 },
        result: 'Ngozi wins by a landslide and hugs you first. "My campaign manager!" she announces.',
      },
      {
        label: 'Just vote and observe', desc: 'Cast your vote, watch the drama from a safe distance.',
        effect: { label: 'Reputation +2 · Social +6', reputation: 2, needs: { social: 6, fun: 4 }, minutes: 60 },
        result: 'You vote, collect your free gala, and enjoy the manifesto comedy show. Civic duty done.',
      },
      {
        label: 'Run for a small post yourself', desc: 'Assistant PRO has your name written all over it.',
        effect: { label: 'Reputation +5 · Social +10 · Energy -14', reputation: 5, needs: { social: 10, energy: -14, fun: 6 }, flags: { ranForOffice: true }, minutes: 180 },
        result: 'Win or lose, people now know your name and your face. Campus politics has entered your blood.',
      },
    ],
  },
  {
    id: 'campus-party', name: 'Campus Party', icon: '🎉',
    blurb: 'DJ, lights, small chops and the whole school outside. The party everybody will gist about on Monday.',
    locationId: 'centre', locationName: 'Student Centre', dayOffset: 13, cost: 2000,
    choices: [
      {
        label: 'Dance till your legs beg', desc: 'Full send. No sitting down.',
        effect: { label: 'Fun +18 · Social +12 · Energy -20', needs: { fun: 18, social: 12, energy: -20, hygiene: -8 }, minutes: 180 },
        result: 'You are in every video from the night. Legs are finished, spirit is full.',
      },
      {
        label: 'Chill with your crew', desc: 'Good music, good people, corner table.',
        effect: { label: 'Fun +12 · Social +14 · Blessing +8', needs: { fun: 12, social: 14, energy: -10 }, relationship: { id: 'blessing', delta: 8 }, minutes: 150 },
        result: 'You and Blessing gist and laugh till the DJ packs up. Core memory unlocked.',
      },
      {
        label: 'Leave early, sleep well', desc: 'Show face, enjoy small, protect tomorrow.',
        effect: { label: 'Fun +8 · Energy +6 · Academics +1', needs: { fun: 8, energy: 6, comfort: 6 }, academics: 1, minutes: 60 },
        result: 'You enjoy the best hour and still wake up fresh. Discipline is also a flex.',
      },
    ],
  },
  {
    id: 'end-of-semester', name: 'End-of-Semester Celebration', icon: '🍗',
    blurb: 'Exams done (or nearly), jollof flowing, everybody signing out in style at the cafeteria.',
    locationId: 'cafeteria', locationName: 'Campus Cafeteria', dayOffset: 14, cost: 1500,
    choices: [
      {
        label: 'Feast with your friends', desc: 'Party jollof, chicken, cold drink. You earned it.',
        effect: { label: 'Hunger +30 · Fun +12 · Social +10', needs: { hunger: 30, fun: 12, social: 10, comfort: 8 }, minutes: 120 },
        result: 'The cafeteria jollof tastes like victory. Everybody is already planning next semester.',
      },
      {
        label: 'Thank your lecturers & mentors', desc: 'Small gifts, big gratitude.',
        effect: { label: '-₦1,000 gifts · Reputation +4 · Academics +2', money: -1000, category: 'gift', reputation: 4, academics: 2, needs: { social: 6 }, minutes: 90 },
        result: 'Your lecturers are genuinely touched. One slips you advice that will save you next semester.',
      },
      {
        label: 'Plan next semester\'s hustle', desc: 'While others party, you and Chidi strategise.',
        effect: { label: 'Chidi +8 · Reputation +2 · Fun +6', relationship: { id: 'chidi', delta: 8 }, reputation: 2, needs: { fun: 6, social: 6 }, minutes: 90 },
        result: 'Chidi sketches a full business plan on a serviette. Next semester, una go collect.',
      },
    ],
  },
];

/** Absolute day an event falls on in a given cycle. Cycle 0 → day = dayOffset. */
export function eventDayForCycle(def: CampusEventDef, cycle: number): number {
  return cycle * EVENT_CYCLE + def.dayOffset;
}

/**
 * The next `count` event occurrences on or after `fromDay`, soonest first.
 * `key` uniquely identifies one occurrence (for "already attended" tracking).
 */
export function upcomingEvents(fromDay: number, count: number): { def: CampusEventDef; day: number; key: string }[] {
  const out: { def: CampusEventDef; day: number; key: string }[] = [];
  if (count <= 0) return out;
  for (const def of CAMPUS_EVENTS) {
    // First cycle whose occurrence is >= fromDay, then enough repeats to
    // guarantee `count` results even if only one event existed.
    let cycle = Math.max(0, Math.ceil((fromDay - def.dayOffset) / EVENT_CYCLE));
    for (let i = 0; i < count; i++, cycle++) {
      const day = eventDayForCycle(def, cycle);
      out.push({ def, day, key: `${def.id}@${day}` });
    }
  }
  out.sort((a, b) => a.day - b.day);
  return out.slice(0, count);
}

/** The event happening on `day`, or null if that day has none. */
export function eventOnDay(day: number): { def: CampusEventDef; day: number; key: string } | null {
  if (day < 1) return null;
  const offset = ((day - 1) % EVENT_CYCLE) + 1;
  const def = CAMPUS_EVENTS.find((e) => e.dayOffset === offset);
  return def ? { def, day, key: `${def.id}@${day}` } : null;
}

// ── Storylines ───────────────────────────────────────────────────────────────

export interface Storyline {
  id: string;
  title: string;
  body: string;
  choices: { label: string; desc: string; effect: EffectLike; result: string }[];
}

/**
 * Six one-off dilemma scenarios. NPC ids match data.ts NPCS:
 * blessing, tunde, amara, chidi, fatima, seun, ngozi, ibrahim, temi.
 * Every choice carries a followUp phone notification; some also drop a
 * message into the class group chat.
 */
export const STORYLINES: Storyline[] = [
  {
    id: 'lend-friend',
    title: 'Tunde needs a loan',
    body: 'Tunde corners you after lectures, looking stressed. "Guy, abeg — my allowance never drop and I need ₦5,000 for handouts and transport this week. I go pay you back, I swear."',
    choices: [
      {
        label: 'Lend him the full ₦5,000', desc: 'He is your guy. No long talk.',
        effect: {
          label: '-₦5,000 loan · Tunde +14', money: -5000, category: 'loan',
          relationship: { id: 'tunde', delta: 14 }, reputation: 1,
          followUp: { icon: '💸', title: 'Tunde', body: 'My guy! You don save me. I go return am as allowance drop, no worry.' },
        },
        result: 'Tunde nearly hugs you in the corridor. "Na you be real friend," he says, and means it.',
      },
      {
        label: 'Lend ₦2,500 — half', desc: 'Help, but protect your own pocket too.',
        effect: {
          label: '-₦2,500 loan · Tunde +7', money: -2500, category: 'loan',
          relationship: { id: 'tunde', delta: 7 },
          followUp: { icon: '💸', title: 'Tunde', body: 'Thanks abeg, this one go manage me till allowance land.' },
        },
        result: 'Tunde accepts gratefully. Half bread, but bread still. Your budget survives too.',
      },
      {
        label: 'Say no — money tight', desc: 'Your own account is crying. Be honest.',
        effect: {
          label: 'Tunde -6 · Social -4', relationship: { id: 'tunde', delta: -6 },
          needs: { social: -4, fun: -3 },
          followUp: { icon: '😔', title: 'Tunde', body: 'No wahala sha. I go find another way.' },
        },
        result: 'Tunde nods slowly and walks off. The gist between una cools for a few days.',
      },
    ],
  },
  {
    id: 'rumour',
    title: 'A rumour is flying',
    body: 'Blessing rushes in with her phone. "Have you seen the class group? Somebody is spreading a story about you — and it is NOT true. People are already adding their own pepper."',
    choices: [
      {
        label: 'Address it head-on in the group', desc: 'Calm, clear, receipts ready.',
        effect: {
          label: 'Reputation +4 · Blessing +6', reputation: 4,
          relationship: { id: 'blessing', delta: 6 }, needs: { social: 4, energy: -4 }, minutes: 30,
          followUp: {
            icon: '📱', title: 'Class group', body: 'Your message shut the rumour down. People are apologising.',
            groupFrom: 'Amara', groupText: 'Abeg make una leave this matter, the person don clear everything. Na lie be that rumour.',
          },
        },
        result: 'Your composed reply ends the gist. By evening, the same group is praising your maturity.',
      },
      {
        label: 'Ignore it completely', desc: 'Silence is also an answer. Let it die.',
        effect: {
          label: 'Reputation -2 · Fun -4', reputation: -2, needs: { fun: -4, social: -3 },
          followUp: { icon: '🤐', title: 'Blessing', body: 'The rumour is fading small small. Some people still dey whisper sha.' },
        },
        result: 'The rumour burns out in a few days, but a few people still look at you somehow.',
      },
      {
        label: 'Turn it into a joke', desc: 'Post a funny meme about yourself. Own it.',
        effect: {
          label: 'Reputation +3 · Fun +8 · Social +6', reputation: 3,
          needs: { fun: 8, social: 6 }, minutes: 20,
          followUp: {
            icon: '😂', title: 'Class group', body: 'Your meme scattered the whole group. Rumour don turn comedy.',
            groupFrom: 'Chidi', groupText: '😂😂😂 this person no well. Rumour don die, na meme remain.',
          },
        },
        result: 'The group explodes with laughter. Nobody can spread a rumour you already turned into a joke.',
      },
    ],
  },
  {
    id: 'party-vs-test',
    title: 'Party tonight, test tomorrow',
    body: 'Seun is hyped: "Big party tonight, everybody dey go!" Problem: you have an 8am test tomorrow, and your notes are still looking at you untouched.',
    choices: [
      {
        label: 'Party hard, test be damned', desc: 'YOLO. Future you will handle it.',
        effect: {
          label: 'Fun +16 · Social +10 · Academics -4 · Energy -18',
          needs: { fun: 16, social: 10, energy: -18, hygiene: -6 }, academics: -4,
          relationship: { id: 'seun', delta: 8 }, minutes: 240,
          followUp: {
            icon: '🥴', title: 'Seun', body: 'Last night was MAD. Hope say test no kill you sha 😂',
            groupFrom: 'Seun', groupText: 'Who get last night videos abeg? That party na history!',
          },
        },
        result: 'Legendary night. The test, however, shows you pepper — you write with one eye open.',
      },
      {
        label: 'Stay in and read', desc: 'Books first. Party will come again.',
        effect: {
          label: 'Academics +5 · Fun -5 · Seun -4', academics: 5,
          needs: { fun: -5, energy: -6 }, relationship: { id: 'seun', delta: -4 }, minutes: 180,
          followUp: { icon: '📚', title: 'Fatima', body: 'I saw your light on late. That test will fear YOU tomorrow.' },
        },
        result: 'You finish your notes by midnight and sleep like a scholar. The test feels almost easy.',
      },
      {
        label: 'Show face for one hour', desc: 'Enjoy small, leave early, still read.',
        effect: {
          label: 'Fun +8 · Social +6 · Academics +2 · Energy -10',
          needs: { fun: 8, social: 6, energy: -10 }, academics: 2,
          relationship: { id: 'seun', delta: 3 }, minutes: 180,
          followUp: { icon: '🎉', title: 'Seun', body: 'You try sha, at least you show face. Good luck for test!' },
        },
        result: 'Best of both worlds: you dance, you gist, you still revise before bed. Balance.',
      },
    ],
  },
  {
    id: 'help-assignment',
    title: 'Amara needs assignment help',
    body: 'Amara finds you in the library, near tears. "This assignment is due tomorrow and I don\'t understand question 3 at all. Please, can you help me? Your own work is also waiting though…"',
    choices: [
      {
        label: 'Help her finish it fully', desc: 'Sit with her till it is done, whatever it costs your evening.',
        effect: {
          label: 'Amara +14 · Reputation +2 · Energy -10 · Academics +1',
          relationship: { id: 'amara', delta: 14 }, reputation: 2, academics: 1,
          needs: { energy: -10, social: 6 }, minutes: 150,
          followUp: { icon: '💛', title: 'Amara', body: 'You are a lifesaver, truly. Lunch on me this week, no arguments!' },
        },
        result: 'You both submit on time — yours rushed, hers excellent. Amara will not forget this.',
      },
      {
        label: 'Teach her, let her write', desc: 'Explain the concept, then return to your own work.',
        effect: {
          label: 'Amara +9 · Academics +3', relationship: { id: 'amara', delta: 9 },
          academics: 3, needs: { energy: -5, social: 4 }, minutes: 75,
          followUp: { icon: '💡', title: 'Amara', body: 'That explanation finally clicked! I finished it myself. Thank you!' },
        },
        result: 'Teaching it cements it in your own head too. Both assignments land safely.',
      },
      {
        label: 'Decline — your work first', desc: 'You are behind too. Protect your grade.',
        effect: {
          label: 'Academics +4 · Amara -7', academics: 4,
          relationship: { id: 'amara', delta: -7 }, needs: { social: -3 }, minutes: 120,
          followUp: { icon: '😞', title: 'Amara', body: 'Okay… I understand. I will ask Fatima instead.' },
        },
        result: 'Your assignment is polished. Amara\'s messages get shorter for a while.',
      },
    ],
  },
  {
    id: 'exec-invite',
    title: 'An exec seat is open',
    body: 'Ngozi pulls you aside at the Student Centre. "Our association needs a new assistant secretary and your name came up. It is work o — meetings, minutes, wahala — but it is also influence. You in?"',
    choices: [
      {
        label: 'Accept the role', desc: 'Step up. Leadership looks good on you.',
        effect: {
          label: 'Reputation +6 · Ngozi +10 · Energy -8',
          reputation: 6, relationship: { id: 'ngozi', delta: 10 },
          needs: { energy: -8, social: 8 }, flags: { associationExec: true }, minutes: 60,
          followUp: {
            icon: '🏅', title: 'Ngozi', body: 'Welcome to the exec team! First meeting is Thursday, no African time abeg.',
            groupFrom: 'Ngozi', groupText: 'Please welcome our new assistant secretary! 🎉',
          },
        },
        result: 'Just like that, you are an exec. People start greeting you with small respect in corridors.',
      },
      {
        label: 'Decline politely', desc: 'Books and hustle already full your plate.',
        effect: {
          label: 'Ngozi -3 · Comfort +4', relationship: { id: 'ngozi', delta: -3 },
          needs: { comfort: 4, fun: 2 },
          followUp: { icon: '🙂', title: 'Ngozi', body: 'No wahala, I understand. The door is open if you change your mind.' },
        },
        result: 'Ngozi respects the honesty. Your evenings remain your own.',
      },
      {
        label: 'Volunteer without the title', desc: 'Help at events, skip the meetings.',
        effect: {
          label: 'Reputation +3 · Ngozi +6 · Social +6',
          reputation: 3, relationship: { id: 'ngozi', delta: 6 },
          needs: { social: 6, energy: -5 }, minutes: 45,
          followUp: { icon: '🤝', title: 'Ngozi', body: 'Volunteer crew then! I will call you when events are coming.' },
        },
        result: 'You get the goodwill and the gist without the minutes-taking. Smart play.',
      },
    ],
  },
  {
    id: 'lost-wallet',
    title: 'A lost wallet',
    body: 'On the path near the library you spot a wallet. Inside: ₦10,000 cash, a student ID card — Fatima\'s name and photo — and a folded transport receipt. Nobody saw you pick it up.',
    choices: [
      {
        label: 'Return it to Fatima intact', desc: 'Every naira present. Find her at the library.',
        effect: {
          label: 'Fatima +16 · Reputation +5', relationship: { id: 'fatima', delta: 16 },
          reputation: 5, needs: { social: 6, fun: 4 }, minutes: 30,
          followUp: {
            icon: '💛', title: 'Fatima', body: 'You returned it with everything inside?! May God bless you. I owe you big time.',
            groupFrom: 'Fatima', groupText: 'Shoutout to the honest soul who returned my lost wallet today. Campus still get good people! 🙏',
          },
        },
        result: 'Fatima nearly cries with relief — that money was her feeding allowance. Your name shines.',
      },
      {
        label: 'Hand it to security', desc: 'Let the gate post handle it officially.',
        effect: {
          label: 'Reputation +3 · Fatima +6', reputation: 3,
          relationship: { id: 'fatima', delta: 6 }, needs: { social: 2 }, minutes: 20,
          followUp: { icon: '🛡️', title: 'Security Post', body: 'Wallet received and logged. The owner has been contacted. Well done.' },
        },
        result: 'Security logs it, Fatima collects it later, and word of your honesty still spreads.',
      },
      {
        label: 'Keep the ₦10,000', desc: 'Finders keepers… right? Nobody saw.',
        effect: {
          label: '+₦10,000 · Reputation -3 · Fun -5', money: 10000, category: 'found',
          reputation: -3, needs: { fun: -5, comfort: -4 },
          followUp: {
            icon: '😟', title: 'Class group', body: 'Fatima is asking if anyone found her wallet. She sounds desperate.',
            groupFrom: 'Fatima', groupText: 'Please, has anyone seen a brown wallet near the library? My feeding money is inside 😭',
          },
        },
        result: 'The money spends fast, but every time you see Fatima\'s worried face, your stomach turns.',
      },
    ],
  },
];
