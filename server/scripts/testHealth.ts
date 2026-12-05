import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { createApiApp } from '../app.ts';
import { EnvValidationError, validateServerEnv } from '../config/env.ts';

async function run(): Promise<void> {
  // 1. Validar que production rejeita ausencia de variaveis obrigatorias
  assert.throws(
    () =>
      validateServerEnv({
        NODE_ENV: 'production',
        PORT: '3000',
      }),
    EnvValidationError,
    'Production deve exigir APP_URL e origens CORS válidas'
  );

  // 2. Validar que CORS wildcard "*" eh rejeitado
  assert.throws(
    () =>
      validateServerEnv({
        NODE_ENV: 'production',
        PORT: '3000',
        APP_URL: 'https://app.exemplo.com',
        CORS_ALLOWED_ORIGINS: '*',
      }),
    EnvValidationError,
    'CORS_ALLOWED_ORIGINS não pode aceitar wildcard "*"'
  );

  // 3. Subir app Express em modo test com porta efemera
  const env = validateServerEnv({
    NODE_ENV: 'test',
    PORT: '3000',
    APP_URL: 'http://localhost:3000',
    CORS_ALLOWED_ORIGINS: 'http://localhost:3000',
    API_BODY_LIMIT: '1kb',
    LOG_LEVEL: 'silent',
  });

  const { app } = createApiApp({ env });
  const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });

  try {
    const { port } = server.address() as AddressInfo;
    const baseUrl = `http://127.0.0.1:${port}`;

    // 4. GET /health
    const healthRes = await fetch(`${baseUrl}/health`, {
      headers: {
        Origin: 'http://localhost:3000',
        'X-Request-Id': 'req-test-health-01',
      },
    });
    assert.equal(healthRes.status, 200);
    assert.equal(healthRes.headers.get('x-request-id'), 'req-test-health-01');
    assert.equal(healthRes.headers.get('access-control-allow-origin'), 'http://localhost:3000');

    const healthJson = (await healthRes.json()) as {
      ok: boolean;
      requestId: string;
      data: {
        status: string;
        service: string;
        environment: string;
        persistenceMode: string;
        checks: { envValidated: boolean };
      };
    };
    assert.equal(healthJson.ok, true);
    assert.equal(healthJson.requestId, 'req-test-health-01');
    assert.equal(healthJson.data.status, 'ok');
    assert.equal(healthJson.data.service, 'zapstore-api');
    assert.equal(healthJson.data.environment, 'test');
    assert.equal(healthJson.data.checks.envValidated, true);

    // 5. GET /api/health
    const apiHealthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(apiHealthRes.status, 200);
    const apiHealthJson = (await apiHealthRes.json()) as { ok: boolean; data: { status: string } };
    assert.equal(apiHealthJson.ok, true);
    assert.equal(apiHealthJson.data.status, 'ok');

    // 6. CORS bloqueando origem nao autorizada
    const blockedCorsRes = await fetch(`${baseUrl}/health`, {
      headers: { Origin: 'https://origem-nao-autorizada.invalid' },
    });
    assert.equal(blockedCorsRes.status, 403);
    assert.equal(blockedCorsRes.headers.get('access-control-allow-origin'), null);
    const blockedJson = (await blockedCorsRes.json()) as { ok: boolean; error: { code: string } };
    assert.equal(blockedJson.ok, false);
    assert.equal(blockedJson.error.code, 'CORS_ORIGIN_NOT_ALLOWED');

    // 7. 404 padronizado em /api/inexistente
    const notFoundRes = await fetch(`${baseUrl}/api/inexistente`);
    assert.equal(notFoundRes.status, 404);
    const notFoundJson = (await notFoundRes.json()) as { ok: boolean; error: { code: string } };
    assert.equal(notFoundJson.ok, false);
    assert.equal(notFoundJson.error.code, 'ROUTE_NOT_FOUND');

    // 8. 413 Payload Too Large acima de 1kb
    const oversizedRes = await fetch(`${baseUrl}/api/inexistente`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: 'x'.repeat(2048) }),
    });
    assert.equal(oversizedRes.status, 413);
    const oversizedJson = (await oversizedRes.json()) as { ok: boolean; error: { code: string } };
    assert.equal(oversizedJson.ok, false);
    assert.equal(oversizedJson.error.code, 'PAYLOAD_TOO_LARGE');

    console.log(
      JSON.stringify(
        {
          ok: true,
          checksPassed: [
            'env_validation_production',
            'env_validation_no_wildcard_cors',
            'GET /health',
            'GET /api/health',
            'CORS restrictive policy (allowed + blocked)',
            '404 standardized error',
            '413 body limit enforcement',
          ],
          sampleHealthResponse: healthJson,
        },
        null,
        2
      )
    );
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  }
}

run().catch((error) => {
  console.error('Falha nos testes do backend:', error);
  process.exit(1);
});
