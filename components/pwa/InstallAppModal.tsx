import React from 'react';
import { CheckCircle2, Compass, Download, PlusSquare, Share, Smartphone } from 'lucide-react';
import { usePWA } from '../../src/contexts/PWAContext';
import { useStoreContext } from '../../src/contexts/StoreContext';
import { useAppContext } from '../../store';
import { webEnv } from '../../src/config/env';
import { ResponsiveModal } from '../ui/ResponsiveModal';

export const InstallAppModal: React.FC = () => {
  const {
    isInstallModalOpen,
    closeInstallModal,
    installCapability,
    promptInstall,
    env,
    isInstalled,
  } = usePWA();
  const { activeStore } = useStoreContext();
  const { settings } = useAppContext();

  if (!isInstallModalOpen) return null;

  const brandName =
    activeStore?.commercial_name ||
    activeStore?.name ||
    webEnv.storeName ||
    settings.name ||
    webEnv.appBrandName ||
    'Loja Online';

  const isIOSOtherBrowser = installCapability === 'ios_other_browser';
  const isIOSSafari = installCapability === 'ios_safari_manual';
  const isNative = installCapability === 'native_prompt';

  return (
    <ResponsiveModal
      open={isInstallModalOpen}
      onClose={closeInstallModal}
      title={`Instalar aplicativo ${brandName}`}
      subtitle="Experiência de aplicativo em tela cheia no seu dispositivo"
      size="sm"
      footer={
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
          <button
            type="button"
            onClick={closeInstallModal}
            className="w-full sm:w-auto min-h-[44px] sm:min-h-[40px] px-4 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors cursor-pointer"
          >
            Fechar
          </button>
          {isNative && (
            <button
              type="button"
              onClick={() => void promptInstall()}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-[40px] px-5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Instalar agora</span>
            </button>
          )}
        </div>
      }
    >
      {isInstalled ? (
        <div className="text-center py-4 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 mx-auto flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <p className="text-sm font-semibold text-gray-900 dark:text-white">
            O aplicativo {brandName} já está instalado neste dispositivo.
          </p>
        </div>
      ) : isIOSSafari ? (
        <div className="space-y-4">
          <div className="rounded-xl bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200/80 dark:border-blue-800/60 p-3.5 text-xs text-blue-900 dark:text-blue-200 leading-relaxed">
            No iPhone e iPad, a instalação é feita diretamente pelo menu do <strong>Safari</strong> em 3 passos rápidos:
          </div>

          <ol className="space-y-3 text-sm text-gray-700 dark:text-gray-200">
            <li className="flex items-start gap-3 p-3 rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800">
              <span className="w-7 h-7 rounded-lg bg-blue-700 text-white font-bold text-xs flex items-center justify-center shrink-0">
                1
              </span>
              <div className="space-y-1">
                <p className="font-semibold text-gray-900 dark:text-white flex items-center gap-1.5">
                  Toque em Compartilhar <Share className="w-4 h-4 text-blue-600" />
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Ícone de quadrado com seta para cima na barra inferior (ou superior no iPad).
                </p>
              </div>
            </li>

            <li className="flex items-start gap-3 p-3 rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800">
              <span className="w-7 h-7 rounded-lg bg-blue-700 text-white font-bold text-xs flex items-center justify-center shrink-0">
                2
              </span>
              <div className="space-y-1">
                <p className="font-semibold text-gray-900 dark:text-white flex items-center gap-1.5">
                  Escolha &quot;Adicionar à Tela de Início&quot; <PlusSquare className="w-4 h-4 text-blue-600" />
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Role o menu para baixo até encontrar esta opção.
                </p>
              </div>
            </li>

            <li className="flex items-start gap-3 p-3 rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800">
              <span className="w-7 h-7 rounded-lg bg-blue-700 text-white font-bold text-xs flex items-center justify-center shrink-0">
                3
              </span>
              <div className="space-y-1">
                <p className="font-semibold text-gray-900 dark:text-white">
                  Toque em &quot;Adicionar&quot;
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  O ícone aparecerá na sua tela inicial e abrirá sem a barra do navegador (além de habilitar notificações push no iOS 16.4+).
                </p>
              </div>
            </li>
          </ol>
        </div>
      ) : isIOSOtherBrowser ? (
        <div className="space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 flex items-center justify-center">
            <Compass className="w-6 h-6" />
          </div>
          <div className="space-y-2 text-sm text-gray-700 dark:text-gray-200">
            <p className="font-semibold text-gray-900 dark:text-white">
              Abra este endereço no Safari para instalar no iOS
            </p>
            <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
              No iPhone e iPad, a Apple permite instalar aplicativos web com modo tela cheia e notificações push através do navegador Safari. Copie o link atual, abra no Safari e toque em <strong>Compartilhar → Adicionar à Tela de Início</strong>.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-3 p-3.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900/60">
            <div className="w-11 h-11 rounded-xl bg-blue-700 text-white flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-gray-900 dark:text-white">{brandName}</p>
              <p className="text-xs text-gray-600 dark:text-gray-300">
                Abertura instantânea, modo tela cheia e atualizações automáticas.
              </p>
            </div>
          </div>
          <ul className="space-y-2 text-xs text-gray-600 dark:text-gray-300">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
              <span>Acesso direto pela tela inicial ({env.os.toUpperCase()})</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
              <span>Sem barras do navegador e com safe areas ajustadas</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
              <span>Leve, seguro e sincronizado com sua conta</span>
            </li>
          </ul>
        </div>
      )}
    </ResponsiveModal>
  );
};
