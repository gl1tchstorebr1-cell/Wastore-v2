import type { AppPermission, StoreRole } from '../../packages/shared-types/saas.ts';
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
