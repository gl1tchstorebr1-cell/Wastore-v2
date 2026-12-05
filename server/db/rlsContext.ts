import crypto from 'node:crypto';
import type { Pool, PoolClient } from 'pg';
import type { ServerEnvConfig } from '../config/env.ts';
import { getServerEnv } from '../config/env.ts';
import { requirePostgresPool } from './postgres.ts';
import type { SqlQueryable } from '../services/authService.ts';

function isPool(db: SqlQueryable): db is Pool {
  return (
    typeof (db as Pool).connect === 'function' &&
    typeof (db as PoolClient).release !== 'function'
  );
}

/**
 * Executa uma operação SQL sob o contexto REAL de Row Level Security (RLS) do PostgreSQL
 * como `authenticated` com o `sub` do usuário autenticado pelo Supabase Auth.
 *
 * - Quando recebe um `Pool`: abre uma transação dedicada (`BEGIN` ... `COMMIT`/`ROLLBACK`).
 * - Quando recebe um `PoolClient` já em transação (ex.: suíte de testes): utiliza `SAVEPOINT`
 *   e restaura a role anterior ao final sem interferir na transação externa.
 */
export async function withAuthenticatedRlsScope<T>(
  options: {
    actorUserId: string;
    db?: SqlQueryable;
    env?: ServerEnvConfig;
  },
  fn: (scopedClient: SqlQueryable) => Promise<T>
): Promise<T> {
  const db = options.db ?? requirePostgresPool(options.env ?? getServerEnv());

  if (isPool(db)) {
    const client: PoolClient = await db.connect();
    try {
      await client.query('BEGIN');
      await client.query(`SET LOCAL ROLE authenticated`);
      await client.query(`SELECT set_config('request.jwt.claim.role', 'authenticated', true)`);
      await client.query(`SELECT set_config('request.jwt.claim.sub', $1, true)`, [
        options.actorUserId,
      ]);

      const result = await fn(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  }

  // PoolClient já conectado (ex.: dentro de transação controlada em testes)
  const spName = `sp_rls_${crypto.randomBytes(6).toString('hex')}`;
  await db.query(`SAVEPOINT ${spName}`);
  try {
    await db.query(`SET LOCAL ROLE authenticated`);
    await db.query(`SELECT set_config('request.jwt.claim.role', 'authenticated', true)`);
    await db.query(`SELECT set_config('request.jwt.claim.sub', $1, true)`, [options.actorUserId]);

    const result = await fn(db);
    // Restaura a role da sessão externa sem descartar alterações válidas
    await db.query(`RESET ROLE`);
    await db.query(`SELECT set_config('request.jwt.claim.role', '', true)`);
    await db.query(`SELECT set_config('request.jwt.claim.sub', '', true)`);
    await db.query(`RELEASE SAVEPOINT ${spName}`);
    return result;
  } catch (error) {
    await db.query(`ROLLBACK TO SAVEPOINT ${spName}`).catch(() => undefined);
    await db.query(`RELEASE SAVEPOINT ${spName}`).catch(() => undefined);
    throw error;
  }
}
