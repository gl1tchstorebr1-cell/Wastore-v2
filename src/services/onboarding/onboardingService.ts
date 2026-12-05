import type {
  ManualStoreOnboardingInput,
  OnboardingPlanCatalogItem,
  SlugAvailabilityResult,
  StoreOnboardingInput,
  StoreOnboardingResult,
  StoreOwnerInvitationPreview,
  StoreOwnerInvitationSummary,
  StoreRecord,
} from '@shared';
import { apiClient } from '../api/httpClient';

export interface PlatformOnboardingStoreItem {
  store: StoreRecord;
  latestInvitation: StoreOwnerInvitationSummary | null;
}

/**
 * Serviço frontend de cadastro manual/automático de estabelecimentos,
 * verificação de slug disponível e ativação segura via convite.
 */
export const frontendOnboardingService = {
  async getPlanCatalog(): Promise<OnboardingPlanCatalogItem[]> {
    return apiClient.get<OnboardingPlanCatalogItem[]>('/onboarding/plans');
  },

  async checkSlugAvailability(slug: string): Promise<SlugAvailabilityResult> {
    return apiClient.get<SlugAvailabilityResult>(
      `/onboarding/slug-availability?slug=${encodeURIComponent(slug)}`
    );
  },

  async createStoreSelfService(
    accessToken: string,
    payload: StoreOnboardingInput
  ): Promise<StoreOnboardingResult> {
    return apiClient.post<StoreOnboardingResult>('/onboarding/self-service', payload, {
      accessToken,
    });
  },

  async createStoreManual(
    accessToken: string,
    payload: ManualStoreOnboardingInput
  ): Promise<StoreOnboardingResult> {
    return apiClient.post<StoreOnboardingResult>('/onboarding/manual', payload, {
      accessToken,
    });
  },

  async listPlatformStores(accessToken: string): Promise<PlatformOnboardingStoreItem[]> {
    return apiClient.get<PlatformOnboardingStoreItem[]>('/onboarding/manual/stores', {
      accessToken,
    });
  },

  async getInvitationPreview(token: string): Promise<StoreOwnerInvitationPreview> {
    return apiClient.get<StoreOwnerInvitationPreview>(
      `/onboarding/invitations/${encodeURIComponent(token)}`
    );
  },

  async acceptInvitation(
    accessToken: string,
    token: string
  ): Promise<{ store: StoreRecord; role: 'store_owner'; invitationId: string }> {
    return apiClient.post<{ store: StoreRecord; role: 'store_owner'; invitationId: string }>(
      `/onboarding/invitations/${encodeURIComponent(token)}/accept`,
      {},
      { accessToken }
    );
  },
};
