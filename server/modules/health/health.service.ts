import type { DatabaseHealthData, HealthCheckData } from '../../../packages/shared-types/env.ts';
import type { ServerEnvConfig } from '../../config/env.ts';
import { getMigrationStatus, toMigrationSummary } from '../../db/migrator.ts';
import { checkPostgresConnection } from '../../db/postgres.ts';
import {
  checkSupabaseAuthConnection,
  checkSupabaseStorageConnection,
} from '../../integrations/supabaseAdmin.ts';

const SERVICE_VERSION = '0.1.0-beta';

export class HealthService {
  private readonly env: ServerEnvConfig;
  private readonly startedAtMs: number;

  constructor(env: ServerEnvConfig, startedAtMs: number = Date.now()) {
    this.env = env;
    this.startedAtMs = startedAtMs;
  }

  getStatus(): HealthCheckData {
    return {
      status: 'ok',
      service: 'zapstore-api',
      version: SERVICE_VERSION,
      environment: this.env.nodeEnv,
      persistenceMode:
        this.env.isSupabaseAdminConfigured || this.env.isPostgresConfigured
          ? 'supabase'
          : 'local',
      uptimeSeconds: Math.max(0, Math.floor((Date.now() - this.startedAtMs) / 1000)),
      timestamp: new Date().toISOString(),
      checks: {
        envValidated: true,
        supabaseConfigured: this.env.isSupabaseAdminConfigured,
        postgresConfigured: this.env.isPostgresConfigured,
      },
    };
  }

  async checkDatabaseConnectivity(): Promise<DatabaseHealthData> {
    const [postgres, supabaseAuth, supabaseStorage] = await Promise.all([
      checkPostgresConnection(this.env),
      checkSupabaseAuthConnection(this.env),
      checkSupabaseStorageConnection(this.env),
    ]);

    const migrationReport = await getMigrationStatus({ env: this.env }).catch(() => ({
      discovered: [],
      applied: [],
      pending: [],
      checksumMismatches: [],
      databaseConnected: false,
    }));

    const statuses = [postgres.status, supabaseAuth.status, supabaseStorage.status];
    const hasError = statuses.includes('error') || migrationReport.checksumMismatches.length > 0;
    const allNotConfigured = statuses.every((s) => s === 'not_configured');

    let status: DatabaseHealthData['status'] = 'ok';
    if (hasError) {
      status = 'degraded';
    } else if (allNotConfigured) {
      status = 'not_configured';
    }

    return {
      status,
      environment: this.env.nodeEnv,
      timestamp: new Date().toISOString(),
      postgres,
      supabaseAuth,
      supabaseStorage,
      migrations: toMigrationSummary(migrationReport),
    };
  }
}
