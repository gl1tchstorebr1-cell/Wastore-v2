import React, { useMemo, useState } from 'react';
import { DollarSign, Wallet, AlertCircle, Check } from 'lucide-react';
import { useAppContext } from '@/store';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

const payLabels: Record<string, string> = { pix: 'PIX', dinheiro: 'Dinheiro', cartao: 'Cartão', outro: 'Outro' };

const Finance: React.FC = () => {
  const { orders, settings, updateOrderPayment } = useAppContext();
  const [filter, setFilter] = useState<'all' | 'pending' | 'paid'>('all');

  const stats = useMemo(() => {
    const paid = orders.filter(o => o.paymentStatus === 'paid');
    const pending = orders.filter(o => o.paymentStatus !== 'paid' && o.status !== 'cancelled');
    const totalReceived = paid.reduce((s, o) => s + o.total, 0);
    const totalPending = pending.reduce((s, o) => s + o.total, 0);
    const byMethod: Record<string, number> = {};
    paid.forEach(o => {
      const m = o.paymentMethod || 'outro';
      byMethod[m] = (byMethod[m] || 0) + o.total;
    });
    return { totalReceived, totalPending, byMethod, paidCount: paid.length, pendingCount: pending.length };
  }, [orders]);

  const filtered = useMemo(() => {
    if (filter === 'paid') return orders.filter(o => o.paymentStatus === 'paid');
    if (filter === 'pending') return orders.filter(o => o.paymentStatus !== 'paid' && o.status !== 'cancelled');
    return orders;
  }, [orders, filter]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-black text-gray-900">Financeiro</h1>
        <p className="text-gray-500">Controle de recebimentos por pedido.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-none shadow-lg">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase text-gray-500">Recebido</p>
                <p className="text-2xl font-black text-green-600">R$ {stats.totalReceived.toFixed(2)}</p>
                <p className="text-xs text-gray-400">{stats.paidCount} pedidos pagos</p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-green-100 text-green-600 flex items-center justify-center">
                <Wallet className="w-6 h-6" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-none shadow-lg">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase text-gray-500">Pendente</p>
                <p className="text-2xl font-black text-amber-600">R$ {stats.totalPending.toFixed(2)}</p>
                <p className="text-xs text-gray-400">{stats.pendingCount} pedidos a receber</p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center">
                <AlertCircle className="w-6 h-6" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-none shadow-lg">
          <CardContent className="p-5">
            <p className="text-xs uppercase text-gray-500 mb-3">Por forma de pagamento</p>
            {Object.keys(stats.byMethod).length === 0 ? (
              <p className="text-sm text-gray-400">Nenhum recebimento ainda.</p>
            ) : (
              <div className="space-y-1">
                {Object.entries(stats.byMethod).map(([m, v]) => (
                  <div key={m} className="flex justify-between text-sm">
                    <span className="text-gray-600">{payLabels[m] || m}</span>
                    <span className="font-bold">R$ {v.toFixed(2)}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="flex gap-2">
        {(['all', 'pending', 'paid'] as const).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-xl text-sm font-bold ${
              filter === f ? 'text-white' : 'bg-white text-gray-700'
            }`}
            style={filter === f ? { backgroundColor: settings.primaryColor } : {}}
          >
            {f === 'all' ? 'Todos' : f === 'pending' ? 'Pendentes' : 'Pagos'}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {filtered.map(order => (
          <Card key={order.id} className="border-none shadow-lg">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="font-bold">{order.customerName}</p>
                <p className="text-xs text-gray-500">
                  {new Date(order.createdAt).toLocaleString('pt-BR')} • {payLabels[order.paymentMethod || 'outro'] || '—'}
                </p>
              </div>
              <div className="flex items-center gap-4">
                <p className="font-black" style={{ color: settings.primaryColor }}>
                  R$ {order.total.toFixed(2)}
                </p>
                {order.paymentStatus === 'paid' ? (
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-green-100 text-green-700">Pago</span>
                ) : (
                  <Button
                    size="sm"
                    onClick={() => updateOrderPayment(order.id, 'paid')}
                    className="gap-1"
                    style={{ backgroundColor: settings.primaryColor }}
                  >
                    <Check className="w-4 h-4" /> Marcar pago
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
        {filtered.length === 0 && (
          <div className="text-center py-16 text-gray-400">Nenhum pedido</div>
        )}
      </div>
    </div>
  );
};

export default Finance;
