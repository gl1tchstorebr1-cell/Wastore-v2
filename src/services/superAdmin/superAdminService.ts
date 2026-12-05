import type {
  PlatformAuditLogRecord,
  PlatformRole,
  PlatformSettingsRecord,
  StoreMemberRole,
  StoreMemberStatus,
  StoreOnboardingInput,
  StoreOnboardingResult,
  SuperAdminDashboardSummary,
  SuperAdminPlansOverview,
  SuperAdminStoreDetail,
  SuperAdminStoreListItem,
  SuperAdminStoreStatusAction,
  SuperAdminUserRecord,
  UpdatePlatformSettingsInput,
  UpdateSuperAdminStoreInput,
} from '@shared';
import { apiClient } from '../api/httpClient';

function buildQuery(params: Record<string, string | number | undefined>): string {
  const sp = new URLSearchParams();
  for (const [key, val] of Object.entries(params)) {
    if (val !== undefined && String(val).trim() !== '') {
      sp.set(key, String(val).trim());
    }
  }
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

export const frontendSuperAdminService = {
  getDashboard(accessToken: string): Promise<SuperAdminDashboardSummary> {
    return apiClient.get<SuperAdminDashboardSummary>('/super-admin/dashboard', { accessToken });
  },

  listStores(
    accessToken: string,
    filters?: { search?: string; status?: string; plan?: string; segment?: string }
  ): Promise<SuperAdminStoreListItem[]> {
    const query = buildQuery({
      search: filters?.search,
      status: filters?.status,
      plan: filters?.plan,
      segment: filters?.segment,
    });
    return apiClient.get<SuperAdminStoreListItem[]>(`/super-admin/stores${query}`, { accessToken });
  },

  createStoreManual(
    accessToken: string,
    payload: StoreOnboardingInput
  ): Promise<StoreOnboardingResult> {
    return apiClient.post<StoreOnboardingResult>('/super-admin/stores', payload, { accessToken });
  },

  getStoreDetail(accessToken: string, storeId: string): Promise<SuperAdminStoreDetail> {
    return apiClient.get<SuperAdminStoreDetail>(
      `/super-admin/stores/${encodeURIComponent(storeId)}`,
      { accessToken }
    );
  },

  updateStore(
    accessToken: string,
    storeId: string,
    payload: UpdateSuperAdminStoreInput
  ): Promise<SuperAdminStoreListItem> {
    return apiClient.patch<SuperAdminStoreListItem>(
      `/super-admin/stores/${encodeURIComponent(storeId)}`,
      payload,
      { accessToken }
    );
  },

  changeStoreStatus(
    accessToken: string,
    storeId: string,
    action: SuperAdminStoreStatusAction,
    reason?: string
  ): Promise<SuperAdminStoreListItem> {
    return apiClient.post<SuperAdminStoreListItem>(
      `/super-admin/stores/${encodeURIComponent(storeId)}/status`,
      { action, reason },
      { accessToken }
    );
  },

  getPlansOverview(accessToken: string): Promise<SuperAdminPlansOverview> {
    return apiClient.get<SuperAdminPlansOverview>('/super-admin/plans', { accessToken });
  },

  listUsers(
    accessToken: string,
    filters?: { search?: string; roleFilter?: string }
  ): Promise<SuperAdminUserRecord[]> {
    const query = buildQuery({
      search: filters?.search,
      roleFilter: filters?.roleFilter,
    });
    return apiClient.get<SuperAdminUserRecord[]>(`/super-admin/users${query}`, { accessToken });
  },

  updateUserPlatformRole(
    accessToken: string,
    userId: string,
    role: PlatformRole | null
  ): Promise<{ userId: string; platformRole: PlatformRole | null }> {
    return apiClient.patch<{ userId: string; platformRole: PlatformRole | null }>(
      `/super-admin/users/${encodeURIComponent(userId)}/platform-role`,
      { role },
      { accessToken }
    );
  },

  upsertUserStoreMembership(
    accessToken: string,
    userId: string,
    payload: { storeId: string; role: StoreMemberRole; status?: StoreMemberStatus }
  ): Promise<{
    membershipId: string;
    storeId: string;
    userId: string;
    role: StoreMemberRole;
    status: StoreMemberStatus;
  }> {
    return apiClient.post(
      `/super-admin/users/${encodeURIComponent(userId)}/memberships`,
      payload,
      { accessToken }
    );
  },

  removeUserStoreMembership(
    accessToken: string,
    membershipId: string
  ): Promise<{ deleted: true; membershipId: string }> {
    return apiClient.delete<{ deleted: true; membershipId: string }>(
      `/super-admin/memberships/${encodeURIComponent(membershipId)}`,
      { accessToken }
    );
  },

  getPlatformSettings(accessToken: string): Promise<PlatformSettingsRecord> {
    return apiClient.get<PlatformSettingsRecord>('/super-admin/settings', { accessToken });
  },

  updatePlatformSettings(
    accessToken: string,
    payload: UpdatePlatformSettingsInput
  ): Promise<PlatformSettingsRecord> {
    return apiClient.patch<PlatformSettingsRecord>('/super-admin/settings', payload, {
      accessToken,
    });
  },

  listAuditLogs(
    accessToken: string,
    filters?: { action?: string; targetType?: string; search?: string; limit?: number }
  ): Promise<PlatformAuditLogRecord[]> {
    const query = buildQuery({
      action: filters?.action,
      targetType: filters?.targetType,
      search: filters?.search,
      limit: filters?.limit,
    });
    return apiClient.get<PlatformAuditLogRecord[]>(`/super-admin/audit-logs${query}`, {
      accessToken,
    });
  },
};
