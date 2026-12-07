import React, { useState } from 'react';
import { Clock, History, RotateCcw, X } from 'lucide-react';
import type { StoreBuilderVersionSummary } from '@shared';

interface BuilderVersionHistoryModalProps {
  open: boolean;
  onClose: () => void;
  versions: StoreBuilderVersionSummary[];
  onRestoreVersion: (versionId: string, publishImmediately: boolean) => Promise<void>;
}

const SOURCE_LABELS: Record<StoreBuilderVersionSummary['source'], string> = {
  publish: 'Publicação',
  template_apply: 'Backup antes de template',
  restore: 'Restauração',
  manual_snapshot: 'Snapshot',
};

export const BuilderVersionHistoryModal: React.FC<BuilderVersionHistoryModalProps> = ({
  open,
  onClose,
  versions,
  onRestoreVersion,
}) => {
  const [restoringId, setRestoringId] = useState<string | null>(null);

  if (!open) return null;

  const handleRestore = async (versionId: string, publishImmediately: boolean) => {
    setRestoringId(versionId);
    try {
      await onRestoreVersion(versionId, publishImmediately);
      onClose();
    } finally {
      setRestoringId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-[135] bg-slate-950/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-2xl w-full max-w-xl max-h-[90dvh] sm:max-h-[85vh] flex flex-col overflow-hidden pb-safe">
        <header className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
              <History className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900">Histórico de Versões</h3>
              <p className="text-xs text-slate-500 truncate sm:whitespace-normal">
                Restaure qualquer publicação anterior ou backup automático.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar histórico de versões"
            className="w-10 h-10 sm:w-8 sm:h-8 rounded-lg border border-slate-200 hover:bg-slate-50 flex items-center justify-center text-slate-500 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-3.5 sm:p-4 space-y-2.5">
          {versions.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <Clock className="w-8 h-8 mx-auto text-slate-300" />
              <p className="text-sm font-semibold text-slate-700">Nenhuma versão registrada ainda</p>
              <p className="text-xs text-slate-500 max-w-xs mx-auto">
                Publique alterações ou aplique um novo template para criar pontos de restauração
                automáticos.
              </p>
            </div>
          ) : (
            versions.map((v) => (
              <div
                key={v.id}
                className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-bold text-blue-700">
                      v{v.versionNumber}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-200/80 text-slate-700 text-[10px] font-bold">
                      {SOURCE_LABELS[v.source]}
                    </span>
                  </div>
                  <p className="text-xs font-bold text-slate-900 mt-1 truncate">{v.label}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5 break-words">
                    {new Date(v.createdAt).toLocaleString('pt-BR')} • Template: {v.templateId}
                  </p>
                </div>

                <div className="flex items-center gap-2 sm:gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={restoringId !== null}
                    onClick={() => void handleRestore(v.id, false)}
                    className="flex-1 sm:flex-initial min-h-[40px] sm:h-8 px-3 sm:px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-[11px] font-semibold inline-flex items-center justify-center gap-1 disabled:opacity-50"
                  >
                    <RotateCcw className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                    Rascunho
                  </button>
                  <button
                    type="button"
                    disabled={restoringId !== null}
                    onClick={() => void handleRestore(v.id, true)}
                    className="flex-1 sm:flex-initial min-h-[40px] sm:h-8 px-3 sm:px-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-[11px] font-bold disabled:opacity-50"
                  >
                    {restoringId === v.id ? 'Restaurando...' : 'Publicar'}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
