import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import type { AddressInfo } from 'node:net';
import { createApiApp } from '../app.ts';
import { getServerEnv, validateServerEnv } from '../config/env.ts';
import { closePostgresPool, requirePostgresPool } from '../db/postgres.ts';
import { withAuthenticatedRlsScope } from '../db/rlsContext.ts';
import type { VerifiedAuthUser } from '../services/authService.ts';

interface TestActor {
  token: string;
  user: VerifiedAuthUser;
}

async function run(): Promise<void> {
  const runtimeEnv = getServerEnv({ forceReload: true });
  assert.ok(
    runtimeEnv.isPostgresConfigured,
    'DATABASE_URL precisa estar configurada para executar os testes reais de isolamento Multi-Tenant.'
  );

  const pool = requirePostgresPool(runtimeEnv);
  const client = await pool.connect();

  const checksPassed: string[] = [];

  const makeActor = (label: string): TestActor => {
    const id = crypto.randomUUID();
    return {
      token: `tenant-test-token-${label}-${id}`,
      user: {
        id,
        email: `${label}.${id.slice(0, 8)}@tenant.zapstore.local`,
        fullName: `Tenant ${label}`,
        phone: '(11) 98888-0000',
      },
    };
  };

  const ownerA = makeActor('ownerA');
  const staffA = makeActor('staffA');
  const ownerB = makeActor('ownerB');
  const orphanUser = makeActor('orphan');
  const platformOwner = makeActor('platformOwner');

  const actorsByToken = new Map<string, VerifiedAuthUser>([
    [ownerA.token, ownerA.user],
    [staffA.token, staffA.user],
    [ownerB.token, ownerB.user],
    [orphanUser.token, orphanUser.user],
    [platformOwner.token, platformOwner.user],
  ]);

  const testEnv = validateServerEnv({
    NODE_ENV: 'test',
    PORT: '3000',
    APP_URL: 'http://localhost:3000',
    CORS_ALLOWED_ORIGINS: 'http://localhost:3000',
    LOG_LEVEL: 'silent',
    DATABASE_URL: runtimeEnv.databaseUrl,
    DATABASE_SSL: String(runtimeEnv.databaseSsl),
  });

  const { app } = createApiApp({
    env: testEnv,
    db: client,
    tokenVerifier: async (token) => actorsByToken.get(token) ?? null,
  });

  const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });

  const { port } = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${port}`;

  const apiCall = async (
    method: string,
    path: string,
    options?: { token?: string; headers?: Record<string, string>; body?: unknown }
  ) => {
    const headers: Record<string, string> = { ...(options?.headers ?? {}) };
    if (options?.token) headers.Authorization = `Bearer ${options.token}`;
    if (options?.body !== undefined) headers['Content-Type'] = 'application/json';
    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: options?.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
    const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
    return { status: res.status, json };
  };

  const getErrorCode = (json: Record<string, unknown> | null): string | undefined => {
    const err = json?.error as { code?: string } | undefined;
    return err?.code;
  };

  try {
    await client.query('BEGIN');

    // Insere usuários efêmeros em auth.users (trigger cria public.profiles)
    for (const actor of [ownerA, staffA, ownerB, orphanUser, platformOwner]) {
      await client.query(
        `INSERT INTO auth.users (
           id, instance_id, aud, role, email, encrypted_password,
           email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at
         )
         VALUES (
           $1, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
           $2, '', now(), '{"provider":"email","providers":["email"]}'::jsonb,
           jsonb_build_object('full_name', $3::text), now(), now()
         )`,
        [actor.user.id, actor.user.email, actor.user.fullName]
      );
    }

    // Concede platform_owner ao ator de plataforma via papel privilegiado (fora do alcance de clientes)
    await client.query(
      `INSERT INTO public.platform_roles (user_id, role, status)
       VALUES ($1, 'platform_owner', 'active')`,
      [platformOwner.user.id]
    );

    const slugA = `loja-a-${ownerA.user.id.slice(0, 6)}`;
    const slugB = `loja-b-${ownerB.user.id.slice(0, 6)}`;

    // Cria Loja A (ownerA) e Loja B (ownerB)
    const createARes = await apiCall('POST', '/api/stores', {
      token: ownerA.token,
      body: { name: 'Hamburgueria Alfa', slug: slugA },
    });
    assert.equal(createARes.status, 201, `Falha ao criar Loja A: ${JSON.stringify(createARes.json)}`);
    const storeAId = (createARes.json?.data as { id: string }).id;

    const createBRes = await apiCall('POST', '/api/stores', {
      token: ownerB.token,
      body: { name: 'Pizzaria Beta', slug: slugB },
    });
    assert.equal(createBRes.status, 201, `Falha ao criar Loja B: ${JSON.stringify(createBRes.json)}`);
    const storeBId = (createBRes.json?.data as { id: string }).id;

    // Associa staffA (attendant) à Loja A
    const addStaffARes = await apiCall('POST', `/api/stores/${storeAId}/members`, {
      token: ownerA.token,
      body: { userId: staffA.user.id, role: 'attendant' },
    });
    assert.equal(addStaffARes.status, 201);

    // Personaliza configurações distintas para Loja A e Loja B
    const patchARes = await apiCall('PATCH', `/api/stores/${storeAId}/settings`, {
      token: ownerA.token,
      body: { primary_color: '#112233' },
    });
    assert.equal(patchARes.status, 200);

    const patchBRes = await apiCall('PATCH', `/api/stores/${storeBId}/settings`, {
      token: ownerB.token,
      body: { primary_color: '#998877' },
    });
    assert.equal(patchBRes.status, 200);

    // Cadastra domínio verificado distinto para Loja A e Loja B
    const domainA = `${slugA}.zapstore.test`;
    const domainB = `${slugB}.zapstore.test`;
    await client.query(
      `INSERT INTO public.store_domains (store_id, hostname, domain_type, verification_status, is_primary, verified_at)
       VALUES ($1, $2, 'subdomain', 'verified', true, now()),
              ($3, $4, 'subdomain', 'verified', true, now())`,
      [storeAId, domainA, storeBId, domainB]
    );

    // =========================================================================
    // CENÁRIO 1: Resolução autorizada de contexto da Loja A (com RLS ativa)
    // =========================================================================
    const ctxDefaultA = await apiCall('GET', '/api/stores/context', { token: ownerA.token });
    assert.equal(
      ctxDefaultA.status,
      200,
      `Esperado 200 em GET /api/stores/context: ${JSON.stringify(ctxDefaultA.json)}`
    );
    const dataDefaultA = ctxDefaultA.json?.data as {
      store: { id: string; slug: string };
      settings: { store_id: string; primary_color: string };
      domains: Array<{ store_id: string; hostname: string }>;
      role: string;
      resolvedBy: string;
      rlsEnforced: boolean;
    };
    assert.equal(dataDefaultA.store.id, storeAId);
    assert.equal(dataDefaultA.store.slug, slugA);
    assert.equal(dataDefaultA.settings.store_id, storeAId);
    assert.equal(dataDefaultA.settings.primary_color, '#112233');
    assert.equal(dataDefaultA.domains.length, 1);
    assert.equal(dataDefaultA.domains[0].hostname, domainA);
    assert.equal(dataDefaultA.role, 'store_owner');
    assert.equal(dataDefaultA.resolvedBy, 'default_membership');
    assert.equal(dataDefaultA.rlsEnforced, true);

    const ctxByRouteA = await apiCall('GET', `/api/stores/${storeAId}/context`, {
      token: staffA.token,
    });
    assert.equal(ctxByRouteA.status, 200);
    assert.equal((ctxByRouteA.json?.data as { role: string }).role, 'attendant');
    assert.equal((ctxByRouteA.json?.data as { resolvedBy: string }).resolvedBy, 'route_param');
    assert.equal((ctxByRouteA.json?.data as { rlsEnforced: boolean }).rlsEnforced, true);
    checksPassed.push('1_authorized_store_context_resolved_with_rls');

    // =========================================================================
    // CENÁRIO 2: Isolamento rigoroso Loja A <-> Loja B (API + anti-spoofing + RLS SQL)
    // =========================================================================
    // Usuário da Loja A tentando consultar Loja B por rota, headers ou body
    for (const actor of [ownerA, staffA]) {
      const getContextB = await apiCall('GET', `/api/stores/${storeBId}/context`, {
        token: actor.token,
      });
      assert.equal(getContextB.status, 403);
      assert.equal(getErrorCode(getContextB.json), 'STORE_ACCESS_DENIED');

      const getDetailB = await apiCall('GET', `/api/stores/${storeBId}`, { token: actor.token });
      assert.equal(getDetailB.status, 403);
      assert.equal(getErrorCode(getDetailB.json), 'STORE_ACCESS_DENIED');

      const getDomainsB = await apiCall('GET', `/api/stores/${storeBId}/domains`, {
        token: actor.token,
      });
      assert.equal(getDomainsB.status, 403);
      assert.equal(getErrorCode(getDomainsB.json), 'STORE_ACCESS_DENIED');

      const getMembersB = await apiCall('GET', `/api/stores/${storeBId}/members`, {
        token: actor.token,
      });
      assert.equal(getMembersB.status, 403);
      assert.equal(getErrorCode(getMembersB.json), 'STORE_ACCESS_DENIED');

      const patchSettingsB = await apiCall('PATCH', `/api/stores/${storeBId}/settings`, {
        token: actor.token,
        body: { primary_color: '#ff0000' },
      });
      assert.equal(patchSettingsB.status, 403);
      assert.equal(getErrorCode(patchSettingsB.json), 'STORE_ACCESS_DENIED');

      // Tentativa via headers X-Store-Id / X-Store-Slug apontando para Loja B
      const byHeaderIdB = await apiCall('GET', '/api/stores/context', {
        token: actor.token,
        headers: { 'X-Store-Id': storeBId },
      });
      assert.equal(byHeaderIdB.status, 403);
      assert.equal(getErrorCode(byHeaderIdB.json), 'STORE_ACCESS_DENIED');

      const byHeaderSlugB = await apiCall('GET', '/api/stores/context', {
        token: actor.token,
        headers: { 'X-Store-Slug': slugB },
      });
      assert.equal(byHeaderSlugB.status, 403);
      assert.equal(getErrorCode(byHeaderSlugB.json), 'STORE_ACCESS_DENIED');
    }

    // Anti-spoofing: rota aponta para Loja A, mas header X-Store-Id ou body.store_id aponta para Loja B
    const spoofHeader = await apiCall('PATCH', `/api/stores/${storeAId}/settings`, {
      token: ownerA.token,
      headers: { 'X-Store-Id': storeBId },
      body: { primary_color: '#123456' },
    });
    assert.equal(spoofHeader.status, 403);
    assert.equal(getErrorCode(spoofHeader.json), 'CROSS_TENANT_FORBIDDEN');

    const spoofBody = await apiCall('PATCH', `/api/stores/${storeAId}/settings`, {
      token: ownerA.token,
      body: { store_id: storeBId, primary_color: '#123456' },
    });
    assert.equal(spoofBody.status, 403);
    assert.equal(getErrorCode(spoofBody.json), 'CROSS_TENANT_FORBIDDEN');

    // Direto no PostgreSQL sob RLS: Owner A consulta TODAS as tabelas sem WHERE e só enxerga Loja A
    await withAuthenticatedRlsScope({ actorUserId: ownerA.user.id, db: client }, async (rlsDb) => {
      const storesRes = await rlsDb.query<{ id: string }>(`SELECT id FROM public.stores`);
      const settingsRes = await rlsDb.query<{ store_id: string }>(
        `SELECT store_id FROM public.store_settings`
      );
      const domainsRes = await rlsDb.query<{ store_id: string }>(
        `SELECT store_id FROM public.store_domains`
      );
      const membersRes = await rlsDb.query<{ store_id: string }>(
        `SELECT store_id FROM public.store_members`
      );

      assert.deepEqual(
        storesRes.rows.map((r) => r.id),
        [storeAId],
        'RLS em stores não pode vazar Loja B para Owner A'
      );
      assert.deepEqual(
        settingsRes.rows.map((r) => r.store_id),
        [storeAId],
        'RLS em store_settings não pode vazar Loja B para Owner A'
      );
      assert.deepEqual(
        domainsRes.rows.map((r) => r.store_id),
        [storeAId],
        'RLS em store_domains não pode vazar Loja B para Owner A'
      );
      assert.ok(
        membersRes.rows.every((r) => r.store_id === storeAId),
        'RLS em store_members não pode vazar membros da Loja B para Owner A'
      );
    });

    // Direção inversa: Owner B não enxerga Loja A nem via API nem via RLS
    const ownerBReadsA = await apiCall('GET', `/api/stores/${storeAId}/context`, {
      token: ownerB.token,
    });
    assert.equal(ownerBReadsA.status, 403);
    assert.equal(getErrorCode(ownerBReadsA.json), 'STORE_ACCESS_DENIED');

    await withAuthenticatedRlsScope({ actorUserId: ownerB.user.id, db: client }, async (rlsDb) => {
      const storesRes = await rlsDb.query<{ id: string }>(`SELECT id FROM public.stores`);
      assert.deepEqual(
        storesRes.rows.map((r) => r.id),
        [storeBId],
        'RLS em stores não pode vazar Loja A para Owner B'
      );
    });
    checksPassed.push('2_cross_tenant_isolation_storeA_vs_storeB_api_and_rls');

    // =========================================================================
    // CENÁRIO 3: Tratamento de estabelecimento inexistente e UUID inválido
    // =========================================================================
    const missingUuid = crypto.randomUUID();

    const notFoundRoute = await apiCall('GET', `/api/stores/${missingUuid}/context`, {
      token: ownerA.token,
    });
    assert.equal(notFoundRoute.status, 404);
    assert.equal(getErrorCode(notFoundRoute.json), 'STORE_NOT_FOUND');

    const notFoundHeaderId = await apiCall('GET', '/api/stores/context', {
      token: ownerA.token,
      headers: { 'X-Store-Id': missingUuid },
    });
    assert.equal(notFoundHeaderId.status, 404);
    assert.equal(getErrorCode(notFoundHeaderId.json), 'STORE_NOT_FOUND');

    const notFoundSlug = await apiCall('GET', '/api/stores/context', {
      token: ownerA.token,
      headers: { 'X-Store-Slug': 'loja-que-nao-existe-999' },
    });
    assert.equal(notFoundSlug.status, 404);
    assert.equal(getErrorCode(notFoundSlug.json), 'STORE_NOT_FOUND');

    const invalidUuid = await apiCall('GET', '/api/stores/nao-e-uuid/context', {
      token: ownerA.token,
    });
    assert.equal(invalidUuid.status, 400);
    assert.equal(getErrorCode(invalidUuid.json), 'INVALID_STORE_ID');
    checksPassed.push('3_nonexistent_and_invalid_store_handled');

    // =========================================================================
    // CENÁRIO 4: Usuário autenticado sem associação a nenhuma loja
    // =========================================================================
    const orphanDefaultCtx = await apiCall('GET', '/api/stores/context', {
      token: orphanUser.token,
    });
    assert.equal(orphanDefaultCtx.status, 403);
    assert.equal(getErrorCode(orphanDefaultCtx.json), 'NO_STORE_ASSOCIATION');

    const orphanDirectCtx = await apiCall('GET', `/api/stores/${storeAId}/context`, {
      token: orphanUser.token,
    });
    assert.equal(orphanDirectCtx.status, 403);
    assert.equal(getErrorCode(orphanDirectCtx.json), 'STORE_ACCESS_DENIED');
    checksPassed.push('4_unassociated_user_blocked');

    // =========================================================================
    // CENÁRIO 5: Estabelecimento suspenso e arquivado (API + bloqueio de escrita via RLS)
    // =========================================================================
    await client.query(`UPDATE public.stores SET status = 'suspended' WHERE id = $1`, [storeAId]);

    const suspendedRead = await apiCall('GET', `/api/stores/${storeAId}/context`, {
      token: ownerA.token,
    });
    assert.equal(suspendedRead.status, 403);
    assert.equal(getErrorCode(suspendedRead.json), 'STORE_SUSPENDED');

    const suspendedWrite = await apiCall('PATCH', `/api/stores/${storeAId}/settings`, {
      token: ownerA.token,
      body: { primary_color: '#abcdef' },
    });
    assert.equal(suspendedWrite.status, 403);
    assert.equal(getErrorCode(suspendedWrite.json), 'STORE_SUSPENDED');

    // RLS PostgreSQL também bloqueia escrita em loja suspensa (is_store_operational)
    await withAuthenticatedRlsScope({ actorUserId: ownerA.user.id, db: client }, async (rlsDb) => {
      const updateAttempt = await rlsDb.query(
        `UPDATE public.store_settings
         SET primary_color = '#000000'
         WHERE store_id = $1`,
        [storeAId]
      );
      assert.equal(
        updateAttempt.rowCount,
        0,
        'RLS deve impedir atualização de configurações quando a loja estiver suspensa'
      );
    });

    // platform_owner mantém acesso de auditoria/suporte à loja suspensa
    const platformAuditSuspended = await apiCall('GET', `/api/stores/${storeAId}/context`, {
      token: platformOwner.token,
    });
    assert.equal(platformAuditSuspended.status, 200);
    assert.equal(
      (platformAuditSuspended.json?.data as { store: { status: string } }).store.status,
      'suspended'
    );

    // Estabelecimento cancelado
    await client.query(`UPDATE public.stores SET status = 'canceled' WHERE id = $1`, [storeAId]);
    const canceledRead = await apiCall('GET', `/api/stores/${storeAId}/context`, {
      token: ownerA.token,
    });
    assert.equal(canceledRead.status, 403);
    assert.equal(getErrorCode(canceledRead.json), 'STORE_CANCELED');

    // Restaura status ativo para testar cenário de domínio
    await client.query(`UPDATE public.stores SET status = 'active' WHERE id = $1`, [storeAId]);
    checksPassed.push('5_suspended_and_canceled_store_blocked_api_and_rls');

    // =========================================================================
    // CENÁRIO 6: Resolução por domínio verificado (store_domains.hostname)
    // =========================================================================
    const ownerAByHostA = await apiCall('GET', '/api/stores/context', {
      token: ownerA.token,
      headers: { 'X-Forwarded-Host': domainA },
    });
    assert.equal(ownerAByHostA.status, 200);
    assert.equal((ownerAByHostA.json?.data as { store: { id: string } }).store.id, storeAId);
    assert.equal((ownerAByHostA.json?.data as { resolvedBy: string }).resolvedBy, 'hostname');

    // Owner B tentando acessar usando o domínio verificado da Loja A recebe 403
    const ownerBByHostA = await apiCall('GET', '/api/stores/context', {
      token: ownerB.token,
      headers: { 'X-Forwarded-Host': domainA },
    });
    assert.equal(ownerBByHostA.status, 403);
    assert.equal(getErrorCode(ownerBByHostA.json), 'STORE_ACCESS_DENIED');
    checksPassed.push('6_verified_hostname_resolution_and_cross_tenant_block');

    console.log(
      JSON.stringify(
        {
          ok: true,
          checksPassed,
          totalScenarios: checksPassed.length,
          transactionRolledBack: true,
        },
        null,
        2
      )
    );
  } finally {
    await client.query('ROLLBACK').catch(() => {});
    client.release();
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await closePostgresPool();
  }
}

run().catch((error) => {
  console.error('[test:tenant] Falha nos testes de isolamento Multi-Tenant:', error);
  process.exit(1);
});
