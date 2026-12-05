import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { ServiceProbeResult } from '../../packages/shared-types/env.ts';
import { getServerEnv, type ServerEnvConfig } from '../config/env.ts';

let cachedAdminClient: SupabaseClient | null | undefined;
let cachedPublicClient: SupabaseClient | null | undefined;

/**
 * Cliente administrativo Supabase estritamente server-side (usa SUPABASE_SERVICE_ROLE_KEY).
 * Nunca importar este arquivo em módulos do frontend (`src/`, `views/`, `components/`).
 */
export function getSupabaseAdminClient(envOverride?: ServerEnvConfig): SupabaseClient | null {
  if (!envOverride && cachedAdminClient !== undefined) {
    return cachedAdminClient;
  }

  const env = envOverride ?? getServerEnv();
  if (!env.isSupabaseAdminConfigured) {
    if (!envOverride) cachedAdminClient = null;
    return null;
  }

  const client = createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      headers: {
        'x-client-info': 'zapstore-server-admin',
      },
    },
  });

  if (!envOverride) cachedAdminClient = client;
  return client;
}

/**
 * Cliente Supabase server-side com chave pública (`SUPABASE_ANON_KEY` / `SUPABASE_PUBLISHABLE_KEY`)
 * para operações que devem respeitar o contexto de usuário e RLS.
 */
export function getSupabasePublicServerClient(
  envOverride?: ServerEnvConfig
): SupabaseClient | null {
  if (!envOverride && cachedPublicClient !== undefined) {
    return cachedPublicClient;
  }

  const env = envOverride ?? getServerEnv();
  if (!env.supabaseUrl || !env.supabaseAnonKey) {
    if (!envOverride) cachedPublicClient = null;
    return null;
  }

  const client = createClient(env.supabaseUrl, env.supabaseAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      headers: {
        'x-client-info': 'zapstore-server-public',
      },
    },
  });

  if (!envOverride) cachedPublicClient = client;
  return client;
}

export async function checkSupabaseAuthConnection(
  envOverride?: ServerEnvConfig
): Promise<ServiceProbeResult> {
  const env = envOverride ?? getServerEnv();
  const admin = getSupabaseAdminClient(env);

  if (admin) {
    const startedAt = Date.now();
    try {
      const { error } = await admin.auth.admin.listUsers({ page: 1, perPage: 1 });
      const latencyMs = Date.now() - startedAt;

      if (error) {
        return {
          status: 'error',
          latencyMs,
          message: env.isProduction
            ? 'Falha na comunicação com o Supabase Auth.'
            : `Falha no Supabase Auth: ${error.message}`,
        };
      }

      return {
        status: 'connected',
        latencyMs,
        message: 'Supabase Auth (admin) validado com sucesso no servidor.',
      };
    } catch (error) {
      const latencyMs = Date.now() - startedAt;
      return {
        status: 'error',
        latencyMs,
        message: env.isProduction
          ? 'Não foi possível alcançar o Supabase Auth.'
          : `Erro de rede no Supabase Auth: ${error instanceof Error ? error.message : 'desconhecido'}`,
      };
    }
  }

  if (env.supabaseUrl && env.supabaseAnonKey) {
    const startedAt = Date.now();
    try {
      const endpoint = `${env.supabaseUrl.replace(/\/$/, '')}/auth/v1/health`;
      const res = await fetch(endpoint, {
        headers: { apikey: env.supabaseAnonKey },
      });
      const latencyMs = Date.now() - startedAt;

      if (!res.ok) {
        return {
          status: 'error',
          latencyMs,
          message: env.isProduction
            ? 'Falha ao consultar saúde pública do Supabase Auth.'
            : `Supabase Auth respondeu HTTP ${res.status}.`,
        };
      }

      return {
        status: 'connected',
        latencyMs,
        message:
          'Supabase Auth acessível com chave pública (configure SUPABASE_SERVICE_ROLE_KEY para operações admin).',
        ...(env.isProduction ? {} : { details: { mode: 'public_key' } }),
      };
    } catch (error) {
      const latencyMs = Date.now() - startedAt;
      return {
        status: 'error',
        latencyMs,
        message: env.isProduction
          ? 'Não foi possível alcançar o Supabase Auth.'
          : `Erro de rede no Supabase Auth: ${error instanceof Error ? error.message : 'desconhecido'}`,
      };
    }
  }

  return {
    status: 'not_configured',
    message: 'SUPABASE_URL e/ou chaves do Supabase não configuradas no servidor.',
  };
}

export async function checkSupabaseStorageConnection(
  envOverride?: ServerEnvConfig
): Promise<ServiceProbeResult> {
  const env = envOverride ?? getServerEnv();
  const admin = getSupabaseAdminClient(env);

  if (!admin) {
    if (env.supabaseUrl && env.supabaseAnonKey) {
      return {
        status: 'not_configured',
        message:
          'SUPABASE_SERVICE_ROLE_KEY não configurada no servidor (necessária para listar buckets do Storage no backend).',
      };
    }
    return {
      status: 'not_configured',
      message: 'SUPABASE_URL e/ou SUPABASE_SERVICE_ROLE_KEY não configuradas no servidor.',
    };
  }

  const startedAt = Date.now();
  try {
    const { data, error } = await admin.storage.listBuckets();
    const latencyMs = Date.now() - startedAt;

    if (error) {
      return {
        status: 'error',
        latencyMs,
        message: env.isProduction
          ? 'Falha na comunicação com o Supabase Storage.'
          : `Falha no Supabase Storage: ${error.message}`,
      };
    }

    const bucketNames = (data ?? []).map((b) => b.name);
    return {
      status: 'connected',
      latencyMs,
      message: 'Supabase Storage validado com sucesso no servidor.',
      ...(env.isProduction
        ? {}
        : {
            details: {
              bucketsCount: bucketNames.length,
              hasStoreAssetsBucket: bucketNames.includes('store-assets'),
            },
          }),
    };
  } catch (error) {
    const latencyMs = Date.now() - startedAt;
    return {
      status: 'error',
      latencyMs,
      message: env.isProduction
        ? 'Não foi possível alcançar o Supabase Storage.'
        : `Erro de rede no Supabase Storage: ${error instanceof Error ? error.message : 'desconhecido'}`,
    };
  }
}

export function resetSupabaseServerClientsCache(): void {
  cachedAdminClient = undefined;
  cachedPublicClient = undefined;
}
