import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  CloudUpload,
  ExternalLink,
  Eye,
  History,
  LayoutTemplate,
  Loader2,
  Monitor,
  MoreHorizontal,
  Redo2,
  RotateCcw,
  Save,
  Smartphone,
  Store,
  Tablet,
  Undo2,
} from 'lucide-react';
import type { BuilderDeviceMode, BuilderPageNode, BuilderSaveState } from '@shared';

interface BuilderTopBarProps {
  storeName: string;
  logoUrl?: string;
  activePage: BuilderPageNode | undefined;
  pages: BuilderPageNode[];
  onSelectPage: (pageId: string) => void;
  saveState: BuilderSaveState;
  hasUnpublishedChanges: boolean;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  device: BuilderDeviceMode;
  onDeviceChange: (device: BuilderDeviceMode) => void;
  onSaveDraft: () => void;
  onPublish: () => void;
  onOpenPreview: () => void;
  onOpenTemplates: () => void;
  onOpenHistory: () => void;
  onDiscardToPublished: () => void;
  onBackToAdmin: () => void;
  publicStoreUrl?: string | null;
  isBusy: boolean;
  hasPublishedVersion: boolean;
}

const SAVE_STATUS_CONFIG: Record<
  BuilderSaveState,
  { label: string; colorClass: string; icon: React.ComponentType<{ className?: string }> }
> = {
  saved: {
    label: 'Rascunho salvo',
    colorClass: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    icon: CheckCircle2,
  },
  pending: {
    label: 'Alterações não salvas',
    colorClass: 'text-amber-700 bg-amber-50 border-amber-200',
    icon: Clock,
  },
  saving: {
    label: 'Salvando...',
    colorClass: 'text-blue-700 bg-blue-50 border-blue-200',
    icon: Loader2,
  },
  error: {
    label: 'Erro ao salvar',
    colorClass: 'text-red-700 bg-red-50 border-red-200',
    icon: AlertCircle,
  },
  published: {
    label: 'Publicado',
    colorClass: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    icon: CheckCircle2,
  },
};

export const BuilderTopBar: React.FC<BuilderTopBarProps> = ({
  storeName,
  logoUrl,
  activePage,
  pages,
  onSelectPage,
  saveState,
  hasUnpublishedChanges,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  device,
  onDeviceChange,
  onSaveDraft,
  onPublish,
  onOpenPreview,
  onOpenTemplates,
  onOpenHistory,
  onDiscardToPublished,
  onBackToAdmin,
  publicStoreUrl,
  isBusy,
  hasPublishedVersion,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const statusInfo = SAVE_STATUS_CONFIG[saveState];
  const StatusIcon = statusInfo.icon;

  return (
    <header className="h-14 bg-white border-b border-slate-200 px-2 sm:px-3 lg:px-4 flex items-center justify-between gap-1.5 sm:gap-2 shrink-0 z-40">
      {/* Esquerda: Voltar + Loja + Página atual + Status */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onBackToAdmin}
          title="Voltar ao painel administrativo"
          aria-label="Voltar ao painel administrativo"
          className="w-10 h-10 sm:w-9 sm:h-9 rounded-lg border border-slate-200 hover:bg-slate-50 flex items-center justify-center text-slate-600 shrink-0 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>

        <div className="hidden md:flex items-center gap-2 min-w-0">
          {logoUrl ? (
            <img
              src={logoUrl}
              alt={storeName}
              className="w-7 h-7 rounded-lg object-cover border border-slate-200 shrink-0"
            />
          ) : (
            <div className="w-7 h-7 rounded-lg bg-blue-700 text-white flex items-center justify-center shrink-0">
              <Store className="w-3.5 h-3.5" />
            </div>
          )}
          <div className="min-w-0 leading-tight">
            <p className="text-xs font-bold text-slate-900 truncate max-w-[130px]">{storeName}</p>
            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
              Editor Visual
            </p>
          </div>
        </div>

        <span className="hidden md:inline text-slate-300">/</span>

        {/* Seletor da página sendo editada */}
        <select
          aria-label="Página sendo editada"
          value={activePage?.id || ''}
          onChange={(e) => onSelectPage(e.target.value)}
          className="h-9 sm:h-8 px-2 sm:px-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-white text-xs font-semibold text-slate-800 outline-none focus:border-blue-500 max-w-[104px] xs:max-w-[132px] sm:max-w-[170px] truncate"
        >
          {pages.map((p) => (
            <option key={p.id} value={p.id}>
              {p.title}
            </option>
          ))}
        </select>

        {/* Indicador de estado de salvamento */}
        <span
          className={`hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-semibold whitespace-nowrap ${statusInfo.colorClass}`}
        >
          <StatusIcon className={`w-3.5 h-3.5 ${saveState === 'saving' ? 'animate-spin' : ''}`} />
          {statusInfo.label}
          {saveState === 'saved' && hasUnpublishedChanges && (
            <span className="text-amber-600 ml-0.5">• não publicado</span>
          )}
        </span>
      </div>

      {/* Centro: Alternância Desktop / Tablet / Celular (md+) + Undo/Redo (todas larguras) */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
        <div className="hidden md:flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200">
          {(
            [
              { id: 'desktop', icon: Monitor, label: 'Desktop' },
              { id: 'tablet', icon: Tablet, label: 'Tablet' },
              { id: 'mobile', icon: Smartphone, label: 'Celular' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onDeviceChange(item.id)}
              title={item.label}
              className={`h-7 px-2 lg:px-2.5 rounded-md flex items-center gap-1.5 text-xs font-semibold transition-all ${
                device === item.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <item.icon className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">{item.label}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-0.5 md:pl-1 md:border-l border-slate-200">
          <button
            type="button"
            disabled={!canUndo}
            onClick={onUndo}
            title="Desfazer (Ctrl+Z)"
            aria-label="Desfazer"
            className="w-9 h-9 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center text-slate-600 hover:bg-slate-100 disabled:opacity-35 transition-colors"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={!canRedo}
            onClick={onRedo}
            title="Refazer (Ctrl+Y)"
            aria-label="Refazer"
            className="w-9 h-9 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center text-slate-600 hover:bg-slate-100 disabled:opacity-35 transition-colors"
          >
            <Redo2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Direita: Salvar rascunho, Visualizar, Publicar, Menu */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
        <button
          type="button"
          disabled={isBusy}
          onClick={onSaveDraft}
          title="Salvar rascunho"
          className="hidden sm:inline-flex h-9 px-2.5 lg:px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold items-center gap-1.5 disabled:opacity-50 transition-colors whitespace-nowrap"
        >
          <Save className="w-3.5 h-3.5" />
          <span className="hidden xl:inline">Salvar rascunho</span>
        </button>

        <button
          type="button"
          onClick={onOpenPreview}
          title="Visualizar loja em tempo real"
          className="hidden lg:inline-flex h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold items-center gap-1.5 transition-colors whitespace-nowrap"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Visualizar</span>
        </button>

        <button
          type="button"
          disabled={isBusy}
          onClick={onPublish}
          className="h-9 px-2.5 sm:px-3.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm disabled:opacity-50 transition-colors whitespace-nowrap"
        >
          {isBusy ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <CloudUpload className="w-3.5 h-3.5" />
          )}
          <span className="hidden xs:inline">Publicar</span>
        </button>

        {/* Menu de configurações adicionais */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            title="Mais opções"
            aria-label="Mais opções"
            className="w-10 h-10 sm:w-9 sm:h-9 rounded-lg border border-slate-200 hover:bg-slate-50 flex items-center justify-center text-slate-600 transition-colors"
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>

          {menuOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
              <div className="absolute right-0 mt-1.5 w-64 max-w-[calc(100vw-1rem)] bg-white rounded-xl border border-slate-200 shadow-xl py-1.5 z-50 text-xs">
                {/* Status no mobile/tablet */}
                <div className="xl:hidden px-3.5 py-2 border-b border-slate-100 flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
                  <StatusIcon className={`w-3.5 h-3.5 ${saveState === 'saving' ? 'animate-spin' : ''}`} />
                  <span>{statusInfo.label}</span>
                  {saveState === 'saved' && hasUnpublishedChanges && (
                    <span className="text-amber-600">• rascunho</span>
                  )}
                </div>

                {/* Alternância de dispositivo no mobile (< md) */}
                <div className="md:hidden px-3 py-2 border-b border-slate-100">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    Visualização do canvas
                  </p>
                  <div className="grid grid-cols-3 gap-1 bg-slate-100 p-0.5 rounded-lg">
                    {(
                      [
                        { id: 'mobile', icon: Smartphone, label: 'Celular' },
                        { id: 'tablet', icon: Tablet, label: 'Tablet' },
                        { id: 'desktop', icon: Monitor, label: 'Desktop' },
                      ] as const
                    ).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onDeviceChange(item.id);
                          setMenuOpen(false);
                        }}
                        className={`min-h-[34px] rounded-md flex items-center justify-center gap-1 text-[11px] font-semibold ${
                          device === item.id
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-500'
                        }`}
                      >
                        <item.icon className="w-3.5 h-3.5" />
                        <span>{item.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    setMenuOpen(false);
                    onSaveDraft();
                  }}
                  className="sm:hidden w-full min-h-[40px] px-3.5 py-2 text-left font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 disabled:opacity-50"
                >
                  <Save className="w-4 h-4 text-slate-500" />
                  <span>Salvar rascunho</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenPreview();
                  }}
                  className="lg:hidden w-full min-h-[40px] px-3.5 py-2 text-left font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2.5"
                >
                  <Eye className="w-4 h-4 text-slate-500" />
                  <span>Visualizar prévia</span>
                </button>

                {publicStoreUrl && (
                  <a
                    href={publicStoreUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setMenuOpen(false)}
                    className="w-full min-h-[40px] px-3.5 py-2 text-left font-medium text-slate-700 hover:bg-slate-50 flex items-center justify-between gap-2.5"
                  >
                    <span className="flex items-center gap-2.5">
                      <Store className="w-4 h-4 text-blue-600" />
                      <span>Ver minha loja (nova guia)</span>
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenTemplates();
                  }}
                  className="w-full min-h-[40px] px-3.5 py-2 text-left font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2.5"
                >
                  <LayoutTemplate className="w-4 h-4 text-blue-600" />
                  <span>Abrir Loja de Templates</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenHistory();
                  }}
                  className="w-full min-h-[40px] px-3.5 py-2 text-left font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2.5"
                >
                  <History className="w-4 h-4 text-slate-500" />
                  <span>Histórico de versões</span>
                </button>
                {hasPublishedVersion && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onDiscardToPublished();
                    }}
                    className="w-full min-h-[40px] px-3.5 py-2 text-left font-medium text-amber-700 hover:bg-amber-50 flex items-center gap-2.5"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Descartar rascunho atual</span>
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
