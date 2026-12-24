import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import CharacterPreview from './components/CharacterPreview';
import PhonePanel from './components/PhonePanel';
import { LiveChatWatcher } from './components/LiveChat';
import MissionsPanel, { ALL_MISSIONS, dailyProgress, missionProgress, weeklyProgress, type EventOccurrence } from './components/MissionsPanel';
import ShopPanel from './components/ShopPanel';
import {
  CHAPTERS, DAILY_TEMPLATES, STORYLINES, WEEKLY_TEMPLATES,
  dailyForDay, eventOnDay, upcomingEvents, weeklyForWeek,
} from './game/storyData';
import { ITEM_BY_ID, type ShopItem } from './game/shopData';
import QuizModal, { type QuizResult } from './components/QuizModal';
import { pickQuestions, type QuizQuestion } from './game/questions';
import { GROUP_AMBIENT, groupReply, npcReply as npcChatReply } from './game/chatData';
import { createGame, type GameHandle } from './game/createGame';
import type { NearbyTarget } from './game/CampusScene';
import {
  ACCOMMODATIONS, ALLOWANCE, ALLOWANCE_EVERY_DAYS, BACKGROUNDS, BOTTOM_COLOURS,
  BUILDINGS, COURSES, CREDIT_UNITS, DEPARTMENTS, FURNITURE_ITEMS,
  GENDERS, HAIR_COLOURS, HAIR_STYLES, ITEMS, MISSIONS, NEED_LABELS, NPCS,
  PERSONALITIES, SAVE_KEY, SETTINGS_KEY, SHOE_COLOURS, SKIN_TONES, TOP_COLOURS,
  categorize, fmtTime, gpaOf, migrateSave, moodOf, naira, newSave,
  type AccommodationType, type Character, type ChatMessage, type NeedKey, type SaveState,
} from './game/data';
import { supabase, supabaseConfigured } from './lib/supabase';
import { touchProfile, trackEvent } from './lib/tracking';
import { startMusic, stopMusic } from './lib/music';

type Screen = 'menu' | 'intro' | 'create' | 'game';
type Panel = 'profile' | 'academics' | 'wallet' | 'phone' | 'inventory' | 'map' | 'missions' | 'hustle' | 'accommodation' | null;

interface Effect {
  money?: number;
  needs?: Partial<Record<NeedKey, number>>;
  academics?: number;
  attendance?: number;
  inventory?: Record<string, number>;
  flags?: Record<string, boolean>;
  relationship?: { id: string; delta: number };
  minutes?: number;
  sleep?: boolean;
  label: string; // transaction / log label
  category?: string;
  reputation?: number;
  stat?: string | string[];
  followUp?: { icon: string; title: string; body: string; groupFrom?: string; groupText?: string };
}
interface Choice { label: string; desc: string; effect: Effect; result: string; action?: 'lecture' | 'quiz-revision' }
interface GameEvent { title: string; body: string; choices: Choice[] }

const clamp = (v: number) => Math.max(0, Math.min(100, v));
const uid = () => Math.random().toString(36).slice(2, 9);

function pushNotification(s: SaveState, icon: string, title: string, body: string) {
  s.notifications = [...(s.notifications ?? []), {
    id: uid(), icon, title, body, day: s.day, time: fmtTime(s.minutes), read: false,
  }].slice(-60);
}
function pushGroup(s: SaveState, from: string, text: string) {
  s.groupChat = [...(s.groupChat ?? []), {
    id: uid(), from, text, day: s.day, time: fmtTime(s.minutes),
  }].slice(-120);
}

function addTx(s: SaveState, label: string, amount: number, category?: string) {
  s.money += amount;
  s.transactions.unshift({
    id: uid(), label, amount, day: s.day, time: fmtTime(s.minutes),
    category: category ?? categorize(label, amount),
  });
  s.transactions = s.transactions.slice(0, 120);
}

export function bumpStat(s: SaveState, key: string, n = 1) {
  s.stats = { ...(s.stats ?? {}), [key]: (s.stats?.[key] ?? 0) + n };
}

/** (Re)generate daily + weekly missions when the day/week rolls over. */
export function ensureDailyWeekly(s: SaveState) {
  if (!s.daily || s.daily.day !== s.day || (s.daily.ids ?? []).length === 0) {
    const templates = dailyForDay(s.day);
    s.daily = {
      day: s.day,
      ids: templates.map((t) => t.id),
      baselines: Object.fromEntries(templates.map((t) => [t.id, s.stats?.[t.stat] ?? 0])),
      claimed: [],
    };
  }
  const week = Math.ceil(s.day / 7);
  if (!s.weekly || s.weekly.week !== week || !s.weekly.id) {
    const t = weeklyForWeek(week);
    s.weekly = { week, id: t.id, baseline: s.stats?.[t.stat] ?? 0, claimed: false };
  }
}

/**
 * Legacy device save from before guest progress became session-only.
 * It is never loaded silently: the menu offers to continue it as a guest
 * session, claim it into a cloud account, or discard it.
 */
function loadLegacySave(): SaveState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    return migrateSave(JSON.parse(raw));
  } catch { return null; }
}

/** Set when a player asked to claim a device/guest save into their account.
 *  Only the intent flag persists — never gameplay progress for guests. */
const CLAIM_KEY = 'campus-life-naija-claim-save';

/** Compare saves ignoring volatile clock/position fields. */
function sameSave(a: SaveState | null, b: SaveState | null): boolean {
  if (!a || !b) return false;
  const strip = (x: SaveState) => {
    const { savedAt: _s, minutes: _m, pos: _p, interior: _i, ...rest } = x;
    return JSON.stringify(rest);
  };
  return strip(a) === strip(b);
}

const defaultCharacter: Character = {
  firstName: '', lastName: '', nickname: '', gender: 'Female',
  skin: SKIN_TONES[1], hairStyle: 'Braids', hairColour: HAIR_COLOURS[0],
  topColour: TOP_COLOURS[0], bottomColour: BOTTOM_COLOURS[0], shoeColour: SHOE_COLOURS[0],
  department: DEPARTMENTS[0], personality: PERSONALITIES[0], background: 'average',
};

export default function App() {
  const [screen, setScreen] = useState<Screen>('menu');
  const [save, setSave] = useState<SaveState | null>(null);
  // Guest progress lives in memory only (this tab session). A legacy device
  // save, if one exists, waits for the player's explicit choice on the menu.
  const [legacySave, setLegacySave] = useState<SaveState | null>(() => loadLegacySave());
  const [authReady, setAuthReady] = useState(!supabaseConfigured);
  const [cloudStatus, setCloudStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [gameSessionKey, setGameSessionKey] = useState(0);
  const [draft, setDraft] = useState<Character>(defaultCharacter);
  const [introStep, setIntroStep] = useState(0);
  const [panel, setPanel] = useState<Panel>(null);
  const [buildingId, setBuildingId] = useState<string | null>(null);
  const [npcId, setNpcId] = useState<string | null>(null);
  const [npcReply, setNpcReply] = useState('');
  const [event, setEvent] = useState<GameEvent | null>(null);
  const [nearby, setNearby] = useState<NearbyTarget | null>(null);
  const [toasts, setToasts] = useState<{ id: string; text: string }[]>([]);
  const [showSettings, setShowSettings] = useState(false);
  const [showCloud, setShowCloud] = useState(false);
  const [sound, setSound] = useState(() => {
    try { return JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}').sound !== false; }
    catch { return true; }
  });
  const [music, setMusic] = useState(() => {
    try {
      const s = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
      // Migrate old {sound} settings: if sound was off, music starts off too.
      return s.music !== undefined ? s.music !== false : s.sound !== false;
    } catch { return true; }
  });
  const [cloudEmail, setCloudEmail] = useState('');
  const [cloudMsg, setCloudMsg] = useState('');
  const [cloudBusy, setCloudBusy] = useState(false);
  const [cloudUser, setCloudUser] = useState<string | null>(null);
  const [cloudUserId, setCloudUserId] = useState<string | null>(null);
  const [liveUnread, setLiveUnread] = useState(0);
  const [liveChatActive, setLiveChatActive] = useState(false);
  const [interiorId, setInteriorId] = useState<string | null>(null);
  const [fading, setFading] = useState(false);
  const [quiz, setQuiz] = useState<{ kind: 'impromptu' | 'revision' | 'tutoring'; questions: QuizQuestion[] } | null>(null);
  const [designTask, setDesignTask] = useState<{ round: number; score: number; brief: string; options: string[]; answer: number } | null>(null);
  const [testPrompt, setTestPrompt] = useState(false);
  const [typing, setTyping] = useState<string | null>(null);
  const [bagTab, setBagTab] = useState<'shop' | 'bag' | 'wardrobe'>('bag');
  const [campusEvent, setCampusEvent] = useState<EventOccurrence | null>(null);

  const canvasHostRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<GameHandle | null>(null);
  const saveRef = useRef<SaveState | null>(null);
  const nearbyRef = useRef<NearbyTarget | null>(null);
  const modalRef = useRef(false);
  const panelRef = useRef<Panel>(null);
  const openThreadRef = useRef<string | null>(null);
  panelRef.current = panel;
  saveRef.current = save;
  nearbyRef.current = nearby;
  const screenRef = useRef<Screen>('menu');
  screenRef.current = screen;
  const legacyRef = useRef<SaveState | null>(legacySave);
  legacyRef.current = legacySave;
  const cloudUserIdRef = useRef<string | null>(null);
  const lastResolvedUserRef = useRef<string | null>(null);
  const resolvingRef = useRef(false);
  const sessionStartedRef = useRef(false);
  const profileTouchedRef = useRef<Set<string>>(new Set());
  const day2PromptRef = useRef(false);
  const cloudTimerRef = useRef<number | null>(null);
  const lastUploadedRef = useRef('');
  const hasSave = Boolean(save);
  const modalOpen = Boolean(panel || buildingId || npcId || event || showSettings || showCloud || quiz || testPrompt || designTask || campusEvent);
  modalRef.current = modalOpen;

  const displayCharacter: Character = save ? {
    ...save.character,
    topColour: (save.equipped?.top && ITEM_BY_ID[save.equipped.top]?.colour) || save.character.topColour,
    bottomColour: (save.equipped?.bottom && ITEM_BY_ID[save.equipped.bottom]?.colour) || save.character.bottomColour,
    shoeColour: (save.equipped?.shoes && ITEM_BY_ID[save.equipped.shoes]?.colour) || save.character.shoeColour,
  } : defaultCharacter;
  const bagColour = (save?.equipped?.bag && ITEM_BY_ID[save.equipped.bag]?.colour) || '#273469';
  const toast = useCallback((text: string) => {
    const id = uid();
    setToasts((t) => [...t.slice(-3), { id, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);

  const beep = useCallback(() => {
    if (!sound) return;
    try {
      const ctx = new AudioContext();
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.frequency.value = 660; g.gain.value = 0.04;
      o.connect(g); g.connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + 0.09);
    } catch { /* sound is optional */ }
  }, [sound]);

  // ── Cloud persistence + tracking ──────────────────────────────────────────
  const trackSessionStarted = useCallback((signedIn: boolean, userId: string | null) => {
    if (sessionStartedRef.current) return;
    sessionStartedRef.current = true;
    trackEvent('session_started', { signed_in: signedIn }, userId);
  }, []);

  const uploadCloudSave = useCallback(async (
    toUpload?: SaveState, force = false,
  ): Promise<boolean> => {
    const userId = cloudUserIdRef.current;
    const current = toUpload ?? saveRef.current;
    if (!supabase || !userId || !current) return false;
    const payload = JSON.stringify(current);
    if (!force && payload === lastUploadedRef.current) return true;
    setCloudStatus('saving');
    try {
      const { error } = await supabase.from('player_saves').upsert({
        user_id: userId, save_data: current, day: current.day, money: current.money,
      });
      if (error) { setCloudStatus('error'); return false; }
      lastUploadedRef.current = payload;
      setCloudStatus('saved');
      return true;
    } catch {
      setCloudStatus('error');
      return false;
    }
  }, []);

  /** Adopt a save into memory (guest session or cloud), remounting Phaser
   *  if a game is already running with a different character. */
  const adoptSave = useCallback((next: SaveState) => {
    saveRef.current = next;
    setSave(next);
    setInteriorId(next.interior?.buildingId ?? null);
    if (screenRef.current === 'game') setGameSessionKey((k) => k + 1);
  }, []);

  const clearLegacy = useCallback(() => {
    try {
      localStorage.removeItem(SAVE_KEY);
      localStorage.removeItem(CLAIM_KEY);
    } catch { /* storage unavailable */ }
    legacyRef.current = null;
    setLegacySave(null);
  }, []);

  /**
   * A signed-in session appeared (page load, magic-link return, or sign-in
   * in another tab). Fetch the cloud save and reconcile with any legacy
   * device save / current guest session — never silently losing either.
   */
  const resolveSignedIn = useCallback(async (
    user: { id: string; email?: string | null }, event: string, force = false,
  ) => {
    if (!supabase) return;
    cloudUserIdRef.current = user.id;
    setCloudUser(user.email ?? null);
    setCloudUserId(user.id);
    if (event === 'SIGNED_IN') trackEvent('signed_in', {}, user.id);
    trackSessionStarted(true, user.id);
    if (!profileTouchedRef.current.has(user.id)) {
      profileTouchedRef.current.add(user.id);
      void touchProfile(user.id);
    }
    if (resolvingRef.current) return;
    if (!force && lastResolvedUserRef.current === user.id) { setAuthReady(true); return; }
    resolvingRef.current = true;
    try {
      const { data: row, error } = await supabase.from('player_saves')
        .select('save_data').eq('user_id', user.id).maybeSingle();
      if (error) {
        setCloudStatus('error');
        setCloudMsg(`Could not reach your cloud save: ${error.message}`);
        return;
      }
      const cloudSave = migrateSave(row?.save_data);
      const legacy = legacyRef.current ?? loadLegacySave();
      const claim = (() => {
        try { return localStorage.getItem(CLAIM_KEY) === '1'; } catch { return false; }
      })();
      lastResolvedUserRef.current = user.id;

      if (legacy) {
        if (!cloudSave) {
          // Claimed (or simply signed in) with no cloud save yet: upload it.
          adoptSave(legacy);
          if (await uploadCloudSave(legacy, true)) {
            clearLegacy();
            toast('☁️ Your saved story is now in the cloud — it will follow your account.');
          } else {
            setCloudMsg('Cloud upload failed — your device save is untouched. Check your connection and try again.');
          }
        } else if (claim && !sameSave(legacy, cloudSave)) {
          if (window.confirm(
            'You already have a cloud save. Replace it with the save from this device/session? '
            + 'Choose Cancel to keep your cloud save instead.')) {
            adoptSave(legacy);
            if (await uploadCloudSave(legacy, true)) {
              clearLegacy();
              toast('☁️ Device save uploaded — it is now your cloud save.');
            }
          } else {
            adoptSave(cloudSave);
            lastUploadedRef.current = JSON.stringify(cloudSave);
            setCloudStatus('saved');
            clearLegacy();
            trackEvent('cloud_save_loaded', {}, user.id);
            toast(`☁️ Cloud save kept — welcome back, ${cloudSave.character.nickname}!`);
          }
        } else {
          // Signed in with a cloud save: cloud wins over the old device copy.
          adoptSave(cloudSave);
          lastUploadedRef.current = JSON.stringify(cloudSave);
          setCloudStatus('saved');
          clearLegacy();
          trackEvent('cloud_save_loaded', {}, user.id);
          toast('☁️ Signed in — your cloud save is loaded. The old save on this device was removed.');
        }
        return;
      }

      const current = saveRef.current;
      if (current && cloudSave && !sameSave(current, cloudSave)) {
        // Guest session in progress, account already has a different story.
        if (window.confirm(
          'Upload your current guest session to the cloud, replacing your existing cloud save? '
          + 'Choose Cancel to load your cloud save instead.')) {
          await uploadCloudSave(current, true);
          toast('☁️ Guest session saved to your cloud account.');
        } else {
          adoptSave(cloudSave);
          lastUploadedRef.current = JSON.stringify(cloudSave);
          setCloudStatus('saved');
          trackEvent('cloud_save_loaded', {}, user.id);
          toast(`☁️ Cloud save loaded — welcome back, ${cloudSave.character.nickname}!`);
        }
      } else if (current) {
        await uploadCloudSave(current, true);
        if (!cloudSave) toast('☁️ Your story is now saved to the cloud.');
      } else if (cloudSave) {
        adoptSave(cloudSave);
        lastUploadedRef.current = JSON.stringify(cloudSave);
        setCloudStatus('saved');
        trackEvent('cloud_save_loaded', {}, user.id);
      }
    } finally {
      resolvingRef.current = false;
      setAuthReady(true);
    }
  }, [adoptSave, clearLegacy, toast, trackSessionStarted, uploadCloudSave]);

  // ── Core effect / mission engine ──────────────────────────────────────────
  const missionMet = (s: SaveState, id: string): boolean => {
    switch (id) {
      case 'register': return Boolean(s.flags.registered);
      case 'hostel': return Boolean(s.flags.visitedHostel);
      case 'roommate': return Boolean(s.flags.metRoommate);
      case 'lecture': return s.attendance >= 1;
      case 'friend': return Object.values(s.relationships).some((v) => v >= 30);
      case 'assignment': return Boolean(s.flags.studied);
      case 'allowance': return Boolean(s.flags.boughtMeal) && s.money > 0;
      case 'test': return s.academics >= 40;
      default: return false;
    }
  };

  /** Advance story missions (Chapters 1-5) while objectives are met.
   *  Mutates the draft save; returns toast messages to show. */
  const checkMissions = (s: SaveState): string[] => {
    const msgs: string[] = [];
    ensureDailyWeekly(s);
    while (s.missionIndex < ALL_MISSIONS.length) {
      const m = ALL_MISSIONS[s.missionIndex];
      // Baseline for stat goals is taken when the mission becomes current.
      if (m.goal.type === 'stat' && s.missionBaseline?.[m.id] === undefined) {
        s.missionBaseline = { ...(s.missionBaseline ?? {}), [m.id]: s.stats?.[m.goal.key] ?? 0 };
      }
      const met = m.chapter === 1
        ? missionMet(s, m.id)
        : (() => { const pr = missionProgress(s, m); return pr.cur >= pr.target; })();
      if (!met) break;
      addTx(s, `Mission reward: ${m.title}`, m.reward, 'Rewards');
      s.reputation = clamp((s.reputation ?? 10) + (m.reputation ?? 2));
      pushNotification(s, '🎓', 'Mission complete',
        `${m.title} — reward ${naira(m.reward)}, reputation +${m.reputation ?? 2}.`);
      const finishedChapter = m.chapter;
      s.missionIndex += 1;
      const next = ALL_MISSIONS[s.missionIndex];
      msgs.push(`🎓 Mission complete: ${m.title} (+${naira(m.reward)})${next ? ` Next: ${next.title}` : ' — All chapters complete!'}`);
      if (!next || next.chapter !== finishedChapter) {
        const ch = CHAPTERS.find((x) => x.n === finishedChapter);
        s.reputation = clamp((s.reputation ?? 10) + 5);
        pushNotification(s, '🏆', `Chapter ${finishedChapter} complete!`,
          `${ch?.title ?? ''} done. Reputation +5 — campus don dey know your name.`);
        pushGroup(s, 'classrep', `🎉 Make una hail our own! Chapter ${finishedChapter} (${ch?.title ?? ''}) complete. NSU no fit carry last!`);
        s.unread = { ...s.unread, group: (s.unread.group ?? 0) + 1 };
        msgs.push(`🏆 Chapter ${finishedChapter} complete: ${ch?.title ?? ''}! Reputation +5`);
      }
    }
    return msgs;
  };

  const applyEffect = useCallback((effect: Effect, resultMsg?: string): boolean => {
    const cur = saveRef.current;
    if (!cur) return false;
    if (effect.money && effect.money < 0 && cur.money + effect.money < 0) {
      toast(`Not enough money — you need ${naira(effect.money)} but have ${naira(cur.money)}.`);
      return false;
    }
    const s: SaveState = JSON.parse(JSON.stringify(cur));
    if (effect.sleep) {
      s.day += 1;
      s.minutes = 7 * 60;
      const acc = ACCOMMODATIONS[s.accommodation?.type ?? 'university'];
      const furnitureComfort = (s.furniture ?? []).reduce(
        (sum, id) => sum + (FURNITURE_ITEMS[id]?.comfort ?? 0), 0);
      s.needs.energy = acc.sleepEnergy;
      s.needs.hunger = clamp(s.needs.hunger - 15);
      s.needs.hygiene = clamp(s.needs.hygiene - 10 + acc.hygiene);
      s.needs.comfort = clamp(55 + acc.comfort + furnitureComfort);
      for (const k of Object.keys(s.flags)) if (k.startsWith('talked_') || k === 'calledHome') delete s.flags[k];
      s.hustleDay = s.day;
      s.hustleCounts = {};
      if (acc.transport > 0) {
        if (s.money >= acc.transport) {
          addTx(s, 'Daily transport to campus', -acc.transport, 'Transport');
        } else {
          s.needs.comfort = clamp(s.needs.comfort - 10);
          pushNotification(s, '🚌', 'Transport wahala', 'You could not afford transport from off-campus today. Trekking no be small thing.');
        }
      }
      // Scheduled weekly allowance (Phase 8)
      if (s.day >= (s.allowanceNextDay ?? 8)) {
        const amt = ALLOWANCE[s.character.background];
        if (Math.random() < 0.25) {
          s.allowanceNextDay = s.day + 1;
          pushNotification(s, '📱', 'Allowance delayed', 'Mummy: “Alert never drop o, manage till tomorrow abeg.” Your allowance now lands tomorrow.');
          setTimeout(() => setEvent({
            title: '⏳ Allowance delayed!',
            body: `Home says the ${naira(amt)} allowance will land tomorrow instead. How will you manage today?`,
            choices: [
              { label: 'Borrow ₦3,000 from Blessing', desc: 'Roommate to the rescue. Relationship up.', effect: { label: 'Borrowed from roommate', money: 3000, category: 'Loans', relationship: { id: 'blessing', delta: 6 }, needs: { comfort: 6 } }, result: 'Blessing sent it sharp sharp. Correct roommate 💚' },
              { label: 'Call home and beg small', desc: 'Something small may drop now.', effect: { label: 'Emergency support from home', money: 2000, category: 'Allowance', needs: { social: 6, comfort: 4 }, minutes: 20 }, result: '₦2,000 emergency support landed. Mothers ehn 💚' },
              { label: 'Manage am — hustle today', desc: 'No borrowing. Open Wallet → Side hustles and earn.', effect: { label: 'Managed without allowance', needs: { comfort: -4, fun: -4 } }, result: 'You go survive. Time to hustle!' },
            ],
          }), 900);
        } else {
          s.allowanceNextDay = (s.allowanceNextDay ?? s.day) + ALLOWANCE_EVERY_DAYS;
          if (s.allowanceNextDay <= s.day) s.allowanceNextDay = s.day + ALLOWANCE_EVERY_DAYS;
          addTx(s, 'Weekly allowance from home', amt, 'Allowance');
          pushNotification(s, '💸', 'Allowance alert', `Weekly allowance from home: +${naira(amt)} landed. Next one on Day ${s.allowanceNextDay}.`);
          setTimeout(() => toast(`📱 Alert! Weekly allowance: +${naira(amt)}`), 600);
        }
      }
      // Phone orders arrive (Phase 12)
      const arriving = (s.orders ?? []).filter((o) => o.arriveDay <= s.day);
      if (arriving.length) {
        s.orders = (s.orders ?? []).filter((o) => o.arriveDay > s.day);
        for (const o of arriving) {
          if (ITEM_BY_ID[o.itemId]?.category === 'furniture') {
            if (!(s.furnitureOwned ?? []).includes(o.itemId)) s.furnitureOwned = [...(s.furnitureOwned ?? []), o.itemId];
            if (!(s.furniture ?? []).includes(o.itemId)) s.furniture = [...(s.furniture ?? []), o.itemId];
          } else {
            s.inventory[o.itemId] = (s.inventory[o.itemId] ?? 0) + o.qty;
          }
          pushNotification(s, '📦', 'Delivery arrived',
            `${ITEM_BY_ID[o.itemId]?.name ?? o.itemId} ×${o.qty} delivered to your hostel. Check your Bag.`);
        }
        setTimeout(() => toast('📦 Your phone order has arrived! Check your Bag.'), 700);
      }
      // Campus event reminders (Phase 11)
      const todayEv = eventOnDay(s.day);
      const tomorrowEv = eventOnDay(s.day + 1);
      if (todayEv && !(s.eventsAttended ?? []).includes(todayEv.key)) {
        pushNotification(s, todayEv.def.icon, `Today: ${todayEv.def.name}`,
          `Happening today at ${todayEv.def.locationName}. Open Missions → Campus events, go to the venue and tap Attend.`);
        pushGroup(s, 'classrep', `${todayEv.def.icon} TODAY na ${todayEv.def.name} for ${todayEv.def.locationName}! Who dey go? 🙌`);
        s.unread = { ...s.unread, group: (s.unread.group ?? 0) + 1 };
      } else if (tomorrowEv) {
        pushNotification(s, tomorrowEv.def.icon, `Tomorrow: ${tomorrowEv.def.name}`,
          `Tomorrow at ${tomorrowEv.def.locationName}${tomorrowEv.def.cost ? `, entry ${naira(tomorrowEv.def.cost)}` : ', free entry'}. Plan your outfit!`);
      }
      ensureDailyWeekly(s);
      // Guest save prompt on waking up on Day 2 (once per tab session).
      if (s.day === 2 && !cloudUserIdRef.current && !day2PromptRef.current) {
        day2PromptRef.current = true;
        pushNotification(s, '☁️', 'Save your story',
          'You are playing as a guest — refreshing or closing this tab starts you afresh. '
          + 'Sign in from your Profile to keep your progress in the cloud.');
        setTimeout(() => toast('☁️ Day 2 already! Sign in (Profile) to save your progress — guest play resets on refresh.'), 1200);
      }
      // Choice storyline (Phase 11) — from Day 3, unseen ones only
      const unseen = STORYLINES.filter((st) => !(s.storylinesSeen ?? []).includes(st.id));
      if (s.day >= 3 && unseen.length && Math.random() < 0.5) {
        const story = unseen[Math.floor(Math.random() * unseen.length)];
        const showStory = (attempt: number) => {
          if (modalRef.current && attempt < 6) { setTimeout(() => showStory(attempt + 1), 5000); return; }
          if (modalRef.current) return;
          setEvent({
            title: story.title, body: story.body,
            choices: story.choices.map((ch) => ({
              label: ch.label, desc: ch.desc, result: ch.result,
              effect: { ...ch.effect, stat: 'storylines',
                flags: { ...(ch.effect.flags ?? {}), [`story_${story.id}`]: true } },
            })),
          });
        };
        setTimeout(() => showStory(0), 2400);
      }
      // Roommate event (Phase 9) — not in a private apartment
      if ((s.accommodation?.type ?? 'university') !== 'private-apartment' && Math.random() < 0.3 * acc.eventRate + 0.12) {
        setTimeout(() => { if (!modalRef.current) setEvent(pickRoommateEvent()); }, 1600);
      }
    }
    if (effect.money) addTx(s, effect.label, effect.money, effect.category);
    if (effect.needs) for (const [k, v] of Object.entries(effect.needs))
      s.needs[k as NeedKey] = clamp(s.needs[k as NeedKey] + (v ?? 0));
    if (effect.academics) {
      s.academics = clamp(s.academics + effect.academics);
      const codes = Object.keys(s.courseProgress);
      const code = codes[Math.floor(Math.random() * codes.length)];
      s.courseProgress[code] = clamp(s.courseProgress[code] + Math.abs(effect.academics));
    }
    if (effect.attendance) s.attendance += effect.attendance;
    if (effect.inventory) for (const [k, v] of Object.entries(effect.inventory))
      s.inventory[k] = Math.max(0, (s.inventory[k] ?? 0) + v);
    if (effect.flags) Object.assign(s.flags, effect.flags);
    if (effect.relationship) {
      const id = effect.relationship.id;
      s.relationships[id] = clamp((s.relationships[id] ?? 10) + effect.relationship.delta);
    }
    if (effect.minutes) s.minutes += effect.minutes;
    if (effect.reputation) s.reputation = clamp((s.reputation ?? 10) + effect.reputation);
    // Objective counters (Phase 11) — explicit stat tags + label heuristics
    const statKeys = new Set<string>(
      effect.stat ? (Array.isArray(effect.stat) ? effect.stat : [effect.stat]) : []);
    const lbl = effect.label.toLowerCase();
    if (effect.attendance) statKeys.add('lectures');
    if (/study|assignment|library/.test(lbl) && !/tips/.test(lbl)) statKeys.add('studies');
    if (/chat|joke|gist|hangout|hang out|roommate gist|group/.test(lbl)) statKeys.add('socials');
    if (/jollof|swallow|chops|suya|meat pie|shared food/.test(lbl) && (effect.money ?? 0) < 0) statKeys.add('meals');
    if (/football|jog|match|exercise/.test(lbl)) statKeys.add('exercises');
    if ((effect.money ?? 0) < 0 && /bought|buy|data bundle|notebook|toiletries|printing/.test(lbl)) statKeys.add('purchases');
    for (const k of statKeys) bumpStat(s, k);
    // Passive item boosts (Phase 12)
    if (statKeys.has('studies') && ((s.inventory['textbook'] ?? 0) > 0 || (s.inventory['past-questions'] ?? 0) > 0)) {
      s.academics = clamp(s.academics + 3);
    }
    if (effect.followUp) {
      pushNotification(s, effect.followUp.icon, effect.followUp.title, effect.followUp.body);
      if (effect.followUp.groupText) {
        pushGroup(s, effect.followUp.groupFrom ?? 'amara', effect.followUp.groupText);
        s.unread = { ...s.unread, group: (s.unread.group ?? 0) + 1 };
      }
    }
    // Storyline seen tracking
    for (const f of Object.keys(effect.flags ?? {})) {
      if (f.startsWith('story_')) {
        const id = f.slice(6);
        if (!(s.storylinesSeen ?? []).includes(id)) s.storylinesSeen = [...(s.storylinesSeen ?? []), id];
      }
    }

    // Mission chain (Chapters 1-5)
    const missionMsgs = checkMissions(s);
    missionMsgs.forEach((msg, i) => setTimeout(() => toast(msg), 350 + i * 900));
    s.savedAt = new Date().toISOString();
    saveRef.current = s; // sync now: a following update in the same tick must build on this, not overwrite it
    setSave(s);
    if (resultMsg) toast(resultMsg);
    beep();
    return true;
  }, [toast, beep]);

  const mutate = useCallback((fn: (s: SaveState) => void) => {
    const cur = saveRef.current;
    if (!cur) return;
    const s: SaveState = JSON.parse(JSON.stringify(cur));
    fn(s);
    // Hustles/shop/events mutate directly — story missions must still advance.
    const missionMsgs = checkMissions(s);
    s.savedAt = new Date().toISOString();
    saveRef.current = s;
    setSave(s);
    missionMsgs.forEach((msg, i) => setTimeout(() => toast(msg), 400 + i * 900));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toast]);

  // ── Persistence ───────────────────────────────────────────────────────────
  // Guests: progress lives in memory only — refresh/close starts afresh.
  // Signed in: autosave to cloud, throttled (the clock ticks every second,
  // so this schedules at most one upload per window with the latest state).
  useEffect(() => {
    if (!save || !cloudUserIdRef.current) return;
    if (cloudTimerRef.current !== null) return;
    cloudTimerRef.current = window.setTimeout(() => {
      cloudTimerRef.current = null;
      void uploadCloudSave();
    }, 4000);
  }, [save, uploadCloudSave]);

  // Best-effort cloud flush when the tab hides/closes; warn guests instead.
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden' && cloudUserIdRef.current) {
        void uploadCloudSave(undefined, true);
      }
    };
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (cloudUserIdRef.current) {
        void uploadCloudSave(undefined, true);
      } else if (saveRef.current) {
        e.preventDefault();
        e.returnValue = 'You are playing as a guest — your progress will be lost. Sign in to save it to the cloud.';
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [uploadCloudSave]);

  useEffect(() => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ sound, music }));
  }, [sound, music]);

  // Background music: browsers require a user gesture before audio can
  // start, so begin on the first tap/keypress when music is enabled.
  useEffect(() => {
    if (!music) { stopMusic(); return; }
    const start = () => startMusic();
    window.addEventListener('pointerdown', start);
    window.addEventListener('keydown', start);
    return () => {
      window.removeEventListener('pointerdown', start);
      window.removeEventListener('keydown', start);
    };
  }, [music]);

  const toggleMusic = (on: boolean) => {
    setMusic(on);
    // The settings click itself is a gesture, so this can start at once.
    if (on) startMusic(); else stopMusic();
  };

  useEffect(() => {
    if (!supabase) { trackSessionStarted(false, null); return; }
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      const user = session?.user ?? null;
      if (!user) {
        cloudUserIdRef.current = null;
        setCloudUser(null);
        setCloudUserId(null);
        setCloudStatus('idle');
        if (event === 'INITIAL_SESSION') {
          trackSessionStarted(false, null);
          setAuthReady(true);
        }
        return;
      }
      if (event === 'TOKEN_REFRESHED') {
        cloudUserIdRef.current = user.id;
        setCloudUser(user.email ?? null);
    setCloudUserId(user.id);
        return;
      }
      void resolveSignedIn(user, event);
    });
    return () => data.subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Phaser mount ──────────────────────────────────────────────────────────
  const openNpc = useCallback((id: string) => {
    if (modalRef.current) return;
    setNpcReply('');
    setNpcId(id);
    if (id === 'blessing') {
      setTimeout(() => applyEffect({ label: 'Met roommate', flags: { metRoommate: true } }), 50);
    }
  }, [applyEffect]);

  const enterBuilding = useCallback((id: string) => {
    const cur = saveRef.current;
    if (!cur || fading) return;
    setFading(true);
    setTimeout(() => {
      gameRef.current?.enterInterior(id, undefined, {
        type: cur.accommodation?.type ?? 'university',
        room: cur.accommodation?.room ?? 'Block C · Room 12',
        furniture: cur.furniture ?? [],
      });
      setInteriorId(id);
      setNearby(null);
      const s: SaveState = JSON.parse(JSON.stringify(saveRef.current ?? cur));
      s.interior = { buildingId: id, gx: 8, gy: 11.2 };
      if (id === 'hostel') s.flags.visitedHostel = true;
      saveRef.current = s;
      setSave(s);
      setFading(false);
      const b = BUILDINGS.find((x) => x.id === id);
      toast(`🚪 You entered ${b?.name ?? 'the building'}. Walk around — press E at the highlighted spots or head to the exit door.`);
      const now = saveRef.current;
      if (now?.delivery && now.delivery.targetId === id) {
        const job = now.delivery;
        const late = now.day > job.day || (now.day === job.day && now.minutes > job.deadline);
        const pay = late ? Math.round(job.pay / 2) : job.pay;
        mutate((sv) => {
          sv.delivery = null;
          addTx(sv, `Campus delivery to ${job.targetName}${late ? ' (late)' : ''}`, pay, 'Hustle income');
          bumpStat(sv, 'hustles'); bumpStat(sv, 'hustleEarnings', pay);
          sv.needs.energy = clamp(sv.needs.energy - 8);
          pushNotification(sv, '🛵', 'Delivery complete', `Delivered to ${job.targetName}. +${naira(pay)}${late ? ' (halved — you were late)' : ''}.`);
        });
        setTimeout(() => toast(`🛵 Delivery complete! +${naira(pay)}${late ? ' (late — pay halved)' : ''}`), 500);
      }
    }, 380);
  }, [fading, toast, mutate]);

  const exitBuilding = useCallback(() => {
    const cur = saveRef.current;
    if (!cur || fading) return;
    const b = BUILDINGS.find((x) => x.id === (interiorId ?? cur.interior?.buildingId));
    setFading(true);
    setTimeout(() => {
      gameRef.current?.exitInterior(b?.door ?? cur.pos);
      setInteriorId(null);
      setNearby(null);
      setBuildingId(null);
      const s: SaveState = JSON.parse(JSON.stringify(saveRef.current ?? cur));
      s.interior = null;
      if (b) s.pos = { ...b.door };
      saveRef.current = s;
      setSave(s);
      setFading(false);
    }, 380);
  }, [fading, interiorId]);

  const interact = useCallback(() => {
    const t = nearbyRef.current;
    if (!t || modalRef.current) return;
    if (t.kind === 'npc') openNpc(t.id);
    else if (t.kind === 'exit') exitBuilding();
    else if (t.kind === 'object') setBuildingId(t.id);
    else enterBuilding(t.id);
  }, [openNpc, enterBuilding, exitBuilding]);

  useEffect(() => {
    if (screen !== 'game' || !save || !canvasHostRef.current || gameRef.current) return;
    if (save.interior) setInteriorId(save.interior.buildingId);
    gameRef.current = createGame(canvasHostRef.current, displayCharacter, save.pos, {
      onNearby: (t) => setNearby(t),
      onNpcClick: (id) => openNpc(id),
      onInteractKey: () => interact(),
      onObjectClick: (buildingId) => { if (!modalRef.current) setBuildingId(buildingId); },
      onExitInterior: () => exitBuilding(),
      onInteriorMove: (buildingId, gx, gy) => {
        const cur = saveRef.current;
        if (!cur) return;
        if (cur.interior && Math.abs(cur.interior.gx - gx) < 0.05 && Math.abs(cur.interior.gy - gy) < 0.05) return;
        setSave({ ...cur, interior: { buildingId, gx, gy } });
      },
      onMove: (gx, gy) => {
        const cur = saveRef.current;
        if (!cur) return;
        if (Math.abs(cur.pos.gx - gx) < 0.05 && Math.abs(cur.pos.gy - gy) < 0.05) return;
        setSave({ ...cur, pos: { gx, gy } });
      },
    }, save.interior, {
      type: save.accommodation?.type ?? 'university',
      room: save.accommodation?.room ?? 'Block C · Room 12',
      furniture: save.furniture ?? [],
    }, bagColour);
    return () => { gameRef.current?.destroy(); gameRef.current = null; };
    // Mount once per game session; character/pos changes are handled in-world.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, gameSessionKey]);

  useEffect(() => { gameRef.current?.setPaused(modalOpen); }, [modalOpen]);

  // Generate today's daily/weekly missions as soon as the game loads.
  useEffect(() => {
    if (screen !== 'game' || !saveRef.current) return;
    const cur = saveRef.current;
    if (cur.daily?.day !== cur.day || (cur.daily?.ids ?? []).length === 0 || !cur.weekly?.id) {
      mutate((sv) => ensureDailyWeekly(sv));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);

  // ── Clock, needs decay, random events ─────────────────────────────────────
  useEffect(() => {
    if (screen !== 'game') return;
    const tick = setInterval(() => {
      if (modalRef.current || !saveRef.current) return;
      const s: SaveState = JSON.parse(JSON.stringify(saveRef.current));
      s.minutes += 2; // 1 real second = 2 game minutes
      const late = s.minutes >= 23 * 60 || s.minutes < 5 * 60;
      s.needs.hunger = clamp(s.needs.hunger - 0.1);
      s.needs.energy = clamp(s.needs.energy - (late ? 0.28 : 0.075));
      s.needs.hygiene = clamp(s.needs.hygiene - 0.05);
      s.needs.social = clamp(s.needs.social - 0.07);
      s.needs.fun = clamp(s.needs.fun - ((s.inventory['earbuds'] ?? 0) > 0 ? 0.035 : 0.06));
      s.needs.comfort = clamp(s.needs.comfort - 0.05);
      if (s.minutes >= 1440) { s.minutes -= 1440; s.day += 1; ensureDailyWeekly(s); }
      if (s.delivery && (s.day > s.delivery.day || (s.day === s.delivery.day && s.minutes > s.delivery.deadline + 240))) {
        pushNotification(s, '🛵', 'Delivery cancelled', `You missed the delivery to ${s.delivery.targetName} by too long. The customer cancelled.`);
        s.delivery = null;
      }
      for (const k of Object.keys(s.needs) as NeedKey[]) {
        const flag = `lowneed_${k}_${s.day}`;
        if (s.needs[k] < 25 && !s.flags[flag]) {
          s.flags[flag] = true;
          pushNotification(s, '⚠️', `${k[0].toUpperCase() + k.slice(1)} is low`,
            `Your ${k} is at ${Math.round(s.needs[k])}%. Take care of yourself, abeg.`);
        }
      }
      saveRef.current = s;
      setSave(s);
    }, 1000);
    const events = setInterval(() => {
      if (modalRef.current || !saveRef.current || Math.random() > 0.4) return;
      const ev = pickEvent(saveRef.current);
      if (ev.title.includes('Surprise test')) announceImpromptu();
      else {
        setEvent(ev);
        const s: SaveState = JSON.parse(JSON.stringify(saveRef.current));
        pushNotification(s, '📌', ev.title.replace(/^\S+\s/, ''), ev.body);
        saveRef.current = s;
        setSave(s);
      }
    }, 75000);
    const ambient = setInterval(() => {
      if (!saveRef.current || Math.random() > 0.55) return;
      const s: SaveState = JSON.parse(JSON.stringify(saveRef.current));
      const msg = GROUP_AMBIENT[Math.floor(Math.random() * GROUP_AMBIENT.length)];
      pushGroup(s, msg.from, msg.text);
      s.unread = { ...s.unread, group: (s.unread.group ?? 0) + 1 };
      saveRef.current = s;
      setSave(s);
    }, 100000);
    return () => { clearInterval(tick); clearInterval(events); clearInterval(ambient); };
  }, [screen]);

  // ── Screen actions ────────────────────────────────────────────────────────
  const startNewGame = () => {
    const character = { ...draft, nickname: draft.nickname.trim() || draft.firstName.trim() };
    const s = newSave(character);
    // Guest: memory only. Signed in: cloud autosave picks this up.
    lastUploadedRef.current = '';
    saveRef.current = s;
    setSave(s);
    setInteriorId(null);
    setPanel(null); setBuildingId(null); setNpcId(null); setEvent(null);
    setScreen('game');
    trackEvent('character_created', { department: character.department },
      cloudUserIdRef.current);
    setTimeout(() => toast(`Welcome to Naija State University, ${character.nickname}! Head to the Admin Block to register.`), 800);
    if (!cloudUserIdRef.current && supabaseConfigured) {
      setTimeout(() => toast('👤 Playing as guest — progress resets if you refresh or close this tab. Sign in from your Profile to save your story ☁️'), 3400);
    }
  };

  const continueGame = () => {
    // In-session save only: guest session in this tab, or the cloud save
    // fetched after sign-in. After a refresh, guests have nothing to resume.
    const s = saveRef.current;
    if (!s) {
      toast(cloudUser
        ? 'No cloud save yet — start a New Game and it will save to your account.'
        : 'No session to resume — sign in to continue your saved story, or start a New Game.');
      return;
    }
    setInteriorId(s.interior?.buildingId ?? null);
    setScreen('game');
  };

  // ── Legacy device save choices (menu notice) ──────────────────────────────
  // No "continue as guest": a story from a previous play can only be
  // continued by signing in (claiming it into the cloud) — or discarded.
  const claimLegacyToCloud = () => {
    try { localStorage.setItem(CLAIM_KEY, '1'); } catch { /* storage unavailable */ }
    setCloudMsg('Sign in and we will move this save into your cloud account.');
    setShowCloud(true);
  };

  const discardLegacy = () => {
    if (!window.confirm('Discard the saved game on this device? This cannot be undone.')) return;
    clearLegacy();
    toast('Device save discarded. Fresh admission, fresh story.');
  };

  const resetSave = async () => {
    const signedIn = Boolean(cloudUserIdRef.current);
    if (!window.confirm(signedIn
      ? 'Delete your cloud save and current session? This cannot be undone.'
      : 'Delete your current guest session? This cannot be undone.')) return;
    if (supabase && cloudUserIdRef.current) {
      try {
        await supabase.from('player_saves').delete().eq('user_id', cloudUserIdRef.current);
      } catch { /* still clear locally */ }
    }
    clearLegacy();
    lastUploadedRef.current = '';
    setCloudStatus(signedIn ? 'idle' : cloudStatus);
    saveRef.current = null;
    setSave(null);
    setShowSettings(false);
    setPanel(null);
    setScreen('menu');
    toast('Save deleted. Fresh admission, fresh story.');
  };

  // ── Cloud save (shared by menu + profile) ─────────────────────────────────
  const sendMagicLink = async () => {
    if (!supabase) return;
    const email = cloudEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setCloudMsg('Please enter a valid email address.');
      return;
    }
    // Clicking the magic link reloads the page, which would end a guest
    // session — so a guest with progress stashes it as a pending claim.
    // It is uploaded (or confirmed against an existing cloud save) right
    // after sign-in, then removed from the device. Guests who never ask
    // to sign in keep nothing on the device.
    const current = saveRef.current;
    if (current && !cloudUserIdRef.current) {
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(current));
        localStorage.setItem(CLAIM_KEY, '1');
        legacyRef.current = current;
        setLegacySave(current);
      } catch { /* storage unavailable — sign-in still proceeds */ }
    }
    setCloudBusy(true);
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: window.location.origin },
    });
    setCloudBusy(false);
    setCloudMsg(error
      ? `Could not send the link: ${error.message}`
      : 'Check your email for the sign-in link 📧 — clicking it brings you back here, signed in'
        + (current ? ', and your current story moves to the cloud.' : '.'));
  };

  const saveToCloud = async () => {
    if (!supabase || !saveRef.current || !cloudUserIdRef.current) return;
    setCloudBusy(true);
    const ok = await uploadCloudSave(undefined, true);
    setCloudBusy(false);
    setCloudMsg(ok ? 'Saved to the cloud ☁️' : 'Cloud save failed — check your connection and try again.');
  };

  const loadFromCloud = async () => {
    if (!supabase || !cloudUserIdRef.current) return;
    setCloudBusy(true);
    const { data: row, error } = await supabase.from('player_saves')
      .select('save_data').eq('user_id', cloudUserIdRef.current).maybeSingle();
    setCloudBusy(false);
    if (error) { setCloudMsg(`Could not load cloud save: ${error.message}`); return; }
    const cloudSave = migrateSave(row?.save_data);
    if (!cloudSave) {
      setCloudMsg('No cloud save found for this account yet — start a New Game and it will autosave to your account.');
      return;
    }
    const current = saveRef.current;
    if (current && !sameSave(current, cloudSave)
      && !window.confirm('Replace your current session with your cloud save? Unsaved guest progress will be lost.')) return;
    adoptSave(cloudSave);
    lastUploadedRef.current = JSON.stringify(cloudSave);
    setCloudStatus('saved');
    trackEvent('cloud_save_loaded', {}, cloudUserIdRef.current);
    setShowCloud(false);
    setPanel(null); setBuildingId(null); setNpcId(null); setEvent(null);
    setScreen('game');
    setTimeout(() => toast(`☁️ Cloud save loaded — welcome back, ${cloudSave.character.nickname}!`), 600);
  };

  const signOutCloud = async () => {
    if (!supabase) return;
    if (!window.confirm(
      'Sign out? Your progress is safe in the cloud, but this tab becomes a guest session — '
      + 'refreshing or closing it will start afresh.')) return;
    await uploadCloudSave(undefined, true);
    await supabase.auth.signOut();
    cloudUserIdRef.current = null;
    lastResolvedUserRef.current = null;
    setCloudUser(null);
    setCloudUserId(null);
    setCloudStatus('idle');
    setCloudMsg('Signed out. You are now playing as a guest in this tab — your cloud save is safe on your account.');
    toast('👤 Signed out — guest session. Refreshing now would start afresh; sign in to resume your cloud story.');
  };

  // ── Impromptu test / quiz ─────────────────────────────────────────────────
  const announceImpromptu = useCallback(() => {
    const cur = saveRef.current;
    if (!cur) return;
    const s: SaveState = JSON.parse(JSON.stringify(cur));
    pushGroup(s, 'classrep', '🚨 IMPROMPTU TEST ALERT! Lecturer just announced a test. Everybody to the lecture hall NOW. No time to cram o!');
    s.unread = { ...s.unread, group: (s.unread.group ?? 0) + 1 };
    pushNotification(s, '📝', 'Impromptu test!', 'Your lecturer announced a surprise test. Take it or dodge it — your choice, your consequence.');
    saveRef.current = s;
    setSave(s);
    setTestPrompt(true);
  }, []);

  const startQuiz = (kind: 'impromptu' | 'revision' | 'tutoring') => {
    const cur = saveRef.current;
    if (!cur) return;
    setTestPrompt(false);
    setBuildingId(null);
    setPanel(null);
    if (kind === 'tutoring') {
      const others = DEPARTMENTS.filter((d) => d !== cur.character.department);
      const dept = others[Math.floor(Math.random() * others.length)];
      setQuiz({ kind, questions: pickQuestions(dept, [], 3) });
    } else {
      setQuiz({ kind, questions: pickQuestions(cur.character.department, cur.seenQuestions ?? [], 5) });
    }
  };

  const dodgeTest = () => {
    setTestPrompt(false);
    const cur = saveRef.current;
    if (!cur) return;
    const s: SaveState = JSON.parse(JSON.stringify(cur));
    s.academics = clamp(s.academics - 3);
    s.needs.comfort = clamp(s.needs.comfort - 8);
    s.needs.fun = clamp(s.needs.fun + 6);
    s.lastTestDay = s.day;
    pushGroup(s, 'tunde', 'Who else dodge that test? 😂 Make una no tell lecturer o.');
    pushNotification(s, '🏃', 'You dodged the test', 'You escaped, but your preparation dipped and the lecturer noticed your empty seat.');
    saveRef.current = s;
    setSave(s);
    toast('You dodged the test 🏃 Preparation -3. The lecturer noticed sha…');
  };

  const finishQuiz = (result: QuizResult) => {
    const kind = quiz?.kind ?? 'revision';
    setQuiz(null);
    const cur = saveRef.current;
    if (!cur) return;
    const s: SaveState = JSON.parse(JSON.stringify(cur));
    const pct = result.total ? result.score / result.total : 0;
    if (kind === 'tutoring') {
      const pay = result.score * 1200;
      if (pay > 0) addTx(s, `Tutoring session (${result.score}/${result.total} correct)`, pay, 'Hustle income');
      bumpStat(s, 'hustles'); bumpStat(s, 'hustleEarnings', pay);
      s.needs.energy = clamp(s.needs.energy - 10);
      s.needs.social = clamp(s.needs.social + 6);
      s.minutes += 60;
      s.academics = clamp(s.academics + 2);
      pushNotification(s, '🧑‍🏫', 'Tutoring done', `Your student scored ${result.score}/${result.total} with your help. Earned ${naira(pay)}.`);
      saveRef.current = s;
      setSave(s);
      toast(pay > 0 ? `🧑‍🏫 Tutoring paid ${naira(pay)}!` : '🧑‍🏫 Tough session — no pay this time. Revise and retry.');
      beep();
      return;
    }
    const grade = pct >= 0.7 ? 'A' : pct >= 0.6 ? 'B' : pct >= 0.5 ? 'C' : pct >= 0.45 ? 'D' : pct >= 0.4 ? 'E' : 'F';
    const course = result.answers[0]?.q.course ?? 'GST 101';
    s.academics = clamp(s.academics + Math.round(pct * 14) - (pct < 0.4 ? 2 : 0));
    const codes = Object.keys(s.courseProgress);
    const code = codes.find((cd) => course.startsWith(cd.split(' ')[0])) ?? codes[0];
    if (code) s.courseProgress[code] = clamp(s.courseProgress[code] + Math.round(pct * 18));
    if (kind === 'impromptu') s.attendance += 1;
    s.needs.energy = clamp(s.needs.energy - 6);
    s.needs.comfort = clamp(s.needs.comfort + (pct >= 0.5 ? 10 : -8));
    s.needs.fun = clamp(s.needs.fun + (pct >= 0.7 ? 8 : 0));
    s.lastTestDay = s.day;
    s.testHistory = [...(s.testHistory ?? []), {
      day: s.day, course, score: result.score, total: result.total, grade, kind,
    }].slice(-20);
    s.seenQuestions = [...new Set([...(s.seenQuestions ?? []),
      ...result.answers.map((a) => a.q.id)])].slice(-200);
    if (pct >= 0.8) addTx(s, 'Test excellence reward', 2000, 'Rewards');
    pushNotification(s, '📝', `${kind === 'impromptu' ? 'Impromptu test' : 'Revision quiz'} result`,
      `You scored ${result.score}/${result.total} (Grade ${grade}) in ${course}.${pct >= 0.8 ? ' ₦2,000 excellence reward added!' : ''}`);
    if (kind === 'impromptu')
      pushGroup(s, 'amara', pct >= 0.5
        ? 'That test no too hard sha. How una do? 👀'
        : 'Omo that test humble me 😭 Library from tomorrow, no excuses.');
    bumpStat(s, 'quizzes');
    if (pct >= 0.7) s.reputation = clamp((s.reputation ?? 10) + 2);
    checkMissions(s).forEach((msg, i) => setTimeout(() => toast(msg), 600 + i * 900));
    saveRef.current = s;
    setSave(s);
    toast(`📝 ${result.score}/${result.total} — Grade ${grade}${pct >= 0.8 ? ' · +₦2,000 reward!' : ''}`);
    beep();
  };

  const handleBuildingChoice = (choice: Choice) => {
    if (choice.action === 'quiz-revision') { startQuiz('revision'); return; }
    if (applyEffect(choice.effect, choice.result)) {
      if (choice.effect.sleep) setBuildingId(null);
      if (choice.action === 'lecture') {
        const cur = saveRef.current;
        if (cur && cur.lastTestDay !== cur.day && Math.random() < 0.45) {
          setBuildingId(null);
          setTimeout(() => announceImpromptu(), 900);
        }
      }
    }
  };


  // ── Phase 8: side hustles ─────────────────────────────────────────────────
  const hustleCount = (id: string) => {
    const cur = saveRef.current;
    if (!cur || cur.hustleDay !== cur.day) return 0;
    return cur.hustleCounts?.[id] ?? 0;
  };
  const bumpHustle = (sv: SaveState, id: string) => {
    if (sv.hustleDay !== sv.day) { sv.hustleDay = sv.day; sv.hustleCounts = {}; }
    sv.hustleCounts = { ...sv.hustleCounts, [id]: (sv.hustleCounts[id] ?? 0) + 1 };
  };
  const hustleGate = (id: string, limit: number, energy: number): boolean => {
    const cur = saveRef.current;
    if (!cur) return false;
    if (hustleCount(id) >= limit) { toast('You have done this hustle enough for today. Rest small, come back tomorrow.'); return false; }
    if (cur.needs.energy < energy) { toast(`Too tired — energy is ${Math.round(cur.needs.energy)}%. Eat or rest first.`); return false; }
    return true;
  };

  const startTutoring = () => {
    if (!hustleGate('tutoring', 2, 15)) return;
    mutate((sv) => bumpHustle(sv, 'tutoring'));
    startQuiz('tutoring');
  };

  const DESIGN_BRIEFS = [
    { brief: 'A bakery flyer that must feel warm and tasty', options: ['Cream + orange + brown', 'Neon green + black', 'Grey + navy + white'], answer: 0 },
    { brief: 'A tech startup logo that must feel trustworthy', options: ['Pink + yellow polka dots', 'Blue + white, clean lines', 'Brown + beige vintage'], answer: 1 },
    { brief: 'A party poster that must pop at night', options: ['Pale beige, tiny text', 'White on light grey', 'Purple + gold, bold type'], answer: 2 },
    { brief: 'A clinic banner that must feel calm and clean', options: ['Red + black, sharp angles', 'Soft teal + white', 'Orange + purple clash'], answer: 1 },
    { brief: 'A football viewing centre banner, full energy', options: ['Green + gold, big bold letters', 'Pastel pink, thin font', 'Plain white, no text'], answer: 0 },
    { brief: 'A luxury perfume ad, premium feel', options: ['Bright red + yellow', 'Black + gold, lots of space', 'Green + brown stripes'], answer: 1 },
  ];
  const startDesign = () => {
    if (!hustleGate('freelance', 2, 12)) return;
    mutate((sv) => bumpHustle(sv, 'freelance'));
    const b = DESIGN_BRIEFS[Math.floor(Math.random() * DESIGN_BRIEFS.length)];
    setDesignTask({ round: 1, score: 0, ...b });
  };
  const answerDesign = (i: number) => {
    if (!designTask) return;
    const score = designTask.score + (i === designTask.answer ? 1 : 0);
    if (designTask.round >= 3) {
      setDesignTask(null);
      const pay = score * 1500;
      mutate((sv) => {
        if (pay > 0) addTx(sv, `Freelance design gig (${score}/3 briefs)`, pay, 'Hustle income');
        bumpStat(sv, 'hustles'); bumpStat(sv, 'hustleEarnings', pay);
        sv.needs.energy = clamp(sv.needs.energy - 12);
        sv.needs.fun = clamp(sv.needs.fun + 6);
        sv.minutes += 90;
        pushNotification(sv, '🎨', 'Design gig done', `Client approved ${score}/3 designs. Earned ${naira(pay)}.`);
      });
      toast(pay > 0 ? `🎨 Client paid ${naira(pay)}!` : '🎨 Client no gree. No pay — try another brief tomorrow.');
      beep();
    } else {
      const b = DESIGN_BRIEFS[Math.floor(Math.random() * DESIGN_BRIEFS.length)];
      setDesignTask({ round: designTask.round + 1, score, ...b });
    }
  };

  const buySnackStock = () => {
    const cur = saveRef.current;
    if (!cur) return;
    if (cur.money < 4000) { toast(`You need ${naira(4000)} for 10 snack packs — you have ${naira(cur.money)}.`); return; }
    mutate((sv) => {
      addTx(sv, 'Snack stock (10 packs)', -4000, 'Business stock');
      sv.snackStock = (sv.snackStock ?? 0) + 10;
      sv.minutes += 20;
    });
    toast('📦 Bought 10 snack packs at ₦400 each. Sell at ₦700 for profit!');
  };
  const sellSnacks = () => {
    const cur = saveRef.current;
    if (!cur) return;
    if ((cur.snackStock ?? 0) <= 0) { toast('No snack stock. Buy stock first at the Market / Hustle panel.'); return; }
    if (!hustleGate('snacks', 1, 8)) return;
    const demand = 3 + Math.floor(Math.random() * 8); // 3–10 buyers
    const sold = Math.min(cur.snackStock, demand);
    const revenue = sold * 700;
    mutate((sv) => {
      bumpHustle(sv, 'snacks');
      sv.snackStock -= sold;
      addTx(sv, `Snack sales (${sold} packs)`, revenue, 'Hustle income');
      bumpStat(sv, 'hustles'); bumpStat(sv, 'hustleEarnings', revenue);
      sv.needs.energy = clamp(sv.needs.energy - 8);
      sv.needs.social = clamp(sv.needs.social + 8);
      sv.minutes += 60;
      pushNotification(sv, '🍪', 'Snack sales', `Sold ${sold} packs for ${naira(revenue)}. ${sv.snackStock} left in stock.`);
    });
    toast(`🍪 Sold ${sold} packs — +${naira(revenue)}!`);
    beep();
  };

  const acceptDelivery = () => {
    const cur = saveRef.current;
    if (!cur) return;
    if (cur.delivery) { toast(`You already have a delivery to ${cur.delivery.targetName}. Finish that one first.`); return; }
    if (!hustleGate('delivery', 3, 10)) return;
    const targets = BUILDINGS.filter((b) => b.id !== interiorId);
    const t = targets[Math.floor(Math.random() * targets.length)];
    const pay = 2500 + Math.floor(Math.random() * 4) * 500;
    mutate((sv) => {
      bumpHustle(sv, 'delivery');
      sv.delivery = { targetId: t.id, targetName: t.name, pay, day: sv.day, deadline: sv.minutes + 180 };
      pushNotification(sv, '🛵', 'Delivery job accepted', `Deliver a parcel to ${t.name} by ${fmtTime(sv.minutes + 180)} for ${naira(pay)}. Enter the building to deliver.`);
    });
    setPanel(null);
    toast(`🛵 Deliver to ${t.name} by ${fmtTime(cur.minutes + 180)} — enter the building to complete. Pay: ${naira(pay)}`);
  };

  const workShift = () => {
    if (!hustleGate('shift', 1, 20)) return;
    const places = ['Cafeteria assistant shift', 'Library assistant shift', 'Student Centre event shift'];
    const place = places[Math.floor(Math.random() * places.length)];
    const bonus = Math.random() < 0.3 ? 1000 : 0;
    mutate((sv) => {
      bumpHustle(sv, 'shift');
      addTx(sv, place + (bonus ? ' + tip' : ''), 3500 + bonus, 'Hustle income');
      bumpStat(sv, 'hustles'); bumpStat(sv, 'hustleEarnings', 3500 + bonus);
      sv.needs.energy = clamp(sv.needs.energy - 20);
      sv.needs.hunger = clamp(sv.needs.hunger - 10);
      sv.needs.social = clamp(sv.needs.social + 8);
      sv.minutes += 180;
      pushNotification(sv, '🧑‍🍳', 'Shift complete', `${place} done. Earned ${naira(3500 + bonus)}${bonus ? ' (including a tip!)' : ''}.`);
    });
    toast(`🧑‍🍳 Shift done — +${naira(3500 + bonus)}${bonus ? ' with tip!' : ''}`);
    beep();
  };

  // ── Phase 9: accommodation, furniture, roommate ───────────────────────────
  const switchAccommodation = (type: AccommodationType) => {
    const cur = saveRef.current;
    if (!cur) return;
    const acc = ACCOMMODATIONS[type];
    if (cur.accommodation?.type === type) { toast('You already live here.'); return; }
    if (cur.money < acc.fee) {
      toast(`You need ${naira(acc.fee)} for ${acc.name} — you have ${naira(cur.money)}. Hustle and save first!`);
      return;
    }
    if (!window.confirm(`Move to ${acc.name} for ${naira(acc.fee)} (semester fee)? Your current room will be released.`)) return;
    const room = type === 'university' ? `Block ${'ABCD'[Math.floor(Math.random() * 4)]} · Room ${4 + Math.floor(Math.random() * 30)}`
      : type === 'private-hostel' ? `Harmony Hostel · Room ${1 + Math.floor(Math.random() * 40)}`
      : type === 'shared' ? `${1 + Math.floor(Math.random() * 20)} College Road · Flat ${1 + Math.floor(Math.random() * 8)}`
      : `${1 + Math.floor(Math.random() * 20)} University Avenue · Studio ${1 + Math.floor(Math.random() * 12)}`;
    mutate((sv) => {
      addTx(sv, `Accommodation fee — ${acc.name}`, -acc.fee, 'Accommodation');
      sv.accommodation = { type, room };
      sv.needs.comfort = clamp(55 + acc.comfort);
      sv.needs.hygiene = clamp(sv.needs.hygiene + acc.hygiene);
      sv.flags.visitedHostel = true;
      pushNotification(sv, '🏠', 'New accommodation', `You moved into ${acc.name} (${room}). ${acc.roommates}.`);
      if (type !== 'private-apartment')
        sv.chats = { ...sv.chats, blessing: [...(sv.chats.blessing ?? []),
          { id: uid(), from: 'blessing', text: `New room, new chapter! ${room} go sweet us die 😄`, day: sv.day, time: fmtTime(sv.minutes) }].slice(-80) };
    });
    toast(`🏠 Welcome to ${acc.name} — ${room}! Enter the Hostel building to see your room.`);
    beep();
  };

  const buyFurniture = (id: string) => {
    const cur = saveRef.current;
    const item = FURNITURE_ITEMS[id];
    if (!cur || !item) return;
    if ((cur.furniture ?? []).includes(id)) {
      // sell back at half price
      if (!window.confirm(`Sell your ${item.name} for ${naira(item.price / 2)}?`)) return;
      mutate((sv) => {
        sv.furniture = sv.furniture.filter((f) => f !== id);
        sv.furnitureOwned = (sv.furnitureOwned ?? []).filter((f) => f !== id);
        addTx(sv, `Sold ${item.name}`, Math.round(item.price / 2), 'Sales');
        sv.needs.comfort = clamp(sv.needs.comfort - item.comfort);
      });
      toast(`Sold ${item.name}.`);
      return;
    }
    if (cur.money < item.price) { toast(`You need ${naira(item.price)} — you have ${naira(cur.money)}.`); return; }
    mutate((sv) => {
      addTx(sv, `Furniture — ${item.name}`, -item.price, 'Room');
      sv.furniture = [...(sv.furniture ?? []), id];
      sv.furnitureOwned = [...(sv.furnitureOwned ?? []), id];
      bumpStat(sv, 'purchases');
      sv.needs.comfort = clamp(sv.needs.comfort + item.comfort);
      pushNotification(sv, item.icon, 'Room upgraded', `${item.name} added to your room. Comfort +${item.comfort}. Enter your hostel to see it.`);
    });
    toast(`${item.icon} ${item.name} added to your room!`);
    beep();
  };

  const savingsMove = (amount: number) => {
    const cur = saveRef.current;
    if (!cur) return;
    if (amount > 0 && cur.money < amount) { toast(`You only have ${naira(cur.money)} in your wallet.`); return; }
    if (amount < 0 && cur.savings.saved < -amount) { toast('You do not have that much saved yet.'); return; }
    mutate((sv) => {
      if (amount > 0) {
        addTx(sv, `Savings — ${sv.savings.goal}`, -amount, 'Savings');
        sv.savings = { ...sv.savings, saved: sv.savings.saved + amount };
      } else {
        addTx(sv, `Savings withdrawal — ${sv.savings.goal}`, -amount, 'Savings');
        sv.savings = { ...sv.savings, saved: sv.savings.saved + amount };
      }
    });
    toast(amount > 0 ? `🐷 Saved ${naira(amount)} toward your goal.` : `Withdrew ${naira(-amount)} from savings.`);
  };


  // ── Phase 11: daily/weekly claims + campus events ─────────────────────────
  const claimDaily = (id: string) => {
    const cur = saveRef.current;
    if (!cur) return;
    const t = DAILY_TEMPLATES.find((x) => x.id === id);
    if (!t || (cur.daily?.claimed ?? []).includes(id)) return;
    const prog = dailyProgress(cur, id);
    if (prog.cur < prog.target) { toast('Not finished yet — check the progress bar.'); return; }
    mutate((sv) => {
      ensureDailyWeekly(sv);
      sv.daily = { ...sv.daily, claimed: [...(sv.daily.claimed ?? []), id] };
      addTx(sv, `Daily mission: ${t.title}`, t.reward, 'Rewards');
      sv.reputation = clamp((sv.reputation ?? 10) + 1);
      pushNotification(sv, '📅', 'Daily mission claimed', `${t.title} — +${naira(t.reward)}.`);
    });
    toast(`📅 Daily mission reward: +${naira(t.reward)}`);
    beep();
  };

  const claimWeekly = () => {
    const cur = saveRef.current;
    if (!cur) return;
    const t = WEEKLY_TEMPLATES.find((x) => x.id === cur.weekly?.id);
    if (!t || cur.weekly.claimed) return;
    const prog = weeklyProgress(cur);
    if (prog.cur < prog.target) { toast('Weekly mission not finished yet.'); return; }
    mutate((sv) => {
      sv.weekly = { ...sv.weekly, claimed: true };
      addTx(sv, `Weekly mission: ${t.title}`, t.reward, 'Rewards');
      sv.reputation = clamp((sv.reputation ?? 10) + 4);
      pushNotification(sv, '🏆', 'Weekly mission claimed', `${t.title} — +${naira(t.reward)}, reputation +4.`);
    });
    toast(`🏆 Weekly mission reward: +${naira(t.reward)}`);
    beep();
  };

  const canAttendEvent = (occ: EventOccurrence): boolean => {
    const cur = saveRef.current;
    if (!cur || occ.day !== cur.day) return false;
    if (interiorId === occ.def.locationId) return true;
    const b = BUILDINGS.find((x) => x.id === occ.def.locationId);
    if (!b) return false;
    return Math.hypot(cur.pos.gx - b.door.gx, cur.pos.gy - b.door.gy) <= 3.5;
  };

  const goToEvent = (occ: EventOccurrence) => {
    const b = BUILDINGS.find((x) => x.id === occ.def.locationId);
    if (!b) return;
    setPanel(null);
    if (interiorId && interiorId !== occ.def.locationId) exitBuilding();
    setTimeout(() => {
      gameRef.current?.teleport(b.door.gx, b.door.gy);
      toast(`📍 You are at ${b.name}. ${occ.day === (saveRef.current?.day ?? -1)
        ? 'Open Missions → Campus events and tap Attend now!'
        : `${occ.def.name} is on Day ${occ.day}.`}`);
    }, interiorId && interiorId !== occ.def.locationId ? 500 : 50);
  };

  const registerEvent = (occ: EventOccurrence) => {
    mutate((sv) => {
      if (!(sv.eventsRegistered ?? []).includes(occ.key))
        sv.eventsRegistered = [...(sv.eventsRegistered ?? []), occ.key];
      pushNotification(sv, '📌', `Registered: ${occ.def.name}`,
        `Day ${occ.day} at ${occ.def.locationName}. We go remind you.`);
    });
    toast(`📌 Registered for ${occ.def.name} (Day ${occ.day}).`);
  };

  const attendEvent = (occ: EventOccurrence) => {
    const cur = saveRef.current;
    if (!cur) return;
    if ((cur.eventsAttended ?? []).includes(occ.key)) { toast('You already attended this one.'); return; }
    if (occ.day !== cur.day) { toast(`${occ.def.name} is on Day ${occ.day}, not today.`); return; }
    if (!canAttendEvent(occ)) { toast(`Go to ${occ.def.locationName} first, then attend.`); return; }
    if (cur.money < occ.def.cost) {
      toast(`Entry is ${naira(occ.def.cost)} — you have ${naira(cur.money)}. Hustle small first!`);
      return;
    }
    setPanel(null);
    setCampusEvent(occ);
  };

  const chooseEventOption = (occ: EventOccurrence, idx: number) => {
    const choice = occ.def.choices[idx];
    if (!choice) return;
    const cur = saveRef.current;
    if (!cur) return;
    const totalCost = occ.def.cost + Math.max(0, -(choice.effect.money ?? 0));
    if (cur.money < totalCost) { toast(`You need ${naira(totalCost)} in total — you have ${naira(cur.money)}.`); return; }
    setCampusEvent(null);
    mutate((sv) => {
      if (occ.def.cost > 0) addTx(sv, `Event entry — ${occ.def.name}`, -occ.def.cost, 'Events');
      sv.eventsAttended = [...(sv.eventsAttended ?? []), occ.key];
      bumpStat(sv, 'events');
      bumpStat(sv, 'socials');
    });
    const ok = applyEffect({
      ...choice.effect,
      label: choice.effect.label || occ.def.name,
      category: choice.effect.category ?? 'Events',
      reputation: (choice.effect.reputation ?? 0) + 3,
      minutes: (choice.effect.minutes ?? 0) + 90,
      followUp: choice.effect.followUp ?? {
        icon: occ.def.icon, title: occ.def.name,
        body: `You attended ${occ.def.name} at ${occ.def.locationName}. Reputation +3.`,
        groupFrom: 'ngozi',
        groupText: `${occ.def.icon} ${occ.def.name} was lit! Who else show face? Pictures dey my status 📸`,
      },
    }, choice.result);
    if (ok) beep();
  };

  // ── Phase 12: shop, inventory, wardrobe ───────────────────────────────────
  const buyItem = (item: ShopItem, qty: number, online: boolean) => {
    const cur = saveRef.current;
    if (!cur) return;
    const total = item.price * qty + (online ? 500 : 0);
    if (cur.money < total) { toast(`You need ${naira(total)} — you have ${naira(cur.money)}.`); return; }
    if (item.category === 'furniture' && (cur.furnitureOwned ?? []).includes(item.id)) {
      toast('You already own this furniture. Place it from your Bag.');
      return;
    }
    mutate((sv) => {
      addTx(sv, `${online ? 'Phone order' : 'Bought'} ${item.name}${qty > 1 ? ` ×${qty}` : ''}`,
        -total, item.category === 'furniture' ? 'Room' : 'Shopping');
      bumpStat(sv, 'purchases', qty);
      if (online) {
        sv.orders = [...(sv.orders ?? []),
          { id: uid(), itemId: item.id, qty, arriveDay: sv.day + 1 }];
        pushNotification(sv, '📦', 'Order placed',
          `${item.name} ×${qty} ordered by phone. Delivery rider arrives tomorrow (Day ${sv.day + 1}).`);
      } else if (item.category === 'furniture') {
        sv.furnitureOwned = [...(sv.furnitureOwned ?? []), item.id];
        sv.furniture = [...(sv.furniture ?? []), item.id];
        sv.needs.comfort = clamp(sv.needs.comfort + (FURNITURE_ITEMS[item.id]?.comfort ?? 0));
      } else {
        sv.inventory[item.id] = (sv.inventory[item.id] ?? 0) + qty;
      }
      sv.minutes += online ? 10 : 15;
      checkMissions(sv);
    });
    toast(online
      ? `📱 Ordered ${item.name} — arrives tomorrow.`
      : `${item.icon} Bought ${item.name}${qty > 1 ? ` ×${qty}` : ''}. Check your Bag!`);
    beep();
  };

  const useItem = (item: ShopItem) => {
    const cur = saveRef.current;
    if (!cur || (cur.inventory[item.id] ?? 0) <= 0) return;
    applyEffect({
      label: `Used ${item.name}`,
      inventory: { [item.id]: -1 },
      needs: item.needs,
      academics: item.academics,
      minutes: 15,
    }, `Used ${item.name}.`);
  };

  const sellItem = (item: ShopItem) => {
    const cur = saveRef.current;
    if (!cur || (cur.inventory[item.id] ?? 0) <= 0) return;
    const price = Math.round(item.price / 2);
    mutate((sv) => {
      sv.inventory[item.id] = Math.max(0, (sv.inventory[item.id] ?? 0) - 1);
      if (item.equipSlot && sv.equipped?.[item.equipSlot] === item.id && (sv.inventory[item.id] ?? 0) <= 0) {
        const eq = { ...sv.equipped };
        delete eq[item.equipSlot];
        sv.equipped = eq;
      }
      addTx(sv, `Sold ${item.name}`, price, 'Sales');
    });
    toast(`Sold ${item.name} for ${naira(price)}.`);
    beep();
  };

  const equipItem = (slot: string, itemId: string | null) => {
    mutate((sv) => {
      const eq = { ...(sv.equipped ?? {}) };
      if (itemId) eq[slot] = itemId; else delete eq[slot];
      sv.equipped = eq;
      sv.needs.comfort = clamp(sv.needs.comfort + (itemId ? 3 : 0));
      sv.needs.fun = clamp(sv.needs.fun + (itemId ? 3 : 0));
    });
    // Reflect the new outfit in the Phaser world immediately.
    setTimeout(() => {
      const now = saveRef.current;
      if (!now) return;
      const dc: Character = {
        ...now.character,
        topColour: (now.equipped?.top && ITEM_BY_ID[now.equipped.top]?.colour) || now.character.topColour,
        bottomColour: (now.equipped?.bottom && ITEM_BY_ID[now.equipped.bottom]?.colour) || now.character.bottomColour,
        shoeColour: (now.equipped?.shoes && ITEM_BY_ID[now.equipped.shoes]?.colour) || now.character.shoeColour,
      };
      const bag = (now.equipped?.bag && ITEM_BY_ID[now.equipped.bag]?.colour) || '#273469';
      gameRef.current?.setOutfit(dc, bag);
    }, 30);
    toast(itemId ? `👗 Equipped ${ITEM_BY_ID[itemId]?.name ?? 'item'} — fresh look!` : 'Back to your creator outfit.');
    beep();
  };

  const toggleFurniture = (id: string) => {
    const item = FURNITURE_ITEMS[id];
    mutate((sv) => {
      const placed = (sv.furniture ?? []).includes(id);
      sv.furniture = placed
        ? sv.furniture.filter((f) => f !== id)
        : [...(sv.furniture ?? []), id];
      sv.needs.comfort = clamp(sv.needs.comfort + (placed ? -(item?.comfort ?? 0) : (item?.comfort ?? 0)));
    });
    toast((saveRef.current?.furniture ?? []).includes(id)
      ? `${item?.icon} ${item?.name} placed in your room — enter your hostel to see it.`
      : `${item?.icon} ${item?.name} stored.`);
  };

  const sellFurniture = (id: string) => {
    const item = FURNITURE_ITEMS[id];
    if (!item) return;
    if (!window.confirm(`Sell your ${item.name} for ${naira(Math.round(item.price / 2))}?`)) return;
    mutate((sv) => {
      const wasPlaced = (sv.furniture ?? []).includes(id);
      sv.furniture = sv.furniture.filter((f) => f !== id);
      sv.furnitureOwned = (sv.furnitureOwned ?? []).filter((f) => f !== id);
      if (wasPlaced) sv.needs.comfort = clamp(sv.needs.comfort - item.comfort);
      addTx(sv, `Sold ${item.name}`, Math.round(item.price / 2), 'Sales');
    });
    toast(`Sold ${item.name}.`);
  };

  // ── Phone chat ────────────────────────────────────────────────────────────
  const appendChat = (thread: string, msg: ChatMessage, countUnread: boolean) => {
    const cur = saveRef.current;
    if (!cur) return;
    const s: SaveState = JSON.parse(JSON.stringify(cur));
    if (thread === 'group') {
      s.groupChat = [...(s.groupChat ?? []), msg].slice(-120);
    } else {
      s.chats = { ...s.chats, [thread]: [...(s.chats[thread] ?? []), msg].slice(-80) };
    }
    if (countUnread) s.unread = { ...s.unread, [thread]: (s.unread[thread] ?? 0) + 1 };
    saveRef.current = s; // sync now (see applyEffect) — replies were being overwritten by the next update
    setSave(s);
  };

  const viewingThread = (thread: string) =>
    panelRef.current === 'phone' && openThreadRef.current === thread;

  const sendChat = (npcId: string, text: string) => {
    const cur = saveRef.current;
    if (!cur) return;
    appendChat(npcId, { id: uid(), from: 'me', text, day: cur.day, time: fmtTime(cur.minutes) }, false);
    setTyping(npcId);
    // Real-time timer: fires even while the phone panel is open / game clock paused.
    setTimeout(() => {
      setTyping((t) => (t === npcId ? null : t));
      const now = saveRef.current;
      if (!now) return;
      const reply = npcChatReply(npcId, text, now.character.nickname || now.character.firstName);
      const unseen = !viewingThread(npcId);
      appendChat(npcId, { id: uid(), from: npcId, text: reply, day: now.day, time: fmtTime(now.minutes) }, unseen);
      applyEffect({ label: `Chat with ${npcId}`, relationship: { id: npcId, delta: 2 }, needs: { social: 4 } });
      if (unseen && panelRef.current !== 'phone') {
        const name = NPCS.find((n) => n.id === npcId)?.name ?? 'Your friend';
        toast(`💬 ${name} replied — open your Phone to read it.`);
      }
    }, 1800 + Math.random() * 1400);
  };

  const sendGroup = (text: string) => {
    const cur = saveRef.current;
    if (!cur) return;
    appendChat('group', { id: uid(), from: 'me', text, day: cur.day, time: fmtTime(cur.minutes) }, false);
    mutate((sv) => { bumpStat(sv, 'groupPosts'); bumpStat(sv, 'socials'); });
    setTyping('group');
    const replies = groupReply(text);
    replies.forEach((r, i) => {
      setTimeout(() => {
        const now = saveRef.current;
        if (!now) return;
        appendChat('group', { id: uid(), from: r.from, text: r.text, day: now.day, time: fmtTime(now.minutes) },
          !viewingThread('group'));
        if (i === replies.length - 1) {
          setTyping((t) => (t === 'group' ? null : t));
          applyEffect({ label: 'Class group chat', needs: { social: 5, fun: 3 } });
        }
      }, 1600 + i * 1500 + Math.random() * 700);
    });
  };

  const markRead = (thread: string) => {
    const cur = saveRef.current;
    if (!cur || !(cur.unread[thread] > 0)) return;
    setSave({ ...cur, unread: { ...cur.unread, [thread]: 0 } });
  };

  const markAlertsRead = () => {
    const cur = saveRef.current;
    if (!cur || !cur.notifications.some((n) => !n.read)) return;
    setSave({ ...cur, notifications: cur.notifications.map((n) => ({ ...n, read: true })) });
  };

  const building = BUILDINGS.find((b) => b.id === buildingId);
  const npc = NPCS.find((n) => n.id === npcId);
  const mission = save ? ALL_MISSIONS[save.missionIndex] : undefined;
  const unreadTotal = (save
    ? Object.values(save.unread ?? {}).reduce((a, b) => a + b, 0)
      + save.notifications.filter((n) => !n.read).length
    : 0) + liveUnread;

  // ── Menu / intro / creator ────────────────────────────────────────────────
  if (screen !== 'game') {
    return (
      <div className="shell">
        {screen === 'menu' && (
          <main className="menu">
            <div className="menu-sky" aria-hidden="true">
              <div className="sun" />
              <div className="skyline">
                <span className="bld b1" /><span className="bld b2" /><span className="bld b3" />
                <span className="bld b4" /><span className="bld b5" /><span className="bld b6" />
              </div>
              <div className="menu-ground" />
            </div>
            <div className="menu-card">
              <p className="eyebrow">Naija State University presents</p>
              <h1>Campus Life <span>Naija</span></h1>
              <p className="tagline">Your Admission. Your Hustle. Your Story.</p>
              <p className="menu-blurb">
                Create your student, explore an isometric campus, attend lectures,
                make friends, manage your allowance and survive first semester —
                one decision at a time.
              </p>
              {authReady && legacySave && (
                <div className="legacy-notice" role="alert">
                  <strong>💾 Saved story found on this device</strong>
                  <p>
                    {legacySave.character.nickname} · Day {legacySave.day}. You've had your first
                    taste of campus life — to continue this story, sign in and it moves to your
                    cloud account. Guest play always starts afresh.
                  </p>
                  <div className="row gap wrap">
                    {supabaseConfigured && !cloudUser && (
                      <button className="btn primary" onClick={claimLegacyToCloud}>
                        ☁️ Sign in to save &amp; continue
                      </button>
                    )}
                    <button className="btn ghost" onClick={discardLegacy}>🗑 Discard it</button>
                  </div>
                </div>
              )}
              <div className="menu-actions">
                <button className="btn primary big" onClick={() => {
                  if (legacySave && !cloudUser) {
                    if (!window.confirm(
                      'Start afresh as guest? The saved story on this device will be discarded. '
                      + 'To continue that story instead, sign in above.')) return;
                    clearLegacy();
                  }
                  if (hasSave && !window.confirm(cloudUser
                    ? 'Start a new game? Your cloud save will be replaced when you finish creating your character.'
                    : 'Start a new game? Your current guest session will be replaced when you finish creating your character.')) return;
                  setIntroStep(0); setScreen('intro');
                }}>🎓 New Game</button>
                <button className="btn big" disabled={!hasSave} onClick={continueGame}>
                  {hasSave
                    ? (cloudUser ? '▶ Continue' : '▶ Resume session')
                    : '▶ Continue (no save yet)'}
                </button>
                {supabaseConfigured && (
                  <button className="btn big" onClick={() => { setCloudMsg(''); setShowCloud(true); }}>
                    ☁️ {cloudUser ? 'Cloud save' : 'Sign in / Load cloud save'}
                  </button>
                )}
                <button className="btn big ghost" onClick={() => setShowSettings(true)}>⚙ Settings</button>
              </div>
              {cloudUser
                ? <p className="fineprint">☁️ Signed in as {cloudUser} — your story autosaves to the cloud.</p>
                : authReady && (
                  <p className="fineprint">
                    👤 Playing as guest — progress won't be saved after refresh.
                    {supabaseConfigured ? ' Sign in to keep your story.' : ''}
                  </p>
                )}
            </div>
          </main>
        )}

        {screen === 'intro' && (
          <main className="intro">
            <div className="intro-card">
              <p className="eyebrow">Admission letter · NSU</p>
              {introStep === 0 && (<>
                <h2>Dear {draft.firstName || 'future student'},</h2>
                <p>Congratulations! You have been offered admission into <strong>Naija State University</strong>.
                Your journey — lectures, hostel life, new friends, tight allowances and big dreams — starts now.</p>
              </>)}
              {introStep === 1 && (<>
                <h2>How campus works</h2>
                <p>Move with <strong>WASD / arrow keys</strong> or <strong>tap where you want to go</strong>.
                Walk up to buildings and students, then press <strong>E</strong> or the Interact button.
                Watch your needs, your wallet and your GPA — every decision has a consequence.</p>
              </>)}
              {introStep === 2 && (<>
                <h2>Your first semester</h2>
                <p>Register at Admin, find your hostel, meet your roommate and attend your first lecture.
                After that, the campus is yours. Ready to create your student?</p>
              </>)}
              <div className="row gap">
                <button className="btn ghost" onClick={() => setScreen('create')}>Skip intro</button>
                {introStep < 2
                  ? <button className="btn primary" onClick={() => setIntroStep(introStep + 1)}>Next →</button>
                  : <button className="btn primary" onClick={() => setScreen('create')}>Create my student →</button>}
              </div>
              <div className="dots">{[0, 1, 2].map((i) => <span key={i} className={i === introStep ? 'on' : ''} />)}</div>
            </div>
          </main>
        )}

        {screen === 'create' && (
          <Creator draft={draft} setDraft={setDraft}
            onBack={() => setScreen('menu')} onStart={startNewGame} />
        )}

        {showSettings && (
          <SettingsModal sound={sound} setSound={setSound} music={music} setMusic={toggleMusic}
            hasSave={hasSave} cloudUser={cloudUser} onReset={resetSave} onClose={() => setShowSettings(false)} />
        )}
        {showCloud && supabaseConfigured && (
          <section className="panel" role="dialog" aria-label="Cloud save sign in">
            <button className="panel-close" onClick={() => setShowCloud(false)} aria-label="Close">✕</button>
            <div className="panel-body">
              <h2>☁️ Cloud save</h2>
              {cloudUser ? (
                <div className="stack">
                  <p className="muted">Signed in as <strong>{cloudUser}</strong>. Your story
                  autosaves to the cloud{hasSave ? ' — Continue resumes it' : ''}.</p>
                  <button className="btn primary" disabled={cloudBusy} onClick={loadFromCloud}>
                    {cloudBusy ? 'Loading…' : 'Load cloud save & play'}
                  </button>
                  <button className="btn ghost" disabled={cloudBusy} onClick={signOutCloud}>Sign out</button>
                </div>
              ) : (
                <div className="stack">
                  <p className="muted">Sign in with your email and we'll send you a magic sign-in
                  link — no password needed. Signed-in stories autosave to the cloud and follow
                  you to any device. Guest play resets when you refresh or close the tab.</p>
                  <input type="email" placeholder="you@example.com" value={cloudEmail}
                    onChange={(e) => setCloudEmail(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') void sendMagicLink(); }} />
                  <button className="btn primary" disabled={cloudBusy} onClick={sendMagicLink}>
                    {cloudBusy ? 'Sending…' : 'Email me a sign-in link'}
                  </button>
                </div>
              )}
              {cloudMsg && <p className="muted">{cloudMsg}</p>}
            </div>
          </section>
        )}
        <Toasts toasts={toasts} />
      </div>
    );
  }

  if (!save) return null;
  const c = save.character;
  const mood = moodOf(save.needs);

  // ── In-game ───────────────────────────────────────────────────────────────
  return (
    <div className={`shell game-shell${modalOpen ? ' modal-open' : ''}`}>
      <div className="canvas-host" key={gameSessionKey} ref={canvasHostRef} />

      {/* HUD */}
      <header className="hud-top">
        <div className="hud-card identity">
          <div className="portrait"><CharacterPreview c={displayCharacter} size={44} bagColour={bagColour} /></div>
          <div>
            <strong>{c.nickname}</strong>
            <small>100 Level · First Semester</small>
            <small>{mood.label}</small>
          </div>
        </div>
        <div className="hud-card clock">
          <strong>Day {save.day}</strong>
          <small>{fmtTime(save.minutes)}</small>
        </div>
        <button className="hud-card wallet" onClick={() => setPanel('wallet')}>
          <strong>{naira(save.money)}</strong>
          <small>Wallet</small>
        </button>
      </header>

      {cloudUser ? (
        <div className="save-badge cloud" role="status">
          {cloudStatus === 'saving' ? '☁️ Saving to cloud…'
            : cloudStatus === 'error' ? '⚠️ Cloud save failed — check your connection'
            : `☁️ Saved to cloud · ${cloudUser}`}
        </div>
      ) : (
        <button className="save-badge guest" onClick={() => setPanel('profile')}
          title="Sign in to save your progress">
          👤 Guest — progress not saved after refresh · Sign in to save
        </button>
      )}

      <aside className="needs-card" aria-label="Student needs">
        {(Object.keys(NEED_LABELS) as NeedKey[]).map((k) => {
          const pct = Math.round(save.needs[k]);
          return (
            <div className="need" key={k}>
              <span>{NEED_LABELS[k]}</span>
              <div className="bar" role="progressbar" aria-label={`${NEED_LABELS[k]} ${pct} percent`}
                aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                <i style={{ width: `${pct}%` }}
                  className={pct < 30 ? 'low' : pct < 55 ? 'mid' : ''} />
              </div>
              <b className={`need-pct ${pct < 30 ? 'low' : pct < 55 ? 'mid' : ''}`}>{pct}%</b>
            </div>
          );
        })}
      </aside>

      <button className="mission-card" onClick={() => setPanel(save.delivery ? 'hustle' : 'missions')}>
        {save.delivery ? (<>
          <small>🛵 Delivery job · {naira(save.delivery.pay)}</small>
          <strong>Deliver to {save.delivery.targetName}</strong>
          <span>Enter the building before {fmtTime(save.delivery.deadline)} (Day {save.delivery.day}) to get paid.</span>
        </>) : mission ? (<>
          <small>🎯 Chapter {mission.chapter} · {CHAPTERS.find((x) => x.n === mission.chapter)?.title}</small>
          <strong>{mission.title}</strong>
          <span>{mission.hint} ({missionProgress(save, mission).cur.toLocaleString()}/{missionProgress(save, mission).target.toLocaleString()})</span>
          {eventOnDay(save.day) && !(save.eventsAttended ?? []).includes(eventOnDay(save.day)!.key) &&
            <span>{eventOnDay(save.day)!.def.icon} Today: {eventOnDay(save.day)!.def.name} at {eventOnDay(save.day)!.def.locationName}!</span>}
        </>) : (<>
          <small>🎓 All chapters complete</small>
          <strong>Free play</strong>
          <span>Daily missions, events, hustles — your story continues.</span>
        </>)}
      </button>

      {nearby && !modalOpen && (
        <button className="interact-prompt" onClick={interact}>
          {nearby.kind === 'npc' ? `💬 Talk to ${nearby.name}`
            : nearby.kind === 'exit' ? '🚪 Exit to campus'
            : nearby.kind === 'object' ? `✋ Use ${nearby.name}`
            : `🚪 Enter ${nearby.name}`}
          <kbd>E</kbd>
        </button>
      )}

      {interiorId && !modalOpen && (
        <button className="exit-building" onClick={exitBuilding}>
          🚪 Exit {BUILDINGS.find((b) => b.id === interiorId)?.short ?? 'building'}
        </button>
      )}
      {fading && <div className="fade-overlay" aria-hidden="true" />}

      <nav className="toolbar" aria-label="Game panels">
        {([
          ['profile', '🧑', 'Profile'], ['academics', '📚', 'Academics'],
          ['wallet', '👛', 'Wallet'], ['phone', '📱', 'Phone'],
          ['inventory', '🎒', 'Bag'], ['map', '🗺️', 'Map'], ['missions', '🎯', 'Missions'],
        ] as [Panel, string, string][]).map(([p, icon, label]) => (
          <button key={label} className={panel === p ? 'on' : ''}
            onClick={() => setPanel(panel === p ? null : p)}>
            <span className="toolbar-icon">{icon}
              {p === 'phone' && unreadTotal > 0 && <span className="badge toolbar-badge">{unreadTotal}</span>}
            </span><small>{label}</small>
          </button>
        ))}
      </nav>

      {/* Panels */}
      {panel && (
        <section className="panel" role="dialog" aria-label={`${panel} panel`}>
          <button className="panel-close" onClick={() => setPanel(null)} aria-label="Close">✕</button>
          {panel === 'profile' && (
            <div className="panel-body">
              <h2>{c.firstName} {c.lastName} “{c.nickname}”</h2>
              <div className="profile-grid">
                <CharacterPreview c={displayCharacter} size={120} bagColour={bagColour} />
                <ul className="facts">
                  <li><b>Department</b>{c.department}</li>
                  <li><b>Personality</b>{c.personality}</li>
                  <li><b>Background</b>{BACKGROUNDS[c.background].label}</li>
                  <li><b>Level</b>100 Level · First Semester · Day {save.day}</li>
                  <li><b>Mood</b>{mood.label}</li>
                  <li><b>Wallet</b>{naira(save.money)}</li>
                  <li><b>Reputation</b>⭐ {Math.round(save.reputation ?? 10)}/100</li>
                  <li><b>Accommodation</b>{ACCOMMODATIONS[save.accommodation?.type ?? 'university'].name} · {save.accommodation?.room}</li>
                </ul>
              </div>
              <h3>Your needs</h3>
              <div className="needs-list">
                {(Object.keys(NEED_LABELS) as NeedKey[]).map((k) => {
                  const pct = Math.round(save.needs[k]);
                  return (
                    <div className="need wide" key={k}>
                      <span>{NEED_LABELS[k]}</span>
                      <div className="bar" role="progressbar" aria-label={`${NEED_LABELS[k]} ${pct} percent`}
                        aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                        <i style={{ width: `${pct}%` }} className={pct < 30 ? 'low' : pct < 55 ? 'mid' : ''} />
                      </div>
                      <b className={`need-pct ${pct < 30 ? 'low' : pct < 55 ? 'mid' : ''}`}>{pct}%</b>
                    </div>
                  );
                })}
              </div>
              <div className="row gap wrap">
                <button className="btn" onClick={() => setPanel('accommodation')}>🏠 Accommodation & room</button>
                <button className="btn" onClick={() => setPanel('hustle')}>💼 Side hustles</button>
                <button className="btn" onClick={() => { setBagTab('wardrobe'); setPanel('inventory'); }}>👗 Wardrobe</button>
                <button className="btn" onClick={() => { setBagTab('shop'); setPanel('inventory'); }}>🛍️ Shop</button>
              </div>
              <h3>☁️ Cloud save</h3>
              {supabaseConfigured ? (
                cloudUser ? (
                  <div className="stack">
                    <p className="muted">☁️ Saved to cloud · {cloudUser}. Your story autosaves
                    as you play — refresh or switch devices and Continue resumes it.</p>
                    <div className="row gap wrap">
                      <button className="btn primary" disabled={cloudBusy} onClick={saveToCloud}>Save to cloud</button>
                      <button className="btn" disabled={cloudBusy} onClick={loadFromCloud}>Load from cloud</button>
                      <button className="btn ghost" disabled={cloudBusy} onClick={signOutCloud}>Sign out</button>
                    </div>
                  </div>
                ) : (
                  <div className="stack">
                    <p className="muted">👤 You are playing as a guest — refreshing or closing
                    this tab starts you afresh. Sign in with a magic link and this story moves
                    to the cloud, saved automatically from then on.</p>
                    <div className="row gap wrap">
                      <input type="email" placeholder="you@example.com" value={cloudEmail}
                        onChange={(e) => setCloudEmail(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') void sendMagicLink(); }} />
                      <button className="btn primary" disabled={cloudBusy} onClick={sendMagicLink}>
                        {cloudBusy ? 'Sending…' : 'Email me a sign-in link'}
                      </button>
                    </div>
                  </div>
                )
              ) : (
                <p className="muted">Cloud save is not configured on this deployment, so this
                guest session resets on refresh. See the README to connect a Supabase project.</p>
              )}
              {cloudMsg && <p className="muted">{cloudMsg}</p>}
              <h3>Settings</h3>
              <div className="row gap wrap">
                <button className="btn" onClick={() => toggleMusic(!music)}>Music: {music ? 'On 🎵' : 'Off 🔇'}</button>
                <button className="btn" onClick={() => setSound(!sound)}>Sound effects: {sound ? 'On 🔊' : 'Off 🔇'}</button>
                <button className="btn" onClick={() => { setPanel(null); setScreen('menu'); }}>Main menu</button>
                <button className="btn danger" onClick={resetSave}>Reset save</button>
              </div>
              <p className="muted">{cloudUser
                ? 'Progress autosaves to your cloud account. Refresh the page and Continue to resume.'
                : 'Guest progress lives in this tab only — refresh or close it and you start afresh. Sign in above to keep your story.'}</p>
            </div>
          )}

          {panel === 'academics' && (
            <div className="panel-body">
              <h2>📚 Academics</h2>
              <div className="stat-row">
                <div><strong>{gpaOf(save.academics)}</strong><small>Current GPA / 5.00</small></div>
                <div><strong>{CREDIT_UNITS}</strong><small>Credit units</small></div>
                <div><strong>{save.attendance}</strong><small>Lectures attended</small></div>
                <div><strong>{Math.round(save.academics)}%</strong><small>Preparation</small></div>
              </div>
              {COURSES.map((course) => (
                <div className="course" key={course.code}>
                  <div><strong>{course.code}</strong><span>{course.name} · {course.units} units</span></div>
                  <div className="bar wide"><i style={{ width: `${save.courseProgress[course.code] ?? 0}%` }} /></div>
                  <b>{Math.round(save.courseProgress[course.code] ?? 0)}%</b>
                </div>
              ))}
              <h3>Test history</h3>
              {(save.testHistory ?? []).length === 0
                ? <p className="muted">No tests yet. Attend lectures — impromptu tests can strike anytime — or take a revision quiz at the Lecture Hall / Library.</p>
                : [...save.testHistory].reverse().map((t, i) => (
                  <div className="course" key={i}>
                    <div><strong>{t.course} · {t.kind === 'impromptu' ? 'Impromptu test' : 'Revision quiz'}</strong>
                    <span>Day {t.day}</span></div>
                    <b>{t.score}/{t.total} · Grade {t.grade}</b>
                  </div>
                ))}
              <p className="muted">Attend lectures and study at the library to raise your GPA. No carryover for you, IJN 🙏</p>
            </div>
          )}

          {panel === 'wallet' && (() => {
            const income = save.transactions.filter((t) => t.amount > 0).reduce((a, t) => a + t.amount, 0);
            const expenses = save.transactions.filter((t) => t.amount < 0).reduce((a, t) => a - t.amount, 0);
            const byCat = new Map<string, number>();
            for (const t of save.transactions) {
              const cat = t.category ?? categorize(t.label, t.amount);
              byCat.set(cat, (byCat.get(cat) ?? 0) + t.amount);
            }
            const cats = [...byCat.entries()].sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
            const goalPct = Math.min(100, Math.round((save.savings.saved / save.savings.target) * 100));
            return (
            <div className="panel-body">
              <h2>👛 Wallet</h2>
              <p className="balance">{naira(save.money)}</p>
              <div className="stat-row">
                <div><strong className="plus">+{naira(income)}</strong><small>Total income</small></div>
                <div><strong className="minus">−{naira(expenses)}</strong><small>Total expenses</small></div>
                <div><strong>Day {save.allowanceNextDay}</strong><small>Next allowance ({naira(ALLOWANCE[c.background])})</small></div>
              </div>
              <div className="row gap wrap">
                <button className="btn primary" onClick={() => setPanel('hustle')}>💼 Side hustles — earn money</button>
                <button className="btn" onClick={() => setPanel('accommodation')}>🏠 Accommodation</button>
              </div>
              <h3>🐷 Savings goal: {save.savings.goal}</h3>
              <div className="course">
                <div><strong>{naira(save.savings.saved)} of {naira(save.savings.target)}</strong>
                <span>{goalPct}% saved{goalPct >= 100 ? ' — goal reached! 🎉' : ''}</span></div>
                <div className="bar wide"><i style={{ width: `${goalPct}%` }} /></div>
                <b>{goalPct}%</b>
              </div>
              <div className="row gap wrap">
                <select aria-label="Savings goal" value={save.savings.goal}
                  onChange={(e) => {
                    const goals: Record<string, number> = { 'New phone 📱': 80000, 'Laptop 💻': 250000, 'Next semester rent 🏠': 120000, 'Flex fund 🎉': 50000 };
                    const goal = e.target.value;
                    mutate((sv) => { sv.savings = { ...sv.savings, goal, target: goals[goal] ?? 80000 }; });
                  }}>
                  {['New phone 📱', 'Laptop 💻', 'Next semester rent 🏠', 'Flex fund 🎉'].map((g) => <option key={g}>{g}</option>)}
                </select>
                <button className="btn small" onClick={() => savingsMove(1000)}>Save ₦1,000</button>
                <button className="btn small" onClick={() => savingsMove(5000)}>Save ₦5,000</button>
                <button className="btn small ghost" onClick={() => savingsMove(-1000)}>Withdraw ₦1,000</button>
              </div>
              <h3>Where money goes</h3>
              {cats.map(([cat, amt]) => (
                <div className="tx" key={cat}>
                  <div><strong>{cat}</strong></div>
                  <b className={amt >= 0 ? 'plus' : 'minus'}>{amt >= 0 ? '+' : '−'}{naira(amt)}</b>
                </div>
              ))}
              <h3>Transactions</h3>
              <div className="tx-list">
                {save.transactions.map((t) => (
                  <div className="tx" key={t.id}>
                    <div><strong>{t.label}</strong>
                      <small>Day {t.day} · {t.time} · {t.category ?? categorize(t.label, t.amount)}</small></div>
                    <b className={t.amount >= 0 ? 'plus' : 'minus'}>
                      {t.amount >= 0 ? '+' : '−'}{naira(t.amount)}
                    </b>
                  </div>
                ))}
              </div>
            </div>
            );
          })()}

          {panel === 'hustle' && (
            <div className="panel-body">
              <h2>💼 Side Hustles</h2>
              <p className="muted">Balance {naira(save.money)} · Energy {Math.round(save.needs.energy)}% ·
              Snack stock: {save.snackStock ?? 0} packs · Next allowance Day {save.allowanceNextDay} ({naira(ALLOWANCE[c.background])})</p>
              {save.delivery && (
                <p className="speech">🛵 Active delivery: take the parcel to <strong>{save.delivery.targetName}</strong> and
                enter the building before {fmtTime(save.delivery.deadline)} today to earn {naira(save.delivery.pay)}.</p>
              )}
              <div className="choices">
                <button className="choice" onClick={startTutoring}>
                  <strong>🧑‍🏫 Tutoring — Library</strong>
                  <span>Teach a student: 3 questions from another department, ₦1,200 per correct answer. 1 hour, energy −10. Max 2/day ({hustleCount('tutoring')}/2 done).</span>
                </button>
                <button className="choice" onClick={startDesign}>
                  <strong>🎨 Freelance design — Cyber Café</strong>
                  <span>3 client briefs, pick the right look each time. ₦1,500 per approved design. 90 mins, energy −12. Max 2/day ({hustleCount('freelance')}/2 done).</span>
                </button>
                <button className="choice" onClick={buySnackStock}>
                  <strong>📦 Buy snack stock — Market</strong>
                  <span>10 packs for ₦4,000 (₦400 each). Sell at ₦700 for profit. You have {save.snackStock ?? 0} packs.</span>
                </button>
                <button className="choice" onClick={sellSnacks}>
                  <strong>🍪 Sell snacks — Student Centre</strong>
                  <span>Demand varies daily (3–10 buyers). 1 hour, energy −8. Once/day ({hustleCount('snacks')}/1 done).</span>
                </button>
                <button className="choice" onClick={acceptDelivery}>
                  <strong>🛵 Campus delivery</strong>
                  <span>Collect a parcel and deliver it to a building within 3 game hours. Pay ₦2,500–₦4,000. Max 3/day ({hustleCount('delivery')}/3 done).</span>
                </button>
                <button className="choice" onClick={workShift}>
                  <strong>🧑‍🍳 Part-time shift</strong>
                  <span>Cafeteria / library / events shift, 3 hours, energy −20. Pay ₦3,500 (+ possible ₦1,000 tip). Once/day ({hustleCount('shift')}/1 done).</span>
                </button>
              </div>
              <p className="muted">Hustles also live where they belong: tutoring at the Library, design at the Shops cyber corner, snacks at the Market & Student Centre.</p>
            </div>
          )}

          {panel === 'accommodation' && (() => {
            const curType = save.accommodation?.type ?? 'university';
            const cur = ACCOMMODATIONS[curType];
            const hasRoommate = curType !== 'private-apartment';
            return (
            <div className="panel-body">
              <h2>🏠 Accommodation</h2>
              <p className="speech">{cur.icon} You live in <strong>{cur.name}</strong> — {save.accommodation?.room}.<br />
              <span className="muted">{cur.roommates} · Sleep restores energy to {cur.sleepEnergy}% ·
              Comfort bonus +{cur.comfort}{cur.transport ? ` · Transport ${naira(cur.transport)}/day` : ' · On campus, no transport cost'}</span></p>
              <div className="choices">
                {(Object.keys(ACCOMMODATIONS) as AccommodationType[]).map((type) => {
                  const a = ACCOMMODATIONS[type];
                  const isCur = type === curType;
                  return (
                    <button key={type} className="choice" disabled={isCur}
                      onClick={() => switchAccommodation(type)}>
                      <strong>{a.icon} {a.name} — {naira(a.fee)}/semester {isCur ? '· You live here ✅' : ''}</strong>
                      <span>{a.blurb} {a.roommates}. Sleep → {a.sleepEnergy}% energy, comfort +{a.comfort}
                      {a.transport ? `, transport ${naira(a.transport)}/day` : ', no transport cost'}.
                      {!isCur && save.money < a.fee ? ` You need ${naira(a.fee - save.money)} more.` : ''}</span>
                    </button>
                  );
                })}
              </div>
              {hasRoommate && (<>
                <h3>🧑 Roommate: Blessing</h3>
                <p className="muted">Traits: {(save.roommateTraits ?? []).join(' · ')} ·
                Relationship {Math.round(save.relationships.blessing ?? 10)}/100</p>
                <div className="choices">
                  <button className="choice" onClick={() => applyEffect(
                    { label: 'Roommate gist', relationship: { id: 'blessing', delta: 8 }, needs: { social: 12, fun: 8 }, minutes: 30 },
                    'Long gist with Blessing. Roommate bond stronger 💚')}>
                    <strong>💬 Gist with Blessing</strong><span>Social +12, relationship +8.</span></button>
                  <button className="choice" onClick={() => applyEffect(
                    { label: 'Asked roommate to clean', relationship: { id: 'blessing', delta: 3 }, needs: { comfort: 14 }, minutes: 20 },
                    'Blessing cleaned her corner. Room fresh again ✨')}>
                    <strong>🧹 Ask her to clean her corner</strong><span>Comfort +14 if she agrees.</span></button>
                  <button className="choice" onClick={() => applyEffect(
                    { label: 'Shared food with roommate', money: -1000, category: 'Food', relationship: { id: 'blessing', delta: 10 }, needs: { hunger: 25, social: 8 }, minutes: 40 },
                    'Shared a plate together. Food tastes better with gist 🍛')}>
                    <strong>🍛 Share food — ₦1,000</strong><span>Hunger +25, relationship +10.</span></button>
                  <button className="choice" onClick={() => applyEffect(
                    { label: 'Settled noise matter', relationship: { id: 'blessing', delta: 5 }, needs: { comfort: 10, energy: 5 }, minutes: 15 },
                    'You both agreed: music low after 10pm. Peace restored 🤝')}>
                    <strong>🔇 Settle the noise matter</strong><span>Comfort +10, relationship +5.</span></button>
                </div>
              </>)}
              <h3>🛋️ Room customisation</h3>
              <p className="muted">Owned items appear in your room interior and raise comfort. Tap an owned item to sell it back at half price.</p>
              {Object.entries(FURNITURE_ITEMS).map(([id, item]) => {
                const owned = (save.furniture ?? []).includes(id);
                return (
                  <div className="friend" key={id}>
                    <div><strong>{item.icon} {item.name} {owned ? '✅ in your room' : `— ${naira(item.price)}`}</strong>
                    <small>{item.blurb} Comfort +{item.comfort}.</small></div>
                    <button className="btn small" onClick={() => buyFurniture(id)}>
                      {owned ? `Sell ${naira(item.price / 2)}` : 'Buy'}
                    </button>
                  </div>
                );
              })}
            </div>
            );
          })()}

          {panel === 'inventory' && (
            <ShopPanel save={save} displayCharacter={displayCharacter} bagColour={bagColour}
              initialTab={bagTab} key={bagTab}
              onBuy={buyItem} onUse={useItem} onSell={sellItem} onEquip={equipItem}
              onToggleFurniture={toggleFurniture} onSellFurniture={sellFurniture} />
          )}

          {panel === 'map' && (
            <div className="panel-body">
              <h2>🗺️ Campus Map — Naija State University</h2>
              {BUILDINGS.map((b) => (
                <div className="friend" key={b.id}>
                  <div><strong>{b.name}</strong><small>{b.blurb}</small></div>
                  <button className="btn small primary" onClick={() => {
                    setPanel(null);
                    gameRef.current?.goTo(b.door.gx, b.door.gy);
                    toast(`Walking to ${b.name}…`);
                  }}>Walk there</button>
                  <button className="btn small ghost" onClick={() => {
                    setPanel(null);
                    gameRef.current?.teleport(b.door.gx, b.door.gy);
                    toast(`You arrived at ${b.name}.`);
                  }}>Go to</button>
                </div>
              ))}
            </div>
          )}

          {panel === 'missions' && (
            <MissionsPanel save={save}
              onClaimDaily={claimDaily} onClaimWeekly={claimWeekly}
              onGoEvent={goToEvent} onAttendEvent={attendEvent}
              canAttend={canAttendEvent} onRegisterEvent={registerEvent} />
          )}
        </section>
      )}

      {cloudUserId && (
        <LiveChatWatcher userId={cloudUserId} department={save.character.department}
          active={liveChatActive} onUnread={setLiveUnread} />
      )}

      {panel === 'phone' && (
        <PhonePanel save={save} typing={typing}
          onClose={() => { setPanel(null); openThreadRef.current = null; }}
          onSendChat={sendChat} onSendGroup={sendGroup}
          onMarkRead={markRead} onMarkAlertsRead={markAlertsRead}
          onThreadChange={(t) => { openThreadRef.current = t; }}
          userId={cloudUserId} liveUnread={liveUnread}
          onSignIn={() => setPanel('profile')}
          onLiveActiveChange={setLiveChatActive} />
      )}

      {/* Impromptu test prompt */}
      {testPrompt && (
        <section className="panel event" role="alertdialog" aria-label="Impromptu test">
          <div className="panel-body">
            <p className="eyebrow">📢 Class group chat is buzzing</p>
            <h2>📝 Impromptu test!</h2>
            <p>The lecturer just walked in with test papers for <strong>{c.department}</strong>.
            “This course is very simple,” he smiled. Five questions from your course of study,
            25 seconds each. Your preparation is at <strong>{Math.round(save.academics)}%</strong>.</p>
            <div className="choices">
              <button className="choice" onClick={() => startQuiz('impromptu')}>
                <strong>✍️ Take the test</strong>
                <span>Face it. Good scores earn rewards and boost your GPA.</span>
              </button>
              <button className="choice" onClick={dodgeTest}>
                <strong>🏃 Dodge it</strong>
                <span>Slip out quietly. Fun now, but preparation dips and the lecturer may notice.</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {quiz && (
        <QuizModal
          title={quiz.kind === 'impromptu' ? '📝 Impromptu Test' : quiz.kind === 'tutoring' ? '🧑‍🏫 Tutoring Session' : '📚 Revision Quiz'}
          subtitle={quiz.kind === 'tutoring' ? 'Teach your student — ₦1,200 per correct answer' : `${c.department} · 100 Level`}
          questions={quiz.questions}
          onFinish={finishQuiz} />
      )}

      {designTask && (
        <section className="panel event" role="dialog" aria-label="Freelance design gig">
          <div className="panel-body">
            <p className="eyebrow">🎨 Freelance design · Brief {designTask.round} of 3 · Approved so far: {designTask.score}</p>
            <h2>Client brief</h2>
            <p className="speech">{designTask.brief}. Which look do you deliver?</p>
            <div className="choices">
              {designTask.options.map((opt, i) => (
                <button key={opt} className="choice" onClick={() => answerDesign(i)}>
                  <strong>{'ABC'[i]}. {opt}</strong>
                </button>
              ))}
            </div>
            <p className="muted">₦1,500 per approved design, paid at the end of the gig.</p>
          </div>
        </section>
      )}

      {/* Building interaction */}
      {building && (
        <section className="panel" role="dialog" aria-label={building.name}>
          <button className="panel-close" onClick={() => setBuildingId(null)} aria-label="Close">✕</button>
          <div className="panel-body">
            <h2>{building.name}</h2>
            <p className="muted">{building.blurb}</p>
            <div className="choices">
              {buildingChoices(building.id, save).map((choice) => (
                <button key={choice.label} className="choice" onClick={() => handleBuildingChoice(choice)}>
                  <strong>{choice.label}</strong><span>{choice.desc}</span>
                </button>
              ))}
            </div>
            <div className="row gap wrap">
              {(building.id === 'library') && <button className="btn" onClick={() => { setBuildingId(null); setPanel('hustle'); }}>🧑‍🏫 Tutoring hustle</button>}
              {(building.id === 'shops') && <button className="btn" onClick={() => { setBuildingId(null); setPanel('hustle'); }}>🎨 Design gigs & snack stock</button>}
              {(building.id === 'centre' || building.id === 'hostel') && <button className="btn" onClick={() => { setBuildingId(null); setPanel('hustle'); }}>🍪 Sell snacks / hustles</button>}
              {(building.id === 'hostel' || building.id === 'admin') && <button className="btn" onClick={() => { setBuildingId(null); setPanel('accommodation'); }}>🏠 Accommodation & room</button>}
              {building.id === 'shops' && <button className="btn primary" onClick={() => { setBuildingId(null); setBagTab('shop'); setPanel('inventory'); }}>🛍️ Open full shop</button>}
              {(() => { const occ = eventOnDay(save.day);
                return occ && occ.def.locationId === building.id && !(save.eventsAttended ?? []).includes(occ.key)
                  ? <button className="btn primary" onClick={() => { setBuildingId(null); attendEvent(occ); }}>
                      {occ.def.icon} Attend {occ.def.name} (today!)</button>
                  : null; })()}
              <button className="btn ghost" onClick={() => { setBuildingId(null); setPanel('wallet'); }}>👛 Wallet</button>
            </div>
            <p className="muted">Balance: {naira(save.money)} · {fmtTime(save.minutes)} · Energy {Math.round(save.needs.energy)}%</p>
          </div>
        </section>
      )}

      {/* Campus event activity */}
      {campusEvent && (
        <section className="panel event" role="dialog" aria-label={campusEvent.def.name}>
          <div className="panel-body">
            <p className="eyebrow">{campusEvent.def.icon} Campus event · {campusEvent.def.locationName}
              {campusEvent.def.cost > 0 ? ` · Entry ${naira(campusEvent.def.cost)}` : ' · Free entry'}</p>
            <h2>{campusEvent.def.name}</h2>
            <p>{campusEvent.def.blurb} The whole campus is here — how do you spend it?</p>
            <div className="choices">
              {campusEvent.def.choices.map((choice, i) => (
                <button key={choice.label} className="choice"
                  onClick={() => chooseEventOption(campusEvent, i)}>
                  <strong>{choice.label}</strong><span>{choice.desc}</span>
                </button>
              ))}
            </div>
            <button className="btn ghost" onClick={() => setCampusEvent(null)}>Not now</button>
          </div>
        </section>
      )}

      {/* NPC dialogue */}
      {npc && (
        <section className="panel dialogue" role="dialog" aria-label={`Talking to ${npc.name}`}>
          <button className="panel-close" onClick={() => setNpcId(null)} aria-label="Close">✕</button>
          <div className="panel-body">
            <h2>{npc.name} <small className="muted">· {npc.role} · Relationship {Math.round(save.relationships[npc.id] ?? 10)}/100</small></h2>
            <p className="speech">“{npcReply || npc.greeting}”</p>
            <div className="choices">
              {npcChoices(npc.id, npc.name, save).map((choice) => (
                <button key={choice.label} className="choice" onClick={() => {
                  if (applyEffect(choice.effect)) setNpcReply(choice.result);
                }}>
                  <strong>{choice.label}</strong><span>{choice.desc}</span>
                </button>
              ))}
            </div>
            <button className="btn ghost" onClick={() => setNpcId(null)}>Bye for now 👋</button>
          </div>
        </section>
      )}

      {/* Random event */}
      {event && (
        <section className="panel event" role="alertdialog" aria-label={event.title}>
          <div className="panel-body">
            <p className="eyebrow">Campus life happens</p>
            <h2>{event.title}</h2>
            <p>{event.body}</p>
            <div className="choices">
              {event.choices.map((choice) => (
                <button key={choice.label} className="choice" onClick={() => {
                  if (applyEffect(choice.effect, choice.result)) setEvent(null);
                }}>
                  <strong>{choice.label}</strong><span>{choice.desc}</span>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      <Toasts toasts={toasts} />
    </div>
  );
}

// ── Content: building actions, dialogue, events ──────────────────────────────
function buildingChoices(id: string, save: SaveState): Choice[] {
  switch (id) {
    case 'admin': return [
      save.flags.registered
        ? { label: 'Check my records', desc: 'Confirm everything is in order.', effect: { label: 'Admin visit', needs: { comfort: 5 }, minutes: 20 }, result: 'Records complete. You are officially an NSU student 🎓' }
        : { label: 'Complete admission registration', desc: 'Submit your documents and get your matric number.', effect: { label: 'Registration', flags: { registered: true }, needs: { comfort: 10, social: 5 }, minutes: 60 }, result: 'Registration complete! Matric number secured 🎓' },
      save.flags.coursesRegistered
        ? { label: 'Check course registration', desc: 'All courses registered for the semester.', effect: { label: 'Course check', academics: 2, minutes: 15 }, result: 'Courses confirmed. No carryover loading, IJN 🙏' }
        : { label: 'Register your courses', desc: 'Sign up for this semester’s courses and credit units.', effect: { label: 'Course registration', flags: { coursesRegistered: true }, academics: 4, needs: { comfort: 6 }, minutes: 45 }, result: 'Courses registered! Timetable don set 📚' },
      { label: 'Pay departmental dues — ₦2,500', desc: 'Association dues, handouts and departmental week.', effect: { label: 'Departmental dues', money: -2500, needs: { social: 8 }, minutes: 30 }, result: 'Dues paid. Receipt safely inside your file.' },
      { label: 'Ask about bursary & scholarships', desc: 'Free money is the best money.', effect: { label: 'Bursary enquiry', academics: 2, minutes: 30 }, result: 'The officer explains the process. Keep your GPA up!' },
    ];
    case 'faculty': return [
      { label: 'Attend lecture (90 mins)', desc: 'Attendance + preparation. Beware: impromptu tests happen here. The lecturer said “this course is very simple.”', action: 'lecture', effect: { label: 'Lecture', attendance: 1, academics: 12, needs: { energy: -8, hunger: -6, social: 4 }, minutes: 90 }, result: 'Lecture done. Notes captured, brain loaded 📚' },
      { label: '📚 Revision quiz (your course)', desc: 'Voluntary 5-question quiz from your department. Test yourself before the lecturer does.', action: 'quiz-revision', effect: { label: 'Revision quiz' }, result: '' },
      { label: 'Ask the lecturer a question', desc: 'Bold move. Preparation and confidence up.', effect: { label: 'Asked question', academics: 5, needs: { social: 3 }, minutes: 20 }, result: 'Good question! The lecturer nods approvingly.' },
      { label: 'Gist outside with coursemates', desc: 'Skip the seriousness, enjoy small.', effect: { label: 'Gist session', academics: -2, needs: { fun: 12, social: 10 }, minutes: 45 }, result: 'Sweet gist. Campus news updated 😂' },
    ];
    case 'library': return [
      { label: 'Study seriously (2 hours)', desc: 'Big preparation boost. Energy and hunger will drop.', effect: { label: 'Library study', academics: 15, flags: { studied: true }, needs: { energy: -10, hunger: -6, comfort: -4 }, minutes: 120 }, result: 'Deep study session complete. First class loading…' },
      { label: 'Finish your assignment', desc: 'Get it done before the deadline wahala.', effect: { label: 'Assignment', academics: 10, flags: { studied: true }, needs: { energy: -7 }, minutes: 75 }, result: 'Assignment submitted. Peace of mind restored.' },
      { label: 'Read a novel & relax', desc: 'Fun up, stress down.', effect: { label: 'Leisure reading', needs: { fun: 14, comfort: 8 }, minutes: 60 }, result: 'A good story and quiet AC. Bliss.' },
      { label: '📚 Revision quiz (your course)', desc: 'Voluntary 5-question quiz from your department, quiet-library edition.', action: 'quiz-revision', effect: { label: 'Revision quiz' }, result: '' },
    ];
    case 'hostel': return [
      { label: 'Sleep till morning 🌙', desc: `Restore energy to ${ACCOMMODATIONS[save.accommodation?.type ?? 'university'].sleepEnergy}% (${ACCOMMODATIONS[save.accommodation?.type ?? 'university'].name}), advance a day. Weekly allowance lands on Day ${save.allowanceNextDay}.`, effect: { label: 'Sleep', sleep: true, flags: { visitedHostel: true } }, result: 'You slept well. New day, new hustle ☀️' },
      { label: 'Take a nap (1 hour)', desc: 'Energy +35.', effect: { label: 'Nap', needs: { energy: 35 }, minutes: 60, flags: { visitedHostel: true } }, result: 'Power nap complete. Battery recharged.' },
      { label: 'Bathe & freshen up', desc: 'Hygiene and comfort restored.', effect: { label: 'Bath', needs: { hygiene: 60, comfort: 12 }, minutes: 30, flags: { visitedHostel: true } }, result: 'Fresh! Smelling like somebody’s child ✨' },
      { label: 'Tidy your corner', desc: 'Comfort up, small energy cost. Roommate will be happy.', effect: { label: 'Tidied room', needs: { comfort: 18, energy: -5 }, minutes: 40, flags: { visitedHostel: true }, relationship: { id: 'blessing', delta: 4 } }, result: 'Room looking sharp. Blessing approves.' },
    ];
    case 'cafeteria': return [
      { label: 'Jollof rice & chicken — ₦1,500', desc: 'Party-standard. Hunger +45.', effect: { label: 'Jollof & chicken', money: -1500, flags: { boughtMeal: true }, needs: { hunger: 45, comfort: 10, fun: 6 }, minutes: 40 }, result: 'Smoky jollof! Hunger defeated 🍛' },
      { label: 'Swallow & egusi — ₦1,200', desc: 'Heavy and satisfying. Hunger +55.', effect: { label: 'Swallow & egusi', money: -1200, flags: { boughtMeal: true }, needs: { hunger: 55, energy: -5 }, minutes: 45 }, result: 'Correct swallow. Sleep is calling small.' },
      { label: 'Small chops — ₦700', desc: 'Puff-puff, samosa, spring rolls. Hunger +20, fun +8.', effect: { label: 'Small chops', money: -700, needs: { hunger: 20, fun: 8 }, minutes: 20 }, result: 'Small chops, big joy.' },
      { label: 'Cold drink — ₦500', desc: 'Chilled and refreshing.', effect: { label: 'Cold drink', money: -500, needs: { hunger: 6, fun: 6, comfort: 6 }, minutes: 10 }, result: 'Ice-cold. Campus heat cannot win.' },
    ];
    case 'shops': return [
      { label: 'Buy data bundle 2GB — ₦1,000', desc: 'Adds to your bag. Use it anytime.', effect: { label: 'Data bundle', money: -1000, inventory: { data: 1 }, minutes: 10 }, result: 'Data purchased. Gist continues 📶' },
      { label: 'Buy meat pie & drink — ₦600', desc: 'Snack for your bag.', effect: { label: 'Meat pie & drink', money: -600, inventory: { snack: 1 }, minutes: 10 }, result: 'Snack secured in your bag.' },
      { label: 'Buy notebook & pen — ₦800', desc: 'For serious note-taking.', effect: { label: 'Notebook & pen', money: -800, inventory: { notebook: 1 }, minutes: 10 }, result: 'New notebook, new semester energy.' },
      { label: 'Buy toiletries pack — ₦1,500', desc: 'Soap, cream, toothpaste — the essentials.', effect: { label: 'Toiletries', money: -1500, inventory: { toiletries: 1 }, minutes: 10 }, result: 'Toiletries restocked 🧼' },
      { label: 'Print lecture notes — ₦500', desc: 'Preparation +3.', effect: { label: 'Printing', money: -500, academics: 3, minutes: 15 }, result: 'Notes printed and stapled. Ready to read.' },
    ];
    case 'sports': return [
      { label: 'Play departmental football', desc: 'Fun and social up, energy down.', effect: { label: 'Football', needs: { fun: 25, social: 12, energy: -20, hunger: -10, hygiene: -12 }, minutes: 90, relationship: { id: 'seun', delta: 6 } }, result: 'What a match! Seun is impressed ⚽' },
      { label: 'Morning jog round the pitch', desc: 'Fitness and clear head.', effect: { label: 'Jog', needs: { fun: 10, comfort: 10, energy: -10, hygiene: -8 }, minutes: 40 }, result: 'Jog done. Body and mind refreshed.' },
      { label: 'Watch the match & cheer', desc: 'Fun and social, no sweat.', effect: { label: 'Watched match', needs: { fun: 16, social: 10 }, minutes: 60 }, result: 'GOAL! The whole pitch erupted 🎉' },
    ];
    case 'centre': return [
      { label: 'Hang out & gist', desc: 'Social +20, fun +15.', effect: { label: 'Student Centre hangout', needs: { social: 20, fun: 15 }, minutes: 60 }, result: 'Good people, good gist. Campus feels like home.' },
      { label: 'Join a student association', desc: 'Meet people, learn the ropes, build your name.', effect: { label: 'Association meeting', flags: { joinedAssociation: true }, reputation: 3, needs: { social: 14 }, academics: 2, minutes: 60, relationship: { id: 'ngozi', delta: 6 } }, result: 'Ngozi introduced you to everyone. Connections! You are officially a member.' },
      { label: 'Volunteer at an event', desc: 'Help out, earn a small stipend.', effect: { label: 'Volunteer stipend', money: 1000, needs: { social: 12, energy: -8 }, minutes: 90 }, result: 'You helped run the event and got ₦1,000 stipend.' },
    ];
    case 'gate': return [
      { label: 'Keke trip to town — ₦800', desc: 'Errands, fresh air, small adventure.', effect: { label: 'Keke to town', money: -800, needs: { fun: 15, comfort: -4, hunger: -5 }, minutes: 90 }, result: 'Town trip done. You returned with stories.' },
      { label: 'Buy suya outside gate — ₦1,000', desc: 'Spicy, smoky, legendary.', effect: { label: 'Suya', money: -1000, needs: { hunger: 30, fun: 12 }, minutes: 30 }, result: 'That suya pepper? Elite 🌶️' },
      save.flags.calledHome
        ? { label: 'Call home again', desc: 'Mummy says focus on your books.', effect: { label: 'Call home', needs: { social: 6, comfort: 6 }, minutes: 20 }, result: '“We are praying for you.” Heart full.' }
        : { label: 'Call home', desc: 'Hear familiar voices. Something small may drop.', effect: { label: 'Call home — small support', money: 2000, flags: { calledHome: true }, needs: { social: 10, comfort: 12 }, minutes: 20 }, result: 'Mummy sent ₦2,000 “for transport”. God bless mothers 💚' },
    ];
    default: return [];
  }
}

function npcChoices(id: string, name: string, save: SaveState): Choice[] {
  const talked = Boolean(save.flags[`talked_${id}`]);
  const scale = talked ? 0.5 : 1;
  const rel = (d: number) => Math.round(d * scale);
  const funny = save.character.personality === 'Funny';
  return [
    { label: 'Chat about campus life', desc: `Relationship +${rel(8)}, social up.`,
      effect: { label: `Chat with ${name}`, relationship: { id, delta: rel(8) }, needs: { social: 10, fun: 5 }, minutes: 20, flags: { [`talked_${id}`]: true } },
      result: 'Exactly! Na so e be for here. We go survive am together.' },
    { label: 'Crack a joke', desc: `Relationship +${rel(funny ? 16 : 12)}, fun up.`,
      effect: { label: `Joke with ${name}`, relationship: { id, delta: rel(funny ? 16 : 12) }, needs: { fun: 12, social: 8 }, minutes: 15, flags: { [`talked_${id}`]: true } },
      result: '😂😂 Abeg stop, my belle dey pain me from laugh!' },
    { label: 'Ask for study tips', desc: `Relationship +${rel(5)}, preparation +3.`,
      effect: { label: `Study tips from ${name}`, relationship: { id, delta: rel(5) }, academics: 3, minutes: 20, flags: { [`talked_${id}`]: true } },
      result: 'Start early, no cram everything the night before. Trust me.' },
    { label: 'Lend ₦2,000', desc: 'Help them out. Relationship +15.',
      effect: { label: `Lent money to ${name}`, money: -2000, relationship: { id, delta: 15 }, needs: { social: 6 }, minutes: 10 },
      result: 'You be correct person. I go return am, no worry. Thank you!' },
  ];
}

function pickRoommateEvent(): GameEvent {
  const pool: GameEvent[] = [
    { title: '🍲 Roommate wahala: your food!', body: 'You returned to find Blessing finished the rice you were saving. She looks very sorry… and very full.',
      choices: [
        { label: 'Forgive her — share next time', desc: 'Relationship up, hunger down.', effect: { label: 'Forgave roommate', relationship: { id: 'blessing', delta: 8 }, needs: { hunger: -12, social: 6 } }, result: 'She promised to cook for you on Sunday. Peace 🤝' },
        { label: 'Vex small and set boundaries', desc: 'Comfort up, relationship down small.', effect: { label: 'Set food boundaries', relationship: { id: 'blessing', delta: -5 }, needs: { comfort: 8, hunger: -12 } }, result: 'New rule: label your food. Lesson learned.' },
      ] },
    { title: '🎶 Loud music while you study', body: 'Blessing is blasting music while you are trying to read for a test.',
      choices: [
        { label: 'Ask her to use earphones', desc: 'Calm approach.', effect: { label: 'Asked for quiet', relationship: { id: 'blessing', delta: 4 }, academics: 4, needs: { comfort: 8 }, minutes: 45 }, result: 'Earphones in. You read in peace 📚' },
        { label: 'Join the vibe instead', desc: 'Fun up, reading postponed.', effect: { label: 'Room party', relationship: { id: 'blessing', delta: 10 }, needs: { fun: 16, social: 10, energy: -6 }, minutes: 60 }, result: 'Mini room party! Reading will wait small 😂' },
      ] },
    { title: '💡 NEPA don take light!', body: 'Power is out in the hostel. Heat is rising and your phone battery is at 12%.',
      choices: [
        { label: 'Buy recharge card & manage', desc: 'Small comfort.', effect: { label: 'Recharge card', money: -500, category: 'Data', needs: { comfort: -4, fun: 4 } }, result: 'You managed till light returned. Naija life.' },
        { label: 'Gist outside with neighbours', desc: 'Social and fun up.', effect: { label: 'NEPA gist outside', needs: { social: 14, fun: 12, energy: -6 }, minutes: 60, relationship: { id: 'blessing', delta: 6 } }, result: 'Corridor gist till light came back. Classic hostel night.' },
      ] },
    { title: '🚿 Water don finish!', body: 'The hostel water tank is empty this morning. Bucket queue at the tap is serious.',
      choices: [
        { label: 'Fetch water early', desc: 'Hygiene saved, energy spent.', effect: { label: 'Fetched water', needs: { hygiene: 20, energy: -10 }, minutes: 40 }, result: 'You bathed fresh while others queued. Smart move.' },
        { label: 'Manage with wipes today', desc: 'Hygiene down small.', effect: { label: 'Managed without water', needs: { hygiene: -14, comfort: -6 } }, result: 'You managed. Tomorrow, fetch early o.' },
      ] },
    { title: '👥 Visitors no wan go!', body: "Blessing's friends have been in the room for hours and you need to rest.",
      choices: [
        { label: 'Join them small, then rest', desc: 'Social up, energy down.', effect: { label: 'Hosted visitors', relationship: { id: 'blessing', delta: 8 }, needs: { social: 14, fun: 10, energy: -10 }, minutes: 90 }, result: 'Sweet gist. You slept late but happy.' },
        { label: 'Politely ask for quiet time', desc: 'Comfort and energy up.', effect: { label: 'Asked visitors to wrap up', relationship: { id: 'blessing', delta: 2 }, needs: { comfort: 12, energy: 8 }, minutes: 20 }, result: 'They understood. Room quiet again 🤝' },
      ] },
    { title: '🧹 Cleaning duty dispute', body: 'It is Blessing’s turn to clean but the room is still looking somehow.',
      choices: [
        { label: 'Clean together with music', desc: 'Fast and fun.', effect: { label: 'Cleaned room together', relationship: { id: 'blessing', delta: 9 }, needs: { comfort: 18, hygiene: 8, energy: -8, fun: 6 }, minutes: 45 }, result: 'Room sparkling. Teamwork makes the hostel work ✨' },
        { label: 'Leave it for her', desc: 'Comfort down.', effect: { label: 'Cleaning dispute', relationship: { id: 'blessing', delta: -4 }, needs: { comfort: -10 } }, result: 'The room stayed somehow. Tomorrow sha.' },
      ] },
  ];
  return pool[Math.floor(Math.random() * pool.length)];
}

function pickEvent(save: SaveState): GameEvent {
  const pool: GameEvent[] = [
    { title: '📱 Alert from home!', body: 'Your family sent a little extra support. “Manage am well o.”',
      choices: [{ label: 'Receive ₦8,000', desc: 'Grateful heart.', effect: { label: 'Support from home', money: 8000, needs: { comfort: 10 } }, result: '₦8,000 received. Family is everything 💚' }] },
    { title: '💸 Unexpected expense', body: 'Your phone screen cracked on the hostel stairs. The repairer at the gate can fix it today.',
      choices: [
        { label: 'Repair it — ₦6,000', desc: 'Painful but necessary.', effect: { label: 'Phone repair', money: -6000, needs: { comfort: -6 } }, result: 'Phone fixed. Handle with care this time.' },
        { label: 'Manage it for now', desc: 'Save money, lose some fun.', effect: { label: 'Cracked phone', needs: { fun: -12, comfort: -8 } }, result: 'Cracked screen life. You will survive.' },
      ] },
    { title: '📝 Surprise test!', body: 'The lecturer walked in with test papers. “This course is very simple,” he smiled.',
      choices: [
        { label: 'Face it with confidence', desc: save.academics >= 35 ? 'Your preparation should carry you.' : 'Your preparation is shaky…',
          effect: save.academics >= 35
            ? { label: 'Surprise test — nailed it', academics: 6, needs: { comfort: 10, energy: -6 }, minutes: 45 }
            : { label: 'Surprise test — rough', academics: 2, needs: { comfort: -12, energy: -8 }, minutes: 45 },
          result: save.academics >= 35 ? 'You smashed it! Preparation pays.' : 'Rough one. Time to visit the library more.' },
      ] },
    { title: '🤝 A friend needs help', body: 'A coursemate is stranded without transport fare and asks to borrow ₦1,500.',
      choices: [
        { label: 'Lend ₦1,500', desc: 'Be the plug. Social up.', effect: { label: 'Lent transport fare', money: -1500, needs: { social: 10 } }, result: 'They made it home safely. Good karma.' },
        { label: 'Apologise — funds are tight', desc: 'Honesty first.', effect: { label: 'Could not lend', needs: { comfort: -4 } }, result: 'They understood. Everybody dey manage.' },
      ] },
    { title: '🍛 Free food alert!', body: 'A senior in the hostel cooked a big pot of rice and is sharing with freshers.',
      choices: [{ label: 'Collect your plate', desc: 'Hunger and social up.', effect: { label: 'Free hostel rice', needs: { hunger: 35, social: 12, comfort: 8 } }, result: 'Senior’s rice hits different. Blessed!' }] },
    { title: '🌧️ Rain don fall!', body: 'Heavy rain caught you between lectures. Campus paths are flooded small.',
      choices: [
        { label: 'Wait it out with gist', desc: 'Social and fun up.', effect: { label: 'Rain gist', needs: { social: 12, fun: 8 }, minutes: 40 }, result: 'Rain gist is the best gist.' },
        { label: 'Run through it', desc: 'Comfort and hygiene down.', effect: { label: 'Ran through rain', needs: { comfort: -14, hygiene: -10, energy: -6 } }, result: 'Soaked but home. Hot bath needed.' },
      ] },
    { title: '🖨️ Urgent printing deadline!', body: 'Your lecturer wants the assignment printed and submitted in one hour. The cyber café queue is long.',
      choices: [
        { label: 'Pay express printing — ₦1,500', desc: 'Skip the queue, submit on time.', effect: { label: 'Express printing', money: -1500, category: 'Printing', academics: 5, minutes: 30 }, result: 'Submitted with minutes to spare. Lecturer impressed.' },
        { label: 'Queue normally — ₦500', desc: 'Cheaper, but you may submit late.', effect: { label: 'Printing', money: -500, category: 'Printing', academics: 1, needs: { comfort: -8, energy: -6 }, minutes: 90 }, result: 'You submitted late and got the side-eye. Manage am.' },
      ] },
    { title: '🚌 Transport fare don increase!', body: 'Keke riders have raised fares because of fuel price. Campus waka just got costlier.',
      choices: [
        { label: 'Pay the new fare — ₦1,200', desc: 'No time to trek.', effect: { label: 'Keke fare (increased)', money: -1200, category: 'Transport', minutes: 30 }, result: 'You reached on time, wallet lighter.' },
        { label: 'Trek it like a champion', desc: 'Free, but energy and hygiene drop.', effect: { label: 'Trekked across campus', needs: { energy: -14, hygiene: -10, hunger: -8, comfort: 4 }, minutes: 70 }, result: 'Legs don strong. You saved the fare!' },
      ] },
    { title: '📶 Data don finish!', body: 'Your data finished mid-gist. The group chat is moving without you.',
      choices: [
        { label: 'Buy data — ₦1,000', desc: 'Back online sharp sharp.', effect: { label: 'Data bundle', money: -1000, category: 'Data', inventory: { data: 1 }, minutes: 10 }, result: 'Data restored. Gist continues 📶' },
        { label: 'Go offline and read', desc: 'Fun down, academics up.', effect: { label: 'Offline reading', academics: 6, needs: { fun: -8, social: -6 }, minutes: 60 }, result: 'You actually read your notes. Character development!' },
      ] },
    { title: '🤝 Roommate needs a loan', body: 'Blessing is short on cash for handouts and asks to borrow ₦2,000 till allowance day.',
      choices: [
        { label: 'Lend ₦2,000', desc: 'Roommate bond stronger.', effect: { label: 'Loan to roommate', money: -2000, category: 'Loans', relationship: { id: 'blessing', delta: 12 }, needs: { social: 6 } }, result: 'Blessing: “You be my person for life!” 💚' },
        { label: 'Explain funds are tight', desc: 'Honesty first.', effect: { label: 'Could not lend to roommate', relationship: { id: 'blessing', delta: -3 }, needs: { comfort: -4 } }, result: 'She understood. Everybody dey manage.' },
      ] },
  ];
  return pool[Math.floor(Math.random() * pool.length)];
}

// ── Sub-components ───────────────────────────────────────────────────────────
function Toasts({ toasts }: { toasts: { id: string; text: string }[] }) {
  return (
    <div className="toasts" aria-live="polite">
      {toasts.map((t) => <div className="toast" key={t.id}>{t.text}</div>)}
    </div>
  );
}

function SettingsModal(props: {
  sound: boolean; setSound: (v: boolean) => void;
  music: boolean; setMusic: (v: boolean) => void;
  hasSave: boolean; cloudUser: string | null; onReset: () => void; onClose: () => void;
}) {
  return (
    <section className="panel" role="dialog" aria-label="Settings">
      <button className="panel-close" onClick={props.onClose} aria-label="Close">✕</button>
      <div className="panel-body">
        <h2>⚙ Settings</h2>
        <div className="stack">
          <button className="btn" onClick={() => props.setMusic(!props.music)}>
            Music: {props.music ? 'On 🎵' : 'Off 🔇'}
          </button>
          <button className="btn" onClick={() => props.setSound(!props.sound)}>
            Sound effects: {props.sound ? 'On 🔊' : 'Off 🔇'}
          </button>
          <p className="muted">Background music starts after your first tap or keypress
          (browsers block audio before that).</p>
          <p className="muted">Controls: WASD / arrow keys to move, tap or click to walk somewhere,
          E or the Interact button to talk and enter buildings.</p>
          <p className="muted">{props.cloudUser
            ? `☁️ Signed in as ${props.cloudUser} — progress autosaves to the cloud.`
            : '👤 Playing as guest — progress lives in this tab only and resets on refresh. Sign in to keep your story.'}</p>
          {props.hasSave && <button className="btn danger" onClick={props.onReset}>Reset saved game</button>}
        </div>
      </div>
    </section>
  );
}

function Swatches(props: {
  label: string; options: string[]; value: string; onPick: (v: string) => void;
}) {
  return (
    <div className="field">
      <label>{props.label}</label>
      <div className="swatches">
        {props.options.map((o) => (
          <button key={o} aria-label={`${props.label} ${o}`}
            className={`swatch ${props.value === o ? 'on' : ''}`}
            style={{ background: o }} onClick={() => props.onPick(o)} />
        ))}
      </div>
    </div>
  );
}

function Creator(props: {
  draft: Character; setDraft: (c: Character) => void;
  onBack: () => void; onStart: () => void;
}) {
  const { draft, setDraft } = props;
  const set = (patch: Partial<Character>) => setDraft({ ...draft, ...patch });
  const valid = draft.firstName.trim().length > 0;
  const randomise = () => {
    const pick = <T,>(arr: readonly T[]) => arr[Math.floor(Math.random() * arr.length)];
    set({
      skin: pick(SKIN_TONES), hairStyle: pick(HAIR_STYLES), hairColour: pick(HAIR_COLOURS),
      topColour: pick(TOP_COLOURS), bottomColour: pick(BOTTOM_COLOURS),
      shoeColour: pick(SHOE_COLOURS), gender: pick(GENDERS),
    });
  };
  return (
    <main className="creator">
      <div className="creator-head">
        <button className="btn ghost" onClick={props.onBack}>← Menu</button>
        <div>
          <h2>Create your student</h2>
          <p className="muted">Admission secured. Now, who are you on campus?</p>
        </div>
        <button className="btn" onClick={randomise}>🎲 Random look</button>
      </div>
      <div className="creator-grid">
        <div className="preview-card">
          <CharacterPreview c={draft} size={190} />
          <strong>{draft.nickname || draft.firstName || 'Your student'}</strong>
          <span>{draft.department} · {draft.personality}</span>
          <span className="muted">Starts with {naira(BACKGROUNDS[draft.background].money)}</span>
        </div>
        <div className="creator-form">
          <div className="form-row">
            <div className="field"><label>First name *</label>
              <input value={draft.firstName} placeholder="e.g. Adaeze"
                onChange={(e) => set({ firstName: e.target.value })} /></div>
            <div className="field"><label>Last name</label>
              <input value={draft.lastName} placeholder="e.g. Okafor"
                onChange={(e) => set({ lastName: e.target.value })} /></div>
            <div className="field"><label>Nickname</label>
              <input value={draft.nickname} placeholder="Campus name"
                onChange={(e) => set({ nickname: e.target.value })} /></div>
          </div>
          <div className="field"><label>Gender presentation</label>
            <div className="chips">{GENDERS.map((g) => (
              <button key={g} className={`chip ${draft.gender === g ? 'on' : ''}`}
                onClick={() => set({ gender: g })}>{g}</button>))}
            </div>
          </div>
          <Swatches label="Skin tone" options={SKIN_TONES} value={draft.skin} onPick={(v) => set({ skin: v })} />
          <div className="field"><label>Hairstyle</label>
            <div className="chips">{HAIR_STYLES.map((h) => (
              <button key={h} className={`chip ${draft.hairStyle === h ? 'on' : ''}`}
                onClick={() => set({ hairStyle: h })}>{h}</button>))}
            </div>
          </div>
          <Swatches label="Hair colour" options={HAIR_COLOURS} value={draft.hairColour} onPick={(v) => set({ hairColour: v })} />
          <Swatches label="Top colour" options={TOP_COLOURS} value={draft.topColour} onPick={(v) => set({ topColour: v })} />
          <Swatches label="Bottom colour" options={BOTTOM_COLOURS} value={draft.bottomColour} onPick={(v) => set({ bottomColour: v })} />
          <Swatches label="Shoe colour" options={SHOE_COLOURS} value={draft.shoeColour} onPick={(v) => set({ shoeColour: v })} />
          <div className="form-row">
            <div className="field"><label>Department / course</label>
              <select value={draft.department} onChange={(e) => set({ department: e.target.value })}>
                {DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}
              </select></div>
            <div className="field"><label>Personality</label>
              <select value={draft.personality} onChange={(e) => set({ personality: e.target.value })}>
                {PERSONALITIES.map((p) => <option key={p}>{p}</option>)}
              </select></div>
          </div>
          <div className="field"><label>Starting background</label>
            <div className="bg-cards">
              {(Object.keys(BACKGROUNDS) as Character['background'][]).map((key) => (
                <button key={key} className={`bg-card ${draft.background === key ? 'on' : ''}`}
                  onClick={() => set({ background: key })}>
                  <strong>{BACKGROUNDS[key].label}</strong>
                  <b>{naira(BACKGROUNDS[key].money)}</b>
                  <span>{BACKGROUNDS[key].blurb}</span>
                </button>
              ))}
            </div>
          </div>
          <button className="btn primary big wide" disabled={!valid} onClick={props.onStart}>
            {valid ? `Enter Naija State University 🎓` : 'Enter your first name to continue'}
          </button>
        </div>
      </div>
    </main>
  );
}
