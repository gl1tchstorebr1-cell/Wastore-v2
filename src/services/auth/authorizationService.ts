import type {
  AppPermission,
  AuthAccessContext,
  PlatformRole,
  StoreMemberRole,
  StoreMemberStatus,
  StoreMemberWithProfile,
  StoreRecord,
} from '@shared';
import {
  canManageTargetStoreRole,
  getManageableStoreRoles,
  hasEffectivePermission,
  ROLE_LABELS,
} from '@rules';
import { apiClient } from '../api/httpClient';

/**
 * Serviço de AUTORIZAÇÃO no frontend.
 * Consulta sempre o backend Express autenticado pelo JWT do Supabase Auth
 * (nunca decide segurança apenas na interface).
 */
export const frontendAuthorizationService = {
  async fetchAccessContext(accessToken: string): Promise<AuthAccessContext> {
    return apiClient.get<AuthAccessContext>('/auth/me', { accessToken });
  },

  async listAccessibleStores(accessToken: string): Promise<StoreRecord[]> {
    return apiClient.get<StoreRecord[]>('/stores', { accessToken });
  },

  async createStore(
    accessToken: string,
    payload: { name: string; slug?: string }
  ): Promise<StoreRecord> {
    return apiClient.post<StoreRecord>('/stores', payload, { accessToken });
  },

  async listStoreMembers(
    accessToken: string,
    storeId: string
  ): Promise<StoreMemberWithProfile[]> {
    return apiClient.get<StoreMemberWithProfile[]>(`/stores/${encodeURIComponent(storeId)}/members`, {
      accessToken,
    });
  },

  async addStoreMember(
    accessToken: string,
    storeId: string,
    payload: { email?: string; userId?: string; role: StoreMemberRole }
  ): Promise<StoreMemberWithProfile> {
    return apiClient.post<StoreMemberWithProfile>(
      `/stores/${encodeURIComponent(storeId)}/members`,
      payload,
      { accessToken }
    );
  },

  async updateStoreMember(
    accessToken: string,
    storeId: string,
    memberId: string,
    payload: { role?: StoreMemberRole; status?: StoreMemberStatus }
  ): Promise<StoreMemberWithProfile> {
    return apiClient.patch<StoreMemberWithProfile>(
      `/stores/${encodeURIComponent(storeId)}/members/${encodeURIComponent(memberId)}`,
      payload,
      { accessToken }
    );
  },

  async removeStoreMember(
    accessToken: string,
    storeId: string,
    memberId: string
  ): Promise<{ deleted: true; memberId: string }> {
    return apiClient.delete<{ deleted: true; memberId: string }>(
      `/stores/${encodeURIComponent(storeId)}/members/${encodeURIComponent(memberId)}`,
      { accessToken }
    );
  },

  hasPermission(
    platformRole: PlatformRole | null,
    storeRole: StoreMemberRole | null,
    permission: AppPermission
  ): boolean {
    return hasEffectivePermission(platformRole, storeRole, permission);
  },

  getManageableRoles(
    platformRole: PlatformRole | null,
    storeRole: StoreMemberRole | null
  ): StoreMemberRole[] {
    return getManageableStoreRoles(platformRole, storeRole);
  },

  canManageRole(
    platformRole: PlatformRole | null,
    storeRole: StoreMemberRole | null,
    targetRole: StoreMemberRole
  ): boolean {
    return canManageTargetStoreRole(platformRole, storeRole, targetRole);
  },

  getRoleLabel(role: PlatformRole | StoreMemberRole): string {
    return ROLE_LABELS[role];
  },
};
