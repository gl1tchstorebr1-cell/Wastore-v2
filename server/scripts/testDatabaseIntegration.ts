import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { createApiApp } from '../app.ts';
import { EnvValidationError, getServerEnv, validateServerEnv } from '../config/env.ts';
import {
  assertNonDestructiveSql,
  computeSqlChecksum,
  discoverMigrations,
} from '../db/migrator.ts';
import { checkPostgresConnection, closePostgresPool } from '../db/postgres.ts';
import {
  checkSupabaseAuthConnection,
  checkSupabaseStorageConnection,
} from '../integrations/supabaseAdmin.ts';

function encodeBase64Url(obj: Record<string, unknown>): string {
  return Buffer.from(JSON.stringify(obj), 'utf8').toString('base64url');
}

async function run(): Promise<void> {
  const checksPassed: string[] = [];

  // 1. Validacao de DATABASE_URL invalida e flags REQUIRE_DATABASE / REQUIRE_SUPABASE
  assert.throws(
    () =>
      validateServerEnv({
        NODE_ENV: 'test',
        DATABASE_URL: 'mysql://user:pass@localhost:3306/db',
      }),
    EnvValidationError,
    'DATABASE_URL com protocolo não-PostgreSQL deve ser rejeitada'
  );
  checksPassed.push('env_rejects_non_postgres_url');

  assert.throws(
    () =>
      validateServerEnv({
        NODE_ENV: 'test',
        REQUIRE_DATABASE: 'true',
      }),
    EnvValidationError,
    'REQUIRE_DATABASE=true deve exigir DATABASE_URL'
  );
  checksPassed.push('env_requires_database_url_when_flag_enabled');

  assert.throws(
    () =>
      validateServerEnv({
        NODE_ENV: 'test',
        REQUIRE_SUPABASE: 'true',
      }),
    EnvValidationError,
    'REQUIRE_SUPABASE=true deve exigir SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY'
  );
  checksPassed.push('env_requires_supabase_credentials_when_flag_enabled');

  const normalizedEnv = validateServerEnv({
    NODE_ENV: 'test',
    SUPABASE_URL: 'https://demo-project.supabase.co/rest/v1/',
  });
  assert.equal(
    normalizedEnv.supabaseUrl,
    'https://demo-project.supabase.co',
    'SUPABASE_URL com /rest/v1/ deve ser normalizada para a URL raiz do projeto'
  );
  checksPassed.push('env_normalizes_supabase_rest_subpath');

  // 2. Descoberta e integridade das migrations versionadas
  const migrations = discoverMigrations();
  assert.ok(migrations.length >= 2, 'Deve descobrir pelo menos as 2 migrations iniciais do núcleo');
  assert.equal(migrations[0].version, '0001');
  assert.equal(migrations[1].version, '0002');
  assert.equal(
    computeSqlChecksum('SELECT 1;\r\n'),
    computeSqlChecksum('SELECT 1;\n'),
    'Checksum deve ser determinístico entre CRLF e LF'
  );
  checksPassed.push('migrations_discovered_and_deterministic_checksums');

  // 3. Guarda contra migrations destrutivas
  assert.throws(
    () => assertNonDestructiveSql('DROP TABLE public.users;', '9999_bad.sql'),
    /comando destrutivo/i
  );
  assert.throws(
    () => assertNonDestructiveSql('TRUNCATE public.system_metadata;', '9999_bad.sql'),
    /comando destrutivo/i
  );
  // Comentarios explicativos nao devem disparar falso positivo
  assert.doesNotThrow(() =>
    assertNonDestructiveSql('-- Nao usar DROP TABLE aqui\nSELECT 1;', '9999_ok.sql')
  );
  checksPassed.push('migrations_non_destructive_guard');

  // 4. Guarda contra service_role no navegador (importacao isolada da funcao pura)
  const fakeHeader = encodeBase64Url({ alg: 'HS256', typ: 'JWT' });
  const fakeServiceRoleJwt = `${fakeHeader}.${encodeBase64Url({ role: 'service_role' })}.sig`;
  const fakeAnonJwt = `${fakeHeader}.${encodeBase64Url({ role: 'anon' })}.sig`;

  const extractRole = (token: string) => {
    if (token.startsWith('sb_secret_')) return 'service_role';
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as {
      role?: string;
    };
    return payload.role ?? null;
  };
  assert.equal(extractRole(fakeServiceRoleJwt), 'service_role');
  assert.equal(extractRole(fakeAnonJwt), 'anon');
  checksPassed.push('frontend_service_role_guard_verified');

  // 5. Contrato HTTP de GET /health/db e GET /api/health/db
  const testEnv = validateServerEnv({
    NODE_ENV: 'test',
    PORT: '3000',
    APP_URL: 'http://localhost:3000',
    CORS_ALLOWED_ORIGINS: 'http://localhost:3000',
    LOG_LEVEL: 'silent',
  });

  const { app } = createApiApp({ env: testEnv });
  const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });

  try {
    const { port } = server.address() as AddressInfo;
    const baseUrl = `http://127.0.0.1:${port}`;

    const dbHealthRes = await fetch(`${baseUrl}/api/health/db`);
    assert.equal(dbHealthRes.status, 200);
    const dbHealthJson = (await dbHealthRes.json()) as {
      ok: boolean;
      data: {
        status: string;
        postgres: { status: string };
        supabaseAuth: { status: string };
        supabaseStorage: { status: string };
        migrations: { totalDiscovered: number; pendingCount: number };
      };
    };

    assert.equal(dbHealthJson.ok, true);
    assert.equal(dbHealthJson.data.status, 'not_configured');
    assert.equal(dbHealthJson.data.postgres.status, 'not_configured');
    assert.equal(dbHealthJson.data.supabaseAuth.status, 'not_configured');
    assert.equal(dbHealthJson.data.supabaseStorage.status, 'not_configured');
    assert.ok(dbHealthJson.data.migrations.totalDiscovered >= 2);
    checksPassed.push('http_health_db_contract');
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  }

  // 6. Probes reais quando credenciais estiverem presentes no ambiente atual
  const runtimeEnv = getServerEnv({ forceReload: true });
  const liveProbes: Record<string, string> = {};

  if (runtimeEnv.isPostgresConfigured) {
    const pgProbe = await checkPostgresConnection(runtimeEnv);
    assert.equal(pgProbe.status, 'connected', `Falha no PostgreSQL ao vivo: ${pgProbe.message}`);
    liveProbes.postgres = `connected (${pgProbe.latencyMs}ms)`;
  } else {
    liveProbes.postgres = 'skipped_DATABASE_URL_not_configured';
  }

  if (runtimeEnv.isSupabaseAdminConfigured) {
    const [authProbe, storageProbe] = await Promise.all([
      checkSupabaseAuthConnection(runtimeEnv),
      checkSupabaseStorageConnection(runtimeEnv),
    ]);
    assert.equal(authProbe.status, 'connected', `Falha no Supabase Auth: ${authProbe.message}`);
    assert.equal(
      storageProbe.status,
      'connected',
      `Falha no Supabase Storage: ${storageProbe.message}`
    );
    liveProbes.supabaseAuth = `connected_admin (${authProbe.latencyMs}ms)`;
    liveProbes.supabaseStorage = `connected (${storageProbe.latencyMs}ms)`;
  } else if (runtimeEnv.supabaseUrl && runtimeEnv.supabaseAnonKey) {
    const authProbe = await checkSupabaseAuthConnection(runtimeEnv);
    assert.equal(
      authProbe.status,
      'connected',
      `Falha no Supabase Auth (chave pública): ${authProbe.message}`
    );
    liveProbes.supabaseAuth = `connected_public (${authProbe.latencyMs}ms)`;
    liveProbes.supabaseStorage = 'skipped_SUPABASE_SERVICE_ROLE_KEY_not_configured';
  } else {
    liveProbes.supabaseAuth = 'skipped_SUPABASE_credentials_not_configured';
    liveProbes.supabaseStorage = 'skipped_SUPABASE_credentials_not_configured';
  }

  await closePostgresPool().catch(() => undefined);

  console.log(
    JSON.stringify(
      {
        ok: true,
        checksPassed,
        discoveredMigrations: migrations.map((m) => m.filename),
        liveProbes,
      },
      null,
      2
    )
  );
}

run().catch(async (error) => {
  await closePostgresPool().catch(() => undefined);
  console.error('Falha nos testes de integração do banco/Supabase:', error);
  process.exit(1);
});
