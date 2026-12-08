import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';
import {
  checkRelatedAppsInstalled,
  detectDeviceEnvironment,
  detectStandaloneMode,
  isInstallBannerInCooldown,
  markInstallBannerDismissed,
  resolveInstallCapability,
  type BeforeInstallPromptEvent,
  type DeviceEnvironment,
  type InstallCapability,
} from '../lib/pwa/pwaDetection';
import { listPendingOfflineOperations } from '../lib/pwa/offlineQueue';

export interface PWAContextValue {
  env: DeviceEnvironment;
  installCapability: InstallCapability;
  isInstalled: boolean;
  isStandalone: boolean;
  canInstall: boolean;
  isBannerVisible: boolean;
  isInstallModalOpen: boolean;
  openInstallModal: () => void;
  closeInstallModal: () => void;
  promptInstall: () => Promise<'accepted' | 'dismissed' | 'manual' | 'unavailable'>;
  dismissInstallBanner: () => void;
  isOnline: boolean;
  justReconnected: boolean;
  updateAvailable: boolean;
  offlineReady: boolean;
  applyUpdate: () => Promise<void>;
  dismissUpdate: () => void;
  pendingOfflineCount: number;
  refreshPendingOfflineCount: () => Promise<void>;
}

const PWAContext = createContext<PWAContextValue | undefined>(undefined);

const UPDATE_RELOAD_GUARD_KEY = 'zapstore_pwa_updating_ts';

export const PWAProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [env, setEnv] = useState<DeviceEnvironment>(() => detectDeviceEnvironment());
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(() => detectStandaloneMode());
  const [bannerDismissed, setBannerDismissed] = useState<boolean>(() => isInstallBannerInCooldown());
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);

  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [justReconnected, setJustReconnected] = useState(false);
  const reconnectTimerRef = useRef<number | null>(null);

  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [updateDismissed, setUpdateDismissed] = useState(false);
  const [offlineReady, setOfflineReady] = useState(false);
  const updateSwFnRef = useRef<((reloadPage?: boolean) => Promise<void>) | null>(null);

  const [pendingOfflineCount, setPendingOfflineCount] = useState(0);

  const refreshPendingOfflineCount = useCallback(async () => {
    const items = await listPendingOfflineOperations();
    setPendingOfflineCount(items.length);
  }, []);

  // Detecta instalação via múltiplos sinais (display-mode, appinstalled, getInstalledRelatedApps)
  useEffect(() => {
    let active = true;

    const refreshEnvironment = () => {
      const next = detectDeviceEnvironment();
      setEnv(next);
      if (next.isStandalone) {
        setIsInstalled(true);
      }
    };

    refreshEnvironment();

    void checkRelatedAppsInstalled().then((installedRelated) => {
      if (active && installedRelated) {
        setIsInstalled(true);
      }
    });

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setIsInstallModalOpen(false);
    };

    const mql =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(display-mode: standalone)')
        : null;
    const handleDisplayModeChange = () => refreshEnvironment();

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    mql?.addEventListener?.('change', handleDisplayModeChange);

    return () => {
      active = false;
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      mql?.removeEventListener?.('change', handleDisplayModeChange);
    };
  }, []);

  // Monitoramento de conectividade (offline / retorno online)
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setJustReconnected(true);
      if (reconnectTimerRef.current) {
        window.clearTimeout(reconnectTimerRef.current);
      }
      reconnectTimerRef.current = window.setTimeout(() => {
        setJustReconnected(false);
      }, 4500);
      void refreshPendingOfflineCount();
    };

    const handleOffline = () => {
      setIsOnline(false);
      setJustReconnected(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    void refreshPendingOfflineCount();

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      if (reconnectTimerRef.current) {
        window.clearTimeout(reconnectTimerRef.current);
      }
    };
  }, [refreshPendingOfflineCount]);

  // Registro controlado do Service Worker via vite-plugin-pwa (registerType: 'prompt')
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

    let registrationRef: ServiceWorkerRegistration | null = null;
    let intervalId: number | null = null;

    try {
      const updateSW = registerSW({
        immediate: true,
        onNeedRefresh() {
          setUpdateDismissed(false);
          setUpdateAvailable(true);
        },
        onOfflineReady() {
          setOfflineReady(true);
        },
        onRegisteredSW(_swUrl, registration) {
          registrationRef = registration ?? null;
          if (registration) {
            // Verifica atualizações a cada 60 minutos quando online
            intervalId = window.setInterval(() => {
              if (navigator.onLine) {
                void registration.update().catch(() => undefined);
              }
            }, 60 * 60 * 1000);
          }
        },
        onRegisterError() {
          // Falha silenciosa em ambientes onde SW não é permitido (ex.: HTTP inseguro externo)
        },
      });

      updateSwFnRef.current = updateSW;
    } catch {
      // Ambiente sem suporte ao virtual register
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && navigator.onLine && registrationRef) {
        void registrationRef.update().catch(() => undefined);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (intervalId) window.clearInterval(intervalId);
    };
  }, []);

  const installCapability = useMemo(
    () => resolveInstallCapability(env, Boolean(deferredPrompt), isInstalled),
    [env, deferredPrompt, isInstalled]
  );

  const canInstall =
    installCapability === 'native_prompt' ||
    installCapability === 'ios_safari_manual' ||
    installCapability === 'ios_other_browser';

  const isBannerVisible = canInstall && !isInstalled && !bannerDismissed;

  const promptInstall = useCallback(async () => {
    if (isInstalled) return 'unavailable' as const;

    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome === 'accepted') {
          setIsInstalled(true);
          setDeferredPrompt(null);
          setIsInstallModalOpen(false);
          return 'accepted' as const;
        }
        return 'dismissed' as const;
      } catch {
        return 'unavailable' as const;
      }
    }

    if (env.isIOS) {
      setIsInstallModalOpen(true);
      return 'manual' as const;
    }

    return 'unavailable' as const;
  }, [deferredPrompt, env.isIOS, isInstalled]);

  const dismissInstallBanner = useCallback(() => {
    markInstallBannerDismissed();
    setBannerDismissed(true);
  }, []);

  const applyUpdate = useCallback(async () => {
    // Evita loop de recarregamento se já tentou atualizar nos últimos 10s
    try {
      const lastTs = Number(window.sessionStorage.getItem(UPDATE_RELOAD_GUARD_KEY) || '0');
      if (Date.now() - lastTs < 10_000) {
        setUpdateAvailable(false);
        return;
      }
      window.sessionStorage.setItem(UPDATE_RELOAD_GUARD_KEY, String(Date.now()));
    } catch {
      // ignore sessionStorage error
    }

    setUpdateAvailable(false);
    if (updateSwFnRef.current) {
      await updateSwFnRef.current(true);
    } else {
      window.location.reload();
    }
  }, []);

  const dismissUpdate = useCallback(() => {
    setUpdateDismissed(true);
  }, []);

  const value = useMemo<PWAContextValue>(
    () => ({
      env,
      installCapability,
      isInstalled,
      isStandalone: env.isStandalone,
      canInstall,
      isBannerVisible,
      isInstallModalOpen,
      openInstallModal: () => setIsInstallModalOpen(true),
      closeInstallModal: () => setIsInstallModalOpen(false),
      promptInstall,
      dismissInstallBanner,
      isOnline,
      justReconnected,
      updateAvailable: updateAvailable && !updateDismissed,
      offlineReady,
      applyUpdate,
      dismissUpdate,
      pendingOfflineCount,
      refreshPendingOfflineCount,
    }),
    [
      env,
      installCapability,
      isInstalled,
      canInstall,
      isBannerVisible,
      isInstallModalOpen,
      promptInstall,
      dismissInstallBanner,
      isOnline,
      justReconnected,
      updateAvailable,
      updateDismissed,
      offlineReady,
      applyUpdate,
      dismissUpdate,
      pendingOfflineCount,
      refreshPendingOfflineCount,
    ]
  );

  return <PWAContext.Provider value={value}>{children}</PWAContext.Provider>;
};

export function usePWA(): PWAContextValue {
  const ctx = useContext(PWAContext);
  if (!ctx) {
    throw new Error('usePWA deve ser utilizado dentro de <PWAProvider>.');
  }
  return ctx;
}
