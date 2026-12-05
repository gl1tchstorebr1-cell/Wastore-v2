import type { AuthorizedStoreContext, StoreDomainRecord } from '@shared';
import { apiClient } from '../api/httpClient';

export interface ResolveStoreContextOptions {
  accessToken: string;
  storeId?: string | null;
  storeSlug?: string | null;
}

/**
 * Serviço frontend de resolução de contexto Multi-Tenant.
 * Solicita ao backend a resolução e validação real do estabelecimento (com RLS ativa no PostgreSQL).
 * O frontend nunca decide sozinho se um store_id é válido ou autorizado.
 */
export const frontendStoreResolverService = {
  async resolveAuthorizedContext(
    options: ResolveStoreContextOptions
  ): Promise<AuthorizedStoreContext> {
    if (options.storeId) {
      return apiClient.get<AuthorizedStoreContext>(
        `/stores/${encodeURIComponent(options.storeId)}/context`,
        {
          accessToken: options.accessToken,
        }
      );
    }

    return apiClient.get<AuthorizedStoreContext>('/stores/context', {
      accessToken: options.accessToken,
      ...(options.storeSlug ? { storeSlug: options.storeSlug } : {}),
    });
  },

  async listAuthorizedDomains(
    accessToken: string,
    storeId: string
  ): Promise<StoreDomainRecord[]> {
    return apiClient.get<StoreDomainRecord[]>(
      `/stores/${encodeURIComponent(storeId)}/domains`,
      { accessToken }
    );
  },
};
