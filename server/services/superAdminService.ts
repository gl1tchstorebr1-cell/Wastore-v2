import type { Pool, PoolClient } from 'pg';
import type {
  AuthAccessContext,
  PlanActivationStatus,
  PlanCode,
  PlatformAuditLogRecord,
  PlatformAuditTargetType,
  PlatformBillingMode,
  PlatformRole,
  PlatformSettingsRecord,
  StoreDomainRecord,
  StoreMemberRole,
  StoreMemberStatus,
  StoreMemberWithProfile,
  StoreOnboardingResult,
  StoreSettingsRecord,
  SuperAdminDashboardSummary,
  SuperAdminPlanBreakdown,
  SuperAdminPlansOverview,
  SuperAdminStoreDetail,
  SuperAdminStoreListItem,
  SuperAdminStoreStatusAction,
  SuperAdminUserRecord,
  TenantStatus,
  UpdatePlatformSettingsInput,
  UpdateSuperAdminStoreInput,
} from '../../packages/shared-types/saas.ts';
import {
  containsUnsafeHtmlOrJs,
  isSafeHttpUrl,
  isValidBrazilianPhone,
  isValidCpfOrCnpj,
  isValidEmail,
  isValidHostname,
  isValidPlanCode,
  isValidStoreSegment,
  isValidUuid,
  normalizeHostname,
  sanitizeDocument,
} from '../../packages/validation/index.ts';
import { getServerEnv, type ServerEnvConfig } from '../config/env.ts';
import { requirePostgresPool } from '../db/postgres.ts';
import { withAuthenticatedRlsScope } from '../db/rlsContext.ts';
import { HttpError } from '../middleware/errorHandler.ts';
import { isPlatformRole, isStoreMemberRole } from '../policies/accessPolicies.ts';
import type { SqlQueryable } from './authService.ts';
import {
  ONBOARDING_PLAN_CATALOG,
  type StoreOnboardingService,
} from './storeOnboardingService.ts';

export interface AuditRequestMeta {
  ipAddress?: string | null;
  userAgent?: string | null;
}

export interface SuperAdminServiceOptions {
  env?: ServerEnvConfig;
  db?: SqlQueryable;
  storeOnboardingService: StoreOnboardingService;
}

const VALID_PLAN_ACTIVATION_STATUSES: readonly PlanActivationStatus[] = [
  'free',
  'pending_payment',
  'trial_limited',
  'active_paid',
];

const VALID_BILLING_MODES: readonly PlatformBillingMode[] = ['manual', 'hybrid', 'automated'];

const VALID_STORE_STATUSES: readonly TenantStatus[] = [
  'pending_setup',
  'trial',
  'active',
  'suspended',
  'canceled',
];

const VALID_MEMBER_STATUSES: readonly StoreMemberStatus[] = [
  'invited',
  'active',
  'suspended',
  'removed',
];

const VALID_AUDIT_TARGET_TYPES: readonly PlatformAuditTargetType[] = [
  'store',
  'user',
  'store_member',
  'platform_role',
  'platform_settings',
  'invitation',
];

const BASE_STORE_SELECT = `
  SELECT
    s.id,
    s.name,
    s.commercial_name,
    s.slug,
    s.status,
    s.owner_id,
    owner_u.email AS owner_email,
    s.responsible_name,
    s.contact_email,
    s.contact_phone,
    s.business_document,
    COALESCE(s.segment, 'outros') AS segment,
    COALESCE(s.onboarding_source, 'self_service') AS onboarding_source,
    COALESCE(s.selected_plan_code, 'starter') AS selected_plan_code,
    COALESCE(s.plan_activation_status, 'trial_limited') AS plan_activation_status,
    COALESCE(s.paid_features_enabled, FALSE) AS paid_features_enabled,
    s.trial_ends_at::text,
    COALESCE(s.owner_activation_status, 'active') AS owner_activation_status,
    (SELECT COUNT(*)::int FROM public.store_members sm WHERE sm.store_id = s.id AND sm.status = 'active') AS members_count,
    (SELECT COUNT(*)::int FROM public.store_domains sd WHERE sd.store_id = s.id) AS domains_count,
    s.created_at::text,
    s.updated_at::text
  FROM public.stores s
  LEFT JOIN auth.users owner_u ON owner_u.id = s.owner_id
`;

function assertPlatformOwner(actor: AuthAccessContext): void {
  if (actor.platformRole !== 'platform_owner') {
    throw new HttpError(
      403,
      'PLATFORM_OWNER_REQUIRED',
      'Operação exclusiva do proprietário da plataforma (platform_owner).'
    );
  }
}

function assertCleanText(value: string, fieldLabel: string): void {
  if (containsUnsafeHtmlOrJs(value)) {
    throw new HttpError(
      400,
      'UNSAFE_VISUAL_CONTENT',
      `${fieldLabel} contém conteúdo HTML ou JavaScript não permitido.`
    );
  }
}

export function createSuperAdminService(options: SuperAdminServiceOptions) {
  const getEnv = () => options.env ?? getServerEnv();
  const getDb = (): SqlQueryable =>
    options.db ?? (requirePostgresPool(getEnv()) as Pool | PoolClient);

  const recordAuditLog = async (
    actor: AuthAccessContext,
    entry: {
      action: string;
      targetType: PlatformAuditTargetType;
      targetId?: string | null;
      targetLabel?: string | null;
      details?: Record<string, unknown>;
      meta?: AuditRequestMeta;
    }
  ): Promise<void> => {
    await withAuthenticatedRlsScope(
      {
        actorUserId: actor.user.id,
        db: getDb(),
        env: getEnv(),
      },
      async (scopedDb) => {
        await scopedDb.query(
          `INSERT INTO public.platform_audit_logs (
             actor_user_id,
             actor_email,
             action,
             target_type,
             target_id,
             target_label,
             details,
             ip_address,
             user_agent
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9)`,
          [
            actor.user.id,
            actor.user.email,
            entry.action,
            entry.targetType,
            entry.targetId ?? null,
            entry.targetLabel ?? null,
            JSON.stringify(entry.details ?? {}),
            entry.meta?.ipAddress ?? null,
            entry.meta?.userAgent ?? null,
          ]
        );
      }
    );
  };

  const computePlanBreakdown = (
    stores: Array<{
      selected_plan_code: PlanCode;
      plan_activation_status: PlanActivationStatus;
    }>
  ): SuperAdminPlanBreakdown[] => {
    return ONBOARDING_PLAN_CATALOG.map((plan) => {
      const matching = stores.filter((s) => s.selected_plan_code === plan.code);
      return {
        planCode: plan.code,
        planName: plan.name,
        monthlyPriceCents: plan.monthlyPriceCents,
        totalStores: matching.length,
        activePaidStores: matching.filter((s) => s.plan_activation_status === 'active_paid').length,
        trialStores: matching.filter((s) => s.plan_activation_status === 'trial_limited').length,
        pendingPaymentStores: matching.filter(
          (s) => s.plan_activation_status === 'pending_payment'
        ).length,
        freeStores: matching.filter((s) => s.plan_activation_status === 'free').length,
      };
    });
  };

  const getDashboardSummary = async (
    actor: AuthAccessContext
  ): Promise<SuperAdminDashboardSummary> => {
    assertPlatformOwner(actor);
    const db = getDb();

    const storeCountsRes = await db.query<{
      total_stores: number;
      active_stores: number;
      trial_stores: number;
      pending_setup_stores: number;
      suspended_stores: number;
      canceled_stores: number;
    }>(
      `SELECT
         COUNT(*)::int AS total_stores,
         COUNT(*) FILTER (WHERE status = 'active')::int AS active_stores,
         COUNT(*) FILTER (WHERE status = 'trial')::int AS trial_stores,
         COUNT(*) FILTER (WHERE status = 'pending_setup')::int AS pending_setup_stores,
         COUNT(*) FILTER (WHERE status = 'suspended')::int AS suspended_stores,
         COUNT(*) FILTER (WHERE status = 'canceled')::int AS canceled_stores
       FROM public.stores`
    );

    const userCountRes = await db.query<{ total_users: number }>(
      `SELECT COUNT(*)::int AS total_users FROM auth.users`
    );

    const activeMembershipsRes = await db.query<{ active_memberships: number }>(
      `SELECT COUNT(*)::int AS active_memberships
       FROM public.store_members
       WHERE status = 'active'`
    );

    const verifiedDomainsRes = await db.query<{ verified_domains: number }>(
      `SELECT COUNT(*)::int AS verified_domains
       FROM public.store_domains
       WHERE verification_status = 'verified'`
    );

    const planRowsRes = await db.query<{
      selected_plan_code: PlanCode;
      plan_activation_status: PlanActivationStatus;
    }>(
      `SELECT
         COALESCE(selected_plan_code, 'starter') AS selected_plan_code,
         COALESCE(plan_activation_status, 'trial_limited') AS plan_activation_status
       FROM public.stores`
    );

    const recentStoresRes = await db.query<SuperAdminStoreListItem>(
      `${BASE_STORE_SELECT}
       ORDER BY s.created_at DESC
       LIMIT 6`
    );

    const recentAuditLogs = await withAuthenticatedRlsScope(
      {
        actorUserId: actor.user.id,
        db,
        env: getEnv(),
      },
      async (scopedDb) => {
        const logsRes = await scopedDb.query<PlatformAuditLogRecord>(
          `SELECT id, actor_user_id, actor_email, action, target_type, target_id,
                  target_label, details, ip_address, user_agent, created_at::text
           FROM public.platform_audit_logs
           ORDER BY created_at DESC
           LIMIT 8`
        );
        return logsRes.rows;
      }
    );

    const counts = storeCountsRes.rows[0] ?? {
      total_stores: 0,
      active_stores: 0,
      trial_stores: 0,
      pending_setup_stores: 0,
      suspended_stores: 0,
      canceled_stores: 0,
    };

    return {
      metrics: {
        totalStores: counts.total_stores,
        activeStores: counts.active_stores,
        trialStores: counts.trial_stores,
        pendingSetupStores: counts.pending_setup_stores,
        suspendedStores: counts.suspended_stores,
        canceledStores: counts.canceled_stores,
        totalUsers: userCountRes.rows[0]?.total_users ?? 0,
        activeMemberships: activeMembershipsRes.rows[0]?.active_memberships ?? 0,
        verifiedDomains: verifiedDomainsRes.rows[0]?.verified_domains ?? 0,
      },
      planBreakdown: computePlanBreakdown(planRowsRes.rows),
      recentStores: recentStoresRes.rows,
      recentAuditLogs,
    };
  };

  const listStores = async (
    actor: AuthAccessContext,
    filters?: {
      search?: string;
      status?: string;
      plan?: string;
      segment?: string;
      limit?: number;
    }
  ): Promise<SuperAdminStoreListItem[]> => {
    assertPlatformOwner(actor);
    const db = getDb();

    const conditions: string[] = [];
    const params: unknown[] = [];

    const search = filters?.search?.trim();
    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      conditions.push(
        `(s.name ILIKE $${idx} OR COALESCE(s.commercial_name, '') ILIKE $${idx} OR s.slug ILIKE $${idx} OR COALESCE(s.contact_email, '') ILIKE $${idx} OR COALESCE(s.responsible_name, '') ILIKE $${idx} OR COALESCE(s.business_document, '') ILIKE $${idx})`
      );
    }

    if (filters?.status && VALID_STORE_STATUSES.includes(filters.status as TenantStatus)) {
      params.push(filters.status);
      conditions.push(`s.status = $${params.length}`);
    }

    if (filters?.plan && isValidPlanCode(filters.plan)) {
      params.push(filters.plan);
      conditions.push(`s.selected_plan_code = $${params.length}`);
    }

    if (filters?.segment && isValidStoreSegment(filters.segment)) {
      params.push(filters.segment);
      conditions.push(`s.segment = $${params.length}`);
    }

    const limit = Math.min(Math.max(Number(filters?.limit) || 100, 1), 250);
    params.push(limit);

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const res = await db.query<SuperAdminStoreListItem>(
      `${BASE_STORE_SELECT}
       ${whereClause}
       ORDER BY s.created_at DESC
       LIMIT $${params.length}`,
      params
    );

    return res.rows;
  };

  const getStoreDetail = async (
    actor: AuthAccessContext,
    storeId: string
  ): Promise<SuperAdminStoreDetail> => {
    assertPlatformOwner(actor);
    if (!isValidUuid(storeId)) {
      throw new HttpError(400, 'INVALID_STORE_ID', 'Identificador de estabelecimento inválido.');
    }

    const db = getDb();
    const storeRes = await db.query<SuperAdminStoreListItem>(
      `${BASE_STORE_SELECT}
       WHERE s.id = $1
       LIMIT 1`,
      [storeId]
    );
    const store = storeRes.rows[0];
    if (!store) {
      throw new HttpError(404, 'STORE_NOT_FOUND', 'Estabelecimento não encontrado.');
    }

    const settingsRes = await db.query<StoreSettingsRecord>(
      `SELECT id, store_id, logo_url, favicon_url, primary_color, secondary_color, accent_color,
              background_color, text_color, font_family, appearance_config, general_config,
              created_at::text, updated_at::text
       FROM public.store_settings
       WHERE store_id = $1
       LIMIT 1`,
      [storeId]
    );

    const domainsRes = await db.query<StoreDomainRecord>(
      `SELECT id, store_id, hostname, domain_type, verification_status, verification_token,
              is_primary, verified_at::text, created_at::text, updated_at::text
       FROM public.store_domains
       WHERE store_id = $1
       ORDER BY is_primary DESC, created_at ASC`,
      [storeId]
    );

    const membersRes = await db.query<StoreMemberWithProfile>(
      `SELECT sm.id, sm.store_id, sm.user_id, sm.role, sm.status,
              p.full_name, p.phone, au.email,
              sm.created_at::text, sm.updated_at::text
       FROM public.store_members sm
       INNER JOIN public.profiles p ON p.id = sm.user_id
       LEFT JOIN auth.users au ON au.id = sm.user_id
       WHERE sm.store_id = $1
       ORDER BY sm.created_at ASC`,
      [storeId]
    );

    const invitesRes = await db.query<{
      id: string;
      invited_email: string;
      invited_name: string;
      status: 'pending' | 'accepted' | 'expired' | 'revoked';
      expires_at: string;
      created_at: string;
    }>(
      `SELECT id, invited_email, responsible_name AS invited_name, status, expires_at::text, created_at::text
       FROM public.store_owner_invitations
       WHERE store_id = $1
       ORDER BY created_at DESC
       LIMIT 10`,
      [storeId]
    );

    return {
      store,
      settings: settingsRes.rows[0] ?? null,
      domains: domainsRes.rows,
      members: membersRes.rows,
      pendingInvitations: invitesRes.rows,
    };
  };

  const createStoreManual = async (
    actor: AuthAccessContext,
    payload: Record<string, unknown>,
    meta?: AuditRequestMeta
  ): Promise<StoreOnboardingResult> => {
    assertPlatformOwner(actor);
    const result = await options.storeOnboardingService.createStoreManual(actor, payload);

    await recordAuditLog(actor, {
      action: 'store.created_manual',
      targetType: 'store',
      targetId: result.store.id,
      targetLabel: `${result.store.name} (/${result.store.slug})`,
      details: {
        slug: result.store.slug,
        status: result.store.status,
        selectedPlanCode: result.store.selected_plan_code,
        ownerActivationStatus: result.store.owner_activation_status,
      },
      meta,
    });

    return result;
  };

  const updateStore = async (
    actor: AuthAccessContext,
    storeId: string,
    rawInput: UpdateSuperAdminStoreInput,
    meta?: AuditRequestMeta
  ): Promise<SuperAdminStoreListItem> => {
    assertPlatformOwner(actor);
    if (!isValidUuid(storeId)) {
      throw new HttpError(400, 'INVALID_STORE_ID', 'Identificador de estabelecimento inválido.');
    }

    const db = getDb();
    const existingRes = await db.query<SuperAdminStoreListItem>(
      `${BASE_STORE_SELECT} WHERE s.id = $1 LIMIT 1`,
      [storeId]
    );
    const existing = existingRes.rows[0];
    if (!existing) {
      throw new HttpError(404, 'STORE_NOT_FOUND', 'Estabelecimento não encontrado.');
    }

    const updates: string[] = [];
    const values: unknown[] = [storeId];
    const changedFields: Record<string, unknown> = {};

    const push = (column: string, value: unknown, auditKey: string) => {
      values.push(value);
      updates.push(`${column} = $${values.length}`);
      changedFields[auditKey] = value;
    };

    if (rawInput.name !== undefined) {
      const name = String(rawInput.name).trim();
      if (name.length < 2 || name.length > 120) {
        throw new HttpError(400, 'VALIDATION_ERROR', 'Nome da loja deve ter entre 2 e 120 caracteres.');
      }
      assertCleanText(name, 'Nome da loja');
      push('name', name, 'name');
    }

    if (rawInput.commercialName !== undefined) {
      const commercialName = String(rawInput.commercialName).trim();
      if (commercialName.length < 2 || commercialName.length > 140) {
        throw new HttpError(
          400,
          'VALIDATION_ERROR',
          'Nome comercial deve ter entre 2 e 140 caracteres.'
        );
      }
      assertCleanText(commercialName, 'Nome comercial');
      push('commercial_name', commercialName, 'commercialName');
    }

    if (rawInput.responsibleName !== undefined) {
      const responsibleName = String(rawInput.responsibleName).trim();
      if (responsibleName.length < 2 || responsibleName.length > 120) {
        throw new HttpError(
          400,
          'VALIDATION_ERROR',
          'Nome do responsável deve ter entre 2 e 120 caracteres.'
        );
      }
      assertCleanText(responsibleName, 'Nome do responsável');
      push('responsible_name', responsibleName, 'responsibleName');
    }

    if (rawInput.contactEmail !== undefined) {
      const email = String(rawInput.contactEmail).trim().toLowerCase();
      if (!isValidEmail(email)) {
        throw new HttpError(400, 'VALIDATION_ERROR', 'E-mail de contato inválido.');
      }
      push('contact_email', email, 'contactEmail');
    }

    if (rawInput.contactPhone !== undefined) {
      const phone = String(rawInput.contactPhone).trim();
      if (!isValidBrazilianPhone(phone)) {
        throw new HttpError(400, 'VALIDATION_ERROR', 'Telefone de contato inválido.');
      }
      push('contact_phone', phone, 'contactPhone');
    }

    if (rawInput.businessDocument !== undefined) {
      const rawDoc = rawInput.businessDocument === null ? '' : String(rawInput.businessDocument).trim();
      if (rawDoc === '') {
        push('business_document', null, 'businessDocument');
      } else {
        if (!isValidCpfOrCnpj(rawDoc)) {
          throw new HttpError(400, 'VALIDATION_ERROR', 'Documento empresarial (CPF ou CNPJ) inválido.');
        }
        push('business_document', sanitizeDocument(rawDoc), 'businessDocument');
      }
    }

    if (rawInput.segment !== undefined) {
      if (!isValidStoreSegment(rawInput.segment)) {
        throw new HttpError(400, 'VALIDATION_ERROR', 'Segmento inválido.');
      }
      push('segment', rawInput.segment, 'segment');
    }

    let nextPlanActivation = existing.plan_activation_status;
    let nextPaidEnabled = existing.paid_features_enabled;
    let planTouched = false;

    if (rawInput.selectedPlanCode !== undefined) {
      if (!isValidPlanCode(rawInput.selectedPlanCode)) {
        throw new HttpError(400, 'VALIDATION_ERROR', 'Código de plano inválido.');
      }
      push('selected_plan_code', rawInput.selectedPlanCode, 'selectedPlanCode');
      planTouched = true;
    }

    if (rawInput.planActivationStatus !== undefined) {
      if (!VALID_PLAN_ACTIVATION_STATUSES.includes(rawInput.planActivationStatus)) {
        throw new HttpError(400, 'VALIDATION_ERROR', 'Status de ativação do plano inválido.');
      }
      nextPlanActivation = rawInput.planActivationStatus;
      push('plan_activation_status', nextPlanActivation, 'planActivationStatus');
      planTouched = true;
    }

    if (rawInput.paidFeaturesEnabled !== undefined) {
      nextPaidEnabled = Boolean(rawInput.paidFeaturesEnabled);
      planTouched = true;
    } else if (rawInput.planActivationStatus !== undefined) {
      // Sincroniza automaticamente a flag de recursos pagos com o status do plano
      nextPaidEnabled = nextPlanActivation === 'active_paid';
    }

    if (nextPaidEnabled && nextPlanActivation !== 'active_paid') {
      throw new HttpError(
        400,
        'PAID_FEATURES_REQUIRES_ACTIVE_PLAN',
        'Recursos pagos só podem ser liberados quando o status do plano for "active_paid".'
      );
    }

    if (
      rawInput.paidFeaturesEnabled !== undefined ||
      rawInput.planActivationStatus !== undefined
    ) {
      push('paid_features_enabled', nextPaidEnabled, 'paidFeaturesEnabled');
    }

    if (rawInput.trialEndsAt !== undefined) {
      if (rawInput.trialEndsAt === null || rawInput.trialEndsAt === '') {
        push('trial_ends_at', null, 'trialEndsAt');
      } else {
        const parsedDate = new Date(rawInput.trialEndsAt);
        if (Number.isNaN(parsedDate.getTime())) {
          throw new HttpError(400, 'VALIDATION_ERROR', 'Data de término do trial inválida.');
        }
        push('trial_ends_at', parsedDate.toISOString(), 'trialEndsAt');
      }
    }

    if (updates.length === 0) {
      throw new HttpError(400, 'VALIDATION_ERROR', 'Nenhum campo informado para atualização.');
    }

    try {
      await db.query(
        `UPDATE public.stores
         SET ${updates.join(', ')},
             updated_at = NOW()
         WHERE id = $1`,
        values
      );
    } catch (err) {
      const pgErr = err as { code?: string };
      if (pgErr?.code === '23505') {
        throw new HttpError(
          409,
          'DUPLICATE_DOCUMENT',
          'Já existe outro estabelecimento cadastrado com este documento (CPF/CNPJ).'
        );
      }
      throw err;
    }

    const updatedRes = await db.query<SuperAdminStoreListItem>(
      `${BASE_STORE_SELECT} WHERE s.id = $1 LIMIT 1`,
      [storeId]
    );
    const updated = updatedRes.rows[0];

    await recordAuditLog(actor, {
      action: planTouched ? 'store.plan_updated' : 'store.updated',
      targetType: 'store',
      targetId: storeId,
      targetLabel: `${updated.name} (/${updated.slug})`,
      details: { changedFields },
      meta,
    });

    return updated;
  };

  const changeStoreStatus = async (
    actor: AuthAccessContext,
    storeId: string,
    action: SuperAdminStoreStatusAction,
    reason?: string,
    meta?: AuditRequestMeta
  ): Promise<SuperAdminStoreListItem> => {
    assertPlatformOwner(actor);
    if (!isValidUuid(storeId)) {
      throw new HttpError(400, 'INVALID_STORE_ID', 'Identificador de estabelecimento inválido.');
    }

    const validActions: readonly SuperAdminStoreStatusAction[] = [
      'activate',
      'suspend',
      'reactivate',
      'cancel',
    ];
    if (!validActions.includes(action)) {
      throw new HttpError(
        400,
        'INVALID_STATUS_ACTION',
        'Ação de status inválida. Use: activate, suspend, reactivate ou cancel.'
      );
    }

    const cleanReason = typeof reason === 'string' ? reason.trim().slice(0, 300) : '';
    if (cleanReason) {
      assertCleanText(cleanReason, 'Motivo');
    }

    const db = getDb();
    const existingRes = await db.query<SuperAdminStoreListItem>(
      `${BASE_STORE_SELECT} WHERE s.id = $1 LIMIT 1`,
      [storeId]
    );
    const existing = existingRes.rows[0];
    if (!existing) {
      throw new HttpError(404, 'STORE_NOT_FOUND', 'Estabelecimento não encontrado.');
    }

    let nextStatus: TenantStatus;
    let auditAction: string;

    if (action === 'activate') {
      nextStatus = 'active';
      auditAction = 'store.activated';
    } else if (action === 'reactivate') {
      if (existing.status !== 'suspended' && existing.status !== 'canceled') {
        throw new HttpError(
          400,
          'INVALID_STATUS_TRANSITION',
          'Apenas estabelecimentos suspensos ou cancelados podem ser reativados.'
        );
      }
      nextStatus = 'active';
      auditAction = 'store.reactivated';
    } else if (action === 'suspend') {
      if (existing.status === 'suspended') {
        throw new HttpError(400, 'INVALID_STATUS_TRANSITION', 'Este estabelecimento já está suspenso.');
      }
      nextStatus = 'suspended';
      auditAction = 'store.suspended';
    } else {
      nextStatus = 'canceled';
      auditAction = 'store.canceled';
    }

    await db.query(
      `UPDATE public.stores
       SET status = $2,
           updated_at = NOW()
       WHERE id = $1`,
      [storeId, nextStatus]
    );

    const updatedRes = await db.query<SuperAdminStoreListItem>(
      `${BASE_STORE_SELECT} WHERE s.id = $1 LIMIT 1`,
      [storeId]
    );
    const updated = updatedRes.rows[0];

    await recordAuditLog(actor, {
      action: auditAction,
      targetType: 'store',
      targetId: storeId,
      targetLabel: `${updated.name} (/${updated.slug})`,
      details: {
        previousStatus: existing.status,
        nextStatus,
        ...(cleanReason ? { reason: cleanReason } : {}),
      },
      meta,
    });

    return updated;
  };

  const getPlansOverview = async (actor: AuthAccessContext): Promise<SuperAdminPlansOverview> => {
    assertPlatformOwner(actor);
    const settings = await getPlatformSettings(actor);
    const stores = await listStores(actor, { limit: 250 });

    return {
      billingMode: settings.billing_mode,
      plans: [...ONBOARDING_PLAN_CATALOG],
      breakdown: computePlanBreakdown(stores),
      stores,
    };
  };

  const listUsers = async (
    actor: AuthAccessContext,
    filters?: { search?: string; roleFilter?: string }
  ): Promise<SuperAdminUserRecord[]> => {
    assertPlatformOwner(actor);
    const db = getDb();

    const params: unknown[] = [];
    const conditions: string[] = [];
    const search = filters?.search?.trim();

    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      conditions.push(
        `(COALESCE(au.email, '') ILIKE $${idx} OR COALESCE(p.full_name, '') ILIKE $${idx} OR COALESCE(p.phone, '') ILIKE $${idx})`
      );
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const usersRes = await db.query<{
      id: string;
      email: string | null;
      full_name: string;
      phone: string | null;
      created_at: string;
      platform_role: PlatformRole | null;
      platform_role_status: 'active' | 'revoked' | null;
    }>(
      `SELECT
         au.id,
         au.email,
         COALESCE(p.full_name, split_part(COALESCE(au.email, 'usuário'), '@', 1)) AS full_name,
         p.phone,
         au.created_at::text,
         pr.role AS platform_role,
         pr.status AS platform_role_status
       FROM auth.users au
       LEFT JOIN public.profiles p ON p.id = au.id
       LEFT JOIN public.platform_roles pr ON pr.user_id = au.id
       ${whereClause}
       ORDER BY au.created_at DESC
       LIMIT 200`,
      params
    );

    const userIds = usersRes.rows.map((u) => u.id);
    const membershipsByUser = new Map<string, SuperAdminUserRecord['memberships']>();

    if (userIds.length > 0) {
      const membershipsRes = await db.query<{
        membership_id: string;
        user_id: string;
        store_id: string;
        store_name: string;
        store_slug: string;
        store_status: TenantStatus;
        role: StoreMemberRole;
        status: StoreMemberStatus;
      }>(
        `SELECT
           sm.id AS membership_id,
           sm.user_id,
           s.id AS store_id,
           s.name AS store_name,
           s.slug AS store_slug,
           s.status AS store_status,
           sm.role,
           sm.status
         FROM public.store_members sm
         INNER JOIN public.stores s ON s.id = sm.store_id
         WHERE sm.user_id = ANY($1::uuid[])
         ORDER BY s.name ASC`,
        [userIds]
      );

      for (const row of membershipsRes.rows) {
        const list = membershipsByUser.get(row.user_id) ?? [];
        list.push({
          membershipId: row.membership_id,
          storeId: row.store_id,
          storeName: row.store_name,
          storeSlug: row.store_slug,
          storeStatus: row.store_status,
          role: row.role,
          status: row.status,
        });
        membershipsByUser.set(row.user_id, list);
      }
    }

    let result: SuperAdminUserRecord[] = usersRes.rows.map((u) => ({
      id: u.id,
      email: u.email,
      fullName: u.full_name,
      phone: u.phone,
      createdAt: u.created_at,
      platformRole: u.platform_role_status === 'active' ? u.platform_role : null,
      platformRoleStatus: u.platform_role_status,
      memberships: membershipsByUser.get(u.id) ?? [],
    }));

    const roleFilter = filters?.roleFilter?.trim();
    if (roleFilter === 'platform') {
      result = result.filter((u) => u.platformRole !== null);
    } else if (roleFilter === 'store_owners') {
      result = result.filter((u) =>
        u.memberships.some((m) => m.role === 'store_owner' && m.status === 'active')
      );
    } else if (roleFilter === 'without_store') {
      result = result.filter((u) => u.memberships.length === 0 && u.platformRole === null);
    }

    return result;
  };

  const updateUserPlatformRole = async (
    actor: AuthAccessContext,
    targetUserId: string,
    input: { role: PlatformRole | null },
    meta?: AuditRequestMeta
  ): Promise<{ userId: string; platformRole: PlatformRole | null }> => {
    assertPlatformOwner(actor);
    if (!isValidUuid(targetUserId)) {
      throw new HttpError(400, 'INVALID_USER_ID', 'Identificador de usuário inválido.');
    }

    if (input.role !== null && !isPlatformRole(input.role)) {
      throw new HttpError(
        400,
        'VALIDATION_ERROR',
        'Papel de plataforma inválido. Use platform_owner, platform_support ou null para revogar.'
      );
    }

    // Impede auto-revogação do próprio papel de platform_owner para evitar lockout administrativo
    if (targetUserId === actor.user.id && input.role !== 'platform_owner') {
      throw new HttpError(
        403,
        'SELF_DEMOTION_FORBIDDEN',
        'Você não pode remover ou rebaixar o seu próprio papel de platform_owner.'
      );
    }

    const db = getDb();
    const userCheck = await db.query<{ id: string; email: string | null }>(
      `SELECT id, email FROM auth.users WHERE id = $1 LIMIT 1`,
      [targetUserId]
    );
    const targetUser = userCheck.rows[0];
    if (!targetUser) {
      throw new HttpError(404, 'USER_NOT_FOUND', 'Usuário não encontrado.');
    }

    const currentRoleRes = await db.query<{ role: PlatformRole; status: string }>(
      `SELECT role, status FROM public.platform_roles WHERE user_id = $1 LIMIT 1`,
      [targetUserId]
    );
    const currentRole = currentRoleRes.rows[0];

    // Se o usuário alvo é platform_owner ativo e está sendo removido/rebaixado, garante que haja outro ativo
    if (
      currentRole?.role === 'platform_owner' &&
      currentRole.status === 'active' &&
      input.role !== 'platform_owner'
    ) {
      const ownersCountRes = await db.query<{ count: number }>(
        `SELECT COUNT(*)::int AS count
         FROM public.platform_roles
         WHERE role = 'platform_owner' AND status = 'active'`
      );
      if ((ownersCountRes.rows[0]?.count ?? 0) <= 1) {
        throw new HttpError(
          400,
          'LAST_PLATFORM_OWNER',
          'A plataforma precisa manter pelo menos um platform_owner ativo.'
        );
      }
    }

    if (input.role === null) {
      await db.query(
        `UPDATE public.platform_roles
         SET status = 'revoked', updated_at = NOW()
         WHERE user_id = $1`,
        [targetUserId]
      );
    } else {
      await db.query(
        `INSERT INTO public.platform_roles (user_id, role, status, granted_by)
         VALUES ($1, $2, 'active', $3)
         ON CONFLICT (user_id) DO UPDATE
           SET role = EXCLUDED.role,
               status = 'active',
               granted_by = EXCLUDED.granted_by,
               updated_at = NOW()`,
        [targetUserId, input.role, actor.user.id]
      );
    }

    await recordAuditLog(actor, {
      action: input.role ? 'user.platform_role_granted' : 'user.platform_role_revoked',
      targetType: 'platform_role',
      targetId: targetUserId,
      targetLabel: targetUser.email ?? targetUserId,
      details: {
        previousRole: currentRole?.status === 'active' ? currentRole.role : null,
        nextRole: input.role,
      },
      meta,
    });

    return { userId: targetUserId, platformRole: input.role };
  };

  const upsertUserStoreMembership = async (
    actor: AuthAccessContext,
    targetUserId: string,
    input: { storeId?: unknown; role?: unknown; status?: unknown },
    meta?: AuditRequestMeta
  ): Promise<{ membershipId: string; storeId: string; userId: string; role: StoreMemberRole; status: StoreMemberStatus }> => {
    assertPlatformOwner(actor);

    if (!isValidUuid(targetUserId)) {
      throw new HttpError(400, 'INVALID_USER_ID', 'Identificador de usuário inválido.');
    }

    const storeId = typeof input.storeId === 'string' ? input.storeId.trim() : '';
    if (!isValidUuid(storeId)) {
      throw new HttpError(400, 'INVALID_STORE_ID', 'Selecione um estabelecimento válido.');
    }

    if (!isStoreMemberRole(input.role)) {
      throw new HttpError(
        400,
        'VALIDATION_ERROR',
        'Papel de loja inválido. Use: store_owner, store_admin, manager, attendant ou cashier.'
      );
    }

    const status: StoreMemberStatus =
      input.status === undefined ? 'active' : (input.status as StoreMemberStatus);
    if (!VALID_MEMBER_STATUSES.includes(status)) {
      throw new HttpError(400, 'VALIDATION_ERROR', 'Status de associação inválido.');
    }

    const db = getDb();
    const userRes = await db.query<{ id: string; email: string | null }>(
      `SELECT id, email FROM auth.users WHERE id = $1 LIMIT 1`,
      [targetUserId]
    );
    if (!userRes.rows[0]) {
      throw new HttpError(404, 'USER_NOT_FOUND', 'Usuário não encontrado.');
    }

    const storeRes = await db.query<{ id: string; name: string; slug: string }>(
      `SELECT id, name, slug FROM public.stores WHERE id = $1 LIMIT 1`,
      [storeId]
    );
    if (!storeRes.rows[0]) {
      throw new HttpError(404, 'STORE_NOT_FOUND', 'Estabelecimento não encontrado.');
    }

    let membershipId: string;
    try {
      const res = await db.query<{ id: string }>(
        `INSERT INTO public.store_members (store_id, user_id, role, status)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (store_id, user_id) DO UPDATE
           SET role = EXCLUDED.role,
               status = EXCLUDED.status,
               updated_at = NOW()
         RETURNING id`,
        [storeId, targetUserId, input.role, status]
      );
      membershipId = res.rows[0].id;
    } catch (err) {
      const pgErr = err as { code?: string; message?: string };
      if (pgErr?.code === '23514' || pgErr?.code === '42501') {
        throw new HttpError(
          400,
          'MEMBERSHIP_RULE_VIOLATION',
          pgErr.message || 'Alteração de associação bloqueada pelas regras de integridade do banco.'
        );
      }
      throw err;
    }

    await recordAuditLog(actor, {
      action: 'user.store_membership_updated',
      targetType: 'store_member',
      targetId: membershipId,
      targetLabel: `${userRes.rows[0].email ?? targetUserId} @ ${storeRes.rows[0].name}`,
      details: {
        userId: targetUserId,
        storeId,
        storeSlug: storeRes.rows[0].slug,
        role: input.role,
        status,
      },
      meta,
    });

    return {
      membershipId,
      storeId,
      userId: targetUserId,
      role: input.role,
      status,
    };
  };

  const removeUserStoreMembership = async (
    actor: AuthAccessContext,
    membershipId: string,
    meta?: AuditRequestMeta
  ): Promise<{ deleted: true; membershipId: string }> => {
    assertPlatformOwner(actor);
    if (!isValidUuid(membershipId)) {
      throw new HttpError(400, 'INVALID_MEMBER_ID', 'Identificador de associação inválido.');
    }

    const db = getDb();
    const existingRes = await db.query<{
      id: string;
      store_id: string;
      user_id: string;
      role: StoreMemberRole;
      store_name: string;
      email: string | null;
    }>(
      `SELECT sm.id, sm.store_id, sm.user_id, sm.role, s.name AS store_name, au.email
       FROM public.store_members sm
       INNER JOIN public.stores s ON s.id = sm.store_id
       LEFT JOIN auth.users au ON au.id = sm.user_id
       WHERE sm.id = $1
       LIMIT 1`,
      [membershipId]
    );
    const existing = existingRes.rows[0];
    if (!existing) {
      throw new HttpError(404, 'MEMBER_NOT_FOUND', 'Associação não encontrada.');
    }

    try {
      await db.query(`DELETE FROM public.store_members WHERE id = $1`, [membershipId]);
    } catch (err) {
      const pgErr = err as { code?: string; message?: string };
      if (pgErr?.code === '23514' || pgErr?.code === '42501') {
        throw new HttpError(
          400,
          'LAST_STORE_OWNER_REQUIRED',
          pgErr.message || 'Não é permitido remover o último proprietário ativo do estabelecimento.'
        );
      }
      throw err;
    }

    await recordAuditLog(actor, {
      action: 'user.store_membership_removed',
      targetType: 'store_member',
      targetId: membershipId,
      targetLabel: `${existing.email ?? existing.user_id} @ ${existing.store_name}`,
      details: {
        storeId: existing.store_id,
        userId: existing.user_id,
        removedRole: existing.role,
      },
      meta,
    });

    return { deleted: true, membershipId };
  };

  const getPlatformSettings = async (
    actor: AuthAccessContext
  ): Promise<PlatformSettingsRecord> => {
    assertPlatformOwner(actor);

    const row = await withAuthenticatedRlsScope(
      {
        actorUserId: actor.user.id,
        db: getDb(),
        env: getEnv(),
      },
      async (scopedDb) => {
        const res = await scopedDb.query<PlatformSettingsRecord>(
          `SELECT id, singleton_key, platform_name, support_email, support_whatsapp,
                  root_domain, default_trial_days, allow_self_service_signup,
                  default_plan_code, billing_mode, maintenance_mode,
                  terms_url, privacy_url, updated_by, created_at::text, updated_at::text
           FROM public.platform_settings
           WHERE singleton_key = 'global'
           LIMIT 1`
        );
        return res.rows[0] ?? null;
      }
    );

    if (!row) {
      throw new HttpError(
        404,
        'PLATFORM_SETTINGS_NOT_FOUND',
        'Configurações globais da plataforma não encontradas.'
      );
    }

    return row;
  };

  const updatePlatformSettings = async (
    actor: AuthAccessContext,
    rawInput: UpdatePlatformSettingsInput,
    meta?: AuditRequestMeta
  ): Promise<PlatformSettingsRecord> => {
    assertPlatformOwner(actor);

    const updates: string[] = [];
    const values: unknown[] = [actor.user.id];
    const changedFields: Record<string, unknown> = {};

    const push = (column: string, value: unknown, auditKey: string) => {
      values.push(value);
      updates.push(`${column} = $${values.length}`);
      changedFields[auditKey] = value;
    };

    if (rawInput.platformName !== undefined) {
      const name = String(rawInput.platformName).trim();
      if (name.length < 2 || name.length > 120) {
        throw new HttpError(
          400,
          'VALIDATION_ERROR',
          'Nome da plataforma deve ter entre 2 e 120 caracteres.'
        );
      }
      assertCleanText(name, 'Nome da plataforma');
      push('platform_name', name, 'platformName');
    }

    if (rawInput.supportEmail !== undefined) {
      const email =
        rawInput.supportEmail === null || rawInput.supportEmail === ''
          ? null
          : String(rawInput.supportEmail).trim().toLowerCase();
      if (email !== null && !isValidEmail(email)) {
        throw new HttpError(400, 'VALIDATION_ERROR', 'E-mail de suporte inválido.');
      }
      push('support_email', email, 'supportEmail');
    }

    if (rawInput.supportWhatsapp !== undefined) {
      const phone =
        rawInput.supportWhatsapp === null || rawInput.supportWhatsapp === ''
          ? null
          : String(rawInput.supportWhatsapp).trim();
      if (phone !== null && !isValidBrazilianPhone(phone)) {
        throw new HttpError(400, 'VALIDATION_ERROR', 'WhatsApp de suporte inválido.');
      }
      push('support_whatsapp', phone, 'supportWhatsapp');
    }

    if (rawInput.rootDomain !== undefined) {
      const domain = normalizeHostname(String(rawInput.rootDomain));
      if (!isValidHostname(domain)) {
        throw new HttpError(
          400,
          'VALIDATION_ERROR',
          'Domínio raiz inválido (ex.: zapstore.app).'
        );
      }
      push('root_domain', domain, 'rootDomain');
    }

    if (rawInput.defaultTrialDays !== undefined) {
      const days = Number(rawInput.defaultTrialDays);
      if (!Number.isInteger(days) || days < 0 || days > 365) {
        throw new HttpError(
          400,
          'VALIDATION_ERROR',
          'Dias de trial padrão devem ser um número inteiro entre 0 e 365.'
        );
      }
      push('default_trial_days', days, 'defaultTrialDays');
    }

    if (rawInput.allowSelfServiceSignup !== undefined) {
      push('allow_self_service_signup', Boolean(rawInput.allowSelfServiceSignup), 'allowSelfServiceSignup');
    }

    if (rawInput.defaultPlanCode !== undefined) {
      if (!isValidPlanCode(rawInput.defaultPlanCode)) {
        throw new HttpError(400, 'VALIDATION_ERROR', 'Plano padrão inválido.');
      }
      push('default_plan_code', rawInput.defaultPlanCode, 'defaultPlanCode');
    }

    if (rawInput.billingMode !== undefined) {
      if (!VALID_BILLING_MODES.includes(rawInput.billingMode)) {
        throw new HttpError(400, 'VALIDATION_ERROR', 'Modo de cobrança inválido.');
      }
      push('billing_mode', rawInput.billingMode, 'billingMode');
    }

    if (rawInput.maintenanceMode !== undefined) {
      push('maintenance_mode', Boolean(rawInput.maintenanceMode), 'maintenanceMode');
    }

    for (const [key, column, label] of [
      ['termsUrl', 'terms_url', 'URL dos Termos'],
      ['privacyUrl', 'privacy_url', 'URL de Privacidade'],
    ] as const) {
      if (rawInput[key] !== undefined) {
        const url =
          rawInput[key] === null || rawInput[key] === '' ? null : String(rawInput[key]).trim();
        if (url !== null && !isSafeHttpUrl(url)) {
          throw new HttpError(400, 'VALIDATION_ERROR', `${label} deve ser uma URL HTTP/HTTPS válida.`);
        }
        push(column, url, key);
      }
    }

    if (updates.length === 0) {
      throw new HttpError(400, 'VALIDATION_ERROR', 'Nenhuma configuração informada para atualização.');
    }

    const updated = await withAuthenticatedRlsScope(
      {
        actorUserId: actor.user.id,
        db: getDb(),
        env: getEnv(),
      },
      async (scopedDb) => {
        const res = await scopedDb.query<PlatformSettingsRecord>(
          `UPDATE public.platform_settings
           SET ${updates.join(', ')},
               updated_by = $1,
               updated_at = NOW()
           WHERE singleton_key = 'global'
           RETURNING id, singleton_key, platform_name, support_email, support_whatsapp,
                     root_domain, default_trial_days, allow_self_service_signup,
                     default_plan_code, billing_mode, maintenance_mode,
                     terms_url, privacy_url, updated_by, created_at::text, updated_at::text`,
          values
        );
        return res.rows[0] ?? null;
      }
    );

    if (!updated) {
      throw new HttpError(
        403,
        'PLATFORM_OWNER_REQUIRED',
        'A política RLS impediu a atualização das configurações da plataforma.'
      );
    }

    await recordAuditLog(actor, {
      action: 'platform_settings.updated',
      targetType: 'platform_settings',
      targetId: updated.id,
      targetLabel: updated.platform_name,
      details: { changedFields },
      meta,
    });

    return updated;
  };

  const listAuditLogs = async (
    actor: AuthAccessContext,
    filters?: { action?: string; targetType?: string; search?: string; limit?: number }
  ): Promise<PlatformAuditLogRecord[]> => {
    assertPlatformOwner(actor);

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (filters?.action?.trim()) {
      params.push(filters.action.trim());
      conditions.push(`action = $${params.length}`);
    }

    if (
      filters?.targetType &&
      VALID_AUDIT_TARGET_TYPES.includes(filters.targetType as PlatformAuditTargetType)
    ) {
      params.push(filters.targetType);
      conditions.push(`target_type = $${params.length}`);
    }

    if (filters?.search?.trim()) {
      params.push(`%${filters.search.trim()}%`);
      const idx = params.length;
      conditions.push(
        `(COALESCE(actor_email, '') ILIKE $${idx} OR COALESCE(target_label, '') ILIKE $${idx} OR action ILIKE $${idx})`
      );
    }

    const limit = Math.min(Math.max(Number(filters?.limit) || 100, 1), 250);
    params.push(limit);

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    return withAuthenticatedRlsScope(
      {
        actorUserId: actor.user.id,
        db: getDb(),
        env: getEnv(),
      },
      async (scopedDb) => {
        const res = await scopedDb.query<PlatformAuditLogRecord>(
          `SELECT id, actor_user_id, actor_email, action, target_type, target_id,
                  target_label, details, ip_address, user_agent, created_at::text
           FROM public.platform_audit_logs
           ${whereClause}
           ORDER BY created_at DESC
           LIMIT $${params.length}`,
          params
        );
        return res.rows;
      }
    );
  };

  return {
    getDashboardSummary,
    listStores,
    getStoreDetail,
    createStoreManual,
    updateStore,
    changeStoreStatus,
    getPlansOverview,
    listUsers,
    updateUserPlatformRole,
    upsertUserStoreMembership,
    removeUserStoreMembership,
    getPlatformSettings,
    updatePlatformSettings,
    listAuditLogs,
  };
}

export type SuperAdminService = ReturnType<typeof createSuperAdminService>;
