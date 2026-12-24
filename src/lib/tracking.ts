import { supabase } from './supabase';

/**
 * Anonymous usage tracking for the game owner (see docs/TRACKING.md).
 * - session_id is random per tab session and identifies nobody.
 * - metadata never contains emails, names or other personal data.
 * - Every call fails silently: if the tracking migration has not been run
 *   yet (or the network is down), the game carries on unaffected.
 */
export const SESSION_ID: string =
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;

export type TrackEventType =
  | 'session_started'
  | 'character_created'
  | 'cloud_save_loaded'
  | 'signed_in'
  | 'chat_message_sent';

export function trackEvent(
  eventType: TrackEventType,
  metadata: Record<string, string | number | boolean> = {},
  userId: string | null = null,
): void {
  if (!supabase) return;
  void (async () => {
    try {
      await supabase.from('analytics_events').insert({
        event_type: eventType,
        user_id: userId,
        session_id: SESSION_ID,
        metadata,
      });
    } catch {
      /* tracking must never break the game */
    }
  })();
}

/**
 * Upsert the signed-in player's profile with last-seen + session count
 * (once per tab session, enforced by the caller). Falls back gracefully
 * when the tracking migration has not been run yet.
 */
export async function touchProfile(userId: string): Promise<void> {
  if (!supabase) return;
  try {
    const { data: existing, error: readError } = await supabase
      .from('profiles')
      .select('session_count')
      .eq('id', userId)
      .maybeSingle();
    if (!readError) {
      const prev = (existing as { session_count?: number } | null)?.session_count ?? 0;
      const { error } = await supabase.from('profiles').upsert({
        id: userId,
        last_seen_at: new Date().toISOString(),
        session_count: prev + 1,
      });
      if (!error) return;
    }
    // Migration not run yet (columns missing) — at least ensure the row exists.
    await supabase.from('profiles').upsert({ id: userId });
  } catch {
    /* tracking must never break the game */
  }
}
