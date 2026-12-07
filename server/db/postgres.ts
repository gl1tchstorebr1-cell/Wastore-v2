import pg, { type Pool, type PoolClient, type QueryResult, type QueryResultRow } from 'pg';
import type { ServiceProbeResult } from '../../packages/shared-types/env.ts';
import { getServerEnv, type ServerEnvConfig } from '../config/env.ts';

const { Pool: PgPool } = pg;

let poolInstance: Pool | null = null;

function sanitizePostgresConnectionString(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    // Remove sslmode/uselibpqcompat para que nossa configuração explícita de `ssl` não seja
    // sobrescrita pelo pg-connection-string (pg v8 trata sslmode=require como verify-full).
    parsed.searchParams.delete('sslmode');
    parsed.searchParams.delete('uselibpqcompat');
    parsed.searchParams.delete('sslrootcert');
    parsed.searchParams.delete('sslcert');
    parsed.searchParams.delete('sslkey');
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

function isSupabasePoolerUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return (
      parsed.hostname.endsWith('.pooler.supabase.com') ||
      parsed.port === '6543'
    );
  } catch {
    return false;
  }
}

export function getPostgresPool(envOverride?: ServerEnvConfig): Pool | null {
  const env = envOverride ?? getServerEnv();
  if (!env.isPostgresConfigured) {
    return null;
  }

  if (poolInstance) {
    return poolInstance;
  }

  const isVercel = process.env.VERCEL === '1' || process.env.VERCEL === 'true';
  const usePoolerSafeMode = isVercel || isSupabasePoolerUrl(env.databaseUrl);
  const connectionString = sanitizePostgresConnectionString(env.databaseUrl);

  poolInstance = new PgPool({
    connectionString,
    max: isVercel ? Math.min(env.databasePoolMax, 3) : env.databasePoolMax,
    idleTimeoutMillis: isVercel ? 10000 : 30000,
    connectionTimeoutMillis: 8000,
    query_timeout: env.databaseStatementTimeoutMs,
    ...(usePoolerSafeMode ? {} : { statement_timeout: env.databaseStatementTimeoutMs }),
    ssl: env.databaseSsl
      ? { rejectUnauthorized: env.databaseSslRejectUnauthorized }
      : false,
  });

  // Evita crash por erro não tratado em conexões ociosas encerradas pelo Supabase/PgBouncer
  poolInstance.on('error', () => {
    // Erros de conexão serão tratados individualmente por requisição no middleware
  });

  return poolInstance;
}

export function requirePostgresPool(envOverride?: ServerEnvConfig): Pool {
  const pool = getPostgresPool(envOverride);
  if (!pool) {
    throw new Error(
      'PostgreSQL não configurado. Defina a variável DATABASE_URL no ambiente do servidor.'
    );
  }
  return pool;
}

export async function queryPostgres<T extends QueryResultRow = QueryResultRow>(
  sql: string,
  params: readonly unknown[] = [],
  envOverride?: ServerEnvConfig
): Promise<QueryResult<T>> {
  const pool = requirePostgresPool(envOverride);
  return pool.query<T>(sql, [...params]);
}

export async function withPostgresTransaction<T>(
  callback: (client: PoolClient) => Promise<T>,
  envOverride?: ServerEnvConfig
): Promise<T> {
  const pool = requirePostgresPool(envOverride);
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

export async function checkPostgresConnection(
  envOverride?: ServerEnvConfig
): Promise<ServiceProbeResult> {
  const env = envOverride ?? getServerEnv();
  if (!env.isPostgresConfigured) {
    return {
      status: 'not_configured',
      message: 'DATABASE_URL não configurada no ambiente do servidor.',
    };
  }

  const startedAt = Date.now();
  try {
    const pool = requirePostgresPool(env);
    const result = await pool.query<{
      database_name: string;
      server_time: string;
    }>('SELECT current_database() AS database_name, now()::text AS server_time');
    const latencyMs = Date.now() - startedAt;
    const row = result.rows[0];

    return {
      status: 'connected',
      latencyMs,
      message: 'Conexão PostgreSQL validada com sucesso.',
      ...(env.isProduction
        ? {}
        : {
            details: {
              databaseName: row?.database_name,
              serverTime: row?.server_time,
              sslEnabled: env.databaseSsl,
            },
          }),
    };
  } catch (error) {
    const latencyMs = Date.now() - startedAt;
    const pgErr = error as { code?: string; message?: string };
    const safeCode = typeof pgErr?.code === 'string' ? pgErr.code : undefined;
    return {
      status: 'error',
      latencyMs,
      message: env.isProduction
        ? safeCode
          ? `Não foi possível conectar ao banco PostgreSQL (código: ${safeCode}).`
          : 'Não foi possível conectar ao banco PostgreSQL.'
        : `Falha ao conectar ao PostgreSQL: ${error instanceof Error ? error.message : 'erro desconhecido'}`,
    };
  }
}

export async function closePostgresPool(): Promise<void> {
  if (!poolInstance) return;
  const current = poolInstance;
  poolInstance = null;
  await current.end();
}
