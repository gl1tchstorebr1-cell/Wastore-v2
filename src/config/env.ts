import type { AppEnvironment } from '@shared';

const VALID_APP_ENVS: readonly AppEnvironment[] = ['development', 'test', 'production'];

export interface WebEnvConfig {
  appEnv: AppEnvironment;
  isDevelopment: boolean;
  isTest: boolean;
  isProduction: boolean;
  apiBaseUrl: string;
  apiTimeoutMs: number;
  supabaseUrl: string;
  supabaseAnonKey: string;
  isSupabaseConfigured: boolean;
  allowLegacyLocalAuth: boolean;
  storeName: string;
  appBrandName: string;
}

function parseAppEnv(raw: string | undefined, viteMode: string | undefined): AppEnvironment {
  const candidate = (raw || viteMode || 'development').trim().toLowerCase();
  if (VALID_APP_ENVS.includes(candidate as AppEnvironment)) {
    return candidate as AppEnvironment;
  }
  return 'development';
}

function parseApiBaseUrl(raw: string | undefined): string {
  const trimmed = (raw || '/api').trim();
  if (!trimmed) return '/api';
  if (trimmed.startsWith('/')) return trimmed.replace(/\/+$/, '') || '/api';

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return trimmed.replace(/\/+$/, '');
    }
  } catch {
    // Fallback seguro caso a URL informada seja invalida
  }

  return '/api';
}

function parseTimeoutMs(raw: string | undefined): number {
  const parsed = Number(raw);
  if (Number.isFinite(parsed) && parsed >= 1000 && parsed <= 120000) {
    return Math.floor(parsed);
  }
  return 15000;
}

function parseOptionalHttpUrl(raw: string | undefined): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      const cleanPath = parsed.pathname
        .replace(/\/+(?:rest|auth|storage|realtime|functions)\/v1\/?$/i, '')
        .replace(/\/+$/, '');
      return `${parsed.origin}${cleanPath}`;
    }
  } catch {
    // Ignora URL publica malformada sem quebrar o modo local
  }
  return '';
}

const appEnv = parseAppEnv(import.meta.env.VITE_APP_ENV, import.meta.env.MODE);
const supabaseUrl = parseOptionalHttpUrl(import.meta.env.VITE_SUPABASE_URL);
const supabaseAnonKey = (
  import.meta.env.VITE_SUPABASE_ANON_KEY ??
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ??
  ''
).trim();
const storeName = (import.meta.env.VITE_STORE_NAME ?? '').trim();
const appBrandName = (
  import.meta.env.VITE_APP_BRAND_NAME ??
  storeName ??
  ''
).trim() || 'Painel da Loja';

export const webEnv: WebEnvConfig = {
  appEnv,
  isDevelopment: appEnv === 'development',
  isTest: appEnv === 'test',
  isProduction: appEnv === 'production',
  apiBaseUrl: parseApiBaseUrl(import.meta.env.VITE_API_BASE_URL),
  apiTimeoutMs: parseTimeoutMs(import.meta.env.VITE_API_TIMEOUT_MS),
  supabaseUrl,
  supabaseAnonKey,
  isSupabaseConfigured: Boolean(supabaseUrl && supabaseAnonKey),
  allowLegacyLocalAuth: appEnv !== 'production',
  storeName,
  appBrandName,
};
