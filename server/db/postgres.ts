import pg, { type Pool, type PoolClient, type QueryResult, type QueryResultRow } from 'pg';
import type { ServiceProbeResult } from '../../packages/shared-types/env.ts';
import { getServerEnv, type ServerEnvConfig } from '../config/env.ts';

const { Pool: PgPool } = pg;

let poolInstance: Pool | null = null;

export function getPostgresPool(envOverride?: ServerEnvConfig): Pool | null {
  const env = envOverride ?? getServerEnv();
  if (!env.isPostgresConfigured) {
    return null;
  }

  if (poolInstance) {
    return poolInstance;
  }

  poolInstance = new PgPool({
    connectionString: env.databaseUrl,
    max: env.databasePoolMax,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
    statement_timeout: env.databaseStatementTimeoutMs,
    ssl: env.databaseSsl
      ? { rejectUnauthorized: env.databaseSslRejectUnauthorized }
      : false,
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
    return {
      status: 'error',
      latencyMs,
      message:
        env.isProduction
          ? 'Não foi possível conectar ao banco PostgreSQL.'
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
