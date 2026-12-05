import React, { useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Check, Clock, Package, Truck, Star, Store } from 'lucide-react';
import { useAppContext } from '../store';
import { OrderStatus } from '../types';

const STEPS = [
  { key: OrderStatus.NOVO, label: 'Recebido', icon: Clock },
  { key: OrderStatus.EM_PREPARACAO, label: 'Em preparação', icon: Package },
  { key: OrderStatus.SAIU_ENTREGA, label: 'Saiu para entrega', icon: Truck },
  { key: OrderStatus.CONCLUIDO, label: 'Concluído', icon: Check },
];

export const OrderTracking: React.FC = () => {
  const { id } = useParams();
  const { orders, settings, addReview, getProductRating } = useAppContext();
  const order = orders.find(o => o.id === id);

  const currentStepIdx = useMemo(() => {
    if (!order) return -1;
    return STEPS.findIndex(s => s.key === order.status);
  }, [order]);

  const [reviewProduct, setReviewProduct] = useState<string | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  if (!order) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl p-8 max-w-md text-center shadow-sm border border-gray-100">
          <p className="text-gray-700 font-semibold mb-2">Pedido não encontrado</p>
          <Link to="/" className="text-blue-700 text-sm font-semibold">Voltar para loja</Link>
        </div>
      </div>
    );
  }

  const isCancelled = order.status === OrderStatus.CANCELADO;
  const isDone = order.status === OrderStatus.CONCLUIDO;

  const submitReview = async (productId: string, productName: string) => {
    await addReview({
      productId,
      productName,
      orderId: order.id,
      customerName: order.customerName,
      rating,
      comment,
    });
    setReviewProduct(null);
    setComment('');
    setRating(5);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-100">
        <div className="max-w-2xl mx-auto px-4 py-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl overflow-hidden bg-gray-100 flex items-center justify-center" style={{ backgroundColor: settings.primaryColor }}>
            {settings.logoUrl ? <img src={settings.logoUrl} alt="" className="w-7 h-7 object-contain brightness-0 invert" /> : <Store className="w-5 h-5 text-white" />}
          </div>
          <div>
            <p className="text-sm font-bold text-gray-900">{settings.name}</p>
            <p className="text-[11px] text-gray-500">Rastreio do pedido</p>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto p-4 space-y-4">
        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
          <p className="text-xs text-gray-500">Pedido</p>
          <p className="text-lg font-bold text-gray-900 font-mono">#{order.id}</p>
          <p className="text-xs text-gray-500 mt-1">{new Date(order.createdAt).toLocaleString('pt-BR')}</p>
        </div>

        {isCancelled ? (
          <div className="bg-red-50 border border-red-100 rounded-2xl p-5 text-center">
            <p className="font-bold text-red-700">Este pedido foi cancelado.</p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
            <h2 className="text-sm font-semibold text-gray-900 mb-4">Status</h2>
            <div className="space-y-4">
              {STEPS.map((step, i) => {
                const done = i <= currentStepIdx;
                const active = i === currentStepIdx;
                const Icon = step.icon;
                return (
                  <div key={step.key} className="flex items-center gap-3">
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                        done ? 'text-white' : 'bg-gray-100 text-gray-400'
                      }`}
                      style={done ? { backgroundColor: settings.primaryColor } : {}}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1">
                      <p className={`text-sm font-semibold ${done ? 'text-gray-900' : 'text-gray-400'}`}>{step.label}</p>
                      {active && <p className="text-xs text-gray-500">Atualizado agora</p>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
          <h2 className="text-sm font-semibold text-gray-900 mb-3">Itens</h2>
          <div className="space-y-2">
            {order.items.map((item: any, i: number) => (
              <div key={i} className="flex justify-between text-sm">
                <span className="text-gray-700">{item.quantity}× {item.name}</span>
                <span className="font-semibold text-gray-900">R$ {((item.finalPrice || item.price) * item.quantity).toFixed(2)}</span>
              </div>
            ))}
          </div>
          <div className="border-t border-gray-100 mt-3 pt-3 flex justify-between">
            <span className="text-sm font-semibold text-gray-700">Total</span>
            <span className="text-base font-bold text-gray-900">R$ {(order.finalValue || order.totalValue).toFixed(2)}</span>
          </div>
        </div>

        {isDone && (
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
            <h2 className="text-sm font-semibold text-gray-900 mb-3">Avalie os produtos</h2>
            <div className="space-y-2">
              {order.items.map((item: any) => {
                const productId = item.id;
                const productName = item.name;
                if (reviewProduct === productId) {
                  return (
                    <div key={productId} className="p-3 rounded-lg border border-gray-200">
                      <p className="text-sm font-semibold text-gray-900 mb-2">{productName}</p>
                      <div className="flex gap-1 mb-2">
                        {[1, 2, 3, 4, 5].map(n => (
                          <button key={n} onClick={() => setRating(n)}>
                            <Star className={`w-6 h-6 ${n <= rating ? 'fill-amber-400 text-amber-400' : 'text-gray-300'}`} />
                          </button>
                        ))}
                      </div>
                      <textarea
                        value={comment}
                        onChange={e => setComment(e.target.value)}
                        placeholder="Deixe um comentário (opcional)"
                        className="w-full border border-gray-200 rounded-lg p-2 text-sm mb-2"
                        rows={2}
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={() => submitReview(productId, productName)}
                          className="flex-1 text-white text-sm font-semibold py-2 rounded-lg"
                          style={{ backgroundColor: settings.primaryColor }}
                        >Enviar</button>
                        <button onClick={() => setReviewProduct(null)} className="px-3 text-sm text-gray-600">Cancelar</button>
                      </div>
                    </div>
                  );
                }
                const { avg, count } = getProductRating(productId);
                return (
                  <button
                    key={productId}
                    onClick={() => setReviewProduct(productId)}
                    className="w-full flex items-center justify-between p-3 rounded-lg border border-gray-100 hover:bg-gray-50 text-left"
                  >
                    <span className="text-sm font-medium text-gray-900">{productName}</span>
                    <span className="text-xs text-gray-500 inline-flex items-center gap-1">
                      {count > 0 && <><Star className="w-3 h-3 fill-amber-400 text-amber-400" /> {avg.toFixed(1)}</>}
                      <span className="text-blue-700 font-semibold ml-2">Avaliar</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {order.pointsEarned !== undefined && order.pointsEarned > 0 && (
          <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4 text-center">
            <p className="text-sm text-amber-800">
              ⭐ Você ganhou <strong>{order.pointsEarned} pontos</strong> neste pedido!
            </p>
          </div>
        )}
      </main>
    </div>
  );
};
