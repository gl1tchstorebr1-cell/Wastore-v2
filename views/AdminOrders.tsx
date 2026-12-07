import React, { useMemo, useState } from 'react';
import {
  ShoppingBag,
  X,
  RotateCcw,
  Trash2,
  BellPlus,
  Search,
  MessageCircle,
  MapPin,
  Store,
  CreditCard,
  Clock,
  ChevronRight,
  Eye,
} from 'lucide-react';
import { useAppContext } from '../store';
import { Order, OrderStatus } from '../types';
import { PageHeader, Button, Card, Badge, Input } from '../components/admin/AdminUI';
import { ResponsiveModal } from '../components/ui/ResponsiveModal';

const STATUS_DOT: Record<string, string> = {
  [OrderStatus.NOVO]: 'bg-blue-500',
  [OrderStatus.EM_PREPARACAO]: 'bg-amber-500',
  [OrderStatus.SAIU_ENTREGA]: 'bg-purple-500',
  [OrderStatus.CONCLUIDO]: 'bg-green-500',
  [OrderStatus.CANCELADO]: 'bg-red-500',
};

const STATUS_SHORT: Record<string, string> = {
  [OrderStatus.NOVO]: 'Novos',
  [OrderStatus.EM_PREPARACAO]: 'Preparo',
  [OrderStatus.SAIU_ENTREGA]: 'Entrega',
  [OrderStatus.CONCLUIDO]: 'Concluídos',
  [OrderStatus.CANCELADO]: 'Cancelados',
};

const ALL_STATUSES: OrderStatus[] = [
  OrderStatus.NOVO,
  OrderStatus.EM_PREPARACAO,
  OrderStatus.SAIU_ENTREGA,
  OrderStatus.CONCLUIDO,
  OrderStatus.CANCELADO,
];

const ACTIVE_STATUSES: OrderStatus[] = [
  OrderStatus.NOVO,
  OrderStatus.EM_PREPARACAO,
  OrderStatus.SAIU_ENTREGA,
  OrderStatus.CONCLUIDO,
];

const formatMoney = (value: number) => `R$ ${Number(value || 0).toFixed(2).replace('.', ',')}`;

export const AdminOrders: React.FC = () => {
  const { orders, products, settings, createOrder, updateOrderStatus, clearOrders } = useAppContext();

  const [activeTab, setActiveTab] = useState<OrderStatus>(OrderStatus.NOVO);
  const [search, setSearch] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const getNextStatus = (current: OrderStatus): OrderStatus | null => {
    const idx = ACTIVE_STATUSES.indexOf(current);
    return idx !== -1 && idx < ACTIVE_STATUSES.length - 1 ? ACTIVE_STATUSES[idx + 1] : null;
  };

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter(
      (o) =>
        o.customerName.toLowerCase().includes(q) ||
        o.id.toLowerCase().includes(q) ||
        (o.customerPhone || '').toLowerCase().includes(q)
    );
  }, [orders, search]);

  const handleSimulateOrder = async () => {
    const sampleNames = ['Mariana Silva', 'Lucas Oliveira', 'Carla Mendes', 'Rafael Costa', 'Beatriz Santos'];
    const samplePayments = ['Pix', 'Cartão de Crédito', 'Dinheiro', 'Cartão de Débito'];
    const picked =
      products.length > 0
        ? products.slice(0, Math.min(2, products.length))
        : [{ id: 'sim-1', name: 'Produto Destaque', price: 89.9 }];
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

  const openWhatsApp = (order: Order) => {
    const digits = (order.customerPhone || '').replace(/\D/g, '');
    if (!digits) return;
    const phone = digits.length <= 11 ? `55${digits}` : digits;
    const msg = encodeURIComponent(
      `Olá ${order.customerName}! Sobre seu pedido #${order.id.slice(0, 8)} (${order.status}):`
    );
    window.location.href = `https://wa.me/${phone}?text=${msg}`;
  };

  const renderOrderCard = (order: Order, isCanceled = false) => {
    const next = getNextStatus(order.status);
    const total = order.finalValue || order.totalValue;

    return (
      <Card
        key={order.id}
        className={`p-3.5 shadow-none hover:shadow-sm transition-shadow ${isCanceled ? 'opacity-80' : ''}`}
      >
        <div className="flex justify-between items-start gap-2 mb-2">
          <button
            type="button"
            onClick={() => setSelectedOrder(order)}
            className="min-w-0 text-left flex-1 group"
          >
            <p
              className={`font-semibold text-sm truncate ${
                isCanceled ? 'text-gray-400 line-through' : 'text-gray-900 group-hover:text-blue-700'
              }`}
            >
              {order.customerName}
            </p>
            <p className="text-[11px] text-gray-400 font-mono truncate">
              #{order.id.slice(0, 10)} · {new Date(order.createdAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
            </p>
          </button>
          <span className="text-sm font-bold text-gray-900 tabular-nums shrink-0">{formatMoney(total)}</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 mb-2.5 text-[11px] text-gray-500">
          <span className="inline-flex items-center gap-1 bg-gray-100 px-2 py-0.5 rounded-md font-medium">
            {order.method === 'pickup' ? <Store className="w-3 h-3" /> : <MapPin className="w-3 h-3" />}
            {order.method === 'pickup' ? 'Retirada' : 'Entrega'}
          </span>
          {order.paymentMethod && (
            <span className="inline-flex items-center gap-1 bg-gray-100 px-2 py-0.5 rounded-md font-medium">
              <CreditCard className="w-3 h-3" />
              {order.paymentMethod}
            </span>
          )}
        </div>

        <div className="space-y-1 mb-3 max-h-24 overflow-y-auto">
          {order.items.map((item, idx) => (
            <div key={idx} className="text-xs text-gray-600 flex justify-between gap-2">
              <span className="truncate">
                <span className="font-semibold text-gray-800">{item.quantity}×</span> {item.name}
              </span>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2 pt-2.5 border-t border-gray-100">
          {isCanceled ? (
            <button
              type="button"
              onClick={() => updateOrderStatus(order.id, OrderStatus.NOVO)}
              className="flex-1 min-h-[40px] px-3 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reativar pedido
            </button>
          ) : (
            <>
              {next && (
                <button
                  type="button"
                  onClick={() => updateOrderStatus(order.id, next)}
                  className="flex-1 min-h-[40px] px-3 bg-blue-700 text-white text-xs font-semibold rounded-lg hover:bg-blue-800 transition-colors inline-flex items-center justify-center gap-1"
                >
                  <span>Avançar</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedOrder(order)}
                className="min-w-[40px] min-h-[40px] rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 flex items-center justify-center transition-colors"
                title="Ver detalhes"
                aria-label="Ver detalhes do pedido"
              >
                <Eye className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => updateOrderStatus(order.id, OrderStatus.CANCELADO)}
                className="min-w-[40px] min-h-[40px] rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 flex items-center justify-center transition-colors"
                title="Cancelar pedido"
                aria-label="Cancelar pedido"
              >
                <X className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </Card>
    );
  };

  const activeMobileList = filteredOrders.filter((o) => o.status === activeTab);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto animate-in fade-in duration-300">
      <PageHeader
        title="Pedidos"
        description="Gerencie o fluxo de atendimento e entregas em tempo real."
        icon={<ShoppingBag className="w-5 h-5" />}
        actions={
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <Button variant="secondary" size="sm" onClick={handleSimulateOrder} className="flex-1 sm:flex-none">
              <BellPlus className="w-4 h-4" /> Simular pedido
            </Button>
            {orders.length > 0 && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setConfirmClearOpen(true)}
                className="flex-1 sm:flex-none text-red-600 hover:text-red-700"
              >
                <Trash2 className="w-4 h-4" /> Limpar tudo
              </Button>
            )}
          </div>
        }
      />

      {/* Busca rápida */}
      <Card className="p-3 mb-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            placeholder="Buscar por cliente, telefone ou código do pedido…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
      </Card>

      {/* MOBILE & TABLET (< lg): Abas de status + lista vertical otimizada para toque */}
      <div className="lg:hidden space-y-4">
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide -mx-1 px-1">
          {ALL_STATUSES.map((status) => {
            const count = filteredOrders.filter((o) => o.status === status).length;
            const isSelected = activeTab === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setActiveTab(status)}
                className={`shrink-0 min-h-[44px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-2 border transition-colors ${
                  isSelected
                    ? 'bg-blue-700 text-white border-blue-700 shadow-sm'
                    : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${isSelected ? 'bg-white' : STATUS_DOT[status]}`} />
                <span>{STATUS_SHORT[status]}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${
                    isSelected ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {activeMobileList.map((order) => renderOrderCard(order, activeTab === OrderStatus.CANCELADO))}
          {activeMobileList.length === 0 && (
            <Card className="md:col-span-2 py-12 px-4 text-center text-sm text-gray-400">
              Nenhum pedido em “{STATUS_SHORT[activeTab]}”.
            </Card>
          )}
        </div>
      </div>

      {/* DESKTOP (lg+): Quadro Kanban completo com rolagem interna */}
      <div className="hidden lg:flex gap-4 overflow-x-auto pb-4 snap-x">
        {ACTIVE_STATUSES.map((status) => {
          const list = filteredOrders.filter((o) => o.status === status);
          return (
            <div key={status} className="flex-shrink-0 w-72 xl:flex-1 xl:min-w-[260px] snap-start">
              <div className="flex items-center justify-between px-2 mb-3">
                <div className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${STATUS_DOT[status]}`} />
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-700">{status}</h3>
                </div>
                <span className="text-xs font-bold text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full tabular-nums">
                  {list.length}
                </span>
              </div>
              <div className="space-y-2.5 bg-gray-50/60 p-2.5 rounded-xl border border-gray-100 min-h-[160px]">
                {list.map((order) => renderOrderCard(order, false))}
                {list.length === 0 && (
                  <div className="py-10 text-center text-xs text-gray-400 font-medium">Sem pedidos</div>
                )}
              </div>
            </div>
          );
        })}

        {/* Cancelados */}
        <div className="flex-shrink-0 w-72 xl:flex-1 xl:min-w-[240px] snap-start">
          <div className="flex items-center justify-between px-2 mb-3">
            <div className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${STATUS_DOT[OrderStatus.CANCELADO]}`} />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-700">Cancelados</h3>
            </div>
            <span className="text-xs font-bold text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full tabular-nums">
              {filteredOrders.filter((o) => o.status === OrderStatus.CANCELADO).length}
            </span>
          </div>
          <div className="space-y-2.5 bg-gray-50/60 p-2.5 rounded-xl border border-gray-100 min-h-[160px]">
            {filteredOrders
              .filter((o) => o.status === OrderStatus.CANCELADO)
              .map((order) => renderOrderCard(order, true))}
            {filteredOrders.filter((o) => o.status === OrderStatus.CANCELADO).length === 0 && (
              <div className="py-10 text-center text-xs text-gray-400 font-medium">Sem cancelamentos</div>
            )}
          </div>
        </div>
      </div>

      {/* Modal responsivo de detalhes do pedido */}
      <ResponsiveModal
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={selectedOrder ? `Pedido #${selectedOrder.id.slice(0, 10)}` : ''}
        description={selectedOrder ? `${selectedOrder.customerName} · ${selectedOrder.status}` : undefined}
        size="md"
        footer={
          selectedOrder && (
            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2">
              {selectedOrder.customerPhone ? (
                <Button variant="secondary" onClick={() => openWhatsApp(selectedOrder)} className="w-full sm:w-auto">
                  <MessageCircle className="w-4 h-4" /> Falar no WhatsApp
                </Button>
              ) : (
                <div />
              )}
              <div className="flex flex-col-reverse sm:flex-row gap-2">
                {selectedOrder.status === OrderStatus.CANCELADO ? (
                  <Button
                    onClick={() => {
                      updateOrderStatus(selectedOrder.id, OrderStatus.NOVO);
                      setSelectedOrder(null);
                    }}
                  >
                    <RotateCcw className="w-4 h-4" /> Reativar
                  </Button>
                ) : (
                  <>
                    <Button
                      variant="danger"
                      onClick={() => {
                        updateOrderStatus(selectedOrder.id, OrderStatus.CANCELADO);
                        setSelectedOrder(null);
                      }}
                    >
                      Cancelar pedido
                    </Button>
                    {getNextStatus(selectedOrder.status) && (
                      <Button
                        onClick={() => {
                          const next = getNextStatus(selectedOrder.status);
                          if (next) updateOrderStatus(selectedOrder.id, next);
                          setSelectedOrder(null);
                        }}
                      >
                        Avançar para {getNextStatus(selectedOrder.status)}
                      </Button>
                    )}
                  </>
                )}
              </div>
            </div>
          )
        }
      >
        {selectedOrder && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 xs:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-gray-50 border border-gray-100">
                <p className="text-gray-400 font-medium mb-1">Cliente</p>
                <p className="font-semibold text-gray-900 text-sm">{selectedOrder.customerName}</p>
                {selectedOrder.customerPhone && (
                  <p className="text-gray-600 mt-0.5">{selectedOrder.customerPhone}</p>
                )}
              </div>
              <div className="p-3 rounded-xl bg-gray-50 border border-gray-100">
                <p className="text-gray-400 font-medium mb-1">Status & Pagamento</p>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  <Badge tone={selectedOrder.status === OrderStatus.CANCELADO ? 'danger' : 'info'}>
                    {selectedOrder.status}
                  </Badge>
                  <Badge tone={selectedOrder.paymentStatus === 'paid' ? 'success' : 'warning'}>
                    {selectedOrder.paymentStatus === 'paid' ? 'Pago' : 'Pendente'}
                  </Badge>
                </div>
                {selectedOrder.paymentMethod && (
                  <p className="text-gray-600 mt-1.5">{selectedOrder.paymentMethod}</p>
                )}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-gray-50 border border-gray-100 text-xs space-y-1.5">
              <div className="flex items-center gap-2 text-gray-600">
                {selectedOrder.method === 'pickup' ? (
                  <Store className="w-4 h-4 text-gray-400 shrink-0" />
                ) : (
                  <MapPin className="w-4 h-4 text-gray-400 shrink-0" />
                )}
                <span className="font-semibold text-gray-800">
                  {selectedOrder.method === 'pickup' ? 'Retirada no local' : selectedOrder.address || 'Entrega'}
                </span>
              </div>
              <div className="flex items-center gap-2 text-gray-500">
                <Clock className="w-4 h-4 text-gray-400 shrink-0" />
                <span>Criado em {new Date(selectedOrder.createdAt).toLocaleString('pt-BR')}</span>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2">
                Itens ({selectedOrder.items.length})
              </h4>
              <div className="divide-y divide-gray-100 border border-gray-100 rounded-xl overflow-hidden">
                {selectedOrder.items.map((item, idx) => (
                  <div key={idx} className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-sm bg-white">
                    <span className="text-gray-800 min-w-0 truncate">
                      <span className="font-bold text-gray-900">{item.quantity}×</span> {item.name}
                    </span>
                    <span className="font-semibold text-gray-900 tabular-nums shrink-0">
                      {formatMoney((item.finalPrice ?? item.price ?? 0) * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-gray-100 space-y-1 text-sm">
              <div className="flex justify-between text-gray-500">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatMoney(selectedOrder.totalValue)}</span>
              </div>
              {selectedOrder.deliveryFee ? (
                <div className="flex justify-between text-gray-500">
                  <span>Taxa de entrega</span>
                  <span className="tabular-nums">{formatMoney(selectedOrder.deliveryFee)}</span>
                </div>
              ) : null}
              {selectedOrder.discount ? (
                <div className="flex justify-between text-emerald-700">
                  <span>Desconto</span>
                  <span className="tabular-nums">- {formatMoney(selectedOrder.discount)}</span>
                </div>
              ) : null}
              <div className="flex justify-between font-bold text-gray-900 text-base pt-1">
                <span>Total</span>
                <span className="tabular-nums">{formatMoney(selectedOrder.finalValue || selectedOrder.totalValue)}</span>
              </div>
            </div>
          </div>
        )}
      </ResponsiveModal>

      {/* Modal de confirmação para limpar pedidos */}
      <ResponsiveModal
        open={confirmClearOpen}
        onClose={() => setConfirmClearOpen(false)}
        title="Limpar todos os pedidos?"
        description="Esta ação removerá a lista atual de pedidos exibida no painel."
        size="sm"
        footer={
          <div className="flex flex-col-reverse sm:flex-row justify-end gap-2">
            <Button variant="secondary" onClick={() => setConfirmClearOpen(false)}>
              Cancelar
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                clearOrders();
                setConfirmClearOpen(false);
              }}
            >
              Limpar pedidos
            </Button>
          </div>
        }
      >
        <p className="text-sm text-gray-600">
          Você tem certeza que deseja limpar os <span className="font-semibold text-gray-900">{orders.length}</span>{' '}
          pedido(s) listados?
        </p>
      </ResponsiveModal>
    </div>
  );
};
