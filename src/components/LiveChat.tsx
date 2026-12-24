import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { trackEvent } from '../lib/tracking';
import type { SaveState } from '../game/data';

/**
 * 🌍 Live Chat — real players, signed-in only (Supabase Realtime).
 * Rooms: Campus General + the player's department room.
 * Guests see a locked view. If the live-chat migration has not been run
 * yet, we show a friendly "launching soon" state instead of crashing.
 */

export type LiveMessage = {
  id: string;
  room: string;
  user_id: string;
  display_name: string;
  department: string | null;
  body: string;
  created_at: string;
  deleted_at: string | null;
};

export const deptRoom = (department: string) =>
  `dept:${department.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;

const BLOCKS_KEY = 'campus-life-naija:live-chat-blocks';

type BlockMap = Record<string, string>; // user_id -> display name

export const loadLocalBlocks = (): BlockMap => {
  try { return JSON.parse(localStorage.getItem(BLOCKS_KEY) || '{}') as BlockMap; }
  catch { return {}; }
};
const saveLocalBlocks = (b: BlockMap) => {
  try { localStorage.setItem(BLOCKS_KEY, JSON.stringify(b)); } catch { /* optional */ }
};

const PROFANITY = [
  'fuck', 'shit', 'bitch', 'bastard', 'asshole', 'dick', 'pussy',
  'motherfucker', 'nigger', 'nigga', 'whore', 'slut', 'cunt',
];
export const maskProfanity = (text: string) => {
  let out = text;
  for (const word of PROFANITY) {
    out = out.replace(new RegExp(`\\b${word}\\b`, 'gi'), (m) => m[0] + '*'.repeat(m.length - 1));
  }
  return out;
};

const isMissingTable = (error: { code?: string; message?: string } | null) =>
  Boolean(error && (
    error.code === '42P01' || error.code === 'PGRST205'
    || /chat_messages|schema cache|does not exist/i.test(error.message ?? '')
  ));

const timeLabel = (iso: string) => {
  const d = new Date(iso);
  const today = new Date();
  const sameDay = d.toDateString() === today.toDateString();
  const time = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  return sameDay ? time : `${d.toLocaleDateString([], { month: 'short', day: 'numeric' })} · ${time}`;
};

/**
 * Background watcher: counts unread live messages while the phone's live
 * tab is not open. Mounted by App for signed-in players.
 */
export function LiveChatWatcher(props: {
  userId: string;
  department: string;
  active: boolean;
  onUnread: (n: number) => void;
}) {
  const activeRef = useRef(props.active);
  activeRef.current = props.active;
  const countRef = useRef(0);

  useEffect(() => {
    if (props.active && countRef.current !== 0) {
      countRef.current = 0;
      props.onUnread(0);
    }
  }, [props.active]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!supabase) return;
    const client = supabase;
    const rooms = ['general', deptRoom(props.department)];
    const channel = client
      .channel(`live-unread:${props.userId}`)
      .on('postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'chat_messages' },
        (payload) => {
          const m = payload.new as LiveMessage;
          if (!rooms.includes(m.room) || m.user_id === props.userId) return;
          if (loadLocalBlocks()[m.user_id]) return;
          if (!activeRef.current) {
            countRef.current += 1;
            props.onUnread(countRef.current);
          }
        })
      .subscribe();
    return () => { void client.removeChannel(channel); };
  }, [props.userId, props.department]); // eslint-disable-line react-hooks/exhaustive-deps

  return null;
}

export default function LiveChat(props: {
  save: SaveState;
  userId: string | null;
  onSignIn: () => void;
}) {
  const { save, userId } = props;
  const myDeptRoom = deptRoom(save.character.department);
  const [room, setRoom] = useState<'general' | string>('general');
  const [messages, setMessages] = useState<LiveMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [status, setStatus] = useState<'loading' | 'live' | 'soon' | 'error'>('loading');
  const [online, setOnline] = useState(0);
  const [blocks, setBlocks] = useState<BlockMap>(() => loadLocalBlocks());
  const [showBlocks, setShowBlocks] = useState(false);
  const [reporting, setReporting] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const lastSentRef = useRef(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const roomRef = useRef(room);
  roomRef.current = room;

  const append = useCallback((m: LiveMessage) => {
    setMessages((prev) => {
      if (m.room !== roomRef.current || prev.some((x) => x.id === m.id)) return prev;
      return [...prev, m].slice(-200);
    });
  }, []);

  // Load blocks from DB (merge with local fallback).
  useEffect(() => {
    if (!supabase || !userId) return;
    void (async () => {
      const { data, error } = await supabase.from('chat_blocks')
        .select('blocked_id').eq('blocker_id', userId);
      if (error || !data) return;
      setBlocks((prev) => {
        const next = { ...prev };
        for (const row of data as { blocked_id: string }[]) {
          if (!next[row.blocked_id]) next[row.blocked_id] = 'Blocked student';
        }
        saveLocalBlocks(next);
        return next;
      });
    })();
  }, [userId]);

  // History + realtime + presence for the current room.
  useEffect(() => {
    if (!supabase || !userId) return;
    const client = supabase;
    let cancelled = false;
    setStatus('loading');
    setMessages([]);
    setOnline(0);

    void (async () => {
      const { data, error } = await client.from('chat_messages')
        .select('*').eq('room', room).is('deleted_at', null)
        .order('created_at', { ascending: false }).limit(100);
      if (cancelled) return;
      if (error) {
        setStatus(isMissingTable(error) ? 'soon' : 'error');
        return;
      }
      setMessages(((data ?? []) as LiveMessage[]).reverse());
      setStatus('live');
    })();

    const channel = client
      .channel(`live-room:${room}`, { config: { presence: { key: userId } } })
      .on('postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'chat_messages', filter: `room=eq.${room}` },
        (payload) => append(payload.new as LiveMessage))
      .on('postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'chat_messages', filter: `room=eq.${room}` },
        (payload) => {
          const m = payload.new as LiveMessage;
          if (m.deleted_at) setMessages((prev) => prev.filter((x) => x.id !== m.id));
        })
      .on('presence', { event: 'sync' }, () => {
        setOnline(Object.keys(channel.presenceState()).length);
      })
      .subscribe((s) => {
        if (s === 'SUBSCRIBED') {
          void channel.track({ online_at: new Date().toISOString() });
        } else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT') {
          setStatus((prev) => (prev === 'soon' ? prev : 'error'));
        }
      });

    return () => {
      cancelled = true;
      void client.removeChannel(channel);
    };
  }, [room, userId, reloadKey, append]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages.length, room]);

  if (!userId) {
    return (
      <div className="phone-list live-locked">
        <p className="live-locked-icon" aria-hidden="true">🌍🔒</p>
        <h3>Live Chat is for signed-in students</h3>
        <p className="muted">Chat in real time with real Campus Life Naija players —
        Campus General and your department room. Sign in to join; your story
        also moves to the cloud and keeps saving automatically.</p>
        <button className="btn primary" onClick={props.onSignIn}>☁️ Sign in to join live chat</button>
        <p className="muted phone-note">Your NPC chats and class group are still here as a guest.</p>
      </div>
    );
  }

  const send = async () => {
    const body = draft.trim();
    if (!body || !supabase) return;
    const now = Date.now();
    if (now - lastSentRef.current < 2000) {
      setNotice('Slow mode: wait a couple of seconds between messages 🐢');
      return;
    }
    lastSentRef.current = now;
    setDraft('');
    setNotice('');
    const displayName = (save.character.nickname || save.character.firstName || 'Student').slice(0, 40);
    const { data, error } = await supabase.from('chat_messages').insert({
      room,
      user_id: userId,
      display_name: displayName,
      department: save.character.department,
      body: body.slice(0, 500),
    }).select('*').single();
    if (error) {
      setDraft(body);
      if (isMissingTable(error)) setStatus('soon');
      else if (/slow_down|rate_limited/i.test(error.message)) {
        setNotice('Slow mode: you are sending too fast. Breathe small 🐢');
      } else setNotice('Message no send — check your connection and try again.');
      return;
    }
    if (data) append(data as LiveMessage);
    trackEvent('chat_message_sent', { room_type: room === 'general' ? 'general' : 'department' }, userId);
  };

  const report = async (m: LiveMessage, reason: string) => {
    setReporting(null);
    if (!supabase) return;
    const { error } = await supabase.from('chat_reports').insert({
      message_id: m.id, reporter_id: userId, reason,
    });
    setNotice(error
      ? 'Report no go through — try again.'
      : 'Thanks — report sent to the campus admins. 🙏');
  };

  const block = async (m: LiveMessage) => {
    if (!window.confirm(`Block ${m.display_name}? You will no longer see their live messages.`)) return;
    const next = { ...blocks, [m.user_id]: m.display_name };
    setBlocks(next);
    saveLocalBlocks(next);
    setNotice(`${m.display_name} blocked. Unblock anytime from the 🚫 list above.`);
    if (supabase) {
      await supabase.from('chat_blocks').upsert({ blocker_id: userId, blocked_id: m.user_id });
    }
  };

  const unblock = async (blockedId: string) => {
    const next = { ...blocks };
    delete next[blockedId];
    setBlocks(next);
    saveLocalBlocks(next);
    if (supabase) {
      await supabase.from('chat_blocks').delete()
        .eq('blocker_id', userId).eq('blocked_id', blockedId);
    }
  };

  const deleteMine = async (m: LiveMessage) => {
    if (!supabase || !window.confirm('Delete this message for everyone?')) return;
    const { error } = await supabase.from('chat_messages')
      .update({ deleted_at: new Date().toISOString() }).eq('id', m.id);
    if (!error) setMessages((prev) => prev.filter((x) => x.id !== m.id));
    else setNotice('Delete no work — try again.');
  };

  const visible = messages.filter((m) => !blocks[m.user_id]);

  return (
    <>
      <div className="live-head">
        <div className="live-rooms" role="tablist" aria-label="Live chat rooms">
          <button className={room === 'general' ? 'on' : ''} onClick={() => setRoom('general')}>
            🌍 Campus General
          </button>
          <button className={room === myDeptRoom ? 'on' : ''} onClick={() => setRoom(myDeptRoom)}>
            🎓 {save.character.department}
          </button>
          <button className="live-blocks-btn" title="Blocked students"
            onClick={() => setShowBlocks((s) => !s)}>
            🚫{Object.keys(blocks).length > 0 ? ` ${Object.keys(blocks).length}` : ''}
          </button>
        </div>
        <small className="muted">
          {status === 'live' && <>🟢 Live · {online} online here · real students, be kind — no insults, spam or scams.</>}
          {status === 'loading' && 'Connecting…'}
          {status === 'error' && <>🔴 Connection wahala. <button className="btn small ghost" onClick={() => setReloadKey((k) => k + 1)}>Reconnect</button></>}
          {status === 'soon' && '🌍 Live chat is launching soon — check back shortly.'}
        </small>
        {showBlocks && (
          <div className="live-block-list">
            {Object.keys(blocks).length === 0 && <span className="muted">Nobody blocked. Peaceful campus ✌️</span>}
            {Object.entries(blocks).map(([id, name]) => (
              <span key={id} className="live-block-row">
                {name}
                <button className="btn small ghost" onClick={() => void unblock(id)}>Unblock</button>
              </span>
            ))}
          </div>
        )}
        {notice && <p className="live-notice" role="status">{notice}</p>}
      </div>

      {status === 'soon' ? (
        <div className="phone-list live-locked">
          <p className="live-locked-icon" aria-hidden="true">🌍</p>
          <h3>Live chat is launching soon</h3>
          <p className="muted">The campus network is still being wired up. Check back
          shortly — your NPC chats and class group still work.</p>
        </div>
      ) : (
        <>
          <div className="thread" ref={scrollRef}>
            {status === 'loading' && <p className="muted">Loading messages…</p>}
            {status !== 'loading' && visible.length === 0 && (
              <p className="muted">No messages yet. Break the ice — say hello to campus 👋</p>
            )}
            {visible.map((m) => {
              const mine = m.user_id === userId;
              const hasLink = /https?:\/\/|www\./i.test(m.body);
              return (
                <div key={m.id} className={`bubble-row ${mine ? 'me' : ''}`}>
                  <div className={`bubble ${mine ? 'me' : ''}`}>
                    {!mine && (
                      <b className="bubble-sender">
                        {maskProfanity(m.display_name)}
                        {m.department && <small> · {m.department}</small>}
                      </b>
                    )}
                    <span>{maskProfanity(m.body)}</span>
                    {hasLink && <small className="live-link-warn">⚠️ Link shared by a student — open with care, never send money/passwords.</small>}
                    <small>{timeLabel(m.created_at)}</small>
                    <span className="live-actions">
                      {mine ? (
                        <button onClick={() => void deleteMine(m)} title="Delete message">🗑</button>
                      ) : (
                        <>
                          <button onClick={() => setReporting(reporting === m.id ? null : m.id)} title="Report message">⚑</button>
                          <button onClick={() => void block(m)} title="Block student">🚫</button>
                        </>
                      )}
                    </span>
                    {reporting === m.id && (
                      <span className="live-report">
                        Report for:
                        {['Spam', 'Harassment', 'Inappropriate', 'Scam', 'Other'].map((r) => (
                          <button key={r} className="btn small ghost" onClick={() => void report(m, r)}>{r}</button>
                        ))}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="composer live-composer">
            <input value={draft}
              placeholder={room === 'general' ? 'Message Campus General…' : `Message ${save.character.department}…`}
              maxLength={500}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') void send(); }} />
            <small className="live-count">{draft.length}/500</small>
            <button className="btn primary" disabled={!draft.trim()} onClick={() => void send()}>Send</button>
          </div>
        </>
      )}
    </>
  );
}
