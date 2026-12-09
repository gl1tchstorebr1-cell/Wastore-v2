import React, { useMemo, useState } from 'react';
import { Link2, Copy, ExternalLink, Check, MessageCircle, MapPin } from 'lucide-react';
import { buildOrderTrackingUrl, buildWhatsAppSendUrl, formatDeliveryAddress } from '@rules';
import { useAppContext } from '../store';
import { useAuth } from '../src/contexts/AuthContext';
import { useStoreContext } from '../src/contexts/StoreContext';
import { OrderStatus } from '../types';
import { Card, PageHeader, Badge, Button } from '../components/admin/AdminUI';
import { OrderDeliveryBlock } from '../components/admin/OrderDeliveryBlock';
import { ResponsiveModal } from '../components/ui/ResponsiveModal';

const STATUS_TONE: Record<string, 'info' | 'warning' | 'success' | 'danger' | 'neutral'> = {
  [OrderStatus.NOVO]: 'info',
  [OrderStatus.EM_PREPARACAO]: 'warning',
  [OrderStatus.SAIU_ENTREGA]: 'info',
  [OrderStatus.CONCLUIDO]: 'success',
  [OrderStatus.CANCELADO]: 'danger',
};

export const AdminTracking: React.FC = () => {
  const { orders, settings } = useAppContext();
  const { activeMembership } = useAuth();
  const { activeStore } = useStoreContext();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [filterMode, setFilterMode] = useState<'active' | 'all'>('active');
  const [deliveryModalOrderId, setDeliveryModalOrderId] = useState<string | null>(null);

  const activeStoreSlug = activeStore?.slug || activeMembership?.storeSlug || settings.subdomain || '';
  const activeStoreName = activeStore?.commercial_name || activeStore?.name || settings.name;

  const deliveryModalOrder = useMemo(
    () =>
      deliveryModalOrderId
        ? orders.find((o) => o.id === deliveryModalOrderId && o.method === 'delivery') ?? null
        : null,
    [orders, deliveryModalOrderId]
  );

  const buildLink = (id: string, orderSlug?: string) =>
    buildOrderTrackingUrl(id, orderSlug || activeStoreSlug || undefined);

  const copy = async (id: string, orderSlug?: string) => {
    await navigator.clipboard.writeText(buildLink(id, orderSlug));
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const visible =
    filterMode === 'active'
      ? orders.filter(
          (o) => o.status !== OrderStatus.CONCLUIDO && o.status !== OrderStatus.CANCELADO
        )
      : orders;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto animate-in fade-in duration-300">
      <PageHeader
        title="Rastreio de Pedidos"
        description="Compartilhe o link da página de status e acesse a localização de entrega para o entregador."
        icon={<Link2 className="w-5 h-5" />}
        actions={
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-gray-100 dark:bg-slate-800 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setFilterMode('active')}
              className={`flex-1 sm:flex-none min-h-[38px] px-3 rounded-lg text-xs font-semibold transition-colors ${
                filterMode === 'active'
                  ? 'bg-white dark:bg-slate-900 text-gray-900 dark:text-slate-100 shadow-sm'
                  : 'text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              Em andamento
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`flex-1 sm:flex-none min-h-[38px] px-3 rounded-lg text-xs font-semibold transition-colors ${
                filterMode === 'all'
                  ? 'bg-white dark:bg-slate-900 text-gray-900 dark:text-slate-100 shadow-sm'
                  : 'text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              Todos ({orders.length})
            </button>
          </div>
        }
      />

      <Card className="p-4 sm:p-6">
        <div className="space-y-3">
          {visible.length === 0 && (
            <p className="text-sm text-gray-400 py-8 text-center">
              {filterMode === 'active'
                ? 'Nenhum pedido em andamento no momento.'
                : 'Nenhum pedido registrado ainda.'}
            </p>
          )}
          {visible.map((o) => {
            const link = buildLink(o.id, o.storeSlug);
            const whatsappCustomerLink = buildWhatsAppSendUrl(
              o.customerPhone,
              `Olá, ${o.customerName}! O status do seu pedido #${o.id} na ${
                o.storeName || activeStoreName
              } agora é: *${o.status}*.\n\nAcompanhe em tempo real: ${link}`
            );
            const formattedAddress =
              o.method === 'delivery'
                ? formatDeliveryAddress({ address: o.address, deliveryDetails: o.deliveryDetails })
                : '';

            return (
              <div
                key={o.id}
                className="flex flex-col md:flex-row md:items-center justify-between p-3.5 rounded-xl border border-gray-100 dark:border-slate-800 hover:bg-gray-50/70 dark:hover:bg-slate-800/40 gap-3"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono font-bold text-gray-500">#{o.id.slice(0, 10)}</span>
                    <p className="font-semibold text-sm text-gray-900 dark:text-slate-100 truncate">
                      {o.customerName}
                    </p>
                    <Badge tone={STATUS_TONE[o.status] || 'neutral'}>{o.status}</Badge>
                  </div>
                  {o.method === 'delivery' && formattedAddress && (
                    <p className="text-xs text-gray-600 dark:text-slate-300 flex items-center gap-1.5 min-w-0">
                      <MapPin className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                      <span className="truncate">{formattedAddress}</span>
                    </p>
                  )}
                  <p className="text-[11px] text-gray-500 dark:text-slate-400 truncate font-mono">{link}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-gray-100 dark:border-slate-800">
                  {o.method === 'delivery' && (
                    <button
                      type="button"
                      onClick={() => setDeliveryModalOrderId(o.id)}
                      className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 px-3 min-h-[44px] sm:min-h-[38px] rounded-xl text-xs font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors"
                    >
                      <MapPin className="w-4 h-4 shrink-0" />
                      <span>Localização</span>
                    </button>
                  )}
                  {o.customerPhone && (
                    <a
                      href={whatsappCustomerLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Enviar status atualizado no WhatsApp do cliente"
                      className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 px-3 min-h-[44px] sm:min-h-[38px] rounded-xl text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>WhatsApp</span>
                    </a>
                  )}
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => void copy(o.id, o.storeSlug)}
                    className="flex-1 md:flex-none min-h-[44px] sm:min-h-[38px]"
                  >
                    {copiedId === o.id ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {copiedId === o.id ? 'Copiado' : 'Copiar'}
                  </Button>
                  <a
                    href={link}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Abrir página de status em nova guia"
                    aria-label="Abrir página de rastreio"
                    className="inline-flex items-center justify-center w-11 h-11 sm:w-9 sm:h-9 rounded-xl border border-gray-200 dark:border-slate-700 text-gray-500 dark:text-slate-300 hover:text-blue-700 hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors shrink-0"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <ResponsiveModal
        open={Boolean(deliveryModalOrder)}
        onClose={() => setDeliveryModalOrderId(null)}
        title={deliveryModalOrder ? `Entrega · Pedido #${deliveryModalOrder.id.slice(0, 10)}` : ''}
        description={
          deliveryModalOrder
            ? `${deliveryModalOrder.customerName} · ${deliveryModalOrder.status}`
            : undefined
        }
        size="lg"
      >
        {deliveryModalOrder && <OrderDeliveryBlock order={deliveryModalOrder} />}
      </ResponsiveModal>
    </div>
  );
};
