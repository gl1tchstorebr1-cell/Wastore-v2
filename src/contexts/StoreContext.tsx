import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type {
  AppPermission,
  AuthorizedStoreContext,
  StoreDomainRecord,
  StoreMemberRole,
  StoreRecord,
  StoreSettingsRecord,
  UserStoreMembership,
} from '@shared';
import { ApiClientError } from '../services/api/errors';
import { frontendStoreResolverService } from '../services/tenant/storeResolverService';
import { useAuth } from './AuthContext';
import { clearTenantServiceWorkerCache } from '../lib/pwa/serviceWorkerBridge';

export type StoreContextStatus =
  | 'idle'
  | 'loading'
  | 'ready'
  | 'legacy'
  | 'no_store'
  | 'suspended'
  | 'canceled'
  | 'forbidden'
  | 'not_found'
  | 'error';

export interface StoreContextValue {
  status: StoreContextStatus;
  authorizedContext: AuthorizedStoreContext | null;
  activeStore: StoreRecord | null;
  storeSettings: StoreSettingsRecord | null;
  storeDomains: StoreDomainRecord[];
  storeRole: StoreMemberRole | null;
  storePermissions: AppPermission[];
  availableStores: UserStoreMembership[];
  errorCode: string | null;
  errorMessage: string | null;
  selectStore: (storeId: string) => void;
  refreshStoreContext: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

/**
 * StoreContext Multi-Tenant do frontend.
 * Recebe e mantém exclusivamente o contexto de estabelecimento validado pelo backend
 * (`/api/stores/context` ou `/api/stores/:storeId/context` sob RLS do PostgreSQL).
 */
export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    authMode,
    accessToken,
    activeStoreId,
    memberships,
    platformRole,
    selectActiveStore,
    isInitializing,
    isLoadingAccess,
  } = useAuth();

  const [status, setStatus] = useState<StoreContextStatus>('idle');
  const [authorizedContext, setAuthorizedContext] = useState<AuthorizedStoreContext | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadAuthorizedContext = useCallback(async () => {
    if (isInitializing || isLoadingAccess) return;

    if (authMode === 'none') {
      setAuthorizedContext(null);
      setErrorCode(null);
      setErrorMessage(null);
      setStatus('idle');
      return;
    }

    if (authMode === 'legacy') {
      setAuthorizedContext(null);
      setErrorCode(null);
      setErrorMessage(null);
      setStatus('legacy');
      return;
    }

    if (!accessToken) {
      setAuthorizedContext(null);
      setStatus('idle');
      return;
    }

    if (memberships.length === 0) {
      setAuthorizedContext(null);
      if (platformRole === 'platform_owner') {
        setErrorCode(null);
        setErrorMessage(null);
        setStatus('idle');
        return;
      }
      setErrorCode('NO_STORE_ASSOCIATION');
      setErrorMessage('Sua conta ainda não está associada a nenhum estabelecimento.');
      setStatus('no_store');
      return;
    }

    setStatus('loading');
    setErrorCode(null);
    setErrorMessage(null);

    try {
      const ctx = await frontendStoreResolverService.resolveAuthorizedContext({
        accessToken,
        storeId: activeStoreId,
      });
      setAuthorizedContext(ctx);
      setStatus('ready');
    } catch (err) {
      setAuthorizedContext(null);
      if (err instanceof ApiClientError) {
        setErrorCode(err.code);
        setErrorMessage(err.message);
        if (err.code === 'STORE_SUSPENDED') {
          setStatus('suspended');
          return;
        }
        if (err.code === 'STORE_CANCELED') {
          setStatus('canceled');
          return;
        }
        if (err.code === 'STORE_NOT_FOUND') {
          setStatus('not_found');
          return;
        }
        if (err.code === 'NO_STORE_ASSOCIATION') {
          setStatus('no_store');
          return;
        }
        if (err.status === 403) {
          setStatus('forbidden');
          return;
        }
      }
      setErrorCode('STORE_CONTEXT_ERROR');
      setErrorMessage(
        err instanceof Error ? err.message : 'Não foi possível validar o contexto do estabelecimento.'
      );
      setStatus('error');
    }
  }, [
    accessToken,
    activeStoreId,
    authMode,
    isInitializing,
    isLoadingAccess,
    memberships.length,
    platformRole,
  ]);

  useEffect(() => {
    void loadAuthorizedContext();
  }, [loadAuthorizedContext]);

  const selectStore = useCallback(
    (storeId: string) => {
      void clearTenantServiceWorkerCache();
      selectActiveStore(storeId);
    },
    [selectActiveStore]
  );

  const value = useMemo<StoreContextValue>(
    () => ({
      status,
      authorizedContext,
      activeStore: authorizedContext?.store ?? null,
      storeSettings: authorizedContext?.settings ?? null,
      storeDomains: authorizedContext?.domains ?? [],
      storeRole: authorizedContext?.role ?? null,
      storePermissions: authorizedContext?.permissions ?? [],
      availableStores: memberships,
      errorCode,
      errorMessage,
      selectStore,
      refreshStoreContext: loadAuthorizedContext,
    }),
    [
      status,
      authorizedContext,
      memberships,
      errorCode,
      errorMessage,
      selectStore,
      loadAuthorizedContext,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export function useStoreContext(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStoreContext deve ser utilizado dentro de <StoreProvider>.');
  }
  return ctx;
}
