import type { AppPermission, PlanLimits, StoreRole } from '../../packages/shared-types/saas.ts';
import {
  canManageTargetStoreRole,
  getEffectivePermissions,
  getManageableStoreRoles,
  getPermissionsForRole,
  hasEffectivePermission,
  isPlatformRole,
  isStoreMemberRole,
  PLATFORM_ROLES,
  ROLE_LABELS,
  ROLE_PERMISSIONS_MAP,
  STORE_MEMBER_ROLES,
} from '../../packages/business-rules/rbac.ts';

export type StorePermission = AppPermission;

export {
  canManageTargetStoreRole,
  getEffectivePermissions,
  getManageableStoreRoles,
  getPermissionsForRole,
  hasEffectivePermission,
  isPlatformRole,
  isStoreMemberRole,
  PLATFORM_ROLES,
  ROLE_LABELS,
  ROLE_PERMISSIONS_MAP,
  STORE_MEMBER_ROLES,
};

export function hasStorePermission(role: StoreRole, permission: StorePermission): boolean {
  return ROLE_PERMISSIONS_MAP[role].includes(permission);
}

export interface QuotaCheckInput {
  resource: 'products' | 'categories' | 'banners' | 'teamMembers';
  currentCount: number;
  limits: PlanLimits;
}

export function canCreateWithinPlanQuota(input: QuotaCheckInput): boolean {
  const map: Record<QuotaCheckInput['resource'], number> = {
    products: input.limits.maxProducts,
    categories: input.limits.maxCategories,
    banners: input.limits.maxBanners,
    teamMembers: input.limits.maxTeamMembers,
  };
  const maxAllowed = map[input.resource];
  if (maxAllowed < 0) return true;
  return input.currentCount < maxAllowed;
}
