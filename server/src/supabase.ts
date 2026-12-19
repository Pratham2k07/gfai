import { createClient, SupabaseClient } from '@supabase/supabase-js';

let cachedClient: SupabaseClient | null = null;
let cachedKey = '';

// No-op WebSocket stub for Node.js < 22 (server only uses PostgREST HTTP, not Realtime WS)
class NoopWebSocket {
  static CONNECTING = 0;
  static OPEN = 1;
  static CLOSING = 2;
  static CLOSED = 3;
  readyState = NoopWebSocket.CLOSED;
  addEventListener() {}
  removeEventListener() {}
  send() {}
  close() {}
}

export function isSupabaseConfigured(): boolean {
  const url = process.env.SUPABASE_URL?.trim();
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY)?.trim();
  return Boolean(url && key);
}

export function getSupabase(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL?.trim();
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY)?.trim();
  if (!url || !key) return null;

  const cacheId = `${url}::${key.slice(0, 12)}`;
  if (cachedClient && cachedKey === cacheId) {
    return cachedClient;
  }

  cachedClient = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    },
    realtime: {
      transport: (typeof globalThis.WebSocket !== 'undefined' ? globalThis.WebSocket : NoopWebSocket) as any
    }
  });
  cachedKey = cacheId;
  return cachedClient;
}
