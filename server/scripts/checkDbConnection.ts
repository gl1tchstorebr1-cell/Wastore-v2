import { getServerEnv } from '../config/env.ts';
import { closePostgresPool } from '../db/postgres.ts';
import { HealthService } from '../modules/health/health.service.ts';

async function main(): Promise<void> {
  const env = getServerEnv();
  const healthService = new HealthService(env);

  try {
    const report = await healthService.checkDatabaseConnectivity();
    console.log(JSON.stringify(report, null, 2));

    if (report.status === 'degraded') {
      process.exitCode = 1;
      return;
    }

    if (env.requireDatabase && report.postgres.status !== 'connected') {
      process.exitCode = 1;
      return;
    }

    if (
      env.requireSupabase &&
      (report.supabaseAuth.status !== 'connected' || report.supabaseStorage.status !== 'connected')
    ) {
      process.exitCode = 1;
    }
  } finally {
    await closePostgresPool().catch(() => undefined);
  }
}

main().catch((error) => {
  console.error('Erro ao validar conexão:', error instanceof Error ? error.message : error);
  process.exit(1);
});
