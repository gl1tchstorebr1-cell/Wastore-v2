import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { webEnv } from '../config/env';

export const SUPABASE_STORAGE_BUCKETS = {
  STORE_ASSETS: 'store-assets',
} as const;

export interface FrontendSupabaseStatus {
  configured: boolean;
  blockedReason?: string;
}

/**
 * Inspeciona o payload JWT (quando a chave estiver em formato JWT) para impedir
 * o uso acidental de uma chave privilegiada `service_role` no navegador.
 */
export function isForbiddenServiceRoleKey(key: string): boolean {
  const trimmed = key.trim();
  if (!trimmed) return false;

  if (trimmed.startsWith('sb_secret_')) {
    return true;
  }

  const parts = trimmed.split('.');
  if (parts.length !== 3) return false;

  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const decoded =
      typeof globalThis.atob === 'function'
        ? globalThis.atob(padded)
        : Buffer.from(padded, 'base64').toString('utf8');
    const payload = JSON.parse(decoded) as { role?: string };
    return payload?.role === 'service_role';
  } catch {
    return false;
  }
}

let cachedClient: SupabaseClient | null | undefined;
let blockedReason: string | undefined;

function createSafeAuthStorage() {
  const memoryStore = new Map<string, string>();
  const getLocal = (): Storage | null => {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return null;
      const probeKey = '__zapstore_storage_probe__';
      window.localStorage.setItem(probeKey, '1');
      window.localStorage.removeItem(probeKey);
      return window.localStorage;
    } catch {
      return null;
    }
  };

  return {
    getItem(key: string): string | null {
      const storage = getLocal();
      if (storage) {
        try {
          return storage.getItem(key);
        } catch {
          // fallback para memória
        }
      }
      return memoryStore.get(key) ?? null;
    },
    setItem(key: string, value: string): void {
      const storage = getLocal();
      if (storage) {
        try {
          storage.setItem(key, value);
          return;
        } catch {
          // fallback para memória
        }
      }
      memoryStore.set(key, value);
    },
    removeItem(key: string): void {
      const storage = getLocal();
      if (storage) {
        try {
          storage.removeItem(key);
          return;
        } catch {
          // fallback para memória
        }
      }
      memoryStore.delete(key);
    },
  };
}

export function getSupabaseClient(): SupabaseClient | null {
  if (cachedClient !== undefined) {
    return cachedClient;
  }

  if (!webEnv.isSupabaseConfigured) {
    cachedClient = null;
    return cachedClient;
  }

  if (isForbiddenServiceRoleKey(webEnv.supabaseAnonKey)) {
    blockedReason =
      'Chave privilegiada (service_role/secret) detectada em VITE_SUPABASE_ANON_KEY. Use somente a chave pública (anon/publishable) no navegador.';
    console.error(`[Supabase Security Guard] ${blockedReason}`);
    cachedClient = null;
    return cachedClient;
  }

  cachedClient = createClient(webEnv.supabaseUrl, webEnv.supabaseAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storageKey: 'zapstore-supabase-auth',
      storage: createSafeAuthStorage(),
    },
    global: {
      headers: {
        'x-client-info': 'zapstore-web',
      },
    },
  });

  return cachedClient;
}

export function requireSupabaseClient(): SupabaseClient {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error(
      blockedReason ||
        'Supabase não configurado no frontend. Defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY.'
    );
  }
  return client;
}

export function getSupabaseClientStatus(): FrontendSupabaseStatus {
  const client = getSupabaseClient();
  return {
    configured: Boolean(client),
    ...(blockedReason ? { blockedReason } : {}),
  };
}

export function getSupabaseStorageBucket(
  bucketName: string = SUPABASE_STORAGE_BUCKETS.STORE_ASSETS
) {
  return requireSupabaseClient().storage.from(bucketName);
}

export const isSupabaseConfigured = webEnv.isSupabaseConfigured && !isForbiddenServiceRoleKey(webEnv.supabaseAnonKey);
export const supabase = getSupabaseClient();
