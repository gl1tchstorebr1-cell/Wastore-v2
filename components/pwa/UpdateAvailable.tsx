import React, { useState } from 'react';
import { RefreshCw, Sparkles, X } from 'lucide-react';
import { usePWA } from '../../src/contexts/PWAContext';

export const UpdateAvailable: React.FC = () => {
  const { updateAvailable, applyUpdate, dismissUpdate } = usePWA();
  const [updating, setUpdating] = useState(false);

  if (!updateAvailable) return null;

  const handleUpdate = async () => {
    setUpdating(true);
    try {
      await applyUpdate();
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label="Atualização disponível"
      className="fixed bottom-20 md:bottom-5 right-3 left-3 sm:left-auto sm:right-5 sm:w-[360px] z-[115] rounded-2xl bg-white dark:bg-gray-900 border border-blue-200 dark:border-blue-800/70 shadow-2xl p-4 space-y-3 pb-safe"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-gray-900 dark:text-white leading-snug">
              Uma nova versão do aplicativo está disponível.
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              Atualize quando terminar o que estiver editando para aplicar as melhorias com segurança.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={dismissUpdate}
          aria-label="Fechar aviso"
          className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-gray-400 hover:text-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 shrink-0 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={dismissUpdate}
          disabled={updating}
          className="min-h-[40px] px-3.5 rounded-xl border border-gray-200 dark:border-gray-700 text-xs font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors cursor-pointer"
        >
          Depois
        </button>
        <button
          type="button"
          onClick={() => void handleUpdate()}
          disabled={updating}
          className="min-h-[40px] px-4 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${updating ? 'animate-spin' : ''}`} />
          <span>{updating ? 'Atualizando...' : 'Atualizar agora'}</span>
        </button>
      </div>
    </div>
  );
};
