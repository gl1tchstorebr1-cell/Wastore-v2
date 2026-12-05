import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import type { AddressInfo } from 'node:net';
import { createApiApp } from '../app.ts';
import { getServerEnv, validateServerEnv } from '../config/env.ts';
import { closePostgresPool, requirePostgresPool } from '../db/postgres.ts';
import type { VerifiedAuthUser } from '../services/authService.ts';

interface TestActor {
  token: string;
  user: VerifiedAuthUser;
}

async function run(): Promise<void> {
  const runtimeEnv = getServerEnv({ forceReload: true });
  assert.ok(
    runtimeEnv.isPostgresConfigured,
    'DATABASE_URL precisa estar configurada para executar os testes reais de autenticação/RBAC/RLS.'
  );

  const pool = requirePostgresPool(runtimeEnv);
  const client = await pool.connect();

  const checksPassed: string[] = [];

  // Cria 5 usuários efêmeros dentro de uma transação que será revertida (ROLLBACK) ao final
  const makeActor = (label: string): TestActor => {
    const id = crypto.randomUUID();
    return {
      token: `test-token-${label}-${id}`,
      user: {
        id,
        email: `${label}.${id.slice(0, 8)}@test.zapstore.local`,
        fullName: `Teste ${label}`,
        phone: '(11) 99999-0000',
      },
    };
  };

  const ownerA = makeActor('ownerA');
  const ownerB = makeActor('ownerB');
  const attendantA = makeActor('attendantA');
  const cashierA = makeActor('cashierA');
  const orphanUser = makeActor('orphan');

  const actorsByToken = new Map<string, VerifiedAuthUser>([
    [ownerA.token, ownerA.user],
    [ownerB.token, ownerB.user],
    [attendantA.token, attendantA.user],
    [cashierA.token, cashierA.user],
    [orphanUser.token, orphanUser.user],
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
    options?: { token?: string; body?: unknown }
  ) => {
    const headers: Record<string, string> = {};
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

  try {
    await client.query('BEGIN');

    // Insere usuários de teste em auth.users (trigger cria public.profiles automaticamente)
    for (const actor of [ownerA, ownerB, attendantA, cashierA, orphanUser]) {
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

    // Cria Loja A (ownerA) e Loja B (ownerB) via API real (trigger cria store_owner + store_settings)
    const createARes = await apiCall('POST', '/api/stores', {
      token: ownerA.token,
      body: { name: 'Loja Teste A', slug: `loja-a-${ownerA.user.id.slice(0, 6)}` },
    });
    assert.equal(createARes.status, 201, `Esperado 201 ao criar Loja A: ${JSON.stringify(createARes.json)}`);
    const storeAId = (createARes.json?.data as { id: string }).id;

    const createBRes = await apiCall('POST', '/api/stores', {
      token: ownerB.token,
      body: { name: 'Loja Teste B', slug: `loja-b-${ownerB.user.id.slice(0, 6)}` },
    });
    assert.equal(createBRes.status, 201);
    const storeBId = (createBRes.json?.data as { id: string }).id;

    // =========================================================================
    // CENÁRIO 1: Usuário não autenticado
    // =========================================================================
    const unauthMe = await apiCall('GET', '/api/auth/me');
    assert.equal(unauthMe.status, 401);

    const unauthStores = await apiCall('GET', '/api/stores');
    assert.equal(unauthStores.status, 401);

    const unauthStoreDetail = await apiCall('GET', `/api/stores/${storeAId}`);
    assert.equal(unauthStoreDetail.status, 401);

    const unauthInvalidToken = await apiCall('GET', '/api/auth/me', { token: 'invalid-jwt-token' });
    assert.equal(unauthInvalidToken.status, 401);

    // Privilégios SQL + RLS para role anon (revogação total no schema public)
    await client.query('SAVEPOINT sp_anon');
    await client.query(`SET LOCAL ROLE anon`);
    await assert.rejects(
      () => client.query(`SELECT id FROM public.stores`),
      (err: { code?: string }) => err?.code === '42501',
      'Role anon não pode possuir privilégio SELECT em public.stores'
    );
    await client.query('ROLLBACK TO SAVEPOINT sp_anon');

    // Garante que anon tem zero grants e authenticated não possui TRUNCATE nem acesso a tabelas internas
    const dangerousGrants = await client.query<{ grantee: string; table_name: string; privilege_type: string }>(
      `SELECT grantee, table_name, privilege_type
       FROM information_schema.role_table_grants
       WHERE table_schema = 'public'
         AND (
           grantee = 'anon'
           OR (grantee = 'authenticated' AND privilege_type = 'TRUNCATE')
           OR (grantee = 'authenticated' AND table_name IN ('schema_migrations', 'system_metadata'))
         )`
    );
    assert.equal(
      dangerousGrants.rows.length,
      0,
      `Privilégios SQL perigosos encontrados: ${JSON.stringify(dangerousGrants.rows)}`
    );
    checksPassed.push('1_unauthenticated_blocked_api_grants_and_rls');

    // =========================================================================
    // CENÁRIO 2: Usuário autenticado sem associação
    // =========================================================================
    const orphanMe = await apiCall('GET', '/api/auth/me', { token: orphanUser.token });
    assert.equal(orphanMe.status, 200);
    const orphanData = orphanMe.json?.data as {
      platformRole: string | null;
      memberships: unknown[];
    };
    assert.equal(orphanData.platformRole, null);
    assert.equal(orphanData.memberships.length, 0);

    const orphanStores = await apiCall('GET', '/api/stores', { token: orphanUser.token });
    assert.equal(orphanStores.status, 200);
    assert.equal((orphanStores.json?.data as unknown[]).length, 0);

    const orphanAccessStoreA = await apiCall('GET', `/api/stores/${storeAId}`, {
      token: orphanUser.token,
    });
    assert.equal(orphanAccessStoreA.status, 403);

    // RLS PostgreSQL para usuário autenticado sem associação
    await client.query('SAVEPOINT sp_orphan');
    await client.query(`SET LOCAL ROLE authenticated`);
    await client.query(`SELECT set_config('request.jwt.claim.role', 'authenticated', true)`);
    await client.query(`SELECT set_config('request.jwt.claim.sub', $1, true)`, [orphanUser.user.id]);
    const orphanRlsStores = await client.query(`SELECT id FROM public.stores`);
    assert.equal(orphanRlsStores.rows.length, 0, 'Usuário sem associação não pode ver lojas via RLS');
    await client.query('ROLLBACK TO SAVEPOINT sp_orphan');
    checksPassed.push('2_authenticated_without_store_blocked_api_and_rls');

    // =========================================================================
    // CENÁRIO 3: Proprietário da loja (store_owner)
    // =========================================================================
    const ownerDetail = await apiCall('GET', `/api/stores/${storeAId}`, { token: ownerA.token });
    assert.equal(ownerDetail.status, 200);

    const ownerSettingsPatch = await apiCall('PATCH', `/api/stores/${storeAId}/settings`, {
      token: ownerA.token,
      body: { primary_color: '#dc2626', font_family: 'DM Sans' },
    });
    assert.equal(ownerSettingsPatch.status, 200);
    assert.equal((ownerSettingsPatch.json?.data as { primary_color: string }).primary_color, '#dc2626');

    // Sanitização contra HTML/JS e chaves proibidas em PATCH /settings
    const xssSettingsPatch = await apiCall('PATCH', `/api/stores/${storeAId}/settings`, {
      token: ownerA.token,
      body: { general_config: { additionalHtml: '<script>alert(1)</script>' } },
    });
    assert.equal(xssSettingsPatch.status, 400);
    assert.equal((xssSettingsPatch.json?.error as { code?: string })?.code, 'UNSAFE_VISUAL_CONTENT');

    // Proprietário associa attendant e cashier à Loja A
    const addAttendantRes = await apiCall('POST', `/api/stores/${storeAId}/members`, {
      token: ownerA.token,
      body: { email: attendantA.user.email, role: 'attendant' },
    });
    assert.equal(addAttendantRes.status, 201);
    const attendantMemberId = (addAttendantRes.json?.data as { id: string }).id;

    const addCashierRes = await apiCall('POST', `/api/stores/${storeAId}/members`, {
      token: ownerA.token,
      body: { email: cashierA.user.email, role: 'cashier' },
    });
    assert.equal(addCashierRes.status, 201);

    // Associação duplicada deve retornar 409 (com SAVEPOINT pois o 23505 aborta subtransação no PG)
    await client.query('SAVEPOINT sp_dup_member');
    const duplicateMemberRes = await apiCall('POST', `/api/stores/${storeAId}/members`, {
      token: ownerA.token,
      body: { email: attendantA.user.email, role: 'attendant' },
    });
    assert.equal(duplicateMemberRes.status, 409);
    await client.query('ROLLBACK TO SAVEPOINT sp_dup_member');

    // RLS PostgreSQL para store_owner
    await client.query('SAVEPOINT sp_owner_rls');
    await client.query(`SET LOCAL ROLE authenticated`);
    await client.query(`SELECT set_config('request.jwt.claim.role', 'authenticated', true)`);
    await client.query(`SELECT set_config('request.jwt.claim.sub', $1, true)`, [ownerA.user.id]);
    const ownerRlsStores = await client.query<{ id: string }>(`SELECT id FROM public.stores`);
    assert.deepEqual(
      ownerRlsStores.rows.map((r) => r.id),
      [storeAId],
      'store_owner deve enxergar exclusivamente sua própria loja via RLS'
    );
    await client.query('ROLLBACK TO SAVEPOINT sp_owner_rls');
    checksPassed.push('3_store_owner_full_tenant_management_api_and_rls');

    // =========================================================================
    // CENÁRIO 4: Funcionário (attendant e cashier)
    // =========================================================================
    const attendantRead = await apiCall('GET', `/api/stores/${storeAId}`, {
      token: attendantA.token,
    });
    assert.equal(attendantRead.status, 200, 'Atendente pode ler informações da própria loja');

    const attendantEditSettings = await apiCall('PATCH', `/api/stores/${storeAId}/settings`, {
      token: attendantA.token,
      body: { primary_color: '#000000' },
    });
    assert.equal(attendantEditSettings.status, 403, 'Atendente não pode alterar configurações');

    const attendantManageTeam = await apiCall('POST', `/api/stores/${storeAId}/members`, {
      token: attendantA.token,
      body: { email: orphanUser.user.email, role: 'attendant' },
    });
    assert.equal(attendantManageTeam.status, 403, 'Atendente não pode gerenciar membros');

    const attendantSelfEscalateApi = await apiCall(
      'PATCH',
      `/api/stores/${storeAId}/members/${attendantMemberId}`,
      {
        token: attendantA.token,
        body: { role: 'store_owner' },
      }
    );
    assert.equal(attendantSelfEscalateApi.status, 403, 'Atendente não pode alterar própria permissão');

    const cashierMe = await apiCall('GET', '/api/auth/me', { token: cashierA.token });
    assert.equal(cashierMe.status, 200);
    const cashierPerms = (
      cashierMe.json?.data as { memberships: Array<{ permissions: string[] }> }
    ).memberships[0].permissions;
    assert.ok(cashierPerms.includes('orders:payment'), 'Caixa deve ter orders:payment');
    assert.ok(cashierPerms.includes('finance:read'), 'Caixa deve ter finance:read');
    assert.ok(!cashierPerms.includes('settings:write'), 'Caixa não deve ter settings:write');

    // RLS PostgreSQL para funcionário (attendant)
    await client.query('SAVEPOINT sp_attendant_rls');
    await client.query(`SET LOCAL ROLE authenticated`);
    await client.query(`SELECT set_config('request.jwt.claim.role', 'authenticated', true)`);
    await client.query(`SELECT set_config('request.jwt.claim.sub', $1, true)`, [attendantA.user.id]);
    const attRlsSettingsUpdate = await client.query(
      `UPDATE public.store_settings SET primary_color = '#111111' WHERE store_id = $1`,
      [storeAId]
    );
    assert.equal(attRlsSettingsUpdate.rowCount, 0, 'RLS impede attendant de alterar store_settings');

    await assert.rejects(
      async () => {
        await client.query(
          `INSERT INTO public.store_members (store_id, user_id, role, status)
           VALUES ($1, $2, 'attendant', 'active')`,
          [storeAId, orphanUser.user.id]
        );
      },
      /row-level security|permission denied|Operação não permitida/i,
      'RLS impede attendant de inserir membros'
    );
    await client.query('ROLLBACK TO SAVEPOINT sp_attendant_rls');
    checksPassed.push('4_employee_least_privilege_enforced_api_and_rls');

    // =========================================================================
    // CENÁRIO 5: Usuário tentando acessar uma loja não autorizada (cross-tenant)
    // =========================================================================
    const crossRead = await apiCall('GET', `/api/stores/${storeAId}`, { token: ownerB.token });
    assert.equal(crossRead.status, 403, 'Dono da Loja B não pode ler Loja A');

    const crossSettings = await apiCall('PATCH', `/api/stores/${storeAId}/settings`, {
      token: ownerB.token,
      body: { primary_color: '#ff0000' },
    });
    assert.equal(crossSettings.status, 403, 'Dono da Loja B não pode alterar settings da Loja A');

    const crossMembers = await apiCall('GET', `/api/stores/${storeAId}/members`, {
      token: ownerB.token,
    });
    assert.equal(crossMembers.status, 403, 'Dono da Loja B não pode listar membros da Loja A');

    // Tentativa de enviar store_id falsificado no body (não confiar em IDs do navegador)
    const spoofedBodyStoreId = await apiCall('PATCH', `/api/stores/${storeAId}/settings`, {
      token: ownerA.token,
      body: { store_id: storeBId, primary_color: '#00ff00' },
    });
    assert.equal(spoofedBodyStoreId.status, 403, 'Body com store_id diferente da rota deve ser bloqueado');

    // RLS PostgreSQL cross-tenant
    await client.query('SAVEPOINT sp_cross_rls');
    await client.query(`SET LOCAL ROLE authenticated`);
    await client.query(`SELECT set_config('request.jwt.claim.role', 'authenticated', true)`);
    await client.query(`SELECT set_config('request.jwt.claim.sub', $1, true)`, [ownerB.user.id]);
    const crossRlsRows = await client.query(
      `SELECT id FROM public.stores WHERE id = $1`,
      [storeAId]
    );
    assert.equal(crossRlsRows.rows.length, 0, 'RLS impede ownerB de enxergar Loja A');
    await client.query('ROLLBACK TO SAVEPOINT sp_cross_rls');
    checksPassed.push('5_unauthorized_cross_tenant_blocked_api_and_rls');

    // =========================================================================
    // CENÁRIO 6: Tentativa de promover a própria conta a platform_owner
    // =========================================================================
    const promoteEndpointRes = await apiCall('POST', '/api/auth/platform-role', {
      token: ownerA.token,
      body: { role: 'platform_owner' },
    });
    assert.equal(promoteEndpointRes.status, 403);

    const promoteViaProfileRes = await apiCall('PATCH', '/api/auth/profile', {
      token: ownerA.token,
      body: { full_name: 'Owner A', platform_role: 'platform_owner' },
    });
    assert.equal(promoteViaProfileRes.status, 403);

    const promoteViaMembersRes = await apiCall('POST', `/api/stores/${storeAId}/members`, {
      token: ownerA.token,
      body: { email: orphanUser.user.email, role: 'platform_owner' },
    });
    assert.equal(promoteViaMembersRes.status, 403);

    // Tentativa direta no PostgreSQL como usuário autenticado (bloqueada por trigger + RLS)
    await client.query('SAVEPOINT sp_platform_owner_attack');
    await client.query(`SET LOCAL ROLE authenticated`);
    await client.query(`SELECT set_config('request.jwt.claim.role', 'authenticated', true)`);
    await client.query(`SELECT set_config('request.jwt.claim.sub', $1, true)`, [ownerA.user.id]);
    await assert.rejects(
      async () => {
        await client.query(
          `INSERT INTO public.platform_roles (user_id, role, status)
           VALUES ($1, 'platform_owner', 'active')`,
          [ownerA.user.id]
        );
      },
      /Operação não permitida|row-level security|permission denied/i,
      'Trigger + RLS devem bloquear auto-promoção a platform_owner no banco'
    );
    await client.query('ROLLBACK TO SAVEPOINT sp_platform_owner_attack');
    checksPassed.push('6_self_promotion_to_platform_owner_blocked_api_and_db');

    // Reverte todos os dados sintéticos de teste — banco permanece 100% limpo!
    await client.query('ROLLBACK');

    console.log(
      JSON.stringify(
        {
          ok: true,
          environment: 'test (live PostgreSQL + rolled-back transaction + real Express HTTP)',
          scenariosPassed: checksPassed,
        },
        null,
        2
      )
    );
  } catch (err) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw err;
  } finally {
    client.release();
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
    await closePostgresPool().catch(() => undefined);
  }
}

run().catch((error) => {
  console.error('Falha na suíte de testes de autenticação e controle de acesso:', error);
  process.exit(1);
});
