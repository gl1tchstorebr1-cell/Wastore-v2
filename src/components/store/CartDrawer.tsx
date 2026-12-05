import React, { useMemo, useState } from 'react';
import { X, Minus, Plus, Trash2, ShoppingBag, MessageCircle, Clock, Zap, Truck, Home, Gift } from 'lucide-react';
import { useAppContext } from '@/store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { getAvailableSlots, isStoreOpenNow } from '@/lib/schedule';
import { PaymentMethod, DeliveryMethod } from '@/types';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

const payOptions: { value: PaymentMethod; label: string; icon: string }[] = [
  { value: 'pix', label: 'PIX', icon: '⚡' },
  { value: 'dinheiro', label: 'Dinheiro', icon: '💵' },
  { value: 'cartao', label: 'Cartão', icon: '💳' },
  { value: 'outro', label: 'Outro', icon: '🧾' },
];

export const CartDrawer: React.FC<CartDrawerProps> = ({ isOpen, onClose }) => {
  const {
    settings, cart, getCartTotal, updateCartItem, removeFromCart,
    createOrder, sendWhatsAppOrder, applyCoupon, getCustomerPoints,
  } = useAppContext();

  const [step, setStep] = useState<'cart' | 'checkout'>('cart');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [couponMessage, setCouponMessage] = useState('');

  const schedulingEnabled = settings.schedulingEnabled !== false;
  const openNow = isStoreOpenNow(settings);
  const slots = useMemo(() => (schedulingEnabled ? getAvailableSlots(settings, 4) : []), [settings, schedulingEnabled, isOpen]);
  const [fulfillmentType, setFulfillmentType] = useState<'now' | 'scheduled'>(openNow ? 'now' : 'scheduled');
  const [scheduledDate, setScheduledDate] = useState<string>(slots[0]?.date || '');
  const [scheduledTime, setScheduledTime] = useState<string>(slots[0]?.times[0] || '');

  // Delivery method
  const pickupEnabled = settings.pickupEnabled !== false;
  const deliveryEnabled = settings.deliveryEnabled !== false;
  const defaultDelivery: DeliveryMethod = deliveryEnabled ? 'delivery' : 'pickup';
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>(defaultDelivery);

  // Payment
  const availableMethods = settings.paymentMethods && settings.paymentMethods.length > 0
    ? settings.paymentMethods
    : (['pix', 'dinheiro', 'cartao'] as PaymentMethod[]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(availableMethods[0]);

  // Loyalty
  const loyaltyEnabled = settings.loyaltyEnabled !== false;
  const pointValue = settings.pointValue ?? 0.05;
  const availablePoints = customerPhone ? getCustomerPoints(customerPhone) : 0;
  const [redeemPoints, setRedeemPoints] = useState(0);
  const maxRedeemable = Math.min(availablePoints, Math.floor((getCartTotal()) / pointValue));
  const effectiveRedeem = Math.min(redeemPoints, maxRedeemable);
  const pointsDiscount = effectiveRedeem * pointValue;

  const subtotal = getCartTotal();
  const deliveryFee = deliveryMethod === 'pickup' ? 0 : settings.deliveryFee;
  const total = Math.max(0, subtotal + deliveryFee - couponDiscount - pointsDiscount);

  const handleApplyCoupon = () => {
    const result = applyCoupon(couponCode, subtotal);
    setCouponDiscount(result.discount);
    setCouponMessage(result.message);
  };

  const handleCheckout = () => {
    if (!customerName || !customerPhone) {
      alert('Preencha nome e telefone!');
      return;
    }
    if (deliveryMethod === 'delivery' && !customerAddress) {
      alert('Informe o endereço de entrega!');
      return;
    }
    let scheduledFor: string | undefined;
    if (schedulingEnabled && fulfillmentType === 'scheduled') {
      if (!scheduledDate || !scheduledTime) {
        alert('Escolha o dia e horário do agendamento.');
        return;
      }
      scheduledFor = new Date(`${scheduledDate}T${scheduledTime}:00`).toISOString();
    }
    const order = createOrder({
      customerName,
      customerPhone,
      customerAddress: deliveryMethod === 'pickup' ? undefined : customerAddress,
      notes,
      fulfillmentType: schedulingEnabled ? fulfillmentType : undefined,
      scheduledFor,
      deliveryMethod,
      paymentMethod,
      pointsRedeemed: loyaltyEnabled ? effectiveRedeem : 0,
    });
    sendWhatsAppOrder(order);
    setStep('cart');
    setCustomerName('');
    setCustomerPhone('');
    setCustomerAddress('');
    setNotes('');
    setRedeemPoints(0);
    onClose();
  };

  const currentDaySlots = slots.find(s => s.date === scheduledDate)?.times || [];

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />

      <div className="relative w-full max-w-md bg-white h-full flex flex-col animate-in slide-in-from-right duration-300">
        <div className="p-4 flex items-center justify-between text-white" style={{ backgroundColor: settings.primaryColor }}>
          <div className="flex items-center gap-3">
            <ShoppingBag className="w-6 h-6" />
            <h2 className="font-bold text-lg">{step === 'cart' ? 'Seu Carrinho' : 'Finalizar Pedido'}</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-full">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {step === 'cart' ? (
            cart.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-gray-400">
                <ShoppingBag className="w-16 h-16 mb-4 opacity-50" />
                <p className="text-lg font-medium">Carrinho vazio</p>
                <p className="text-sm">Adicione produtos para continuar</p>
              </div>
            ) : (
              <div className="space-y-4">
                {cart.map(item => (
                  <div key={item.id} className="flex gap-3 bg-gray-50 rounded-2xl p-3">
                    <img src={item.product.image} alt={item.product.name} className="w-20 h-20 rounded-xl object-cover" />
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-sm">{item.product.name}</h4>
                      {item.selectedOptions && item.selectedOptions.length > 0 && (
                        <ul className="mt-1 space-y-0.5">
                          {item.selectedOptions.map((o, i) => (
                            <li key={i} className="text-[11px] text-gray-500">
                              • {o.groupName}: <span className="text-gray-700">{o.optionName}</span>
                              {o.priceDelta !== 0 && (
                                <span className="text-gray-400"> ({o.priceDelta > 0 ? '+' : '-'}R$ {Math.abs(o.priceDelta).toFixed(2)})</span>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}
                      {item.notes && <p className="text-[11px] text-gray-500 italic mt-1">📝 {item.notes}</p>}
                      <p className="text-sm font-bold mt-1" style={{ color: settings.primaryColor }}>
                        R$ {(item.unitPrice * item.quantity).toFixed(2)}
                      </p>
                      <div className="flex items-center gap-2 mt-2">
                        <button onClick={() => updateCartItem(item.id, item.quantity - 1)} className="w-7 h-7 rounded-full bg-gray-200 flex items-center justify-center">
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="font-bold text-sm">{item.quantity}</span>
                        <button onClick={() => updateCartItem(item.id, item.quantity + 1)} className="w-7 h-7 rounded-full text-white flex items-center justify-center" style={{ backgroundColor: settings.primaryColor }}>
                          <Plus className="w-3 h-3" />
                        </button>
                        <button onClick={() => removeFromCart(item.id)} className="ml-auto p-2 text-red-500 hover:bg-red-50 rounded-full">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}

                <div className="border-t pt-4">
                  <div className="flex gap-2">
                    <Input placeholder="Código do cupom" value={couponCode} onChange={e => setCouponCode(e.target.value)} className="flex-1" />
                    <Button variant="outline" onClick={handleApplyCoupon}>Aplicar</Button>
                  </div>
                  {couponMessage && (
                    <p className={`text-sm mt-2 ${couponDiscount > 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {couponMessage}
                    </p>
                  )}
                </div>
              </div>
            )
          ) : (
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold uppercase text-gray-500 mb-1 block">Nome *</label>
                <Input placeholder="Seu nome completo" value={customerName} onChange={e => setCustomerName(e.target.value)} />
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-gray-500 mb-1 block">WhatsApp *</label>
                <Input placeholder="(00) 00000-0000" value={customerPhone} onChange={e => setCustomerPhone(e.target.value)} />
              </div>

              {(pickupEnabled || deliveryEnabled) && (
                <div>
                  <label className="text-xs font-bold uppercase text-gray-500 mb-1 block">Como você quer receber?</label>
                  <div className="grid grid-cols-2 gap-2">
                    {deliveryEnabled && (
                      <button
                        type="button"
                        onClick={() => setDeliveryMethod('delivery')}
                        className={`flex items-center justify-center gap-2 h-12 rounded-xl border-2 text-sm font-bold ${
                          deliveryMethod === 'delivery' ? 'border-transparent text-white' : 'border-gray-200 text-gray-700 bg-white'
                        }`}
                        style={deliveryMethod === 'delivery' ? { backgroundColor: settings.primaryColor } : {}}
                      >
                        <Truck className="w-4 h-4" /> Entrega
                      </button>
                    )}
                    {pickupEnabled && (
                      <button
                        type="button"
                        onClick={() => setDeliveryMethod('pickup')}
                        className={`flex items-center justify-center gap-2 h-12 rounded-xl border-2 text-sm font-bold ${
                          deliveryMethod === 'pickup' ? 'border-transparent text-white' : 'border-gray-200 text-gray-700 bg-white'
                        }`}
                        style={deliveryMethod === 'pickup' ? { backgroundColor: settings.primaryColor } : {}}
                      >
                        <Home className="w-4 h-4" /> Retirada
                      </button>
                    )}
                  </div>
                </div>
              )}

              {deliveryMethod === 'delivery' && (
                <div>
                  <label className="text-xs font-bold uppercase text-gray-500 mb-1 block">Endereço de Entrega *</label>
                  <Textarea placeholder="Rua, número, bairro, complemento..." value={customerAddress} onChange={e => setCustomerAddress(e.target.value)} rows={3} />
                </div>
              )}

              <div>
                <label className="text-xs font-bold uppercase text-gray-500 mb-1 block">Forma de Pagamento</label>
                <div className="grid grid-cols-2 gap-2">
                  {payOptions.filter(p => availableMethods.includes(p.value)).map(p => (
                    <button
                      key={p.value}
                      type="button"
                      onClick={() => setPaymentMethod(p.value)}
                      className={`h-11 rounded-xl border-2 text-sm font-bold ${
                        paymentMethod === p.value ? 'border-transparent text-white' : 'border-gray-200 text-gray-700 bg-white'
                      }`}
                      style={paymentMethod === p.value ? { backgroundColor: settings.primaryColor } : {}}
                    >
                      {p.icon} {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold uppercase text-gray-500 mb-1 block">Observações</label>
                <Textarea placeholder="Alguma observação sobre o pedido?" value={notes} onChange={e => setNotes(e.target.value)} rows={2} />
              </div>

              {loyaltyEnabled && customerPhone && availablePoints > 0 && (
                <div className="rounded-2xl p-3 bg-amber-50 border border-amber-200">
                  <div className="flex items-center gap-2 mb-2">
                    <Gift className="w-4 h-4 text-amber-600" />
                    <p className="text-sm font-bold text-amber-700">
                      Você tem {availablePoints} pontos (≈ R$ {(availablePoints * pointValue).toFixed(2)})
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      min={0}
                      max={maxRedeemable}
                      value={redeemPoints || ''}
                      onChange={e => setRedeemPoints(Math.max(0, Math.min(maxRedeemable, parseInt(e.target.value) || 0)))}
                      placeholder={`Resgatar até ${maxRedeemable}`}
                      className="bg-white"
                    />
                    <Button variant="outline" onClick={() => setRedeemPoints(maxRedeemable)}>Máx</Button>
                  </div>
                  {pointsDiscount > 0 && (
                    <p className="text-xs text-amber-700 mt-1">-R$ {pointsDiscount.toFixed(2)} de desconto</p>
                  )}
                </div>
              )}

              {schedulingEnabled && (
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase text-gray-500 block">Quando você quer receber?</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={!openNow}
                      onClick={() => setFulfillmentType('now')}
                      className={`flex items-center justify-center gap-2 h-12 rounded-xl border-2 text-sm font-bold ${
                        fulfillmentType === 'now' ? 'border-transparent text-white' : 'border-gray-200 text-gray-700 bg-white'
                      } ${!openNow ? 'opacity-40 cursor-not-allowed' : ''}`}
                      style={fulfillmentType === 'now' ? { backgroundColor: settings.primaryColor } : {}}
                    >
                      <Zap className="w-4 h-4" /> Agora
                    </button>
                    <button
                      type="button"
                      onClick={() => setFulfillmentType('scheduled')}
                      disabled={slots.length === 0}
                      className={`flex items-center justify-center gap-2 h-12 rounded-xl border-2 text-sm font-bold ${
                        fulfillmentType === 'scheduled' ? 'border-transparent text-white' : 'border-gray-200 text-gray-700 bg-white'
                      } ${slots.length === 0 ? 'opacity-40 cursor-not-allowed' : ''}`}
                      style={fulfillmentType === 'scheduled' ? { backgroundColor: settings.primaryColor } : {}}
                    >
                      <Clock className="w-4 h-4" /> Agendar
                    </button>
                  </div>

                  {!openNow && fulfillmentType === 'now' && (
                    <p className="text-[11px] text-amber-600">A loja está fechada agora. Agende um horário abaixo.</p>
                  )}

                  {fulfillmentType === 'scheduled' && slots.length > 0 && (
                    <div className="space-y-2 pt-1">
                      <div>
                        <p className="text-[11px] text-gray-500 mb-1">Dia</p>
                        <div className="flex gap-2 flex-wrap">
                          {slots.map(s => (
                            <button
                              key={s.date}
                              type="button"
                              onClick={() => { setScheduledDate(s.date); setScheduledTime(s.times[0]); }}
                              className={`px-3 h-9 rounded-lg text-xs font-bold border ${
                                scheduledDate === s.date ? 'border-transparent text-white' : 'border-gray-200 text-gray-700 bg-white'
                              }`}
                              style={scheduledDate === s.date ? { backgroundColor: settings.primaryColor } : {}}
                            >
                              {s.label}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <p className="text-[11px] text-gray-500 mb-1">Horário</p>
                        <div className="flex gap-2 flex-wrap max-h-32 overflow-y-auto">
                          {currentDaySlots.map(t => (
                            <button
                              key={t}
                              type="button"
                              onClick={() => setScheduledTime(t)}
                              className={`px-3 h-9 rounded-lg text-xs font-bold border ${
                                scheduledTime === t ? 'border-transparent text-white' : 'border-gray-200 text-gray-700 bg-white'
                              }`}
                              style={scheduledTime === t ? { backgroundColor: settings.primaryColor } : {}}
                            >
                              {t}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {cart.length > 0 && (
          <div className="border-t p-4 space-y-3">
            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Subtotal</span>
                <span>R$ {subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">{deliveryMethod === 'pickup' ? 'Retirada' : 'Taxa de entrega'}</span>
                <span>{deliveryMethod === 'pickup' ? 'Grátis' : `R$ ${settings.deliveryFee.toFixed(2)}`}</span>
              </div>
              {couponDiscount > 0 && (
                <div className="flex justify-between text-green-600">
                  <span>Cupom</span>
                  <span>-R$ {couponDiscount.toFixed(2)}</span>
                </div>
              )}
              {pointsDiscount > 0 && (
                <div className="flex justify-between text-amber-600">
                  <span>Pontos ({effectiveRedeem})</span>
                  <span>-R$ {pointsDiscount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-lg font-black pt-2 border-t">
                <span>Total</span>
                <span style={{ color: settings.primaryColor }}>R$ {total.toFixed(2)}</span>
              </div>
            </div>

            {step === 'cart' ? (
              <Button
                className="w-full h-14 text-white font-bold"
                style={{ backgroundColor: settings.primaryColor }}
                onClick={() => setStep('checkout')}
                disabled={subtotal < settings.minOrder}
              >
                {subtotal < settings.minOrder ? `Pedido mínimo: R$ ${settings.minOrder.toFixed(2)}` : 'Continuar'}
              </Button>
            ) : (
              <div className="space-y-2">
                <Button variant="outline" className="w-full" onClick={() => setStep('cart')}>Voltar</Button>
                <Button className="w-full h-14 text-white font-bold gap-2" style={{ backgroundColor: '#25D366' }} onClick={handleCheckout}>
                  <MessageCircle className="w-5 h-5" />
                  Enviar Pedido via WhatsApp
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
