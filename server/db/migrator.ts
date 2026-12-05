import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { MigrationSummary } from '../../packages/shared-types/env.ts';
import { getServerEnv, type ServerEnvConfig } from '../config/env.ts';
import { requirePostgresPool } from './postgres.ts';

const MIGRATION_FILE_REGEX = /^(\d{4,})_([a-z0-9_]+)\.sql$/;
const MIGRATION_LOCK_KEY = 927461523; // Chave fixa de advisory lock para evitar concorrência

const DESTRUCTIVE_PATTERNS: ReadonlyArray<{ label: string; regex: RegExp }> = [
  { label: 'DROP TABLE', regex: /\bDROP\s+TABLE\b/i },
  { label: 'DROP SCHEMA', regex: /\bDROP\s+SCHEMA\b/i },
  { label: 'DROP DATABASE', regex: /\bDROP\s+DATABASE\b/i },
  { label: 'TRUNCATE', regex: /\bTRUNCATE\b/i },
];

export interface DiscoveredMigration {
  version: string;
  name: string;
  filename: string;
  fullPath: string;
  sql: string;
  checksum: string;
}

export interface AppliedMigrationRecord {
  version: string;
  name: string;
  checksum: string;
  applied_at: string;
}

export interface MigrationStatusReport {
  discovered: DiscoveredMigration[];
  applied: AppliedMigrationRecord[];
  pending: DiscoveredMigration[];
  checksumMismatches: Array<{ version: string; expected: string; actual: string }>;
  databaseConnected: boolean;
}

export function getDefaultMigrationsDir(cwd: string = process.cwd()): string {
  return path.resolve(cwd, 'supabase', 'migrations');
}

export function computeSqlChecksum(sql: string): string {
  const normalized = sql.replace(/\r\n/g, '\n').trim();
  return crypto.createHash('sha256').update(normalized, 'utf8').digest('hex');
}

function stripSqlComments(sql: string): string {
  return sql.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/--[^\n]*/g, ' ');
}

export function assertNonDestructiveSql(sql: string, filename: string): void {
  const executableSql = stripSqlComments(sql);
  for (const rule of DESTRUCTIVE_PATTERNS) {
    if (rule.regex.test(executableSql)) {
      throw new Error(
        `Migration "${filename}" bloqueada: comando destrutivo "${rule.label}" não é permitido.`
      );
    }
  }
}

export function discoverMigrations(
  migrationsDir: string = getDefaultMigrationsDir()
): DiscoveredMigration[] {
  if (!fs.existsSync(migrationsDir)) {
    return [];
  }

  const entries = fs
    .readdirSync(migrationsDir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.sql'))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b));

  const seenVersions = new Set<string>();
  const migrations: DiscoveredMigration[] = [];

  for (const filename of entries) {
    const match = MIGRATION_FILE_REGEX.exec(filename);
    if (!match) {
      throw new Error(
        `Nome de migration inválido: "${filename}". Use o padrão NNNN_descricao_em_snake_case.sql.`
      );
    }

    const [, version, name] = match;
    if (seenVersions.has(version)) {
      throw new Error(`Versão de migration duplicada: "${version}".`);
    }
    seenVersions.add(version);

    const fullPath = path.join(migrationsDir, filename);
    const sql = fs.readFileSync(fullPath, 'utf8');
    assertNonDestructiveSql(sql, filename);

    migrations.push({
      version,
      name,
      filename,
      fullPath,
      sql,
      checksum: computeSqlChecksum(sql),
    });
  }

  return migrations;
}

export async function getMigrationStatus(options?: {
  env?: ServerEnvConfig;
  migrationsDir?: string;
}): Promise<MigrationStatusReport> {
  const env = options?.env ?? getServerEnv();
  const discovered = discoverMigrations(options?.migrationsDir);

  if (!env.isPostgresConfigured) {
    return {
      discovered,
      applied: [],
      pending: discovered,
      checksumMismatches: [],
      databaseConnected: false,
    };
  }

  const pool = requirePostgresPool(env);
  const tableCheck = await pool.query<{ exists: boolean }>(
    `SELECT EXISTS (
      SELECT 1 FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = 'schema_migrations'
    ) AS exists`
  );

  let applied: AppliedMigrationRecord[] = [];
  if (tableCheck.rows[0]?.exists) {
    const rowsResult = await pool.query<AppliedMigrationRecord>(
      `SELECT version, name, checksum, applied_at::text AS applied_at
       FROM public.schema_migrations
       ORDER BY version ASC`
    );
    applied = rowsResult.rows;
  }

  const appliedMap = new Map(applied.map((row) => [row.version, row]));
  const pending: DiscoveredMigration[] = [];
  const checksumMismatches: Array<{ version: string; expected: string; actual: string }> = [];

  for (const migration of discovered) {
    const existing = appliedMap.get(migration.version);
    if (!existing) {
      pending.push(migration);
    } else if (existing.checksum !== migration.checksum) {
      checksumMismatches.push({
        version: migration.version,
        expected: existing.checksum,
        actual: migration.checksum,
      });
    }
  }

  return {
    discovered,
    applied,
    pending,
    checksumMismatches,
    databaseConnected: true,
  };
}

export function toMigrationSummary(report: MigrationStatusReport): MigrationSummary {
  return {
    totalDiscovered: report.discovered.length,
    appliedCount: report.applied.length,
    pendingCount: report.pending.length,
    pendingVersions: report.pending.map((m) => m.version),
  };
}

export async function runPendingMigrations(options?: {
  env?: ServerEnvConfig;
  migrationsDir?: string;
}): Promise<{
  appliedNow: string[];
  alreadyAppliedCount: number;
  totalDiscovered: number;
}> {
  const env = options?.env ?? getServerEnv();
  const discovered = discoverMigrations(options?.migrationsDir);
  const pool = requirePostgresPool(env);
  const client = await pool.connect();

  const appliedNow: string[] = [];

  try {
    await client.query('SELECT pg_advisory_lock($1)', [MIGRATION_LOCK_KEY]);

    await client.query(`
      CREATE TABLE IF NOT EXISTS public.schema_migrations (
        version TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        checksum TEXT NOT NULL,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
      ALTER TABLE public.schema_migrations ENABLE ROW LEVEL SECURITY;
    `);

    const existingResult = await client.query<AppliedMigrationRecord>(
      `SELECT version, name, checksum, applied_at::text AS applied_at
       FROM public.schema_migrations
       ORDER BY version ASC`
    );
    const appliedMap = new Map(existingResult.rows.map((r) => [r.version, r]));

    for (const migration of discovered) {
      const existing = appliedMap.get(migration.version);
      if (existing) {
        if (existing.checksum !== migration.checksum) {
          throw new Error(
            `Integridade violada: a migration "${migration.filename}" já foi aplicada com outro checksum.`
          );
        }
        continue;
      }

      await client.query('BEGIN');
      try {
        await client.query(migration.sql);
        await client.query(
          `INSERT INTO public.schema_migrations (version, name, checksum)
           VALUES ($1, $2, $3)`,
          [migration.version, migration.name, migration.checksum]
        );
        await client.query('COMMIT');
        appliedNow.push(migration.filename);
      } catch (err) {
        await client.query('ROLLBACK').catch(() => undefined);
        throw new Error(
          `Erro ao aplicar migration "${migration.filename}": ${
            err instanceof Error ? err.message : String(err)
          }`
        );
      }
    }

    return {
      appliedNow,
      alreadyAppliedCount: existingResult.rows.length,
      totalDiscovered: discovered.length,
    };
  } finally {
    await client.query('SELECT pg_advisory_unlock($1)', [MIGRATION_LOCK_KEY]).catch(() => undefined);
    client.release();
  }
}
