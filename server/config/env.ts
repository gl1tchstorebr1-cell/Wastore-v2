import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import type { AppEnvironment, LogLevel } from '../../packages/shared-types/env.ts';

const VALID_ENVIRONMENTS: readonly AppEnvironment[] = ['development', 'test', 'production'];
const VALID_LOG_LEVELS: readonly LogLevel[] = ['debug', 'info', 'warn', 'error', 'silent'];
const BODY_LIMIT_REGEX = /^\d+(?:b|kb|mb)$/i;

export interface ServerEnvConfig {
  nodeEnv: AppEnvironment;
  isDevelopment: boolean;
  isTest: boolean;
  isProduction: boolean;
  port: number;
  appUrl: string;
  appRootDomain: string;
  appBrandName: string;
  storeId: string;
  storeSlug: string;
  storeName: string;
  storeWhatsapp: string;
  ownerEmail: string;
  corsAllowedOrigins: string[];
  bodyLimit: string;
  logLevel: LogLevel;
  requireSupabase: boolean;
  requireDatabase: boolean;
  supabaseUrl: string;
  supabaseAnonKey: string;
  supabaseServiceRoleKey: string;
  isSupabaseAdminConfigured: boolean;
  databaseUrl: string;
  databaseSsl: boolean;
  databaseSslRejectUnauthorized: boolean;
  databasePoolMax: number;
  databaseStatementTimeoutMs: number;
  isPostgresConfigured: boolean;
  vapidPublicKey: string;
  vapidPrivateKey: string;
  vapidSubject: string;
  isWebPushConfigured: boolean;
}

export class EnvValidationError extends Error {
  readonly issues: string[];

  constructor(issues: string[]) {
    super(`Falha na validação das variáveis de ambiente do servidor:\n- ${issues.join('\n- ')}`);
    this.name = 'EnvValidationError';
    this.issues = issues;
  }
}

let envFilesLoaded = false;

export function loadEnvFiles(cwd: string = process.cwd()): void {
  if (envFilesLoaded) return;

  const currentEnv = (process.env.NODE_ENV || 'development').trim();
  const candidates = [`.env.${currentEnv}.local`, `.env.${currentEnv}`, '.env.local', '.env'];

  for (const filename of candidates) {
    const fullPath = path.resolve(cwd, filename);
    if (fs.existsSync(fullPath)) {
      dotenv.config({ path: fullPath, override: false });
    }
  }

  envFilesLoaded = true;
}

function cleanEnvValue(raw: string | undefined): string {
  const trimmed = (raw ?? '').trim();
  if (
    trimmed.length >= 2 &&
    ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'")))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function isValidHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function normalizeSupabaseUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return trimmed;
    }
    const cleanPath = parsed.pathname
      .replace(/\/+(?:rest|auth|storage|realtime|functions)\/v1\/?$/i, '')
      .replace(/\/+$/, '');
    return `${parsed.origin}${cleanPath}`;
  } catch {
    return trimmed;
  }
}

function isValidPostgresUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return (
      (parsed.protocol === 'postgres:' || parsed.protocol === 'postgresql:') &&
      Boolean(parsed.hostname)
    );
  } catch {
    return false;
  }
}

function normalizeOrigin(raw: string): string | null {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

function parseBooleanFlag(value: string | undefined, defaultValue: boolean): boolean {
  if (value === undefined || value.trim() === '') return defaultValue;
  const normalized = value.trim().toLowerCase();
  return normalized === 'true' || normalized === '1' || normalized === 'yes';
}

function parsePositiveInt(
  raw: string | undefined,
  defaultValue: number,
  min: number,
  max: number,
  varName: string,
  issues: string[]
): number {
  if (raw === undefined || raw.trim() === '') return defaultValue;
  const parsed = Number(raw.trim());
  if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
    issues.push(`${varName} deve ser um inteiro entre ${min} e ${max}.`);
    return defaultValue;
  }
  return parsed;
}

export function validateServerEnv(
  rawEnv: Record<string, string | undefined> = process.env
): ServerEnvConfig {
  const issues: string[] = [];

  const rawNodeEnv = (rawEnv.NODE_ENV || 'development').trim();
  if (!VALID_ENVIRONMENTS.includes(rawNodeEnv as AppEnvironment)) {
    issues.push(`NODE_ENV deve ser um de: ${VALID_ENVIRONMENTS.join(', ')}`);
  }
  const nodeEnv: AppEnvironment = VALID_ENVIRONMENTS.includes(rawNodeEnv as AppEnvironment)
    ? (rawNodeEnv as AppEnvironment)
    : 'development';

  const rawPort = (rawEnv.PORT ?? '3000').trim();
  const port = Number(rawPort);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    issues.push('PORT deve ser um número inteiro válido entre 1 e 65535.');
  }

  const bodyLimit = (rawEnv.API_BODY_LIMIT || '1mb').trim().toLowerCase();
  if (!BODY_LIMIT_REGEX.test(bodyLimit)) {
    issues.push('API_BODY_LIMIT deve seguir o formato numérico com unidade b, kb ou mb (ex.: 1mb, 512kb).');
  }

  const defaultLogLevel: LogLevel = nodeEnv === 'test' ? 'silent' : 'info';
  const rawLogLevel = (rawEnv.LOG_LEVEL || defaultLogLevel).trim().toLowerCase();
  if (!VALID_LOG_LEVELS.includes(rawLogLevel as LogLevel)) {
    issues.push(`LOG_LEVEL deve ser um de: ${VALID_LOG_LEVELS.join(', ')}.`);
  }
  const logLevel: LogLevel = VALID_LOG_LEVELS.includes(rawLogLevel as LogLevel)
    ? (rawLogLevel as LogLevel)
    : defaultLogLevel;

  const isVercelRuntime = rawEnv.VERCEL === '1' || rawEnv.VERCEL === 'true';
  const vercelProdUrl = (rawEnv.VERCEL_PROJECT_PRODUCTION_URL || '').trim();
  const vercelDeployUrl = (rawEnv.VERCEL_URL || '').trim();
  const inferredVercelAppUrl = isVercelRuntime
    ? vercelProdUrl
      ? `https://${vercelProdUrl}`
      : vercelDeployUrl
        ? `https://${vercelDeployUrl}`
        : ''
    : '';

  const appUrl = cleanEnvValue(rawEnv.APP_URL || inferredVercelAppUrl || '');
  if (nodeEnv === 'production' && !appUrl) {
    issues.push('APP_URL é obrigatória em NODE_ENV=production.');
  } else if (appUrl && !isValidHttpUrl(appUrl)) {
    issues.push('APP_URL deve ser uma URL HTTP/HTTPS válida.');
  }

  const inferredHost = (() => {
    try {
      return appUrl ? new URL(appUrl).hostname.toLowerCase() : 'localhost';
    } catch {
      return 'localhost';
    }
  })();

  const rawRootDomain = (rawEnv.APP_ROOT_DOMAIN || inferredHost)
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/\/.*$/, '')
    .replace(/\.$/, '');
  const appRootDomain = rawRootDomain || 'localhost';

  const storeId = cleanEnvValue(rawEnv.STORE_ID || '');
  if (
    storeId &&
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(storeId)
  ) {
    issues.push('STORE_ID deve ser um UUID válido.');
  }

  const storeSlug = cleanEnvValue(rawEnv.STORE_SLUG || '')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const storeName = cleanEnvValue(rawEnv.STORE_NAME || '');
  const storeWhatsapp = cleanEnvValue(rawEnv.STORE_WHATSAPP || '');
  const ownerEmail = cleanEnvValue(rawEnv.OWNER_EMAIL || '').toLowerCase();
  const appBrandName = cleanEnvValue(rawEnv.APP_BRAND_NAME || storeName || 'Painel da Loja');

  const rawCors = (rawEnv.CORS_ALLOWED_ORIGINS || '').trim();
  const originEntries = rawCors
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);

  const corsAllowedOrigins: string[] = [];
  for (const entry of originEntries) {
    if (entry === '*') {
      issues.push('CORS_ALLOWED_ORIGINS não pode conter wildcard "*". Informe origens explícitas.');
      continue;
    }
    const normalized = normalizeOrigin(entry);
    if (!normalized) {
      issues.push(`CORS_ALLOWED_ORIGINS contém uma origem inválida: "${entry}".`);
    } else if (!corsAllowedOrigins.includes(normalized)) {
      corsAllowedOrigins.push(normalized);
    }
  }

  if (appUrl) {
    const appOrigin = normalizeOrigin(appUrl);
    if (appOrigin && !corsAllowedOrigins.includes(appOrigin)) {
      corsAllowedOrigins.push(appOrigin);
    }
  }

  if (isVercelRuntime) {
    for (const host of [vercelProdUrl, vercelDeployUrl]) {
      if (!host) continue;
      const origin = normalizeOrigin(`https://${host}`);
      if (origin && !corsAllowedOrigins.includes(origin)) {
        corsAllowedOrigins.push(origin);
      }
    }
  }

  if (nodeEnv !== 'production' && corsAllowedOrigins.length === 0) {
    corsAllowedOrigins.push(`http://localhost:${port}`, `http://127.0.0.1:${port}`);
  }

  if (nodeEnv === 'production' && corsAllowedOrigins.length === 0) {
    issues.push('CORS_ALLOWED_ORIGINS (ou APP_URL válida) é obrigatória em NODE_ENV=production.');
  }

  const requireSupabase = parseBooleanFlag(rawEnv.REQUIRE_SUPABASE, false);
  const requireDatabase = parseBooleanFlag(rawEnv.REQUIRE_DATABASE, false);

  const rawSupabaseUrl = cleanEnvValue(
    rawEnv.SUPABASE_URL ||
      (isVercelRuntime ? rawEnv.VITE_SUPABASE_URL || rawEnv.NEXT_PUBLIC_SUPABASE_URL : '') ||
      ''
  );
  const supabaseUrl = normalizeSupabaseUrl(rawSupabaseUrl);
  const supabaseAnonKey = cleanEnvValue(
    rawEnv.SUPABASE_ANON_KEY ||
      rawEnv.SUPABASE_PUBLISHABLE_KEY ||
      (isVercelRuntime
        ? rawEnv.VITE_SUPABASE_ANON_KEY ||
          rawEnv.VITE_SUPABASE_PUBLISHABLE_KEY ||
          rawEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
          rawEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
        : '') ||
      ''
  );
  const supabaseServiceRoleKey = cleanEnvValue(rawEnv.SUPABASE_SERVICE_ROLE_KEY || '');

  if (supabaseUrl && !isValidHttpUrl(supabaseUrl)) {
    issues.push('SUPABASE_URL deve ser uma URL HTTP/HTTPS válida.');
  }

  if (requireSupabase) {
    if (!supabaseUrl) {
      issues.push('SUPABASE_URL é obrigatória quando REQUIRE_SUPABASE=true.');
    }
    if (!supabaseServiceRoleKey) {
      issues.push('SUPABASE_SERVICE_ROLE_KEY é obrigatória quando REQUIRE_SUPABASE=true.');
    }
  }

  const databaseUrl = cleanEnvValue(
    rawEnv.DATABASE_URL ||
      (isVercelRuntime
        ? rawEnv.POSTGRES_URL || rawEnv.POSTGRES_PRISMA_URL || rawEnv.POSTGRES_URL_NON_POOLING
        : '') ||
      ''
  );
  if (databaseUrl && !isValidPostgresUrl(databaseUrl)) {
    issues.push('DATABASE_URL deve ser uma URI PostgreSQL válida (postgres:// ou postgresql://).');
  }
  if (requireDatabase && !databaseUrl) {
    issues.push('DATABASE_URL é obrigatória quando REQUIRE_DATABASE=true.');
  }

  const isLocalPostgresHost =
    databaseUrl.includes('://localhost') ||
    databaseUrl.includes('@localhost') ||
    databaseUrl.includes('@127.0.0.1');
  const databaseSsl = parseBooleanFlag(rawEnv.DATABASE_SSL, !isLocalPostgresHost);
  const databaseSslRejectUnauthorized = parseBooleanFlag(
    rawEnv.DATABASE_SSL_REJECT_UNAUTHORIZED,
    false
  );
  const databasePoolMax = parsePositiveInt(
    rawEnv.DATABASE_POOL_MAX,
    10,
    1,
    100,
    'DATABASE_POOL_MAX',
    issues
  );
  const databaseStatementTimeoutMs = parsePositiveInt(
    rawEnv.DATABASE_STATEMENT_TIMEOUT_MS,
    10000,
    1000,
    120000,
    'DATABASE_STATEMENT_TIMEOUT_MS',
    issues
  );

  const vapidPublicKey = cleanEnvValue(rawEnv.VAPID_PUBLIC_KEY || '');
  const vapidPrivateKey = cleanEnvValue(rawEnv.VAPID_PRIVATE_KEY || '');
  const defaultVapidSubject = ownerEmail ? `mailto:${ownerEmail}` : `mailto:contato@${appRootDomain}`;
  const vapidSubject = cleanEnvValue(rawEnv.VAPID_SUBJECT || defaultVapidSubject);

  if ((vapidPublicKey && !vapidPrivateKey) || (!vapidPublicKey && vapidPrivateKey)) {
    issues.push(
      'VAPID_PUBLIC_KEY e VAPID_PRIVATE_KEY devem ser informadas em conjunto para habilitar Web Push.'
    );
  }
  if (
    vapidSubject &&
    !vapidSubject.startsWith('mailto:') &&
    !isValidHttpUrl(vapidSubject)
  ) {
    issues.push('VAPID_SUBJECT deve ser um endereço mailto: ou URL HTTPS válida.');
  }

  if (issues.length > 0) {
    throw new EnvValidationError(issues);
  }

  return {
    nodeEnv,
    isDevelopment: nodeEnv === 'development',
    isTest: nodeEnv === 'test',
    isProduction: nodeEnv === 'production',
    port,
    appUrl: appUrl || `http://localhost:${port}`,
    appRootDomain,
    appBrandName,
    storeId,
    storeSlug,
    storeName,
    storeWhatsapp,
    ownerEmail,
    corsAllowedOrigins,
    bodyLimit,
    logLevel,
    requireSupabase,
    requireDatabase,
    supabaseUrl,
    supabaseAnonKey,
    supabaseServiceRoleKey,
    isSupabaseAdminConfigured: Boolean(supabaseUrl && supabaseServiceRoleKey),
    databaseUrl,
    databaseSsl,
    databaseSslRejectUnauthorized,
    databasePoolMax,
    databaseStatementTimeoutMs,
    isPostgresConfigured: Boolean(databaseUrl),
    vapidPublicKey,
    vapidPrivateKey,
    vapidSubject,
    isWebPushConfigured: Boolean(vapidPublicKey && vapidPrivateKey && vapidSubject),
  };
}

let cachedServerEnv: ServerEnvConfig | null = null;

export function getServerEnv(options?: { forceReload?: boolean }): ServerEnvConfig {
  loadEnvFiles();
  if (!cachedServerEnv || options?.forceReload) {
    cachedServerEnv = validateServerEnv(process.env);
  }
  return cachedServerEnv;
}

export function resetServerEnvCache(): void {
  cachedServerEnv = null;
}
