// ── Campus Life Naija — shared game data & types ─────────────────────────────
// Phaser owns the world; React owns menus/HUD. Both read from this module.
import { seedChats, seedGroupChat } from './chatData';

export type NeedKey = 'hunger' | 'energy' | 'hygiene' | 'social' | 'fun' | 'comfort';
export type Needs = Record<NeedKey, number>;

export interface Character {
  firstName: string;
  lastName: string;
  nickname: string;
  gender: string;
  skin: string;
  hairStyle: string;
  hairColour: string;
  topColour: string;
  bottomColour: string;
  shoeColour: string;
  department: string;
  personality: string;
  background: 'comfortable' | 'average' | 'struggling';
}

export interface Transaction {
  id: string;
  label: string;
  amount: number; // + income, − expense
  day: number;
  time: string;
  category?: string;
}

export type AccommodationType = 'university' | 'private-hostel' | 'shared' | 'private-apartment';
export interface DeliveryJob { targetId: string; targetName: string; pay: number; day: number; deadline: number }

export interface ChatMessage {
  id: string;
  from: string; // 'me' | npc id | 'classrep' | 'system'
  text: string;
  day: number;
  time: string;
}

export interface GameNotification {
  id: string;
  icon: string;
  title: string;
  body: string;
  day: number;
  time: string;
  read: boolean;
}

export interface TestRecord {
  day: number;
  course: string;
  score: number;
  total: number;
  grade: string;
  kind: 'impromptu' | 'revision';
}

export interface SaveState {
  version: 1;
  character: Character;
  money: number;
  needs: Needs;
  day: number;
  minutes: number; // minutes since midnight
  pos: { gx: number; gy: number };
  missionIndex: number;
  relationships: Record<string, number>;
  inventory: Record<string, number>;
  transactions: Transaction[];
  academics: number; // 0–100 preparation score
  attendance: number; // lectures attended
  courseProgress: Record<string, number>;
  flags: Record<string, boolean>;
  savedAt: string;
  // ── Added in interiors/quiz/phone phase; migrateSave fills defaults ──
  interior: { buildingId: string; gx: number; gy: number } | null;
  chats: Record<string, ChatMessage[]>;
  groupChat: ChatMessage[];
  unread: Record<string, number>; // npc id | 'group' → count
  notifications: GameNotification[];
  testHistory: TestRecord[];
  seenQuestions: string[];
  lastTestDay: number;
  // Phase 8/9
  allowanceNextDay: number;
  hustleDay: number;
  hustleCounts: Record<string, number>;
  snackStock: number;
  delivery: DeliveryJob | null;
  savings: { goal: string; target: number; saved: number };
  accommodation: { type: AccommodationType; room: string };
  furniture: string[]; // placed in room (drawn + comfort bonus)
  roommateTraits: string[];
  // Phase 11/12
  reputation: number;
  stats: Record<string, number>;
  missionBaseline: Record<string, number>;
  daily: { day: number; ids: string[]; baselines: Record<string, number>; claimed: string[] };
  weekly: { week: number; id: string; baseline: number; claimed: boolean };
  storylinesSeen: string[];
  eventsAttended: string[];
  eventsRegistered: string[];
  equipped: Record<string, string>; // slot -> item id
  furnitureOwned: string[];
  orders: { id: string; itemId: string; qty: number; arriveDay: number }[];
}

export const SAVE_KEY = 'campus-life-naija-save-v1';
export const SETTINGS_KEY = 'campus-life-naija-settings-v1';

export const naira = (n: number) =>
  '₦' + Math.round(Math.abs(n)).toLocaleString('en-NG');

export const fmtTime = (minutes: number) => {
  const m = ((Math.floor(minutes) % 1440) + 1440) % 1440;
  const h24 = Math.floor(m / 60);
  const mm = m % 60;
  const suffix = h24 >= 12 ? 'PM' : 'AM';
  const h = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h}:${mm.toString().padStart(2, '0')} ${suffix}`;
};

export const BACKGROUNDS = {
  comfortable: { label: 'Comfortable', money: 80000, blurb: 'Steady allowance from home, decent hostel space, room to breathe.' },
  average: { label: 'Average', money: 40000, blurb: 'A fair allowance and ordinary student accommodation. Manage am well.' },
  struggling: { label: 'Struggling', money: 15000, blurb: 'Tight funds, cheaper space, more hustle. Every naira counts.' },
} as const;

export const SKIN_TONES = ['#8d5524', '#a0662c', '#b57a45', '#c68863', '#6b3f1d', '#4a2c14'];
export const HAIR_STYLES = ['Low cut', 'Afro', 'Braids', 'Twists', 'Waves', 'Bun', 'Dreadlocks', 'Clean shave'];
export const HAIR_COLOURS = ['#14100c', '#2b1c10', '#4a2c14', '#7a4a21', '#b03a2e', '#1f4e79'];
export const TOP_COLOURS = ['#0b7a4b', '#f5b301', '#e4572e', '#1f6fb2', '#7d3c98', '#e91e63', '#f4f1de', '#22223b'];
export const BOTTOM_COLOURS = ['#273469', '#1c1c1c', '#5b4a2f', '#7f8c8d', '#8e2f32', '#14532d'];
export const SHOE_COLOURS = ['#ffffff', '#111111', '#e4572e', '#f5b301', '#1f6fb2'];
export const GENDERS = ['Female', 'Male', 'Non-binary'];
export const DEPARTMENTS = [
  'Computer Science', 'Medicine & Surgery', 'Law', 'Economics',
  'Mass Communication', 'Electrical Engineering', 'Biochemistry',
  'Business Administration', 'English & Literary Studies', 'Architecture',
];
export const PERSONALITIES = ['Friendly', 'Bookworm', 'Hustler', 'Chill', 'Ambitious', 'Funny'];

export const COURSES = [
  { code: 'GST 101', name: 'Communication Skills', units: 2 },
  { code: 'MTH 101', name: 'Mathematics I', units: 3 },
  { code: 'CSC 101', name: 'Introduction to Computing', units: 3 },
  { code: 'GST 103', name: 'Nigerian Peoples & Culture', units: 2 },
  { code: 'PHY 101', name: 'General Physics I', units: 3 },
  { code: 'ENG 105', name: 'Use of English', units: 2 },
];
export const TOTAL_UNITS = COURSES.reduce((s, c) => s + c.units, 0); // 15 + 3 elective below
export const CREDIT_UNITS = TOTAL_UNITS + 3;

// ── World layout (grid coordinates; 1 tile = 1 step) ─────────────────────────
export const WORLD_W = 44;
export const WORLD_H = 44;

export interface BuildingDef {
  id: string;
  name: string;
  short: string;
  x: number; y: number; w: number; h: number; // footprint in tiles
  height: number; // pixels
  wall: number; roof: number; accent: number;
  door: { gx: number; gy: number };
  blurb: string;
}

export const BUILDINGS: BuildingDef[] = [
  { id: 'admin', name: 'Administrative Block', short: 'Admin Block', x: 4, y: 4, w: 6, h: 5, height: 92, wall: 0xf2e3c6, roof: 0x0b5d3b, accent: 0xf5b301, door: { gx: 7, gy: 10 }, blurb: 'Registration, admission and student records.' },
  { id: 'faculty', name: 'Faculty & Lecture Hall', short: 'Lecture Hall', x: 15, y: 3, w: 7, h: 5, height: 104, wall: 0xf6d8a8, roof: 0xb3541e, accent: 0x1f6fb2, door: { gx: 18, gy: 9 }, blurb: 'Lectures, tests and departmental wahala.' },
  { id: 'library', name: 'University Library', short: 'Library', x: 27, y: 4, w: 6, h: 5, height: 96, wall: 0xe8e3d3, roof: 0x273469, accent: 0xf5b301, door: { gx: 30, gy: 10 }, blurb: 'Quiet reading, research and assignments.' },
  { id: 'hostel', name: 'Student Hostel', short: 'Hostel', x: 4, y: 15, w: 7, h: 6, height: 118, wall: 0xf3c6a5, roof: 0x8e2f32, accent: 0x0b7a4b, door: { gx: 8, gy: 22 }, blurb: 'Your room, your roommate, your rest.' },
  { id: 'centre', name: 'Student Centre', short: 'Student Centre', x: 16, y: 15, w: 6, h: 5, height: 84, wall: 0xd9ead3, roof: 0x7d3c98, accent: 0xe91e63, door: { gx: 19, gy: 21 }, blurb: 'Associations, events and campus gist.' },
  { id: 'cafeteria', name: 'Campus Cafeteria', short: 'Cafeteria', x: 28, y: 15, w: 7, h: 5, height: 78, wall: 0xffe3b3, roof: 0xe4572e, accent: 0x0b5d3b, door: { gx: 31, gy: 21 }, blurb: 'Jollof, swallow, small chops and cold drinks.' },
  { id: 'shops', name: 'Campus Shops', short: 'Campus Shops', x: 4, y: 28, w: 6, h: 4, height: 64, wall: 0xfdebd0, roof: 0x1f6fb2, accent: 0xf5b301, door: { gx: 7, gy: 33 }, blurb: 'Data, snacks, printing and provisions.' },
  { id: 'sports', name: 'Sports Complex', short: 'Sports Complex', x: 16, y: 28, w: 9, h: 7, height: 26, wall: 0x2e9e5b, roof: 0x2e9e5b, accent: 0xffffff, door: { gx: 20, gy: 36 }, blurb: 'Football, fitness and departmental matches.' },
  { id: 'gate', name: 'Main Gate', short: 'Main Gate', x: 31, y: 29, w: 6, h: 4, height: 58, wall: 0xe8e3d3, roof: 0x0b5d3b, accent: 0xf5b301, door: { gx: 34, gy: 34 }, blurb: 'Security post, keke and bus stop.' },
];

export const SPAWN = { gx: 34, gy: 36 };

// Deterministic trees / lamps (avoid paths & buildings)
export const TREES: { gx: number; gy: number }[] = [
  [2, 11], [12, 5], [24, 6], [36, 6], [38, 12], [2, 24], [13, 17], [24, 17],
  [37, 18], [12, 26], [27, 25], [38, 25], [2, 36], [13, 37], [27, 38], [39, 38],
  [11, 12], [25, 12], [14, 24], [36, 24], [6, 39], [20, 40], [33, 40],
].map(([gx, gy]) => ({ gx, gy }));

export const LAMPS: { gx: number; gy: number }[] = [
  [12, 11], [24, 11], [12, 23], [24, 23], [34, 23], [12, 35], [28, 35],
].map(([gx, gy]) => ({ gx, gy }));

const blockedSet = (() => {
  const s = new Set<string>();
  for (const b of BUILDINGS) {
    if (b.id === 'sports') continue; // the pitch is walkable
    for (let x = b.x; x < b.x + b.w; x++)
      for (let y = b.y; y < b.y + b.h; y++) s.add(`${x},${y}`);
  }
  for (const t of TREES) s.add(`${t.gx},${t.gy}`);
  return s;
})();

export const isBlocked = (gx: number, gy: number) =>
  gx < 1 || gy < 1 || gx >= WORLD_W - 1 || gy >= WORLD_H - 1 ||
  blockedSet.has(`${Math.round(gx)},${Math.round(gy)}`);

export const isPath = (gx: number, gy: number) =>
  gy === 11 || gy === 12 || gy === 23 || gy === 24 ||
  gx === 12 || gx === 13 || gx === 24 || gx === 25 ||
  (gy >= 34 && gy <= 37 && gx >= 30 && gx <= 38);

// ── NPCs ─────────────────────────────────────────────────────────────────────
export interface NpcDef {
  id: string; name: string; role: string;
  skin: string; hairStyle: string; hairColour: string;
  top: string; bottom: string; shoes: string;
  home: { gx: number; gy: number }; wander: number;
  greeting: string;
}

export const NPCS: NpcDef[] = [
  { id: 'blessing', name: 'Blessing', role: 'Your roommate', skin: '#8d5524', hairStyle: 'Braids', hairColour: '#14100c', top: '#e91e63', bottom: '#273469', shoes: '#ffffff', home: { gx: 9, gy: 23 }, wander: 3, greeting: 'Ah, my roomie don arrive! Welcome to NSU. I don already claim the bed near window sha — no vex.' },
  { id: 'tunde', name: 'Tunde', role: 'Coursemate', skin: '#6b3f1d', hairStyle: 'Low cut', hairColour: '#14100c', top: '#f5b301', bottom: '#1c1c1c', shoes: '#e4572e', home: { gx: 18, gy: 11 }, wander: 7, greeting: 'Guy! You don see the timetable? That 8am lecture no be small thing o.' },
  { id: 'amara', name: 'Amara', role: 'Coursemate', skin: '#a0662c', hairStyle: 'Afro', hairColour: '#2b1c10', top: '#0b7a4b', bottom: '#f4f1de', shoes: '#ffffff', home: { gx: 25, gy: 11 }, wander: 7, greeting: 'Hi! I’m Amara. If you need past questions, I get plug for library.' },
  { id: 'chidi', name: 'Chidi', role: 'Campus hustler', skin: '#4a2c14', hairStyle: 'Waves', hairColour: '#14100c', top: '#1f6fb2', bottom: '#5b4a2f', shoes: '#111111', home: { gx: 12, gy: 24 }, wander: 8, greeting: 'My person! Data, printing, anything — Chidi dey for you, best price for campus.' },
  { id: 'fatima', name: 'Fatima', role: 'Library regular', skin: '#b57a45', hairStyle: 'Bun', hairColour: '#14100c', top: '#7d3c98', bottom: '#22223b', shoes: '#ffffff', home: { gx: 30, gy: 12 }, wander: 5, greeting: 'Sannu! First semester fit overwhelm person, but small small, we go make am.' },
  { id: 'seun', name: 'Seun', role: 'Football captain', skin: '#8d5524', hairStyle: 'Clean shave', hairColour: '#14100c', top: '#e4572e', bottom: '#ffffff', shoes: '#f5b301', home: { gx: 20, gy: 31 }, wander: 6, greeting: 'Omo, departmental match na Friday. You sabi ball? We need players!' },
  { id: 'ngozi', name: 'Ngozi', role: 'Association exec', skin: '#6b3f1d', hairStyle: 'Twists', hairColour: '#4a2c14', top: '#f4f1de', bottom: '#8e2f32', shoes: '#111111', home: { gx: 19, gy: 23 }, wander: 6, greeting: 'Welcome! Student Centre get freshers’ hangout this week — no miss am.' },
  { id: 'ibrahim', name: 'Ibrahim', role: 'Quiet scholar', skin: '#a0662c', hairStyle: 'Low cut', hairColour: '#14100c', top: '#22223b', bottom: '#7f8c8d', shoes: '#ffffff', home: { gx: 13, gy: 12 }, wander: 7, greeting: 'Good day. The library is quietest before 10am, if you like reading in peace.' },
  { id: 'temi', name: 'Temi', role: 'Foodie friend', skin: '#c68863', hairStyle: 'Braids', hairColour: '#7a4a21', top: '#f5b301', bottom: '#14532d', shoes: '#e4572e', home: { gx: 31, gy: 23 }, wander: 5, greeting: 'Abeg, have you tried the cafeteria jollof? Their party rice dey slap, no cap.' },
];

// ── Missions ─────────────────────────────────────────────────────────────────
export interface MissionDef {
  id: string; title: string; hint: string; reward: number;
}
export const MISSIONS: MissionDef[] = [
  { id: 'register', title: 'Complete your admission registration', hint: 'Go to the Administrative Block and register.', reward: 2000 },
  { id: 'hostel', title: 'Find your hostel', hint: 'Visit the Student Hostel and settle into your room.', reward: 1000 },
  { id: 'roommate', title: 'Meet your roommate', hint: 'Blessing is waiting near the hostel. Say hello.', reward: 1000 },
  { id: 'lecture', title: 'Attend your first lecture', hint: 'Head to the Faculty & Lecture Hall.', reward: 1500 },
  { id: 'friend', title: 'Make your first campus friend', hint: 'Chat with students until someone’s relationship reaches 30.', reward: 1500 },
  { id: 'assignment', title: 'Do your first assignment', hint: 'Study at the University Library.', reward: 2000 },
  { id: 'allowance', title: 'Manage your first allowance', hint: 'Buy a proper meal at the Cafeteria without going broke.', reward: 2000 },
  { id: 'test', title: 'Prepare for your first test', hint: 'Raise your academics to 40 by studying and attending lectures.', reward: 5000 },
];

// ── Shop / inventory items ───────────────────────────────────────────────────
export const ITEMS: Record<string, { name: string; icon: string; blurb: string }> = {
  snack: { name: 'Meat pie & drink', icon: '🥧', blurb: 'Restores hunger a bit.' },
  data: { name: 'Data bundle (2GB)', icon: '📶', blurb: 'Fun + social, online gist.' },
  notebook: { name: 'Notebook & pen', icon: '📓', blurb: 'Academics boost when used.' },
  toiletries: { name: 'Toiletries pack', icon: '🧼', blurb: 'Hygiene boost.' },
};

export const ALLOWANCE = { comfortable: 25000, average: 15000, struggling: 8000 } as const;
export const ALLOWANCE_EVERY_DAYS = 7;

export const ACCOMMODATIONS: Record<AccommodationType, {
  name: string; icon: string; fee: number; blurb: string; roommates: string;
  sleepEnergy: number; comfort: number; hygiene: number; transport: number; eventRate: number;
}> = {
  university: { name: 'University Hostel', icon: '🏫', fee: 15000, blurb: 'Budget bed-space, plenty gist, shared bathroom, generator schedule.', roommates: 'Blessing + hostel neighbours', sleepEnergy: 92, comfort: 0, hygiene: 0, transport: 0, eventRate: 1 },
  'private-hostel': { name: 'Private Hostel', icon: '🏢', fee: 45000, blurb: 'Two in a room, steadier light and water, quieter corridors.', roommates: 'Blessing (2-in-room)', sleepEnergy: 100, comfort: 12, hygiene: 10, transport: 0, eventRate: 0.6 },
  shared: { name: 'Shared Off-Campus Apartment', icon: '🏠', fee: 60000, blurb: 'Your own kitchen corner and freedom — but daily transport to campus.', roommates: 'Blessing (flatmate)', sleepEnergy: 96, comfort: 16, hygiene: 14, transport: 400, eventRate: 0.8 },
  'private-apartment': { name: 'Private Apartment', icon: '🌟', fee: 120000, blurb: 'Just you, full comfort, best rest. Big money, big peace.', roommates: 'No roommate', sleepEnergy: 100, comfort: 28, hygiene: 24, transport: 600, eventRate: 0.3 },
};

export const FURNITURE_ITEMS: Record<string, { name: string; icon: string; price: number; comfort: number; blurb: string }> = {
  poster: { name: 'Wall poster', icon: '🖼️', price: 2000, comfort: 3, blurb: 'Your corner, your vibe.' },
  lamp: { name: 'Reading lamp', icon: '💡', price: 3500, comfort: 4, blurb: 'Night reading without wahala.' },
  rug: { name: 'Soft rug', icon: '🧶', price: 4000, comfort: 4, blurb: 'Warm feet, cosy room.' },
  curtain: { name: 'Curtains', icon: '🪟', price: 5000, comfort: 5, blurb: 'Privacy and shade.' },
  chair: { name: 'Study chair', icon: '🪑', price: 9000, comfort: 6, blurb: 'Back pain, cancelled.' },
  fan: { name: 'Standing fan', icon: '🌀', price: 12000, comfort: 8, blurb: 'Heat cannot win again.' },
  fridge: { name: 'Mini fridge', icon: '🧊', price: 35000, comfort: 10, blurb: 'Cold drinks and stored food.' },
};

export function categorize(label: string, amount: number): string {
  const l = label.toLowerCase();
  if (l.includes('allowance') || l.includes('support from home') || l.includes('call home')) return 'Allowance';
  if (l.includes('tutor') || l.includes('freelance') || l.includes('design') || l.includes('delivery') || l.includes('shift') || l.includes('volunteer') || l.includes('snack sales') || l.includes('selling')) return 'Hustle income';
  if (l.includes('mission') || l.includes('test excellence') || l.includes('reward')) return 'Rewards';
  if (l.includes('jollof') || l.includes('swallow') || l.includes('chops') || l.includes('drink') || l.includes('suya') || l.includes('meat pie') || l.includes('food')) return 'Food';
  if (l.includes('keke') || l.includes('transport') || l.includes('fare')) return 'Transport';
  if (l.includes('data')) return 'Data';
  if (l.includes('print')) return 'Printing';
  if (l.includes('accommodation') || l.includes('hostel fee') || l.includes('rent')) return 'Accommodation';
  if (l.includes('furniture') || l.includes('poster') || l.includes('lamp') || l.includes('rug') || l.includes('curtain') || l.includes('fan') || l.includes('fridge') || l.includes('chair')) return 'Room';
  if (l.includes('stock')) return 'Business stock';
  if (l.includes('savings')) return 'Savings';
  if (l.includes('dues')) return 'Dues';
  if (l.includes('lent') || l.includes('loan') || l.includes('borrow')) return 'Loans';
  if (l.includes('repair')) return 'Repairs';
  if (l.includes('bought') || l.includes('shop') || l.includes('order')) return 'Shopping';
  if (l.includes('sold')) return 'Sales';
  if (l.includes('event') || l.includes('party') || l.includes('ticket')) return 'Events';
  if (l.includes('notebook') || l.includes('toiletries')) return 'Supplies';
  return amount >= 0 ? 'Other income' : 'Other expenses';
}

export const NEED_LABELS: Record<NeedKey, string> = {
  hunger: 'Hunger', energy: 'Energy', hygiene: 'Hygiene',
  social: 'Social', fun: 'Fun', comfort: 'Comfort',
};

const seedUid = () => Math.random().toString(36).slice(2, 9);

export function seededSocial(character: Character) {
  const nick = character.nickname || character.firstName;
  const stamp = (m: { from: string; text: string }): ChatMessage => ({
    id: seedUid(), from: m.from, text: m.text, day: 1, time: '8:05 AM',
  });
  const chats: Record<string, ChatMessage[]> = {};
  const unread: Record<string, number> = {};
  for (const [id, msgs] of Object.entries(seedChats(nick))) {
    chats[id] = msgs.map(stamp);
    if (msgs.length) unread[id] = msgs.length;
  }
  const groupChat = seedGroupChat(character.department, nick).map(stamp);
  unread.group = groupChat.length;
  const notifications: GameNotification[] = [{
    id: seedUid(), icon: '🎓', title: 'Welcome to NSU!',
    body: 'Your admission is confirmed. Register at the Admin Block, find your hostel, and check your class group chat.',
    day: 1, time: '8:00 AM', read: false,
  }];
  return { chats, groupChat, unread, notifications };
}

export function newSave(character: Character): SaveState {
  const money = BACKGROUNDS[character.background].money;
  const courseProgress: Record<string, number> = {};
  for (const c of COURSES) courseProgress[c.code] = 5;
  return {
    version: 1,
    character,
    money,
    needs: { hunger: 78, energy: 85, hygiene: 82, social: 45, fun: 65, comfort: 72 },
    day: 1,
    minutes: 8 * 60,
    pos: { ...SPAWN },
    missionIndex: 0,
    relationships: Object.fromEntries(NPCS.map((n) => [n.id, 10])),
    inventory: { snack: 1 },
    transactions: [{ id: 'start', label: 'Allowance from home', amount: money, day: 1, time: '8:00 AM', category: 'Allowance' }],
    academics: 10,
    attendance: 0,
    courseProgress,
    flags: {},
    savedAt: new Date().toISOString(),
    interior: null,
    ...seededSocial(character),
    testHistory: [],
    seenQuestions: [],
    lastTestDay: 0,
    allowanceNextDay: 1 + ALLOWANCE_EVERY_DAYS,
    hustleDay: 1,
    hustleCounts: {},
    snackStock: 0,
    delivery: null,
    savings: { goal: 'New phone 📱', target: 80000, saved: 0 },
    accommodation: { type: 'university', room: 'Block C · Room 12' },
    furniture: [],
    roommateTraits: ['Friendly', 'Social', 'A little untidy'],
    reputation: 10,
    stats: {},
    missionBaseline: {},
    daily: { day: 1, ids: [], baselines: {}, claimed: [] },
    weekly: { week: 1, id: '', baseline: 0, claimed: false },
    storylinesSeen: [],
    eventsAttended: [],
    eventsRegistered: [],
    equipped: {},
    furnitureOwned: [],
    orders: [],
  };
}

/** Fill defaults for saves made before a field existed (local + cloud). */
export function migrateSave(raw: unknown): SaveState | null {
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as Partial<SaveState>;
  if (s.version !== 1 || !s.character) return null;
  const base = newSave(s.character);
  const merged: SaveState = {
    ...base,
    ...s,
    character: { ...base.character, ...s.character },
    needs: { ...base.needs, ...(s.needs ?? {}) },
    pos: s.pos ?? base.pos,
    relationships: { ...base.relationships, ...(s.relationships ?? {}) },
    inventory: s.inventory ?? base.inventory,
    transactions: s.transactions ?? base.transactions,
    courseProgress: { ...base.courseProgress, ...(s.courseProgress ?? {}) },
    flags: s.flags ?? {},
    interior: s.interior ?? null,
    chats: s.chats ?? base.chats,
    groupChat: s.groupChat ?? base.groupChat,
    unread: s.unread ?? base.unread,
    notifications: s.notifications ?? base.notifications,
    testHistory: s.testHistory ?? [],
    seenQuestions: s.seenQuestions ?? [],
    lastTestDay: s.lastTestDay ?? 0,
    allowanceNextDay: s.allowanceNextDay ?? ((s.day ?? 1) + ALLOWANCE_EVERY_DAYS),
    hustleDay: s.hustleDay ?? (s.day ?? 1),
    hustleCounts: s.hustleCounts ?? {},
    snackStock: s.snackStock ?? 0,
    delivery: s.delivery ?? null,
    savings: s.savings ?? base.savings,
    accommodation: s.accommodation ?? base.accommodation,
    furniture: s.furniture ?? [],
    roommateTraits: s.roommateTraits ?? base.roommateTraits,
    reputation: s.reputation ?? 10,
    stats: s.stats ?? {},
    missionBaseline: s.missionBaseline ?? {},
    daily: s.daily ?? { day: s.day ?? 1, ids: [], baselines: {}, claimed: [] },
    weekly: s.weekly ?? { week: Math.ceil((s.day ?? 1) / 7), id: '', baseline: 0, claimed: false },
    storylinesSeen: s.storylinesSeen ?? [],
    eventsAttended: s.eventsAttended ?? [],
    eventsRegistered: s.eventsRegistered ?? [],
    equipped: s.equipped ?? {},
    furnitureOwned: s.furnitureOwned ?? [...(s.furniture ?? [])],
    orders: s.orders ?? [],
  };
  return merged;
}

export const moodOf = (needs: Needs) => {
  const avg = Object.values(needs).reduce((a, b) => a + b, 0) / 6;
  if (avg >= 75) return { label: 'Thriving 😄', avg };
  if (avg >= 55) return { label: 'Doing fine 🙂', avg };
  if (avg >= 35) return { label: 'Managing 😐', avg };
  return { label: 'Stressed 😩', avg };
};

export const gpaOf = (academics: number) =>
  Math.min(5, Math.max(0, (academics / 100) * 5)).toFixed(2);
