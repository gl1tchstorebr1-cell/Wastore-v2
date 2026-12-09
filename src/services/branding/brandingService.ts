import type {
  PublicStoreResolutionResult,
  StoreAssetKind,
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

export const frontendBrandingService = {
  resolvePublicStoreCurrent(): Promise<PublicStoreResolutionResult | null> {
    return apiClient.get<PublicStoreResolutionResult | null>('/public/stores/current');
  },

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
};
