import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  BellRing,
  Check,
  Clock,
  CreditCard,
  ShoppingBag,
  Store,
  Truck,
  X,
  ArrowRight,
  Printer,
} from 'lucide-react';
import { useAppContext } from '../../store';
import { useTheme } from '../../src/contexts/ThemeContext';
import { Order, OrderStatus } from '../../types';
import {
  normalizeThermalPrinterSettings,
  printThermalReceipt,
} from '../../src/lib/thermalReceipt';

const AUTO_DISMISS_MS = 10000;
const MAX_VISIBLE_TOASTS = 4;

function playOrderChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const notes = [
      { freq: 880, start: 0, duration: 0.14, gain: 0.12 },
      { freq: 1174.66, start: 0.12, duration: 0.24, gain: 0.14 },
    ];

    notes.forEach(({ freq, start, duration, gain }) => {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + start);
      gainNode.gain.setValueAtTime(0.0001, now + start);
      gainNode.gain.exponentialRampToValueAtTime(gain, now + start + 0.02);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, now + start + duration);
      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + duration + 0.02);
    });

    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 600);
  } catch {
    // Ignore autoplay / audio context restrictions
  }
}

interface OrderToastCardProps {
  order: Order;
  liveStatus: OrderStatus;
  accentColor: string;
  onDismiss: (id: string) => void;
  onAccept: (id: string) => void;
  onPrint: (order: Order) => void;
  onViewOrders: (id: string) => void;
}

const OrderToastCard: React.FC<OrderToastCardProps> = ({
  order,
  liveStatus,
  accentColor,
  onDismiss,
  onAccept,
  onPrint,
  onViewOrders,
}) => {
  const [paused, setPaused] = useState(false);
  const [remainingMs, setRemainingMs] = useState(AUTO_DISMISS_MS);
  const lastTickRef = useRef<number>(Date.now());

  useEffect(() => {
    lastTickRef.current = Date.now();
    if (paused) return;

    const interval = window.setInterval(() => {
      const now = Date.now();
      const elapsed = now - lastTickRef.current;
      lastTickRef.current = now;
      setRemainingMs((prev) => {
        const next = prev - elapsed;
        if (next <= 0) {
          window.clearInterval(interval);
          onDismiss(order.id);
          return 0;
        }
        return next;
      });
    }, 50);

    return () => window.clearInterval(interval);
  }, [paused, order.id, onDismiss]);

  const progressPct = Math.max(0, Math.min(100, (remainingMs / AUTO_DISMISS_MS) * 100));
  const totalAmount = typeof order.finalValue === 'number' ? order.finalValue : order.totalValue || 0;
  const totalItemsCount = Array.isArray(order.items)
    ? order.items.reduce((sum, item) => sum + (Number(item?.quantity) || 1), 0)
    : 0;
  const previewItems = Array.isArray(order.items) ? order.items.slice(0, 2) : [];
  const extraItemsCount = Array.isArray(order.items) ? Math.max(0, order.items.length - 2) : 0;
  const createdTime = new Date(order.createdAt).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const isDelivery = order.method === 'delivery';
  const canAccept = liveStatus === OrderStatus.NOVO;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 24, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: 40, scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 420, damping: 30 }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      role="status"
      aria-live="polite"
      className="pointer-events-auto relative w-full sm:w-[380px] overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-2xl shadow-gray-900/15"
    >
      {/* Top countdown progress bar */}
      <div className="h-1 w-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
        <div
          className="h-full transition-[width] duration-75 ease-linear"
          style={{
            width: `${progressPct}%`,
            backgroundColor: accentColor || '#1D4ED8',
          }}
        />
      </div>

      <div className="p-4">
        {/* Header */}
        <div className="flex items-start gap-3">
          <div className="relative shrink-0">
            <div className="w-10 h-10 rounded-xl bg-green-50 dark:bg-green-950/60 border border-green-200 dark:border-green-800/60 flex items-center justify-center text-green-600 dark:text-green-400">
              <BellRing className="w-5 h-5" />
            </div>
            <span className="absolute -top-1 -right-1 flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500 border-2 border-white dark:border-gray-900" />
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold uppercase tracking-wider text-green-700 dark:text-green-400">
                Novo pedido!
              </span>
              <span className="text-[11px] font-mono font-semibold text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 px-1.5 py-0.5 rounded-md">
                #{order.id}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] text-gray-400 ml-auto">
                <Clock className="w-3 h-3" />
                {createdTime}
              </span>
            </div>

            <div className="mt-1 flex items-baseline justify-between gap-2">
              <p className="text-sm font-bold text-gray-900 dark:text-gray-100 truncate">
                {order.customerName || 'Cliente'}
              </p>
              <span className="text-base font-extrabold text-gray-900 dark:text-white tabular-nums shrink-0">
                R$ {totalAmount.toFixed(2).replace('.', ',')}
              </span>
            </div>
          </div>

          <button
            onClick={() => onDismiss(order.id)}
            aria-label="Fechar notificação"
            className="p-1 -mr-1 -mt-1 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Metadata badges */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px]">
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-semibold ${
              isDelivery
                ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                : 'bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300'
            }`}
          >
            {isDelivery ? <Truck className="w-3 h-3" /> : <Store className="w-3 h-3" />}
            {isDelivery ? 'Entrega' : 'Retirada'}
          </span>

          {order.paymentMethod && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-medium bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300">
              <CreditCard className="w-3 h-3" />
              {order.paymentMethod}
            </span>
          )}

          {totalItemsCount > 0 && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-medium bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300">
              <ShoppingBag className="w-3 h-3" />
              {totalItemsCount} {totalItemsCount === 1 ? 'item' : 'itens'}
            </span>
          )}
        </div>

        {/* Items preview */}
        {previewItems.length > 0 && (
          <div className="mt-2.5 rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-700/60 px-3 py-2 space-y-1">
            {previewItems.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between gap-2 text-xs text-gray-600 dark:text-gray-300">
                <span className="truncate">
                  <span className="font-bold text-gray-900 dark:text-gray-100">{item.quantity || 1}×</span>{' '}
                  {item.name}
                </span>
              </div>
            ))}
            {extraItemsCount > 0 && (
              <p className="text-[11px] font-medium text-gray-400">
                + {extraItemsCount} {extraItemsCount === 1 ? 'outro item' : 'outros itens'}
              </p>
            )}
          </div>
        )}

        {/* Quick Actions */}
        <div className="mt-3 flex items-center gap-2">
          {canAccept && (
            <button
              onClick={() => onAccept(order.id)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-white shadow-sm hover:opacity-95 active:scale-[0.99] transition-all"
              style={{ backgroundColor: accentColor || '#1D4ED8' }}
            >
              <Check className="w-3.5 h-3.5" />
              Aceitar e preparar
            </button>
          )}
          <button
            onClick={() => onPrint(order)}
            title="Imprimir notinha térmica"
            aria-label="Imprimir notinha térmica"
            className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl text-xs font-semibold border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onViewOrders(order.id)}
            className={`${
              canAccept ? '' : 'flex-1'
            } inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors`}
          >
            Ver
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </motion.div>
  );
};

export const AdminOrderToast: React.FC = () => {
  const {
    orders,
    settings,
    orderNotifications,
    dismissOrderNotification,
    clearOrderNotifications,
    updateOrderStatus,
    orderSoundEnabled,
  } = useAppContext();
  const { theme } = useTheme();
  const navigate = useNavigate();
  const playedIdsRef = useRef<Set<string>>(new Set());
  const autoPrintedIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    let hasNewToPlay = false;
    const printerCfg = normalizeThermalPrinterSettings(settings.receiptPrinter);

    orderNotifications.forEach((order) => {
      if (!playedIdsRef.current.has(order.id)) {
        playedIdsRef.current.add(order.id);
        hasNewToPlay = true;
      }

      if (printerCfg.autoPrintNewOrders && !autoPrintedIdsRef.current.has(order.id)) {
        autoPrintedIdsRef.current.add(order.id);
        void printThermalReceipt({
          order,
          settings,
          printerSettings: printerCfg,
          mode: printerCfg.autoPrintMode,
        }).catch(() => {
          // Evita quebrar a notificação caso a impressora esteja desligada/bloqueada
        });
      }
    });

    if (hasNewToPlay && orderSoundEnabled) {
      playOrderChime();
    }
  }, [orderNotifications, orderSoundEnabled, settings]);

  const visibleNotifications = orderNotifications.slice(0, MAX_VISIBLE_TOASTS);
  const hiddenCount = Math.max(0, orderNotifications.length - MAX_VISIBLE_TOASTS);

  const handleAccept = async (orderId: string) => {
    await updateOrderStatus(orderId, OrderStatus.EM_PREPARACAO);
    dismissOrderNotification(orderId);
  };

  const handleQuickPrint = (order: Order) => {
    const printerCfg = normalizeThermalPrinterSettings(settings.receiptPrinter);
    void printThermalReceipt({
      order,
      settings,
      printerSettings: printerCfg,
      mode: printerCfg.autoPrintNewOrders ? printerCfg.autoPrintMode : printerCfg.defaultMode,
    }).catch(() => {});
  };

  const handleViewOrders = (orderId: string) => {
    dismissOrderNotification(orderId);
    navigate('/admin/orders');
  };

  if (orderNotifications.length === 0) return null;

  return (
    <div className={theme === 'dark' ? 'dark' : ''}>
      <div className="pointer-events-none fixed bottom-4 right-4 left-4 sm:left-auto sm:bottom-6 sm:right-6 z-[100] flex flex-col items-end gap-2.5">
        {orderNotifications.length > 1 && (
          <div className="pointer-events-auto flex items-center gap-2">
            {hiddenCount > 0 && (
              <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-gray-900/85 text-white shadow-sm">
                +{hiddenCount} {hiddenCount === 1 ? 'pedido na fila' : 'pedidos na fila'}
              </span>
            )}
            <button
              onClick={clearOrderNotifications}
              className="text-[11px] font-semibold px-3 py-1 rounded-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white shadow-sm transition-colors"
            >
              Dispensar todos ({orderNotifications.length})
            </button>
          </div>
        )}

        <AnimatePresence mode="popLayout">
          {visibleNotifications.map((notification) => {
            const liveOrder = orders.find((o) => o.id === notification.id);
            return (
              <OrderToastCard
                key={notification.id}
                order={liveOrder || notification}
                liveStatus={liveOrder?.status ?? notification.status}
                accentColor={settings.primaryColor || '#1D4ED8'}
                onDismiss={dismissOrderNotification}
                onAccept={handleAccept}
                onPrint={handleQuickPrint}
                onViewOrders={handleViewOrders}
              />
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
};
