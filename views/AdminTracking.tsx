import React, { useState } from 'react';
import { Link2, Copy, ExternalLink, Check } from 'lucide-react';
import { useAppContext } from '../store';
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
  const { orders } = useAppContext();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const buildLink = (id: string) => `${window.location.origin}/pedido/${id}`;

  const copy = async (id: string) => {
    await navigator.clipboard.writeText(buildLink(id));
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const visible = orders.filter(o => o.status !== OrderStatus.CONCLUIDO && o.status !== OrderStatus.CANCELADO);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto animate-in fade-in duration-300">
      <PageHeader
        title="Rastreio"
        description="Compartilhe o link para o cliente acompanhar o pedido em tempo real."
        icon={<Link2 className="w-5 h-5" />}
      />

      <Card className="p-5 sm:p-6">
        <div className="space-y-2">
          {visible.length === 0 && (
            <p className="text-sm text-gray-400 py-8 text-center">Nenhum pedido em andamento.</p>
          )}
          {visible.map(o => (
            <div key={o.id} className="flex items-center justify-between p-3 rounded-lg border border-gray-100 hover:bg-gray-50 gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <p className="font-semibold text-sm text-gray-900 truncate">{o.customerName}</p>
                  <Badge tone={STATUS_TONE[o.status] || 'neutral'}>{o.status}</Badge>
                </div>
                <p className="text-[11px] text-gray-500 truncate font-mono">{buildLink(o.id)}</p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <Button size="sm" variant="secondary" onClick={() => copy(o.id)}>
                  {copiedId === o.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedId === o.id ? 'Copiado' : 'Copiar'}
                </Button>
                <a
                  href={buildLink(o.id)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-gray-500 hover:text-blue-700 hover:bg-blue-50"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};
