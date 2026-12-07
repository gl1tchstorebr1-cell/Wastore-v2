import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Banknote,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  CreditCard,
  ExternalLink,
  EyeOff,
  GripVertical,
  Heart,
  Lock,
  MessageCircle,
  Minus,
  Plus,
  QrCode,
  RotateCcw,
  Share2,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Store,
  Tag,
  Trash2,
  Truck,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  BuilderDeviceMode,
  BuilderPageNode,
  BuilderSectionNode,
  BuilderSelectionTarget,
  StoreBuilderDocument,
} from '@shared';
import {
  buildOrderTrackingPath,
  buildOrderTrackingUrl,
  buildWhatsAppOrderMessage,
  buildWhatsAppSendUrl,
  formatAddressNumberInput,
  formatBrCepInput,
  formatBrPhoneInput,
  formatBrStateInput,
  generateOrderCode,
  isValidBrCep,
  isValidBrPhone,
  isValidBrState,
  onlyDigits,
} from '@rules';
import {
  applyDocumentScrollbarColor,
  ensureAllowedStoreFontLoaded,
} from '../../src/lib/applyStoreBranding';
import { useAppContext } from '../../store';
import {
  CartItem,
  Category,
  CheckoutData,
  ChosenModifier,
  Coupon,
  ModifierGroup,
  ModifierOption,
  OrderStatus,
  Product,
  Review,
  StoreSettings,
} from '../../types';
import { Receipt } from '../Receipt';
import { BuilderElementRenderer, type BuilderElementRenderContext } from './BuilderElementRenderer';

interface BuilderRendererProps {
  document: StoreBuilderDocument;
  storeOverride?: StoreSettings;
  productsOverride?: Product[];
  categoriesOverride?: Category[];
  reviewsOverride?: Review[];
  storeSlug?: string;
  mode: 'editor' | 'preview' | 'public';
  device?: BuilderDeviceMode;
  activePageId?: string;
  onActivePageChange?: (pageId: string) => void;
  selection?: BuilderSelectionTarget;
  onSelect?: (target: BuilderSelectionTarget) => void;
  onMoveSection?: (sectionId: string, direction: 'up' | 'down') => void;
  onDuplicateSection?: (sectionId: string) => void;
  onToggleSectionHidden?: (sectionId: string) => void;
  onDeleteSection?: (sectionId: string) => void;
  onDeleteElement?: (sectionId: string, elementId: string) => void;
  onInlineUpdateElementProps?: (
    sectionId: string,
    elementId: string,
    patch: Record<string, unknown>
  ) => void;
  onResizeSectionHeight?: (sectionId: string, elementId: string, nextHeight: number) => void;
  isDraggingFromCatalog?: boolean;
}

function formatMoney(value: number): string {
  return `R$ ${value.toFixed(2).replace('.', ',')}`;
}

function getDiscountPct(product: Product): number {
  if (product.promotionPrice && product.promotionPrice > 0 && product.promotionPrice < product.price) {
    return Math.round(((product.price - product.promotionPrice) / product.price) * 100);
  }
  return 0;
}

interface DropInsertionLineProps {
  id: string;
  active: boolean;
  label?: string;
}

const DropInsertionLine: React.FC<DropInsertionLineProps> = ({ id, active, label }) => {
  const { setNodeRef, isOver } = useDroppable({ id });
  if (!active) return null;

  return (
    <div
      ref={setNodeRef}
      className={`relative mx-3 transition-all duration-150 ${
        isOver ? 'h-12 my-2' : 'h-4 my-0.5'
      } flex items-center justify-center`}
    >
      <div
        className={`w-full rounded-full transition-all flex items-center justify-center ${
          isOver
            ? 'h-10 border-2 border-dashed border-blue-500 bg-blue-50/90 text-blue-700 text-xs font-semibold'
            : 'h-1 bg-blue-200/70'
        }`}
      >
        {isOver && <span>{label || 'Solte aqui para inserir nesta posição'}</span>}
      </div>
    </div>
  );
};

interface SortableCanvasSectionProps {
  section: BuilderSectionNode;
  sectionIndex: number;
  totalSections: number;
  pageId: string;
  mode: 'editor' | 'preview' | 'public';
  device: BuilderDeviceMode;
  maxWidth: number;
  selection: BuilderSelectionTarget;
  onSelect?: (target: BuilderSelectionTarget) => void;
  onMoveSection?: (sectionId: string, direction: 'up' | 'down') => void;
  onDuplicateSection?: (sectionId: string) => void;
  onToggleSectionHidden?: (sectionId: string) => void;
  onDeleteSection?: (sectionId: string) => void;
  onDeleteElement?: (sectionId: string, elementId: string) => void;
  onInlineUpdateElementProps?: (
    sectionId: string,
    elementId: string,
    patch: Record<string, unknown>
  ) => void;
  onResizeSectionHeight?: (sectionId: string, elementId: string, nextHeight: number) => void;
  renderCtx: BuilderElementRenderContext;
}

const SortableCanvasSection: React.FC<SortableCanvasSectionProps> = ({
  section,
  sectionIndex,
  totalSections,
  pageId,
  mode,
  device,
  maxWidth,
  selection,
  onSelect,
  onMoveSection,
  onDuplicateSection,
  onToggleSectionHidden,
  onDeleteSection,
  onDeleteElement,
  onInlineUpdateElementProps,
  onResizeSectionHeight,
  renderCtx,
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: section.id,
    disabled: mode !== 'editor' || section.locked,
    data: { kind: 'section', sectionId: section.id },
  });

  const isVisibleOnDevice = section.visibility[device] !== false;
  if ((section.hidden || !isVisibleOnDevice) && mode !== 'editor') {
    return null;
  }

  const isSectionSelected =
    selection?.kind === 'section' &&
    selection.sectionId === section.id &&
    selection.pageId === pageId;

  const hasSelectedElement =
    selection?.kind === 'element' &&
    selection.sectionId === section.id &&
    selection.pageId === pageId;

  const containerMaxWidth =
    section.settings.width === 'full'
      ? '100%'
      : section.settings.width === 'narrow'
        ? '840px'
        : `${maxWidth}px`;

  const layoutClass =
    section.settings.layout === 'grid-2'
      ? 'grid grid-cols-1 md:grid-cols-2'
      : section.settings.layout === 'grid-3'
        ? 'grid grid-cols-1 md:grid-cols-3'
        : section.settings.layout === 'grid-4'
          ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
          : 'flex flex-col';

  const resizableElement = section.elements.find(
    (el) => el.type === 'hero_banner' || el.type === 'spacer'
  );

  const handleResizePointerDown = (e: React.PointerEvent) => {
    if (!resizableElement || !onResizeSectionHeight) return;
    e.preventDefault();
    e.stopPropagation();
    const startY = e.clientY;
    const initialHeight =
      resizableElement.style.height || (resizableElement.type === 'spacer' ? 40 : 380);

    const onMove = (moveEvent: PointerEvent) => {
      const delta = moveEvent.clientY - startY;
      const minH = resizableElement.type === 'spacer' ? 12 : 200;
      const maxH = resizableElement.type === 'spacer' ? 240 : 680;
      const nextHeight = Math.round(Math.min(maxH, Math.max(minH, initialHeight + delta)));
      onResizeSectionHeight(section.id, resizableElement.id, nextHeight);
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  return (
    <section
      ref={setNodeRef}
      onClick={(e) => {
        if (mode === 'editor' && onSelect) {
          e.stopPropagation();
          onSelect({ kind: 'section', pageId, sectionId: section.id });
        }
      }}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.45 : section.hidden || !isVisibleOnDevice ? 0.42 : 1,
        backgroundColor:
          section.settings.backgroundColor && section.settings.backgroundColor !== 'transparent'
            ? section.settings.backgroundColor
            : undefined,
        paddingTop: `${section.settings.paddingTop}px`,
        paddingBottom: `${section.settings.paddingBottom}px`,
        paddingLeft: `${section.settings.paddingX}px`,
        paddingRight: `${section.settings.paddingX}px`,
        minHeight: section.settings.minHeight ? `${section.settings.minHeight}px` : undefined,
        borderRadius: section.settings.borderRadius ? `${section.settings.borderRadius}px` : undefined,
        borderBottom: section.settings.borderBottom
          ? `1px solid ${renderCtx.tokens.colors.border}`
          : undefined,
      }}
      className={`relative group/sec transition-shadow ${
        mode === 'editor'
          ? isSectionSelected
            ? 'ring-2 ring-blue-600 ring-inset z-10'
            : hasSelectedElement
              ? 'ring-1 ring-blue-400/70 ring-inset'
              : 'hover:ring-1 hover:ring-blue-400/60 hover:ring-inset'
          : ''
      }`}
    >
      {section.settings.backgroundImageUrl && (
        <>
          <img
            src={section.settings.backgroundImageUrl}
            alt=""
            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          />
          <div
            style={{
              backgroundColor: `rgba(0,0,0,${section.settings.backgroundOverlayOpacity ?? 0.35})`,
            }}
            className="absolute inset-0 pointer-events-none"
          />
        </>
      )}

      {/* Barra flutuante da seção no modo editor */}
      {mode === 'editor' && (
        <div
          className={`absolute top-2 right-2 z-30 flex items-center gap-1 px-1.5 py-1 rounded-lg bg-slate-900/95 text-white shadow-lg text-[11px] transition-opacity ${
            isSectionSelected
              ? 'opacity-100'
              : 'opacity-0 group-hover/sec:opacity-100 pointer-events-none group-hover/sec:pointer-events-auto'
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          {!section.locked ? (
            <button
              type="button"
              {...attributes}
              {...listeners}
              title="Arrastar seção"
              className="p-1 rounded hover:bg-white/15 cursor-grab active:cursor-grabbing"
            >
              <GripVertical className="w-3.5 h-3.5" />
            </button>
          ) : (
            <span title="Posição bloqueada" className="p-1 opacity-60">
              <Lock className="w-3 h-3" />
            </span>
          )}
          <span className="px-1.5 font-semibold truncate max-w-[130px]">{section.name}</span>
          {!section.locked && onMoveSection && (
            <>
              <button
                type="button"
                disabled={sectionIndex === 0}
                onClick={() => onMoveSection(section.id, 'up')}
                title="Mover para cima"
                className="p-1 rounded hover:bg-white/15 disabled:opacity-30"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={sectionIndex === totalSections - 1}
                onClick={() => onMoveSection(section.id, 'down')}
                title="Mover para baixo"
                className="p-1 rounded hover:bg-white/15 disabled:opacity-30"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
            </>
          )}
          {onDuplicateSection && (
            <button
              type="button"
              onClick={() => onDuplicateSection(section.id)}
              title="Duplicar seção"
              className="p-1 rounded hover:bg-white/15"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
          )}
          {onToggleSectionHidden && (
            <button
              type="button"
              onClick={() => onToggleSectionHidden(section.id)}
              title={section.hidden ? 'Mostrar seção' : 'Ocultar seção'}
              className="p-1 rounded hover:bg-white/15"
            >
              <EyeOff className="w-3.5 h-3.5" />
            </button>
          )}
          {!section.locked && onDeleteSection && (
            <button
              type="button"
              onClick={() => onDeleteSection(section.id)}
              title="Excluir seção"
              className="p-1 rounded hover:bg-red-500/80"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Aviso de visibilidade oculta no modo editor */}
      {mode === 'editor' && (section.hidden || !isVisibleOnDevice) && (
        <div className="absolute top-2 left-2 z-20 px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-bold">
          {section.hidden ? 'Seção oculta' : `Oculta em ${device}`}
        </div>
      )}

      <div
        style={{
          maxWidth: containerMaxWidth,
          gap: `${section.settings.gap}px`,
        }}
        className={`relative z-10 mx-auto w-full ${layoutClass}`}
      >
        {section.elements.map((el) => {
          const elVisible = !el.hidden && el.visibility[device] !== false;
          if (!elVisible && mode !== 'editor') return null;

          const isElSelected =
            selection?.kind === 'element' &&
            selection.sectionId === section.id &&
            selection.elementId === el.id;

          return (
            <div
              key={el.id}
              onClick={(e) => {
                if (mode === 'editor' && onSelect) {
                  e.stopPropagation();
                  onSelect({
                    kind: 'element',
                    pageId,
                    sectionId: section.id,
                    elementId: el.id,
                  });
                }
              }}
              className={`relative group/el transition-all ${
                mode === 'editor'
                  ? isElSelected
                    ? 'ring-2 ring-blue-500 rounded-lg'
                    : 'hover:ring-1 hover:ring-blue-400/50 rounded-lg'
                  : ''
              }`}
            >
              {mode === 'editor' && isElSelected && section.elements.length > 1 && onDeleteElement && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteElement(section.id, el.id);
                  }}
                  title="Remover elemento"
                  className="absolute -top-2.5 -right-2.5 z-30 w-6 h-6 rounded-full bg-red-600 text-white flex items-center justify-center shadow hover:bg-red-700"
                >
                  <X className="w-3 h-3" />
                </button>
              )}

              <BuilderElementRenderer
                element={el}
                ctx={{
                  ...renderCtx,
                  onInlineUpdateProps: onInlineUpdateElementProps
                    ? (elementId, patch) => onInlineUpdateElementProps(section.id, elementId, patch)
                    : undefined,
                }}
              />
            </div>
          );
        })}
      </div>

      {/* Alça visual de redimensionamento vertical para Hero e Espaçador */}
      {mode === 'editor' && isSectionSelected && resizableElement && onResizeSectionHeight && (
        <div
          onPointerDown={handleResizePointerDown}
          title="Arraste para ajustar a altura"
          className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 z-30 px-3 py-1 rounded-full bg-blue-600 text-white text-[10px] font-bold shadow cursor-ns-resize select-none"
        >
          ↕ Altura ({resizableElement.style.height || (resizableElement.type === 'spacer' ? 40 : 380)}px)
        </div>
      )}
    </section>
  );
};

export const BuilderRenderer: React.FC<BuilderRendererProps> = ({
  document: builderDoc,
  storeOverride,
  productsOverride,
  categoriesOverride,
  reviewsOverride,
  storeSlug,
  mode,
  device = 'desktop',
  activePageId,
  onActivePageChange,
  selection = null,
  onSelect,
  onMoveSection,
  onDuplicateSection,
  onToggleSectionHidden,
  onDeleteSection,
  onDeleteElement,
  onInlineUpdateElementProps,
  onResizeSectionHeight,
  isDraggingFromCatalog = false,
}) => {
  const {
    settings: globalSettings,
    products: globalProducts,
    categories: globalCategories,
    coupons,
    reviews: globalReviews,
    cart,
    addToCart,
    removeFromCart,
    updateCartQty,
    clearCart,
    createOrder,
  } = useAppContext();

  const store = storeOverride || globalSettings;
  const products = productsOverride ?? globalProducts;
  const categories = categoriesOverride ?? globalCategories;
  const reviews = reviewsOverride ?? globalReviews;
  const [internalPageId, setInternalPageId] = useState<string>(builderDoc.pages[0]?.id || 'page-home');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Tudo');
  const [wishlistIds, setWishlistIds] = useState<Set<string>>(() => new Set());

  // Estados da Página de Produto (PDP estilo Shopify em página completa)
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [activeGalleryIdx, setActiveGalleryIdx] = useState(0);
  const [detailQty, setDetailQty] = useState(1);
  const [selectedOptionsByGroup, setSelectedOptionsByGroup] = useState<Record<string, string[]>>({});
  const [pdpValidationHint, setPdpValidationHint] = useState<string | null>(null);
  const [copiedShareLink, setCopiedShareLink] = useState(false);

  // Estados de Zoom da Imagem do Produto (Lupa no hover + Lightbox fullscreen)
  const [isHoverZooming, setIsHoverZooming] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState<{ x: number; y: number }>({ x: 50, y: 50 });
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [lightboxScale, setLightboxScale] = useState<number>(1);
  const [lightboxOrigin, setLightboxOrigin] = useState<{ x: number; y: number }>({ x: 50, y: 50 });

  // Estados da Sacola e Checkout em 3 Etapas
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [activeStep, setActiveStep] = useState<1 | 2 | 3>(1);
  const [step1Done, setStep1Done] = useState(false);
  const [step2Done, setStep2Done] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [cepStatus, setCepStatus] = useState<'idle' | 'loading' | 'found' | 'not_found'>('idle');
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);
  const [orderCompleted, setOrderCompleted] = useState<{
    orderId: string;
    whatsappUrl: string;
    whatsappMessage: string;
    trackingPath: string;
    trackingUrl: string;
    snapshotItems: CartItem[];
    subtotal: number;
    deliveryFee: number;
    discount: number;
    total: number;
  } | null>(null);
  const [copiedOrderText, setCopiedOrderText] = useState(false);
  const [cartFeedbackToast, setCartFeedbackToast] = useState<string | null>(null);

  // Cupom de desconto real
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponFeedback, setCouponFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const [checkoutData, setCheckoutData] = useState<CheckoutData>({
    method: 'delivery',
    customerName: '',
    customerPhone: '',
    neighborhood: '',
    zipCode: '',
    number: '',
    street: '',
    complement: '',
    landmark: '',
    city: store.city || '',
    state: '',
    paymentMethod: 'Pix',
    changeFor: '',
    couponCode: '',
  });

  // Cor efetiva da barra de rolagem (cor personalizada no editor ou cor primária da loja)
  const effectiveScrollbarColor =
    builderDoc.tokens.colors.scrollbarColor || builderDoc.tokens.colors.primary;

  // Sincroniza a cor da barra de rolagem do documento na vitrine pública (e restaura ao sair)
  useEffect(() => {
    if (mode !== 'public') return;
    return applyDocumentScrollbarColor(effectiveScrollbarColor);
  }, [mode, effectiveScrollbarColor]);

  // Fecha o lightbox de zoom ao pressionar Esc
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

  // Carrega as fontes seguras configuradas nos Design Tokens
  useEffect(() => {
    ensureAllowedStoreFontLoaded(builderDoc.tokens.typography.headingFont);
    ensureAllowedStoreFontLoaded(builderDoc.tokens.typography.bodyFont);
    ensureAllowedStoreFontLoaded(builderDoc.tokens.typography.buttonFont);
  }, [
    builderDoc.tokens.typography.headingFont,
    builderDoc.tokens.typography.bodyFont,
    builderDoc.tokens.typography.buttonFont,
  ]);

  const effectivePageId = activePageId ?? internalPageId;
  const currentPage: BuilderPageNode = useMemo(() => {
    return (
      builderDoc.pages.find((p) => p.id === effectivePageId) ||
      builderDoc.pages.find((p) => p.systemKey === 'home') ||
      builderDoc.pages[0]
    );
  }, [builderDoc.pages, effectivePageId]);

  const handleNavigatePage = (pageIdOrSlug: string) => {
    const target = builderDoc.pages.find(
      (p) => p.id === pageIdOrSlug || p.slug === pageIdOrSlug || p.systemKey === pageIdOrSlug
    );
    if (!target) return;
    setSelectedProduct(null);
    setIsLightboxOpen(false);
    setLightboxScale(1);
    setIsCheckoutOpen(false);
    if (onActivePageChange) {
      onActivePageChange(target.id);
    } else {
      setInternalPageId(target.id);
    }
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleToggleWishlist = (productId: string) => {
    setWishlistIds((prev) => {
      const next = new Set(prev);
      if (next.has(productId)) next.delete(productId);
      else next.add(productId);
      return next;
    });
  };

  const openProductDetail = (product: Product, preselectedModifiers?: ChosenModifier[]) => {
    setSelectedProduct(product);
    setActiveGalleryIdx(0);
    setDetailQty(1);
    setPdpValidationHint(null);
    setCopiedShareLink(false);
    setIsHoverZooming(false);
    setZoomOrigin({ x: 50, y: 50 });
    setIsLightboxOpen(false);
    setLightboxScale(1);

    const initialMap: Record<string, string[]> = {};
    if (preselectedModifiers && preselectedModifiers.length > 0) {
      for (const group of product.modifiers || []) {
        const matchedOptIds = (group.options || [])
          .filter((opt) =>
            preselectedModifiers.some(
              (m) => m.groupName === group.name && m.optionName === opt.name
            )
          )
          .map((o) => o.id);
        if (matchedOptIds.length > 0) {
          initialMap[group.id] = matchedOptIds;
        }
      }
    }
    setSelectedOptionsByGroup(initialMap);

    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleCepInputChange = (rawValue: string) => {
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

  const toggleProductOption = (group: ModifierGroup, option: ModifierOption) => {
    if (option.inStock === false) return;
    setPdpValidationHint(null);
    setSelectedOptionsByGroup((prev) => {
      const current = prev[group.id] || [];
      const isSingle = group.max <= 1;
      if (isSingle) {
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

  const selectedProductChosenModifiers = useMemo((): ChosenModifier[] => {
    if (!selectedProduct) return [];
    const list: ChosenModifier[] = [];
    for (const group of selectedProduct.modifiers || []) {
      const chosenIds = selectedOptionsByGroup[group.id] || [];
      for (const opt of group.options || []) {
        if (chosenIds.includes(opt.id)) {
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

  const missingRequiredGroups = useMemo(() => {
    if (!selectedProduct) return [];
    return (selectedProduct.modifiers || [])
      .filter((group) => {
        if (group.min <= 0) return false;
        const chosen = selectedOptionsByGroup[group.id] || [];
        return chosen.length < group.min;
      })
      .map((g) => g.name);
  }, [selectedProduct, selectedOptionsByGroup]);

  const selectedProductUnitPrice = useMemo(() => {
    if (!selectedProduct) return 0;
    const base = selectedProduct.promotionPrice || selectedProduct.price;
    const extras = selectedProductChosenModifiers.reduce((acc, m) => acc + (m.price || 0), 0);
    return base + extras;
  }, [selectedProduct, selectedProductChosenModifiers]);

  const similarProducts = useMemo(() => {
    if (!selectedProduct) return [];
    const active = products.filter((p) => p.active && p.id !== selectedProduct.id);
    const sameCat = active.filter((p) => p.category === selectedProduct.category);
    const others = active.filter((p) => p.category !== selectedProduct.category);
    return [...sameCat, ...others].slice(0, 4);
  }, [selectedProduct, products]);

  const cartCount = useMemo(() => cart.reduce((acc, item) => acc + item.quantity, 0), [cart]);
  const cartSubtotal = useMemo(
    () => cart.reduce((acc, item) => acc + item.finalPrice * item.quantity, 0),
    [cart]
  );
  const deliveryFee = checkoutData.method === 'delivery' ? 7 : 0;

  const couponDiscount = useMemo(() => {
    if (!appliedCoupon || !appliedCoupon.active) return 0;
    if (appliedCoupon.discountType === 'percentage') {
      const raw = (cartSubtotal * appliedCoupon.discountValue) / 100;
      const capped =
        appliedCoupon.maxDiscountValue && appliedCoupon.maxDiscountValue > 0
          ? Math.min(raw, appliedCoupon.maxDiscountValue)
          : raw;
      return Math.min(cartSubtotal, capped);
    }
    return Math.min(cartSubtotal, appliedCoupon.discountValue);
  }, [appliedCoupon, cartSubtotal]);

  const cartTotal = Math.max(0, cartSubtotal - couponDiscount + deliveryFee);

  const handleApplyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      setAppliedCoupon(null);
      setCouponFeedback(null);
      return;
    }
    const found = coupons.find((c) => c.active && c.code.trim().toUpperCase() === code);
    if (!found) {
      setAppliedCoupon(null);
      setCouponFeedback({ ok: false, msg: 'Cupom inválido ou expirado.' });
      return;
    }
    if (found.quantity > 0 && found.usedCount >= found.quantity) {
      setAppliedCoupon(null);
      setCouponFeedback({ ok: false, msg: 'Este cupom atingiu o limite de usos.' });
      return;
    }
    setAppliedCoupon(found);
    setCheckoutData((prev) => ({ ...prev, couponCode: found.code }));
    setCouponFeedback({
      ok: true,
      msg:
        found.discountType === 'percentage'
          ? `Cupom ${found.code} aplicado (${found.discountValue}% OFF)`
          : `Cupom ${found.code} aplicado (${formatMoney(found.discountValue)} OFF)`,
    });
  };

  const handleQuickAddProduct = (product: Product, preselectedModifiers?: ChosenModifier[]) => {
    const requiredGroups = (product.modifiers || []).filter((g) => g.min > 0);
    const allRequiredSatisfied = requiredGroups.every((group) =>
      (preselectedModifiers || []).some((m) => m.groupName === group.name)
    );

    if (requiredGroups.length > 0 && !allRequiredSatisfied) {
      openProductDetail(product, preselectedModifiers);
      return;
    }

    const chosen = preselectedModifiers || [];
    const extras = chosen.reduce((acc, m) => acc + (m.price || 0), 0);
    const item: CartItem = {
      ...product,
      quantity: 1,
      finalPrice: (product.promotionPrice || product.price) + extras,
      chosenModifiers: chosen,
      observations: '',
    };
    addToCart(item);
    setCartFeedbackToast(`${product.name} adicionado à sacola`);
    setTimeout(() => setCartFeedbackToast(null), 2400);
  };

  const handlePdpAdd = (goDirectlyToCheckout: boolean) => {
    if (!selectedProduct) return;
    if (missingRequiredGroups.length > 0) {
      setPdpValidationHint(`Selecione: ${missingRequiredGroups.join(', ')}`);
      return;
    }
    const item: CartItem = {
      ...selectedProduct,
      quantity: detailQty,
      finalPrice: selectedProductUnitPrice,
      chosenModifiers: selectedProductChosenModifiers,
      observations: '',
    };
    addToCart(item);
    const addedName = selectedProduct.name;
    setSelectedProduct(null);
    setDetailQty(1);
    setSelectedOptionsByGroup({});
    if (goDirectlyToCheckout) {
      setIsCartOpen(false);
      setOrderCompleted(null);
      setCheckoutError(null);
      setActiveStep(step1Done ? (step2Done ? 3 : 2) : 1);
      setIsCheckoutOpen(true);
    } else {
      setCartFeedbackToast(`${addedName} adicionado à sacola`);
      setTimeout(() => setCartFeedbackToast(null), 2400);
    }
  };

  const openCheckoutFlow = () => {
    setIsCartOpen(false);
    setOrderCompleted(null);
    setCheckoutError(null);
    const step1Valid =
      checkoutData.customerName.trim().length >= 3 && isValidBrPhone(checkoutData.customerPhone);
    setActiveStep(step1Valid ? 2 : 1);
    setStep1Done(step1Valid);
    setStep2Done(false);
    setIsCheckoutOpen(true);
  };

  const validateStep1 = (): string | null => {
    const name = checkoutData.customerName.trim();
    if (name.length < 3 || !/[a-zA-ZÀ-ÿ]{2,}/.test(name)) {
      return 'Informe seu nome completo (mínimo 3 letras).';
    }
    if (!isValidBrPhone(checkoutData.customerPhone)) {
      return 'Informe um WhatsApp válido com DDD (10 ou 11 dígitos, ex: (11) 99999-9999).';
    }
    return null;
  };

  const validateStep2 = (): string | null => {
    if (checkoutData.method !== 'delivery') return null;
    if (!isValidBrCep(checkoutData.zipCode)) {
      return 'Informe um CEP válido com 8 dígitos (ex: 01001-000).';
    }
    if (checkoutData.street.trim().length < 3) {
      return 'Informe o endereço completo (Rua / Avenida).';
    }
    if (!checkoutData.number.trim()) {
      return 'Informe o número do endereço (ou S/N).';
    }
    if (checkoutData.neighborhood.trim().length < 2) {
      return 'Informe o bairro para a entrega.';
    }
    if (checkoutData.city.trim().length < 2) {
      return 'Informe a cidade para a entrega.';
    }
    if (checkoutData.state?.trim() && !isValidBrState(checkoutData.state)) {
      return 'Informe uma UF brasileira válida com 2 letras (ex: SP, RJ, PE).';
    }
    return null;
  };

  const handleContinueStep1 = () => {
    setCheckoutError(null);
    const err = validateStep1();
    if (err) {
      setCheckoutError(err);
      return;
    }
    setStep1Done(true);
    setActiveStep(2);
  };

  const handleContinueStep2 = () => {
    setCheckoutError(null);
    const err = validateStep2();
    if (err) {
      setCheckoutError(err);
      return;
    }
    setStep2Done(true);
    setActiveStep(3);
  };

  const handleFinalizeOrder = async () => {
    setCheckoutError(null);
    if (cart.length === 0) return;
    const step1Err = validateStep1();
    if (step1Err) {
      setActiveStep(1);
      setCheckoutError(step1Err);
      return;
    }
    const step2Err = validateStep2();
    if (step2Err) {
      setActiveStep(2);
      setCheckoutError(step2Err);
      return;
    }
    setIsSubmittingOrder(true);
    try {
      const orderId = generateOrderCode();
      const effectiveStoreSlug = storeSlug || store.subdomain || undefined;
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
              [checkoutData.city.trim(), checkoutData.state?.trim()].filter(Boolean).join('/'),
              checkoutData.zipCode.trim() ? `CEP ${checkoutData.zipCode.trim()}` : '',
            ]
              .filter(Boolean)
              .join(' - ')
          : undefined;

      const snapshotItems = [...cart];
      const trackingPath = buildOrderTrackingPath(orderId, effectiveStoreSlug);
      const trackingUrl = buildOrderTrackingUrl(orderId, effectiveStoreSlug);

      const whatsappMessage = buildWhatsAppOrderMessage({
        orderId,
        storeName: store.name,
        storeSlug: effectiveStoreSlug,
        customerName: checkoutData.customerName.trim(),
        customerPhone: checkoutData.customerPhone.trim(),
        method: checkoutData.method,
        address: addressLine,
        deliveryDetails,
        items: snapshotItems,
        subtotal: cartSubtotal,
        deliveryFee,
        discount: couponDiscount,
        couponCode: appliedCoupon?.code,
        total: cartTotal,
        paymentMethod: checkoutData.paymentMethod,
        changeFor: checkoutData.changeFor,
        trackingUrl,
      });

      const whatsappUrl = buildWhatsAppSendUrl(store.whatsapp, whatsappMessage);

      await createOrder({
        id: orderId,
        store_id: store.id,
        storeSlug: effectiveStoreSlug,
        storeName: store.name,
        storeWhatsapp: store.whatsapp,
        storeLogoUrl: store.logoUrl,
        storePrimaryColor: builderDoc.tokens.colors.primary || store.primaryColor,
        customerName: checkoutData.customerName.trim(),
        customerPhone: checkoutData.customerPhone.trim(),
        deliveryFee,
        discount: couponDiscount,
        address: addressLine,
        deliveryDetails,
        totalValue: cartSubtotal,
        finalValue: cartTotal,
        items: snapshotItems,
        method: checkoutData.method,
        paymentMethod: checkoutData.paymentMethod,
        changeFor: checkoutData.changeFor?.trim() || undefined,
        couponCode: appliedCoupon?.code,
        status: OrderStatus.NOVO,
      });

      setOrderCompleted({
        orderId,
        whatsappUrl,
        whatsappMessage,
        trackingPath,
        trackingUrl,
        snapshotItems,
        subtotal: cartSubtotal,
        deliveryFee,
        discount: couponDiscount,
        total: cartTotal,
      });
      clearCart();
      setAppliedCoupon(null);
      setCouponInput('');
      setCouponFeedback(null);
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : 'Erro ao finalizar pedido.');
    } finally {
      setIsSubmittingOrder(false);
    }
  };

  const renderCtx: BuilderElementRenderContext = {
    mode,
    device,
    tokens: builderDoc.tokens,
    store,
    products,
    categories,
    coupons,
    reviews,
    pages: builderDoc.pages,
    activePageId: currentPage?.id || '',
    cartCount,
    searchQuery,
    selectedCategory,
    wishlistIds,
    onSearchChange: (q) => {
      setSearchQuery(q);
      if (selectedProduct && q.trim().length > 0) {
        setSelectedProduct(null);
      }
    },
    onSelectCategory: (cat) => {
      setSelectedCategory(cat);
      if (selectedProduct) {
        setSelectedProduct(null);
      }
    },
    onNavigatePage: handleNavigatePage,
    onSelectProduct: openProductDetail,
    onQuickAddProduct: handleQuickAddProduct,
    onToggleWishlist: handleToggleWishlist,
    onOpenCart: () => {
      setCheckoutError(null);
      setIsCartOpen(true);
    },
  };

  const tokenCssVars: React.CSSProperties = {
    backgroundColor: builderDoc.tokens.colors.background,
    color: builderDoc.tokens.colors.textPrimary,
    fontFamily: `'${builderDoc.tokens.typography.bodyFont}', sans-serif`,
    ['--primary-color' as string]: builderDoc.tokens.colors.primary,
    ['--builder-primary' as string]: builderDoc.tokens.colors.primary,
    ['--builder-secondary' as string]: builderDoc.tokens.colors.secondary,
    ['--builder-accent' as string]: builderDoc.tokens.colors.accent,
    ['--builder-bg' as string]: builderDoc.tokens.colors.background,
    ['--builder-surface' as string]: builderDoc.tokens.colors.surface,
    ['--scrollbar-thumb' as string]: effectiveScrollbarColor,
    ['--scrollbar-thumb-hover' as string]: effectiveScrollbarColor,
  };

  const sectionIds = currentPage ? currentPage.sections.map((s) => s.id) : [];

  // Separa seções de cabeçalho e rodapé para a Página Completa do Produto manter o chrome da loja
  const { pdpHeaderSections, pdpFooterSections } = useMemo(() => {
    const homePage =
      builderDoc.pages.find((p) => p.systemKey === 'home') || builderDoc.pages[0];
    const sourceSections = currentPage?.sections || [];
    const fallbackSections = homePage?.sections || [];

    const isHeaderSec = (s: BuilderSectionNode) =>
      s.elements.some((el) => el.type === 'announcement_bar' || el.type === 'store_header');
    const isFooterSec = (s: BuilderSectionNode) =>
      s.elements.some((el) => el.type === 'store_footer');

    const headers = sourceSections.filter(isHeaderSec);
    const footers = sourceSections.filter(isFooterSec);
    return {
      pdpHeaderSections: headers.length > 0 ? headers : fallbackSections.filter(isHeaderSec),
      pdpFooterSections: footers.length > 0 ? footers : fallbackSections.filter(isFooterSec),
    };
  }, [builderDoc.pages, currentPage]);

  const galleryImages = useMemo(() => {
    if (!selectedProduct) return [];
    const list = [selectedProduct.imageUrl, ...(selectedProduct.galleryUrls || [])].filter(Boolean);
    return Array.from(new Set(list));
  }, [selectedProduct]);

  const isViewingProductPage = Boolean(selectedProduct && mode !== 'editor');
  const activeProductImage =
    galleryImages[activeGalleryIdx] || selectedProduct?.imageUrl || '';

  const handleProductImageMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100));
    setZoomOrigin({ x, y });
  };

  const openImageLightbox = () => {
    setLightboxScale(1);
    setLightboxOrigin({ x: 50, y: 50 });
    setIsLightboxOpen(true);
  };

  const handleLightboxZoomStep = (delta: number) => {
    setLightboxScale((prev) => {
      const next = Number((prev + delta).toFixed(2));
      return Math.min(3, Math.max(1, next));
    });
  };

  const handleLightboxImageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100));
    setLightboxOrigin({ x, y });
    setLightboxScale((prev) => (prev > 1.1 ? 1 : 2.25));
  };

  const handleLightboxMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (lightboxScale <= 1) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100));
    setLightboxOrigin({ x, y });
  };

  return (
    <div
      style={tokenCssVars}
      onClick={() => mode === 'editor' && onSelect?.(null)}
      className="min-h-full w-full relative transition-colors"
    >
      {/* Toast de feedback do carrinho */}
      {cartFeedbackToast && mode !== 'editor' && (
        <div
          style={{
            backgroundColor: builderDoc.tokens.colors.secondary,
            color: '#FFFFFF',
          }}
          className="fixed bottom-4 left-3 right-3 sm:left-auto sm:right-5 sm:bottom-5 sm:max-w-sm z-[140] px-4 py-3 rounded-xl shadow-xl flex items-center justify-between gap-3 text-xs font-semibold"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <ShoppingBag className="w-4 h-4 shrink-0" />
            <span className="truncate">{cartFeedbackToast}</span>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="underline font-bold shrink-0 py-1"
          >
            Ver sacola
          </button>
        </div>
      )}

      {/* =====================================================================
          PÁGINA COMPLETA DO PRODUTO (INTEGRADA NA LOJA — SEM POPUP)
         ===================================================================== */}
      {isViewingProductPage && selectedProduct ? (
        <div className="min-h-screen flex flex-col">
          {/* Cabeçalho da loja preservado */}
          <div>
            {pdpHeaderSections.map((section, idx) => (
              <SortableCanvasSection
                key={`pdp-header-${section.id}`}
                section={section}
                sectionIndex={idx}
                totalSections={pdpHeaderSections.length}
                pageId={currentPage?.id || 'pdp'}
                mode={mode}
                device={device}
                maxWidth={builderDoc.tokens.layout.maxWidth}
                selection={null}
                renderCtx={renderCtx}
              />
            ))}
          </div>

          {/* Conteúdo principal da Página do Produto */}
          <main
            style={{
              maxWidth: `${builderDoc.tokens.layout.maxWidth}px`,
            }}
            className="w-full mx-auto px-3 sm:px-6 lg:px-8 pt-5 pb-24 sm:py-10 flex-1 space-y-10 sm:space-y-12"
          >
            {/* Breadcrumb + Voltar */}
            <div
              style={{ borderColor: builderDoc.tokens.colors.border }}
              className="pb-4 border-b flex flex-wrap items-center justify-between gap-3"
            >
              <nav
                aria-label="Navegação estrutural"
                className="flex items-center gap-1.5 text-xs text-slate-500 overflow-x-auto scrollbar-hide"
              >
                <button
                  type="button"
                  onClick={() => setSelectedProduct(null)}
                  className="hover:underline shrink-0"
                >
                  Início
                </button>
                <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory(selectedProduct.category);
                    setSelectedProduct(null);
                  }}
                  className="hover:underline shrink-0"
                >
                  {selectedProduct.category}
                </button>
                <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                <span className="font-semibold text-slate-900 truncate">
                  {selectedProduct.name}
                </span>
              </nav>

              <button
                type="button"
                onClick={() => setSelectedProduct(null)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-950 transition-colors shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Voltar à vitrine
              </button>
            </div>

            {/* Grid principal 2 colunas estilo Shopify */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-start">
              {/* Coluna Esquerda: Galeria com Zoom Lupa + Ampliar Fullscreen */}
              <div className="space-y-3 lg:sticky lg:top-24">
                <div
                  style={{
                    borderColor: builderDoc.tokens.colors.border,
                    borderRadius: `${builderDoc.tokens.layout.cardRadius}px`,
                  }}
                  onMouseEnter={() => setIsHoverZooming(true)}
                  onMouseLeave={() => {
                    setIsHoverZooming(false);
                    setZoomOrigin({ x: 50, y: 50 });
                  }}
                  onMouseMove={handleProductImageMouseMove}
                  onClick={openImageLightbox}
                  className="group/img relative aspect-square bg-[#FAFAFA] border overflow-hidden cursor-zoom-in select-none"
                >
                  <img
                    src={activeProductImage}
                    alt={selectedProduct.name}
                    referrerPolicy="no-referrer"
                    style={{
                      transform: isHoverZooming ? 'scale(2.15)' : 'scale(1)',
                      transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                    }}
                    className="w-full h-full object-cover transition-transform duration-150 ease-out will-change-transform"
                  />

                  {(getDiscountPct(selectedProduct) > 0 || selectedProduct.onOffer) && (
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded bg-[#111827] text-white text-[11px] font-bold uppercase tracking-wider tabular-nums pointer-events-none">
                      {getDiscountPct(selectedProduct) > 0
                        ? `${getDiscountPct(selectedProduct)}% OFF`
                        : 'OFERTA'}
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openImageLightbox();
                    }}
                    aria-label="Ampliar imagem do produto"
                    className="absolute bottom-3 right-3 px-3 py-1.5 rounded-lg bg-white/95 text-slate-900 border border-slate-200 shadow-sm text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-white transition-colors"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                    <span>Ampliar</span>
                  </button>
                </div>

                <p className="text-[11px] text-slate-400 hidden sm:block">
                  Passe o mouse sobre a foto para dar zoom ou clique para ampliar em tela cheia.
                </p>

                {galleryImages.length > 1 && (
                  <div className="flex gap-2.5 overflow-x-auto pb-1">
                    {galleryImages.map((img, i) => (
                      <button
                        key={img}
                        type="button"
                        onClick={() => setActiveGalleryIdx(i)}
                        style={{
                          borderColor:
                            activeGalleryIdx === i
                              ? builderDoc.tokens.colors.primary
                              : builderDoc.tokens.colors.border,
                        }}
                        className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden border-2 shrink-0 bg-slate-50 transition-all"
                      >
                        <img
                          src={img}
                          alt={`${selectedProduct.name} - foto ${i + 1}`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Coluna Direita: Info + Variações + CTAs */}
              <div className="space-y-5">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <h1
                      style={{
                        fontFamily: `'${builderDoc.tokens.typography.headingFont}', sans-serif`,
                      }}
                      className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight leading-tight"
                    >
                      {selectedProduct.name}
                    </h1>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleWishlist(selectedProduct.id)}
                        className="w-10 h-10 rounded-full border border-slate-200 flex items-center justify-center text-slate-600 hover:text-rose-500"
                        aria-label="Favoritar"
                      >
                        <Heart
                          className={`w-4 h-4 ${
                            wishlistIds.has(selectedProduct.id)
                              ? 'fill-rose-500 text-rose-500'
                              : ''
                          }`}
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(window.location.href).catch(() => undefined);
                          setCopiedShareLink(true);
                          setTimeout(() => setCopiedShareLink(false), 1800);
                        }}
                        className="w-10 h-10 rounded-full border border-slate-200 flex items-center justify-center text-slate-600 hover:text-slate-900"
                        aria-label="Compartilhar"
                        title={copiedShareLink ? 'Link copiado!' : 'Compartilhar link'}
                      >
                        {copiedShareLink ? (
                          <Check className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <Share2 className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-400 mt-1.5">
                    {selectedProduct.brand || selectedProduct.category}
                  </p>
                </div>

                {/* Preço */}
                <div className="space-y-1 tabular-nums">
                  {selectedProduct.promotionPrice &&
                    selectedProduct.promotionPrice < selectedProduct.price && (
                      <p className="text-sm text-slate-400 line-through">
                        {formatMoney(selectedProduct.price)}
                      </p>
                    )}
                  <p className="text-3xl sm:text-4xl font-extrabold tracking-tight">
                    {formatMoney(selectedProductUnitPrice)}
                  </p>
                  <p className="text-xs text-slate-500">
                    Aceita parcelamento. Combine a forma de pagamento no WhatsApp.
                  </p>
                </div>

                {/* Seletor de Variações & Cores */}
                {selectedProduct.modifiers && selectedProduct.modifiers.length > 0 && (
                  <div
                    className="space-y-4 pt-3 border-t"
                    style={{ borderColor: builderDoc.tokens.colors.border }}
                  >
                    {selectedProduct.modifiers.map((group) => {
                      const chosenIds = selectedOptionsByGroup[group.id] || [];
                      const hasColorDots =
                        group.displayType === 'color_swatch' ||
                        group.options.some((o) => Boolean(o.colorHex));
                      return (
                        <div key={group.id} className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-800">
                              {group.name}
                            </span>
                            <span className="text-[11px] text-slate-400">
                              {group.min > 0 ? 'Obrigatório' : 'Opcional'}
                              {group.max > 1 ? ` · até ${group.max}` : ''}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {group.options.map((opt) => {
                              const isSelected = chosenIds.includes(opt.id);
                              const outOfStock = opt.inStock === false;
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  disabled={outOfStock}
                                  onClick={() => toggleProductOption(group, opt)}
                                  style={{
                                    borderColor: isSelected
                                      ? builderDoc.tokens.colors.primary
                                      : builderDoc.tokens.colors.border,
                                    backgroundColor: isSelected
                                      ? `${builderDoc.tokens.colors.primary}10`
                                      : '#FFFFFF',
                                  }}
                                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border-2 text-xs font-semibold transition-all ${
                                    outOfStock
                                      ? 'opacity-40 line-through cursor-not-allowed'
                                      : 'hover:border-slate-400'
                                  }`}
                                >
                                  {hasColorDots && opt.colorHex && (
                                    <span
                                      className="w-4 h-4 rounded-full border border-slate-300 shrink-0"
                                      style={{ backgroundColor: opt.colorHex }}
                                    />
                                  )}
                                  <span>{opt.name}</span>
                                  {opt.price > 0 && (
                                    <span className="text-[11px] text-slate-500 tabular-nums">
                                      +{formatMoney(opt.price)}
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

                {/* Quantidade */}
                <div className="space-y-2">
                  <span className="text-xs font-bold text-slate-800 block">Quantidade</span>
                  <div
                    style={{ borderColor: builderDoc.tokens.colors.border }}
                    className="inline-flex items-center gap-2 px-1.5 py-1 rounded-xl border bg-white"
                  >
                    <button
                      type="button"
                      onClick={() => setDetailQty((q) => Math.max(1, q - 1))}
                      className="w-10 h-10 flex items-center justify-center text-slate-600 hover:text-slate-950"
                      aria-label="Diminuir quantidade"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="font-bold text-sm tabular-nums w-7 text-center">
                      {detailQty}
                    </span>
                    <button
                      type="button"
                      onClick={() => setDetailQty((q) => q + 1)}
                      className="w-10 h-10 flex items-center justify-center text-slate-600 hover:text-slate-950"
                      aria-label="Aumentar quantidade"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Aviso de variação obrigatória faltando */}
                {(missingRequiredGroups.length > 0 || pdpValidationHint) && (
                  <p className="text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-3 py-2 rounded-lg">
                    {pdpValidationHint || `Selecione: ${missingRequiredGroups.join(', ')}`}
                  </p>
                )}

                {/* Botões ADICIONAR AO CARRINHO (outline) + COMPRAR AGORA (cor da loja) */}
                <div className="space-y-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => handlePdpAdd(false)}
                    style={{
                      borderColor: builderDoc.tokens.colors.border,
                      borderRadius: `${builderDoc.tokens.buttons.radius}px`,
                      height: '48px',
                    }}
                    className="w-full border font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 bg-white hover:bg-slate-50 transition-colors"
                  >
                    <ShoppingCart className="w-4 h-4" />
                    ADICIONAR AO CARRINHO
                  </button>

                  <button
                    type="button"
                    onClick={() => handlePdpAdd(true)}
                    style={{
                      backgroundColor: builderDoc.tokens.colors.primary,
                      color: builderDoc.tokens.buttons.textColor,
                      borderRadius: `${builderDoc.tokens.buttons.radius}px`,
                      height: '48px',
                      opacity: missingRequiredGroups.length > 0 ? 0.65 : 1,
                    }}
                    className="w-full font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 hover:brightness-95 transition-all"
                  >
                    <MessageCircle className="w-4 h-4" />
                    COMPRAR AGORA
                  </button>
                </div>

                {/* Selo PIX e garantias */}
                <div className="space-y-2.5 pt-2">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-200 text-[11px] font-semibold text-slate-700">
                    <QrCode className="w-3.5 h-3.5 text-emerald-700" />
                    Aceitamos PIX
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Compra finalizada pelo WhatsApp: você confere o pedido no carrinho e informa seus dados no checkout.
                  </p>
                  <div
                    style={{ borderColor: builderDoc.tokens.colors.border }}
                    className="pt-3 border-t space-y-1.5 text-xs text-slate-600"
                  >
                    <p className="flex items-center gap-2">
                      <Truck className="w-3.5 h-3.5 text-slate-400" />
                      Envio rápido e seguro para toda a região
                    </p>
                    <p className="flex items-center gap-2">
                      <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
                      Respondemos em poucos minutos pelo WhatsApp
                    </p>
                  </div>
                </div>

                {/* Descrição */}
                {selectedProduct.description && (
                  <div
                    style={{ borderColor: builderDoc.tokens.colors.border }}
                    className="pt-4 border-t space-y-1.5"
                  >
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                      Descrição
                    </h2>
                    <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                      {selectedProduct.description}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Produtos similares */}
            {similarProducts.length > 0 && (
              <section
                style={{ borderColor: builderDoc.tokens.colors.border }}
                className="pt-10 border-t space-y-6"
              >
                <h2
                  style={{
                    fontFamily: `'${builderDoc.tokens.typography.headingFont}', sans-serif`,
                  }}
                  className="text-xl font-bold text-center"
                >
                  Produtos similares
                </h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-5">
                  {similarProducts.map((sim) => {
                    const simPrice = sim.promotionPrice || sim.price;
                    const simDisc = getDiscountPct(sim);
                    return (
                      <div
                        key={sim.id}
                        onClick={() => openProductDetail(sim)}
                        style={{ borderColor: builderDoc.tokens.colors.border }}
                        className="border rounded-xl overflow-hidden bg-white cursor-pointer hover:shadow-md transition-shadow flex flex-col"
                      >
                        <div className="relative aspect-square bg-[#FAFAFA]">
                          <img
                            src={sim.imageUrl}
                            alt={sim.name}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                          {simDisc > 0 && (
                            <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-[#111827] text-white text-[9px] font-bold">
                              {simDisc}% OFF
                            </span>
                          )}
                        </div>
                        <div className="p-3 flex-1 flex flex-col">
                          <span className="text-[10px] font-bold uppercase text-slate-400 truncate">
                            {sim.brand || sim.category}
                          </span>
                          <p className="text-xs font-semibold line-clamp-2 mt-0.5">
                            {sim.name}
                          </p>
                          <p className="mt-auto pt-2 text-sm font-extrabold tabular-nums">
                            {formatMoney(simPrice)}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </main>

          {/* Barra fixa de compra rápida no mobile (thumb-zone) */}
          {mode === 'public' && (
            <div className="sm:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-slate-200 px-3 py-2.5 pb-safe flex items-center justify-between gap-2.5 shadow-[0_-4px_20px_rgba(15,23,42,0.08)]">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                  Total ({detailQty}x)
                </p>
                <p className="text-base font-extrabold text-slate-950 tabular-nums leading-tight">
                  {formatMoney(selectedProductUnitPrice * detailQty)}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handlePdpAdd(false)}
                  aria-label="Adicionar à sacola"
                  style={{
                    borderColor: builderDoc.tokens.colors.border,
                    borderRadius: `${builderDoc.tokens.buttons.radius}px`,
                  }}
                  className="w-11 h-11 border bg-white text-slate-900 flex items-center justify-center shrink-0"
                >
                  <ShoppingCart className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handlePdpAdd(true)}
                  style={{
                    backgroundColor: builderDoc.tokens.colors.primary,
                    color: builderDoc.tokens.buttons.textColor,
                    borderRadius: `${builderDoc.tokens.buttons.radius}px`,
                    opacity: missingRequiredGroups.length > 0 ? 0.65 : 1,
                  }}
                  className="h-11 px-4 font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  Comprar agora
                </button>
              </div>
            </div>
          )}

          {/* Rodapé da loja preservado */}
          <div>
            {pdpFooterSections.map((section, idx) => (
              <SortableCanvasSection
                key={`pdp-footer-${section.id}`}
                section={section}
                sectionIndex={idx}
                totalSections={pdpFooterSections.length}
                pageId={currentPage?.id || 'pdp'}
                mode={mode}
                device={device}
                maxWidth={builderDoc.tokens.layout.maxWidth}
                selection={null}
                renderCtx={renderCtx}
              />
            ))}
          </div>
        </div>
      ) : (
        <SortableContext items={sectionIds} strategy={verticalListSortingStrategy}>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: `${builderDoc.tokens.layout.sectionGap}px`,
            }}
          >
            {currentPage?.sections.map((section, idx) => (
              <React.Fragment key={section.id}>
                {mode === 'editor' && (
                  <DropInsertionLine
                    id={`drop-index-${idx}`}
                    active={isDraggingFromCatalog}
                    label={`Inserir antes de "${section.name}"`}
                  />
                )}
                <SortableCanvasSection
                  section={section}
                  sectionIndex={idx}
                  totalSections={currentPage.sections.length}
                  pageId={currentPage.id}
                  mode={mode}
                  device={device}
                  maxWidth={builderDoc.tokens.layout.maxWidth}
                  selection={selection}
                  onSelect={onSelect}
                  onMoveSection={onMoveSection}
                  onDuplicateSection={onDuplicateSection}
                  onToggleSectionHidden={onToggleSectionHidden}
                  onDeleteSection={onDeleteSection}
                  onDeleteElement={onDeleteElement}
                  onInlineUpdateElementProps={onInlineUpdateElementProps}
                  onResizeSectionHeight={onResizeSectionHeight}
                  renderCtx={renderCtx}
                />
              </React.Fragment>
            ))}

            {mode === 'editor' && (
              <DropInsertionLine
                id={`drop-index-${currentPage?.sections.length ?? 0}`}
                active={isDraggingFromCatalog || (currentPage?.sections.length ?? 0) === 0}
                label="Solte aqui para adicionar ao final da página"
              />
            )}
          </div>
        </SortableContext>
      )}

      {/* =====================================================================
          LIGHTBOX FULLSCREEN DE ZOOM DA IMAGEM DO PRODUTO
         ===================================================================== */}
      {isLightboxOpen && selectedProduct && mode !== 'editor' && (
        <div
          className="fixed inset-0 z-[150] bg-black/92 backdrop-blur-sm flex flex-col"
          onClick={() => {
            setIsLightboxOpen(false);
            setLightboxScale(1);
          }}
        >
          {/* Barra de controles do Zoom */}
          <div
            className="px-4 sm:px-6 h-16 flex items-center justify-between gap-4 text-white border-b border-white/10 shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate">{selectedProduct.name}</p>
              {galleryImages.length > 1 && (
                <p className="text-[11px] text-white/60 tabular-nums">
                  Foto {activeGalleryIdx + 1} de {galleryImages.length}
                </p>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => handleLightboxZoomStep(-0.5)}
                disabled={lightboxScale <= 1}
                className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-35 flex items-center justify-center transition-colors"
                aria-label="Diminuir zoom"
                title="Diminuir zoom"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="px-2 text-xs font-mono font-semibold tabular-nums min-w-[48px] text-center">
                {Math.round(lightboxScale * 100)}%
              </span>
              <button
                type="button"
                onClick={() => handleLightboxZoomStep(0.5)}
                disabled={lightboxScale >= 3}
                className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-35 flex items-center justify-center transition-colors"
                aria-label="Aumentar zoom"
                title="Aumentar zoom"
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
                  className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
                  aria-label="Resetar zoom"
                  title="Resetar zoom"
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
                className="w-9 h-9 ml-2 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors"
                aria-label="Fechar visualização ampliada"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Palco central da imagem ampliada */}
          <div className="flex-1 relative flex items-center justify-center p-4 sm:p-8 overflow-hidden">
            {galleryImages.length > 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxScale(1);
                  setActiveGalleryIdx((idx) =>
                    idx === 0 ? galleryImages.length - 1 : idx - 1
                  );
                }}
                className="absolute left-3 sm:left-6 z-10 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors"
                aria-label="Foto anterior"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}

            <div
              onClick={(e) => {
                e.stopPropagation();
                handleLightboxImageClick(e);
              }}
              onMouseMove={handleLightboxMouseMove}
              className={`relative max-w-4xl max-h-[75vh] overflow-hidden rounded-xl bg-black/40 select-none ${
                lightboxScale > 1 ? 'cursor-zoom-out' : 'cursor-zoom-in'
              }`}
            >
              <img
                src={activeProductImage}
                alt={selectedProduct.name}
                referrerPolicy="no-referrer"
                style={{
                  transform: `scale(${lightboxScale})`,
                  transformOrigin: `${lightboxOrigin.x}% ${lightboxOrigin.y}%`,
                }}
                className="max-h-[75vh] max-w-[88vw] object-contain transition-transform duration-150 ease-out will-change-transform"
              />
            </div>

            {galleryImages.length > 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxScale(1);
                  setActiveGalleryIdx((idx) => (idx + 1) % galleryImages.length);
                }}
                className="absolute right-3 sm:right-6 z-10 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors"
                aria-label="Próxima foto"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
          </div>

          {/* Miniaturas no rodapé do Lightbox */}
          {galleryImages.length > 1 && (
            <div
              className="px-4 py-3 border-t border-white/10 flex items-center justify-center gap-2 overflow-x-auto shrink-0"
              onClick={(e) => e.stopPropagation()}
            >
              {galleryImages.map((img, i) => (
                <button
                  key={img}
                  type="button"
                  onClick={() => {
                    setActiveGalleryIdx(i);
                    setLightboxScale(1);
                  }}
                  className={`w-14 h-14 rounded-lg overflow-hidden border-2 shrink-0 transition-opacity ${
                    activeGalleryIdx === i
                      ? 'border-white opacity-100'
                      : 'border-transparent opacity-50 hover:opacity-80'
                  }`}
                >
                  <img
                    src={img}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          DRAWER LATERAL DA SACOLA
         ===================================================================== */}
      {isCartOpen && mode !== 'editor' && (
        <div
          className="fixed inset-0 z-[125] bg-black/60 backdrop-blur-sm flex justify-end"
          onClick={() => setIsCartOpen(false)}
        >
          <div
            style={{
              backgroundColor: builderDoc.tokens.colors.background,
              color: builderDoc.tokens.colors.textPrimary,
              borderColor: builderDoc.tokens.colors.border,
            }}
            className="w-full max-w-md h-full border-l shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{ borderColor: builderDoc.tokens.colors.border }}
              className="px-4 sm:px-5 py-3.5 sm:py-4 border-b flex items-center justify-between gap-2"
            >
              <h3 className="font-bold text-base">Sua Sacola ({cartCount})</h3>
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                aria-label="Fechar sacola"
                className="w-10 h-10 rounded-xl opacity-70 hover:opacity-100 hover:bg-black/5 flex items-center justify-center shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
              {cart.length === 0 ? (
                <div className="py-16 text-center opacity-60 space-y-2">
                  <ShoppingBag className="w-10 h-10 mx-auto" />
                  <p className="text-sm font-semibold">Sua sacola está vazia</p>
                </div>
              ) : (
                cart.map((item, idx) => (
                  <div
                    key={idx}
                    style={{
                      backgroundColor: builderDoc.tokens.colors.surface,
                      borderColor: builderDoc.tokens.colors.border,
                    }}
                    className="p-3 rounded-xl border flex items-start gap-3"
                  >
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-14 h-14 sm:w-16 sm:h-16 rounded-lg object-cover shrink-0 bg-white"
                    />
                    <div className="flex-1 min-w-0 space-y-2">
                      <div>
                        <p className="text-sm font-bold line-clamp-2 leading-snug">{item.name}</p>
                        {item.chosenModifiers && item.chosenModifiers.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mt-1">
                            {item.chosenModifiers.map((m, mi) => (
                              <span
                                key={mi}
                                className="inline-flex items-center gap-1 text-[11px] text-slate-600 bg-white border border-slate-200 px-1.5 py-0.5 rounded"
                              >
                                {m.colorHex && (
                                  <span
                                    className="w-2.5 h-2.5 rounded-full border border-slate-300"
                                    style={{ backgroundColor: m.colorHex }}
                                  />
                                )}
                                {m.groupName}: {m.optionName}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <p
                          style={{ color: builderDoc.tokens.colors.primary }}
                          className="text-sm font-bold tabular-nums"
                        >
                          {formatMoney(item.finalPrice * item.quantity)}
                        </p>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => updateCartQty(idx, -1)}
                            aria-label="Diminuir quantidade"
                            className="w-9 h-9 rounded-lg border bg-white flex items-center justify-center font-bold"
                          >
                            -
                          </button>
                          <span className="text-xs font-bold w-6 text-center tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(idx, 1)}
                            aria-label="Aumentar quantidade"
                            className="w-9 h-9 rounded-lg border bg-white flex items-center justify-center font-bold"
                          >
                            +
                          </button>
                          <button
                            type="button"
                            onClick={() => removeFromCart(idx)}
                            aria-label="Remover item"
                            className="w-9 h-9 text-red-500 hover:bg-red-50 rounded-lg flex items-center justify-center"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {cart.length > 0 && (
              <div
                style={{ borderColor: builderDoc.tokens.colors.border }}
                className="p-4 sm:p-5 pb-safe border-t space-y-3"
              >
                <div className="flex justify-between text-sm font-bold tabular-nums">
                  <span>Subtotal</span>
                  <span>{formatMoney(cartSubtotal)}</span>
                </div>
                <button
                  type="button"
                  onClick={openCheckoutFlow}
                  style={{
                    backgroundColor: builderDoc.tokens.colors.primary,
                    color: builderDoc.tokens.buttons.textColor,
                    borderRadius: `${builderDoc.tokens.buttons.radius}px`,
                    minHeight: `${Math.max(44, builderDoc.tokens.buttons.height)}px`,
                  }}
                  className="w-full font-bold text-sm flex items-center justify-center gap-2 hover:brightness-95"
                >
                  Finalizar compra
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          CHECKOUT EM 3 ETAPAS ESTILO SHOPIFY (FULLSCREEN CLEAN)
         ===================================================================== */}
      {isCheckoutOpen && mode !== 'editor' && (
        <div className="fixed inset-0 z-[130] bg-[#F8FAFC] text-slate-900 overflow-y-auto">
          {/* Barra superior minimalista */}
          <header className="bg-white border-b border-slate-200 px-3 sm:px-8 h-16 flex items-center sticky top-0 z-20">
            <div className="w-full max-w-5xl mx-auto flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                {store.logoUrl ? (
                  <img
                    src={store.logoUrl}
                    alt={store.name}
                    className="w-8 h-8 rounded-lg object-cover border border-slate-200 shrink-0"
                  />
                ) : (
                  <div
                    style={{ backgroundColor: builderDoc.tokens.colors.primary }}
                    className="w-8 h-8 rounded-lg text-white flex items-center justify-center shrink-0"
                  >
                    <Store className="w-4 h-4" />
                  </div>
                )}
                <span className="font-extrabold text-sm sm:text-base uppercase tracking-tight truncate">
                  {store.name}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsCheckoutOpen(false)}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-2 text-xs font-semibold text-slate-600 hover:text-slate-950 shrink-0 whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Voltar à loja
              </button>
            </div>
          </header>

          <main className="max-w-5xl mx-auto px-3 sm:px-6 py-5 sm:py-12 pb-safe">
            {orderCompleted ? (
              <div className="max-w-xl mx-auto bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
                <div className="text-center space-y-2">
                  <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                    <Check className="w-7 h-7" />
                  </div>
                  <h2 className="text-xl font-extrabold">Pedido #{orderCompleted.orderId} registrado!</h2>
                  <p className="text-sm text-slate-500">
                    Envie agora a confirmação pelo WhatsApp para agilizar o atendimento da {store.name}.
                  </p>
                </div>

                <Receipt
                  storeName={store.name}
                  logoUrl={store.logoUrl}
                  storeInfo={[store.city, store.whatsapp].filter(Boolean).join(' · ')}
                  status="Aguardando confirmação"
                  method={checkoutData.method}
                  items={orderCompleted.snapshotItems.map((i) => ({
                    quantity: i.quantity,
                    name: i.name,
                    description:
                      i.chosenModifiers && i.chosenModifiers.length > 0
                        ? i.chosenModifiers.map((m) => `${m.groupName}: ${m.optionName}`).join(' · ')
                        : undefined,
                    unitPrice: i.finalPrice,
                  }))}
                  subtotal={orderCompleted.subtotal}
                  deliveryFee={orderCompleted.deliveryFee}
                  discount={orderCompleted.discount}
                  total={orderCompleted.total}
                  paymentMethod={checkoutData.paymentMethod}
                  paymentStatus="Pendente"
                  accentColor={builderDoc.tokens.colors.primary}
                />

                <div className="space-y-2.5">
                  <a
                    href={orderCompleted.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ backgroundColor: builderDoc.tokens.colors.primary }}
                    className="w-full h-12 rounded-xl text-white font-bold text-sm flex items-center justify-center gap-2 hover:brightness-95 transition-all"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Abrir pedido no WhatsApp
                    <ArrowRight className="w-4 h-4" />
                  </a>
                  <Link
                    to={orderCompleted.trackingPath}
                    onClick={() => setIsCheckoutOpen(false)}
                    className="w-full h-11 rounded-xl border border-slate-300 bg-slate-900 text-white text-xs font-bold flex items-center justify-center gap-2 hover:bg-slate-800 transition-colors"
                  >
                    <Truck className="w-4 h-4" />
                    Acompanhar status do pedido
                    <ExternalLink className="w-3.5 h-3.5 opacity-75" />
                  </Link>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(orderCompleted.whatsappMessage).catch(() => undefined);
                        setCopiedOrderText(true);
                        setTimeout(() => setCopiedOrderText(false), 1800);
                      }}
                      className="h-10 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center justify-center gap-1.5"
                    >
                      {copiedOrderText ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedOrderText ? 'Copiado!' : 'Copiar resumo'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsCheckoutOpen(false)}
                      className="h-10 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Voltar à loja
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_0.95fr] gap-8 items-start">
                {/* Coluna Esquerda: Stepper em 3 etapas */}
                <div className="space-y-4">
                  {checkoutError && (
                    <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                      {checkoutError}
                    </div>
                  )}

                  {/* ETAPA 1 — Seus dados */}
                  <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span
                          style={{
                            backgroundColor:
                              step1Done && activeStep !== 1
                                ? builderDoc.tokens.colors.primary
                                : activeStep === 1
                                  ? '#111827'
                                  : '#E2E8F0',
                            color:
                              step1Done || activeStep === 1 ? '#FFFFFF' : '#64748B',
                          }}
                          className="w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center shrink-0"
                        >
                          {step1Done && activeStep !== 1 ? <Check className="w-3.5 h-3.5" /> : '1'}
                        </span>
                        <div>
                          <h3 className="text-sm font-bold text-slate-900">Seus dados</h3>
                          {step1Done && activeStep !== 1 && (
                            <p className="text-xs text-slate-500 mt-0.5">
                              {checkoutData.customerName} · {checkoutData.customerPhone}
                            </p>
                          )}
                        </div>
                      </div>
                      {step1Done && activeStep !== 1 && (
                        <button
                          type="button"
                          onClick={() => setActiveStep(1)}
                          className="text-xs font-semibold text-slate-500 hover:text-slate-900 underline"
                        >
                          Editar
                        </button>
                      )}
                    </div>

                    {activeStep === 1 && (() => {
                      const phoneDigits = onlyDigits(checkoutData.customerPhone);
                      const phoneValid = isValidBrPhone(checkoutData.customerPhone);
                      return (
                        <div className="mt-5 space-y-4">
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <label className="text-xs font-semibold text-slate-700">
                                Nome completo *
                              </label>
                              <span className="text-[11px] text-slate-400">
                                Mínimo 3 letras
                              </span>
                            </div>
                            <input
                              type="text"
                              maxLength={80}
                              autoComplete="name"
                              value={checkoutData.customerName}
                              onChange={(e) =>
                                setCheckoutData({ ...checkoutData, customerName: e.target.value })
                              }
                              placeholder="Ex.: Maria Silva"
                              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-base sm:text-sm outline-none focus:border-slate-500"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <label className="text-xs font-semibold text-slate-700">
                                WhatsApp com DDD *
                              </label>
                              <span
                                className={`text-[11px] font-semibold tabular-nums ${
                                  phoneValid
                                    ? 'text-emerald-600'
                                    : phoneDigits.length > 0
                                      ? 'text-amber-600'
                                      : 'text-slate-400'
                                }`}
                              >
                                {phoneDigits.length}/11 dígitos
                              </span>
                            </div>
                            <input
                              type="tel"
                              inputMode="numeric"
                              maxLength={15}
                              autoComplete="tel-national"
                              value={checkoutData.customerPhone}
                              onChange={(e) =>
                                setCheckoutData({
                                  ...checkoutData,
                                  customerPhone: formatBrPhoneInput(e.target.value),
                                })
                              }
                              placeholder="(11) 99999-9999"
                              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-base sm:text-sm tabular-nums outline-none focus:border-slate-500"
                            />
                            <p className="text-[11px] text-slate-400">
                              Digite DDD + número (10 dígitos para fixo ou 11 para celular).
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={handleContinueStep1}
                            style={{ backgroundColor: builderDoc.tokens.colors.primary }}
                            className="w-full h-11 rounded-xl text-white font-bold text-sm hover:brightness-95 transition-all"
                          >
                            Continuar
                          </button>
                        </div>
                      );
                    })()}
                  </div>

                  {/* ETAPA 2 — Entrega */}
                  <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span
                          style={{
                            backgroundColor:
                              step2Done && activeStep !== 2
                                ? builderDoc.tokens.colors.primary
                                : activeStep === 2
                                  ? '#111827'
                                  : '#E2E8F0',
                            color:
                              step2Done || activeStep === 2 ? '#FFFFFF' : '#64748B',
                          }}
                          className="w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center shrink-0"
                        >
                          {step2Done && activeStep !== 2 ? <Check className="w-3.5 h-3.5" /> : '2'}
                        </span>
                        <div>
                          <h3 className="text-sm font-bold text-slate-900">Entrega</h3>
                          {step2Done && activeStep !== 2 && (
                            <p className="text-xs text-slate-500 mt-0.5">
                              {checkoutData.method === 'pickup'
                                ? 'Retirada na loja'
                                : `${checkoutData.street}, ${checkoutData.number} — ${checkoutData.neighborhood}`}
                            </p>
                          )}
                        </div>
                      </div>
                      {step2Done && activeStep !== 2 && (
                        <button
                          type="button"
                          onClick={() => setActiveStep(2)}
                          className="text-xs font-semibold text-slate-500 hover:text-slate-900 underline"
                        >
                          Editar
                        </button>
                      )}
                    </div>

                    {activeStep === 2 && (() => {
                      const cepDigits = onlyDigits(checkoutData.zipCode);
                      const cepValid = isValidBrCep(checkoutData.zipCode);
                      const ufValue = checkoutData.state || '';
                      const ufValid = !ufValue || isValidBrState(ufValue);
                      return (
                        <div className="mt-5 space-y-4">
                          <div className="grid grid-cols-2 gap-3">
                            <button
                              type="button"
                              onClick={() => setCheckoutData({ ...checkoutData, method: 'delivery' })}
                              style={{
                                borderColor:
                                  checkoutData.method === 'delivery'
                                    ? builderDoc.tokens.colors.primary
                                    : '#E2E8F0',
                                backgroundColor:
                                  checkoutData.method === 'delivery'
                                    ? `${builderDoc.tokens.colors.primary}0D`
                                    : '#FFFFFF',
                              }}
                              className="p-3.5 rounded-xl border-2 text-left transition-all"
                            >
                              <Truck className="w-4 h-4 mb-1.5" />
                              <p className="text-xs font-bold">Entrega</p>
                              <p className="text-[11px] text-slate-500">Receber no endereço</p>
                            </button>

                            <button
                              type="button"
                              onClick={() => setCheckoutData({ ...checkoutData, method: 'pickup' })}
                              style={{
                                borderColor:
                                  checkoutData.method === 'pickup'
                                    ? builderDoc.tokens.colors.primary
                                    : '#E2E8F0',
                                backgroundColor:
                                  checkoutData.method === 'pickup'
                                    ? `${builderDoc.tokens.colors.primary}0D`
                                    : '#FFFFFF',
                              }}
                              className="p-3.5 rounded-xl border-2 text-left transition-all"
                            >
                              <Store className="w-4 h-4 mb-1.5" />
                              <p className="text-xs font-bold">Retirada</p>
                              <p className="text-[11px] text-slate-500">Retirar na loja</p>
                            </button>
                          </div>

                          {checkoutData.method === 'delivery' && (
                            <div className="space-y-3">
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <div className="space-y-1">
                                  <div className="flex items-center justify-between">
                                    <label className="text-[11px] font-semibold text-slate-600">
                                      CEP *
                                    </label>
                                    <span
                                      className={`text-[10px] font-semibold tabular-nums ${
                                        cepValid
                                          ? 'text-emerald-600'
                                          : cepDigits.length > 0
                                            ? 'text-amber-600'
                                            : 'text-slate-400'
                                      }`}
                                    >
                                      {cepDigits.length}/8 dígitos
                                    </span>
                                  </div>
                                  <input
                                    type="text"
                                    inputMode="numeric"
                                    maxLength={9}
                                    autoComplete="postal-code"
                                    placeholder="00000-000"
                                    value={checkoutData.zipCode}
                                    onChange={(e) => handleCepInputChange(e.target.value)}
                                    className="w-full min-h-[44px] sm:min-h-[40px] px-3 rounded-xl border border-slate-200 text-base sm:text-sm tabular-nums outline-none focus:border-slate-500"
                                  />
                                  {cepStatus === 'loading' && (
                                    <p className="text-[10px] text-slate-400">Buscando CEP...</p>
                                  )}
                                  {cepStatus === 'found' && (
                                    <p className="text-[10px] text-emerald-600 font-medium">
                                      Endereço preenchido pelo CEP
                                    </p>
                                  )}
                                  {cepStatus === 'not_found' && (
                                    <p className="text-[10px] text-amber-600">
                                      CEP não localizado — preencha manualmente
                                    </p>
                                  )}
                                </div>

                                <div className="sm:col-span-2 space-y-1">
                                  <label className="text-[11px] font-semibold text-slate-600 block">
                                    Endereço (Rua / Av.) *
                                  </label>
                                  <input
                                    type="text"
                                    maxLength={120}
                                    autoComplete="street-address"
                                    placeholder="Ex.: Rua das Flores"
                                    value={checkoutData.street}
                                    onChange={(e) =>
                                      setCheckoutData({ ...checkoutData, street: e.target.value })
                                    }
                                    className="w-full min-h-[44px] sm:min-h-[40px] px-3 rounded-xl border border-slate-200 text-base sm:text-sm outline-none focus:border-slate-500"
                                  />
                                </div>
                              </div>

                              <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 gap-3">
                                <div className="space-y-1">
                                  <div className="flex items-center justify-between gap-1">
                                    <label className="text-[11px] font-semibold text-slate-600">
                                      Número *
                                    </label>
                                    <span className="text-[10px] text-slate-400">123 / S/N</span>
                                  </div>
                                  <input
                                    type="text"
                                    maxLength={10}
                                    placeholder="123"
                                    value={checkoutData.number}
                                    onChange={(e) =>
                                      setCheckoutData({
                                        ...checkoutData,
                                        number: formatAddressNumberInput(e.target.value),
                                      })
                                    }
                                    className="w-full min-h-[44px] sm:min-h-[40px] px-3 rounded-xl border border-slate-200 text-base sm:text-sm tabular-nums outline-none focus:border-slate-500"
                                  />
                                </div>
                                <div className="col-span-1 sm:col-span-2 space-y-1">
                                  <label className="text-[11px] font-semibold text-slate-600 block">
                                    Complemento
                                  </label>
                                  <input
                                    type="text"
                                    maxLength={60}
                                    placeholder="Apto, bloco, casa (opcional)"
                                    value={checkoutData.complement}
                                    onChange={(e) =>
                                      setCheckoutData({ ...checkoutData, complement: e.target.value })
                                    }
                                    className="w-full min-h-[44px] sm:min-h-[40px] px-3 rounded-xl border border-slate-200 text-base sm:text-sm outline-none focus:border-slate-500"
                                  />
                                </div>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <div className="space-y-1">
                                  <label className="text-[11px] font-semibold text-slate-600 block">
                                    Bairro *
                                  </label>
                                  <input
                                    type="text"
                                    maxLength={80}
                                    placeholder="Seu bairro"
                                    value={checkoutData.neighborhood}
                                    onChange={(e) =>
                                      setCheckoutData({ ...checkoutData, neighborhood: e.target.value })
                                    }
                                    className="w-full min-h-[44px] sm:min-h-[40px] px-3 rounded-xl border border-slate-200 text-base sm:text-sm outline-none focus:border-slate-500"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <label className="text-[11px] font-semibold text-slate-600 block">
                                    Cidade *
                                  </label>
                                  <input
                                    type="text"
                                    maxLength={80}
                                    placeholder="Sua cidade"
                                    value={checkoutData.city}
                                    onChange={(e) =>
                                      setCheckoutData({ ...checkoutData, city: e.target.value })
                                    }
                                    className="w-full min-h-[44px] sm:min-h-[40px] px-3 rounded-xl border border-slate-200 text-base sm:text-sm outline-none focus:border-slate-500"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <div className="flex items-center justify-between">
                                    <label className="text-[11px] font-semibold text-slate-600">
                                      UF
                                    </label>
                                    <span
                                      className={`text-[10px] font-semibold tabular-nums ${
                                        ufValue.length === 2
                                          ? ufValid
                                            ? 'text-emerald-600'
                                            : 'text-red-600'
                                          : 'text-slate-400'
                                      }`}
                                    >
                                      {ufValue.length}/2 letras
                                    </span>
                                  </div>
                                  <input
                                    type="text"
                                    placeholder="SP"
                                    maxLength={2}
                                    value={ufValue}
                                    onChange={(e) =>
                                      setCheckoutData({
                                        ...checkoutData,
                                        state: formatBrStateInput(e.target.value),
                                      })
                                    }
                                    className="w-full min-h-[44px] sm:min-h-[40px] px-3 rounded-xl border border-slate-200 text-base sm:text-sm uppercase outline-none focus:border-slate-500"
                                  />
                                </div>
                              </div>

                              <div className="space-y-1">
                                <label className="text-[11px] font-semibold text-slate-600 block">
                                  Ponto de referência (opcional)
                                </label>
                                <input
                                  type="text"
                                  maxLength={120}
                                  placeholder="Ex.: Próximo à padaria central"
                                  value={checkoutData.landmark}
                                  onChange={(e) =>
                                    setCheckoutData({ ...checkoutData, landmark: e.target.value })
                                  }
                                  className="w-full min-h-[44px] sm:min-h-[40px] px-3 rounded-xl border border-slate-200 text-base sm:text-sm outline-none focus:border-slate-500"
                                />
                              </div>
                            </div>
                          )}

                          <button
                            type="button"
                            onClick={handleContinueStep2}
                            style={{ backgroundColor: builderDoc.tokens.colors.primary }}
                            className="w-full h-11 rounded-xl text-white font-bold text-sm hover:brightness-95 transition-all"
                          >
                            Continuar para pagamento
                          </button>
                        </div>
                      );
                    })()}
                  </div>

                  {/* ETAPA 3 — Pagamento */}
                  <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs">
                    <div className="flex items-center gap-3">
                      <span
                        style={{
                          backgroundColor: activeStep === 3 ? '#111827' : '#E2E8F0',
                          color: activeStep === 3 ? '#FFFFFF' : '#64748B',
                        }}
                        className="w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center shrink-0"
                      >
                        3
                      </span>
                      <h3 className="text-sm font-bold text-slate-900">Pagamento</h3>
                    </div>

                    {activeStep === 3 && (
                      <div className="mt-5 space-y-4">
                        <div className="space-y-2">
                          {[
                            { id: 'Pix', label: 'Pix', hint: 'Aprovação instantânea', icon: QrCode },
                            {
                              id: 'Cartão de crédito',
                              label: 'Cartão de crédito',
                              hint: 'Combine o parcelamento no WhatsApp',
                              icon: CreditCard,
                            },
                            {
                              id: 'Cartão de débito',
                              label: 'Cartão de débito',
                              hint: 'Na entrega ou retirada',
                              icon: CreditCard,
                            },
                            {
                              id: 'Dinheiro',
                              label: 'Dinheiro',
                              hint: 'Pagamento na entrega/retirada',
                              icon: Banknote,
                            },
                          ].map((pm) => {
                            const Icon = pm.icon;
                            const active = checkoutData.paymentMethod === pm.id;
                            return (
                              <button
                                key={pm.id}
                                type="button"
                                onClick={() =>
                                  setCheckoutData({ ...checkoutData, paymentMethod: pm.id })
                                }
                                style={{
                                  borderColor: active
                                    ? builderDoc.tokens.colors.primary
                                    : '#E2E8F0',
                                  backgroundColor: active
                                    ? `${builderDoc.tokens.colors.primary}0B`
                                    : '#FFFFFF',
                                }}
                                className="w-full px-4 py-3 rounded-xl border-2 flex items-center justify-between gap-3 text-left transition-all"
                              >
                                <div className="flex items-center gap-3">
                                  <Icon className="w-4 h-4 text-slate-600 shrink-0" />
                                  <div>
                                    <p className="text-xs font-bold text-slate-900">{pm.label}</p>
                                    <p className="text-[11px] text-slate-500">{pm.hint}</p>
                                  </div>
                                </div>
                                <span
                                  style={{
                                    borderColor: active
                                      ? builderDoc.tokens.colors.primary
                                      : '#CBD5E1',
                                    backgroundColor: active
                                      ? builderDoc.tokens.colors.primary
                                      : 'transparent',
                                  }}
                                  className="w-4 h-4 rounded-full border-2 flex items-center justify-center"
                                >
                                  {active && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                                </span>
                              </button>
                            );
                          })}
                        </div>

                        {checkoutData.paymentMethod === 'Dinheiro' && (
                          <input
                            type="text"
                            placeholder="Precisa de troco para quanto? (opcional)"
                            value={checkoutData.changeFor}
                            onChange={(e) =>
                              setCheckoutData({ ...checkoutData, changeFor: e.target.value })
                            }
                            className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm outline-none focus:border-slate-500"
                          />
                        )}

                        <button
                          type="button"
                          disabled={isSubmittingOrder}
                          onClick={() => void handleFinalizeOrder()}
                          style={{ backgroundColor: builderDoc.tokens.colors.primary }}
                          className="w-full h-12 rounded-xl text-white font-bold text-sm flex items-center justify-center gap-2 hover:brightness-95 transition-all disabled:opacity-50"
                        >
                          <MessageCircle className="w-4 h-4" />
                          {isSubmittingOrder
                            ? 'Registrando pedido...'
                            : 'Enviar pedido pelo WhatsApp'}
                          <ArrowRight className="w-4 h-4" />
                        </button>

                        <p className="text-[11px] text-slate-400 text-center leading-relaxed">
                          Seus dados são utilizados apenas para concluir e entregar o pedido conforme a LGPD.
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Coluna Direita: Resumo do pedido sticky com cupom real */}
                <aside className="lg:sticky lg:top-24 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-5">
                  <h3 className="text-sm font-bold text-slate-900">Resumo do pedido</h3>

                  <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                    {cart.map((item, idx) => (
                      <div key={idx} className="flex items-start gap-3">
                        <div className="relative shrink-0">
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            className="w-14 h-14 rounded-xl object-cover border border-slate-200 bg-slate-50"
                          />
                          <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-slate-900 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                            {item.quantity}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-slate-900 line-clamp-2">
                            {item.name}
                          </p>
                          {item.chosenModifiers && item.chosenModifiers.length > 0 && (
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              {item.chosenModifiers
                                .map((m) => `${m.groupName}: ${m.optionName}`)
                                .join(' · ')}
                            </p>
                          )}
                        </div>
                        <p className="text-xs font-bold text-slate-900 tabular-nums shrink-0">
                          {formatMoney(item.finalPrice * item.quantity)}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Cupom de desconto real */}
                  <div className="pt-4 border-t border-slate-200 space-y-2">
                    <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5 text-slate-400" />
                      Cupom de desconto
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                        placeholder="Digite o código"
                        className="flex-1 min-w-0 min-h-[44px] sm:min-h-[38px] px-3 rounded-xl border border-slate-200 text-base sm:text-xs font-mono uppercase outline-none focus:border-slate-500"
                      />
                      <button
                        type="button"
                        onClick={handleApplyCoupon}
                        className="px-4 min-h-[44px] sm:min-h-[38px] rounded-xl border border-slate-300 bg-slate-50 text-xs font-bold text-slate-800 hover:bg-slate-100 shrink-0"
                      >
                        Aplicar
                      </button>
                    </div>
                    {couponFeedback && (
                      <div className="flex items-center justify-between gap-2">
                        <p
                          className={`text-[11px] font-semibold ${
                            couponFeedback.ok ? 'text-emerald-700' : 'text-red-600'
                          }`}
                        >
                          {couponFeedback.msg}
                        </p>
                        {appliedCoupon && (
                          <button
                            type="button"
                            onClick={() => {
                              setAppliedCoupon(null);
                              setCouponInput('');
                              setCouponFeedback(null);
                            }}
                            className="text-[11px] text-slate-400 hover:text-slate-700 underline"
                          >
                            Remover
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Totais */}
                  <div className="pt-4 border-t border-slate-200 space-y-2 text-xs tabular-nums">
                    <div className="flex justify-between text-slate-600">
                      <span>Subtotal</span>
                      <span>{formatMoney(cartSubtotal)}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Frete</span>
                      <span>{deliveryFee === 0 ? 'Grátis' : formatMoney(deliveryFee)}</span>
                    </div>
                    {couponDiscount > 0 && (
                      <div className="flex justify-between text-emerald-700 font-semibold">
                        <span>Desconto ({appliedCoupon?.code})</span>
                        <span>-{formatMoney(couponDiscount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-base font-extrabold text-slate-950 pt-2 border-t border-slate-200">
                      <span>Total</span>
                      <span>{formatMoney(cartTotal)}</span>
                    </div>
                  </div>
                </aside>
              </div>
            )}
          </main>
        </div>
      )}
    </div>
  );
};
