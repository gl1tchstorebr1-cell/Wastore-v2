import type { Pool, PoolClient, QueryResult, QueryResultRow } from 'pg';
import type { ServerEnvConfig } from '../config/env.ts';
import { getServerEnv } from '../config/env.ts';
import { requirePostgresPool } from '../db/postgres.ts';
import { getSupabasePublicServerClient } from '../integrations/supabaseAdmin.ts';
import { HttpError } from '../middleware/errorHandler.ts';

export interface SqlQueryable {
  query<R extends QueryResultRow = QueryResultRow>(
    text: string,
    values?: unknown[]
  ): Promise<QueryResult<R>>;
}

export interface VerifiedAuthUser {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
}

export type AccessTokenVerifier = (
  accessToken: string,
  env: ServerEnvConfig
) => Promise<VerifiedAuthUser | null>;

export interface AuthServiceOptions {
  env?: ServerEnvConfig;
  db?: SqlQueryable;
  tokenVerifier?: AccessTokenVerifier;
}

export function extractBearerToken(authorizationHeader: string | undefined): string | null {
  if (!authorizationHeader) return null;
  const trimmed = authorizationHeader.trim();
  if (!trimmed.toLowerCase().startsWith('bearer ')) return null;
  const token = trimmed.slice(7).trim();
  return token.length > 0 ? token : null;
}

/**
 * Valida o JWT oficial do Supabase Auth diretamente contra o servidor Auth do Supabase.
 * Nunca confia em claims não verificadas nem em user_id/role enviados pelo navegador.
 */
export async function verifySupabaseAccessToken(
  accessToken: string,
  envOverride?: ServerEnvConfig
): Promise<VerifiedAuthUser | null> {
  const env = envOverride ?? getServerEnv();
  const publicClient = getSupabasePublicServerClient(env);

  if (!publicClient) {
    throw new HttpError(
      503,
      'AUTH_PROVIDER_UNAVAILABLE',
      'Supabase Auth não está configurado no servidor.'
    );
  }

  const { data, error } = await publicClient.auth.getUser(accessToken);
  if (error || !data.user) {
    return null;
  }

  const meta = (data.user.user_metadata ?? {}) as Record<string, unknown>;
  const rawName =
    (typeof meta.full_name === 'string' && meta.full_name.trim()) ||
    (typeof meta.name === 'string' && meta.name.trim()) ||
    (data.user.email ? data.user.email.split('@')[0] : 'Usuário');
  const safeName = rawName.length >= 2 ? rawName.slice(0, 120) : 'Usuário';
  const rawPhone =
    (typeof meta.phone === 'string' && meta.phone.trim()) ||
    (typeof data.user.phone === 'string' && data.user.phone.trim()) ||
    null;

  return {
    id: data.user.id,
    email: data.user.email ?? '',
    fullName: safeName,
    phone: rawPhone,
  };
}

/**
 * Serviço dedicado exclusivamente à AUTENTICAÇÃO (identidade e sessão oficial Supabase Auth).
 */
export function createAuthService(options: AuthServiceOptions = {}) {
  const getEnv = () => options.env ?? getServerEnv();
  const getDb = (): SqlQueryable => options.db ?? (requirePostgresPool(getEnv()) as Pool | PoolClient);

  const verifyToken = async (accessToken: string): Promise<VerifiedAuthUser> => {
    const env = getEnv();
    const verifier =
      env.isTest && options.tokenVerifier ? options.tokenVerifier : verifySupabaseAccessToken;

    const verified = await verifier(accessToken, env);
    if (!verified || !verified.id) {
      throw new HttpError(
        401,
        'UNAUTHORIZED',
        'Sessão inválida ou expirada. Faça login novamente.'
      );
    }

    return verified;
  };

  /**
   * Garante a existência do perfil estendido em public.profiles sem tocar em papéis globais.
   */
  const ensureUserProfile = async (
    user: VerifiedAuthUser
  ): Promise<{ id: string; full_name: string; phone: string | null }> => {
    const db = getDb();
    const existing = await db.query<{ id: string; full_name: string; phone: string | null }>(
      `SELECT id, full_name, phone
       FROM public.profiles
       WHERE id = $1`,
      [user.id]
    );

    if (existing.rows[0]) {
      return existing.rows[0];
    }

    const safePhone =
      user.phone && /^[0-9+\-\s()]{8,25}$/.test(user.phone) ? user.phone : null;

    const inserted = await db.query<{ id: string; full_name: string; phone: string | null }>(
      `INSERT INTO public.profiles (id, full_name, phone)
       VALUES ($1, $2, $3)
       ON CONFLICT (id) DO UPDATE SET full_name = public.profiles.full_name
       RETURNING id, full_name, phone`,
      [user.id, user.fullName, safePhone]
    );

    return inserted.rows[0];
  };

  /**
   * Atualiza apenas campos seguros do próprio perfil (full_name, phone).
   * Ignora/bloqueia qualquer tentativa de injeção de role ou id.
   */
  const updateOwnProfile = async (
    actorUserId: string,
    payload: Record<string, unknown>
  ): Promise<{ id: string; full_name: string; phone: string | null }> => {
    if ('platform_role' in payload || 'role' in payload || 'is_platform_owner' in payload) {
      throw new HttpError(
        403,
        'PRIVILEGE_ESCALATION_BLOCKED',
        'Não é permitido alterar papéis ou permissões pelo perfil.'
      );
    }

    const fullName = typeof payload.full_name === 'string' ? payload.full_name.trim() : '';
    const phone =
      payload.phone === null || payload.phone === undefined || payload.phone === ''
        ? null
        : typeof payload.phone === 'string'
          ? payload.phone.trim()
          : null;

    if (fullName.length < 2 || fullName.length > 120) {
      throw new HttpError(400, 'VALIDATION_ERROR', 'O nome deve ter entre 2 e 120 caracteres.');
    }

    if (phone !== null && !/^[0-9+\-\s()]{8,25}$/.test(phone)) {
      throw new HttpError(400, 'VALIDATION_ERROR', 'Telefone inválido.');
    }

    const db = getDb();
    const updated = await db.query<{ id: string; full_name: string; phone: string | null }>(
      `UPDATE public.profiles
       SET full_name = $2,
           phone = $3
       WHERE id = $1
       RETURNING id, full_name, phone`,
      [actorUserId, fullName, phone]
    );

    if (!updated.rows[0]) {
      throw new HttpError(404, 'PROFILE_NOT_FOUND', 'Perfil não encontrado.');
    }

    return updated.rows[0];
  };

  return {
    verifyToken,
    ensureUserProfile,
    updateOwnProfile,
  };
}

export type AuthService = ReturnType<typeof createAuthService>;
