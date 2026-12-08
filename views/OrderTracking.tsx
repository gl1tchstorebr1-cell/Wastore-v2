import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  MapPin,
  MessageCircle,
  Package,
  ShoppingBag,
  Star,
  Store,
  Truck,
  User,
  XCircle,
} from 'lucide-react';
import type { PublicStoreResolutionResult } from '@shared';
import {
  buildOrderTrackingUrl,
  buildWhatsAppOrderMessage,
  buildWhatsAppSendUrl,
  formatCurrencyBrl,
} from '@rules';
import { sanitizeStoreLogoUrl, useAppContext } from '../store';
import { OrderStatus } from '../types';
import { frontendBrandingService } from '../src/services/branding/brandingService';
import {
  applyDocumentScrollbarColor,
  applyStoreVisualIdentityToDocument,
} from '../src/lib/applyStoreBranding';
import { InstallAppButton, PushNotificationPermission } from '../components/pwa';

interface StepDefinition {
  key: OrderStatus;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}

function getTimelineSteps(method: 'delivery' | 'pickup'): StepDefinition[] {
  return [
    {
      key: OrderStatus.NOVO,
      label: 'Pedido recebido',
      description: 'Aguardando confirmação da loja pelo WhatsApp.',
      icon: Clock,
    },
    {
      key: OrderStatus.EM_PREPARACAO,
      label: 'Em preparação',
      description: 'Seus itens estão sendo separados e conferidos.',
      icon: Package,
    },
    {
      key: OrderStatus.SAIU_ENTREGA,
      label: method === 'pickup' ? 'Pronto para retirada' : 'Saiu para entrega',
      description:
        method === 'pickup'
          ? 'Seu pedido já está disponível para retirada na loja.'
          : 'Pedido a caminho do endereço informado.',
      icon: method === 'pickup' ? Store : Truck,
    },
    {
      key: OrderStatus.CONCLUIDO,
      label: 'Pedido concluído',
      description: 'Pedido finalizado e entregue com sucesso.',
      icon: CheckCircle2,
    },
  ];
}

export const OrderTracking: React.FC = () => {
  const { slug: routeSlug, id } = useParams<{ slug?: string; id: string }>();
  const { orders, settings, addReview, getProductRating } = useAppContext();

  const order = useMemo(() => {
    if (!id) return undefined;
    const normalizedId = decodeURIComponent(id).trim();
    return orders.find((o) => o.id === normalizedId);
  }, [orders, id]);

  const effectiveSlug = routeSlug || order?.storeSlug || '';
  const [storeResolution, setStoreResolution] = useState<PublicStoreResolutionResult | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const [reviewProduct, setReviewProduct] = useState<string | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewedIds, setReviewedIds] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    if (!effectiveSlug) return;
    let active = true;
    frontendBrandingService
      .resolvePublicStoreBySlug(effectiveSlug)
      .then((res) => {
        if (active) setStoreResolution(res);
      })
      .catch(() => {
        // Fallback silencioso para os metadados salvos no próprio pedido
      });
    return () => {
      active = false;
    };
  }, [effectiveSlug]);

  useEffect(() => {
    if (!storeResolution?.identity) return;
    return applyStoreVisualIdentityToDocument(storeResolution.identity);
  }, [storeResolution]);

  const storeIdentity = useMemo(() => {
    const resolved = storeResolution?.identity;
    return {
      name: resolved?.commercialName || resolved?.storeName || order?.storeName || settings.name || 'ZapStore',
      logoUrl: sanitizeStoreLogoUrl(
        resolved ? resolved.logoUrl : order?.storeLogoUrl || settings.logoUrl
      ),
      primaryColor: resolved?.primaryColor || order?.storePrimaryColor || settings.primaryColor || '#1D4ED8',
      whatsapp: resolved?.publicContact.whatsapp || order?.storeWhatsapp || settings.whatsapp || '',
      slug: resolved?.slug || effectiveSlug,
    };
  }, [storeResolution, order, settings, effectiveSlug]);

  useEffect(() => {
    return applyDocumentScrollbarColor(storeIdentity.primaryColor);
  }, [storeIdentity.primaryColor]);

  const backToStoreHref = storeIdentity.slug ? `/loja/${storeIdentity.slug}` : '/admin/login';
  const backToStoreLabel = storeIdentity.slug ? 'Voltar para a loja' : 'Acessar painel';

  const steps = useMemo(
    () => getTimelineSteps(order?.method || 'delivery'),
    [order?.method]
  );

  const currentStepIdx = useMemo(() => {
    if (!order) return -1;
    return steps.findIndex((s) => s.key === order.status);
  }, [order, steps]);

  const trackingUrl = useMemo(() => {
    if (!order) return '';
    return buildOrderTrackingUrl(order.id, storeIdentity.slug || undefined);
  }, [order, storeIdentity.slug]);

  const whatsappResendUrl = useMemo(() => {
    if (!order) return '';
    const message = buildWhatsAppOrderMessage({
      orderId: order.id,
      storeName: storeIdentity.name,
      storeSlug: storeIdentity.slug || undefined,
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      method: order.method,
      address: order.address,
      deliveryDetails: order.deliveryDetails,
      items: order.items,
      subtotal: order.totalValue,
      deliveryFee: order.deliveryFee,
      discount: order.discount,
      couponCode: order.couponCode,
      total: order.finalValue ?? order.totalValue,
      paymentMethod: order.paymentMethod,
      changeFor: order.changeFor,
      trackingUrl,
    });
    return buildWhatsAppSendUrl(storeIdentity.whatsapp, message);
  }, [order, storeIdentity, trackingUrl]);

  const whatsappSupportUrl = useMemo(() => {
    if (!order) return '';
    const text = `Olá! Gostaria de falar sobre o meu pedido #${order.id} na ${storeIdentity.name}.\nLink: ${trackingUrl}`;
    return buildWhatsAppSendUrl(storeIdentity.whatsapp, text);
  }, [order, storeIdentity, trackingUrl]);

  const handleCopyTrackingLink = () => {
    if (!trackingUrl) return;
    navigator.clipboard?.writeText(trackingUrl).catch(() => undefined);
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 1800);
  };

  const submitReview = async (productId: string, productName: string) => {
    if (!order) return;
    await addReview({
      productId,
      productName,
      orderId: order.id,
      customerName: order.customerName,
      rating,
      comment: comment.trim() || undefined,
    });
    setReviewedIds((prev) => new Set(prev).add(productId));
    setReviewProduct(null);
    setComment('');
    setRating(5);
  };

  if (!order) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
        <header className="bg-white border-b border-slate-200">
          <div className="max-w-5xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-3 sm:gap-8">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center overflow-hidden shrink-0"
                style={{ backgroundColor: storeIdentity.primaryColor }}
              >
                {storeIdentity.logoUrl ? (
                  <img
                    src={storeIdentity.logoUrl}
                    alt={storeIdentity.name}
                    referrerPolicy="no-referrer"
                    className="w-5 h-5 object-contain brightness-0 invert"
                  />
                ) : (
                  <Store className="w-4 h-4 text-white" />
                )}
              </div>
              <span className="text-base font-bold tracking-tight text-slate-900 truncate">
                {storeIdentity.name}
              </span>
            </div>
            <Link
              to={backToStoreHref}
              className="text-xs sm:text-sm font-semibold text-slate-600 hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              {backToStoreLabel}
            </Link>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center p-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-8 max-w-md w-full text-center space-y-4">
            <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h1 className="text-lg font-bold text-slate-900">Pedido não encontrado</h1>
              <p className="text-sm text-slate-500 leading-relaxed">
                Não localizamos o pedido{' '}
                {id ? <span className="font-mono font-semibold text-slate-700">#{id}</span> : ''}{' '}
                neste navegador. Verifique o link recebido ou fale diretamente com a loja.
              </p>
            </div>
            <div className="pt-2 flex flex-col sm:flex-row gap-2.5 justify-center">
              <Link
                to={backToStoreHref}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                <ArrowLeft className="w-4 h-4" />
                {backToStoreLabel}
              </Link>
              {storeIdentity.whatsapp && (
                <a
                  href={buildWhatsAppSendUrl(
                    storeIdentity.whatsapp,
                    `Olá! Preciso de ajuda para acompanhar o pedido #${id || ''} na ${storeIdentity.name}.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ backgroundColor: storeIdentity.primaryColor }}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-white text-sm font-semibold hover:brightness-95 transition-all whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4" />
                  Falar no WhatsApp
                </a>
              )}
            </div>
          </div>
        </main>
      </div>
    );
  }

  const isCancelled = order.status === OrderStatus.CANCELADO;
  const isDone = order.status === OrderStatus.CONCLUIDO;
  const activeStep = currentStepIdx >= 0 ? steps[currentStepIdx] : steps[0];
  const progressPercent = isCancelled
    ? 0
    : currentStepIdx <= 0
      ? 18
      : Math.round(((currentStepIdx + 1) / steps.length) * 100);

  const orderTotal = order.finalValue ?? order.totalValue ?? 0;
  const orderSubtotal = order.totalValue ?? orderTotal;
  const orderDeliveryFee = order.deliveryFee ?? 0;
  const orderDiscount = order.discount ?? 0;

  const formattedDate = new Date(order.createdAt).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const details = order.deliveryDetails;
  const streetLine = [details?.street, details?.number].filter(Boolean).join(', ');
  const cityLine = [details?.city, details?.state].filter(Boolean).join(' - ');

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
      {/* Top Bar clean — 3 zonas equilibradas */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-3 sm:gap-6">
          <Link
            to={backToStoreHref}
            className="flex items-center gap-2 sm:gap-2.5 min-w-0"
          >
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center overflow-hidden shrink-0"
              style={{ backgroundColor: storeIdentity.primaryColor }}
            >
              {storeIdentity.logoUrl ? (
                <img
                  src={storeIdentity.logoUrl}
                  alt={storeIdentity.name}
                  referrerPolicy="no-referrer"
                  className="w-5 h-5 object-contain brightness-0 invert"
                />
              ) : (
                <Store className="w-4 h-4 text-white" />
              )}
            </div>
            <span className="text-sm sm:text-base font-bold tracking-tight text-slate-900 truncate">
              {storeIdentity.name}
            </span>
          </Link>

          <nav className="hidden sm:flex items-center gap-6 text-sm font-medium text-slate-600">
            <Link
              to={backToStoreHref}
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              {backToStoreLabel}
            </Link>
            <button
              type="button"
              onClick={handleCopyTrackingLink}
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              {copiedLink ? 'Link copiado' : 'Copiar link'}
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <InstallAppButton variant="compact" label="Instalar" />
            <a
              href={whatsappSupportUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{ backgroundColor: storeIdentity.primaryColor }}
              className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 min-h-[40px] rounded-xl text-xs font-semibold text-white hover:brightness-95 transition-all whitespace-nowrap shrink-0"
            >
              <MessageCircle className="w-3.5 h-3.5 shrink-0" />
              <span>
                <span className="hidden xs:inline">Falar no </span>WhatsApp
              </span>
            </a>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
        {/* Cabeçalho do pedido — Zero-pill metadata + título de status explícito */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 font-medium">
            <span className="font-mono font-semibold text-slate-800">Pedido #{order.id}</span>
            <span aria-hidden="true">·</span>
            <span>{formattedDate}</span>
            <span aria-hidden="true">·</span>
            <span>{order.method === 'delivery' ? 'Entrega no endereço' : 'Retirada na loja'}</span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
                {isCancelled ? 'Pedido cancelado' : activeStep.label}
              </h1>
              <p className="text-sm text-slate-600 max-w-2xl">
                {isCancelled
                  ? 'Este pedido foi cancelado. Caso tenha dúvidas ou queira refazer a compra, fale com a loja pelo WhatsApp.'
                  : activeStep.description}
              </p>
            </div>

            <button
              type="button"
              onClick={handleCopyTrackingLink}
              className="inline-flex items-center justify-center gap-2 px-4 min-h-[42px] rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              {copiedLink ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedLink ? 'Link copiado!' : 'Copiar link do pedido'}</span>
            </button>
          </div>
        </section>

        {/* Grid principal equilibrado (2 colunas no desktop) */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_0.95fr] gap-5 sm:gap-6 lg:gap-8 items-start">
          {/* Coluna Esquerda: Linha do tempo + Itens + Avaliações */}
          <div className="space-y-5 sm:space-y-6">
            {/* Progresso e Etapas */}
            <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-5 sm:space-y-6">
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-base font-bold text-slate-900">Acompanhamento</h2>
                <span className="text-xs font-semibold text-slate-500 tabular-nums">
                  {isCancelled
                    ? 'Cancelado'
                    : `Etapa ${Math.max(1, currentStepIdx + 1)} de ${steps.length}`}
                </span>
              </div>

              {isCancelled ? (
                <div className="rounded-xl bg-red-50 border border-red-200 p-5 flex items-start gap-3">
                  <XCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-red-900">Este pedido foi cancelado</p>
                    <p className="text-xs text-red-700 leading-relaxed">
                      Entre em contato com {storeIdentity.name} pelo WhatsApp se precisar de ajuda
                      ou desejar fazer um novo pedido.
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  {/* Barra de progresso limpa */}
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${progressPercent}%`,
                        backgroundColor: storeIdentity.primaryColor,
                      }}
                    />
                  </div>

                  {/* Lista vertical de etapas com divisores limpos */}
                  <ol className="space-y-5">
                    {steps.map((step, idx) => {
                      const isCompleted = idx < currentStepIdx || isDone;
                      const isCurrent = idx === currentStepIdx && !isDone;
                      const isReached = isCompleted || isCurrent;
                      const StepIcon = step.icon;

                      return (
                        <li key={step.key} className="flex items-start gap-4">
                          <div className="flex flex-col items-center shrink-0">
                            <div
                              className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                                isReached
                                  ? 'text-white'
                                  : 'bg-slate-100 text-slate-400 border border-slate-200'
                              }`}
                              style={
                                isReached
                                  ? { backgroundColor: storeIdentity.primaryColor }
                                  : undefined
                              }
                            >
                              {isCompleted ? (
                                <Check className="w-4 h-4" />
                              ) : (
                                <StepIcon className="w-4 h-4" />
                              )}
                            </div>
                          </div>

                          <div className="flex-1 min-w-0 pt-0.5">
                            <div className="flex items-center justify-between gap-2">
                              <p
                                className={`text-sm font-semibold ${
                                  isReached ? 'text-slate-900' : 'text-slate-400'
                                }`}
                              >
                                {step.label}
                              </p>
                              <span
                                className={`text-xs font-medium whitespace-nowrap ${
                                  isCurrent
                                    ? 'text-slate-900 font-semibold'
                                    : isCompleted
                                      ? 'text-emerald-700'
                                      : 'text-slate-400'
                                }`}
                              >
                                {isCurrent
                                  ? 'Etapa atual'
                                  : isCompleted
                                    ? 'Concluída'
                                    : 'Aguardando'}
                              </span>
                            </div>
                            <p
                              className={`text-xs mt-0.5 leading-relaxed ${
                                isReached ? 'text-slate-600' : 'text-slate-400'
                              }`}
                            >
                              {step.description}
                            </p>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </>
              )}
            </section>

            {/* Itens do Pedido */}
            <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">
                  {order.items.length === 1 ? 'Item do pedido' : 'Itens do pedido'}
                </h2>
                <span className="text-xs text-slate-500 tabular-nums">
                  {order.items.reduce((acc, item) => acc + item.quantity, 0)}{' '}
                  {order.items.reduce((acc, item) => acc + item.quantity, 0) === 1
                    ? 'unidade'
                    : 'unidades'}
                </span>
              </div>

              <div className="divide-y divide-slate-100">
                {order.items.map((item, idx) => {
                  const unitPrice = item.finalPrice ?? item.price ?? 0;
                  const itemSubtotal = unitPrice * item.quantity;

                  return (
                    <div key={`${item.id || item.name}-${idx}`} className="py-4 first:pt-1 last:pb-1 flex items-start gap-4">
                      <div className="w-16 h-16 rounded-xl bg-slate-50 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                        {item.imageUrl ? (
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <ShoppingBag className="w-5 h-5 text-slate-400" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0 space-y-1">
                        <p className="text-sm font-semibold text-slate-900 leading-snug">
                          {item.quantity}x {item.name}
                        </p>

                        {item.chosenModifiers && item.chosenModifiers.length > 0 && (
                          <div className="space-y-0.5">
                            {item.chosenModifiers.map((mod, mIdx) => (
                              <p
                                key={`${mod.groupName}-${mod.optionName}-${mIdx}`}
                                className="text-xs text-slate-500 flex items-center gap-1.5"
                              >
                                {mod.colorHex && (
                                  <span
                                    className="w-3 h-3 rounded-full border border-slate-300 shrink-0 inline-block"
                                    style={{ backgroundColor: mod.colorHex }}
                                  />
                                )}
                                <span>
                                  {mod.groupName}:{' '}
                                  <span className="font-medium text-slate-700">
                                    {mod.optionName}
                                  </span>
                                </span>
                              </p>
                            ))}
                          </div>
                        )}

                        {item.observations && (
                          <p className="text-xs text-slate-500">Obs.: {item.observations}</p>
                        )}
                      </div>

                      <div className="text-right shrink-0 tabular-nums">
                        <p className="text-sm font-bold text-slate-900">
                          {formatCurrencyBrl(itemSubtotal)}
                        </p>
                        {item.quantity > 1 && (
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            {formatCurrencyBrl(unitPrice)} un.
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Avaliações pós-entrega */}
            {isDone && (
              <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Avalie sua compra</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Conte como foi sua experiência com os produtos recebidos.
                  </p>
                </div>

                <div className="divide-y divide-slate-100">
                  {order.items.map((item, idx) => {
                    const productId = item.id || item.productId || `item-${idx}`;
                    const productName = item.name;
                    const alreadyReviewed = reviewedIds.has(productId);

                    if (alreadyReviewed) {
                      return (
                        <div
                          key={productId}
                          className="py-3 flex items-center justify-between text-xs text-emerald-700 font-semibold"
                        >
                          <span className="text-slate-700 font-medium">{productName}</span>
                          <span className="inline-flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" />
                            Avaliação enviada
                          </span>
                        </div>
                      );
                    }

                    if (reviewProduct === productId) {
                      return (
                        <div key={productId} className="py-4 space-y-3">
                          <p className="text-sm font-semibold text-slate-900">{productName}</p>
                          <div className="flex gap-1">
                            {[1, 2, 3, 4, 5].map((n) => (
                              <button
                                key={n}
                                type="button"
                                onClick={() => setRating(n)}
                                aria-label={`Nota ${n}`}
                                className="p-2"
                              >
                                <Star
                                  className={`w-6 h-6 ${
                                    n <= rating
                                      ? 'fill-amber-400 text-amber-400'
                                      : 'text-slate-300'
                                  }`}
                                />
                              </button>
                            ))}
                          </div>
                          <textarea
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                            placeholder="Deixe um comentário sobre o produto (opcional)"
                            className="w-full border border-slate-200 rounded-xl p-3 text-base sm:text-sm outline-none focus:border-slate-500"
                            rows={2}
                          />
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void submitReview(productId, productName)}
                              style={{ backgroundColor: storeIdentity.primaryColor }}
                              className="px-4 min-h-[42px] rounded-xl text-white text-xs font-semibold hover:brightness-95 transition-all"
                            >
                              Enviar avaliação
                            </button>
                            <button
                              type="button"
                              onClick={() => setReviewProduct(null)}
                              className="px-3 min-h-[42px] text-xs font-medium text-slate-600 hover:text-slate-900"
                            >
                              Cancelar
                            </button>
                          </div>
                        </div>
                      );
                    }

                    const { avg, count } = getProductRating(productId);
                    return (
                      <div
                        key={productId}
                        className="py-3 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 truncate">
                            {productName}
                          </p>
                          {count > 0 && (
                            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                              Média {avg.toFixed(1)} · {count}{' '}
                              {count === 1 ? 'avaliação' : 'avaliações'}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setReviewProduct(productId)}
                          className="px-3.5 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                        >
                          Avaliar
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {order.pointsEarned !== undefined && order.pointsEarned > 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl px-5 py-4 text-sm text-amber-900">
                Você acumulou <strong className="tabular-nums">{order.pointsEarned} pontos</strong>{' '}
                de fidelidade neste pedido.
              </div>
            )}
          </div>

          {/* Coluna Direita (sticky): Dados do Cliente, Entrega, Pagamento e Totais */}
          <aside className="lg:sticky lg:top-24 bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-5">
            <h2 className="text-base font-bold text-slate-900">Resumo do pedido</h2>

            {/* Cliente */}
            <div className="space-y-1.5 text-sm">
              <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-slate-400" />
                Cliente
              </p>
              <p className="font-semibold text-slate-900">{order.customerName}</p>
              {order.customerPhone && (
                <p className="text-xs text-slate-600 tabular-nums">{order.customerPhone}</p>
              )}
            </div>

            {/* Entrega / Retirada */}
            <div className="pt-4 border-t border-slate-100 space-y-1.5 text-sm">
              <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                {order.method === 'delivery' ? 'Entrega' : 'Retirada'}
              </p>
              <p className="font-semibold text-slate-900">
                {order.method === 'delivery' ? 'Entrega no endereço' : 'Retirada na loja'}
              </p>
              {order.method === 'delivery' && (
                <div className="text-xs text-slate-600 space-y-0.5 leading-relaxed">
                  {streetLine ? (
                    <>
                      <p>{streetLine}</p>
                      {details?.complement && <p>Complemento: {details.complement}</p>}
                      {details?.neighborhood && <p>Bairro: {details.neighborhood}</p>}
                      {cityLine && <p>{cityLine}</p>}
                      {details?.zipCode && <p className="tabular-nums">CEP: {details.zipCode}</p>}
                      {details?.landmark && <p>Ref.: {details.landmark}</p>}
                    </>
                  ) : (
                    order.address && <p>{order.address}</p>
                  )}
                </div>
              )}
            </div>

            {/* Pagamento */}
            <div className="pt-4 border-t border-slate-100 space-y-1.5 text-sm">
              <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                <CreditCard className="w-3.5 h-3.5 text-slate-400" />
                Pagamento
              </p>
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-900">{order.paymentMethod}</span>
                <span
                  className={`text-xs font-semibold ${
                    order.paymentStatus === 'paid' ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {order.paymentStatus === 'paid' ? 'Confirmado' : 'A combinar / Pendente'}
                </span>
              </div>
              {order.paymentMethod === 'Dinheiro' && order.changeFor && (
                <p className="text-xs text-slate-600">Troco para: {order.changeFor}</p>
              )}
            </div>

            {/* Totais */}
            <div className="pt-4 border-t border-slate-100 space-y-2 text-xs tabular-nums">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>{formatCurrencyBrl(orderSubtotal)}</span>
              </div>
              {order.method === 'delivery' && (
                <div className="flex justify-between text-slate-600">
                  <span>Frete</span>
                  <span>
                    {orderDeliveryFee === 0 ? 'Grátis' : formatCurrencyBrl(orderDeliveryFee)}
                  </span>
                </div>
              )}
              {orderDiscount > 0 && (
                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span>Desconto{order.couponCode ? ` (${order.couponCode})` : ''}</span>
                  <span>-{formatCurrencyBrl(orderDiscount)}</span>
                </div>
              )}
              <div className="pt-2.5 border-t border-slate-200 flex justify-between items-baseline">
                <span className="text-sm font-bold text-slate-900">Total</span>
                <span className="text-lg font-extrabold text-slate-950">
                  {formatCurrencyBrl(orderTotal)}
                </span>
              </div>
            </div>

            {/* Notificações Push do pedido */}
            {effectiveSlug && !isCancelled && !isDone && (
              <div className="pt-3 border-t border-slate-100">
                <PushNotificationPermission
                  mode="customer"
                  storeSlug={effectiveSlug}
                  orderId={order.id}
                  compact
                />
              </div>
            )}

            {/* Ações */}
            <div className="pt-2 space-y-2.5">
              <a
                href={whatsappResendUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{ backgroundColor: storeIdentity.primaryColor }}
                className="w-full h-11 rounded-xl text-white text-xs font-bold flex items-center justify-center gap-2 hover:brightness-95 transition-all"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Enviar pedido no WhatsApp</span>
              </a>

              <Link
                to={backToStoreHref}
                className="w-full h-10 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-1.5 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{backToStoreLabel}</span>
              </Link>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
};
