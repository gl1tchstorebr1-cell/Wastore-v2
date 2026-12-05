import type {
  AppPermission,
  PlatformRole,
  StoreMemberRole,
  StoreRole,
} from '../shared-types/saas.ts';

export const PLATFORM_ROLES: readonly PlatformRole[] = [
  'platform_owner',
  'platform_support',
] as const;

export const STORE_MEMBER_ROLES: readonly StoreMemberRole[] = [
  'store_owner',
  'store_admin',
  'manager',
  'attendant',
  'cashier',
] as const;

export const ROLE_LABELS: Record<StoreRole, string> = {
  platform_owner: 'Dono da Plataforma',
  platform_support: 'Suporte da Plataforma',
  store_owner: 'Proprietário da Loja',
  store_admin: 'Administrador da Loja',
  manager: 'Gerente',
  attendant: 'Atendente',
  cashier: 'Caixa',
};

/**
 * Matriz oficial de permissões baseada no princípio do menor privilégio.
 * ATENÇÃO: No frontend esta matriz serve apenas para exibir/ocultar controles de UX.
 * A autorização definitiva ocorre sempre no backend Express + RLS do PostgreSQL.
 */
export const ROLE_PERMISSIONS_MAP: Record<StoreRole, readonly AppPermission[]> = {
  platform_owner: [
    'store:read',
    'store:write',
    'store:domains:manage',
    'catalog:read',
    'catalog:write',
    'orders:read',
    'orders:manage',
    'orders:payment',
    'finance:read',
    'finance:manage',
    'team:read',
    'team:manage',
    'settings:read',
    'settings:write',
    'platform:read',
    'platform:manage',
  ],
  platform_support: [
    'store:read',
    'catalog:read',
    'orders:read',
    'finance:read',
    'team:read',
    'settings:read',
    'platform:read',
  ],
  store_owner: [
    'store:read',
    'store:write',
    'store:domains:manage',
    'catalog:read',
    'catalog:write',
    'orders:read',
    'orders:manage',
    'orders:payment',
    'finance:read',
    'finance:manage',
    'team:read',
    'team:manage',
    'settings:read',
    'settings:write',
  ],
  store_admin: [
    'store:read',
    'store:write',
    'catalog:read',
    'catalog:write',
    'orders:read',
    'orders:manage',
    'orders:payment',
    'finance:read',
    'finance:manage',
    'team:read',
    'team:manage',
    'settings:read',
    'settings:write',
  ],
  manager: [
    'store:read',
    'catalog:read',
    'catalog:write',
    'orders:read',
    'orders:manage',
    'orders:payment',
    'finance:read',
    'team:read',
    'team:manage',
    'settings:read',
  ],
  attendant: [
    'store:read',
    'catalog:read',
    'orders:read',
    'orders:manage',
  ],
  cashier: [
    'store:read',
    'catalog:read',
    'orders:read',
    'orders:manage',
    'orders:payment',
    'finance:read',
  ],
};

export function isPlatformRole(value: unknown): value is PlatformRole {
  return typeof value === 'string' && PLATFORM_ROLES.includes(value as PlatformRole);
}

export function isStoreMemberRole(value: unknown): value is StoreMemberRole {
  return typeof value === 'string' && STORE_MEMBER_ROLES.includes(value as StoreMemberRole);
}

export function getPermissionsForRole(role: StoreRole): AppPermission[] {
  return [...ROLE_PERMISSIONS_MAP[role]];
}

export function getEffectivePermissions(
  platformRole: PlatformRole | null,
  storeRole: StoreMemberRole | null
): AppPermission[] {
  const combined = new Set<AppPermission>();
  if (platformRole) {
    for (const perm of ROLE_PERMISSIONS_MAP[platformRole]) {
      combined.add(perm);
    }
  }
  if (storeRole) {
    for (const perm of ROLE_PERMISSIONS_MAP[storeRole]) {
      combined.add(perm);
    }
  }
  return Array.from(combined);
}

export function hasEffectivePermission(
  platformRole: PlatformRole | null,
  storeRole: StoreMemberRole | null,
  permission: AppPermission
): boolean {
  if (platformRole && ROLE_PERMISSIONS_MAP[platformRole].includes(permission)) {
    return true;
  }
  if (storeRole && ROLE_PERMISSIONS_MAP[storeRole].includes(permission)) {
    return true;
  }
  return false;
}

/**
 * Define quais papéis de loja um ator pode atribuir ou modificar.
 * Nunca permite atribuir papéis globais (platform_owner / platform_support).
 */
export function getManageableStoreRoles(
  actorPlatformRole: PlatformRole | null,
  actorStoreRole: StoreMemberRole | null
): StoreMemberRole[] {
  if (actorPlatformRole === 'platform_owner' || actorStoreRole === 'store_owner') {
    return ['store_owner', 'store_admin', 'manager', 'attendant', 'cashier'];
  }
  if (actorStoreRole === 'store_admin') {
    return ['store_admin', 'manager', 'attendant', 'cashier'];
  }
  if (actorStoreRole === 'manager') {
    return ['attendant', 'cashier'];
  }
  return [];
}

export function canManageTargetStoreRole(
  actorPlatformRole: PlatformRole | null,
  actorStoreRole: StoreMemberRole | null,
  targetRole: StoreMemberRole
): boolean {
  return getManageableStoreRoles(actorPlatformRole, actorStoreRole).includes(targetRole);
}
