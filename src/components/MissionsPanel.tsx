import { useState } from 'react';
import { MISSIONS, naira, type SaveState } from '../game/data';
import {
  CHAPTERS, DAILY_TEMPLATES, STORY_MISSIONS, WEEKLY_TEMPLATES,
  upcomingEvents, type CampusEventDef, type StoryMission,
} from '../game/storyData';

export interface CombinedMission extends StoryMission { }
export const ALL_MISSIONS: CombinedMission[] = [
  ...MISSIONS.map((m) => ({ ...m, chapter: 1, reputation: 2, goal: { type: 'flag' as const, flag: m.id } })),
  ...STORY_MISSIONS,
];

/** Current progress toward a story mission, honouring the baseline taken
 *  when the mission became current (so old actions don't pre-complete it). */
export function missionProgress(s: SaveState, m: CombinedMission): { cur: number; target: number } {
  const g = m.goal;
  switch (g.type) {
    case 'stat': {
      const base = s.missionBaseline?.[m.id] ?? (s.stats?.[g.key] ?? 0);
      return { cur: Math.max(0, Math.min(g.target, (s.stats?.[g.key] ?? 0) - base)), target: g.target };
    }
    case 'flag': return { cur: s.flags[g.flag] ? 1 : 0, target: 1 };
    case 'academics': return { cur: Math.min(g.target, Math.round(s.academics)), target: g.target };
    case 'reputation': return { cur: Math.min(g.target, Math.round(s.reputation ?? 10)), target: g.target };
    case 'relationship': {
      const best = Math.max(0, ...Object.values(s.relationships));
      return { cur: Math.min(g.target, Math.round(best)), target: g.target };
    }
    case 'savings': return { cur: Math.min(g.target, s.savings?.saved ?? 0), target: g.target };
    default: return { cur: 0, target: 1 };
  }
}

export function dailyProgress(s: SaveState, id: string): { cur: number; target: number } {
  const t = DAILY_TEMPLATES.find((x) => x.id === id);
  if (!t) return { cur: 0, target: 1 };
  const base = s.daily?.baselines?.[id] ?? (s.stats?.[t.stat] ?? 0);
  return { cur: Math.max(0, Math.min(t.target, (s.stats?.[t.stat] ?? 0) - base)), target: t.target };
}

export function weeklyProgress(s: SaveState): { cur: number; target: number } {
  const t = WEEKLY_TEMPLATES.find((x) => x.id === s.weekly?.id);
  if (!t) return { cur: 0, target: 1 };
  return {
    cur: Math.max(0, Math.min(t.target, (s.stats?.[t.stat] ?? 0) - (s.weekly?.baseline ?? 0))),
    target: t.target,
  };
}

export interface EventOccurrence { def: CampusEventDef; day: number; key: string }

export default function MissionsPanel(props: {
  save: SaveState;
  onClaimDaily: (id: string) => void;
  onClaimWeekly: () => void;
  onGoEvent: (occ: EventOccurrence) => void;
  onAttendEvent: (occ: EventOccurrence) => void;
  canAttend: (occ: EventOccurrence) => boolean;
  onRegisterEvent: (occ: EventOccurrence) => void;
}) {
  const { save } = props;
  const [tab, setTab] = useState<'story' | 'daily' | 'events'>('story');
  const weekly = WEEKLY_TEMPLATES.find((t) => t.id === save.weekly?.id);
  const wp = weeklyProgress(save);
  const events = upcomingEvents(save.day, 8);

  return (
    <div className="panel-body">
      <h2>🎯 Missions, Stories & Events</h2>
      <p className="muted">⭐ Reputation {Math.round(save.reputation ?? 10)}/100 · Day {save.day} ·
        Story progress {Math.min(save.missionIndex, ALL_MISSIONS.length)}/{ALL_MISSIONS.length} missions</p>
      <div className="phone-tabs" role="tablist" aria-label="Missions tabs">
        <button className={tab === 'story' ? 'on' : ''} onClick={() => setTab('story')}>📖 Story chapters</button>
        <button className={tab === 'daily' ? 'on' : ''} onClick={() => setTab('daily')}>📅 Daily & weekly</button>
        <button className={tab === 'events' ? 'on' : ''} onClick={() => setTab('events')}>🎉 Campus events</button>
      </div>

      {tab === 'story' && CHAPTERS.map((ch) => {
        const missions = ALL_MISSIONS.map((m, i) => ({ m, i })).filter(({ m }) => m.chapter === ch.n);
        const doneCount = missions.filter(({ i }) => i < save.missionIndex).length;
        return (
          <div key={ch.n}>
            <h3>Chapter {ch.n}: {ch.title} <small className="muted">({doneCount}/{missions.length})</small></h3>
            <p className="muted">{ch.blurb}</p>
            {missions.map(({ m, i }) => {
              const state = i < save.missionIndex ? 'done' : i === save.missionIndex ? 'current' : 'locked';
              const prog = missionProgress(save, m);
              return (
                <div className={`mission-row ${state}`} key={m.id}>
                  <span>{state === 'done' ? '✅' : state === 'current' ? '🎯' : '🔒'}</span>
                  <div style={{ flex: 1 }}>
                    <strong>{m.title}</strong>
                    <small>{m.hint} · Reward {naira(m.reward)} · ⭐ +{m.reputation} reputation</small>
                    {state === 'current' && (
                      <div className="row gap" style={{ alignItems: 'center' }}>
                        <div className="bar wide"><i style={{ width: `${Math.round((prog.cur / prog.target) * 100)}%` }} /></div>
                        <b>{prog.cur.toLocaleString()}/{prog.target.toLocaleString()}</b>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        );
      })}
      {tab === 'story' && save.missionIndex >= ALL_MISSIONS.length && (
        <p className="speech">🎓 All five chapters complete — you are officially a campus legend.
        Free play continues: hustle, events, friendships and your own story.</p>
      )}

      {tab === 'daily' && (<>
        <h3>📅 Today's missions (Day {save.day})</h3>
        <p className="muted">Three fresh objectives every in-game day. Finish one, then claim its reward here.</p>
        {(save.daily?.ids ?? []).map((id) => {
          const t = DAILY_TEMPLATES.find((x) => x.id === id);
          if (!t) return null;
          const prog = dailyProgress(save, id);
          const claimed = (save.daily?.claimed ?? []).includes(id);
          const done = prog.cur >= prog.target;
          return (
            <div className={`mission-row ${claimed ? 'done' : done ? 'current' : ''}`} key={id}>
              <span>{claimed ? '✅' : done ? '🎁' : '🎯'}</span>
              <div style={{ flex: 1 }}>
                <strong>{t.title}</strong>
                <small>{t.hint} · Reward {naira(t.reward)}</small>
                <div className="row gap" style={{ alignItems: 'center' }}>
                  <div className="bar wide"><i style={{ width: `${Math.round((prog.cur / prog.target) * 100)}%` }} /></div>
                  <b>{prog.cur.toLocaleString()}/{prog.target.toLocaleString()}</b>
                </div>
              </div>
              <button className="btn small primary" disabled={!done || claimed}
                onClick={() => props.onClaimDaily(id)}>
                {claimed ? 'Claimed' : 'Claim'}
              </button>
            </div>
          );
        })}
        <h3>🗓️ Weekly mission</h3>
        {weekly ? (
          <div className={`mission-row ${save.weekly.claimed ? 'done' : wp.cur >= wp.target ? 'current' : ''}`}>
            <span>{save.weekly.claimed ? '✅' : wp.cur >= wp.target ? '🎁' : '🏆'}</span>
            <div style={{ flex: 1 }}>
              <strong>{weekly.title}</strong>
              <small>{weekly.hint} · Reward {naira(weekly.reward)} · resets every 7 days (week {save.weekly.week})</small>
              <div className="row gap" style={{ alignItems: 'center' }}>
                <div className="bar wide"><i style={{ width: `${Math.round((wp.cur / wp.target) * 100)}%` }} /></div>
                <b>{wp.cur.toLocaleString()}/{wp.target.toLocaleString()}</b>
              </div>
            </div>
            <button className="btn small primary" disabled={wp.cur < wp.target || save.weekly.claimed}
              onClick={props.onClaimWeekly}>
              {save.weekly.claimed ? 'Claimed' : 'Claim'}
            </button>
          </div>
        ) : <p className="muted">Your weekly mission is being set…</p>}
      </>)}

      {tab === 'events' && (<>
        <h3>🎉 Campus events calendar</h3>
        <p className="muted">Events repeat every 14 in-game days. Register for a reminder, then be at the
        venue on the day and tap Attend. Freshers Orientation is Day 2 — don't miss am!</p>
        {events.map((occ) => {
          const attended = (save.eventsAttended ?? []).includes(occ.key);
          const registered = (save.eventsRegistered ?? []).includes(occ.key);
          const isToday = occ.day === save.day;
          const can = props.canAttend(occ);
          return (
            <div className={`mission-row ${attended ? 'done' : isToday ? 'current' : ''}`} key={occ.key}>
              <span>{occ.def.icon}</span>
              <div style={{ flex: 1 }}>
                <strong>{occ.def.name} — Day {occ.day}{isToday ? ' · TODAY!' : occ.day === save.day + 1 ? ' · tomorrow' : ''}</strong>
                <small>{occ.def.blurb}</small>
                <small>📍 {occ.def.locationName} · {occ.def.cost > 0 ? `Entry ${naira(occ.def.cost)}` : 'Free entry'}
                  {attended ? ' · ✅ Attended' : registered ? ' · 📌 Registered' : ''}</small>
              </div>
              <div className="stack" style={{ gap: 6 }}>
                {!attended && !isToday && (
                  <button className="btn small" disabled={registered}
                    onClick={() => props.onRegisterEvent(occ)}>
                    {registered ? 'Registered 📌' : 'Register'}
                  </button>
                )}
                {!attended && (
                  <button className="btn small ghost" onClick={() => props.onGoEvent(occ)}>Go to venue</button>
                )}
                {isToday && !attended && (
                  <button className="btn small primary" disabled={!can}
                    title={can ? 'Attend this event' : 'Go to the venue first, then attend'}
                    onClick={() => props.onAttendEvent(occ)}>
                    {can ? '🎉 Attend now' : 'Attend (go to venue first)'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </>)}
    </div>
  );
}
