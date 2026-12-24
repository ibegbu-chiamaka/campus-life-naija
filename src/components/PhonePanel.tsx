import { useEffect, useRef, useState } from 'react';
import { NPCS, type SaveState } from '../game/data';
import LiveChat from './LiveChat';

type Tab = 'chats' | 'group' | 'live' | 'alerts';

const DEPT_CODE: Record<string, string> = {
  'Computer Science': 'CSC', 'Medicine & Surgery': 'MBBS', 'Law': 'LAW',
  'Economics': 'ECO', 'Mass Communication': 'MAC',
  'Electrical Engineering': 'EEE', 'Biochemistry': 'BCH',
  'Business Administration': 'BUS', 'English & Literary Studies': 'ENG',
  'Architecture': 'ARC',
};

export const groupName = (department: string) =>
  `${DEPT_CODE[department] ?? 'NSU'} 100 Level 🔥`;

const senderName = (from: string) =>
  from === 'me' ? 'You'
    : from === 'classrep' ? 'Class Rep (Adaeze)'
    : NPCS.find((n) => n.id === from)?.name ?? from;

const initials = (name: string) =>
  name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();

export default function PhonePanel(props: {
  save: SaveState;
  typing: string | null; // npc id or 'group'
  onClose: () => void;
  onSendChat: (npcId: string, text: string) => void;
  onSendGroup: (text: string) => void;
  onMarkRead: (thread: string) => void;
  onMarkAlertsRead: () => void;
  onThreadChange?: (thread: string | null) => void;
  userId: string | null;
  liveUnread: number;
  onSignIn: () => void;
  onLiveActiveChange: (active: boolean) => void;
}) {
  const { save } = props;
  const [tab, setTab] = useState<Tab>('chats');
  const [openThread, setOpenThread] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  const unreadChats = NPCS.reduce((s, n) => s + (save.unread[n.id] ?? 0), 0);
  const unreadGroup = save.unread.group ?? 0;
  const unreadAlerts = save.notifications.filter((n) => !n.read).length;

  const threadMessages = openThread === 'group'
    ? save.groupChat
    : openThread ? save.chats[openThread] ?? [] : [];

  useEffect(() => { props.onThreadChange?.(openThread); }, [openThread]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    props.onLiveActiveChange(tab === 'live');
    return () => props.onLiveActiveChange(false);
  }, [tab]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [threadMessages.length, props.typing, openThread]);

  const open = (thread: string) => {
    setOpenThread(thread);
    props.onMarkRead(thread);
  };

  const send = () => {
    const text = draft.trim();
    if (!text || !openThread) return;
    setDraft('');
    if (openThread === 'group') props.onSendGroup(text);
    else props.onSendChat(openThread, text);
  };

  const openNpc = NPCS.find((n) => n.id === openThread);

  return (
    <section className="panel phone" role="dialog" aria-label="Phone">
      <button className="panel-close" onClick={props.onClose} aria-label="Close">✕</button>
      <div className="phone-head">
        <h2>📱 Phone</h2>
        <div className="phone-tabs">
          <button className={tab === 'chats' ? 'on' : ''}
            onClick={() => { setTab('chats'); setOpenThread(null); }}>
            Campus Chats{unreadChats > 0 && <span className="badge">{unreadChats}</span>}
          </button>
          <button className={tab === 'group' ? 'on' : ''}
            onClick={() => { setTab('group'); open('group'); }}>
            Class Group{unreadGroup > 0 && <span className="badge">{unreadGroup}</span>}
          </button>
          <button className={tab === 'live' ? 'on' : ''}
            onClick={() => { setTab('live'); setOpenThread(null); }}>
            🌍 Live Chat{props.liveUnread > 0 && tab !== 'live' && <span className="badge">{props.liveUnread}</span>}
          </button>
          <button className={tab === 'alerts' ? 'on' : ''}
            onClick={() => { setTab('alerts'); setOpenThread(null); props.onMarkAlertsRead(); }}>
            Notifications{unreadAlerts > 0 && <span className="badge">{unreadAlerts}</span>}
          </button>
        </div>
      </div>

      {tab === 'chats' && !openThread && (
        <div className="phone-list">
          {NPCS.map((n) => {
            const msgs = save.chats[n.id] ?? [];
            const last = msgs[msgs.length - 1];
            const unread = save.unread[n.id] ?? 0;
            return (
              <button key={n.id} className="chat-row" onClick={() => open(n.id)}>
                <span className="avatar" style={{ background: n.top }}>{initials(n.name)}</span>
                <span className="chat-row-main">
                  <strong>{n.name} <small>· {n.role} · 🤝 {Math.round(save.relationships[n.id] ?? 10)}</small></strong>
                  <span className="chat-preview">
                    {last ? `${last.from === 'me' ? 'You: ' : ''}${last.text}` : 'Say hello 👋'}
                  </span>
                </span>
                <span className="chat-row-side">
                  {last && <small>Day {last.day}</small>}
                  {unread > 0 && <span className="badge">{unread}</span>}
                </span>
              </button>
            );
          })}
          <p className="muted phone-note">These are your campus people (NPCs) — chatting
          builds friendships and your Social need. For real students, open 🌍 Live Chat.</p>
        </div>
      )}

      {(tab === 'group' || (tab === 'chats' && openThread)) && openThread && (
        <>
          <div className="thread-head">
            {tab === 'chats' && (
              <button className="btn small ghost" onClick={() => setOpenThread(null)}>← Chats</button>
            )}
            <div>
              <strong>{openThread === 'group' ? groupName(save.character.department) : openNpc?.name}</strong>
              <small>{openThread === 'group'
                ? `${save.character.department} · Class Rep (Adaeze) + coursemates`
                : `${openNpc?.role} · 🤝 ${Math.round(save.relationships[openThread] ?? 10)}/100`}</small>
            </div>
          </div>
          <div className="thread" ref={scrollRef}>
            {threadMessages.map((m) => (
              <div key={m.id} className={`bubble-row ${m.from === 'me' ? 'me' : ''}`}>
                <div className={`bubble ${m.from === 'me' ? 'me' : ''}`}>
                  {openThread === 'group' && m.from !== 'me' && (
                    <b className="bubble-sender">{senderName(m.from)}</b>
                  )}
                  <span>{m.text}</span>
                  <small>Day {m.day} · {m.time}</small>
                </div>
              </div>
            ))}
            {props.typing === openThread && (
              <div className="bubble-row"><div className="bubble typing">typing…</div></div>
            )}
            {threadMessages.length === 0 && (
              <p className="muted">No messages yet. Break the ice 👋</p>
            )}
          </div>
          <div className="composer">
            <input value={draft} placeholder={openThread === 'group' ? 'Message the class…' : `Message ${openNpc?.name}…`}
              maxLength={300}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') send(); }} />
            <button className="btn primary" disabled={!draft.trim()} onClick={send}>Send</button>
          </div>
        </>
      )}

      {tab === 'live' && (
        <LiveChat save={save} userId={props.userId} onSignIn={props.onSignIn} />
      )}

      {tab === 'alerts' && (
        <div className="phone-list">
          {save.notifications.length === 0 && <p className="muted">No notifications yet.</p>}
          {[...save.notifications].reverse().map((n) => (
            <div key={n.id} className={`alert-row ${n.read ? '' : 'unread'}`}>
              <span className="alert-icon">{n.icon}</span>
              <div>
                <strong>{n.title}</strong>
                <span>{n.body}</span>
                <small>Day {n.day} · {n.time}</small>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
