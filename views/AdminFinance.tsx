import React, { useMemo, useState } from 'react';
import { Wallet, AlertCircle, Check, DollarSign, Search } from 'lucide-react';
import { useAppContext } from '../store';
import { OrderStatus } from '../types';
import { Card, PageHeader, Button, Badge, Input } from '../components/admin/AdminUI';

export const AdminFinance: React.FC = () => {
  const { orders, updateOrderPayment } = useAppContext();
  const [filter, setFilter] = useState<'all' | 'pending' | 'paid'>('all');
  const [search, setSearch] = useState('');

  const stats = useMemo(() => {
    const paid = orders.filter((o) => o.paymentStatus === 'paid');
    const pending = orders.filter((o) => o.paymentStatus !== 'paid' && o.status !== OrderStatus.CANCELADO);
    const received = paid.reduce((s, o) => s + (o.finalValue || o.totalValue), 0);
    const toReceive = pending.reduce((s, o) => s + (o.finalValue || o.totalValue), 0);
    const byMethod: Record<string, number> = {};
    paid.forEach((o) => {
      const m = o.paymentMethod || 'Outro';
      byMethod[m] = (byMethod[m] || 0) + (o.finalValue || o.totalValue);
    });
    return { received, toReceive, byMethod, paidCount: paid.length, pendingCount: pending.length };
  }, [orders]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (filter === 'paid' && o.paymentStatus !== 'paid') return false;
      if (filter === 'pending' && (o.paymentStatus === 'paid' || o.status === OrderStatus.CANCELADO)) return false;
      if (!q) return true;
      return (
        o.customerName.toLowerCase().includes(q) ||
        (o.paymentMethod || '').toLowerCase().includes(q) ||
        o.id.toLowerCase().includes(q)
      );
    });
  }, [orders, filter, search]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto animate-in fade-in duration-300">
      <PageHeader
        title="Financeiro"
        description="Controle de recebimentos por pedido."
        icon={<DollarSign className="w-5 h-5" />}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 mb-6">
        <Card className="p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-gray-500">Recebido</p>
              <p className="zs-kpi-value text-green-600 mt-1">
                R$ {stats.received.toFixed(2).replace('.', ',')}
              </p>
              <p className="text-xs text-gray-400 mt-0.5">{stats.paidCount} pago(s)</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-green-50 text-green-600 flex items-center justify-center shrink-0">
              <Wallet className="w-5 h-5" />
            </div>
          </div>
        </Card>
        <Card className="p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-gray-500">A receber</p>
              <p className="zs-kpi-value text-amber-600 mt-1">
                R$ {stats.toReceive.toFixed(2).replace('.', ',')}
              </p>
              <p className="text-xs text-gray-400 mt-0.5">{stats.pendingCount} pendente(s)</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <AlertCircle className="w-5 h-5" />
            </div>
          </div>
        </Card>
        <Card className="p-4 sm:p-5 sm:col-span-2 lg:col-span-1">
          <p className="text-xs font-medium text-gray-500 mb-2">Por forma de pagamento</p>
          {Object.keys(stats.byMethod).length === 0 ? (
            <p className="text-xs text-gray-400">Sem recebimentos confirmados.</p>
          ) : (
            <div className="space-y-1.5">
              {Object.entries(stats.byMethod).map(([m, v]) => (
                <div key={m} className="flex justify-between gap-2 text-sm">
                  <span className="text-gray-600 truncate">{m}</span>
                  <span className="font-bold text-gray-900 tabular-nums shrink-0">
                    R$ {v.toFixed(2).replace('.', ',')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div className="flex gap-2 overflow-x-auto pb-0.5 scrollbar-hide">
          {(
            [
              { id: 'all', label: `Todos (${orders.length})` },
              { id: 'pending', label: `A receber (${stats.pendingCount})` },
              { id: 'paid', label: `Pagos (${stats.paidCount})` },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`shrink-0 min-h-[42px] px-3.5 rounded-xl text-xs font-semibold transition-colors ${
                filter === f.id
                  ? 'bg-blue-700 text-white shadow-sm'
                  : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="relative sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            placeholder="Filtrar cliente ou pagamento…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      <div className="space-y-2.5">
        {filtered.length === 0 && (
          <Card className="py-12 px-4 text-center text-sm text-gray-400">Nenhum lançamento encontrado.</Card>
        )}
        {filtered.map((o) => (
          <Card key={o.id} className="p-3.5 sm:p-4 flex flex-col xs:flex-row xs:items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-semibold text-sm text-gray-900 truncate">{o.customerName}</p>
              <p className="text-xs text-gray-500 mt-0.5 truncate">
                {new Date(o.createdAt).toLocaleString('pt-BR')} · {o.paymentMethod || '—'}
              </p>
            </div>
            <div className="flex items-center justify-between xs:justify-end gap-3 shrink-0 pt-2 xs:pt-0 border-t xs:border-t-0 border-gray-100">
              <p className="text-sm font-bold text-gray-900 tabular-nums">
                R$ {(o.finalValue || o.totalValue).toFixed(2).replace('.', ',')}
              </p>
              {o.paymentStatus === 'paid' ? (
                <Badge tone="success">Pago</Badge>
              ) : (
                <Button size="sm" onClick={() => updateOrderPayment(o.id, 'paid')}>
                  <Check className="w-3.5 h-3.5" /> Marcar pago
                </Button>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};
