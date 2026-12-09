import React from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWA } from '../../src/contexts/PWAContext';
import { webEnv } from '../../src/config/env';

export interface InstallAppBannerProps {
  appName?: string;
  description?: string;
  className?: string;
}

export const InstallAppBanner: React.FC<InstallAppBannerProps> = ({
  appName = webEnv.storeName || webEnv.appBrandName || 'aplicativo',
  description = 'Acesse mais rápido na tela inicial, com experiência de aplicativo e avisos importantes.',
  className = '',
}) => {
  const {
    isBannerVisible,
    installCapability,
    promptInstall,
    openInstallModal,
    dismissInstallBanner,
  } = usePWA();

  if (!isBannerVisible) return null;

  const handleInstall = async () => {
    if (installCapability === 'native_prompt') {
      await promptInstall();
      return;
    }
    openInstallModal();
  };

  return (
    <div
      role="region"
      aria-label={`Instalar aplicativo ${appName}`}
      className={`rounded-2xl border border-blue-200/80 dark:border-blue-800/60 bg-gradient-to-r from-blue-50/90 via-white to-slate-50 dark:from-blue-950/50 dark:via-gray-900 dark:to-gray-900 p-3.5 sm:p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${className}`}
    >
      <div className="flex items-start sm:items-center gap-3 min-w-0">
        <div className="w-10 h-10 rounded-xl bg-blue-700 text-white flex items-center justify-center shrink-0 shadow-sm">
          <Smartphone className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-bold text-gray-900 dark:text-white leading-snug">
            Instale o {appName} no seu dispositivo
          </p>
          <p className="text-xs text-gray-600 dark:text-gray-300 mt-0.5 leading-relaxed">
            {description}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => void handleInstall()}
          className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 min-h-[42px] sm:min-h-[38px] px-4 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold transition-colors cursor-pointer"
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>Instalar aplicativo</span>
        </button>
        <button
          type="button"
          onClick={dismissInstallBanner}
          aria-label="Agora não"
          title="Agora não"
          className="w-10 h-10 sm:w-9 sm:h-9 rounded-xl inline-flex items-center justify-center text-gray-500 hover:text-gray-800 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors shrink-0 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
