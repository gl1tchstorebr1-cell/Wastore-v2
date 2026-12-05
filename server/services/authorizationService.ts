import type { Pool, PoolClient } from 'pg';
import type {
  AppPermission,
  AuthAccessContext,
  PlatformRole,
  StoreMemberRole,
  StoreMemberStatus,
  StoreMemberWithProfile,
  StoreRecord,
  StoreSettingsRecord,
  TenantStatus,
  UserStoreMembership,
} from '../../packages/shared-types/saas.ts';
import {
  ALLOWED_STORE_FONTS,
  containsUnsafeHtmlOrJs,
  isAllowedStoreFont,
  isForbiddenVisualKey,
  isSafeHttpUrl,
  isValidHexColor,
  isValidSlug,
  isValidUuid,
  normalizeSlug,
} from '../../packages/validation/index.ts';
import { getServerEnv, type ServerEnvConfig } from '../config/env.ts';
import { requirePostgresPool } from '../db/postgres.ts';
import { withAuthenticatedRlsScope } from '../db/rlsContext.ts';
import { HttpError } from '../middleware/errorHandler.ts';
import {
  canManageTargetStoreRole,
  getPermissionsForRole,
  hasEffectivePermission,
  isPlatformRole,
  isStoreMemberRole,
} from '../policies/accessPolicies.ts';
import type { SqlQueryable, VerifiedAuthUser } from './authService.ts';

export interface AuthorizationServiceOptions {
  env?: ServerEnvConfig;
  db?: SqlQueryable;
}

const ALLOWED_MEMBER_STATUSES: readonly StoreMemberStatus[] = [
  'invited',
  'active',
  'suspended',
  'removed',
];

function isValidMemberStatus(value: unknown): value is StoreMemberStatus {
  return typeof value === 'string' && ALLOWED_MEMBER_STATUSES.includes(value as StoreMemberStatus);
}

/**
 * Serviço dedicado exclusivamente à AUTORIZAÇÃO (RBAC, associações usuário-loja e isolamento Multi-Tenant).
 * Todas as verificações consultam o banco PostgreSQL a partir do userId autenticado no JWT.
 */
export function createAuthorizationService(options: AuthorizationServiceOptions = {}) {
  const getEnv = () => options.env ?? getServerEnv();
  const getDb = (): SqlQueryable => options.db ?? (requirePostgresPool(getEnv()) as Pool | PoolClient);

  /**
   * Carrega o contexto real de permissões diretamente do banco PostgreSQL.
   * Nunca lê papéis ou store_id do payload enviado pelo navegador.
   */
  const getUserAccessContext = async (
    user: VerifiedAuthUser,
    profileOverride?: { full_name: string; phone: string | null }
  ): Promise<AuthAccessContext> => {
    const db = getDb();

    const [profileRes, platformRes, membershipsRes] = await Promise.all([
      profileOverride
        ? Promise.resolve({ rows: [profileOverride] })
        : db.query<{ full_name: string; phone: string | null }>(
            `SELECT full_name, phone FROM public.profiles WHERE id = $1`,
            [user.id]
          ),
      db.query<{ role: string }>(
        `SELECT role
         FROM public.platform_roles
         WHERE user_id = $1
           AND status = 'active'
         LIMIT 1`,
        [user.id]
      ),
      db.query<{
        membership_id: string;
        store_id: string;
        store_name: string;
        store_slug: string;
        store_status: TenantStatus;
        role: string;
        status: StoreMemberStatus;
      }>(
        `SELECT
           sm.id AS membership_id,
           s.id AS store_id,
           s.name AS store_name,
           s.slug AS store_slug,
           s.status AS store_status,
           sm.role,
           sm.status
         FROM public.store_members sm
         INNER JOIN public.stores s ON s.id = sm.store_id
         WHERE sm.user_id = $1
           AND sm.status = 'active'
         ORDER BY s.created_at ASC`,
        [user.id]
      ),
    ]);

    const rawPlatformRole = platformRes.rows[0]?.role;
    const platformRole: PlatformRole | null = isPlatformRole(rawPlatformRole)
      ? rawPlatformRole
      : null;

    const memberships: UserStoreMembership[] = membershipsRes.rows
      .filter((row) => isStoreMemberRole(row.role))
      .map((row) => ({
        membershipId: row.membership_id,
        storeId: row.store_id,
        storeName: row.store_name,
        storeSlug: row.store_slug,
        storeStatus: row.store_status,
        role: row.role as StoreMemberRole,
        status: row.status,
        permissions: getPermissionsForRole(row.role as StoreMemberRole),
      }));

    return {
      user: {
        id: user.id,
        email: user.email,
        fullName: profileRes.rows[0]?.full_name ?? user.fullName,
        phone: profileRes.rows[0]?.phone ?? user.phone,
      },
      platformRole,
      platformPermissions: platformRole ? getPermissionsForRole(platformRole) : [],
      memberships,
    };
  };

  const getActorStoreRole = (
    context: AuthAccessContext,
    storeId: string
  ): StoreMemberRole | null => {
    const match = context.memberships.find((m) => m.storeId === storeId && m.status === 'active');
    return match ? match.role : null;
  };

  const assertStorePermission = (
    context: AuthAccessContext,
    storeId: string,
    permission: AppPermission
  ): { storeRole: StoreMemberRole | null } => {
    if (!isValidUuid(storeId)) {
      throw new HttpError(400, 'INVALID_STORE_ID', 'Identificador de estabelecimento inválido.');
    }

    const storeRole = getActorStoreRole(context, storeId);
    const hasPlatformGrant =
      context.platformRole !== null &&
      hasEffectivePermission(context.platformRole, null, permission);
    const hasStoreGrant =
      storeRole !== null && hasEffectivePermission(null, storeRole, permission);

    if (!hasPlatformGrant && !hasStoreGrant) {
      throw new HttpError(
        403,
        'FORBIDDEN',
        'Você não possui permissão para executar esta operação neste estabelecimento.'
      );
    }

    return { storeRole };
  };

  const assertPlatformPermission = (
    context: AuthAccessContext,
    permission: AppPermission
  ): void => {
    if (!hasEffectivePermission(context.platformRole, null, permission)) {
      throw new HttpError(
        403,
        'FORBIDDEN',
        'Acesso restrito à administração global da plataforma.'
      );
    }
  };

  const rejectPlatformSelfPromotion = (): never => {
    throw new HttpError(
      403,
      'PLATFORM_OWNER_FORBIDDEN',
      'O papel platform_owner nunca pode ser concedido por auto-cadastro ou solicitação do cliente.'
    );
  };

  const assertSafeSettingsObject = (value: unknown, path = 'settings'): void => {
    if (typeof value === 'string') {
      if (containsUnsafeHtmlOrJs(value)) {
        throw new HttpError(
          400,
          'UNSAFE_VISUAL_CONTENT',
          `Conteúdo HTML ou JavaScript não é permitido nas configurações (${path}).`
        );
      }
      return;
    }

    if (Array.isArray(value)) {
      for (let i = 0; i < value.length; i += 1) {
        assertSafeSettingsObject(value[i], `${path}[${i}]`);
      }
      return;
    }

    if (value && typeof value === 'object') {
      for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
        if (isForbiddenVisualKey(key)) {
          throw new HttpError(
            400,
            'UNSAFE_VISUAL_CONTENT',
            `O campo "${key}" não é permitido por segurança nas configurações.`
          );
        }
        assertSafeSettingsObject(nested, `${path}.${key}`);
      }
    }
  };

  const resolveEmailsByUserIds = async (
    db: SqlQueryable,
    userIds: string[]
  ): Promise<Map<string, string | null>> => {
    const uniqueIds = Array.from(new Set(userIds.filter((id) => isValidUuid(id))));
    const emailMap = new Map<string, string | null>();
    if (uniqueIds.length === 0) return emailMap;

    const emailRes = await db.query<{ id: string; email: string | null }>(
      `SELECT id, email
       FROM auth.users
       WHERE id = ANY($1::uuid[])`,
      [uniqueIds]
    );
    for (const row of emailRes.rows) {
      emailMap.set(row.id, row.email ?? null);
    }
    return emailMap;
  };

  const listAccessibleStores = async (context: AuthAccessContext): Promise<StoreRecord[]> => {
    return withAuthenticatedRlsScope(
      {
        actorUserId: context.user.id,
        db: getDb(),
        env: getEnv(),
      },
      async (scopedDb) => {
        const res = await scopedDb.query<StoreRecord>(
          `SELECT id, name, slug, status, owner_id, created_at::text, updated_at::text
           FROM public.stores
           ORDER BY created_at DESC`
        );
        return res.rows;
      }
    );
  };

  const getStoreWithSettings = async (
    context: AuthAccessContext,
    storeId: string
  ): Promise<{ store: StoreRecord; settings: StoreSettingsRecord | null }> => {
    assertStorePermission(context, storeId, 'store:read');

    return withAuthenticatedRlsScope(
      {
        actorUserId: context.user.id,
        db: getDb(),
        env: getEnv(),
      },
      async (scopedDb) => {
        const storeRes = await scopedDb.query<StoreRecord>(
          `SELECT id, name, slug, status, owner_id, created_at::text, updated_at::text
           FROM public.stores
           WHERE id = $1`,
          [storeId]
        );

        if (!storeRes.rows[0]) {
          throw new HttpError(404, 'STORE_NOT_FOUND', 'Estabelecimento não encontrado.');
        }

        const settingsRes = await scopedDb.query<StoreSettingsRecord>(
          `SELECT id, store_id, logo_url, favicon_url, primary_color, secondary_color, accent_color,
                  background_color, text_color, font_family, appearance_config, general_config,
                  created_at::text, updated_at::text
           FROM public.store_settings
           WHERE store_id = $1`,
          [storeId]
        );

        return {
          store: storeRes.rows[0],
          settings: settingsRes.rows[0] ?? null,
        };
      }
    );
  };

  /**
   * Cria um estabelecimento sempre usando o usuário autenticado como owner_id.
   * Nunca confia em owner_id enviado pelo frontend.
   */
  const createStoreForActor = async (
    context: AuthAccessContext,
    input: { name?: unknown; slug?: unknown }
  ): Promise<StoreRecord> => {
    const name = typeof input.name === 'string' ? input.name.trim() : '';
    const slug =
      typeof input.slug === 'string' && input.slug.trim()
        ? normalizeSlug(input.slug)
        : normalizeSlug(name);

    if (name.length < 2 || name.length > 120) {
      throw new HttpError(400, 'VALIDATION_ERROR', 'O nome da loja deve ter entre 2 e 120 caracteres.');
    }

    if (containsUnsafeHtmlOrJs(name)) {
      throw new HttpError(
        400,
        'UNSAFE_VISUAL_CONTENT',
        'O nome da loja contém conteúdo HTML ou JavaScript não permitido.'
      );
    }

    if (!isValidSlug(slug)) {
      throw new HttpError(
        400,
        'VALIDATION_ERROR',
        'Slug inválido ou reservado. Use entre 3 e 63 caracteres minúsculos, números ou hífens.'
      );
    }

    const db = getDb();
    try {
      const inserted = await db.query<StoreRecord>(
        `INSERT INTO public.stores (name, commercial_name, slug, status, owner_id, onboarding_source, created_by)
         VALUES ($1, $1, $2, 'trial', $3, 'self_service', $3)
         RETURNING id, name, slug, status, owner_id, created_at::text, updated_at::text`,
        [name, slug, context.user.id]
      );
      return inserted.rows[0];
    } catch (err) {
      const pgErr = err as { code?: string };
      if (pgErr?.code === '23505') {
        throw new HttpError(409, 'SLUG_ALREADY_TAKEN', 'Este slug já está em uso por outro estabelecimento.');
      }
      throw err;
    }
  };

  const updateStoreSettingsForActor = async (
    context: AuthAccessContext,
    storeId: string,
    payload: Record<string, unknown>
  ): Promise<StoreSettingsRecord> => {
    assertStorePermission(context, storeId, 'settings:write');

    // Nunca aceita store_id do payload para evitar cross-tenant tampering
    if (payload.store_id && payload.store_id !== storeId) {
      throw new HttpError(
        403,
        'CROSS_TENANT_FORBIDDEN',
        'Não é permitido alterar o store_id da operação.'
      );
    }

    // Bloqueia HTML/JS arbitrário e chaves proibidas em qualquer nível do payload
    assertSafeSettingsObject(payload, 'settings');

    const updates: string[] = [];
    const values: unknown[] = [storeId];

    const pushField = (column: string, value: unknown) => {
      values.push(value);
      updates.push(`${column} = $${values.length}`);
    };

    for (const urlField of ['logo_url', 'favicon_url'] as const) {
      if (urlField in payload) {
        const rawUrl =
          payload[urlField] === null || payload[urlField] === ''
            ? null
            : String(payload[urlField]).trim();
        if (rawUrl !== null && !isSafeHttpUrl(rawUrl)) {
          throw new HttpError(
            400,
            'VALIDATION_ERROR',
            `${urlField} deve ser uma URL HTTP ou HTTPS válida.`
          );
        }
        pushField(urlField, rawUrl);
      }
    }

    for (const colorField of [
      'primary_color',
      'secondary_color',
      'accent_color',
      'background_color',
      'text_color',
    ] as const) {
      if (colorField in payload && payload[colorField] !== undefined) {
        const value = String(payload[colorField]).trim();
        if (!isValidHexColor(value)) {
          throw new HttpError(400, 'VALIDATION_ERROR', `${colorField} deve estar no formato #RRGGBB.`);
        }
        pushField(colorField, value);
      }
    }

    if ('font_family' in payload && payload.font_family !== undefined) {
      const font = String(payload.font_family).trim();
      if (!isAllowedStoreFont(font)) {
        throw new HttpError(
          400,
          'VALIDATION_ERROR',
          `font_family não permitida. Use uma das fontes autorizadas: ${ALLOWED_STORE_FONTS.join(', ')}.`
        );
      }
      pushField('font_family', font);
    }

    for (const jsonField of ['appearance_config', 'general_config'] as const) {
      if (jsonField in payload && payload[jsonField] !== undefined) {
        const obj = payload[jsonField];
        if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
          throw new HttpError(400, 'VALIDATION_ERROR', `${jsonField} deve ser um objeto JSON válido.`);
        }
        pushField(jsonField, JSON.stringify(obj));
      }
    }

    if (updates.length === 0) {
      throw new HttpError(400, 'VALIDATION_ERROR', 'Nenhum campo válido informado para atualização.');
    }

    try {
      const updatedRow = await withAuthenticatedRlsScope(
        {
          actorUserId: context.user.id,
          db: getDb(),
          env: getEnv(),
        },
        async (scopedDb) => {
          const res = await scopedDb.query<StoreSettingsRecord>(
            `UPDATE public.store_settings
             SET ${updates.join(', ')}
             WHERE store_id = $1
             RETURNING id, store_id, logo_url, favicon_url, primary_color, secondary_color, accent_color,
                       background_color, text_color, font_family, appearance_config, general_config,
                       created_at::text, updated_at::text`,
            values
          );
          return res.rows[0] ?? null;
        }
      );

      if (!updatedRow) {
        throw new HttpError(
          403,
          'STORE_ACCESS_DENIED',
          'A política RLS impediu a atualização das configurações deste estabelecimento.'
        );
      }

      return updatedRow;
    } catch (err) {
      if (err instanceof HttpError) throw err;
      const pgErr = err as { code?: string; message?: string };
      if (pgErr?.code === '42501') {
        throw new HttpError(
          403,
          'FORBIDDEN',
          'A política RLS do banco bloqueou esta alteração de configurações.'
        );
      }
      throw err;
    }
  };

  const listStoreMembersForActor = async (
    context: AuthAccessContext,
    storeId: string
  ): Promise<StoreMemberWithProfile[]> => {
    assertStorePermission(context, storeId, 'team:read');
    const db = getDb();

    const rows = await withAuthenticatedRlsScope(
      {
        actorUserId: context.user.id,
        db,
        env: getEnv(),
      },
      async (scopedDb) => {
        const res = await scopedDb.query<Omit<StoreMemberWithProfile, 'email'>>(
          `SELECT
             sm.id,
             sm.store_id,
             sm.user_id,
             sm.role,
             sm.status,
             p.full_name,
             p.phone,
             sm.created_at::text,
             sm.updated_at::text
           FROM public.store_members sm
           INNER JOIN public.profiles p ON p.id = sm.user_id
           WHERE sm.store_id = $1
           ORDER BY sm.created_at ASC`,
          [storeId]
        );
        return res.rows;
      }
    );

    const emailMap = await resolveEmailsByUserIds(
      db,
      rows.map((r) => r.user_id)
    );

    return rows.map((row) => ({
      ...row,
      email: emailMap.get(row.user_id) ?? null,
    }));
  };

  const addStoreMemberForActor = async (
    context: AuthAccessContext,
    storeId: string,
    input: { userId?: unknown; email?: unknown; role?: unknown }
  ): Promise<StoreMemberWithProfile> => {
    const { storeRole } = assertStorePermission(context, storeId, 'team:manage');

    if (typeof input.role === 'string' && isPlatformRole(input.role)) {
      rejectPlatformSelfPromotion();
    }

    if (!isStoreMemberRole(input.role)) {
      throw new HttpError(
        400,
        'VALIDATION_ERROR',
        'Papel inválido. Use: store_owner, store_admin, manager, attendant ou cashier.'
      );
    }

    if (!canManageTargetStoreRole(context.platformRole, storeRole, input.role)) {
      throw new HttpError(
        403,
        'FORBIDDEN',
        `Seu nível de acesso não permite atribuir o papel "${input.role}".`
      );
    }

    const db = getDb();
    let targetUserId = typeof input.userId === 'string' ? input.userId.trim() : '';

    if (!targetUserId && typeof input.email === 'string' && input.email.trim()) {
      const emailLookup = await db.query<{ id: string }>(
        `SELECT id FROM auth.users WHERE lower(email) = lower($1) LIMIT 1`,
        [input.email.trim()]
      );
      targetUserId = emailLookup.rows[0]?.id ?? '';
    }

    if (!isValidUuid(targetUserId)) {
      throw new HttpError(
        404,
        'USER_NOT_FOUND',
        'Usuário não encontrado. Ele precisa possuir uma conta cadastrada no Supabase Auth.'
      );
    }

    const profileCheck = await db.query<{ id: string; full_name: string; phone: string | null }>(
      `SELECT id, full_name, phone FROM public.profiles WHERE id = $1`,
      [targetUserId]
    );
    const targetProfile = profileCheck.rows[0];
    if (!targetProfile) {
      throw new HttpError(404, 'USER_NOT_FOUND', 'Perfil do usuário não encontrado.');
    }

    try {
      const inserted = await withAuthenticatedRlsScope(
        {
          actorUserId: context.user.id,
          db,
          env: getEnv(),
        },
        async (scopedDb) => {
          const res = await scopedDb.query<{
            id: string;
            store_id: string;
            user_id: string;
            role: StoreMemberRole;
            status: StoreMemberStatus;
            created_at: string;
            updated_at: string;
          }>(
            `INSERT INTO public.store_members (store_id, user_id, role, status)
             VALUES ($1, $2, $3, 'active')
             RETURNING id, store_id, user_id, role, status, created_at::text, updated_at::text`,
            [storeId, targetUserId, input.role]
          );
          return res.rows[0];
        }
      );

      const emailMap = await resolveEmailsByUserIds(db, [targetUserId]);

      return {
        ...inserted,
        full_name: targetProfile.full_name,
        phone: targetProfile.phone,
        email: emailMap.get(targetUserId) ?? null,
      };
    } catch (err) {
      const pgErr = err as { code?: string; message?: string };
      if (pgErr?.code === '23505') {
        throw new HttpError(
          409,
          'MEMBER_ALREADY_EXISTS',
          'Este usuário já está associado a este estabelecimento.'
        );
      }
      if (pgErr?.code === '23514' || pgErr?.code === '42501') {
        throw new HttpError(
          403,
          'FORBIDDEN',
          pgErr.message || 'Associação de membro bloqueada pela política RLS do banco.'
        );
      }
      throw err;
    }
  };

  const updateStoreMemberForActor = async (
    context: AuthAccessContext,
    storeId: string,
    memberId: string,
    input: { role?: unknown; status?: unknown }
  ): Promise<StoreMemberWithProfile> => {
    const { storeRole } = assertStorePermission(context, storeId, 'team:manage');

    if (!isValidUuid(memberId)) {
      throw new HttpError(400, 'INVALID_MEMBER_ID', 'Identificador de membro inválido.');
    }

    if (typeof input.role === 'string' && isPlatformRole(input.role)) {
      rejectPlatformSelfPromotion();
    }

    const db = getDb();

    let updatedRow: Omit<StoreMemberWithProfile, 'email'>;
    try {
      updatedRow = await withAuthenticatedRlsScope(
        {
          actorUserId: context.user.id,
          db,
          env: getEnv(),
        },
        async (scopedDb) => {
          const existingRes = await scopedDb.query<{
            id: string;
            store_id: string;
            user_id: string;
            role: StoreMemberRole;
            status: StoreMemberStatus;
          }>(
            `SELECT id, store_id, user_id, role, status
             FROM public.store_members
             WHERE id = $1 AND store_id = $2`,
            [memberId, storeId]
          );

          const existing = existingRes.rows[0];
          if (!existing) {
            throw new HttpError(404, 'MEMBER_NOT_FOUND', 'Membro não encontrado neste estabelecimento.');
          }

          // Nunca permite auto-alteração de papel por usuários que não são platform_owner
          if (
            existing.user_id === context.user.id &&
            context.platformRole !== 'platform_owner' &&
            input.role !== undefined &&
            input.role !== existing.role
          ) {
            throw new HttpError(
              403,
              'SELF_PRIVILEGE_CHANGE_FORBIDDEN',
              'Não é permitido alterar o próprio papel de acesso.'
            );
          }

          const nextRole = input.role !== undefined ? input.role : existing.role;
          const nextStatus = input.status !== undefined ? input.status : existing.status;

          if (!isStoreMemberRole(nextRole)) {
            throw new HttpError(400, 'VALIDATION_ERROR', 'Papel de estabelecimento inválido.');
          }
          if (!isValidMemberStatus(nextStatus)) {
            throw new HttpError(400, 'VALIDATION_ERROR', 'Status de membro inválido.');
          }

          if (
            !canManageTargetStoreRole(context.platformRole, storeRole, existing.role) ||
            !canManageTargetStoreRole(context.platformRole, storeRole, nextRole)
          ) {
            throw new HttpError(
              403,
              'FORBIDDEN',
              'Seu nível de acesso não permite alterar este papel.'
            );
          }

          const updateRes = await scopedDb.query<{ id: string }>(
            `UPDATE public.store_members
             SET role = $3, status = $4
             WHERE id = $1 AND store_id = $2
             RETURNING id`,
            [memberId, storeId, nextRole, nextStatus]
          );

          if (!updateRes.rows[0]) {
            throw new HttpError(
              403,
              'FORBIDDEN',
              'A política RLS impediu a alteração deste membro.'
            );
          }

          const refreshed = await scopedDb.query<Omit<StoreMemberWithProfile, 'email'>>(
            `SELECT
               sm.id, sm.store_id, sm.user_id, sm.role, sm.status,
               p.full_name, p.phone,
               sm.created_at::text, sm.updated_at::text
             FROM public.store_members sm
             INNER JOIN public.profiles p ON p.id = sm.user_id
             WHERE sm.id = $1`,
            [memberId]
          );
          return refreshed.rows[0];
        }
      );
    } catch (err) {
      if (err instanceof HttpError) throw err;
      const pgErr = err as { code?: string; message?: string };
      if (pgErr?.code === '23514' || pgErr?.code === '42501') {
        throw new HttpError(403, 'FORBIDDEN', pgErr.message || 'Alteração de membro bloqueada pelo banco.');
      }
      throw err;
    }

    const emailMap = await resolveEmailsByUserIds(db, [updatedRow.user_id]);
    return {
      ...updatedRow,
      email: emailMap.get(updatedRow.user_id) ?? null,
    };
  };

  const removeStoreMemberForActor = async (
    context: AuthAccessContext,
    storeId: string,
    memberId: string
  ): Promise<{ deleted: true; memberId: string }> => {
    const { storeRole } = assertStorePermission(context, storeId, 'team:manage');

    if (!isValidUuid(memberId)) {
      throw new HttpError(400, 'INVALID_MEMBER_ID', 'Identificador de membro inválido.');
    }

    try {
      await withAuthenticatedRlsScope(
        {
          actorUserId: context.user.id,
          db: getDb(),
          env: getEnv(),
        },
        async (scopedDb) => {
          const existingRes = await scopedDb.query<{
            id: string;
            user_id: string;
            role: StoreMemberRole;
          }>(
            `SELECT id, user_id, role
             FROM public.store_members
             WHERE id = $1 AND store_id = $2`,
            [memberId, storeId]
          );

          const existing = existingRes.rows[0];
          if (!existing) {
            throw new HttpError(404, 'MEMBER_NOT_FOUND', 'Membro não encontrado neste estabelecimento.');
          }

          if (!canManageTargetStoreRole(context.platformRole, storeRole, existing.role)) {
            throw new HttpError(403, 'FORBIDDEN', 'Você não possui permissão para remover este membro.');
          }

          const deleted = await scopedDb.query<{ id: string }>(
            `DELETE FROM public.store_members WHERE id = $1 AND store_id = $2 RETURNING id`,
            [memberId, storeId]
          );
          if (!deleted.rows[0]) {
            throw new HttpError(403, 'FORBIDDEN', 'A política RLS impediu a remoção deste membro.');
          }
        }
      );
    } catch (err) {
      if (err instanceof HttpError) throw err;
      const pgErr = err as { code?: string; message?: string };
      if (pgErr?.code === '23514' || pgErr?.code === '42501') {
        throw new HttpError(403, 'FORBIDDEN', pgErr.message || 'Remoção bloqueada pelo banco.');
      }
      throw err;
    }

    return { deleted: true, memberId };
  };

  return {
    getUserAccessContext,
    getActorStoreRole,
    assertStorePermission,
    assertPlatformPermission,
    rejectPlatformSelfPromotion,
    listAccessibleStores,
    getStoreWithSettings,
    createStoreForActor,
    updateStoreSettingsForActor,
    listStoreMembersForActor,
    addStoreMemberForActor,
    updateStoreMemberForActor,
    removeStoreMemberForActor,
  };
}

export type AuthorizationService = ReturnType<typeof createAuthorizationService>;
