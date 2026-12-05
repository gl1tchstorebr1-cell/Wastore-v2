import { getServerEnv } from '../config/env.ts';
import { getMigrationStatus, runPendingMigrations } from '../db/migrator.ts';
import { closePostgresPool } from '../db/postgres.ts';

async function main(): Promise<void> {
  const command = (process.argv[2] || 'status').trim().toLowerCase();
  const env = getServerEnv();

  try {
    if (command === 'status') {
      const report = await getMigrationStatus({ env });
      console.log(
        JSON.stringify(
          {
            command: 'db:status',
            environment: env.nodeEnv,
            databaseConnected: report.databaseConnected,
            totalDiscovered: report.discovered.length,
            applied: report.applied.map((m) => ({
              version: m.version,
              name: m.name,
              appliedAt: m.applied_at,
            })),
            pending: report.pending.map((m) => m.filename),
            checksumMismatches: report.checksumMismatches,
          },
          null,
          2
        )
      );
      if (report.checksumMismatches.length > 0) {
        process.exitCode = 1;
      }
      return;
    }

    if (command === 'up') {
      if (!env.isPostgresConfigured) {
        console.error(
          'DATABASE_URL não configurada. Defina DATABASE_URL no .env antes de rodar npm run db:migrate.'
        );
        process.exitCode = 1;
        return;
      }

      const result = await runPendingMigrations({ env });
      console.log(
        JSON.stringify(
          {
            command: 'db:migrate',
            environment: env.nodeEnv,
            ...result,
          },
          null,
          2
        )
      );
      return;
    }

    console.error(`Comando desconhecido "${command}". Use "status" ou "up".`);
    process.exitCode = 1;
  } finally {
    await closePostgresPool().catch(() => undefined);
  }
}

main().catch((error) => {
  console.error('Falha no runner de migrations:', error instanceof Error ? error.message : error);
  process.exit(1);
});
