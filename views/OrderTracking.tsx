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
import { Order, OrderStatus } from '../types';
import { frontendBrandingService } from '../src/services/branding/brandingService';
import { frontendCommerceService } from '../src/services/commerce/commerceService';
import { localBuilderStorage } from '../src/services/builder/builderService';
import { webEnv } from '../src/config/env';
import {
  applyDocumentScrollbarColor,
  applyStoreVisualIdentityToDocument,
  ensureAllowedStoreFontLoaded,
} from '../src/lib/applyStoreBranding';
import { InstallAppButton, PushNotificationPermission } from '../components/pwa';

function isHexDark(hex?: string | null): boolean {
  if (!hex || typeof hex !== 'string') return false;
  const cleaned = hex.trim().replace('#', '');
  const full =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((c) => c + c)
          .join('')
      : cleaned;
  if (full.length !== 6) return false;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return false;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.45;
}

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

  const [remoteOrder, setRemoteOrder] = useState<Order | null>(null);

  const localOrder = useMemo(() => {
    if (!id) return undefined;
    const normalizedId = decodeURIComponent(id).trim();
    return orders.find((o) => o.id === normalizedId);
  }, [orders, id]);

  useEffect(() => {
    if (!id) return;
    const normalizedId = decodeURIComponent(id).trim();
    let active = true;

    const loadOrder = () => {
      frontendCommerceService
        .getPublicOrderByCode(normalizedId)
        .then((fetched) => {
          if (active && fetched) {
            setRemoteOrder(fetched);
          }
        })
        .catch(() => {
          // Mantém fallback local silenciosamente
        });
    };

    loadOrder();
    const poll = window.setInterval(loadOrder, 15000);
    return () => {
      active = false;
      window.clearInterval(poll);
    };
  }, [id]);

  const order = remoteOrder ?? localOrder;

  const effectiveSlug = routeSlug || order?.storeSlug || '';
  const [storeResolution, setStoreResolution] = useState<PublicStoreResolutionResult | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const [reviewProduct, setReviewProduct] = useState<string | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewedIds, setReviewedIds] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    let active = true;
    frontendBrandingService
      .resolvePublicStoreCurrent()
      .then((res) => {
        if (active) setStoreResolution(res);
      })
      .catch(() => {
        // Fallback silencioso para os metadados salvos no próprio pedido
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!storeResolution?.identity) return;
    return applyStoreVisualIdentityToDocument(storeResolution.identity);
  }, [storeResolution]);

  const storeIdentity = useMemo(() => {
    const resolved = storeResolution?.identity;
    return {
      name:
        resolved?.commercialName ||
        resolved?.storeName ||
        order?.storeName ||
        webEnv.storeName ||
        settings.name ||
        webEnv.appBrandName ||
        'Nossa Loja',
      logoUrl: sanitizeStoreLogoUrl(
        resolved ? resolved.logoUrl : order?.storeLogoUrl || settings.logoUrl
      ),
      primaryColor: resolved?.primaryColor || order?.storePrimaryColor || settings.primaryColor || '#1D4ED8',
      whatsapp: resolved?.publicContact.whatsapp || order?.storeWhatsapp || settings.whatsapp || '',
      slug: resolved?.slug || effectiveSlug,
    };
  }, [storeResolution, order, settings, effectiveSlug]);

  const activeBuilderTokens = useMemo(() => {
    if (storeResolution?.publishedBuilderConfig?.tokens) {
      return storeResolution.publishedBuilderConfig.tokens;
    }
    const localDoc = localBuilderStorage.getPublishedDocument();
    return localDoc?.tokens || null;
  }, [storeResolution]);

  const trackingTheme = useMemo(() => {
    const bg =
      activeBuilderTokens?.colors.background ||
      storeResolution?.identity?.backgroundColor ||
      '#F8FAFC';
    const isDark = isHexDark(bg);
    const rawSurface = activeBuilderTokens?.colors.surface || (isDark ? '#141414' : '#FFFFFF');
    const cardBg =
      rawSurface.toLowerCase() === bg.toLowerCase()
        ? isDark
          ? '#141414'
          : '#FFFFFF'
        : rawSurface;
    const primary = activeBuilderTokens?.colors.primary || storeIdentity.primaryColor;
    const headingFont =
      activeBuilderTokens?.typography.headingFont ||
      storeResolution?.identity?.fontFamily ||
      'Inter';
    const bodyFont =
      activeBuilderTokens?.typography.bodyFont ||
      storeResolution?.identity?.fontFamily ||
      'Inter';
    const buttonFont = activeBuilderTokens?.typography.buttonFont || bodyFont;
    return {
      isDark,
      bg,
      cardBg,
      inputBg: isDark ? bg : '#FFFFFF',
      mutedBg: isDark ? 'rgba(255,255,255,0.06)' : '#F1F5F9',
      textPrimary:
        activeBuilderTokens?.colors.textPrimary ||
        storeResolution?.identity?.textColor ||
        (isDark ? '#F2F2F2' : '#0F172A'),
      textSecondary:
        activeBuilderTokens?.colors.textSecondary || (isDark ? '#9B9B9B' : '#64748B'),
      border: activeBuilderTokens?.colors.border || (isDark ? 'rgba(255,255,255,0.14)' : '#E2E8F0'),
      primary,
      buttonText: activeBuilderTokens?.buttons.textColor || '#FFFFFF',
      success: activeBuilderTokens?.colors.success || '#059669',
      headingFont,
      bodyFont,
      buttonFont,
      headingFontFamily: `'${headingFont}', sans-serif`,
      bodyFontFamily: `'${bodyFont}', sans-serif`,
      buttonFontFamily: `'${buttonFont}', sans-serif`,
      btnRadius: `${activeBuilderTokens?.buttons.radius ?? 12}px`,
      cardRadius: `${Math.max(12, activeBuilderTokens?.layout.cardRadius ?? 16)}px`,
      isIzakaya: activeBuilderTokens?.layout.headerVariant === 'izakaya',
    };
  }, [activeBuilderTokens, storeResolution, storeIdentity.primaryColor]);

  useEffect(() => {
    ensureAllowedStoreFontLoaded(trackingTheme.headingFont);
    ensureAllowedStoreFontLoaded(trackingTheme.bodyFont);
    ensureAllowedStoreFontLoaded(trackingTheme.buttonFont);
  }, [trackingTheme.headingFont, trackingTheme.bodyFont, trackingTheme.buttonFont]);

  useEffect(() => {
    return applyDocumentScrollbarColor({
      backgroundColor: trackingTheme.bg,
      isDark: trackingTheme.isDark,
    });
  }, [trackingTheme.bg, trackingTheme.isDark]);

  const backToStoreHref = '/';
  const backToStoreLabel = 'Voltar para a loja';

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
      <div
        style={{
          backgroundColor: trackingTheme.bg,
          color: trackingTheme.textPrimary,
          fontFamily: trackingTheme.bodyFontFamily,
        }}
        className="min-h-screen flex flex-col"
      >
        <header
          style={{
            backgroundColor: trackingTheme.cardBg,
            borderColor: trackingTheme.border,
          }}
          className="border-b"
        >
          <div className="max-w-5xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-3 sm:gap-8">
            <div className="flex items-center gap-2.5 min-w-0">
              {storeIdentity.logoUrl ? (
                <img
                  src={storeIdentity.logoUrl}
                  alt={storeIdentity.name}
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 object-contain shrink-0"
                />
              ) : (
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center overflow-hidden shrink-0"
                  style={{
                    backgroundColor: trackingTheme.primary,
                    color: trackingTheme.buttonText,
                  }}
                >
                  <Store className="w-4 h-4" />
                </div>
              )}
              <span
                style={{
                  fontFamily: trackingTheme.headingFontFamily,
                  color: trackingTheme.textPrimary,
                }}
                className={`text-base font-bold truncate ${
                  trackingTheme.isIzakaya ? 'uppercase tracking-[0.2em] font-normal' : 'tracking-tight'
                }`}
              >
                {storeIdentity.name}
              </span>
            </div>
            <Link
              to={backToStoreHref}
              style={{ color: trackingTheme.textSecondary, fontFamily: trackingTheme.buttonFontFamily }}
              className="text-xs sm:text-sm font-semibold hover:opacity-80 transition-opacity whitespace-nowrap shrink-0"
            >
              {backToStoreLabel}
            </Link>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center p-6">
          <div
            style={{
              backgroundColor: trackingTheme.cardBg,
              borderColor: trackingTheme.border,
              borderRadius: trackingTheme.cardRadius,
            }}
            className="border p-8 max-w-md w-full text-center space-y-4"
          >
            <div
              style={{
                backgroundColor: trackingTheme.isDark ? 'rgba(245, 158, 11, 0.14)' : '#FFFBEB',
                color: trackingTheme.isDark ? '#FBBF24' : '#D97706',
              }}
              className="w-12 h-12 rounded-xl flex items-center justify-center mx-auto"
            >
              <AlertCircle className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h1
                style={{
                  fontFamily: trackingTheme.headingFontFamily,
                  color: trackingTheme.textPrimary,
                }}
                className="text-lg font-bold"
              >
                Pedido não encontrado
              </h1>
              <p style={{ color: trackingTheme.textSecondary }} className="text-sm leading-relaxed">
                Não localizamos o pedido{' '}
                {id ? (
                  <span
                    style={{ color: trackingTheme.textPrimary }}
                    className="font-mono font-semibold"
                  >
                    #{id}
                  </span>
                ) : (
                  ''
                )}{' '}
                neste navegador. Verifique o link recebido ou fale diretamente com a loja.
              </p>
            </div>
            <div className="pt-2 flex flex-col sm:flex-row gap-2.5 justify-center">
              <Link
                to={backToStoreHref}
                style={{
                  backgroundColor: trackingTheme.isDark ? 'rgba(255,255,255,0.08)' : '#0F172A',
                  borderColor: trackingTheme.border,
                  color: trackingTheme.isDark ? trackingTheme.textPrimary : '#FFFFFF',
                  borderRadius: trackingTheme.btnRadius,
                  fontFamily: trackingTheme.buttonFontFamily,
                }}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 border text-sm font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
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
                  style={{
                    backgroundColor: trackingTheme.primary,
                    color: trackingTheme.buttonText,
                    borderRadius: trackingTheme.btnRadius,
                    fontFamily: trackingTheme.buttonFontFamily,
                  }}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold hover:brightness-95 transition-all whitespace-nowrap"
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
    <div
      style={{
        backgroundColor: trackingTheme.bg,
        color: trackingTheme.textPrimary,
        fontFamily: trackingTheme.bodyFontFamily,
      }}
      className="min-h-screen flex flex-col"
    >
      {/* Top Bar clean — 3 zonas equilibradas */}
      <header
        style={{
          backgroundColor: trackingTheme.cardBg,
          borderColor: trackingTheme.border,
        }}
        className="sticky top-0 z-30 backdrop-blur border-b"
      >
        <div className="max-w-5xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-3 sm:gap-6">
          <Link
            to={backToStoreHref}
            className="flex items-center gap-2 sm:gap-2.5 min-w-0"
          >
            {storeIdentity.logoUrl ? (
              <img
                src={storeIdentity.logoUrl}
                alt={storeIdentity.name}
                referrerPolicy="no-referrer"
                className="w-8 h-8 object-contain shrink-0"
              />
            ) : (
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center overflow-hidden shrink-0"
                style={{
                  backgroundColor: trackingTheme.primary,
                  color: trackingTheme.buttonText,
                }}
              >
                <Store className="w-4 h-4" />
              </div>
            )}
            <span
              style={{
                fontFamily: trackingTheme.headingFontFamily,
                color: trackingTheme.textPrimary,
              }}
              className={`text-sm sm:text-base truncate ${
                trackingTheme.isIzakaya
                  ? 'uppercase tracking-[0.2em] font-normal'
                  : 'font-bold tracking-tight'
              }`}
            >
              {storeIdentity.name}
            </span>
          </Link>

          <nav
            style={{ color: trackingTheme.textSecondary }}
            className="hidden sm:flex items-center gap-6 text-sm font-medium"
          >
            <Link
              to={backToStoreHref}
              className="hover:opacity-80 transition-opacity whitespace-nowrap shrink-0"
            >
              {backToStoreLabel}
            </Link>
            <button
              type="button"
              onClick={handleCopyTrackingLink}
              className="hover:opacity-80 transition-opacity whitespace-nowrap shrink-0"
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
              style={{
                backgroundColor: trackingTheme.primary,
                color: trackingTheme.buttonText,
                borderRadius: trackingTheme.btnRadius,
                fontFamily: trackingTheme.buttonFontFamily,
              }}
              className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 min-h-[40px] text-xs font-semibold hover:brightness-95 transition-all whitespace-nowrap shrink-0"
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
        {/* Cabeçalho do pedido */}
        <section className="space-y-3">
          <div
            style={{ color: trackingTheme.textSecondary }}
            className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium"
          >
            <span
              style={{ color: trackingTheme.textPrimary }}
              className="font-mono font-semibold"
            >
              Pedido #{order.id}
            </span>
            <span aria-hidden="true">·</span>
            <span>{formattedDate}</span>
            <span aria-hidden="true">·</span>
            <span>{order.method === 'delivery' ? 'Entrega no endereço' : 'Retirada na loja'}</span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1">
              <h1
                style={{
                  fontFamily: trackingTheme.headingFontFamily,
                  color: trackingTheme.textPrimary,
                }}
                className="text-2xl sm:text-3xl font-bold tracking-tight"
              >
                {isCancelled ? 'Pedido cancelado' : activeStep.label}
              </h1>
              <p
                style={{ color: trackingTheme.textSecondary }}
                className="text-sm max-w-2xl"
              >
                {isCancelled
                  ? 'Este pedido foi cancelado. Caso tenha dúvidas ou queira refazer a compra, fale com a loja pelo WhatsApp.'
                  : activeStep.description}
              </p>
            </div>

            <button
              type="button"
              onClick={handleCopyTrackingLink}
              style={{
                backgroundColor: trackingTheme.cardBg,
                borderColor: trackingTheme.border,
                color: trackingTheme.textPrimary,
                borderRadius: trackingTheme.btnRadius,
                fontFamily: trackingTheme.buttonFontFamily,
              }}
              className="inline-flex items-center justify-center gap-2 px-4 min-h-[42px] border text-xs font-semibold hover:opacity-85 transition-opacity whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              {copiedLink ? (
                <Check className="w-3.5 h-3.5" style={{ color: trackingTheme.success }} />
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
            <section
              style={{
                backgroundColor: trackingTheme.cardBg,
                borderColor: trackingTheme.border,
                borderRadius: trackingTheme.cardRadius,
              }}
              className="border p-4 sm:p-6 space-y-5 sm:space-y-6"
            >
              <div className="flex items-center justify-between gap-4">
                <h2
                  style={{
                    fontFamily: trackingTheme.headingFontFamily,
                    color: trackingTheme.textPrimary,
                  }}
                  className="text-base font-bold"
                >
                  Acompanhamento
                </h2>
                <span
                  style={{ color: trackingTheme.textSecondary }}
                  className="text-xs font-semibold tabular-nums"
                >
                  {isCancelled
                    ? 'Cancelado'
                    : `Etapa ${Math.max(1, currentStepIdx + 1)} de ${steps.length}`}
                </span>
              </div>

              {isCancelled ? (
                <div
                  style={{
                    backgroundColor: trackingTheme.isDark ? 'rgba(239, 68, 68, 0.14)' : '#FEF2F2',
                    borderColor: trackingTheme.isDark ? 'rgba(239, 68, 68, 0.35)' : '#FECACA',
                    color: trackingTheme.isDark ? '#FCA5A5' : '#B91C1C',
                  }}
                  className="rounded-xl border p-5 flex items-start gap-3"
                >
                  <XCircle className="w-5 h-5 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="text-sm font-bold">Este pedido foi cancelado</p>
                    <p className="text-xs leading-relaxed opacity-90">
                      Entre em contato com {storeIdentity.name} pelo WhatsApp se precisar de ajuda
                      ou desejar fazer um novo pedido.
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  {/* Barra de progresso limpa */}
                  <div
                    style={{ backgroundColor: trackingTheme.mutedBg }}
                    className="w-full h-1.5 rounded-full overflow-hidden"
                  >
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${progressPercent}%`,
                        backgroundColor: trackingTheme.primary,
                      }}
                    />
                  </div>

                  {/* Lista vertical de etapas */}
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
                              className="w-9 h-9 rounded-full flex items-center justify-center transition-colors border"
                              style={
                                isReached
                                  ? {
                                      backgroundColor: trackingTheme.primary,
                                      borderColor: trackingTheme.primary,
                                      color: trackingTheme.buttonText,
                                    }
                                  : {
                                      backgroundColor: trackingTheme.mutedBg,
                                      borderColor: trackingTheme.border,
                                      color: trackingTheme.textSecondary,
                                    }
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
                                style={{
                                  color: isReached
                                    ? trackingTheme.textPrimary
                                    : trackingTheme.textSecondary,
                                }}
                                className={`text-sm font-semibold ${!isReached ? 'opacity-65' : ''}`}
                              >
                                {step.label}
                              </p>
                              <span
                                style={{
                                  color: isCurrent
                                    ? trackingTheme.textPrimary
                                    : isCompleted
                                      ? trackingTheme.success
                                      : trackingTheme.textSecondary,
                                }}
                                className={`text-xs font-medium whitespace-nowrap ${
                                  isCurrent ? 'font-semibold' : !isCompleted ? 'opacity-65' : ''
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
                              style={{ color: trackingTheme.textSecondary }}
                              className={`text-xs mt-0.5 leading-relaxed ${
                                !isReached ? 'opacity-60' : ''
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
            <section
              style={{
                backgroundColor: trackingTheme.cardBg,
                borderColor: trackingTheme.border,
                borderRadius: trackingTheme.cardRadius,
              }}
              className="border p-4 sm:p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2
                  style={{
                    fontFamily: trackingTheme.headingFontFamily,
                    color: trackingTheme.textPrimary,
                  }}
                  className="text-base font-bold"
                >
                  {order.items.length === 1 ? 'Item do pedido' : 'Itens do pedido'}
                </h2>
                <span
                  style={{ color: trackingTheme.textSecondary }}
                  className="text-xs tabular-nums"
                >
                  {order.items.reduce((acc, item) => acc + item.quantity, 0)}{' '}
                  {order.items.reduce((acc, item) => acc + item.quantity, 0) === 1
                    ? 'unidade'
                    : 'unidades'}
                </span>
              </div>

              <div className="divide-y" style={{ borderColor: trackingTheme.border }}>
                {order.items.map((item, idx) => {
                  const unitPrice = item.finalPrice ?? item.price ?? 0;
                  const itemSubtotal = unitPrice * item.quantity;

                  return (
                    <div
                      key={`${item.id || item.name}-${idx}`}
                      style={{ borderColor: trackingTheme.border }}
                      className="py-4 first:pt-1 last:pb-1 flex items-start gap-4"
                    >
                      <div
                        style={{
                          backgroundColor: trackingTheme.bg,
                          borderColor: trackingTheme.border,
                        }}
                        className="w-16 h-16 rounded-xl border overflow-hidden shrink-0 flex items-center justify-center"
                      >
                        {item.imageUrl ? (
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <ShoppingBag
                            className="w-5 h-5 opacity-50"
                            style={{ color: trackingTheme.textSecondary }}
                          />
                        )}
                      </div>

                      <div className="flex-1 min-w-0 space-y-1">
                        <p
                          style={{ color: trackingTheme.textPrimary }}
                          className="text-sm font-semibold leading-snug"
                        >
                          {item.quantity}x {item.name}
                        </p>

                        {item.chosenModifiers && item.chosenModifiers.length > 0 && (
                          <div className="space-y-0.5">
                            {item.chosenModifiers.map((mod, mIdx) => (
                              <p
                                key={`${mod.groupName}-${mod.optionName}-${mIdx}`}
                                style={{ color: trackingTheme.textSecondary }}
                                className="text-xs flex items-center gap-1.5"
                              >
                                {mod.colorHex && (
                                  <span
                                    className="w-3 h-3 rounded-full border shrink-0 inline-block"
                                    style={{
                                      backgroundColor: mod.colorHex,
                                      borderColor: trackingTheme.border,
                                    }}
                                  />
                                )}
                                <span>
                                  {mod.groupName}:{' '}
                                  <span
                                    style={{ color: trackingTheme.textPrimary }}
                                    className="font-medium"
                                  >
                                    {mod.optionName}
                                  </span>
                                </span>
                              </p>
                            ))}
                          </div>
                        )}

                        {item.observations && (
                          <p style={{ color: trackingTheme.textSecondary }} className="text-xs">
                            Obs.: {item.observations}
                          </p>
                        )}
                      </div>

                      <div className="text-right shrink-0 tabular-nums">
                        <p
                          style={{ color: trackingTheme.textPrimary }}
                          className="text-sm font-bold"
                        >
                          {formatCurrencyBrl(itemSubtotal)}
                        </p>
                        {item.quantity > 1 && (
                          <p
                            style={{ color: trackingTheme.textSecondary }}
                            className="text-[11px] mt-0.5 opacity-80"
                          >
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
              <section
                style={{
                  backgroundColor: trackingTheme.cardBg,
                  borderColor: trackingTheme.border,
                  borderRadius: trackingTheme.cardRadius,
                }}
                className="border p-6 space-y-4"
              >
                <div>
                  <h2
                    style={{
                      fontFamily: trackingTheme.headingFontFamily,
                      color: trackingTheme.textPrimary,
                    }}
                    className="text-base font-bold"
                  >
                    Avalie sua compra
                  </h2>
                  <p style={{ color: trackingTheme.textSecondary }} className="text-xs mt-0.5">
                    Conte como foi sua experiência com os produtos recebidos.
                  </p>
                </div>

                <div className="divide-y" style={{ borderColor: trackingTheme.border }}>
                  {order.items.map((item, idx) => {
                    const productId = item.id || item.productId || `item-${idx}`;
                    const productName = item.name;
                    const alreadyReviewed = reviewedIds.has(productId);

                    if (alreadyReviewed) {
                      return (
                        <div
                          key={productId}
                          style={{ borderColor: trackingTheme.border, color: trackingTheme.success }}
                          className="py-3 flex items-center justify-between text-xs font-semibold"
                        >
                          <span style={{ color: trackingTheme.textPrimary }} className="font-medium">
                            {productName}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" />
                            Avaliação enviada
                          </span>
                        </div>
                      );
                    }

                    if (reviewProduct === productId) {
                      return (
                        <div
                          key={productId}
                          style={{ borderColor: trackingTheme.border }}
                          className="py-4 space-y-3"
                        >
                          <p
                            style={{ color: trackingTheme.textPrimary }}
                            className="text-sm font-semibold"
                          >
                            {productName}
                          </p>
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
                                      : 'opacity-30'
                                  }`}
                                />
                              </button>
                            ))}
                          </div>
                          <textarea
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                            placeholder="Deixe um comentário sobre o produto (opcional)"
                            style={{
                              backgroundColor: trackingTheme.inputBg,
                              borderColor: trackingTheme.border,
                              color: trackingTheme.textPrimary,
                            }}
                            className="w-full border rounded-xl p-3 text-base sm:text-sm outline-none placeholder:opacity-50"
                            rows={2}
                          />
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void submitReview(productId, productName)}
                              style={{
                                backgroundColor: trackingTheme.primary,
                                color: trackingTheme.buttonText,
                                borderRadius: trackingTheme.btnRadius,
                                fontFamily: trackingTheme.buttonFontFamily,
                              }}
                              className="px-4 min-h-[42px] text-xs font-semibold hover:brightness-95 transition-all"
                            >
                              Enviar avaliação
                            </button>
                            <button
                              type="button"
                              onClick={() => setReviewProduct(null)}
                              style={{ color: trackingTheme.textSecondary }}
                              className="px-3 min-h-[42px] text-xs font-medium hover:opacity-80"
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
                        style={{ borderColor: trackingTheme.border }}
                        className="py-3 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p
                            style={{ color: trackingTheme.textPrimary }}
                            className="text-sm font-medium truncate"
                          >
                            {productName}
                          </p>
                          {count > 0 && (
                            <p
                              style={{ color: trackingTheme.textSecondary }}
                              className="text-xs mt-0.5 tabular-nums"
                            >
                              Média {avg.toFixed(1)} · {count}{' '}
                              {count === 1 ? 'avaliação' : 'avaliações'}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setReviewProduct(productId)}
                          style={{
                            borderColor: trackingTheme.border,
                            backgroundColor: trackingTheme.inputBg,
                            color: trackingTheme.textPrimary,
                            borderRadius: trackingTheme.btnRadius,
                          }}
                          className="px-3.5 py-2 border text-xs font-semibold hover:opacity-85 transition-opacity whitespace-nowrap shrink-0"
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
              <div
                style={{
                  backgroundColor: trackingTheme.isDark ? 'rgba(245, 158, 11, 0.14)' : '#FFFBEB',
                  borderColor: trackingTheme.isDark ? 'rgba(245, 158, 11, 0.35)' : '#FDE68A',
                  color: trackingTheme.isDark ? '#FCD34D' : '#78350F',
                }}
                className="border rounded-2xl px-5 py-4 text-sm"
              >
                Você acumulou <strong className="tabular-nums">{order.pointsEarned} pontos</strong>{' '}
                de fidelidade neste pedido.
              </div>
            )}
          </div>

          {/* Coluna Direita (sticky): Dados do Cliente, Entrega, Pagamento e Totais */}
          <aside
            style={{
              backgroundColor: trackingTheme.cardBg,
              borderColor: trackingTheme.border,
              borderRadius: trackingTheme.cardRadius,
            }}
            className="lg:sticky lg:top-24 border p-4 sm:p-6 space-y-5"
          >
            <h2
              style={{
                fontFamily: trackingTheme.headingFontFamily,
                color: trackingTheme.textPrimary,
              }}
              className="text-base font-bold"
            >
              Resumo do pedido
            </h2>

            {/* Cliente */}
            <div className="space-y-1.5 text-sm">
              <p
                style={{ color: trackingTheme.textSecondary }}
                className="text-xs font-semibold flex items-center gap-1.5"
              >
                <User className="w-3.5 h-3.5 opacity-70" />
                Cliente
              </p>
              <p style={{ color: trackingTheme.textPrimary }} className="font-semibold">
                {order.customerName}
              </p>
              {order.customerPhone && (
                <p
                  style={{ color: trackingTheme.textSecondary }}
                  className="text-xs tabular-nums"
                >
                  {order.customerPhone}
                </p>
              )}
            </div>

            {/* Entrega / Retirada */}
            <div
              style={{ borderColor: trackingTheme.border }}
              className="pt-4 border-t space-y-1.5 text-sm"
            >
              <p
                style={{ color: trackingTheme.textSecondary }}
                className="text-xs font-semibold flex items-center gap-1.5"
              >
                <MapPin className="w-3.5 h-3.5 opacity-70" />
                {order.method === 'delivery' ? 'Entrega' : 'Retirada'}
              </p>
              <p style={{ color: trackingTheme.textPrimary }} className="font-semibold">
                {order.method === 'delivery' ? 'Entrega no endereço' : 'Retirada na loja'}
              </p>
              {order.method === 'delivery' && (
                <div
                  style={{ color: trackingTheme.textSecondary }}
                  className="text-xs space-y-0.5 leading-relaxed"
                >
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
            <div
              style={{ borderColor: trackingTheme.border }}
              className="pt-4 border-t space-y-1.5 text-sm"
            >
              <p
                style={{ color: trackingTheme.textSecondary }}
                className="text-xs font-semibold flex items-center gap-1.5"
              >
                <CreditCard className="w-3.5 h-3.5 opacity-70" />
                Pagamento
              </p>
              <div className="flex items-center justify-between gap-2">
                <span style={{ color: trackingTheme.textPrimary }} className="font-semibold">
                  {order.paymentMethod}
                </span>
                <span
                  style={{
                    color:
                      order.paymentStatus === 'paid'
                        ? trackingTheme.success
                        : trackingTheme.isDark
                          ? '#FBBF24'
                          : '#B45309',
                  }}
                  className="text-xs font-semibold"
                >
                  {order.paymentStatus === 'paid' ? 'Confirmado' : 'A combinar / Pendente'}
                </span>
              </div>
              {order.paymentMethod === 'Dinheiro' && order.changeFor && (
                <p style={{ color: trackingTheme.textSecondary }} className="text-xs">
                  Troco para: {order.changeFor}
                </p>
              )}
            </div>

            {/* Totais */}
            <div
              style={{ borderColor: trackingTheme.border }}
              className="pt-4 border-t space-y-2 text-xs tabular-nums"
            >
              <div
                style={{ color: trackingTheme.textSecondary }}
                className="flex justify-between"
              >
                <span>Subtotal</span>
                <span>{formatCurrencyBrl(orderSubtotal)}</span>
              </div>
              {order.method === 'delivery' && (
                <div
                  style={{ color: trackingTheme.textSecondary }}
                  className="flex justify-between"
                >
                  <span>Frete</span>
                  <span>
                    {orderDeliveryFee === 0 ? 'Grátis' : formatCurrencyBrl(orderDeliveryFee)}
                  </span>
                </div>
              )}
              {orderDiscount > 0 && (
                <div
                  style={{ color: trackingTheme.success }}
                  className="flex justify-between font-semibold"
                >
                  <span>Desconto{order.couponCode ? ` (${order.couponCode})` : ''}</span>
                  <span>-{formatCurrencyBrl(orderDiscount)}</span>
                </div>
              )}
              <div
                style={{ borderColor: trackingTheme.border }}
                className="pt-2.5 border-t flex justify-between items-baseline"
              >
                <span
                  style={{
                    color: trackingTheme.textPrimary,
                    fontFamily: trackingTheme.headingFontFamily,
                  }}
                  className="text-sm font-bold"
                >
                  Total
                </span>
                <span
                  style={{
                    color: trackingTheme.textPrimary,
                    fontFamily: trackingTheme.headingFontFamily,
                  }}
                  className="text-lg font-extrabold"
                >
                  {formatCurrencyBrl(orderTotal)}
                </span>
              </div>
            </div>

            {/* Notificações Push do pedido */}
            {effectiveSlug && !isCancelled && !isDone && (
              <div
                style={{ borderColor: trackingTheme.border }}
                className="pt-3 border-t"
              >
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
                style={{
                  backgroundColor: trackingTheme.primary,
                  color: trackingTheme.buttonText,
                  borderRadius: trackingTheme.btnRadius,
                  fontFamily: trackingTheme.buttonFontFamily,
                }}
                className="w-full h-11 text-xs font-semibold flex items-center justify-center gap-2 hover:brightness-95 transition-all"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Enviar pedido no WhatsApp</span>
              </a>

              <Link
                to={backToStoreHref}
                style={{
                  borderColor: trackingTheme.border,
                  backgroundColor: trackingTheme.inputBg,
                  color: trackingTheme.textPrimary,
                  borderRadius: trackingTheme.btnRadius,
                  fontFamily: trackingTheme.buttonFontFamily,
                }}
                className="w-full h-10 border text-xs font-semibold hover:opacity-85 flex items-center justify-center gap-1.5 transition-opacity"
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
