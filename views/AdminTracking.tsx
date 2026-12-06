import React, { useState } from 'react';
import { Link2, Copy, ExternalLink, Check, MessageCircle } from 'lucide-react';
import { buildOrderTrackingUrl, buildWhatsAppSendUrl } from '@rules';
import { useAppContext } from '../store';
import { useAuth } from '../src/contexts/AuthContext';
import { useStoreContext } from '../src/contexts/StoreContext';
import { OrderStatus } from '../types';
import { Card, PageHeader, Badge, Button } from '../components/admin/AdminUI';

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

  const activeStoreSlug = activeStore?.slug || activeMembership?.storeSlug || settings.subdomain || '';
  const activeStoreName = activeStore?.commercial_name || activeStore?.name || settings.name;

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
        description="Compartilhe o link da página de status para o cliente acompanhar o pedido em tempo real."
        icon={<Link2 className="w-5 h-5" />}
        actions={
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-gray-100 dark:bg-gray-800">
            <button
              type="button"
              onClick={() => setFilterMode('active')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                filterMode === 'active'
                  ? 'bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900'
              }`}
            >
              Em andamento
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                filterMode === 'all'
                  ? 'bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900'
              }`}
            >
              Todos ({orders.length})
            </button>
          </div>
        }
      />

      <Card className="p-5 sm:p-6">
        <div className="space-y-2.5">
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

            return (
              <div
                key={o.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 rounded-xl border border-gray-100 hover:bg-gray-50 gap-3"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="text-xs font-mono font-bold text-gray-500">#{o.id}</span>
                    <p className="font-semibold text-sm text-gray-900 truncate">
                      {o.customerName}
                    </p>
                    <Badge tone={STATUS_TONE[o.status] || 'neutral'}>{o.status}</Badge>
                  </div>
                  <p className="text-[11px] text-gray-500 truncate font-mono">{link}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {o.customerPhone && (
                    <a
                      href={whatsappCustomerLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Enviar status atualizado no WhatsApp do cliente"
                      className="inline-flex items-center gap-1.5 px-3 h-9 rounded-lg text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span className="hidden md:inline">Enviar WhatsApp</span>
                    </a>
                  )}
                  <Button size="sm" variant="secondary" onClick={() => void copy(o.id, o.storeSlug)}>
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
                    className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-gray-500 hover:text-blue-700 hover:bg-blue-50 transition-colors"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
};
