import React from 'react';
import { Wifi, WifiOff } from 'lucide-react';
import { usePWA } from '../../src/contexts/PWAContext';

export const OfflineIndicator: React.FC = () => {
  const { isOnline, justReconnected, pendingOfflineCount } = usePWA();

  if (isOnline && !justReconnected) return null;

  if (!isOnline) {
    return (
      <div
        role="status"
        aria-live="assertive"
        className="fixed top-2 left-1/2 -translate-x-1/2 z-[110] w-[calc(100%-1.5rem)] max-w-lg rounded-2xl bg-slate-900/95 text-white border border-amber-500/40 shadow-xl px-4 py-2.5 flex items-center gap-3 backdrop-blur-md"
      >
        <span className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-300 flex items-center justify-center shrink-0">
          <WifiOff className="w-4 h-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold leading-tight">Você está sem conexão</p>
          <p className="text-[11px] text-slate-300 leading-snug mt-0.5">
            Ações financeiras, pedidos e alterações administrativas exigem internet para confirmação no servidor.
            {pendingOfflineCount > 0 ? ` (${pendingOfflineCount} sincronização pendente)` : ''}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-2 left-1/2 -translate-x-1/2 z-[110] w-[calc(100%-1.5rem)] max-w-md rounded-2xl bg-blue-700 text-white shadow-xl px-4 py-2.5 flex items-center gap-2.5"
    >
      <Wifi className="w-4 h-4 shrink-0" />
      <span className="text-xs font-semibold">
        Conexão restabelecida. Tudo pronto para operar online.
      </span>
    </div>
  );
};
