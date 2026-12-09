import type { Pool, PoolClient } from 'pg';
import type {
  AuthAccessContext,
  AuthorizedStoreContext,
  StoreDomainRecord,
  StoreMemberRole,
  StoreRecord,
  StoreResolutionSource,
  StoreSettingsRecord,
} from '../../packages/shared-types/saas.ts';
import {
  isValidHostname,
  isValidUuid,
  normalizeHostname,
  normalizeSlug,
} from '../../packages/validation/index.ts';
import { getServerEnv, type ServerEnvConfig } from '../config/env.ts';
import { requirePostgresPool } from '../db/postgres.ts';
import { withAuthenticatedRlsScope } from '../db/rlsContext.ts';
import { HttpError } from '../middleware/errorHandler.ts';
import { getEffectivePermissions } from '../policies/accessPolicies.ts';
import type { SqlQueryable } from './authService.ts';

export interface StoreResolutionHints {
  routeStoreId?: string;
  headerStoreId?: string;
  headerStoreSlug?: string;
  hostname?: string;
  bodyStoreId?: string;
  allowSuspendedForPlatformOwner?: boolean;
}

export interface ResolvedStoreAccess {
  store: StoreRecord;
  role: StoreMemberRole | null;
  resolvedBy: StoreResolutionSource;
}

export interface StoreResolverServiceOptions {
  env?: ServerEnvConfig;
  db?: SqlQueryable;
}

/**
 * Serviço de resolução e validação da loja única com RLS ativa.
 *
 * Responsabilidades:
 * 1. Identificar o estabelecimento alvo no PostgreSQL (por :storeId explícito, STORE_ID/STORE_SLUG
 *    do ambiente, ou associação autorizada do usuário).
 * 2. Bloquear divergências entre store_id da rota e store_id de headers/body (anti-tampering).
 * 3. Diferenciar loja inexistente (404), usuário sem acesso (403) e loja suspensa/cancelada (403).
 * 4. Carregar os dados do contexto autorizado usando escopo RLS real do PostgreSQL.
 */
export function createStoreResolverService(options: StoreResolverServiceOptions = {}) {
  const getEnv = () => options.env ?? getServerEnv();
  const getDb = (): SqlQueryable =>
    options.db ?? (requirePostgresPool(getEnv()) as Pool | PoolClient);

  const findStoreById = async (storeId: string): Promise<StoreRecord | null> => {
    const db = getDb();
    const res = await db.query<StoreRecord>(
      `SELECT id, name, slug, status, owner_id, created_at::text, updated_at::text
       FROM public.stores
       WHERE id = $1
       LIMIT 1`,
      [storeId]
    );
    return res.rows[0] ?? null;
  };

  const findStoreBySlug = async (slug: string): Promise<StoreRecord | null> => {
    const db = getDb();
    const normalized = normalizeSlug(slug);
    if (!normalized) return null;
    const res = await db.query<StoreRecord>(
      `SELECT id, name, slug, status, owner_id, created_at::text, updated_at::text
       FROM public.stores
       WHERE lower(slug) = lower($1)
       LIMIT 1`,
      [normalized]
    );
    return res.rows[0] ?? null;
  };

  const findStoreByVerifiedHostname = async (rawHostname: string): Promise<StoreRecord | null> => {
    const cleaned = normalizeHostname(rawHostname.split(':')[0] ?? '');
    if (!cleaned || cleaned === 'localhost' || cleaned === '127.0.0.1' || !isValidHostname(cleaned)) {
      return null;
    }

    const db = getDb();
    const res = await db.query<StoreRecord>(
      `SELECT s.id, s.name, s.slug, s.status, s.owner_id, s.created_at::text, s.updated_at::text
       FROM public.store_domains sd
       INNER JOIN public.stores s ON s.id = sd.store_id
       WHERE lower(sd.hostname) = lower($1)
         AND sd.verification_status = 'verified'
       LIMIT 1`,
      [cleaned]
    );
    return res.rows[0] ?? null;
  };

  /**
   * Resolve e valida a autorização de acesso ao estabelecimento no servidor.
   */
  const resolveAndValidateStore = async (
    actor: AuthAccessContext,
    hints: StoreResolutionHints
  ): Promise<ResolvedStoreAccess> => {
    const routeStoreId = hints.routeStoreId?.trim() || undefined;
    const headerStoreId = hints.headerStoreId?.trim() || undefined;
    const headerStoreSlug = hints.headerStoreSlug?.trim() || undefined;
    const bodyStoreId = hints.bodyStoreId?.trim() || undefined;
    const hostname = hints.hostname?.trim() || undefined;

    // 1. Proteção contra spoofing de store_id entre rota, header e body
    if (routeStoreId && headerStoreId && routeStoreId !== headerStoreId) {
      throw new HttpError(
        403,
        'CROSS_TENANT_FORBIDDEN',
        'Cabeçalho X-Store-Id divergente do estabelecimento da rota.'
      );
    }

    if (routeStoreId && bodyStoreId && routeStoreId !== bodyStoreId) {
      throw new HttpError(
        403,
        'CROSS_TENANT_FORBIDDEN',
        'Não é permitido informar store_id diferente do estabelecimento autorizado.'
      );
    }

    let store: StoreRecord | null = null;
    let resolvedBy: StoreResolutionSource = 'default_membership';

    // 2. Resolução determinística do estabelecimento no banco
    if (routeStoreId) {
      if (!isValidUuid(routeStoreId)) {
        throw new HttpError(400, 'INVALID_STORE_ID', 'Identificador de estabelecimento inválido.');
      }
      store = await findStoreById(routeStoreId);
      resolvedBy = 'route_param';
      if (!store) {
        throw new HttpError(404, 'STORE_NOT_FOUND', 'Estabelecimento não encontrado.');
      }
    } else if (headerStoreId) {
      if (!isValidUuid(headerStoreId)) {
        throw new HttpError(400, 'INVALID_STORE_ID', 'Cabeçalho X-Store-Id inválido.');
      }
      store = await findStoreById(headerStoreId);
      resolvedBy = 'header_id';
      if (!store) {
        throw new HttpError(404, 'STORE_NOT_FOUND', 'Estabelecimento não encontrado.');
      }
    } else if (headerStoreSlug) {
      store = await findStoreBySlug(headerStoreSlug);
      resolvedBy = 'header_slug';
      if (!store) {
        throw new HttpError(404, 'STORE_NOT_FOUND', 'Estabelecimento não encontrado para o slug informado.');
      }
    } else if (hostname) {
      const byHost = await findStoreByVerifiedHostname(hostname);
      if (byHost) {
        store = byHost;
        resolvedBy = 'hostname';
      }
    }

    // 2.1 Resolução da loja única configurada via .env (STORE_ID ou STORE_SLUG)
    if (!store) {
      const env = getEnv();
      if (env.storeId) {
        store = await findStoreById(env.storeId);
        resolvedBy = 'single_store_env';
      } else if (env.storeSlug) {
        store = await findStoreBySlug(env.storeSlug);
        resolvedBy = 'single_store_env';
      }
    }

    if (!store) {
      const firstMembership = actor.memberships[0];
      if (!firstMembership) {
        throw new HttpError(
          403,
          'NO_STORE_ASSOCIATION',
          'Sua conta não está associada a este estabelecimento.'
        );
      }
      store = await findStoreById(firstMembership.storeId);
      resolvedBy = 'default_membership';
      if (!store) {
        throw new HttpError(404, 'STORE_NOT_FOUND', 'Estabelecimento associado não encontrado.');
      }
    }

    // 3. Validação real de associação do usuário no banco PostgreSQL (nunca confia no cliente)
    const db = getDb();
    const membershipRes = await db.query<{ role: StoreMemberRole; status: string }>(
      `SELECT role, status
       FROM public.store_members
       WHERE store_id = $1
         AND user_id = $2
         AND status = 'active'
       LIMIT 1`,
      [store.id, actor.user.id]
    );

    const activeStoreRole = membershipRes.rows[0]?.role ?? null;
    const isPlatformStaff =
      actor.platformRole === 'platform_owner' || actor.platformRole === 'platform_support';

    if (!activeStoreRole && !isPlatformStaff) {
      throw new HttpError(
        403,
        'STORE_ACCESS_DENIED',
        'Você não possui associação ativa para acessar este estabelecimento.'
      );
    }

    // 4. Tratamento explícito de estabelecimento suspenso ou arquivado
    const allowPlatformOverride =
      actor.platformRole === 'platform_owner' && hints.allowSuspendedForPlatformOwner !== false;

    if (store.status === 'suspended' && !allowPlatformOverride) {
      throw new HttpError(
        403,
        'STORE_SUSPENDED',
        'Este estabelecimento está suspenso no momento. Regularize a situação para retomar o acesso.',
        { storeId: store.id, storeStatus: store.status }
      );
    }

    if (store.status === 'canceled' && !allowPlatformOverride) {
      throw new HttpError(
        403,
        'STORE_CANCELED',
        'Este estabelecimento foi cancelado e não permite operações.',
        { storeId: store.id, storeStatus: store.status }
      );
    }

    return {
      store,
      role: activeStoreRole,
      resolvedBy,
    };
  };

  /**
   * Carrega o contexto completo da loja executando as consultas DENTRO de RLS ativa do PostgreSQL
   * (`SET LOCAL ROLE authenticated` + `request.jwt.claim.sub = actor.user.id`).
   */
  const loadAuthorizedStoreContext = async (
    actor: AuthAccessContext,
    resolved: ResolvedStoreAccess
  ): Promise<AuthorizedStoreContext> => {
    const { store, settings, domains } = await withAuthenticatedRlsScope(
      {
        actorUserId: actor.user.id,
        db: getDb(),
        env: getEnv(),
      },
      async (scopedDb) => {
        const storeRes = await scopedDb.query<StoreRecord>(
          `SELECT id, name, slug, status, owner_id,
                  commercial_name, responsible_name, contact_email, contact_phone,
                  business_document, segment, onboarding_source,
                  selected_plan_code, plan_activation_status, paid_features_enabled,
                  trial_ends_at::text, owner_activation_status, created_by,
                  created_at::text, updated_at::text
           FROM public.stores
           WHERE id = $1
           LIMIT 1`,
          [resolved.store.id]
        );
        const settingsRes = await scopedDb.query<StoreSettingsRecord>(
          `SELECT id, store_id, logo_url, favicon_url, primary_color, secondary_color, accent_color,
                  background_color, text_color, font_family, appearance_config, general_config,
                  created_at::text, updated_at::text
           FROM public.store_settings
           WHERE store_id = $1
           LIMIT 1`,
          [resolved.store.id]
        );
        const domainsRes = await scopedDb.query<StoreDomainRecord>(
          `SELECT id, store_id, hostname, domain_type, verification_status, verification_token,
                  is_primary, verified_at::text, created_at::text, updated_at::text
           FROM public.store_domains
           WHERE store_id = $1
           ORDER BY is_primary DESC, created_at ASC`,
          [resolved.store.id]
        );

        return {
          store: storeRes.rows[0] ?? null,
          settings: settingsRes.rows[0] ?? null,
          domains: domainsRes.rows,
        };
      }
    );

    if (!store) {
      throw new HttpError(
        403,
        'STORE_ACCESS_DENIED',
        'A política RLS do banco bloqueou o acesso a este estabelecimento.'
      );
    }

    return {
      store,
      settings,
      domains,
      role: resolved.role,
      platformRole: actor.platformRole,
      permissions: getEffectivePermissions(actor.platformRole, resolved.role),
      resolvedBy: resolved.resolvedBy,
      rlsEnforced: true,
    };
  };

  return {
    resolveAndValidateStore,
    loadAuthorizedStoreContext,
  };
}

export type StoreResolverService = ReturnType<typeof createStoreResolverService>;
