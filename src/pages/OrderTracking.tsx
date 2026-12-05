import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Check, Clock, Package, Truck, Home, Star, MessageCircle } from 'lucide-react';
import { useAppContext } from '@/store';
import { Order } from '@/types';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';

const steps: { key: Order['status']; label: string; icon: React.ElementType }[] = [
  { key: 'pending', label: 'Recebido', icon: Clock },
  { key: 'confirmed', label: 'Confirmado', icon: Check },
  { key: 'preparing', label: 'Preparando', icon: Package },
  { key: 'delivered', label: 'Entregue', icon: Home },
];

const OrderTracking: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { getOrder, settings, addReview } = useAppContext();
  const { toast } = useToast();
  const order = id ? getOrder(id) : undefined;
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!order) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="bg-white rounded-3xl shadow-lg p-8 max-w-md text-center">
          <h1 className="text-2xl font-black mb-2">Pedido não encontrado</h1>
          <p className="text-gray-500 mb-4">Verifique o link recebido.</p>
          <Link to="/">
            <Button>Voltar à loja</Button>
          </Link>
        </div>
      </div>
    );
  }

  const currentIdx = steps.findIndex(s => s.key === order.status);
  const cancelled = order.status === 'cancelled';

  const handleSubmitReview = () => {
    if (rating === 0) {
      toast({ title: 'Escolha uma nota', variant: 'destructive' });
      return;
    }
    order.items.forEach(item => {
      addReview({
        productId: item.product.id,
        orderId: order.id,
        customerName: order.customerName,
        rating,
        comment: comment || undefined,
      });
    });
    setSubmitted(true);
    toast({ title: 'Obrigado pela avaliação!' });
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-2xl mx-auto py-8 space-y-6">
        <div className="text-center">
          <Link to="/" className="inline-block">
            <img src={settings.logoUrl} alt={settings.name} className="w-16 h-16 mx-auto mb-2 rounded-2xl" style={{ backgroundColor: settings.primaryColor }} />
          </Link>
          <h1 className="text-2xl font-black">{settings.name}</h1>
          <p className="text-sm text-gray-500">Pedido #{order.id.slice(0, 6).toUpperCase()}</p>
        </div>

        <div className="bg-white rounded-3xl shadow-lg p-6">
          <h2 className="font-bold mb-6">Status do pedido</h2>
          {cancelled ? (
            <div className="bg-red-50 text-red-700 rounded-2xl p-4 text-center font-bold">
              Pedido cancelado
            </div>
          ) : (
            <div className="relative">
              <div className="absolute left-5 top-5 bottom-5 w-0.5 bg-gray-200" />
              <div
                className="absolute left-5 top-5 w-0.5 transition-all"
                style={{
                  backgroundColor: settings.primaryColor,
                  height: `${(currentIdx / (steps.length - 1)) * 100}%`,
                }}
              />
              <div className="space-y-6 relative">
                {steps.map((s, idx) => {
                  const done = idx <= currentIdx;
                  const Icon = s.icon;
                  return (
                    <div key={s.key} className="flex items-center gap-4">
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center z-10 ${
                          done ? 'text-white' : 'bg-gray-100 text-gray-400'
                        }`}
                        style={done ? { backgroundColor: settings.primaryColor } : {}}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <p className={`font-bold ${done ? '' : 'text-gray-400'}`}>{s.label}</p>
                        {idx === currentIdx && (
                          <p className="text-xs text-gray-500">Em andamento</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="bg-white rounded-3xl shadow-lg p-6">
          <h2 className="font-bold mb-3">Resumo</h2>
          <div className="space-y-2 text-sm">
            {order.items.map(item => (
              <div key={item.id} className="flex justify-between">
                <span>{item.quantity}x {item.product.name}</span>
                <span className="font-bold">R$ {(item.unitPrice * item.quantity).toFixed(2)}</span>
              </div>
            ))}
            {order.pointsDiscount ? (
              <div className="flex justify-between text-green-600">
                <span>Desconto pontos</span>
                <span>-R$ {order.pointsDiscount.toFixed(2)}</span>
              </div>
            ) : null}
            <div className="flex justify-between font-black text-lg pt-2 border-t">
              <span>Total</span>
              <span style={{ color: settings.primaryColor }}>R$ {order.total.toFixed(2)}</span>
            </div>
          </div>
          {order.pointsEarned ? (
            <div className="mt-3 p-3 bg-amber-50 text-amber-700 rounded-xl text-sm font-bold">
              ⭐ Você ganhou {order.pointsEarned} pontos!
            </div>
          ) : null}
        </div>

        {order.status === 'delivered' && !submitted && (
          <div className="bg-white rounded-3xl shadow-lg p-6">
            <h2 className="font-bold mb-3">Como foi sua experiência?</h2>
            <div className="flex justify-center gap-2 mb-4">
              {[1, 2, 3, 4, 5].map(n => (
                <button key={n} onClick={() => setRating(n)}>
                  <Star
                    className={`w-10 h-10 ${n <= rating ? 'fill-amber-400 text-amber-400' : 'text-gray-300'}`}
                  />
                </button>
              ))}
            </div>
            <Textarea
              placeholder="Conte como foi (opcional)"
              value={comment}
              onChange={e => setComment(e.target.value)}
              rows={3}
              className="mb-3"
            />
            <Button onClick={handleSubmitReview} className="w-full" style={{ backgroundColor: settings.primaryColor }}>
              Enviar avaliação
            </Button>
          </div>
        )}

        <a
          href={`https://wa.me/${settings.whatsappNumber}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 bg-[#25D366] text-white h-14 rounded-2xl font-bold"
        >
          <MessageCircle className="w-5 h-5" />
          Falar com a loja
        </a>
      </div>
    </div>
  );
};

export default OrderTracking;
