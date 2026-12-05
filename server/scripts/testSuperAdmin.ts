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
    'DATABASE_URL precisa estar configurada para executar os testes do Super Admin.'
  );

  const pool = requirePostgresPool(runtimeEnv);
  const client = await pool.connect();
  const checksPassed: string[] = [];

  const makeActor = (label: string): TestActor => {
    const id = crypto.randomUUID();
    return {
      token: `sa-token-${label}-${id}`,
      user: {
        id,
        email: `${label}.${id.slice(0, 8)}@superadmin.zapstore.local`,
        fullName: `Usuário ${label}`,
        phone: '(11) 98888-0000',
      },
    };
  };

  const platformOwner = makeActor('platformOwner');
  const platformSupport = makeActor('platformSupport');
  const ownerA = makeActor('ownerA');
  const ownerB = makeActor('ownerB');
  const attendantA = makeActor('attendantA');
  const targetUser = makeActor('targetUser');

  const actorsByToken = new Map<string, VerifiedAuthUser>([
    [platformOwner.token, platformOwner.user],
    [platformSupport.token, platformSupport.user],
    [ownerA.token, ownerA.user],
    [ownerB.token, ownerB.user],
    [attendantA.token, attendantA.user],
    [targetUser.token, targetUser.user],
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
    options?: { token?: string; body?: unknown; headers?: Record<string, string> }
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

  try {
    await client.query('BEGIN');

    // Cria usuários reais em auth.users dentro da transação revertida
    for (const actor of [
      platformOwner,
      platformSupport,
      ownerA,
      ownerB,
      attendantA,
      targetUser,
    ]) {
      await client.query(
        `INSERT INTO auth.users (id, email, raw_user_meta_data, created_at, updated_at)
         VALUES ($1, $2, $3::jsonb, NOW(), NOW())`,
        [
          actor.user.id,
          actor.user.email,
          JSON.stringify({ full_name: actor.user.fullName, phone: actor.user.phone }),
        ]
      );
    }

    // Atribui papéis globais na tabela dedicada (service role / owner do banco)
    await client.query(
      `INSERT INTO public.platform_roles (user_id, role, status)
       VALUES ($1, 'platform_owner', 'active'),
              ($2, 'platform_support', 'active')`,
      [platformOwner.user.id, platformSupport.user.id]
    );

    // Cria duas lojas isoladas (Loja A e Loja B)
    const slugA = `sa-loja-a-${crypto.randomBytes(3).toString('hex')}`;
    const slugB = `sa-loja-b-${crypto.randomBytes(3).toString('hex')}`;

    const storeARes = await client.query<{ id: string }>(
      `INSERT INTO public.stores (name, commercial_name, slug, status, owner_id, segment, selected_plan_code, plan_activation_status)
       VALUES ('Loja Alpha SA', 'Alpha Alimentos LTDA', $1, 'active', $2, 'alimentacao', 'pro', 'active_paid')
       RETURNING id`,
      [slugA, ownerA.user.id]
    );
    const storeAId = storeARes.rows[0].id;

    const storeBRes = await client.query<{ id: string }>(
      `INSERT INTO public.stores (name, commercial_name, slug, status, owner_id, segment, selected_plan_code, plan_activation_status)
       VALUES ('Loja Beta SA', 'Beta Moda LTDA', $1, 'trial', $2, 'moda', 'starter', 'trial_limited')
       RETURNING id`,
      [slugB, ownerB.user.id]
    );
    const storeBId = storeBRes.rows[0].id;

    // Associa atendente na Loja A
    await client.query(
      `INSERT INTO public.store_members (store_id, user_id, role, status)
       VALUES ($1, $2, 'attendant', 'active')`,
      [storeAId, attendantA.user.id]
    );

    // =========================================================================
    // 1. Não autenticado deve receber 401 em todos os endpoints do Super Admin
    // =========================================================================
    for (const endpoint of [
      '/api/super-admin/dashboard',
      '/api/super-admin/stores',
      '/api/super-admin/users',
      '/api/super-admin/plans',
      '/api/super-admin/settings',
      '/api/super-admin/audit-logs',
    ]) {
      const res = await apiCall('GET', endpoint);
      assert.equal(res.status, 401, `GET ${endpoint} sem token deve retornar 401`);
    }
    checksPassed.push('unauthenticated_blocked_401');

    // =========================================================================
    // 2. Lojistas (store_owner, attendant) e platform_support bloqueados (403)
    //    na API e bloqueados por PostgreSQL RLS nas tabelas globais
    // =========================================================================
    for (const actor of [ownerA, attendantA, platformSupport]) {
      const dash = await apiCall('GET', '/api/super-admin/dashboard', { token: actor.token });
      assert.equal(dash.status, 403, `${actor.user.email} deve receber 403 no dashboard Super Admin`);
      assert.equal((dash.json?.error as { code?: string })?.code, 'PLATFORM_OWNER_REQUIRED');

      const settingsGet = await apiCall('GET', '/api/super-admin/settings', { token: actor.token });
      assert.equal(settingsGet.status, 403);

      const settingsPatch = await apiCall('PATCH', '/api/super-admin/settings', {
        token: actor.token,
        body: { platformName: 'Hijacked' },
      });
      assert.equal(settingsPatch.status, 403);

      const statusMut = await apiCall('POST', `/api/super-admin/stores/${storeBId}/status`, {
        token: actor.token,
        body: { action: 'suspend' },
      });
      assert.equal(statusMut.status, 403);

      const roleMut = await apiCall(
        'PATCH',
        `/api/super-admin/users/${targetUser.user.id}/platform-role`,
        {
          token: actor.token,
          body: { role: 'platform_owner' },
        }
      );
      assert.equal(roleMut.status, 403);
    }

    // Validação direta de RLS no PostgreSQL: lojista e platform_support não veem nem alteram platform_settings / platform_audit_logs
    for (const nonOwner of [ownerA, platformSupport]) {
      await withAuthenticatedRlsScope(
        { actorUserId: nonOwner.user.id, db: client, env: testEnv },
        async (scopedDb) => {
          const ps = await scopedDb.query(`SELECT id FROM public.platform_settings`);
          assert.equal(ps.rows.length, 0, 'RLS deve ocultar platform_settings de não platform_owner');

          const al = await scopedDb.query(`SELECT id FROM public.platform_audit_logs`);
          assert.equal(al.rows.length, 0, 'RLS deve ocultar platform_audit_logs de não platform_owner');

          const upd = await scopedDb.query(
            `UPDATE public.platform_settings SET platform_name = 'Illegal' RETURNING id`
          );
          assert.equal(upd.rows.length, 0, 'RLS deve impedir UPDATE em platform_settings');
        }
      );
    }
    checksPassed.push('non_platform_owners_blocked_api_and_rls');

    // =========================================================================
    // 3. Dashboard real, listagem com filtros, criação manual, detalhe, edição
    //    e ciclo de vida (ativar, suspender, reativar, cancelar)
    // =========================================================================
    const dashBefore = await apiCall('GET', '/api/super-admin/dashboard', {
      token: platformOwner.token,
    });
    assert.equal(dashBefore.status, 200);
    const dashMetricsBefore = (
      dashBefore.json?.data as { metrics: { totalStores: number; activeStores: number } }
    ).metrics;
    assert.ok(dashMetricsBefore.totalStores >= 2);
    assert.ok(dashMetricsBefore.activeStores >= 1);

    const manualSlug = `sa-manual-${crypto.randomBytes(3).toString('hex')}`;
    const createRes = await apiCall('POST', '/api/super-admin/stores', {
      token: platformOwner.token,
      body: {
        commercialName: 'Café SuperAdmin LTDA',
        responsibleName: 'Carla Proprietária',
        email: targetUser.user.email,
        phone: '(11) 97777-2222',
        segment: 'alimentacao',
        storeName: 'Café SuperAdmin',
        slug: manualSlug,
        selectedPlanCode: 'pro',
        initialStatus: 'pending_setup',
      },
    });
    assert.equal(createRes.status, 201, `Cadastro manual falhou: ${JSON.stringify(createRes.json)}`);
    const manualStoreId = (createRes.json?.data as { store: { id: string } }).store.id;

    // Pesquisa e filtros
    const searchRes = await apiCall(
      'GET',
      `/api/super-admin/stores?search=${encodeURIComponent(manualSlug)}&status=pending_setup&plan=pro&segment=alimentacao`,
      { token: platformOwner.token }
    );
    assert.equal(searchRes.status, 200);
    const filteredList = searchRes.json?.data as Array<{ id: string; slug: string }>;
    assert.equal(filteredList.length, 1);
    assert.equal(filteredList[0].id, manualStoreId);

    // Detalhe completo da loja
    const detailRes = await apiCall('GET', `/api/super-admin/stores/${manualStoreId}`, {
      token: platformOwner.token,
    });
    assert.equal(detailRes.status, 200);
    const detailData = detailRes.json?.data as {
      store: { id: string; status: string };
      settings: { store_id: string } | null;
      members: Array<{ user_id: string; role: string }>;
    };
    assert.equal(detailData.store.id, manualStoreId);
    assert.equal(detailData.settings?.store_id, manualStoreId);
    assert.ok(detailData.members.some((m) => m.user_id === targetUser.user.id && m.role === 'store_owner'));

    // Edição cadastral e de plano
    const editRes = await apiCall('PATCH', `/api/super-admin/stores/${manualStoreId}`, {
      token: platformOwner.token,
      body: {
        name: 'Café SuperAdmin Matriz',
        selectedPlanCode: 'enterprise',
        planActivationStatus: 'active_paid',
        paidFeaturesEnabled: true,
      },
    });
    assert.equal(editRes.status, 200);
    const editedStore = editRes.json?.data as {
      name: string;
      selected_plan_code: string;
      plan_activation_status: string;
      paid_features_enabled: boolean;
    };
    assert.equal(editedStore.name, 'Café SuperAdmin Matriz');
    assert.equal(editedStore.selected_plan_code, 'enterprise');
    assert.equal(editedStore.plan_activation_status, 'active_paid');
    assert.equal(editedStore.paid_features_enabled, true);

    // Trava de segurança: paidFeaturesEnabled não pode ser true fora de active_paid
    const invalidPaid = await apiCall('PATCH', `/api/super-admin/stores/${manualStoreId}`, {
      token: platformOwner.token,
      body: {
        planActivationStatus: 'pending_payment',
        paidFeaturesEnabled: true,
      },
    });
    assert.equal(invalidPaid.status, 400);

    // Ciclo de vida: activate -> suspend -> reactivate -> cancel
    const actRes = await apiCall('POST', `/api/super-admin/stores/${manualStoreId}/status`, {
      token: platformOwner.token,
      body: { action: 'activate', reason: 'Setup concluído' },
    });
    assert.equal(actRes.status, 200);
    assert.equal((actRes.json?.data as { status: string }).status, 'active');

    const suspRes = await apiCall('POST', `/api/super-admin/stores/${manualStoreId}/status`, {
      token: platformOwner.token,
      body: { action: 'suspend', reason: 'Pendência financeira manual' },
    });
    assert.equal(suspRes.status, 200);
    assert.equal((suspRes.json?.data as { status: string }).status, 'suspended');

    checksPassed.push('super_admin_stores_crud_and_lifecycle');

    // =========================================================================
    // 4. Isolamento entre lojas preservado após ações do Super Admin
    // =========================================================================
    // Loja suspensa deve ser bloqueada no painel privado (403 STORE_SUSPENDED) e vitrine pública (404 STORE_INACTIVE)
    const privateSuspended = await apiCall('GET', '/api/stores/context', {
      token: targetUser.token,
      headers: { 'x-store-id': manualStoreId },
    });
    assert.equal(privateSuspended.status, 403);
    assert.equal((privateSuspended.json?.error as { code?: string })?.code, 'STORE_SUSPENDED');

    const publicSuspended = await apiCall('GET', `/api/public/stores/by-slug/${manualSlug}`);
    assert.equal(publicSuspended.status, 404);
    assert.equal((publicSuspended.json?.error as { code?: string })?.code, 'STORE_INACTIVE');

    // Reativa e confirma retorno imediato à operação
    const reactRes = await apiCall('POST', `/api/super-admin/stores/${manualStoreId}/status`, {
      token: platformOwner.token,
      body: { action: 'reactivate', reason: 'Regularizado' },
    });
    assert.equal(reactRes.status, 200);
    assert.equal((reactRes.json?.data as { status: string }).status, 'active');

    const publicActive = await apiCall('GET', `/api/public/stores/by-slug/${manualSlug}`);
    assert.equal(publicActive.status, 200);

    // Owner A continua impedido de acessar Loja B ou Loja criada pelo Super Admin
    const crossTenantRead = await apiCall('GET', `/api/stores/${storeBId}`, {
      token: ownerA.token,
    });
    assert.equal(crossTenantRead.status, 403);

    const crossTenantWrite = await apiCall('PATCH', `/api/stores/${storeBId}/settings`, {
      token: ownerA.token,
      body: { primaryColor: '#111111' },
    });
    assert.equal(crossTenantWrite.status, 403);

    const cancelRes = await apiCall('POST', `/api/super-admin/stores/${manualStoreId}/status`, {
      token: platformOwner.token,
      body: { action: 'cancel', reason: 'Encerramento solicitado' },
    });
    assert.equal(cancelRes.status, 200);
    assert.equal((cancelRes.json?.data as { status: string }).status, 'canceled');

    checksPassed.push('multi_tenant_isolation_preserved_after_super_admin_actions');

    // =========================================================================
    // 5. Gestão de usuários, papéis globais, auto-rebaixamento e vínculos
    // =========================================================================
    const usersRes = await apiCall(
      'GET',
      `/api/super-admin/users?search=${encodeURIComponent(targetUser.user.email)}`,
      { token: platformOwner.token }
    );
    assert.equal(usersRes.status, 200);
    const listedUsers = usersRes.json?.data as Array<{ id: string }>;
    assert.ok(listedUsers.some((u) => u.id === targetUser.user.id));

    // Concede e revoga platform_support
    const grantSupport = await apiCall(
      'PATCH',
      `/api/super-admin/users/${targetUser.user.id}/platform-role`,
      { token: platformOwner.token, body: { role: 'platform_support' } }
    );
    assert.equal(grantSupport.status, 200);
    assert.equal((grantSupport.json?.data as { platformRole: string }).platformRole, 'platform_support');

    const revokeSupport = await apiCall(
      'PATCH',
      `/api/super-admin/users/${targetUser.user.id}/platform-role`,
      { token: platformOwner.token, body: { role: null } }
    );
    assert.equal(revokeSupport.status, 200);
    assert.equal((revokeSupport.json?.data as { platformRole: string | null }).platformRole, null);

    // Auto-rebaixamento do próprio platform_owner bloqueado (403)
    const selfDemote = await apiCall(
      'PATCH',
      `/api/super-admin/users/${platformOwner.user.id}/platform-role`,
      { token: platformOwner.token, body: { role: null } }
    );
    assert.equal(selfDemote.status, 403);

    // Vincular e desvincular usuário em estabelecimento
    const upsertMem = await apiCall(
      'POST',
      `/api/super-admin/users/${targetUser.user.id}/memberships`,
      {
        token: platformOwner.token,
        body: { storeId: storeBId, role: 'manager', status: 'active' },
      }
    );
    assert.equal(upsertMem.status, 200);
    const membershipId = (upsertMem.json?.data as { membershipId: string }).membershipId;
    assert.ok(membershipId);

    const removeMem = await apiCall('DELETE', `/api/super-admin/memberships/${membershipId}`, {
      token: platformOwner.token,
    });
    assert.equal(removeMem.status, 200);

    // Planos overview
    const plansRes = await apiCall('GET', '/api/super-admin/plans', {
      token: platformOwner.token,
    });
    assert.equal(plansRes.status, 200);
    const plansData = plansRes.json?.data as {
      billingMode: string;
      plans: unknown[];
      breakdown: unknown[];
    };
    assert.ok(plansData.plans.length >= 4);
    assert.equal(plansData.breakdown.length, plansData.plans.length);

    checksPassed.push('user_roles_memberships_and_plans_overview_verified');

    // =========================================================================
    // 6. Configurações globais sob RLS + Auditoria imutável (append-only)
    // =========================================================================
    const getSettings = await apiCall('GET', '/api/super-admin/settings', {
      token: platformOwner.token,
    });
    assert.equal(getSettings.status, 200);

    // Rejeita HTML/JS inseguro
    const badSettings = await apiCall('PATCH', '/api/super-admin/settings', {
      token: platformOwner.token,
      body: { platformName: '<script>alert(1)</script>' },
    });
    assert.equal(badSettings.status, 400);

    const patchSettings = await apiCall('PATCH', '/api/super-admin/settings', {
      token: platformOwner.token,
      body: {
        platformName: 'ZapStore SaaS Enterprise',
        supportEmail: 'suporte@zapstore.com.br',
        defaultTrialDays: 21,
        billingMode: 'manual',
      },
    });
    assert.equal(patchSettings.status, 200);
    const updatedSettings = patchSettings.json?.data as {
      platform_name: string;
      default_trial_days: number;
    };
    assert.equal(updatedSettings.platform_name, 'ZapStore SaaS Enterprise');
    assert.equal(updatedSettings.default_trial_days, 21);

    // Auditoria deve listar todas as ações críticas executadas
    const logsRes = await apiCall('GET', '/api/super-admin/audit-logs?limit=50', {
      token: platformOwner.token,
    });
    assert.equal(logsRes.status, 200);
    const logs = logsRes.json?.data as Array<{ id: string; action: string }>;
    const actionsSet = new Set(logs.map((l) => l.action));
    assert.ok(actionsSet.has('store.created_manual'), 'Auditoria deve registrar store.created_manual');
    assert.ok(actionsSet.has('store.activated'), 'Auditoria deve registrar store.activated');
    assert.ok(actionsSet.has('store.suspended'), 'Auditoria deve registrar store.suspended');
    assert.ok(actionsSet.has('store.reactivated'), 'Auditoria deve registrar store.reactivated');
    assert.ok(actionsSet.has('store.canceled'), 'Auditoria deve registrar store.canceled');
    assert.ok(
      actionsSet.has('user.platform_role_granted'),
      'Auditoria deve registrar user.platform_role_granted'
    );
    assert.ok(
      actionsSet.has('user.platform_role_revoked'),
      'Auditoria deve registrar user.platform_role_revoked'
    );
    assert.ok(
      actionsSet.has('user.store_membership_updated'),
      'Auditoria deve registrar user.store_membership_updated'
    );
    assert.ok(
      actionsSet.has('user.store_membership_removed'),
      'Auditoria deve registrar user.store_membership_removed'
    );
    assert.ok(actionsSet.has('platform_settings.updated'), 'Auditoria deve registrar platform_settings.updated');

    // Trigger SQL de imutabilidade deve bloquear UPDATE e DELETE em platform_audit_logs
    const sampleLogId = logs[0].id;
    await client.query('SAVEPOINT sp_audit_update');
    let updateBlocked = false;
    try {
      await client.query(
        `UPDATE public.platform_audit_logs SET action = 'tampered' WHERE id = $1`,
        [sampleLogId]
      );
    } catch (err) {
      updateBlocked = (err as { code?: string })?.code === '42501';
      await client.query('ROLLBACK TO SAVEPOINT sp_audit_update');
    }
    assert.equal(updateBlocked, true, 'Trigger SQL deve bloquear UPDATE em platform_audit_logs');

    await client.query('SAVEPOINT sp_audit_delete');
    let deleteBlocked = false;
    try {
      await client.query(`DELETE FROM public.platform_audit_logs WHERE id = $1`, [sampleLogId]);
    } catch (err) {
      deleteBlocked = (err as { code?: string })?.code === '42501';
      await client.query('ROLLBACK TO SAVEPOINT sp_audit_delete');
    }
    assert.equal(deleteBlocked, true, 'Trigger SQL deve bloquear DELETE em platform_audit_logs');

    checksPassed.push('platform_settings_rls_and_immutable_audit_logs_verified');

    console.log(
      JSON.stringify(
        {
          ok: true,
          checksPassed,
          totalChecks: checksPassed.length,
        },
        null,
        2
      )
    );
  } finally {
    await client.query('ROLLBACK').catch(() => undefined);
    client.release();
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await closePostgresPool();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
