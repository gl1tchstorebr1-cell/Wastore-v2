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
  Printer,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { buildWhatsAppSendUrl } from '@rules';
import { useAppContext } from '../store';
import { Order, OrderStatus } from '../types';
import { PageHeader, Button, Card, Badge, Input } from '../components/admin/AdminUI';
import { OrderDeliveryBlock } from '../components/admin/OrderDeliveryBlock';
import { ResponsiveModal } from '../components/ui/ResponsiveModal';
import { ThermalPrintModal } from '../components/receipts/ThermalPrintModal';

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
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [printOrder, setPrintOrder] = useState<Order | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const selectedOrder = useMemo(
    () => (selectedOrderId ? orders.find((o) => o.id === selectedOrderId) ?? null : null),
    [orders, selectedOrderId]
  );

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
    const sampleAddresses = [
      {
        street: 'Av. Paulista',
        number: '1000',
        complement: 'Apto 82',
        neighborhood: 'Bela Vista',
        city: 'São Paulo',
        state: 'SP',
        zipCode: '01310-100',
        landmark: 'Próximo ao metrô Trianon-MASP',
        location: { lat: -23.564917, lng: -46.652031, accuracy: 18 },
      },
      {
        street: 'Rua Augusta',
        number: '1540',
        complement: 'Casa B',
        neighborhood: 'Consolação',
        city: 'São Paulo',
        state: 'SP',
        zipCode: '01304-001',
        landmark: 'Portão preto ao lado da padaria',
      },
    ];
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
    const isDelivery = Math.random() > 0.3;
    const deliveryFee = isDelivery ? 6.0 : 0;
    const finalValue = totalValue + deliveryFee;
    const paymentMethod = samplePayments[Math.floor(Math.random() * samplePayments.length)];
    const sampleAddr = sampleAddresses[Math.floor(Math.random() * sampleAddresses.length)];
    const changeTarget = Math.ceil((finalValue + 10) / 10) * 10;

    await createOrder({
      store_id: settings.id || '1',
      customerName: sampleNames[Math.floor(Math.random() * sampleNames.length)],
      customerPhone: '(11) 99999-0000',
      items,
      totalValue,
      deliveryFee,
      discount: 0,
      finalValue,
      method: isDelivery ? 'delivery' : 'pickup',
      address: isDelivery
        ? `${sampleAddr.street}, ${sampleAddr.number} - ${sampleAddr.complement} - ${sampleAddr.neighborhood} - ${sampleAddr.city}/${sampleAddr.state} - CEP ${sampleAddr.zipCode}`
        : undefined,
      deliveryDetails: isDelivery
        ? {
            street: sampleAddr.street,
            number: sampleAddr.number,
            complement: sampleAddr.complement,
            neighborhood: sampleAddr.neighborhood,
            city: sampleAddr.city,
            state: sampleAddr.state,
            zipCode: sampleAddr.zipCode,
            landmark: sampleAddr.landmark,
          }
        : undefined,
      deliveryLocation: isDelivery ? sampleAddr.location : undefined,
      paymentMethod,
      changeFor: paymentMethod === 'Dinheiro' ? `R$ ${changeTarget.toFixed(2).replace('.', ',')}` : undefined,
    });
  };

  const buildCustomerWhatsAppUrl = (order: Order) =>
    buildWhatsAppSendUrl(
      order.customerPhone,
      `Olá ${order.customerName}! Sobre seu pedido #${order.id.slice(0, 8)} (${order.status}):`
    );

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
            onClick={() => setSelectedOrderId(order.id)}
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
                onClick={() => setPrintOrder(order)}
                className="min-w-[40px] min-h-[40px] rounded-lg border border-gray-200 text-gray-600 hover:text-blue-700 hover:border-blue-200 hover:bg-blue-50 flex items-center justify-center transition-colors"
                title="Imprimir notinha térmica"
                aria-label="Imprimir notinha térmica"
              >
                <Printer className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setSelectedOrderId(order.id)}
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
            <Link
              to="/admin/receipts"
              className="flex-1 sm:flex-none min-h-[40px] sm:min-h-[34px] px-3 py-1.5 rounded-xl border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <Printer className="w-4 h-4 text-blue-700" /> Impressora térmica
            </Link>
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
        onClose={() => setSelectedOrderId(null)}
        title={selectedOrder ? `Pedido #${selectedOrder.id.slice(0, 10)}` : ''}
        description={selectedOrder ? `${selectedOrder.customerName} · ${selectedOrder.status}` : undefined}
        size={selectedOrder?.method === 'delivery' ? 'lg' : 'md'}
        footer={
          selectedOrder && (
            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <Button
                  variant="secondary"
                  onClick={() => {
                    const target = selectedOrder;
                    setSelectedOrderId(null);
                    setPrintOrder(target);
                  }}
                >
                  <Printer className="w-4 h-4" /> Imprimir notinha
                </Button>
                {selectedOrder.customerPhone && (
                  <a
                    href={buildCustomerWhatsAppUrl(selectedOrder)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full sm:w-auto min-h-[44px] sm:min-h-[40px] px-4 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-100 hover:bg-gray-50 dark:hover:bg-slate-700 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" /> WhatsApp
                  </a>
                )}
              </div>
              <div className="flex flex-col-reverse sm:flex-row gap-2">
                {selectedOrder.status === OrderStatus.CANCELADO ? (
                  <Button
                    onClick={() => {
                      updateOrderStatus(selectedOrder.id, OrderStatus.NOVO);
                      setSelectedOrderId(null);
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
                        setSelectedOrderId(null);
                      }}
                    >
                      Cancelar pedido
                    </Button>
                    {getNextStatus(selectedOrder.status) && (
                      <Button
                        onClick={() => {
                          const next = getNextStatus(selectedOrder.status);
                          if (next) updateOrderStatus(selectedOrder.id, next);
                          setSelectedOrderId(null);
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
              <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/70 border border-gray-100 dark:border-slate-700">
                <p className="text-gray-400 dark:text-slate-400 font-medium mb-1">Cliente</p>
                <p className="font-semibold text-gray-900 dark:text-slate-100 text-sm">
                  {selectedOrder.customerName}
                </p>
                {selectedOrder.customerPhone && (
                  <p className="text-gray-600 dark:text-slate-300 mt-0.5">{selectedOrder.customerPhone}</p>
                )}
              </div>
              <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/70 border border-gray-100 dark:border-slate-700">
                <p className="text-gray-400 dark:text-slate-400 font-medium mb-1">Status & Pagamento</p>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  <Badge tone={selectedOrder.status === OrderStatus.CANCELADO ? 'danger' : 'info'}>
                    {selectedOrder.status}
                  </Badge>
                  <Badge tone={selectedOrder.paymentStatus === 'paid' ? 'success' : 'warning'}>
                    {selectedOrder.paymentStatus === 'paid' ? 'Pago' : 'Pendente'}
                  </Badge>
                </div>
                {selectedOrder.paymentMethod && (
                  <p className="text-gray-600 dark:text-slate-300 mt-1.5">
                    {selectedOrder.paymentMethod}
                    {selectedOrder.changeFor?.trim() ? ` · Troco p/ ${selectedOrder.changeFor.trim()}` : ''}
                  </p>
                )}
              </div>
            </div>

            {selectedOrder.method === 'delivery' ? (
              <OrderDeliveryBlock order={selectedOrder} />
            ) : (
              <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/70 border border-gray-100 dark:border-slate-700 text-xs">
                <div className="flex items-center gap-2 text-gray-600 dark:text-slate-300">
                  <Store className="w-4 h-4 text-gray-400 shrink-0" />
                  <span className="font-semibold text-gray-800 dark:text-slate-100">Retirada no local</span>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-gray-500 dark:text-slate-400 px-1 tabular-nums">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                Criado em {new Date(selectedOrder.createdAt).toLocaleString('pt-BR')}
              </span>
              {selectedOrder.scheduledFor && (
                <span className="font-semibold text-amber-700 dark:text-amber-300">
                  Agendado: {selectedOrder.scheduledFor}
                </span>
              )}
              {selectedOrder.estimatedDeliveryText && (
                <span>Previsão: {selectedOrder.estimatedDeliveryText}</span>
              )}
              {typeof selectedOrder.deliveryDistanceKm === 'number' && (
                <span>Distância: {selectedOrder.deliveryDistanceKm.toFixed(1)} km</span>
              )}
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
      {/* Modal de impressão térmica */}
      <ThermalPrintModal order={printOrder} onClose={() => setPrintOrder(null)} />
    </div>
  );
};
