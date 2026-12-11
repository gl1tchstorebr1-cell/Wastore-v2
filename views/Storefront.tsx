
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Check,
  Clock,
  Loader2,
  LocateFixed,
  MapPin,
  RotateCcw,
  ShieldCheck,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  buildOrderTrackingPath,
  buildOrderTrackingUrl,
  buildWhatsAppOrderMessage,
  buildWhatsAppSendUrl,
  calculateDeliveryQuote,
  evaluateStoreOpenStatus,
  formatAddressNumberInput,
  formatBrCepInput,
  formatBrPhoneInput,
  formatBrStateInput,
  generateAvailableScheduleSlots,
  generateOrderCode,
  isValidBrCep,
  isValidBrPhone,
  isValidBrState,
  onlyDigits,
  resolveDeliveryRules,
} from '@rules';
import { sanitizeDeliveryLocation } from '../packages/validation';
import { useAppContext } from '../store';
import { StoreHeader } from '../components/StoreHeader';
import { StoreFooter } from '../components/StoreFooter';
import { Receipt } from '../components/Receipt';
import { BuilderRenderer } from '../components/builder/BuilderRenderer';
import { localBuilderStorage } from '../src/services/builder/builderService';
import { useViewportDevice } from '../src/lib/useViewportDevice';
import { applyDocumentScrollbarColor } from '../src/lib/applyStoreBranding';
import {
  Product,
  CartItem,
  OrderStatus,
  StoreSettings,
  CheckoutData,
  ChosenModifier,
  ModifierGroup,
  ModifierOption,
} from '../types';

interface StorefrontProps {
  previewSettings?: StoreSettings;
  storeSlug?: string;
}

type StoreView = 'catalog' | 'product-detail' | 'checkout';

export const Storefront: React.FC<StorefrontProps> = ({ previewSettings, storeSlug }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { 
    settings: globalSettings, products, categories, createOrder, 
    cart, addToCart, removeFromCart, updateCartQty, clearCart 
  } = useAppContext();
  
  const settings = previewSettings || globalSettings;
  const viewportDevice = useViewportDevice();
  const localPublishedBuilder = useMemo(
    () => (previewSettings ? null : localBuilderStorage.getPublishedDocument()),
    [previewSettings]
  );

  const [view, setView] = useState<StoreView>('catalog');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Tudo');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [currentBannerIndex, setCurrentBannerIndex] = useState(0);
  
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [isHoursModalOpen, setIsHoursModalOpen] = useState(false);
  const [isFiltersModalOpen, setIsFiltersModalOpen] = useState(false);
  const [isFinalizing, setIsFinalizing] = useState(false);
  
  // BUG FIX: Iniciando com valor alto para não filtrar produtos por padrão
  const [priceFilter, setPriceFilter] = useState<number>(1000); 

  const [detailQty, setDetailQty] = useState(1);
  const [observations, setObservations] = useState('');
  const [selectedOptionsByGroup, setSelectedOptionsByGroup] = useState<Record<string, string[]>>({});
  const [variationError, setVariationError] = useState<string | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [cepStatus, setCepStatus] = useState<'idle' | 'loading' | 'found' | 'not_found'>('idle');
  const [isHoverZooming, setIsHoverZooming] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState<{ x: number; y: number }>({ x: 50, y: 50 });
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [lightboxScale, setLightboxScale] = useState(1);
  const [lightboxOrigin, setLightboxOrigin] = useState<{ x: number; y: number }>({ x: 50, y: 50 });

  const [checkoutStep, setCheckoutStep] = useState<'bag' | 'form'>('bag');
  const [checkoutData, setCheckoutData] = useState<CheckoutData>({
    method: 'delivery',
    customerName: '',
    customerPhone: '',
    neighborhood: settings.neighborhood || '',
    zipCode: formatBrCepInput(settings.zipCode || ''),
    number: '',
    street: settings.address || '',
    complement: settings.complement || '',
    landmark: settings.landmark || '',
    city: settings.city || '',
    state: '',
    deliveryLocation: undefined,
    paymentMethod: 'À Vista',
    changeFor: '',
    couponCode: ''
  });
  const [geoStatus, setGeoStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [geoFeedback, setGeoFeedback] = useState<string | null>(null);

  const handleCaptureCurrentLocation = () => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setGeoStatus('error');
      setGeoFeedback(
        'Geolocalização não disponível neste navegador. Continue normalmente com o endereço digitado.'
      );
      return;
    }

    setGeoStatus('loading');
    setGeoFeedback(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const sanitized = sanitizeDeliveryLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
        });
        if (!sanitized) {
          setGeoStatus('error');
          setGeoFeedback('Não foi possível validar as coordenadas obtidas. Continue com seu endereço.');
          return;
        }
        setCheckoutData((prev) => ({ ...prev, deliveryLocation: sanitized }));
        setGeoStatus('success');
        setGeoFeedback('Localização precisa anexada ao pedido.');
      },
      (error) => {
        setGeoStatus('error');
        if (error.code === error.PERMISSION_DENIED) {
          setGeoFeedback(
            'Permissão de localização negada. Você pode concluir o pedido normalmente usando o endereço.'
          );
        } else if (error.code === error.TIMEOUT) {
          setGeoFeedback(
            'Tempo esgotado ao buscar o GPS. Tente novamente ou continue com o endereço preenchido.'
          );
        } else {
          setGeoFeedback(
            'Localização indisponível no momento. Você pode finalizar normalmente usando o endereço.'
          );
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
      }
    );
  };

  const handleClearCurrentLocation = () => {
    setCheckoutData((prev) => ({ ...prev, deliveryLocation: undefined }));
    setGeoStatus('idle');
    setGeoFeedback(null);
  };
  const [qrBanner, setQrBanner] = useState<{ title: string; couponCode?: string } | null>(null);
  const [qrOffersOnly, setQrOffersOnly] = useState(false);
  const [qrCopiedCoupon, setQrCopiedCoupon] = useState(false);
  const handledQrSearchRef = useRef<string>('');

  // Deep-link de QR Codes da Loja (?produto=, ?acao=add-to-cart, ?categoria=, ?cupom=, ?secao=)
  useEffect(() => {
    if (previewSettings) return;
    const rawSearch = location.search;
    if (!rawSearch || handledQrSearchRef.current === rawSearch) return;
    const params = new URLSearchParams(rawSearch);
    const produtoId = params.get('produto');
    const acao = params.get('acao');
    const categoria = params.get('categoria');
    const cupom = params.get('cupom');
    const secao = params.get('secao');

    if (!produtoId && !categoria && !cupom && !secao) return;
    handledQrSearchRef.current = rawSearch;

    if (cupom) {
      const cleanCoupon = cupom.trim().toUpperCase().slice(0, 40);
      setCheckoutData((prev) => ({ ...prev, couponCode: cleanCoupon }));
      setQrBanner({
        title: `Cupom ${cleanCoupon} ativado via QR Code!`,
        couponCode: cleanCoupon,
      });
    }

    if (secao === 'ofertas') {
      setQrOffersOnly(true);
      setQrBanner((prev) => prev || { title: 'Exibindo ofertas especiais da loja.' });
    }

    if (categoria) {
      const match = categories.find(
        (c) => c.name.toLowerCase() === categoria.trim().toLowerCase()
      );
      if (match) {
        setSelectedCategory(match.name);
      } else if (categoria.trim().toLowerCase() === 'ofertas') {
        setQrOffersOnly(true);
      }
    }

    if (produtoId) {
      const product = products.find((p) => p.id === produtoId && p.active);
      if (product) {
        if (acao === 'add-to-cart' && (!product.modifiers || product.modifiers.length === 0)) {
          const unitPrice = product.promotionPrice || product.price;
          addToCart({
            ...product,
            quantity: 1,
            chosenModifiers: [],
            observations: '',
            finalPrice: unitPrice,
          });
          setView('checkout');
          setCheckoutStep('bag');
        } else {
          setSelectedProduct(product);
          setView('product-detail');
          setDetailQty(1);
        }
      }
    }
  }, [location.search, previewSettings, products, categories, addToCart]);

  // Sincroniza a cor da barra de rolagem com a cor primária da loja na vitrine clássica
  useEffect(() => {
    if (localPublishedBuilder && localPublishedBuilder.pages?.length > 0) return;
    if (previewSettings) return;
    return applyDocumentScrollbarColor(settings.primaryColor);
  }, [localPublishedBuilder, previewSettings, settings.primaryColor]);

  // Fecha o lightbox de zoom com Esc
  useEffect(() => {
    if (!isLightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsLightboxOpen(false);
        setLightboxScale(1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isLightboxOpen]);

  // Efeito para banners
  useEffect(() => {
    if (settings.banners.length > 1 && view === 'catalog') {
      const interval = setInterval(() => {
        setCurrentBannerIndex(prev => (prev + 1) % settings.banners.length);
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [settings.banners, view]);

  const cartSubtotal = useMemo(() => cart.reduce((acc, item) => acc + (item.finalPrice * item.quantity), 0), [cart]);
  const deliveryRules = useMemo(() => resolveDeliveryRules(settings), [settings]);
  const storeOpenStatus = useMemo(() => evaluateStoreOpenStatus(settings), [settings]);
  const scheduleSlots = useMemo(() => generateAvailableScheduleSlots(settings), [settings]);

  useEffect(() => {
    if (!settings.allowsDelivery && settings.allowsPickup && checkoutData.method === 'delivery') {
      setCheckoutData((prev) => ({ ...prev, method: 'pickup' }));
    } else if (settings.allowsDelivery && !settings.allowsPickup && checkoutData.method === 'pickup') {
      setCheckoutData((prev) => ({ ...prev, method: 'delivery' }));
    }
  }, [settings.allowsDelivery, settings.allowsPickup, checkoutData.method]);

  useEffect(() => {
    if (
      !storeOpenStatus.isOpen &&
      storeOpenStatus.requiresScheduling &&
      !checkoutData.scheduledFor &&
      scheduleSlots.length > 0
    ) {
      setCheckoutData((prev) => ({ ...prev, scheduledFor: scheduleSlots[0].value }));
    }
  }, [
    storeOpenStatus.isOpen,
    storeOpenStatus.requiresScheduling,
    checkoutData.scheduledFor,
    scheduleSlots,
  ]);

  const deliveryQuote = useMemo(
    () =>
      calculateDeliveryQuote({
        settings,
        method: checkoutData.method,
        subtotal: cartSubtotal,
        neighborhood: checkoutData.neighborhood,
        deliveryLocation: checkoutData.deliveryLocation,
      }),
    [settings, checkoutData.method, cartSubtotal, checkoutData.neighborhood, checkoutData.deliveryLocation]
  );

  const deliveryFee = deliveryQuote.fee;
  const cartTotal = cartSubtotal + deliveryFee;
  const cartCount = useMemo(() => cart.reduce((acc, item) => acc + item.quantity, 0), [cart]);

  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const searchNormalized = searchQuery.toLowerCase();
      const matchesSearch = p.name.toLowerCase().includes(searchNormalized) || p.description.toLowerCase().includes(searchNormalized);
      const matchesCategory = selectedCategory === 'Tudo' || p.category === selectedCategory;
      const matchesPrice = p.price <= priceFilter;
      const matchesOffer = !qrOffersOnly || Boolean(p.onOffer || (p.promotionPrice && p.promotionPrice < p.price));
      return p.active && matchesSearch && matchesCategory && matchesPrice && matchesOffer;
    });
  }, [products, searchQuery, selectedCategory, priceFilter, qrOffersOnly]);

  const openClassicProductDetail = (p: Product) => {
    setSelectedProduct(p);
    setView('product-detail');
    setDetailQty(1);
    setObservations('');
    setSelectedOptionsByGroup({});
    setVariationError(null);
    setIsHoverZooming(false);
    setZoomOrigin({ x: 50, y: 50 });
    setIsLightboxOpen(false);
    setLightboxScale(1);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleClassicCepChange = (rawValue: string) => {
    const formatted = formatBrCepInput(rawValue);
    setCheckoutData((prev) => ({ ...prev, zipCode: formatted }));
    const digits = onlyDigits(formatted);
    if (digits.length < 8) {
      setCepStatus('idle');
      return;
    }
    if (!isValidBrCep(formatted)) {
      setCepStatus('not_found');
      return;
    }
    setCepStatus('loading');
    fetch(`https://viacep.com.br/ws/${digits}/json/`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { erro?: boolean; logradouro?: string; bairro?: string; localidade?: string; uf?: string } | null) => {
        if (!data || data.erro) {
          setCepStatus('not_found');
          return;
        }
        setCepStatus('found');
        setCheckoutData((prev) => {
          if (onlyDigits(prev.zipCode) !== digits) return prev;
          return {
            ...prev,
            street: data.logradouro || prev.street,
            neighborhood: data.bairro || prev.neighborhood,
            city: data.localidade || prev.city,
            state: data.uf ? formatBrStateInput(data.uf) : prev.state,
          };
        });
      })
      .catch(() => {
        setCepStatus('idle');
      });
  };

  const toggleClassicOption = (group: ModifierGroup, option: ModifierOption) => {
    if (option.inStock === false) return;
    setVariationError(null);
    setSelectedOptionsByGroup((prev) => {
      const current = prev[group.id] || [];
      if (group.max <= 1) {
        return {
          ...prev,
          [group.id]: current.includes(option.id) && group.min === 0 ? [] : [option.id],
        };
      }
      if (current.includes(option.id)) {
        return { ...prev, [group.id]: current.filter((id) => id !== option.id) };
      }
      if (current.length >= group.max) {
        return { ...prev, [group.id]: [...current.slice(1), option.id] };
      }
      return { ...prev, [group.id]: [...current, option.id] };
    });
  };

  const classicChosenModifiers = useMemo((): ChosenModifier[] => {
    if (!selectedProduct) return [];
    const list: ChosenModifier[] = [];
    for (const group of selectedProduct.modifiers || []) {
      const ids = selectedOptionsByGroup[group.id] || [];
      for (const opt of group.options || []) {
        if (ids.includes(opt.id)) {
          list.push({
            groupName: group.name,
            optionName: opt.name,
            price: opt.price || 0,
            colorHex: opt.colorHex,
          });
        }
      }
    }
    return list;
  }, [selectedProduct, selectedOptionsByGroup]);

  const classicUnitPrice = useMemo(() => {
    if (!selectedProduct) return 0;
    const base = selectedProduct.promotionPrice || selectedProduct.price;
    const extras = classicChosenModifiers.reduce((acc, m) => acc + (m.price || 0), 0);
    return base + extras;
  }, [selectedProduct, classicChosenModifiers]);

  const handleAddToCart = () => {
    if (!selectedProduct) return;
    const missing = (selectedProduct.modifiers || [])
      .filter((g) => g.min > 0 && (selectedOptionsByGroup[g.id] || []).length < g.min)
      .map((g) => g.name);
    if (missing.length > 0) {
      setVariationError(`Selecione: ${missing.join(', ')}`);
      return;
    }

    const item: CartItem = {
      ...selectedProduct,
      quantity: detailQty,
      finalPrice: classicUnitPrice,
      chosenModifiers: classicChosenModifiers,
      observations,
    };
    addToCart(item);
    setSelectedProduct(null);
    setObservations('');
    setDetailQty(1);
    setSelectedOptionsByGroup({});
    setVariationError(null);
    setIsSuccessModalOpen(true);
  };

  const handleFinalizeOrder = async () => {
    setCheckoutError(null);
    if (cart.length === 0) return;
    const trimmedName = checkoutData.customerName.trim();
    if (!storeOpenStatus.canOrderNow) {
      setCheckoutError(
        storeOpenStatus.nextOpeningLabel
          ? `A loja está fechada no momento. Voltamos ${storeOpenStatus.nextOpeningLabel.toLowerCase()}.`
          : 'A loja está fechada para novos pedidos no momento.'
      );
      return;
    }
    if (storeOpenStatus.requiresScheduling && !checkoutData.scheduledFor?.trim()) {
      setCheckoutError('A loja está fechada agora. Escolha um horário para agendar seu pedido.');
      return;
    }
    if (!deliveryQuote.meetsMinOrder) {
      setCheckoutError(
        `O pedido mínimo é de R$ ${deliveryQuote.minOrderValue.toFixed(2).replace('.', ',')} (faltam R$ ${deliveryQuote.minOrderRemaining.toFixed(2).replace('.', ',')}).`
      );
      return;
    }
    if (trimmedName.length < 3 || !/[a-zA-ZÀ-ÿ]{2,}/.test(trimmedName)) {
      setCheckoutError('Informe seu nome completo (mínimo 3 letras).');
      return;
    }
    if (!isValidBrPhone(checkoutData.customerPhone)) {
      setCheckoutError('Informe um WhatsApp válido com DDD (10 ou 11 dígitos, ex: (11) 99999-9999).');
      return;
    }
    if (checkoutData.method === 'delivery') {
      if (!isValidBrCep(checkoutData.zipCode)) {
        setCheckoutError('Informe um CEP válido com 8 dígitos (ex: 01001-000).');
        return;
      }
      if (checkoutData.street.trim().length < 3) {
        setCheckoutError('Informe a Rua / Avenida para a entrega.');
        return;
      }
      if (!checkoutData.number.trim()) {
        setCheckoutError('Informe o número do endereço (ou S/N).');
        return;
      }
      if (checkoutData.neighborhood.trim().length < 2) {
        setCheckoutError('Informe o bairro para a entrega.');
        return;
      }
      if (checkoutData.city.trim().length < 2) {
        setCheckoutError('Informe a cidade para a entrega.');
        return;
      }
      if (checkoutData.state?.trim() && !isValidBrState(checkoutData.state)) {
        setCheckoutError('Informe uma UF válida com 2 letras (ex: SP, RJ, PE).');
        return;
      }
      if (deliveryQuote.outOfArea) {
        setCheckoutError(deliveryQuote.outOfAreaReason || 'Endereço fora da área de entrega.');
        return;
      }
    }
    setIsFinalizing(true);

    try {
      const orderId = generateOrderCode();
      const effectiveStoreSlug = storeSlug || settings.subdomain || undefined;
      const deliveryDetails =
        checkoutData.method === 'delivery'
          ? {
              street: checkoutData.street.trim() || undefined,
              number: checkoutData.number.trim() || undefined,
              complement: checkoutData.complement.trim() || undefined,
              neighborhood: checkoutData.neighborhood.trim() || undefined,
              city: checkoutData.city.trim() || undefined,
              state: checkoutData.state?.trim() || undefined,
              zipCode: checkoutData.zipCode.trim() || undefined,
              landmark: checkoutData.landmark.trim() || undefined,
            }
          : undefined;

      const addressLine =
        checkoutData.method === 'delivery'
          ? [
              [checkoutData.street.trim(), checkoutData.number.trim()].filter(Boolean).join(', '),
              checkoutData.complement.trim(),
              checkoutData.neighborhood.trim(),
              checkoutData.city.trim(),
              checkoutData.zipCode.trim() ? `CEP ${checkoutData.zipCode.trim()}` : '',
            ]
              .filter(Boolean)
              .join(' - ')
          : undefined;

      const deliveryLocation =
        checkoutData.method === 'delivery'
          ? sanitizeDeliveryLocation(checkoutData.deliveryLocation)
          : undefined;

      const trackingPath = buildOrderTrackingPath(orderId, effectiveStoreSlug);
      const trackingUrl = buildOrderTrackingUrl(orderId, effectiveStoreSlug);

      const scheduledForValue =
        storeOpenStatus.requiresScheduling || checkoutData.scheduledFor?.trim()
          ? checkoutData.scheduledFor?.trim() || undefined
          : undefined;

      const msg = buildWhatsAppOrderMessage({
        orderId,
        storeName: settings.name,
        storeSlug: effectiveStoreSlug,
        customerName: checkoutData.customerName.trim(),
        customerPhone: checkoutData.customerPhone.trim(),
        method: checkoutData.method,
        address: addressLine,
        deliveryDetails,
        deliveryLocation,
        items: cart,
        subtotal: cartSubtotal,
        deliveryFee,
        total: cartTotal,
        paymentMethod: checkoutData.paymentMethod,
        changeFor: checkoutData.changeFor,
        scheduledFor: scheduledForValue,
        estimatedDeliveryText: deliveryQuote.estimatedTimeLabel,
        trackingUrl,
      });

      await createOrder({
        id: orderId,
        store_id: settings.id,
        storeSlug: effectiveStoreSlug,
        storeName: settings.name,
        storeWhatsapp: settings.whatsapp,
        storeLogoUrl: settings.logoUrl,
        storePrimaryColor: settings.primaryColor,
        customerName: checkoutData.customerName.trim(),
        customerPhone: checkoutData.customerPhone.trim(),
        deliveryFee,
        discount: 0,
        address: addressLine,
        deliveryDetails,
        deliveryLocation,
        scheduledFor: scheduledForValue,
        estimatedDeliveryText: deliveryQuote.estimatedTimeLabel,
        deliveryDistanceKm: deliveryQuote.distanceKm,
        totalValue: cartSubtotal,
        finalValue: cartTotal,
        items: cart,
        method: checkoutData.method,
        paymentMethod: checkoutData.paymentMethod,
        changeFor: checkoutData.changeFor?.trim() || undefined,
        status: OrderStatus.NOVO,
      });

      const waLink = document.createElement('a');
      waLink.href = buildWhatsAppSendUrl(settings.whatsapp, msg);
      waLink.target = '_blank';
      waLink.rel = 'noopener noreferrer';
      waLink.click();

      clearCart();
      setView('catalog');
      navigate(trackingPath);
    } catch (e: unknown) {
      setCheckoutError(e instanceof Error ? e.message : 'Erro ao processar pedido.');
    } finally {
      setIsFinalizing(false);
    }
  };

  const dynamicStyles = {
    '--primary-color': settings.primaryColor,
    '--btn-radius': `${settings.buttonRadius}px`,
    '--card-radius': `${settings.cardRadius}px`,
    '--scrollbar-thumb': settings.primaryColor,
    '--scrollbar-thumb-hover': settings.primaryColor,
  } as React.CSSProperties;

  // Clip path para borda rasgada realista (picote térmico industrial)
  const tornEdgePath = "polygon(0% 0%, 2% 1.2%, 4% 0%, 6% 1.2%, 8% 0%, 10% 1.2%, 12% 0%, 14% 1.2%, 16% 0%, 18% 1.2%, 20% 0%, 22% 1.2%, 24% 0%, 26% 1.2%, 28% 0%, 30% 1.2%, 32% 0%, 34% 1.2%, 36% 0%, 38% 1.2%, 40% 0%, 42% 1.2%, 44% 0%, 46% 1.2%, 48% 0%, 50% 1.2%, 52% 0%, 54% 1.2%, 56% 0%, 58% 1.2%, 60% 0%, 62% 1.2%, 64% 0%, 66% 1.2%, 68% 0%, 70% 1.2%, 72% 0%, 74% 1.2%, 76% 0%, 78% 1.2%, 80% 0%, 82% 1.2%, 84% 0%, 86% 1.2%, 88% 0%, 90% 1.2%, 92% 0%, 94% 1.2%, 96% 0%, 98% 1.2%, 100% 0%, 100% 100%, 98% 98.8%, 96% 100%, 94% 98.8%, 92% 100%, 90% 98.8%, 88% 100%, 86% 98.8%, 84% 100%, 82% 98.8%, 80% 100%, 78% 98.8%, 76% 100%, 74% 98.8%, 72% 100%, 70% 98.8%, 68% 100%, 66% 98.8%, 64% 100%, 62% 98.8%, 60% 100%, 58% 98.8%, 56% 100%, 54% 98.8%, 52% 100%, 50% 98.8%, 48% 100%, 46% 98.8%, 44% 100%, 42% 98.8%, 40% 100%, 38% 98.8%, 36% 100%, 34% 98.8%, 32% 100%, 30% 98.8%, 28% 100%, 26% 98.8%, 24% 100%, 22% 98.8%, 20% 100%, 18% 98.8%, 16% 100%, 14% 98.8%, 12% 100%, 10% 98.8%, 8% 100%, 6% 98.8%, 4% 100%, 2% 98.8%, 0% 100%)";

  if (localPublishedBuilder && localPublishedBuilder.pages?.length > 0) {
    return (
      <BuilderRenderer
        document={localPublishedBuilder}
        storeOverride={settings}
        storeSlug={storeSlug || settings.subdomain}
        mode="public"
        device={viewportDevice}
      />
    );
  }

  return (
    <div style={dynamicStyles} className="min-h-screen bg-white font-cal selection:bg-blue-100">
      {isFinalizing && (
        <div className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-md flex flex-col items-center justify-center animate-in fade-in duration-300">
          <div className="w-16 h-16 border-[5px] border-white/20 border-t-white rounded-full animate-spin mb-6"></div>
          <h2 className="text-white text-lg font-bold tracking-wider">Finalizando Pedido...</h2>
        </div>
      )}

      <StoreHeader 
        store={settings} 
        cartCount={cartCount} 
        onOpenCart={() => { setView('checkout'); setCheckoutStep('bag'); }}
        onOpenMenu={() => {}}
        onOpenFilters={() => setIsFiltersModalOpen(true)}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        onSelectCategory={(cat) => { setSelectedCategory(cat); setView('catalog'); window.scrollTo(0,0); }}
      />

      {view === 'catalog' && (
        <main className="max-w-7xl mx-auto px-3 sm:px-4 py-4 sm:py-8 animate-in fade-in duration-700">
          {qrBanner && (
            <div className="mb-4 rounded-2xl bg-blue-50 border border-blue-200 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-sm text-blue-950">
              <div className="flex items-center gap-2 font-medium">
                <span>{qrBanner.title}</span>
              </div>
              <div className="flex items-center gap-2">
                {qrBanner.couponCode && (
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(qrBanner.couponCode!).catch(() => {});
                      setQrCopiedCoupon(true);
                      window.setTimeout(() => setQrCopiedCoupon(false), 2000);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 whitespace-nowrap"
                  >
                    {qrCopiedCoupon ? 'Código copiado!' : `Copiar ${qrBanner.couponCode}`}
                  </button>
                )}
                {qrOffersOnly && (
                  <button
                    type="button"
                    onClick={() => {
                      setQrOffersOnly(false);
                      setQrBanner(null);
                    }}
                    className="px-3 py-1.5 rounded-lg border border-blue-300 text-blue-800 text-xs font-semibold hover:bg-blue-100 whitespace-nowrap"
                  >
                    Ver catálogo completo
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setQrBanner(null)}
                  className="p-1 text-blue-700 hover:bg-blue-100 rounded-lg"
                  aria-label="Fechar aviso"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
          {settings.banners.length > 0 && (
            <div className="mb-6 sm:mb-10 overflow-hidden rounded-2xl aspect-[16/10] sm:aspect-[21/9] md:aspect-[3/1] relative shadow-lg">
              <div className="flex h-full transition-transform duration-1000 ease-in-out" style={{ transform: `translateX(-${currentBannerIndex * 100}%)` }}>
                {settings.banners.map((banner, i) => (
                  <img key={i} src={banner.imageUrl} className="min-w-full h-full object-cover" alt="Destaque" />
                ))}
              </div>
            </div>
          )}

          <section className="mb-8 sm:mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight italic mb-5 sm:mb-6 border-b-2 border-gray-900 w-fit pb-2">Cardápio</h2>
            <div className="flex gap-2.5 sm:gap-3 overflow-x-auto scrollbar-hide py-2 sm:py-3 -mx-3 sm:-mx-4 px-3 sm:px-4">
              <button onClick={() => setSelectedCategory('Tudo')} className={`shrink-0 px-5 py-2.5 rounded-full text-xs font-bold tracking-wider transition-all ${selectedCategory === 'Tudo' ? 'bg-gray-900 text-white shadow-md' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>Tudo</button>
              {categories.filter(c => c.active).map(cat => (
                <button key={cat.id} onClick={() => setSelectedCategory(cat.name)} className={`shrink-0 px-5 py-2.5 rounded-full text-xs font-bold tracking-wider transition-all ${selectedCategory === cat.name ? 'bg-[var(--primary-color)] text-white shadow-md' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>{cat.name}</button>
              ))}
            </div>
          </section>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-3 gap-y-6 sm:gap-x-4 sm:gap-y-8">
            {filteredProducts.map((p) => {
              const swatches = (p.modifiers || [])
                .flatMap((g) => g.options || [])
                .filter((o) => Boolean(o.colorHex))
                .slice(0, 5);
              const displayPrice = p.promotionPrice || p.price;
              return (
                <div
                  key={p.id}
                  className="group cursor-pointer flex flex-col"
                  onClick={() => openClassicProductDetail(p)}
                >
                  <div className="aspect-square rounded-2xl overflow-hidden bg-gray-50 relative mb-3 sm:mb-4 shadow-sm group-hover:shadow-xl transition-all duration-500 border border-gray-100">
                    <img
                      src={p.imageUrl}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                      alt={p.name}
                    />
                    {p.onOffer && (
                      <span className="absolute top-2 left-2 sm:top-3 sm:left-3 bg-gray-900 text-white text-[10px] font-bold px-2.5 py-1 rounded tracking-wide shadow-md">
                        Oferta
                      </span>
                    )}
                  </div>
                  {p.brand && (
                    <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-0.5 truncate">
                      {p.brand}
                    </span>
                  )}
                  <h3 className="font-bold text-sm text-gray-900 tracking-tight group-hover:text-[var(--primary-color)] transition-colors mb-1 line-clamp-2">
                    {p.name}
                  </h3>
                  <div className="flex items-baseline gap-2">
                    <p className="font-bold text-lg text-[var(--primary-color)] tabular-nums">
                      R$ {displayPrice.toFixed(2).replace('.', ',')}
                    </p>
                    {p.promotionPrice && p.promotionPrice < p.price && (
                      <span className="text-xs text-gray-400 line-through tabular-nums">
                        R$ {p.price.toFixed(2).replace('.', ',')}
                      </span>
                    )}
                  </div>
                  {swatches.length > 0 && (
                    <div className="flex items-center gap-1.5 mt-2">
                      {swatches.map((s) => (
                        <span
                          key={s.id}
                          title={s.name}
                          className="w-3.5 h-3.5 rounded-full border border-gray-300"
                          style={{ backgroundColor: s.colorHex }}
                        />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
            {filteredProducts.length === 0 && (
              <div className="col-span-full py-20 sm:py-28 text-center opacity-50">
                <div className="text-5xl mb-4">🔍</div>
                <p className="text-base font-semibold text-gray-600">Nenhum item encontrado</p>
                <button
                  onClick={() => {
                    setPriceFilter(1000);
                    setSearchQuery('');
                    setSelectedCategory('Tudo');
                  }}
                  className="mt-5 text-xs font-bold text-blue-700 underline tracking-wider"
                >
                  Resetar Filtros
                </button>
              </div>
            )}
          </div>
        </main>
      )}

      {view === 'product-detail' && selectedProduct && (
        <main className="max-w-7xl mx-auto px-3 sm:px-4 pt-5 pb-28 sm:py-12 animate-in slide-in-from-right duration-500">
          <button
            onClick={() => setView('catalog')}
            className="mb-5 sm:mb-10 min-h-[40px] flex items-center gap-2 text-xs font-semibold tracking-wider text-gray-500 hover:text-black transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
              <path d="m15 18-6-6 6-6" />
            </svg>
            Voltar ao Catálogo
          </button>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 sm:gap-14 items-start">
            <div className="space-y-2.5">
              <div
                onMouseEnter={() => setIsHoverZooming(true)}
                onMouseLeave={() => {
                  setIsHoverZooming(false);
                  setZoomOrigin({ x: 50, y: 50 });
                }}
                onMouseMove={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const x = Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100));
                  const y = Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100));
                  setZoomOrigin({ x, y });
                }}
                onClick={() => {
                  setLightboxScale(1);
                  setLightboxOrigin({ x: 50, y: 50 });
                  setIsLightboxOpen(true);
                }}
                className="relative aspect-square rounded-2xl overflow-hidden shadow-lg bg-gray-50 border border-gray-100 cursor-zoom-in select-none"
              >
                <img
                  src={selectedProduct.imageUrl}
                  referrerPolicy="no-referrer"
                  style={{
                    transform: isHoverZooming ? 'scale(2.15)' : 'scale(1)',
                    transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                  }}
                  className="w-full h-full object-cover transition-transform duration-150 ease-out will-change-transform"
                  alt={selectedProduct.name}
                />
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxScale(1);
                    setLightboxOrigin({ x: 50, y: 50 });
                    setIsLightboxOpen(true);
                  }}
                  aria-label="Ampliar imagem do produto"
                  className="absolute bottom-3 right-3 px-3 py-1.5 rounded-lg bg-white/95 text-gray-900 border border-gray-200 shadow-sm text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-white transition-colors"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                  <span>Ampliar</span>
                </button>
              </div>
              <p className="text-[11px] text-gray-400 hidden sm:block">
                Passe o mouse para dar zoom ou clique na foto para ampliar em tela cheia.
              </p>
            </div>
            <div className="space-y-6 sm:space-y-7">
              <div>
                <span className="text-xs font-bold text-blue-600 tracking-wider uppercase mb-2 block">
                  {selectedProduct.brand || selectedProduct.category}
                </span>
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-gray-900 tracking-tight leading-tight">
                  {selectedProduct.name}
                </h1>
                <p className="text-gray-600 text-base sm:text-lg mt-4 font-medium leading-relaxed">
                  {selectedProduct.description}
                </p>
              </div>

              {selectedProduct.modifiers && selectedProduct.modifiers.length > 0 && (
                <div className="space-y-4 pt-4 border-t border-gray-100">
                  {selectedProduct.modifiers.map((group) => {
                    const chosenIds = selectedOptionsByGroup[group.id] || [];
                    const hasColors =
                      group.displayType === 'color_swatch' ||
                      group.options.some((o) => Boolean(o.colorHex));
                    return (
                      <div key={group.id} className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-gray-800">{group.name}</span>
                          <span className="text-[11px] text-gray-400">
                            {group.min > 0 ? 'Obrigatório' : 'Opcional'}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {group.options.map((opt) => {
                            const selected = chosenIds.includes(opt.id);
                            const out = opt.inStock === false;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                disabled={out}
                                onClick={() => toggleClassicOption(group, opt)}
                                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border-2 text-xs font-semibold transition-all ${
                                  selected
                                    ? 'border-gray-900 bg-gray-900 text-white'
                                    : 'border-gray-200 bg-white text-gray-800 hover:border-gray-400'
                                } ${out ? 'opacity-40 line-through cursor-not-allowed' : ''}`}
                              >
                                {hasColors && opt.colorHex && (
                                  <span
                                    className="w-4 h-4 rounded-full border border-white/60 shadow-xs"
                                    style={{ backgroundColor: opt.colorHex }}
                                  />
                                )}
                                <span>{opt.name}</span>
                                {opt.price > 0 && (
                                  <span className="opacity-75">
                                    +R$ {opt.price.toFixed(2).replace('.', ',')}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {variationError && (
                <p className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-3.5 py-2.5 rounded-xl">
                  {variationError}
                </p>
              )}

              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 sm:gap-8 pt-6 border-t border-gray-100">
                <div className="flex items-center gap-3 bg-gray-100 p-2 rounded-2xl shadow-inner">
                  <button
                    onClick={() => setDetailQty(Math.max(1, detailQty - 1))}
                    className="w-11 h-11 flex items-center justify-center font-bold text-xl text-gray-500 hover:text-black transition-colors"
                  >
                    -
                  </button>
                  <span className="font-bold text-lg w-8 text-center">{detailQty}</span>
                  <button
                    onClick={() => setDetailQty(detailQty + 1)}
                    className="w-11 h-11 flex items-center justify-center font-bold text-xl text-gray-500 hover:text-black transition-colors"
                  >
                    +
                  </button>
                </div>
                <div className="flex-1">
                  <p className="text-xs font-semibold text-gray-500 tracking-wider mb-1">
                    Total do item
                  </p>
                  <p className="text-3xl sm:text-4xl font-bold text-gray-900 tabular-nums">
                    R$ {(classicUnitPrice * detailQty).toFixed(2).replace('.', ',')}
                  </p>
                </div>
              </div>
              <button
                onClick={handleAddToCart}
                className="w-full py-4 sm:py-5 bg-gray-900 text-white rounded-2xl font-bold text-sm tracking-wider shadow-xl hover:bg-[var(--primary-color)] hover:scale-[1.01] active:scale-95 transition-all"
              >
                Adicionar à Sacola
              </button>
            </div>
          </div>

          {/* Barra fixa de compra no mobile para alcance do polegar */}
          <div className="sm:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-gray-200 px-3 py-2.5 pb-safe flex items-center justify-between gap-3 shadow-[0_-4px_20px_rgba(15,23,42,0.08)]">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Total</p>
              <p className="text-lg font-extrabold text-gray-900 tabular-nums leading-tight">
                R$ {(classicUnitPrice * detailQty).toFixed(2).replace('.', ',')}
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddToCart}
              className="flex-1 max-w-[220px] min-h-[44px] px-4 rounded-xl bg-gray-900 text-white font-bold text-xs uppercase tracking-wider shadow-md active:scale-95 transition-all"
            >
              Adicionar ({detailQty})
            </button>
          </div>
        </main>
      )}

      {view === 'checkout' && (
        <main className="max-w-7xl mx-auto px-3 sm:px-4 py-6 sm:py-12 animate-in slide-in-from-bottom-6 duration-700">
          <div className="text-center mb-10 sm:mb-14">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight italic">{checkoutStep === 'bag' ? 'Sacola' : 'Pagamento'}</h1>
            <div className="flex items-center justify-center gap-3 sm:gap-6 mt-5 sm:mt-7">
              <button onClick={() => setCheckoutStep('bag')} className={`px-5 sm:px-7 py-2 rounded-full text-xs font-bold tracking-wider transition-all ${checkoutStep === 'bag' ? 'bg-gray-900 text-white shadow-md' : 'text-gray-500 hover:text-gray-900'}`}>1. Sacola</button>
              <div className="w-8 sm:w-12 h-px bg-gray-200"></div>
              <button onClick={() => cart.length > 0 && setCheckoutStep('form')} className={`px-5 sm:px-7 py-2 rounded-full text-xs font-bold tracking-wider transition-all ${checkoutStep === 'form' ? 'bg-gray-900 text-white shadow-md' : 'text-gray-500 hover:text-gray-900 disabled:opacity-30'}`}>2. Finalizar</button>
            </div>
          </div>

          {checkoutStep === 'bag' ? (
            cart.length > 0 ? (
              <div className="max-w-4xl mx-auto space-y-6 sm:space-y-10">
                {/* Lista de itens — cards no mobile, tabela no desktop */}
                <div className="bg-white rounded-2xl border border-gray-100 shadow-md overflow-hidden">
                  {/* Mobile: cards empilhados */}
                  <div className="md:hidden divide-y divide-gray-50">
                    {cart.map((item, idx) => (
                      <div key={idx} className="p-4 flex items-start gap-3">
                        <img src={item.imageUrl} className="w-16 h-16 rounded-xl object-cover shadow-sm border border-gray-100 shrink-0" alt="" />
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-sm text-gray-900 tracking-tight line-clamp-2 mb-1.5">{item.name}</p>
                          <p className="font-bold text-base text-gray-900 mb-3">R$ {(item.finalPrice * item.quantity).toFixed(2).replace('.', ',')}</p>
                          <div className="flex items-center justify-between gap-2">
                            <div className="inline-flex items-center gap-1.5 bg-white border border-gray-200 px-1.5 py-1 rounded-xl">
                              <button onClick={() => updateCartQty(idx, -1)} aria-label="Diminuir quantidade" className="w-9 h-9 font-bold text-gray-600 hover:text-black flex items-center justify-center">-</button>
                              <span className="font-bold text-sm w-6 text-center tabular-nums">{item.quantity}</span>
                              <button onClick={() => updateCartQty(idx, 1)} aria-label="Aumentar quantidade" className="w-9 h-9 font-bold text-gray-600 hover:text-black flex items-center justify-center">+</button>
                            </div>
                            <button onClick={() => removeFromCart(idx)} aria-label="Remover item" className="w-10 h-10 bg-red-50 text-red-500 rounded-xl flex items-center justify-center hover:bg-red-500 hover:text-white transition-all shrink-0">
                              <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Desktop: tabela */}
                  <table className="hidden md:table w-full">
                    <thead className="bg-gray-50 border-b border-gray-100">
                      <tr className="text-xs font-semibold text-gray-500 tracking-wider">
                        <th className="px-8 py-5 text-left">Item</th>
                        <th className="px-8 py-5 text-center">Qtd</th>
                        <th className="px-8 py-5 text-right">Preço</th>
                        <th className="px-8 py-5 text-right"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {cart.map((item, idx) => (
                        <tr key={idx} className="hover:bg-gray-50/50 transition-colors">
                          <td className="px-8 py-6">
                            <div className="flex items-center gap-5">
                              <img src={item.imageUrl} className="w-16 h-16 rounded-xl object-cover shadow-sm border border-gray-100" alt="" />
                              <span className="font-bold text-base text-gray-900 tracking-tight">{item.name}</span>
                            </div>
                          </td>
                          <td className="px-8 py-6 text-center">
                            <div className="inline-flex items-center gap-3 bg-white border border-gray-200 p-2 rounded-xl">
                              <button onClick={() => updateCartQty(idx, -1)} className="w-8 h-8 font-bold text-gray-500 hover:text-black">-</button>
                              <span className="font-bold text-sm w-5">{item.quantity}</span>
                              <button onClick={() => updateCartQty(idx, 1)} className="w-8 h-8 font-bold text-gray-500 hover:text-black">+</button>
                            </div>
                          </td>
                          <td className="px-8 py-6 text-right font-bold text-base text-gray-900">R$ {(item.finalPrice * item.quantity).toFixed(2).replace('.', ',')}</td>
                          <td className="px-8 py-6 text-right">
                            <button onClick={() => removeFromCart(idx)} className="w-10 h-10 bg-red-50 text-red-500 rounded-xl flex items-center justify-center hover:bg-red-500 hover:text-white transition-all">
                              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="flex flex-col md:flex-row justify-between items-center bg-gray-900 p-6 sm:p-8 rounded-2xl shadow-xl gap-5 sm:gap-8">
                  <div className="text-center md:text-left">
                    <p className="text-xs font-semibold text-white/60 tracking-wider mb-2">Subtotal Geral</p>
                    <p className="text-3xl sm:text-4xl font-bold text-white tracking-tight leading-none">R$ {cartSubtotal.toFixed(2).replace('.', ',')}</p>
                  </div>
                  <button onClick={() => setCheckoutStep('form')} className="w-full md:w-auto px-8 sm:px-10 py-4 bg-[var(--primary-color)] text-white rounded-2xl font-bold text-sm tracking-wider shadow-lg hover:scale-[1.02] active:scale-95 transition-all">Ir para Entrega</button>
                </div>
              </div>
            ) : (
              <div className="text-center py-20 sm:py-28 opacity-60 flex flex-col items-center animate-in zoom-in-95">
                <div className="text-6xl sm:text-8xl mb-6">🛍️</div>
                <p className="text-xl sm:text-2xl font-bold text-gray-700 tracking-tight">Sua sacola está vazia</p>
                <button onClick={() => setView('catalog')} className="mt-6 px-8 py-4 border-2 border-black rounded-2xl font-bold text-sm tracking-wider hover:bg-black hover:text-white transition-all">Explorar Cardápio</button>
              </div>
            )
          ) : (
            <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8 sm:gap-12 items-start">
              <div className="bg-white rounded-2xl border border-gray-100 shadow-md p-6 sm:p-8 space-y-8 sm:space-y-10">
                <div
                  className={`p-3.5 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-2 ${
                    storeOpenStatus.isOpen
                      ? 'bg-gray-50 border-gray-200 text-gray-700'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        storeOpenStatus.isOpen ? 'bg-emerald-500' : 'bg-amber-500'
                      }`}
                    />
                    <span className="font-semibold">{storeOpenStatus.statusLabel}</span>
                    <span className="opacity-75">· {storeOpenStatus.detailLabel}</span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 font-medium tabular-nums">
                    <Clock className="w-3.5 h-3.5" />
                    {deliveryQuote.estimatedTimeLabel}
                  </span>
                </div>

                {!deliveryQuote.meetsMinOrder && (
                  <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold tabular-nums">
                    Pedido mínimo: R$ {deliveryQuote.minOrderValue.toFixed(2).replace('.', ',')}. Faltam R${' '}
                    {deliveryQuote.minOrderRemaining.toFixed(2).replace('.', ',')} para concluir.
                  </div>
                )}

                {checkoutError && (
                  <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                    {checkoutError}
                  </div>
                )}
                <div>
                  <h2 className="text-xs font-semibold text-gray-500 tracking-wider mb-5 flex items-center gap-3">
                    <span className="w-6 h-px bg-gray-200"></span> 1. Entrega ou Retirada?
                  </h2>
                  <div className="grid grid-cols-2 gap-4">
                    {settings.allowsDelivery && (
                      <button
                        type="button"
                        onClick={() => setCheckoutData({ ...checkoutData, method: 'delivery' })}
                        className={`flex flex-col items-center justify-center gap-2 p-5 sm:p-6 rounded-2xl border-2 transition-all group ${checkoutData.method === 'delivery' ? 'bg-blue-50 border-blue-600 text-blue-700 shadow-md' : 'bg-gray-50 border-transparent text-gray-500 hover:bg-gray-100'}`}
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="group-hover:scale-110 transition-transform"><rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>
                        <span className="text-xs font-bold tracking-wider">Delivery</span>
                        <span className="text-[11px] opacity-75 tabular-nums">
                          {deliveryRules.estimatedTimeMin}–{deliveryRules.estimatedTimeMax} min
                        </span>
                      </button>
                    )}
                    {settings.allowsPickup && (
                      <button
                        type="button"
                        onClick={() => setCheckoutData({ ...checkoutData, method: 'pickup' })}
                        className={`flex flex-col items-center justify-center gap-2 p-5 sm:p-6 rounded-2xl border-2 transition-all group ${checkoutData.method === 'pickup' ? 'bg-blue-50 border-blue-600 text-blue-700 shadow-md' : 'bg-gray-50 border-transparent text-gray-500 hover:bg-gray-100'}`}
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="group-hover:scale-110 transition-transform"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><line x1="3" x2="21" y1="6" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
                        <span className="text-xs font-bold tracking-wider">Retirada</span>
                        <span className="text-[11px] opacity-75 tabular-nums">
                          Grátis · ~{deliveryRules.pickupEstimatedMinutes} min
                        </span>
                      </button>
                    )}
                  </div>

                  {storeOpenStatus.requiresScheduling && (
                    <div className="mt-4 p-3.5 rounded-xl bg-gray-50 border border-gray-200 space-y-2">
                      <label className="text-xs font-semibold text-gray-700 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        Agendar horário do pedido *
                      </label>
                      {scheduleSlots.length > 0 ? (
                        <select
                          value={checkoutData.scheduledFor || ''}
                          onChange={(e) => setCheckoutData({ ...checkoutData, scheduledFor: e.target.value })}
                          className="w-full min-h-[44px] bg-white border border-gray-200 rounded-xl px-3 text-sm text-gray-800 outline-none"
                        >
                          {scheduleSlots.map((slot) => (
                            <option key={slot.value} value={slot.value}>
                              {slot.label}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <p className="text-xs text-gray-500">Nenhum horário disponível para agendamento.</p>
                      )}
                    </div>
                  )}
                </div>

                <div className="space-y-4">
                  <h2 className="text-xs font-semibold text-gray-500 tracking-wider flex items-center gap-3">
                    <span className="w-6 h-px bg-gray-200"></span> 2. Seus Dados
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-semibold text-gray-600">Nome completo *</label>
                        <span className="text-[10px] text-gray-400">Mín. 3 letras</span>
                      </div>
                      <input
                        type="text"
                        maxLength={80}
                        autoComplete="name"
                        value={checkoutData.customerName}
                        onChange={e => setCheckoutData({...checkoutData, customerName: e.target.value})}
                        className="w-full min-h-[44px] bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-base sm:text-sm font-medium text-gray-800 outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-300 transition-all"
                        placeholder="Ex.: Maria Silva"
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-semibold text-gray-600">WhatsApp com DDD *</label>
                        <span
                          className={`text-[10px] font-semibold tabular-nums ${
                            isValidBrPhone(checkoutData.customerPhone)
                              ? 'text-emerald-600'
                              : onlyDigits(checkoutData.customerPhone).length > 0
                                ? 'text-amber-600'
                                : 'text-gray-400'
                          }`}
                        >
                          {onlyDigits(checkoutData.customerPhone).length}/11 dígitos
                        </span>
                      </div>
                      <input
                        type="tel"
                        inputMode="numeric"
                        maxLength={15}
                        autoComplete="tel-national"
                        value={checkoutData.customerPhone}
                        onChange={e =>
                          setCheckoutData({
                            ...checkoutData,
                            customerPhone: formatBrPhoneInput(e.target.value),
                          })
                        }
                        className="w-full min-h-[44px] bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-base sm:text-sm font-medium text-gray-800 tabular-nums outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-300 transition-all"
                        placeholder="(11) 99999-9999"
                      />
                    </div>
                  </div>
                </div>

                {checkoutData.method === 'delivery' && (
                  <div className="space-y-3 animate-in slide-in-from-top-6 duration-500">
                    <h2 className="text-xs font-semibold text-gray-500 tracking-wider flex items-center gap-3 mb-4">
                      <span className="w-6 h-px bg-gray-200"></span> 3. Endereço de Entrega
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <label className="text-[11px] font-semibold text-gray-600">CEP *</label>
                          <span
                            className={`text-[10px] font-semibold tabular-nums ${
                              isValidBrCep(checkoutData.zipCode)
                                ? 'text-emerald-600'
                                : onlyDigits(checkoutData.zipCode).length > 0
                                  ? 'text-amber-600'
                                  : 'text-gray-400'
                            }`}
                          >
                            {onlyDigits(checkoutData.zipCode).length}/8 dígitos
                          </span>
                        </div>
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={9}
                          autoComplete="postal-code"
                          value={checkoutData.zipCode}
                          onChange={e => handleClassicCepChange(e.target.value)}
                          className="w-full min-h-[44px] bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-base sm:text-sm font-medium text-gray-800 tabular-nums outline-none"
                          placeholder="00000-000"
                        />
                        {cepStatus === 'loading' && (
                          <p className="text-[10px] text-gray-400">Buscando CEP...</p>
                        )}
                        {cepStatus === 'found' && (
                          <p className="text-[10px] text-emerald-600 font-medium">Endereço preenchido pelo CEP</p>
                        )}
                        {cepStatus === 'not_found' && (
                          <p className="text-[10px] text-amber-600">CEP não encontrado — preencha manualmente</p>
                        )}
                      </div>
                      <div className="md:col-span-2 space-y-1">
                        <label className="text-[11px] font-semibold text-gray-600 block">Rua / Avenida *</label>
                        <input
                          type="text"
                          maxLength={120}
                          autoComplete="street-address"
                          value={checkoutData.street}
                          onChange={e => setCheckoutData({...checkoutData, street: e.target.value})}
                          className="w-full min-h-[44px] bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-base sm:text-sm font-medium text-gray-800 outline-none"
                          placeholder="Ex.: Rua das Flores"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-gray-600 block">Número *</label>
                        <input
                          type="text"
                          maxLength={10}
                          value={checkoutData.number}
                          onChange={e =>
                            setCheckoutData({
                              ...checkoutData,
                              number: formatAddressNumberInput(e.target.value),
                            })
                          }
                          className="w-full min-h-[44px] bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-base sm:text-sm font-medium text-gray-800 tabular-nums outline-none"
                          placeholder="123 ou S/N"
                        />
                      </div>
                      <div className="md:col-span-2 space-y-1">
                        <label className="text-[11px] font-semibold text-gray-600 block">Bairro *</label>
                        <input
                          type="text"
                          maxLength={80}
                          value={checkoutData.neighborhood}
                          onChange={e => setCheckoutData({...checkoutData, neighborhood: e.target.value})}
                          className="w-full min-h-[44px] bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-base sm:text-sm font-medium text-gray-800 outline-none"
                          placeholder="Seu bairro"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="md:col-span-2 space-y-1">
                        <label className="text-[11px] font-semibold text-gray-600 block">Cidade *</label>
                        <input
                          type="text"
                          maxLength={80}
                          value={checkoutData.city}
                          onChange={e => setCheckoutData({...checkoutData, city: e.target.value})}
                          className="w-full min-h-[44px] bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-base sm:text-sm font-medium text-gray-800 outline-none"
                          placeholder="Sua cidade"
                        />
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <label className="text-[11px] font-semibold text-gray-600">UF</label>
                          <span className="text-[10px] text-gray-400 tabular-nums">
                            {(checkoutData.state || '').length}/2 letras
                          </span>
                        </div>
                        <input
                          type="text"
                          maxLength={2}
                          value={checkoutData.state || ''}
                          onChange={e =>
                            setCheckoutData({
                              ...checkoutData,
                              state: formatBrStateInput(e.target.value),
                            })
                          }
                          className="w-full min-h-[44px] bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-base sm:text-sm font-medium text-gray-800 uppercase outline-none"
                          placeholder="SP"
                        />
                      </div>
                    </div>

                    {/* Geolocalização opcional para entrega */}
                    <div
                      className={`p-3.5 rounded-xl border space-y-2.5 ${
                        checkoutData.deliveryLocation
                          ? 'bg-emerald-50/50 border-emerald-200'
                          : 'bg-gray-50 border-gray-200'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-gray-800 flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-gray-500 shrink-0" />
                            <span>Localização GPS (opcional)</span>
                          </p>
                          <p className="text-[11px] text-gray-500 mt-0.5 leading-snug">
                            Ajuda o entregador a chegar com mais precisão ao seu endereço.
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={handleCaptureCurrentLocation}
                            disabled={geoStatus === 'loading'}
                            className={`flex-1 sm:flex-none min-h-[44px] px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 ${
                              checkoutData.deliveryLocation
                                ? 'bg-white border-emerald-300 text-emerald-700 hover:bg-emerald-50'
                                : 'bg-white border-gray-300 text-gray-800 hover:bg-gray-100'
                            }`}
                          >
                            {geoStatus === 'loading' ? (
                              <>
                                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                                <span>Obtendo localização...</span>
                              </>
                            ) : checkoutData.deliveryLocation ? (
                              <>
                                <Check className="w-4 h-4 shrink-0" />
                                <span>Atualizar localização</span>
                              </>
                            ) : (
                              <>
                                <LocateFixed className="w-4 h-4 shrink-0" />
                                <span>Usar minha localização atual</span>
                              </>
                            )}
                          </button>
                          {checkoutData.deliveryLocation && (
                            <button
                              type="button"
                              onClick={handleClearCurrentLocation}
                              className="min-h-[44px] px-3 rounded-xl border border-gray-200 bg-white text-xs font-medium text-gray-600 hover:bg-gray-50 transition-colors"
                              aria-label="Remover localização capturada"
                            >
                              Remover
                            </button>
                          )}
                        </div>
                      </div>

                      {checkoutData.deliveryLocation && (
                        <p className="text-[11px] font-medium text-emerald-700 flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
                          <span>
                            Coordenadas capturadas: {checkoutData.deliveryLocation.lat.toFixed(5)},{' '}
                            {checkoutData.deliveryLocation.lng.toFixed(5)}
                          </span>
                          {typeof checkoutData.deliveryLocation.accuracy === 'number' && (
                            <span className="text-gray-500">
                              (precisão aprox. ±{checkoutData.deliveryLocation.accuracy}m)
                            </span>
                          )}
                        </p>
                      )}

                      {geoStatus === 'error' && geoFeedback && (
                        <p className="text-[11px] text-amber-700 leading-snug">{geoFeedback}</p>
                      )}

                      <p className="text-[10px] text-gray-500 leading-relaxed flex items-start gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 shrink-0 mt-0.5 text-gray-400" />
                        <span>
                          Privacidade (LGPD): sua localização é opcional e usada exclusivamente para
                          facilitar a entrega deste pedido.
                        </span>
                      </p>
                    </div>
                  </div>
                )}

                <div className="space-y-4">
                  <h2 className="text-xs font-semibold text-gray-500 tracking-wider flex items-center gap-3">
                    <span className="w-6 h-px bg-gray-200"></span> 4. Forma de Pagamento
                  </h2>
                  <div className="grid grid-cols-3 gap-3">
                    {['Dinheiro', 'Pix', 'Cartão'].map(method => (
                      <button key={method} onClick={() => setCheckoutData({...checkoutData, paymentMethod: method})} className={`py-3.5 rounded-xl text-xs font-bold tracking-wider transition-all border-2 ${checkoutData.paymentMethod === method ? 'bg-gray-900 border-gray-900 text-white shadow-md' : 'bg-gray-50 border-transparent text-gray-500 hover:text-gray-900'}`}>{method}</button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Comprovante */}
              <div className="lg:sticky lg:top-32 bg-gray-50 rounded-3xl p-3 sm:p-5">
                <Receipt
                  storeName={settings.name}
                  logoUrl={settings.logoUrl}
                  storeInfo={[settings.city, settings.whatsapp].filter(Boolean).join(' · ')}
                  status="Aguardando confirmação"
                  method={checkoutData.method}
                  items={cart.map(i => ({ quantity: i.quantity, name: i.name, description: [i.chosenModifiers?.map(m => m.optionName).join(', '), i.observations].filter(Boolean).join(' — ') || undefined, unitPrice: i.finalPrice }))}
                  subtotal={cartSubtotal}
                  deliveryFee={deliveryFee}
                  total={cartTotal}
                  paymentMethod={checkoutData.paymentMethod}
                  paymentStatus="Pendente"
                  accentColor={settings.primaryColor}
                >
                  {checkoutData.method === 'delivery' &&
                    deliveryQuote.freeShippingThreshold > 0 &&
                    !deliveryQuote.outOfArea && (
                      <div className="mb-3 p-3 rounded-xl bg-white border border-gray-200 text-xs tabular-nums">
                        <p className={deliveryQuote.isFreeShipping ? 'font-semibold text-emerald-700' : 'font-semibold text-gray-700'}>
                          {deliveryQuote.isFreeShipping
                            ? 'Frete grátis garantido neste pedido!'
                            : `Faltam R$ ${(deliveryQuote.freeShippingRemaining || 0).toFixed(2).replace('.', ',')} para frete grátis`}
                        </p>
                      </div>
                    )}
                  <button
                    onClick={handleFinalizeOrder}
                    disabled={
                      isFinalizing ||
                      !storeOpenStatus.canOrderNow ||
                      !deliveryQuote.meetsMinOrder ||
                      deliveryQuote.outOfArea
                    }
                    className="w-full bg-black text-white py-4 rounded-2xl font-bold text-sm tracking-wider shadow-xl flex items-center justify-center gap-3 hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                    {!storeOpenStatus.canOrderNow
                      ? 'Loja fechada no momento'
                      : storeOpenStatus.requiresScheduling
                        ? 'Agendar Pedido'
                        : 'Finalizar Pedido'}
                  </button>
                </Receipt>
              </div>
            </div>
          )}
        </main>
      )}

      <StoreFooter store={settings} onOpenHours={() => setIsHoursModalOpen(true)} />

      {/* LIGHTBOX FULLSCREEN DE ZOOM DA IMAGEM DO PRODUTO */}
      {isLightboxOpen && selectedProduct && (
        <div
          className="fixed inset-0 z-[150] bg-black/92 backdrop-blur-sm flex flex-col"
          onClick={() => {
            setIsLightboxOpen(false);
            setLightboxScale(1);
          }}
        >
          <div
            className="px-4 sm:px-6 h-16 flex items-center justify-between gap-4 text-white border-b border-white/10 shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-sm font-semibold truncate">{selectedProduct.name}</p>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setLightboxScale((s) => Math.max(1, Number((s - 0.5).toFixed(2))))}
                disabled={lightboxScale <= 1}
                className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-35 flex items-center justify-center"
                aria-label="Diminuir zoom"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="px-2 text-xs font-mono font-semibold tabular-nums min-w-[48px] text-center">
                {Math.round(lightboxScale * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setLightboxScale((s) => Math.min(3, Number((s + 0.5).toFixed(2))))}
                disabled={lightboxScale >= 3}
                className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-35 flex items-center justify-center"
                aria-label="Aumentar zoom"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              {lightboxScale > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    setLightboxScale(1);
                    setLightboxOrigin({ x: 50, y: 50 });
                  }}
                  className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center"
                  aria-label="Resetar zoom"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setIsLightboxOpen(false);
                  setLightboxScale(1);
                }}
                className="w-9 h-9 ml-2 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center"
                aria-label="Fechar visualização ampliada"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="flex-1 flex items-center justify-center p-4 sm:p-8 overflow-hidden">
            <div
              onClick={(e) => {
                e.stopPropagation();
                const rect = e.currentTarget.getBoundingClientRect();
                const x = Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100));
                const y = Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100));
                setLightboxOrigin({ x, y });
                setLightboxScale((prev) => (prev > 1.1 ? 1 : 2.25));
              }}
              onMouseMove={(e) => {
                if (lightboxScale <= 1) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const x = Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100));
                const y = Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100));
                setLightboxOrigin({ x, y });
              }}
              className={`relative max-w-4xl max-h-[75vh] overflow-hidden rounded-xl bg-black/40 select-none ${
                lightboxScale > 1 ? 'cursor-zoom-out' : 'cursor-zoom-in'
              }`}
            >
              <img
                src={selectedProduct.imageUrl}
                alt={selectedProduct.name}
                referrerPolicy="no-referrer"
                style={{
                  transform: `scale(${lightboxScale})`,
                  transformOrigin: `${lightboxOrigin.x}% ${lightboxOrigin.y}%`,
                }}
                className="max-h-[75vh] max-w-[88vw] object-contain transition-transform duration-150 ease-out will-change-transform"
              />
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE FILTROS - CORREÇÃO BUG VISIBILIDADE */}
      {isFiltersModalOpen && (
        <div
          className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-xl flex items-end sm:items-center justify-center p-0 sm:p-6 animate-in fade-in duration-300"
          onClick={() => setIsFiltersModalOpen(false)}
        >
          <div
            className="bg-white rounded-t-3xl sm:rounded-2xl w-full max-w-md max-h-[90dvh] overflow-y-auto p-5 sm:p-8 pb-safe animate-in zoom-in-95 shadow-2xl border border-gray-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sm:hidden w-10 h-1 rounded-full bg-gray-200 mx-auto mb-4" />
            <header className="flex justify-between items-center mb-6 sm:mb-8">
              <h3 className="font-bold text-xl italic tracking-tight text-gray-900 flex items-center gap-3">
                <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="4" x2="4" y1="21" y2="14"/><line x1="4" x2="4" y1="10" y2="3"/><line x1="12" x2="12" y1="21" y2="12"/><line x1="12" x2="12" y1="8" y2="3"/><line x1="20" x2="20" y1="21" y2="16"/><line x1="20" x2="20" y1="12" y2="3"/><line x1="2" x2="6" y1="14" y2="14"/><line x1="10" x2="14" y1="8" y2="8"/><line x1="18" x2="22" y1="16" y2="16"/></svg>
                Filtrar Preço
              </h3>
              <button onClick={() => setIsFiltersModalOpen(false)} aria-label="Fechar filtros" className="w-10 h-10 flex items-center justify-center rounded-full bg-gray-50 text-2xl font-light text-gray-500 hover:text-black hover:bg-gray-100 transition-all">×</button>
            </header>
            
            <div className="space-y-8">
              <div>
                <div className="flex justify-between items-end mb-4">
                  <label className="text-xs font-semibold text-gray-500 tracking-wider">Preço Máximo</label>
                  <span className="font-bold text-xl text-blue-700 tabular-nums">R$ {priceFilter.toFixed(2).replace('.', ',')}</span>
                </div>
                <input 
                  type="range" 
                  min="0" 
                  max="1000" 
                  step="5"
                  value={priceFilter}
                  onChange={(e) => setPriceFilter(parseFloat(e.target.value))}
                  className="w-full h-2 bg-gray-100 rounded-lg appearance-none cursor-pointer accent-blue-700" 
                />
                <div className="flex justify-between text-xs font-medium text-gray-400 mt-3 tracking-wide">
                  <span>R$ 0,00</span>
                  <span>R$ 1.000,00</span>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <button 
                  onClick={() => setIsFiltersModalOpen(false)} 
                  className="w-full min-h-[48px] py-3.5 bg-gray-900 text-white rounded-2xl font-bold text-sm tracking-wider shadow-lg hover:bg-blue-700 hover:scale-[1.01] active:scale-95 transition-all"
                >
                  Aplicar Filtros
                </button>
                <button 
                  onClick={() => { setPriceFilter(1000); setIsFiltersModalOpen(false); }} 
                  className="w-full min-h-[48px] py-3.5 bg-gray-50 text-gray-600 rounded-2xl font-bold text-sm tracking-wider hover:text-gray-900 transition-all"
                >
                  Limpar Todos
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {isSuccessModalOpen && (
        <div
          className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-6 animate-in fade-in"
          onClick={() => setIsSuccessModalOpen(false)}
        >
          <div
            className="bg-white rounded-t-3xl sm:rounded-2xl w-full max-w-sm p-6 sm:p-8 pb-safe text-center animate-in zoom-in-95 shadow-2xl border border-gray-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sm:hidden w-10 h-1 rounded-full bg-gray-200 mx-auto mb-5" />
            <div className="w-20 h-20 bg-green-50 text-green-500 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-inner">
              <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M20 6 9 17l-5-5"/></svg>
            </div>
            <p className="text-xl font-bold text-gray-900 italic tracking-tight mb-2">Adicionado!</p>
            <p className="text-sm font-medium text-gray-500 mb-8">O item já está na sua sacola.</p>
            <div className="flex flex-col gap-3">
              <button onClick={() => setIsSuccessModalOpen(false)} className="w-full min-h-[48px] py-3.5 bg-gray-100 text-gray-700 rounded-2xl font-bold text-sm tracking-wider hover:bg-gray-200 transition-all">Continuar Comprando</button>
              <button onClick={() => { setIsSuccessModalOpen(false); setView('checkout'); setCheckoutStep('bag'); }} className="w-full min-h-[48px] py-3.5 bg-gray-900 text-white rounded-2xl font-bold text-sm tracking-wider shadow-md hover:bg-[var(--primary-color)] transition-all">Ver Minha Sacola</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
