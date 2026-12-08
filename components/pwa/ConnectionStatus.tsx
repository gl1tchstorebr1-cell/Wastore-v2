import React from 'react';
import { RefreshCw, Smartphone, Wifi, WifiOff } from 'lucide-react';
import { usePWA } from '../../src/contexts/PWAContext';

export interface ConnectionStatusProps {
  showStandaloneBadge?: boolean;
  className?: string;
}

export const ConnectionStatus: React.FC<ConnectionStatusProps> = ({
  showStandaloneBadge = false,
  className = '',
}) => {
  const { isOnline, isStandalone, pendingOfflineCount } = usePWA();

  return (
    <div className={`inline-flex flex-wrap items-center gap-1.5 ${className}`}>
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
          isOnline
            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60'
            : 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60'
        }`}
      >
        {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
        <span>{isOnline ? 'Online' : 'Offline'}</span>
      </span>

      {pendingOfflineCount > 0 && (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800/60">
          <RefreshCw className="w-3 h-3 animate-spin" />
          <span>{pendingOfflineCount} pendente(s)</span>
        </span>
      )}

      {showStandaloneBadge && isStandalone && (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800/60">
          <Smartphone className="w-3 h-3" />
          <span>Modo aplicativo</span>
        </span>
      )}
    </div>
  );
};
