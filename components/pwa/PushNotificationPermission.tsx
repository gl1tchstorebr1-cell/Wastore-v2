import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Bell,
  BellOff,
  CheckCircle2,
  Send,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { usePWA } from '../../src/contexts/PWAContext';
import { useAuth } from '../../src/contexts/AuthContext';
import { useStoreContext } from '../../src/contexts/StoreContext';
import {
  DEFAULT_PUSH_PREFERENCES,
  frontendPushService,
  urlBase64ToUint8Array,
  type PushNotificationPreferences,
  type PushSubscriptionItem,
} from '../../src/services/pwa/pushService';
import {
  enqueueSafeOfflineOperation,
  flushOfflineOperations,
} from '../../src/lib/pwa/offlineQueue';

export interface PushNotificationPermissionProps {
  mode: 'merchant' | 'customer';
  storeSlug?: string;
  orderId?: string;
  compact?: boolean;
}

const MERCHANT_PREFERENCE_ITEMS: Array<{
  key: keyof PushNotificationPreferences;
  label: string;
  description: string;
}> = [
  { key: 'newOrder', label: 'Novo pedido', description: 'Alerta imediato ao receber pedidos na loja.' },
  { key: 'orderCanceled', label: 'Pedido cancelado', description: 'Aviso quando um pedido for cancelado.' },
  { key: 'paymentConfirmed', label: 'Pagamento confirmado', description: 'Confirmação de pagamento recebido.' },
  { key: 'lowStock', label: 'Estoque baixo', description: 'Produtos atingindo limite baixo ou esgotados.' },
  { key: 'newReview', label: 'Nova avaliação', description: 'Avaliações enviadas pelos clientes.' },
  { key: 'systemUpdates', label: 'Atualizações importantes', description: 'Melhorias e novidades do painel da loja.' },
  { key: 'adminAlerts', label: 'Avisos administrativos', description: 'Comunicados internos e alertas da conta.' },
];

export const PushNotificationPermission: React.FC<PushNotificationPermissionProps> = ({
  mode,
  storeSlug,
  orderId,
  compact = false,
}) => {
  const { env, isOnline, openInstallModal, refreshPendingOfflineCount } = usePWA();
  const { accessToken, accessContext } = useAuth();
  const { activeStore } = useStoreContext();

  const [vapidEnabled, setVapidEnabled] = useState<boolean | null>(null);
  const [vapidPublicKey, setVapidPublicKey] = useState<string | null>(null);
  const [permission, setPermission] = useState<NotificationPermission>(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'default'
  );
  const [isSubscribedThisDevice, setIsSubscribedThisDevice] = useState(false);
  const [devices, setDevices] = useState<PushSubscriptionItem[]>([]);
  const [preferences, setPreferences] = useState<PushNotificationPreferences>(
    DEFAULT_PUSH_PREFERENCES
  );
  const [loading, setLoading] = useState(false);
  const [sendingTest, setSendingTest] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(
    null
  );

  const canUseWebPush =
    env.supportsServiceWorker &&
    env.supportsPushApi &&
    env.supportsNotifications &&
    !env.iosRequiresStandaloneForPush;

  const loadStatus = useCallback(async () => {
    try {
      const vapid = await frontendPushService.getVapidPublicKey();
      setVapidEnabled(vapid.enabled);
      setVapidPublicKey(vapid.publicKey);
    } catch {
      setVapidEnabled(false);
      setVapidPublicKey(null);
    }

    if (canUseWebPush) {
      try {
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.getSubscription();
        setIsSubscribedThisDevice(Boolean(sub));
      } catch {
        setIsSubscribedThisDevice(false);
      }
    }

    if (mode === 'merchant' && accessToken && activeStore?.id) {
      try {
        const [subs, prefs] = await Promise.all([
          frontendPushService.listMerchantSubscriptions(accessToken, activeStore.id),
          frontendPushService.getMerchantPreferences(accessToken, activeStore.id),
        ]);
        setDevices(subs);
        setPreferences(prefs);
      } catch {
        // Ignora se backend estiver indisponível ou sem migration aplicada
      }
    }
  }, [accessToken, activeStore?.id, canUseWebPush, mode]);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  // Ao reconectar online no modo lojista, sincroniza preferências pendentes da fila segura
  useEffect(() => {
    if (mode !== 'merchant' || !isOnline || !accessToken || !activeStore?.id || !accessContext?.user.id) {
      return;
    }

    void flushOfflineOperations(
      { tenantId: activeStore.id, userId: accessContext.user.id },
      async (op) => {
        if (op.type === 'push_preferences_sync') {
          const updated = await frontendPushService.updateMerchantPreferences(
            accessToken,
            activeStore.id,
            op.payload as Partial<PushNotificationPreferences>,
            op.idempotencyKey
          );
          setPreferences(updated);
        }
      }
    ).then((res) => {
      if (res.processed > 0) {
        void refreshPendingOfflineCount();
        if (res.succeeded > 0) {
          setFeedback({
            type: 'success',
            text: `${res.succeeded} preferência(s) de notificação sincronizada(s) com o servidor.`,
          });
        }
      }
    });
  }, [accessContext?.user.id, accessToken, activeStore?.id, isOnline, mode, refreshPendingOfflineCount]);

  const handleEnablePush = async () => {
    setFeedback(null);
    if (!isOnline) {
      setFeedback({
        type: 'error',
        text: 'Conecte-se à internet para ativar notificações push neste dispositivo.',
      });
      return;
    }
    if (!canUseWebPush) {
      setFeedback({
        type: 'info',
        text: 'Este navegador não suporta notificações Web Push no modo atual.',
      });
      return;
    }
    if (!vapidEnabled || !vapidPublicKey) {
      setFeedback({
        type: 'info',
        text: 'As chaves VAPID ainda não foram configuradas no servidor de produção.',
      });
      return;
    }

    setLoading(true);
    try {
      const nextPermission = await Notification.requestPermission();
      setPermission(nextPermission);
      if (nextPermission !== 'granted') {
        setFeedback({
          type: 'error',
          text: 'Permissão de notificações não concedida. Você pode reativá-la nas configurações do navegador.',
        });
        return;
      }

      const registration = await navigator.serviceWorker.ready;
      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
        });
      }

      const jsonSub = subscription.toJSON();
      if (mode === 'merchant') {
        if (!accessToken || !activeStore?.id) {
          throw new Error('Autenticação Supabase necessária para vincular este dispositivo à loja.');
        }
        await frontendPushService.registerMerchantSubscription(accessToken, activeStore.id, jsonSub);
      } else {
        if (!storeSlug || !orderId) {
          throw new Error('Identificação do pedido ausente para acompanhar atualizações.');
        }
        await frontendPushService.registerCustomerOrderSubscription(storeSlug, orderId, jsonSub);
      }

      setIsSubscribedThisDevice(true);
      setFeedback({
        type: 'success',
        text:
          mode === 'merchant'
            ? 'Notificações push ativadas para este dispositivo.'
            : 'Você receberá avisos quando o status deste pedido mudar.',
      });
      await loadStatus();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Não foi possível ativar as notificações push.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDisableThisDevice = async () => {
    setFeedback(null);
    setLoading(true);
    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      if (subscription) {
        const endpoint = subscription.endpoint;
        await subscription.unsubscribe();
        if (mode === 'customer' && storeSlug) {
          await frontendPushService.unregisterCustomerOrderSubscription(storeSlug, endpoint).catch(() => undefined);
        }
      }
      setIsSubscribedThisDevice(false);
      setFeedback({ type: 'info', text: 'Notificações desativadas neste dispositivo.' });
      await loadStatus();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Falha ao desativar notificações.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveDevice = async (subscriptionId: string) => {
    if (!accessToken || !activeStore?.id) return;
    setFeedback(null);
    try {
      await frontendPushService.removeMerchantSubscription(
        accessToken,
        activeStore.id,
        subscriptionId
      );
      setDevices((prev) => prev.filter((item) => item.id !== subscriptionId));
      setFeedback({ type: 'info', text: 'Dispositivo removido com sucesso.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Não foi possível remover o dispositivo.',
      });
    }
  };

  const handleTogglePreference = async (key: keyof PushNotificationPreferences) => {
    const nextValue = !preferences[key];
    const nextPrefs = { ...preferences, [key]: nextValue };
    setPreferences(nextPrefs);
    setFeedback(null);

    if (!accessToken || !activeStore?.id) return;

    if (!isOnline && accessContext?.user.id) {
      try {
        await enqueueSafeOfflineOperation({
          type: 'push_preferences_sync',
          tenantId: activeStore.id,
          userId: accessContext.user.id,
          payload: { [key]: nextValue },
        });
        await refreshPendingOfflineCount();
        setFeedback({
          type: 'info',
          text: 'Você está offline. Esta preferência será sincronizada assim que a conexão voltar.',
        });
      } catch {
        setFeedback({ type: 'error', text: 'Não foi possível salvar a alteração offline.' });
      }
      return;
    }

    try {
      const updated = await frontendPushService.updateMerchantPreferences(
        accessToken,
        activeStore.id,
        { [key]: nextValue }
      );
      setPreferences(updated);
    } catch (err) {
      setPreferences(preferences);
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Erro ao atualizar preferência.',
      });
    }
  };

  const handleSendTest = async () => {
    if (!accessToken || !activeStore?.id) return;
    setSendingTest(true);
    setFeedback(null);
    try {
      const result = await frontendPushService.sendTestNotification(accessToken, activeStore.id);
      if (result.sent > 0) {
        setFeedback({
          type: 'success',
          text: `Notificação de teste enviada para ${result.sent} dispositivo(s).`,
        });
      } else {
        setFeedback({
          type: 'info',
          text: 'Nenhum dispositivo ativo encontrado ou servidor VAPID não configurado.',
        });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Erro ao disparar notificação de teste.',
      });
    } finally {
      setSendingTest(false);
    }
  };

  // Caso especial iOS fora do modo instalado (limitação real do Safari/WebKit)
  if (env.iosRequiresStandaloneForPush) {
    return (
      <div className="rounded-2xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/30 p-4 space-y-2.5">
        <div className="flex items-start gap-2.5">
          <Smartphone className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-xs font-bold text-amber-900 dark:text-amber-200">
              Notificações no iPhone/iPad exigem instalação na Tela de Início
            </p>
            <p className="text-xs text-amber-800/90 dark:text-amber-300/90 leading-relaxed">
              No iOS (Safari 16.4+), o sistema só habilita notificações Push após adicionar o aplicativo à Tela de Início.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={openInstallModal}
          className="min-h-[40px] px-3.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer"
        >
          Ver como instalar no iPhone/iPad
        </button>
      </div>
    );
  }

  if (!canUseWebPush) {
    return (
      <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/60 p-4 text-xs text-gray-600 dark:text-gray-400 flex items-center gap-2.5">
        <BellOff className="w-4 h-4 shrink-0 text-gray-400" />
        <span>Notificações Push não são suportadas por este navegador/plataforma.</span>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div
        className={`rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 ${
          compact ? 'p-4' : 'p-4 sm:p-5'
        } space-y-3`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                {mode === 'merchant'
                  ? 'Notificações Push da Loja'
                  : 'Avisos de atualização do pedido'}
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 leading-relaxed">
                {mode === 'merchant'
                  ? 'Receba alertas de novos pedidos, pagamentos confirmados e estoque baixo mesmo com o navegador fechado.'
                  : 'Ative para ser avisado automaticamente quando seu pedido for confirmado, sair para entrega ou for concluído.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {isSubscribedThisDevice ? (
              <button
                type="button"
                disabled={loading}
                onClick={() => void handleDisableThisDevice()}
                className="min-h-[42px] sm:min-h-[38px] px-3.5 rounded-xl border border-gray-200 dark:border-gray-700 text-xs font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <BellOff className="w-3.5 h-3.5" />
                <span>Desativar neste dispositivo</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={loading || vapidEnabled === false}
                onClick={() => void handleEnablePush()}
                className="min-h-[42px] sm:min-h-[38px] px-4 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Bell className="w-3.5 h-3.5" />
                <span>{loading ? 'Ativando...' : 'Ativar notificações'}</span>
              </button>
            )}
          </div>
        </div>

        {permission === 'denied' && (
          <p className="text-xs text-red-600 dark:text-red-400">
            As notificações estão bloqueadas nas configurações do navegador para este site. Libere a permissão no ícone do cadeado ao lado do endereço.
          </p>
        )}

        {vapidEnabled === false && (
          <div className="rounded-xl bg-slate-50 dark:bg-gray-800/70 border border-slate-200 dark:border-gray-700 p-3 text-xs text-slate-600 dark:text-gray-300">
            Infraestrutura Web Push pronta. Configure <code className="font-mono">VAPID_PUBLIC_KEY</code>,{' '}
            <code className="font-mono">VAPID_PRIVATE_KEY</code> e <code className="font-mono">VAPID_SUBJECT</code> no servidor para iniciar envios reais.
          </div>
        )}

        {feedback && (
          <div
            className={`rounded-xl border p-3 text-xs font-medium flex items-center gap-2 ${
              feedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-300'
                : feedback.type === 'error'
                  ? 'bg-red-50 border-red-200 text-red-700 dark:bg-red-950/40 dark:border-red-800 dark:text-red-300'
                  : 'bg-blue-50 border-blue-200 text-blue-800 dark:bg-blue-950/40 dark:border-blue-800 dark:text-blue-300'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}
      </div>

      {mode === 'merchant' && accessToken && activeStore?.id && (
        <>
          {/* Preferências por tipo de evento */}
          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 space-y-3">
            <div className="flex flex-col xs:flex-row xs:items-center justify-between gap-2 pb-2 border-b border-gray-100 dark:border-gray-800">
              <div>
                <h4 className="text-sm font-bold text-gray-900 dark:text-white">
                  Preferências de alertas
                </h4>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Escolha quais eventos da loja geram notificação push na sua conta.
                </p>
              </div>
              {isSubscribedThisDevice && vapidEnabled && (
                <button
                  type="button"
                  disabled={sendingTest || !isOnline}
                  onClick={() => void handleSendTest()}
                  className="min-h-[38px] px-3 rounded-xl border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{sendingTest ? 'Enviando...' : 'Testar envio'}</span>
                </button>
              )}
            </div>

            <div className="divide-y divide-gray-100 dark:divide-gray-800">
              {MERCHANT_PREFERENCE_ITEMS.map((item) => (
                <label
                  key={item.key}
                  className="py-3 flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="min-w-0">
                    <span className="text-sm font-medium text-gray-800 dark:text-gray-100 block">
                      {item.label}
                    </span>
                    <span className="text-xs text-gray-500 dark:text-gray-400 block">
                      {item.description}
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(preferences[item.key])}
                    onChange={() => void handleTogglePreference(item.key)}
                    className="w-5 h-5 rounded border-gray-300 text-blue-700 focus:ring-blue-600 shrink-0 cursor-pointer"
                  />
                </label>
              ))}
            </div>
          </div>

          {/* Dispositivos registrados */}
          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 space-y-3">
            <div>
              <h4 className="text-sm font-bold text-gray-900 dark:text-white">
                Dispositivos conectados ({devices.length})
              </h4>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Gerencie os aparelhos autorizados a receber notificações desta loja.
              </p>
            </div>

            {devices.length === 0 ? (
              <p className="text-xs text-gray-500 dark:text-gray-400 py-2">
                Nenhum dispositivo conectado a esta loja ainda.
              </p>
            ) : (
              <ul className="divide-y divide-gray-100 dark:divide-gray-800">
                {devices.map((device) => (
                  <li
                    key={device.id}
                    className="py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-gray-800 dark:text-gray-100 truncate">
                        {device.deviceLabel || 'Dispositivo Web'}
                      </p>
                      <p className="text-gray-500 dark:text-gray-400">
                        Conectado em {new Date(device.createdAt).toLocaleDateString('pt-BR')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleRemoveDevice(device.id)}
                      aria-label="Remover dispositivo"
                      className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  );
};
