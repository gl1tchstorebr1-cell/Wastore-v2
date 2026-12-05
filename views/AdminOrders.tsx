
import React from 'react';
import { ShoppingBag, X, RotateCcw, Trash2, BellPlus } from 'lucide-react';
import { useAppContext } from '../store';
import { OrderStatus } from '../types';
import { PageHeader, Button, Card } from '../components/admin/AdminUI';

const STATUS_DOT: Record<string, string> = {
  [OrderStatus.NOVO]: 'bg-blue-500',
  [OrderStatus.EM_PREPARACAO]: 'bg-amber-500',
  [OrderStatus.SAIU_ENTREGA]: 'bg-purple-500',
  [OrderStatus.CONCLUIDO]: 'bg-green-500',
  [OrderStatus.CANCELADO]: 'bg-red-500',
};

export const AdminOrders: React.FC = () => {
  const { orders, products, settings, createOrder, updateOrderStatus, clearOrders } = useAppContext();

  const statuses = [OrderStatus.NOVO, OrderStatus.EM_PREPARACAO, OrderStatus.SAIU_ENTREGA, OrderStatus.CONCLUIDO];

  const getNextStatus = (current: OrderStatus): OrderStatus | null => {
    const idx = statuses.indexOf(current);
    return idx !== -1 && idx < statuses.length - 1 ? statuses[idx + 1] : null;
  };

  const handleSimulateOrder = async () => {
    const sampleNames = ['Mariana Silva', 'Lucas Oliveira', 'Carla Mendes', 'Rafael Costa', 'Beatriz Santos'];
    const samplePayments = ['Pix', 'Cartão de Crédito', 'Dinheiro', 'Cartão de Débito'];
    const picked = products.length > 0 ? products.slice(0, Math.min(2, products.length)) : [
      { id: 'sim-1', name: 'Classic Burger', price: 28.9 },
    ];
    const items = picked.map((p, idx) => ({
      id: p.id,
      name: p.name,
      quantity: idx === 0 ? 2 : 1,
      price: p.price,
    }));
    const totalValue = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const isDelivery = Math.random() > 0.35;
    const deliveryFee = isDelivery ? 6.0 : 0;

    await createOrder({
      store_id: settings.id || '1',
      customerName: sampleNames[Math.floor(Math.random() * sampleNames.length)],
      customerPhone: '(11) 99999-0000',
      items,
      totalValue,
      deliveryFee,
      discount: 0,
      finalValue: totalValue + deliveryFee,
      method: isDelivery ? 'delivery' : 'pickup',
      address: isDelivery ? 'Av. Paulista, 1000 - Bela Vista' : undefined,
      paymentMethod: samplePayments[Math.floor(Math.random() * samplePayments.length)],
    });
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 animate-in fade-in duration-300">
      <PageHeader
        title="Pedidos"
        description="Gerencie o fluxo de entrega em tempo real."
        icon={<ShoppingBag className="w-5 h-5" />}
        actions={
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={handleSimulateOrder}>
              <BellPlus className="w-3.5 h-3.5" /> Simular pedido
            </Button>
            <Button variant="secondary" size="sm" onClick={clearOrders}>
              <Trash2 className="w-3.5 h-3.5" /> Limpar tudo
            </Button>
          </div>
        }
      />

      <div className="flex gap-4 overflow-x-auto pb-4 -mx-4 px-4 sm:-mx-6 sm:px-6 snap-x">
        {statuses.map(status => {
          const list = orders.filter(o => o.status === status);
          return (
            <div key={status} className="flex-shrink-0 w-[280px] sm:w-72 snap-start">
              <div className="flex items-center justify-between px-2 mb-3">
                <div className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${STATUS_DOT[status]}`} />
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-700">{status}</h3>
                </div>
                <span className="text-xs font-bold text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">{list.length}</span>
              </div>
              <div className="space-y-2 bg-gray-50/50 p-2 rounded-xl border border-gray-100 min-h-[120px]">
                {list.map(order => {
                  const next = getNextStatus(order.status);
                  return (
                    <Card key={order.id} className="p-3 shadow-none hover:shadow-sm transition-shadow">
                      <div className="flex justify-between items-start mb-2">
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-gray-900 truncate">{order.customerName}</p>
                          <p className="text-[10px] text-gray-400 font-mono">#{order.id}</p>
                        </div>
                        <span className="text-sm font-bold text-gray-900 tabular-nums shrink-0">R$ {order.totalValue.toFixed(2)}</span>
                      </div>
                      <div className="space-y-1 mb-3 max-h-24 overflow-y-auto">
                        {order.items.map((item, idx) => (
                          <div key={idx} className="text-xs text-gray-500 flex justify-between">
                            <span><span className="font-semibold text-gray-700">{item.quantity}×</span> {item.name}</span>
                          </div>
                        ))}
                      </div>
                      <div className="flex gap-2 pt-2 border-t border-gray-100">
                        {next && (
                          <button
                            onClick={() => updateOrderStatus(order.id, next)}
                            className="flex-1 bg-blue-700 text-white text-xs font-semibold py-2 rounded-lg hover:bg-blue-800 transition-colors"
                          >
                            Avançar
                          </button>
                        )}
                        <button
                          onClick={() => updateOrderStatus(order.id, OrderStatus.CANCELADO)}
                          className="p-2 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                          title="Cancelar"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="mt-2 text-[10px] text-gray-400 text-right">{new Date(order.createdAt).toLocaleTimeString()}</p>
                    </Card>
                  );
                })}
                {list.length === 0 && (
                  <div className="py-8 text-center text-xs text-gray-300 font-medium">Sem pedidos</div>
                )}
              </div>
            </div>
          );
        })}

        {/* Cancelados */}
        <div className="flex-shrink-0 w-[280px] sm:w-72 snap-start opacity-70">
          <div className="flex items-center justify-between px-2 mb-3">
            <div className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${STATUS_DOT[OrderStatus.CANCELADO]}`} />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-700">Cancelados</h3>
            </div>
            <span className="text-xs font-bold text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">{orders.filter(o => o.status === OrderStatus.CANCELADO).length}</span>
          </div>
          <div className="space-y-2 bg-gray-50/50 p-2 rounded-xl border border-gray-100 min-h-[120px]">
            {orders.filter(o => o.status === OrderStatus.CANCELADO).map(order => (
              <Card key={order.id} className="p-3 shadow-none">
                <div className="flex justify-between items-start">
                  <p className="font-semibold text-sm text-gray-400 line-through truncate">{order.customerName}</p>
                  <button
                    onClick={() => updateOrderStatus(order.id, OrderStatus.NOVO)}
                    className="text-xs font-semibold text-blue-600 hover:underline inline-flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" /> Reativar
                  </button>
                </div>
                <p className="text-[10px] text-red-500 font-medium mt-1">Cancelado em {new Date(order.createdAt).toLocaleDateString()}</p>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
