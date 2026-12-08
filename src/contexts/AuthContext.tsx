import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import type {
  AppPermission,
  AuthAccessContext,
  PlatformRole,
  StoreMemberRole,
  UserStoreMembership,
} from '@shared';
import { webEnv } from '../config/env';
import { frontendAuthService } from '../services/auth/authService';
import { frontendAuthorizationService } from '../services/auth/authorizationService';
import { useAppContext } from '../../store';
import { clearPrivateServiceWorkerCaches } from '../lib/pwa/serviceWorkerBridge';
import { clearAllOfflineOperations } from '../lib/pwa/offlineQueue';

const ACTIVE_STORE_STORAGE_KEY = 'zapstore_active_store_id';

export interface AuthContextValue {
  isInitializing: boolean;
  isLoadingAccess: boolean;
  isSupabaseAuthAvailable: boolean;
  session: Session | null;
  accessToken: string | null;
  accessContext: AuthAccessContext | null;
  authMode: 'none' | 'supabase' | 'legacy';
  isAuthenticated: boolean;
  isPasswordRecoveryMode: boolean;
  activeStoreId: string | null;
  activeMembership: UserStoreMembership | null;
  platformRole: PlatformRole | null;
  activeStoreRole: StoreMemberRole | null;
  memberships: UserStoreMembership[];
  accessError: string | null;
  signIn: (email: string, password: string) => Promise<AuthAccessContext | null>;
  signUp: (email: string, password: string, fullName: string, phone?: string) => Promise<{
    needsEmailConfirmation: boolean;
    accessContext: AuthAccessContext | null;
  }>;
  signOut: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  updatePassword: (newPassword: string) => Promise<void>;
  refreshAccessContext: () => Promise<AuthAccessContext | null>;
  selectActiveStore: (storeId: string) => void;
  hasPermission: (permission: AppPermission) => boolean;
  loginLegacy: (username: string, password: string) => boolean;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function readSavedStoreId(): string | null {
  try {
    return window.localStorage.getItem(ACTIVE_STORE_STORAGE_KEY);
  } catch {
    return null;
  }
}

function saveStoreId(storeId: string | null): void {
  try {
    if (storeId) {
      window.localStorage.setItem(ACTIVE_STORE_STORAGE_KEY, storeId);
    } else {
      window.localStorage.removeItem(ACTIVE_STORE_STORAGE_KEY);
    }
  } catch {
    // Ignora falha de storage em navegadores restritivos
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isLoggedIn: isLegacyLoggedIn, login: legacyLoginFn, logout: legacyLogoutFn } =
    useAppContext();

  const [isInitializing, setIsInitializing] = useState(true);
  const [isLoadingAccess, setIsLoadingAccess] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [accessContext, setAccessContext] = useState<AuthAccessContext | null>(null);
  const [activeStoreId, setActiveStoreId] = useState<string | null>(() => readSavedStoreId());
  const [isPasswordRecoveryMode, setIsPasswordRecoveryMode] = useState(false);
  const [accessError, setAccessError] = useState<string | null>(null);

  const inFlightSyncRef = useRef<{
    token: string;
    promise: Promise<AuthAccessContext | null>;
  } | null>(null);
  const loadedTokenRef = useRef<string | null>(null);
  const latestAccessContextRef = useRef<AuthAccessContext | null>(null);

  const isSupabaseAuthAvailable = frontendAuthService.isConfigured();

  const syncAccessContext = useCallback(
    async (currentSession: Session | null, options?: { force?: boolean }) => {
      const token = currentSession?.access_token;
      if (!token) {
        inFlightSyncRef.current = null;
        loadedTokenRef.current = null;
        latestAccessContextRef.current = null;
        setAccessContext(null);
        setAccessError(null);
        setIsLoadingAccess(false);
        return null;
      }

      if (!options?.force && loadedTokenRef.current === token && latestAccessContextRef.current) {
        setIsLoadingAccess(false);
        return latestAccessContextRef.current;
      }

      if (inFlightSyncRef.current?.token === token) {
        return inFlightSyncRef.current.promise;
      }

      setIsLoadingAccess(true);
      setAccessError(null);

      const requestPromise = (async () => {
        try {
          const ctx = await frontendAuthorizationService.fetchAccessContext(token);
          loadedTokenRef.current = token;
          latestAccessContextRef.current = ctx;
          setAccessContext(ctx);
          setAccessError(null);

          // Seleciona apenas uma loja à qual o usuário esteja efetivamente associado no banco
          setActiveStoreId((prev) => {
            const stillValid = prev && ctx.memberships.some((m) => m.storeId === prev);
            const resolved = stillValid ? prev : ctx.memberships[0]?.storeId ?? null;
            saveStoreId(resolved);
            return resolved;
          });

          return ctx;
        } catch (err) {
          loadedTokenRef.current = null;
          latestAccessContextRef.current = null;
          const message =
            err instanceof Error ? err.message : 'Não foi possível carregar suas permissões.';
          setAccessError(message);
          setAccessContext(null);
          return null;
        } finally {
          if (inFlightSyncRef.current?.token === token) {
            inFlightSyncRef.current = null;
          }
          setIsLoadingAccess(false);
        }
      })();

      inFlightSyncRef.current = { token, promise: requestPromise };
      return requestPromise;
    },
    []
  );

  useEffect(() => {
    let active = true;

    const init = async () => {
      try {
        const restored = await frontendAuthService.restoreSession();
        if (!active) return;
        setSession(restored);
        if (restored) {
          await syncAccessContext(restored);
        }
      } finally {
        if (active) {
          setIsInitializing(false);
        }
      }
    };

    void init();

    const unsubscribe = frontendAuthService.subscribeAuthChanges((event, nextSession) => {
      if (!active) return;
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecoveryMode(true);
      }
      if (event === 'SIGNED_OUT') {
        inFlightSyncRef.current = null;
        loadedTokenRef.current = null;
        latestAccessContextRef.current = null;
        setIsPasswordRecoveryMode(false);
        setSession(null);
        setAccessContext(null);
        setActiveStoreId(null);
        setAccessError(null);
        setIsLoadingAccess(false);
        saveStoreId(null);
        void clearPrivateServiceWorkerCaches();
        void clearAllOfflineOperations();
        return;
      }

      setSession(nextSession);
      void syncAccessContext(nextSession);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [syncAccessContext]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      setAccessError(null);
      const result = await frontendAuthService.signInWithPassword(email, password);
      if (isLegacyLoggedIn) {
        legacyLogoutFn();
      }
      setSession(result.session);
      return syncAccessContext(result.session);
    },
    [isLegacyLoggedIn, legacyLogoutFn, syncAccessContext]
  );

  const signUp = useCallback(
    async (email: string, password: string, fullName: string, phone?: string) => {
      setAccessError(null);
      const result = await frontendAuthService.signUp(email, password, fullName, phone);
      let ctx: AuthAccessContext | null = null;
      if (result.session) {
        if (isLegacyLoggedIn) {
          legacyLogoutFn();
        }
        setSession(result.session);
        ctx = await syncAccessContext(result.session);
      }
      return { needsEmailConfirmation: result.needsEmailConfirmation, accessContext: ctx };
    },
    [isLegacyLoggedIn, legacyLogoutFn, syncAccessContext]
  );

  const signOut = useCallback(async () => {
    inFlightSyncRef.current = null;
    loadedTokenRef.current = null;
    latestAccessContextRef.current = null;
    if (session) {
      await frontendAuthService.signOut();
    }
    if (isLegacyLoggedIn) {
      legacyLogoutFn();
    }
    setSession(null);
    setAccessContext(null);
    setActiveStoreId(null);
    setIsPasswordRecoveryMode(false);
    setAccessError(null);
    setIsLoadingAccess(false);
    saveStoreId(null);
    await Promise.all([
      clearPrivateServiceWorkerCaches(),
      clearAllOfflineOperations(),
    ]);
  }, [isLegacyLoggedIn, legacyLogoutFn, session]);

  const requestPasswordReset = useCallback(async (email: string) => {
    await frontendAuthService.requestPasswordReset(email);
  }, []);

  const updatePassword = useCallback(async (newPassword: string) => {
    await frontendAuthService.updatePassword(newPassword);
    setIsPasswordRecoveryMode(false);
  }, []);

  const refreshAccessContext = useCallback(async () => {
    return syncAccessContext(session, { force: true });
  }, [session, syncAccessContext]);

  const selectActiveStore = useCallback(
    (storeId: string) => {
      const allowed = accessContext?.memberships.some((m) => m.storeId === storeId);
      if (!allowed) return;
      setActiveStoreId(storeId);
      saveStoreId(storeId);
    },
    [accessContext]
  );

  const loginLegacy = useCallback(
    (username: string, password: string) => {
      if (!webEnv.allowLegacyLocalAuth) {
        return false;
      }
      return legacyLoginFn(username, password);
    },
    [legacyLoginFn]
  );

  const authMode: AuthContextValue['authMode'] = session
    ? 'supabase'
    : webEnv.allowLegacyLocalAuth && isLegacyLoggedIn
      ? 'legacy'
      : 'none';

  const memberships = accessContext?.memberships ?? [];
  const activeMembership =
    memberships.find((m) => m.storeId === activeStoreId) ?? memberships[0] ?? null;
  const platformRole = accessContext?.platformRole ?? null;
  const activeStoreRole = activeMembership?.role ?? null;

  const hasPermission = useCallback(
    (permission: AppPermission): boolean => {
      if (authMode === 'legacy') {
        // Modo demonstração legado temporário preserva compatibilidade das telas locais
        return permission !== 'platform:manage' && permission !== 'platform:read';
      }
      if (authMode !== 'supabase') {
        return false;
      }
      return frontendAuthorizationService.hasPermission(platformRole, activeStoreRole, permission);
    },
    [authMode, platformRole, activeStoreRole]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      isInitializing,
      isLoadingAccess,
      isSupabaseAuthAvailable,
      session,
      accessToken: session?.access_token ?? null,
      accessContext,
      authMode,
      isAuthenticated: authMode !== 'none',
      isPasswordRecoveryMode,
      activeStoreId: activeMembership?.storeId ?? null,
      activeMembership,
      platformRole,
      activeStoreRole,
      memberships,
      accessError,
      signIn,
      signUp,
      signOut,
      requestPasswordReset,
      updatePassword,
      refreshAccessContext,
      selectActiveStore,
      hasPermission,
      loginLegacy,
    }),
    [
      isInitializing,
      isLoadingAccess,
      isSupabaseAuthAvailable,
      session,
      accessContext,
      authMode,
      isPasswordRecoveryMode,
      activeMembership,
      platformRole,
      activeStoreRole,
      memberships,
      accessError,
      signIn,
      signUp,
      signOut,
      requestPasswordReset,
      updatePassword,
      refreshAccessContext,
      selectActiveStore,
      hasPermission,
      loginLegacy,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth deve ser utilizado dentro de <AuthProvider>.');
  }
  return ctx;
}
