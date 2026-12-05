import crypto from 'node:crypto';
import type { Pool, PoolClient } from 'pg';
import type {
  AuthAccessContext,
  OnboardingPlanCatalogItem,
  OwnerInvitationStatus,
  PlanActivationStatus,
  PlanCode,
  SlugAvailabilityResult,
  StoreOnboardingResult,
  StoreOwnerInvitationPreview,
  StoreOwnerInvitationSummary,
  StoreRecord,
  StoreSegment,
  StoreSettingsRecord,
  TenantStatus,
} from '../../packages/shared-types/saas.ts';
import {
  isReservedStoreSlug,
  isValidSlug,
  normalizeSlug,
  sanitizePhone,
  validateStoreOnboardingInput,
} from '../../packages/validation/index.ts';
import { getServerEnv, type ServerEnvConfig } from '../config/env.ts';
import { requirePostgresPool } from '../db/postgres.ts';
import { HttpError } from '../middleware/errorHandler.ts';
import type { SqlQueryable } from './authService.ts';

export interface StoreOnboardingServiceOptions {
  env?: ServerEnvConfig;
  db?: SqlQueryable;
  /**
   * Hook opcional apenas para testes de atomicidade transacional (simulação de falha intermediária).
   */
  onAfterStoreInsert?: (storeId: string, tx: SqlQueryable) => Promise<void>;
}

export const ONBOARDING_PLAN_CATALOG: readonly OnboardingPlanCatalogItem[] = [
  {
    code: 'free',
    name: 'Gratuito',
    description: 'Ideal para iniciar seu catálogo digital e estruturar pedidos via WhatsApp.',
    monthlyPriceCents: 0,
    isPaid: false,
    trialDays: 0,
    highlights: ['Catálogo digital público', 'Pedidos via WhatsApp', 'Personalização básica'],
  },
  {
    code: 'starter',
    name: 'Starter',
    description: 'Para lojas em crescimento com período de avaliação e configuração guiada.',
    monthlyPriceCents: 4990,
    isPaid: true,
    trialDays: 14,
    highlights: ['Avaliação gratuita de 14 dias', 'Gestão de equipe', 'Cupons e fidelidade após assinatura'],
  },
  {
    code: 'pro',
    name: 'Pro',
    description: 'Operação completa com domínio próprio e recursos avançados após confirmação da assinatura.',
    monthlyPriceCents: 9990,
    isPaid: true,
    trialDays: 14,
    highlights: ['Avaliação gratuita de 14 dias', 'Domínio personalizado (após assinatura)', 'Recursos avançados'],
  },
  {
    code: 'enterprise',
    name: 'Enterprise',
    description: 'Estrutura sob medida para operações multi-unidade com implantação assistida.',
    monthlyPriceCents: 24990,
    isPaid: true,
    trialDays: 14,
    highlights: ['Implantação assistida', 'Limites expandidos após assinatura', 'Suporte prioritário'],
  },
] as const;

const SEGMENT_DEFAULT_COLORS: Record<
  StoreSegment,
  { primary: string; secondary: string; accent: string }
> = {
  alimentacao: { primary: '#d92d20', secondary: '#111827', accent: '#16a34a' },
  moda: { primary: '#111827', secondary: '#374151', accent: '#c026d3' },
  servicos: { primary: '#1d4ed8', secondary: '#0f172a', accent: '#0ea5e9' },
  varejo: { primary: '#0012d5', secondary: '#111827', accent: '#16a34a' },
  saude: { primary: '#0f766e', secondary: '#134e4a', accent: '#10b981' },
  beleza: { primary: '#be185d', secondary: '#1f2937', accent: '#f43f5e' },
  outros: { primary: '#0012d5', secondary: '#111827', accent: '#16a34a' },
};

const INVITATION_EXPIRATION_DAYS = 7;

function isPool(db: SqlQueryable): db is Pool {
  return (
    typeof (db as Pool).connect === 'function' &&
    typeof (db as PoolClient).release !== 'function'
  );
}

function hashInvitationToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) return '***';
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}${'*'.repeat(Math.max(2, local.length - visible.length))}@${domain}`;
}

function computePlanActivationState(
  selectedPlanCode: PlanCode,
  initialStatus: 'pending_setup' | 'trial'
): {
  planActivationStatus: PlanActivationStatus;
  paidFeaturesEnabled: false;
  trialEndsAt: string | null;
  planNotice: string;
} {
  const plan = ONBOARDING_PLAN_CATALOG.find((p) => p.code === selectedPlanCode);
  if (!plan || !plan.isPaid) {
    return {
      planActivationStatus: 'free',
      paidFeaturesEnabled: false,
      trialEndsAt: null,
      planNotice: 'Plano gratuito selecionado. Recursos pagos permanecem bloqueados.',
    };
  }

  if (initialStatus === 'trial') {
    const trialEnds = new Date(Date.now() + plan.trialDays * 24 * 60 * 60 * 1000).toISOString();
    return {
      planActivationStatus: 'trial_limited',
      paidFeaturesEnabled: false,
      trialEndsAt: trialEnds,
      planNotice: `Loja iniciada em avaliação (${plan.trialDays} dias) para o plano ${plan.name}. Recursos pagos só serão liberados após confirmação da assinatura.`,
    };
  }

  return {
    planActivationStatus: 'pending_payment',
    paidFeaturesEnabled: false,
    trialEndsAt: null,
    planNotice: `Loja criada em configuração inicial (pending_setup) para o plano ${plan.name}. Recursos pagos permanecem bloqueados até confirmação da assinatura.`,
  };
}

function assertNoForbiddenEscalationFields(body: Record<string, unknown>, isManual: boolean): void {
  const forbiddenRoleKeys = ['role', 'platformRole', 'platform_role', 'isPlatformOwner'];
  for (const key of forbiddenRoleKeys) {
    if (body[key] !== undefined && body[key] !== null && body[key] !== '') {
      throw new HttpError(
        403,
        'PRIVILEGE_ESCALATION_FORBIDDEN',
        'Não é permitido escolher papel administrativo ou solicitar platform_owner no cadastro.'
      );
    }
  }

  if (body.paidFeaturesEnabled === true || body.paid_features_enabled === true) {
    throw new HttpError(
      403,
      'PAID_FEATURES_LOCKED',
      'Recursos pagos não podem ser liberados no cadastro antes da confirmação da assinatura.'
    );
  }

  if (body.planActivationStatus === 'active_paid' || body.plan_activation_status === 'active_paid') {
    throw new HttpError(
      403,
      'PAID_FEATURES_LOCKED',
      'A ativação de plano pago exige confirmação de assinatura pelo servidor.'
    );
  }

  if (!isManual) {
    if (body.ownerId !== undefined || body.owner_id !== undefined) {
      throw new HttpError(
        403,
        'OWNER_OVERRIDE_FORBIDDEN',
        'No cadastro automático, a loja é sempre associada à conta autenticada.'
      );
    }
    if (body.status === 'active' || body.initialStatus === 'active') {
      throw new HttpError(
        400,
        'INVALID_INITIAL_STATUS',
        'No cadastro automático, o estabelecimento inicia em pending_setup ou trial.'
      );
    }
  } else if (body.status === 'active' || body.initialStatus === 'active') {
    throw new HttpError(
      400,
      'INVALID_INITIAL_STATUS',
      'No cadastro inicial sem cobrança confirmada, utilize pending_setup ou trial.'
    );
  }
}

/**
 * Serviço confiável e transacional de cadastro de estabelecimentos (Etapa 3.2):
 * - Modelo 1 (Manual): platform_owner cadastra loja para um cliente (vinculando conta existente ou emitindo convite seguro)
 * - Modelo 2 (Automático / Self-Service): cliente autenticado cria o próprio estabelecimento
 * - Verificação de slug disponível + sugestões
 * - Convite seguro com token SHA-256, expiração e uso único
 */
export function createStoreOnboardingService(options: StoreOnboardingServiceOptions = {}) {
  const getEnv = () => options.env ?? getServerEnv();
  const getDb = (): SqlQueryable =>
    options.db ?? (requirePostgresPool(getEnv()) as Pool | PoolClient);

  const withAtomicTransaction = async <T>(fn: (tx: SqlQueryable) => Promise<T>): Promise<T> => {
    const db = getDb();
    if (isPool(db)) {
      const client = await db.connect();
      try {
        await client.query('BEGIN');
        const result = await fn(client);
        await client.query('COMMIT');
        return result;
      } catch (error) {
        await client.query('ROLLBACK').catch(() => undefined);
        throw error;
      } finally {
        client.release();
      }
    }

    // PoolClient já dentro de transação externa (ex.: testes) usa SAVEPOINT para atomicidade real
    const spName = `sp_onboarding_${crypto.randomBytes(6).toString('hex')}`;
    await db.query(`SAVEPOINT ${spName}`);
    try {
      const result = await fn(db);
      await db.query(`RELEASE SAVEPOINT ${spName}`);
      return result;
    } catch (error) {
      await db.query(`ROLLBACK TO SAVEPOINT ${spName}`).catch(() => undefined);
      await db.query(`RELEASE SAVEPOINT ${spName}`).catch(() => undefined);
      throw error;
    }
  };

  const getPlanCatalog = (): readonly OnboardingPlanCatalogItem[] => ONBOARDING_PLAN_CATALOG;

  const checkSlugAvailability = async (rawSlug: string): Promise<SlugAvailabilityResult> => {
    const normalizedSlug = normalizeSlug(rawSlug || '');

    if (!normalizedSlug || normalizedSlug.length < 3 || normalizedSlug.length > 63) {
      return {
        slug: rawSlug,
        normalizedSlug,
        available: false,
        reason: 'invalid_format',
        suggestions: [],
      };
    }

    if (isReservedStoreSlug(normalizedSlug)) {
      return {
        slug: rawSlug,
        normalizedSlug,
        available: false,
        reason: 'reserved',
        suggestions: [`${normalizedSlug}-loja`, `${normalizedSlug}-oficial`, `${normalizedSlug}-br`],
      };
    }

    if (!isValidSlug(normalizedSlug)) {
      return {
        slug: rawSlug,
        normalizedSlug,
        available: false,
        reason: 'invalid_format',
        suggestions: [],
      };
    }

    const db = getDb();
    const existing = await db.query<{ slug: string }>(
      `SELECT slug FROM public.stores WHERE lower(slug) = lower($1) LIMIT 1`,
      [normalizedSlug]
    );

    if (existing.rows.length === 0) {
      return {
        slug: rawSlug,
        normalizedSlug,
        available: true,
        suggestions: [],
      };
    }

    const candidates = [
      `${normalizedSlug}-oficial`,
      `${normalizedSlug}-loja`,
      `${normalizedSlug}-1`,
      `${normalizedSlug}-2`,
    ].filter((c) => isValidSlug(c));

    const takenRes = await db.query<{ slug: string }>(
      `SELECT lower(slug) AS slug FROM public.stores WHERE lower(slug) = ANY($1::text[])`,
      [candidates]
    );
    const takenSet = new Set(takenRes.rows.map((r) => r.slug));
    const suggestions = candidates.filter((c) => !takenSet.has(c)).slice(0, 3);

    return {
      slug: rawSlug,
      normalizedSlug,
      available: false,
      reason: 'already_taken',
      suggestions,
    };
  };

  const checkDuplicateConstraints = async (
    tx: SqlQueryable,
    params: {
      slug: string;
      businessDocument: string | null;
      ownerUserId: string | null;
      commercialName: string;
    }
  ): Promise<void> => {
    const slugRes = await tx.query<{ id: string }>(
      `SELECT id FROM public.stores WHERE lower(slug) = lower($1) LIMIT 1`,
      [params.slug]
    );
    if (slugRes.rows.length > 0) {
      throw new HttpError(
        409,
        'SLUG_ALREADY_EXISTS',
        'Este slug já está em uso por outro estabelecimento. Escolha outro identificador.'
      );
    }

    if (params.businessDocument) {
      const docRes = await tx.query<{ id: string }>(
        `SELECT id
         FROM public.stores
         WHERE business_document = $1
           AND status <> 'canceled'
         LIMIT 1`,
        [params.businessDocument]
      );
      if (docRes.rows.length > 0) {
        throw new HttpError(
          409,
          'DUPLICATE_DOCUMENT',
          'Já existe um estabelecimento ativo ou em configuração cadastrado com este CPF/CNPJ.'
        );
      }
    }

    if (params.ownerUserId) {
      const dupNameRes = await tx.query<{ id: string }>(
        `SELECT id
         FROM public.stores
         WHERE owner_id = $1
           AND lower(btrim(COALESCE(commercial_name, name))) = lower(btrim($2))
           AND status <> 'canceled'
         LIMIT 1`,
        [params.ownerUserId, params.commercialName]
      );
      if (dupNameRes.rows.length > 0) {
        throw new HttpError(
          409,
          'DUPLICATE_STORE_REGISTRATION',
          'Você já possui um estabelecimento cadastrado com este nome comercial.'
        );
      }
    }
  };

  const mapPgConstraintError = (error: unknown): never => {
    const pgErr = error as { code?: string; constraint?: string };
    if (pgErr?.code === '23505') {
      if (pgErr.constraint?.includes('slug')) {
        throw new HttpError(409, 'SLUG_ALREADY_EXISTS', 'Este slug já está em uso.');
      }
      if (pgErr.constraint?.includes('business_document')) {
        throw new HttpError(
          409,
          'DUPLICATE_DOCUMENT',
          'Já existe um estabelecimento cadastrado com este CPF/CNPJ.'
        );
      }
      if (pgErr.constraint?.includes('invitations')) {
        throw new HttpError(
          409,
          'INVITATION_ALREADY_PENDING',
          'Já existe um convite pendente para este e-mail nesta loja.'
        );
      }
      throw new HttpError(409, 'DUPLICATE_REGISTRATION', 'Cadastro duplicado detectado.');
    }
    throw error;
  };

  const createStoreAndInitialSettingsTx = async (
    tx: SqlQueryable,
    params: {
      commercialName: string;
      responsibleName: string;
      email: string;
      phone: string;
      businessDocument: string | null;
      segment: StoreSegment;
      storeName: string;
      slug: string;
      selectedPlanCode: PlanCode;
      initialStatus: 'pending_setup' | 'trial';
      onboardingSource: 'manual' | 'self_service';
      ownerId: string | null;
      ownerActivationStatus: 'active' | 'pending_invite';
      createdBy: string;
    }
  ): Promise<{
    store: StoreRecord;
    settings: StoreSettingsRecord;
    planNotice: string;
  }> => {
    const planState = computePlanActivationState(params.selectedPlanCode, params.initialStatus);

    const storeRes = await tx.query<StoreRecord>(
      `INSERT INTO public.stores (
         name,
         slug,
         status,
         owner_id,
         commercial_name,
         responsible_name,
         contact_email,
         contact_phone,
         business_document,
         segment,
         onboarding_source,
         selected_plan_code,
         plan_activation_status,
         paid_features_enabled,
         trial_ends_at,
         owner_activation_status,
         created_by
       )
       VALUES (
         $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, false, $14, $15, $16
       )
       RETURNING
         id, name, slug, status, owner_id,
         commercial_name, responsible_name, contact_email, contact_phone,
         business_document, segment, onboarding_source,
         selected_plan_code, plan_activation_status, paid_features_enabled,
         trial_ends_at::text, owner_activation_status, created_by,
         created_at::text, updated_at::text`,
      [
        params.storeName,
        params.slug,
        params.initialStatus,
        params.ownerId,
        params.commercialName,
        params.responsibleName,
        params.email,
        params.phone,
        params.businessDocument,
        params.segment,
        params.onboardingSource,
        params.selectedPlanCode,
        planState.planActivationStatus,
        planState.trialEndsAt,
        params.ownerActivationStatus,
        params.createdBy,
      ]
    );

    const store = storeRes.rows[0];
    if (!store) {
      throw new HttpError(500, 'STORE_CREATION_FAILED', 'Falha ao criar registro do estabelecimento.');
    }

    if (options.onAfterStoreInsert) {
      await options.onAfterStoreInsert(store.id, tx);
    }

    // Garante associação explícita do proprietário como store_owner (nunca platform_owner)
    if (params.ownerId) {
      await tx.query(
        `INSERT INTO public.store_members (store_id, user_id, role, status)
         VALUES ($1, $2, 'store_owner', 'active')
         ON CONFLICT (store_id, user_id) DO UPDATE
         SET role = 'store_owner',
             status = 'active',
             updated_at = now()`,
        [store.id, params.ownerId]
      );
    }

    // Cria/atualiza configurações iniciais completas do estabelecimento
    const palette = SEGMENT_DEFAULT_COLORS[params.segment] ?? SEGMENT_DEFAULT_COLORS.outros;
    const generalConfig = {
      commercialName: params.commercialName,
      responsibleName: params.responsibleName,
      contactEmail: params.email,
      whatsapp: sanitizePhone(params.phone),
      segment: params.segment,
      onboardingCompleted: params.initialStatus !== 'pending_setup',
      selectedPlanCode: params.selectedPlanCode,
      paidFeaturesEnabled: false,
      currency: 'BRL',
      timezone: 'America/Sao_Paulo',
    };
    const appearanceConfig = {
      headerStyle: 'solid',
      cardRadius: 'lg',
      showCategoryIcons: true,
    };

    const settingsRes = await tx.query<StoreSettingsRecord>(
      `INSERT INTO public.store_settings (
         store_id,
         primary_color,
         secondary_color,
         accent_color,
         font_family,
         appearance_config,
         general_config
       )
       VALUES ($1, $2, $3, $4, 'DM Sans', $5::jsonb, $6::jsonb)
       ON CONFLICT (store_id) DO UPDATE
       SET primary_color = EXCLUDED.primary_color,
           secondary_color = EXCLUDED.secondary_color,
           accent_color = EXCLUDED.accent_color,
           appearance_config = EXCLUDED.appearance_config,
           general_config = EXCLUDED.general_config,
           updated_at = now()
       RETURNING
         id, store_id, logo_url, primary_color, secondary_color, accent_color,
         font_family, appearance_config, general_config, created_at::text, updated_at::text`,
      [
        store.id,
        palette.primary,
        palette.secondary,
        palette.accent,
        JSON.stringify(appearanceConfig),
        JSON.stringify(generalConfig),
      ]
    );

    const settings = settingsRes.rows[0];
    if (!settings) {
      throw new HttpError(
        500,
        'STORE_SETTINGS_CREATION_FAILED',
        'Falha ao criar configurações iniciais do estabelecimento.'
      );
    }

    return { store, settings, planNotice: planState.planNotice };
  };

  /**
   * MODELO 2 — CADASTRO AUTOMÁTICO (Self-Service pelo cliente autenticado)
   */
  const createStoreSelfService = async (
    actor: AuthAccessContext,
    rawBody: Record<string, unknown>
  ): Promise<StoreOnboardingResult> => {
    assertNoForbiddenEscalationFields(rawBody, false);

    // No self-service, o e-mail de contato padrão é o e-mail autenticado (se não fornecido)
    const validation = validateStoreOnboardingInput({
      ...rawBody,
      email:
        typeof rawBody.email === 'string' && rawBody.email.trim().length > 0
          ? rawBody.email
          : actor.user.email,
      responsibleName:
        typeof rawBody.responsibleName === 'string' && rawBody.responsibleName.trim().length > 0
          ? rawBody.responsibleName
          : actor.user.fullName,
    });

    if (!validation.valid || !validation.normalized) {
      throw new HttpError(400, 'VALIDATION_ERROR', validation.errors[0] || 'Dados inválidos.', {
        errors: validation.errors,
        fieldErrors: validation.fieldErrors,
      });
    }

    const data = validation.normalized;

    try {
      return await withAtomicTransaction(async (tx) => {
        await checkDuplicateConstraints(tx, {
          slug: data.slug,
          businessDocument: data.businessDocument,
          ownerUserId: actor.user.id,
          commercialName: data.commercialName,
        });

        // Garante perfil do usuário atualizado com nome/telefone do responsável
        await tx.query(
          `INSERT INTO public.profiles (id, full_name, phone)
           VALUES ($1, $2, $3)
           ON CONFLICT (id) DO UPDATE
           SET full_name = COALESCE(NULLIF(btrim(EXCLUDED.full_name), ''), public.profiles.full_name),
               phone = COALESCE(NULLIF(btrim(EXCLUDED.phone), ''), public.profiles.phone),
               updated_at = now()`,
          [actor.user.id, data.responsibleName, data.phone]
        );

        const { store, settings, planNotice } = await createStoreAndInitialSettingsTx(tx, {
          commercialName: data.commercialName,
          responsibleName: data.responsibleName,
          email: data.email,
          phone: data.phone,
          businessDocument: data.businessDocument,
          segment: data.segment,
          storeName: data.storeName,
          slug: data.slug,
          selectedPlanCode: data.selectedPlanCode,
          initialStatus: data.initialStatus,
          onboardingSource: 'self_service',
          ownerId: actor.user.id,
          ownerActivationStatus: 'active',
          createdBy: actor.user.id,
        });

        return {
          store,
          settings,
          ownerLinked: true,
          ownerRole: 'store_owner',
          invitation: null,
          planNotice,
        };
      });
    } catch (error) {
      if (error instanceof HttpError) throw error;
      return mapPgConstraintError(error);
    }
  };

  /**
   * MODELO 1 — CADASTRO MANUAL (exclusivo para platform_owner)
   */
  const createStoreManual = async (
    actor: AuthAccessContext,
    rawBody: Record<string, unknown>
  ): Promise<StoreOnboardingResult> => {
    if (actor.platformRole !== 'platform_owner') {
      throw new HttpError(
        403,
        'PLATFORM_OWNER_REQUIRED',
        'Apenas o proprietário da plataforma (platform_owner) pode executar o cadastro manual de estabelecimentos.'
      );
    }

    assertNoForbiddenEscalationFields(rawBody, true);

    const validation = validateStoreOnboardingInput({
      ...rawBody,
      initialStatus:
        rawBody.initialStatus !== undefined && rawBody.initialStatus !== ''
          ? rawBody.initialStatus
          : 'pending_setup',
    });

    if (!validation.valid || !validation.normalized) {
      throw new HttpError(400, 'VALIDATION_ERROR', validation.errors[0] || 'Dados inválidos.', {
        errors: validation.errors,
        fieldErrors: validation.fieldErrors,
      });
    }

    const data = validation.normalized;
    const generateInviteIfUnregistered = rawBody.generateInviteIfUnregistered !== false;

    try {
      return await withAtomicTransaction(async (tx) => {
        // Verifica se o cliente já possui conta no Supabase Auth
        const existingAuthUserRes = await tx.query<{ id: string }>(
          `SELECT id
           FROM auth.users
           WHERE lower(email) = lower($1)
           LIMIT 1`,
          [data.email]
        );
        const existingOwnerId = existingAuthUserRes.rows[0]?.id ?? null;

        await checkDuplicateConstraints(tx, {
          slug: data.slug,
          businessDocument: data.businessDocument,
          ownerUserId: existingOwnerId,
          commercialName: data.commercialName,
        });

        if (existingOwnerId) {
          // Garante que public.profiles exista para o usuário localizado em auth.users
          await tx.query(
            `INSERT INTO public.profiles (id, full_name, phone)
             VALUES ($1, $2, $3)
             ON CONFLICT (id) DO UPDATE
             SET full_name = COALESCE(NULLIF(btrim(public.profiles.full_name), ''), EXCLUDED.full_name),
                 phone = COALESCE(public.profiles.phone, EXCLUDED.phone),
                 updated_at = now()`,
            [existingOwnerId, data.responsibleName, data.phone]
          );

          const { store, settings, planNotice } = await createStoreAndInitialSettingsTx(tx, {
            commercialName: data.commercialName,
            responsibleName: data.responsibleName,
            email: data.email,
            phone: data.phone,
            businessDocument: data.businessDocument,
            segment: data.segment,
            storeName: data.storeName,
            slug: data.slug,
            selectedPlanCode: data.selectedPlanCode,
            initialStatus: data.initialStatus,
            onboardingSource: 'manual',
            ownerId: existingOwnerId,
            ownerActivationStatus: 'active',
            createdBy: actor.user.id,
          });

          return {
            store,
            settings,
            ownerLinked: true,
            ownerRole: 'store_owner',
            invitation: null,
            planNotice,
          };
        }

        if (!generateInviteIfUnregistered) {
          throw new HttpError(
            404,
            'OWNER_ACCOUNT_NOT_FOUND',
            'Nenhum usuário encontrado com este e-mail. Habilite o envio de convite seguro de ativação.'
          );
        }

        // Cliente ainda não tem conta: loja nasce em pending_setup aguardando ativação via convite seguro
        const { store, settings, planNotice } = await createStoreAndInitialSettingsTx(tx, {
          commercialName: data.commercialName,
          responsibleName: data.responsibleName,
          email: data.email,
          phone: data.phone,
          businessDocument: data.businessDocument,
          segment: data.segment,
          storeName: data.storeName,
          slug: data.slug,
          selectedPlanCode: data.selectedPlanCode,
          initialStatus: 'pending_setup',
          onboardingSource: 'manual',
          ownerId: null,
          ownerActivationStatus: 'pending_invite',
          createdBy: actor.user.id,
        });

        const rawToken = crypto.randomBytes(32).toString('hex');
        const tokenHash = hashInvitationToken(rawToken);
        const expiresAt = new Date(
          Date.now() + INVITATION_EXPIRATION_DAYS * 24 * 60 * 60 * 1000
        ).toISOString();

        const inviteRes = await tx.query<{ id: string; expires_at: string }>(
          `INSERT INTO public.store_owner_invitations (
             store_id,
             invited_email,
             responsible_name,
             token_hash,
             status,
             invited_by,
             expires_at
           )
           VALUES ($1, lower($2), $3, $4, 'pending', $5, $6)
           RETURNING id, expires_at::text`,
          [store.id, data.email, data.responsibleName, tokenHash, actor.user.id, expiresAt]
        );

        const invite = inviteRes.rows[0];
        if (!invite) {
          throw new HttpError(500, 'INVITATION_CREATION_FAILED', 'Falha ao emitir convite de ativação.');
        }

        return {
          store,
          settings,
          ownerLinked: false,
          ownerRole: null,
          invitation: {
            id: invite.id,
            invitedEmail: data.email,
            expiresAt: invite.expires_at,
            activationToken: rawToken,
            activationPath: `/ativar-loja?token=${rawToken}`,
          },
          planNotice,
        };
      });
    } catch (error) {
      if (error instanceof HttpError) throw error;
      return mapPgConstraintError(error);
    }
  };

  /**
   * Pré-visualização segura de um convite de ativação (não expõe token_hash nem dados sensíveis).
   */
  const getInvitationPreview = async (rawToken: string): Promise<StoreOwnerInvitationPreview> => {
    const cleaned = (rawToken || '').trim();
    if (!/^[0-9a-f]{64}$/i.test(cleaned)) {
      throw new HttpError(400, 'INVALID_INVITATION_TOKEN', 'Token de convite inválido.');
    }

    const tokenHash = hashInvitationToken(cleaned);
    const db = getDb();
    const res = await db.query<{
      id: string;
      store_id: string;
      store_name: string;
      commercial_name: string | null;
      store_slug: string;
      store_status: TenantStatus;
      responsible_name: string;
      invited_email: string;
      status: OwnerInvitationStatus;
      expires_at: string;
      is_expired: boolean;
    }>(
      `SELECT
         i.id,
         i.store_id,
         s.name AS store_name,
         s.commercial_name,
         s.slug AS store_slug,
         s.status AS store_status,
         i.responsible_name,
         i.invited_email,
         i.status,
         i.expires_at::text,
         (i.expires_at < now()) AS is_expired
       FROM public.store_owner_invitations i
       INNER JOIN public.stores s ON s.id = i.store_id
       WHERE i.token_hash = $1
       LIMIT 1`,
      [tokenHash]
    );

    const row = res.rows[0];
    if (!row) {
      throw new HttpError(404, 'INVITATION_NOT_FOUND', 'Convite de ativação não encontrado.');
    }

    return {
      invitationId: row.id,
      storeId: row.store_id,
      storeName: row.store_name,
      commercialName: row.commercial_name,
      storeSlug: row.store_slug,
      storeStatus: row.store_status,
      responsibleName: row.responsible_name,
      maskedEmail: maskEmail(row.invited_email),
      status: row.is_expired && row.status === 'pending' ? 'expired' : row.status,
      expiresAt: row.expires_at,
      isExpired: row.is_expired,
    };
  };

  /**
   * Aceite seguro do convite de proprietário:
   * - Exige usuário autenticado cujo e-mail coincide exatamente com invited_email
   * - Single-use + verificação de expiração
   * - Vincula owner_id + store_members (store_owner) + marca convite aceito numa única transação
   */
  const acceptOwnerInvitation = async (
    actor: AuthAccessContext,
    rawToken: string
  ): Promise<{ store: StoreRecord; role: 'store_owner'; invitationId: string }> => {
    const cleaned = (rawToken || '').trim();
    if (!/^[0-9a-f]{64}$/i.test(cleaned)) {
      throw new HttpError(400, 'INVALID_INVITATION_TOKEN', 'Token de convite inválido.');
    }

    const tokenHash = hashInvitationToken(cleaned);

    return withAtomicTransaction(async (tx) => {
      const inviteRes = await tx.query<{
        id: string;
        store_id: string;
        invited_email: string;
        responsible_name: string;
        status: OwnerInvitationStatus;
        expires_at: string;
        is_expired: boolean;
      }>(
        `SELECT
           id,
           store_id,
           invited_email,
           responsible_name,
           status,
           expires_at::text,
           (expires_at < now()) AS is_expired
         FROM public.store_owner_invitations
         WHERE token_hash = $1
         FOR UPDATE`,
        [tokenHash]
      );

      const invite = inviteRes.rows[0];
      if (!invite) {
        throw new HttpError(404, 'INVITATION_NOT_FOUND', 'Convite de ativação não encontrado.');
      }

      if (invite.status === 'accepted') {
        throw new HttpError(
          409,
          'INVITATION_ALREADY_ACCEPTED',
          'Este convite de ativação já foi utilizado.'
        );
      }

      if (invite.status === 'revoked') {
        throw new HttpError(410, 'INVITATION_REVOKED', 'Este convite foi revogado pela plataforma.');
      }

      if (invite.status === 'expired' || invite.is_expired) {
        await tx.query(
          `UPDATE public.store_owner_invitations
           SET status = 'expired', updated_at = now()
           WHERE id = $1 AND status = 'pending'`,
          [invite.id]
        );
        throw new HttpError(410, 'INVITATION_EXPIRED', 'Este convite expirou. Solicite um novo convite.');
      }

      if (actor.user.email.trim().toLowerCase() !== invite.invited_email.trim().toLowerCase()) {
        throw new HttpError(
          403,
          'INVITATION_EMAIL_MISMATCH',
          'Este convite foi emitido para outro e-mail. Entre com a conta convidada para ativar o estabelecimento.'
        );
      }

      // Garante perfil do usuário
      await tx.query(
        `INSERT INTO public.profiles (id, full_name, phone)
         VALUES ($1, $2, $3)
         ON CONFLICT (id) DO UPDATE
         SET full_name = COALESCE(NULLIF(btrim(public.profiles.full_name), ''), EXCLUDED.full_name),
             updated_at = now()`,
        [actor.user.id, invite.responsible_name, actor.user.phone]
      );

      // Vincula proprietário na loja e atualiza status operacional (mantém recursos pagos bloqueados)
      const storeRes = await tx.query<StoreRecord>(
        `UPDATE public.stores
         SET owner_id = $2,
             owner_activation_status = 'active',
             status = CASE
               WHEN status = 'pending_setup' THEN 'trial'
               ELSE status
             END,
             trial_ends_at = CASE
               WHEN status = 'pending_setup' AND trial_ends_at IS NULL AND selected_plan_code <> 'free'
                 THEN now() + interval '14 days'
               ELSE trial_ends_at
             END,
             plan_activation_status = CASE
               WHEN selected_plan_code = 'free' THEN 'free'
               WHEN plan_activation_status = 'pending_payment' THEN 'trial_limited'
               ELSE plan_activation_status
             END,
             paid_features_enabled = false,
             updated_at = now()
         WHERE id = $1
         RETURNING
           id, name, slug, status, owner_id,
           commercial_name, responsible_name, contact_email, contact_phone,
           business_document, segment, onboarding_source,
           selected_plan_code, plan_activation_status, paid_features_enabled,
           trial_ends_at::text, owner_activation_status, created_by,
           created_at::text, updated_at::text`,
        [invite.store_id, actor.user.id]
      );

      const store = storeRes.rows[0];
      if (!store) {
        throw new HttpError(404, 'STORE_NOT_FOUND', 'Estabelecimento do convite não encontrado.');
      }

      // Associa estritamente como store_owner (nunca platform_owner)
      await tx.query(
        `INSERT INTO public.store_members (store_id, user_id, role, status)
         VALUES ($1, $2, 'store_owner', 'active')
         ON CONFLICT (store_id, user_id) DO UPDATE
         SET role = 'store_owner',
             status = 'active',
             updated_at = now()`,
        [store.id, actor.user.id]
      );

      // Marca convite como aceito (single-use)
      await tx.query(
        `UPDATE public.store_owner_invitations
         SET status = 'accepted',
             accepted_by = $2,
             accepted_at = now(),
             updated_at = now()
         WHERE id = $1`,
        [invite.id, actor.user.id]
      );

      return {
        store,
        role: 'store_owner',
        invitationId: invite.id,
      };
    });
  };

  /**
   * Listagem administrativa para o painel do platform_owner (lojas + último convite pendente).
   */
  const listPlatformOnboardingStores = async (
    actor: AuthAccessContext
  ): Promise<
    Array<{
      store: StoreRecord;
      latestInvitation: StoreOwnerInvitationSummary | null;
    }>
  > => {
    if (actor.platformRole !== 'platform_owner' && actor.platformRole !== 'platform_support') {
      throw new HttpError(403, 'FORBIDDEN', 'Acesso restrito à equipe global da plataforma.');
    }

    const db = getDb();
    const res = await db.query<
      StoreRecord & {
        inv_id: string | null;
        inv_email: string | null;
        inv_responsible: string | null;
        inv_status: OwnerInvitationStatus | null;
        inv_expires_at: string | null;
        inv_accepted_at: string | null;
        inv_created_at: string | null;
      }
    >(
      `SELECT
         s.id, s.name, s.slug, s.status, s.owner_id,
         s.commercial_name, s.responsible_name, s.contact_email, s.contact_phone,
         s.business_document, s.segment, s.onboarding_source,
         s.selected_plan_code, s.plan_activation_status, s.paid_features_enabled,
         s.trial_ends_at::text, s.owner_activation_status, s.created_by,
         s.created_at::text, s.updated_at::text,
         inv.id AS inv_id,
         inv.invited_email AS inv_email,
         inv.responsible_name AS inv_responsible,
         inv.status AS inv_status,
         inv.expires_at::text AS inv_expires_at,
         inv.accepted_at::text AS inv_accepted_at,
         inv.created_at::text AS inv_created_at
       FROM public.stores s
       LEFT JOIN LATERAL (
         SELECT id, invited_email, responsible_name, status, expires_at, accepted_at, created_at
         FROM public.store_owner_invitations
         WHERE store_id = s.id
         ORDER BY created_at DESC
         LIMIT 1
       ) inv ON true
       ORDER BY s.created_at DESC
       LIMIT 100`
    );

    return res.rows.map((row) => ({
      store: {
        id: row.id,
        name: row.name,
        slug: row.slug,
        status: row.status,
        owner_id: row.owner_id,
        commercial_name: row.commercial_name,
        responsible_name: row.responsible_name,
        contact_email: row.contact_email,
        contact_phone: row.contact_phone,
        business_document: row.business_document,
        segment: row.segment,
        onboarding_source: row.onboarding_source,
        selected_plan_code: row.selected_plan_code,
        plan_activation_status: row.plan_activation_status,
        paid_features_enabled: row.paid_features_enabled,
        trial_ends_at: row.trial_ends_at,
        owner_activation_status: row.owner_activation_status,
        created_by: row.created_by,
        created_at: row.created_at,
        updated_at: row.updated_at,
      },
      latestInvitation: row.inv_id
        ? {
            id: row.inv_id,
            storeId: row.id,
            invitedEmail: row.inv_email || '',
            responsibleName: row.inv_responsible || '',
            status: row.inv_status || 'pending',
            expiresAt: row.inv_expires_at || '',
            acceptedAt: row.inv_accepted_at,
            createdAt: row.inv_created_at || '',
          }
        : null,
    }));
  };

  return {
    getPlanCatalog,
    checkSlugAvailability,
    createStoreSelfService,
    createStoreManual,
    getInvitationPreview,
    acceptOwnerInvitation,
    listPlatformOnboardingStores,
  };
}

export type StoreOnboardingService = ReturnType<typeof createStoreOnboardingService>;
