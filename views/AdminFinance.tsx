import React, { useMemo, useState } from 'react';
import { Wallet, AlertCircle, Check, DollarSign } from 'lucide-react';
import { useAppContext } from '../store';
import { OrderStatus } from '../types';
import { Card, PageHeader, Button, Badge } from '../components/admin/AdminUI';

export const AdminFinance: React.FC = () => {
  const { orders, updateOrderPayment } = useAppContext();
  const [filter, setFilter] = useState<'all' | 'pending' | 'paid'>('all');

  const stats = useMemo(() => {
    const paid = orders.filter(o => o.paymentStatus === 'paid');
    const pending = orders.filter(o => o.paymentStatus !== 'paid' && o.status !== OrderStatus.CANCELADO);
    const received = paid.reduce((s, o) => s + (o.finalValue || o.totalValue), 0);
    const toReceive = pending.reduce((s, o) => s + (o.finalValue || o.totalValue), 0);
    const byMethod: Record<string, number> = {};
    paid.forEach(o => {
      const m = o.paymentMethod || 'Outro';
      byMethod[m] = (byMethod[m] || 0) + (o.finalValue || o.totalValue);
    });
    return { received, toReceive, byMethod, paidCount: paid.length, pendingCount: pending.length };
  }, [orders]);

  const filtered = useMemo(() => {
    if (filter === 'paid') return orders.filter(o => o.paymentStatus === 'paid');
    if (filter === 'pending') return orders.filter(o => o.paymentStatus !== 'paid' && o.status !== OrderStatus.CANCELADO);
    return orders;
  }, [orders, filter]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto animate-in fade-in duration-300">
      <PageHeader
        title="Financeiro"
        description="Controle de recebimentos por pedido."
        icon={<DollarSign className="w-5 h-5" />}
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-gray-500">Recebido</p>
              <p className="text-2xl font-bold text-green-600 mt-1">R$ {stats.received.toFixed(2)}</p>
              <p className="text-xs text-gray-400">{stats.paidCount} pago(s)</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-green-50 text-green-600 flex items-center justify-center"><Wallet className="w-5 h-5" /></div>
          </div>
        </Card>
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-gray-500">A receber</p>
              <p className="text-2xl font-bold text-amber-600 mt-1">R$ {stats.toReceive.toFixed(2)}</p>
              <p className="text-xs text-gray-400">{stats.pendingCount} pendente(s)</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center"><AlertCircle className="w-5 h-5" /></div>
          </div>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-medium text-gray-500 mb-2">Por forma de pagamento</p>
          {Object.keys(stats.byMethod).length === 0 ? (
            <p className="text-xs text-gray-400">Sem recebimentos.</p>
          ) : (
            <div className="space-y-1">
              {Object.entries(stats.byMethod).map(([m, v]) => (
                <div key={m} className="flex justify-between text-sm">
                  <span className="text-gray-600">{m}</span>
                  <span className="font-bold text-gray-900">R$ {v.toFixed(2)}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="flex gap-2 mb-4">
        {(['all', 'pending', 'paid'] as const).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              filter === f ? 'bg-blue-700 text-white' : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'
            }`}
          >
            {f === 'all' ? 'Todos' : f === 'pending' ? 'A receber' : 'Pagos'}
          </button>
        ))}
      </div>

      <div className="space-y-2">
        {filtered.length === 0 && <p className="text-sm text-gray-400 py-8 text-center">Nenhum pedido</p>}
        {filtered.map(o => (
          <Card key={o.id} className="p-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-semibold text-sm text-gray-900 truncate">{o.customerName}</p>
              <p className="text-xs text-gray-500">{new Date(o.createdAt).toLocaleString('pt-BR')} · {o.paymentMethod || '—'}</p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <p className="text-sm font-bold text-gray-900 tabular-nums">R$ {(o.finalValue || o.totalValue).toFixed(2)}</p>
              {o.paymentStatus === 'paid' ? (
                <Badge tone="success">Pago</Badge>
              ) : (
                <Button size="sm" onClick={() => updateOrderPayment(o.id, 'paid')}>
                  <Check className="w-3.5 h-3.5" /> Pago
                </Button>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};
