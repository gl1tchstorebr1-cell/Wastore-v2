import type {
  PublicStoreResolutionResult,
  StoreAssetKind,
  StoreDomainRecord,
  StoreDomainType,
  StoreVisualIdentity,
  UpdateStoreBrandingInput,
  UploadedBrandingAssetResult,
} from '@shared';
import { apiClient } from '../api/httpClient';

export interface UploadBrandingAssetPayload {
  kind: StoreAssetKind;
  mimeType: string;
  fileName?: string;
  dataBase64: string;
}

export interface RegisterStoreDomainPayload {
  hostname: string;
  domainType: StoreDomainType;
}

export const frontendBrandingService = {
  resolvePublicStoreBySlug(slug: string): Promise<PublicStoreResolutionResult> {
    return apiClient.get<PublicStoreResolutionResult>(
      `/public/stores/by-slug/${encodeURIComponent(slug.trim())}`
    );
  },

  resolvePublicStoreByHost(hostname?: string): Promise<PublicStoreResolutionResult> {
    const query = hostname ? `?hostname=${encodeURIComponent(hostname.trim())}` : '';
    return apiClient.get<PublicStoreResolutionResult>(`/public/stores/resolve${query}`);
  },

  getStoreBranding(accessToken: string, storeId: string): Promise<StoreVisualIdentity> {
    return apiClient.get<StoreVisualIdentity>(`/stores/${encodeURIComponent(storeId)}/branding`, {
      accessToken,
    });
  },

  updateStoreBranding(
    accessToken: string,
    storeId: string,
    payload: UpdateStoreBrandingInput
  ): Promise<StoreVisualIdentity> {
    return apiClient.patch<StoreVisualIdentity>(
      `/stores/${encodeURIComponent(storeId)}/branding`,
      payload,
      { accessToken }
    );
  },

  uploadStoreBrandingAsset(
    accessToken: string,
    storeId: string,
    payload: UploadBrandingAssetPayload
  ): Promise<{ asset: UploadedBrandingAssetResult; identity: StoreVisualIdentity }> {
    return apiClient.post<{ asset: UploadedBrandingAssetResult; identity: StoreVisualIdentity }>(
      `/stores/${encodeURIComponent(storeId)}/branding/assets`,
      payload,
      { accessToken, timeoutMs: 30000 }
    );
  },

  listStoreDomains(accessToken: string, storeId: string): Promise<StoreDomainRecord[]> {
    return apiClient.get<StoreDomainRecord[]>(`/stores/${encodeURIComponent(storeId)}/domains`, {
      accessToken,
    });
  },

  registerStoreDomain(
    accessToken: string,
    storeId: string,
    payload: RegisterStoreDomainPayload
  ): Promise<StoreDomainRecord> {
    return apiClient.post<StoreDomainRecord>(
      `/stores/${encodeURIComponent(storeId)}/domains`,
      payload,
      { accessToken }
    );
  },

  verifyStoreDomain(
    accessToken: string,
    storeId: string,
    domainId: string
  ): Promise<StoreDomainRecord> {
    return apiClient.post<StoreDomainRecord>(
      `/stores/${encodeURIComponent(storeId)}/domains/${encodeURIComponent(domainId)}/verify`,
      {},
      { accessToken }
    );
  },

  deleteStoreDomain(
    accessToken: string,
    storeId: string,
    domainId: string
  ): Promise<{ deleted: true; domainId: string }> {
    return apiClient.delete<{ deleted: true; domainId: string }>(
      `/stores/${encodeURIComponent(storeId)}/domains/${encodeURIComponent(domainId)}`,
      { accessToken }
    );
  },
};
