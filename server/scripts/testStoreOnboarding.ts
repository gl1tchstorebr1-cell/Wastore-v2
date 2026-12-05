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

// Gera um CNPJ matematicamente válido aleatório para cada execução de teste
function generateValidTestCnpj(seedNum: number): string {
  const base8 = String(10000000 + (seedNum % 89999999)).padStart(8, '0');
  const d = `${base8}0001`.split('').map(Number);
  const w1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const w2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const r1 = d.reduce((acc, n, i) => acc + n * w1[i], 0) % 11;
  const c1 = r1 < 2 ? 0 : 11 - r1;
  d.push(c1);
  const r2 = d.reduce((acc, n, i) => acc + n * w2[i], 0) % 11;
  const c2 = r2 < 2 ? 0 : 11 - r2;
  d.push(c2);
  return d.join('');
}

async function run(): Promise<void> {
  const runtimeEnv = getServerEnv({ forceReload: true });
  assert.ok(
    runtimeEnv.isPostgresConfigured,
    'DATABASE_URL precisa estar configurada para executar os testes reais de cadastro de estabelecimentos.'
  );

  const pool = requirePostgresPool(runtimeEnv);
  const client = await pool.connect();

  const checksPassed: string[] = [];

  const makeActor = (label: string, explicitEmail?: string): TestActor => {
    const id = crypto.randomUUID();
    return {
      token: `onb-token-${label}-${id}`,
      user: {
        id,
        email: explicitEmail ?? `${label}.${id.slice(0, 8)}@onboarding.zapstore.local`,
        fullName: `Usuário ${label}`,
        phone: '(11) 99999-1111',
      },
    };
  };

  const platformOwner = makeActor('platformOwner');
  const selfServiceClient = makeActor('selfClient');
  const existingClient = makeActor('existingClient');
  const invitedClientEmail = `convidado.${crypto.randomBytes(4).toString('hex')}@onboarding.zapstore.local`;
  const invitedClient = makeActor('invitedClient', invitedClientEmail);
  const intruderClient = makeActor('intruderClient');

  const actorsByToken = new Map<string, VerifiedAuthUser>([
    [platformOwner.token, platformOwner.user],
    [selfServiceClient.token, selfServiceClient.user],
    [existingClient.token, existingClient.user],
    [invitedClient.token, invitedClient.user],
    [intruderClient.token, intruderClient.user],
  ]);

  let simulateMidTxFailureForSlug: string | null = null;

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
    onboardingOptions: {
      onAfterStoreInsert: async (_storeId, tx) => {
        if (!simulateMidTxFailureForSlug) return;
        const check = await tx.query<{ slug: string }>(
          `SELECT slug FROM public.stores WHERE slug = $1`,
          [simulateMidTxFailureForSlug]
        );
        if (check.rows.length > 0) {
          throw new Error('SIMULATED_MID_TRANSACTION_FAILURE');
        }
      },
    },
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

  const getErrorCode = (json: Record<string, unknown> | null): string | undefined => {
    return (json?.error as { code?: string } | undefined)?.code;
  };

  const insertAuthUser = async (actor: TestActor) => {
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
  };

  try {
    await client.query('BEGIN');

    // Cria usuários iniciais (note que invitedClient ainda NÃO existe neste momento!)
    for (const actor of [platformOwner, selfServiceClient, existingClient, intruderClient]) {
      await insertAuthUser(actor);
    }

    await client.query(
      `INSERT INTO public.platform_roles (user_id, role, status)
       VALUES ($1, 'platform_owner', 'active')`,
      [platformOwner.user.id]
    );

    const uniqueSuffix = crypto.randomBytes(3).toString('hex');
    const cnpj1 = generateValidTestCnpj(100001 + Math.floor(Math.random() * 500000));
    const cnpj2 = generateValidTestCnpj(600001 + Math.floor(Math.random() * 300000));
    const slugAuto = `hamburgueria-auto-${uniqueSuffix}`;
    const slugManualExisting = `boutique-manual-${uniqueSuffix}`;
    const slugManualInvited = `clinica-convite-${uniqueSuffix}`;
    const slugFailTx = `falha-atomica-${uniqueSuffix}`;

    // =========================================================================
    // CENÁRIO 1: Verificação de disponibilidade de slug + reservados + sugestões
    // =========================================================================
    const slugFree = await apiCall('GET', `/api/onboarding/slug-availability?slug=${slugAuto}`);
    assert.equal(slugFree.status, 200);
    assert.equal((slugFree.json?.data as { available: boolean }).available, true);

    const slugReserved = await apiCall('GET', `/api/onboarding/slug-availability?slug=admin`);
    assert.equal(slugReserved.status, 200);
    assert.equal((slugReserved.json?.data as { available: boolean; reason: string }).available, false);
    assert.equal((slugReserved.json?.data as { reason: string }).reason, 'reserved');

    const slugShort = await apiCall('GET', `/api/onboarding/slug-availability?slug=ab`);
    assert.equal(slugShort.status, 200);
    assert.equal((slugShort.json?.data as { available: boolean; reason: string }).reason, 'invalid_format');
    checksPassed.push('1_slug_availability_reserved_and_format_validated');

    // =========================================================================
    // CENÁRIO 2: MODELO 2 — Cadastro Automático (Self-Service)
    // =========================================================================
    const autoRes = await apiCall('POST', '/api/onboarding/self-service', {
      token: selfServiceClient.token,
      body: {
        commercialName: 'Hamburgueria Auto LTDA',
        responsibleName: 'Carlos Auto',
        email: selfServiceClient.user.email,
        phone: '(11) 98888-1122',
        businessDocument: cnpj1,
        segment: 'alimentacao',
        storeName: 'Hamburgueria Auto',
        slug: slugAuto,
        selectedPlanCode: 'pro',
        initialStatus: 'trial',
      },
    });
    assert.equal(
      autoRes.status,
      201,
      `Esperado 201 no cadastro automático: ${JSON.stringify(autoRes.json)}`
    );
    const autoData = autoRes.json?.data as {
      store: {
        id: string;
        slug: string;
        status: string;
        owner_id: string;
        onboarding_source: string;
        selected_plan_code: string;
        plan_activation_status: string;
        paid_features_enabled: boolean;
      };
      settings: { store_id: string; primary_color: string };
      ownerLinked: boolean;
      ownerRole: string;
      invitation: unknown;
    };

    assert.equal(autoData.store.slug, slugAuto);
    assert.equal(autoData.store.status, 'trial');
    assert.equal(autoData.store.owner_id, selfServiceClient.user.id);
    assert.equal(autoData.store.onboarding_source, 'self_service');
    assert.equal(autoData.store.selected_plan_code, 'pro');
    assert.equal(autoData.store.plan_activation_status, 'trial_limited');
    assert.equal(
      autoData.store.paid_features_enabled,
      false,
      'Recursos pagos NÃO podem ser liberados sem confirmação de assinatura'
    );
    assert.equal(autoData.ownerLinked, true);
    assert.equal(autoData.ownerRole, 'store_owner');
    assert.equal(autoData.settings.store_id, autoData.store.id);
    assert.equal(autoData.invitation, null);

    // Slug agora aparece como indisponível com sugestões
    const slugTaken = await apiCall('GET', `/api/onboarding/slug-availability?slug=${slugAuto}`);
    assert.equal((slugTaken.json?.data as { available: boolean; reason: string }).available, false);
    assert.equal((slugTaken.json?.data as { reason: string }).reason, 'already_taken');
    assert.ok((slugTaken.json?.data as { suggestions: string[] }).suggestions.length > 0);

    // Verifica contexto Multi-Tenant imediatamente funcional para o novo proprietário
    const ctxAuto = await apiCall('GET', `/api/stores/${autoData.store.id}/context`, {
      token: selfServiceClient.token,
    });
    assert.equal(ctxAuto.status, 200);
    assert.equal((ctxAuto.json?.data as { role: string }).role, 'store_owner');
    checksPassed.push('2_model2_self_service_onboarding_atomic_and_paid_locked');

    // =========================================================================
    // CENÁRIO 3: MODELO 1 — Cadastro Manual (conta existente + convite seguro)
    // =========================================================================
    // 3A. Cliente já possui conta -> associa diretamente como store_owner
    const manualExistingRes = await apiCall('POST', '/api/onboarding/manual', {
      token: platformOwner.token,
      body: {
        commercialName: 'Boutique Manual ME',
        responsibleName: 'Marina Manual',
        email: existingClient.user.email,
        phone: '(21) 97777-3344',
        businessDocument: cnpj2,
        segment: 'moda',
        storeName: 'Boutique Manual',
        slug: slugManualExisting,
        selectedPlanCode: 'enterprise',
        initialStatus: 'pending_setup',
      },
    });
    assert.equal(
      manualExistingRes.status,
      201,
      `Esperado 201 no cadastro manual (cliente existente): ${JSON.stringify(manualExistingRes.json)}`
    );
    const manualExistingData = manualExistingRes.json?.data as {
      store: {
        id: string;
        status: string;
        owner_id: string;
        onboarding_source: string;
        paid_features_enabled: boolean;
        plan_activation_status: string;
      };
      ownerLinked: boolean;
      ownerRole: string;
    };
    assert.equal(manualExistingData.store.status, 'pending_setup');
    assert.equal(manualExistingData.store.owner_id, existingClient.user.id);
    assert.equal(manualExistingData.store.onboarding_source, 'manual');
    assert.equal(manualExistingData.store.paid_features_enabled, false);
    assert.equal(manualExistingData.store.plan_activation_status, 'pending_payment');
    assert.equal(manualExistingData.ownerLinked, true);
    assert.equal(manualExistingData.ownerRole, 'store_owner');

    // 3B. Cliente ainda NÃO tem conta -> loja nasce em pending_setup + gera convite SHA-256
    const manualInviteRes = await apiCall('POST', '/api/onboarding/manual', {
      token: platformOwner.token,
      body: {
        commercialName: 'Clínica Convite SA',
        responsibleName: 'Dra. Beatriz Convite',
        email: invitedClientEmail,
        phone: '(31) 96666-5566',
        segment: 'saude',
        storeName: 'Clínica Convite',
        slug: slugManualInvited,
        selectedPlanCode: 'starter',
      },
    });
    assert.equal(
      manualInviteRes.status,
      201,
      `Esperado 201 no cadastro manual com convite: ${JSON.stringify(manualInviteRes.json)}`
    );
    const manualInviteData = manualInviteRes.json?.data as {
      store: { id: string; status: string; owner_id: string | null; owner_activation_status: string };
      ownerLinked: boolean;
      invitation: { id: string; activationToken: string; invitedEmail: string };
    };
    assert.equal(manualInviteData.store.status, 'pending_setup');
    assert.equal(manualInviteData.store.owner_id, null);
    assert.equal(manualInviteData.store.owner_activation_status, 'pending_invite');
    assert.equal(manualInviteData.ownerLinked, false);
    assert.ok(manualInviteData.invitation?.activationToken?.length === 64);

    // Confirma no banco que apenas o hash SHA-256 foi salvo (nunca o token em texto puro)
    const invRow = await client.query<{ token_hash: string }>(
      `SELECT token_hash FROM public.store_owner_invitations WHERE id = $1`,
      [manualInviteData.invitation.id]
    );
    const expectedHash = crypto
      .createHash('sha256')
      .update(manualInviteData.invitation.activationToken)
      .digest('hex');
    assert.equal(invRow.rows[0]?.token_hash, expectedHash);
    assert.notEqual(invRow.rows[0]?.token_hash, manualInviteData.invitation.activationToken);

    // 3C. Preview seguro do convite + bloqueio de outro usuário + ativação real + uso único
    const previewRes = await apiCall(
      'GET',
      `/api/onboarding/invitations/${manualInviteData.invitation.activationToken}`
    );
    assert.equal(previewRes.status, 200);
    assert.equal((previewRes.json?.data as { storeSlug: string }).storeSlug, slugManualInvited);
    assert.ok((previewRes.json?.data as { maskedEmail: string }).maskedEmail.includes('*'));

    // Usuário intruso (outro e-mail) tenta aceitar convite -> 403 INVITATION_EMAIL_MISMATCH
    const intruderAccept = await apiCall(
      'POST',
      `/api/onboarding/invitations/${manualInviteData.invitation.activationToken}/accept`,
      { token: intruderClient.token }
    );
    assert.equal(intruderAccept.status, 403);
    assert.equal(getErrorCode(intruderAccept.json), 'INVITATION_EMAIL_MISMATCH');

    // Agora o cliente convidado cria a conta e aceita o convite
    await insertAuthUser(invitedClient);
    const acceptRes = await apiCall(
      'POST',
      `/api/onboarding/invitations/${manualInviteData.invitation.activationToken}/accept`,
      { token: invitedClient.token }
    );
    assert.equal(
      acceptRes.status,
      200,
      `Esperado 200 ao aceitar convite com e-mail correto: ${JSON.stringify(acceptRes.json)}`
    );
    const acceptedData = acceptRes.json?.data as {
      store: { id: string; owner_id: string; status: string; paid_features_enabled: boolean };
      role: string;
    };
    assert.equal(acceptedData.store.owner_id, invitedClient.user.id);
    assert.equal(acceptedData.store.status, 'trial');
    assert.equal(acceptedData.store.paid_features_enabled, false);
    assert.equal(acceptedData.role, 'store_owner');

    // Tentativa de reutilizar o mesmo token -> 409 INVITATION_ALREADY_ACCEPTED
    const reuseRes = await apiCall(
      'POST',
      `/api/onboarding/invitations/${manualInviteData.invitation.activationToken}/accept`,
      { token: invitedClient.token }
    );
    assert.equal(reuseRes.status, 409);
    assert.equal(getErrorCode(reuseRes.json), 'INVITATION_ALREADY_ACCEPTED');
    checksPassed.push('3_model1_manual_onboarding_and_secure_single_use_invite');

    // =========================================================================
    // CENÁRIO 4: Proteção contra cadastros duplicados (slug, CPF/CNPJ, nome comercial)
    // =========================================================================
    // Slug duplicado
    const dupSlugRes = await apiCall('POST', '/api/onboarding/self-service', {
      token: intruderClient.token,
      body: {
        commercialName: 'Outra Empresa LTDA',
        responsibleName: 'Outro Dono',
        email: intruderClient.user.email,
        phone: '(11) 95555-0000',
        segment: 'varejo',
        storeName: 'Outra Loja',
        slug: slugAuto,
      },
    });
    assert.equal(dupSlugRes.status, 409);
    assert.equal(getErrorCode(dupSlugRes.json), 'SLUG_ALREADY_EXISTS');

    // Documento (CNPJ) duplicado
    const dupDocRes = await apiCall('POST', '/api/onboarding/self-service', {
      token: intruderClient.token,
      body: {
        commercialName: 'Empresa CNPJ Clonado',
        responsibleName: 'Outro Dono',
        email: intruderClient.user.email,
        phone: '(11) 95555-0000',
        businessDocument: cnpj1,
        segment: 'varejo',
        storeName: 'Loja CNPJ Clonado',
        slug: `loja-cnpj-dup-${uniqueSuffix}`,
      },
    });
    assert.equal(dupDocRes.status, 409);
    assert.equal(getErrorCode(dupDocRes.json), 'DUPLICATE_DOCUMENT');

    // Mesmo proprietário repetindo o mesmo nome comercial
    const dupOwnerCommercial = await apiCall('POST', '/api/onboarding/self-service', {
      token: selfServiceClient.token,
      body: {
        commercialName: 'Hamburgueria Auto LTDA',
        responsibleName: 'Carlos Auto',
        email: selfServiceClient.user.email,
        phone: '(11) 98888-1122',
        segment: 'alimentacao',
        storeName: 'Hamburgueria Auto Filial',
        slug: `hamburgueria-auto-2-${uniqueSuffix}`,
      },
    });
    assert.equal(dupOwnerCommercial.status, 409);
    assert.equal(getErrorCode(dupOwnerCommercial.json), 'DUPLICATE_STORE_REGISTRATION');
    checksPassed.push('4_duplicate_slug_document_and_owner_registration_blocked');

    // =========================================================================
    // CENÁRIO 5: Permissões e proteção contra escalação de privilégio
    // =========================================================================
    // Não autenticado
    const unauthAuto = await apiCall('POST', '/api/onboarding/self-service', { body: {} });
    assert.equal(unauthAuto.status, 401);

    const unauthManual = await apiCall('POST', '/api/onboarding/manual', { body: {} });
    assert.equal(unauthManual.status, 401);

    // Usuário comum / store_owner tentando usar cadastro manual (restrito a platform_owner)
    const forbiddenManual = await apiCall('POST', '/api/onboarding/manual', {
      token: selfServiceClient.token,
      body: {
        commercialName: 'Tentativa Indevida',
        responsibleName: 'Carlos',
        email: 'x@test.local',
        phone: '(11) 91111-2222',
        segment: 'outros',
        storeName: 'Loja Indevida',
        slug: `indevida-${uniqueSuffix}`,
      },
    });
    assert.equal(forbiddenManual.status, 403);

    // Tentativa de escolher papel administrativo / platform_owner no cadastro público
    const escalateRoleRes = await apiCall('POST', '/api/onboarding/self-service', {
      token: intruderClient.token,
      body: {
        commercialName: 'Tentativa Escalação',
        responsibleName: 'Intruso',
        email: intruderClient.user.email,
        phone: '(11) 95555-1111',
        segment: 'outros',
        storeName: 'Loja Escalação',
        slug: `escalacao-${uniqueSuffix}`,
        role: 'platform_owner',
      },
    });
    assert.equal(escalateRoleRes.status, 403);
    assert.equal(getErrorCode(escalateRoleRes.json), 'PRIVILEGE_ESCALATION_FORBIDDEN');

    // Tentativa de liberar recursos pagos sem assinatura confirmada
    const unlockPaidRes = await apiCall('POST', '/api/onboarding/self-service', {
      token: intruderClient.token,
      body: {
        commercialName: 'Tentativa Plano Pago',
        responsibleName: 'Intruso',
        email: intruderClient.user.email,
        phone: '(11) 95555-1111',
        segment: 'outros',
        storeName: 'Loja Plano Pago',
        slug: `plano-pago-${uniqueSuffix}`,
        selectedPlanCode: 'enterprise',
        paidFeaturesEnabled: true,
      },
    });
    assert.equal(unlockPaidRes.status, 403);
    assert.equal(getErrorCode(unlockPaidRes.json), 'PAID_FEATURES_LOCKED');

    // Tentativa de forçar status 'active' pulando pending_setup/trial
    const forceActiveRes = await apiCall('POST', '/api/onboarding/self-service', {
      token: intruderClient.token,
      body: {
        commercialName: 'Tentativa Status Active',
        responsibleName: 'Intruso',
        email: intruderClient.user.email,
        phone: '(11) 95555-1111',
        segment: 'outros',
        storeName: 'Loja Status Active',
        slug: `status-active-${uniqueSuffix}`,
        initialStatus: 'active',
      },
    });
    assert.equal(forceActiveRes.status, 400);
    assert.equal(getErrorCode(forceActiveRes.json), 'INVALID_INITIAL_STATUS');

    // Confirma que intruderClient não ganhou platform_owner no banco
    const intruderPlatformRole = await client.query(
      `SELECT role FROM public.platform_roles WHERE user_id = $1`,
      [intruderClient.user.id]
    );
    assert.equal(intruderPlatformRole.rows.length, 0);
    checksPassed.push('5_permissions_and_privilege_escalation_blocked');

    // =========================================================================
    // CENÁRIO 6: Falhas de validação e atomicidade transacional (zero órfãos)
    // =========================================================================
    const invalidFieldsRes = await apiCall('POST', '/api/onboarding/self-service', {
      token: intruderClient.token,
      body: {
        commercialName: 'A',
        responsibleName: '',
        email: 'email-invalido',
        phone: '123',
        businessDocument: '111.111.111-11',
        segment: 'segmento_fake',
        storeName: 'X',
        slug: 'admin',
      },
    });
    assert.equal(invalidFieldsRes.status, 400);
    assert.equal(getErrorCode(invalidFieldsRes.json), 'VALIDATION_ERROR');

    // Simula erro inesperado no meio da criação da loja -> transação deve fazer ROLLBACK integral
    simulateMidTxFailureForSlug = slugFailTx;
    const failedTxRes = await apiCall('POST', '/api/onboarding/self-service', {
      token: intruderClient.token,
      body: {
        commercialName: 'Loja Falha Atômica LTDA',
        responsibleName: 'Teste Rollback',
        email: intruderClient.user.email,
        phone: '(11) 94444-3333',
        segment: 'servicos',
        storeName: 'Loja Falha Atômica',
        slug: slugFailTx,
        selectedPlanCode: 'starter',
      },
    });
    simulateMidTxFailureForSlug = null;
    assert.equal(failedTxRes.status, 500);

    // Confirma ZERO registros incompletos/órfãos deixados no banco
    const orphanStore = await client.query(`SELECT id FROM public.stores WHERE slug = $1`, [
      slugFailTx,
    ]);
    assert.equal(
      orphanStore.rows.length,
      0,
      'Rollback transacional deve remover completamente a loja em caso de falha intermediária'
    );
    checksPassed.push('6_validation_errors_and_atomic_rollback_verified');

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
  console.error('[test:onboarding] Falha nos testes de cadastro de estabelecimentos:', error);
  process.exit(1);
});
