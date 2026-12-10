import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  CreditCard,
  Heart,
  Image as ImageIcon,
  Instagram,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  Play,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  Star,
  Store,
  Tag,
  Ticket,
  Truck,
  X,
} from 'lucide-react';
import type {
  BuilderDesignTokens,
  BuilderDeviceMode,
  BuilderElementNode,
  BuilderPageNode,
} from '@shared';
import { DEFAULT_BUILDER_EFFECTS_TOKENS } from '@validation';
import { RevealText } from '../../src/components/ui/reveal-text';
import type { Category, ChosenModifier, Coupon, Product, Review, StoreSettings } from '../../types';

export interface BuilderElementRenderContext {
  mode: 'editor' | 'preview' | 'public';
  device: BuilderDeviceMode;
  tokens: BuilderDesignTokens;
  store: StoreSettings;
  products: Product[];
  categories: Category[];
  coupons: Coupon[];
  reviews: Review[];
  pages: BuilderPageNode[];
  activePageId: string;
  cartCount: number;
  searchQuery: string;
  selectedCategory: string;
  wishlistIds?: Set<string>;
  effectsReplayKey?: number;
  immediateReveal?: boolean;
  onSearchChange: (value: string) => void;
  onSelectCategory: (category: string) => void;
  onNavigatePage: (pageIdOrSlug: string) => void;
  onSelectProduct: (product: Product, preselectedModifiers?: ChosenModifier[]) => void;
  onQuickAddProduct: (product: Product, preselectedModifiers?: ChosenModifier[]) => void;
  onToggleWishlist?: (productId: string) => void;
  onOpenCart: () => void;
  onInlineUpdateProps?: (elementId: string, patch: Record<string, unknown>) => void;
}

interface BuilderElementRendererProps {
  element: BuilderElementNode;
  ctx: BuilderElementRenderContext;
}

interface SwatchOptionRef {
  groupId: string;
  groupName: string;
  optionId: string;
  optionName: string;
  colorHex: string;
  price: number;
  inStock: boolean;
}

function formatPrice(val: number): string {
  return `R$ ${val.toFixed(2).replace('.', ',')}`;
}

function getButtonRadius(tokens: BuilderDesignTokens, overrideShape?: string): string {
  const shape = overrideShape || tokens.buttons.shape;
  if (shape === 'pill') return '9999px';
  if (shape === 'square') return '4px';
  return `${tokens.buttons.radius}px`;
}

function getGridColsClass(
  device: BuilderDeviceMode,
  desktopCols: number,
  tabletCols: number,
  mobileCols: number
): React.CSSProperties {
  const cols =
    device === 'mobile' ? mobileCols : device === 'tablet' ? tabletCols : desktopCols;
  return {
    display: 'grid',
    gridTemplateColumns: `repeat(${Math.max(1, cols)}, minmax(0, 1fr))`,
  };
}

function getImageTreatment(
  style: BuilderDesignTokens['layout']['imageStyle'],
  borderColor: string
): React.CSSProperties {
  if (style === 'bordered') return { border: `1px solid ${borderColor}` };
  if (style === 'elevated') return { boxShadow: '0 10px 25px -10px rgba(15,23,42,0.18)' };
  if (style === 'soft') return { boxShadow: '0 4px 14px -4px rgba(15,23,42,0.08)' };
  return {};
}

function getProductDiscountPct(product: Product): number {
  if (product.promotionPrice && product.promotionPrice > 0 && product.promotionPrice < product.price) {
    return Math.round(((product.price - product.promotionPrice) / product.price) * 100);
  }
  return 0;
}

function extractProductSwatches(product: Product): SwatchOptionRef[] {
  const groups = product.modifiers || [];
  const prioritized = [
    ...groups.filter((g) => g.displayType === 'color_swatch'),
    ...groups.filter((g) => g.displayType !== 'color_swatch'),
  ];
  const swatches: SwatchOptionRef[] = [];
  for (const group of prioritized) {
    for (const opt of group.options || []) {
      if (opt.colorHex) {
        swatches.push({
          groupId: group.id,
          groupName: group.name,
          optionId: opt.id,
          optionName: opt.name,
          colorHex: opt.colorHex,
          price: opt.price || 0,
          inStock: opt.inStock !== false,
        });
      }
    }
    if (swatches.length > 0) break;
  }
  return swatches;
}

function formatInstagramHandle(url?: string): string {
  if (!url) return '';
  const cleaned = url.trim().replace(/\/+$/, '');
  if (cleaned.startsWith('@')) return cleaned;
  const match = cleaned.match(/instagram\.com\/([^/?#]+)/i);
  if (match?.[1]) return `@${match[1]}`;
  return cleaned.startsWith('http') ? 'Instagram' : `@${cleaned}`;
}

function resolveInstagramHref(url?: string): string | undefined {
  if (!url) return undefined;
  const cleaned = url.trim();
  if (/^https?:\/\//i.test(cleaned)) return cleaned;
  return `https://instagram.com/${cleaned.replace(/^@/, '')}`;
}

const SEIGAIHA_WAVE_BG = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='20' viewBox='0 0 40 20'%3E%3Cg fill='none' stroke='%23fff' stroke-opacity='.07'%3E%3Cg id='a'%3E%3Ccircle cx='0' cy='20' r='19'/%3E%3Ccircle cx='0' cy='20' r='14'/%3E%3Ccircle cx='0' cy='20' r='9'/%3E%3Ccircle cx='0' cy='20' r='4'/%3E%3C/g%3E%3Cuse href='%23a' x='40'/%3E%3Cuse href='%23a' x='20' y='-10'/%3E%3C/g%3E%3C/svg%3E")`;

const IzakayaWaveCrest: React.FC<{ className?: string }> = ({ className = 'w-20 h-auto' }) => (
  <svg
    viewBox="0 0 120 42"
    fill="none"
    stroke="#d9d9d9"
    strokeWidth="0.9"
    aria-hidden="true"
    className={className}
  >
    <g>
      <path d="M40 22 A20 20 0 0 1 80 22" />
      <path d="M45 22 A15 15 0 0 1 75 22" />
      <path d="M50 22 A10 10 0 0 1 70 22" />
      <path d="M55 22 A5 5 0 0 1 65 22" />
    </g>
    <g transform="translate(-20,10)">
      <path d="M40 22 A20 20 0 0 1 80 22" />
      <path d="M45 22 A15 15 0 0 1 75 22" />
      <path d="M50 22 A10 10 0 0 1 70 22" />
      <path d="M55 22 A5 5 0 0 1 65 22" />
    </g>
    <g transform="translate(20,10)">
      <path d="M40 22 A20 20 0 0 1 80 22" />
      <path d="M45 22 A15 15 0 0 1 75 22" />
      <path d="M50 22 A10 10 0 0 1 70 22" />
      <path d="M55 22 A5 5 0 0 1 65 22" />
    </g>
    <g transform="translate(-38,20)">
      <path d="M40 22 A20 20 0 0 1 80 22" />
      <path d="M45 22 A15 15 0 0 1 75 22" />
      <path d="M50 22 A10 10 0 0 1 70 22" />
    </g>
    <g transform="translate(0,20)">
      <path d="M40 22 A20 20 0 0 1 80 22" />
      <path d="M45 22 A15 15 0 0 1 75 22" />
      <path d="M50 22 A10 10 0 0 1 70 22" />
    </g>
    <g transform="translate(38,20)">
      <path d="M40 22 A20 20 0 0 1 80 22" />
      <path d="M45 22 A15 15 0 0 1 75 22" />
      <path d="M50 22 A10 10 0 0 1 70 22" />
    </g>
  </svg>
);

export const BuilderElementRenderer: React.FC<BuilderElementRendererProps> = ({ element, ctx }) => {
  const { tokens, store, products, categories, coupons, reviews, device, mode } = ctx;
  const { colors, typography, buttons, layout } = tokens;

  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [editingField, setEditingField] = useState<string | null>(null);
  const [cardSwatches, setCardSwatches] = useState<Record<string, SwatchOptionRef>>({});
  const [izakayaMobileMenuOpen, setIzakayaMobileMenuOpen] = useState(false);
  const [localReplayKey, setLocalReplayKey] = useState(0);

  const activeEffects = useMemo(
    () => ({
      ...DEFAULT_BUILDER_EFFECTS_TOKENS,
      ...(tokens.effects || {}),
    }),
    [tokens.effects]
  );

  const elementAnimEffect = element.style.animation?.effect;
  const elementAnimDelay = element.style.animation?.delay;
  const shouldAnimateText =
    activeEffects.enabled &&
    activeEffects.textRevealEnabled &&
    elementAnimEffect !== 'none' &&
    (mode !== 'editor' || activeEffects.previewInEditor || Boolean(ctx.immediateReveal));

  const textRevealKey = `${ctx.effectsReplayKey ?? 0}-${localReplayKey}-${activeEffects.preset}-${activeEffects.blur}-${activeEffects.yOffset}-${activeEffects.duration}-${activeEffects.stagger}`;

  // Estados dos filtros laterais estilo Shopify (para product_grid com showFacetedFilters)
  const [sortBy, setSortBy] = useState<'relevance' | 'price_asc' | 'price_desc' | 'discount'>(
    'relevance'
  );
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [selectedManufacturers, setSelectedManufacturers] = useState<string[]>([]);
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [priceMinInput, setPriceMinInput] = useState('');
  const [priceMaxInput, setPriceMaxInput] = useState('');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Estado da newsletter Shopify
  const [newsletterName, setNewsletterName] = useState('');
  const [newsletterPhone, setNewsletterPhone] = useState('');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSent, setNewsletterSent] = useState(false);

  const activeProducts = useMemo(() => products.filter((p) => p.active), [products]);
  const activeCategories = useMemo(() => categories.filter((c) => c.active), [categories]);
  const activeCoupons = useMemo(() => coupons.filter((c) => c.active), [coupons]);
  const approvedReviews = useMemo(() => reviews, [reviews]);

  const filteredProducts = useMemo(() => {
    const q = ctx.searchQuery.trim().toLowerCase();
    return activeProducts.filter((p) => {
      const matchCat = ctx.selectedCategory === 'Tudo' || p.category === ctx.selectedCategory;
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.brand || '').toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [activeProducts, ctx.selectedCategory, ctx.searchQuery]);

  // Metadados facetados derivados 100% dos produtos reais
  const catalogPriceBounds = useMemo(() => {
    if (filteredProducts.length === 0) return { min: 0, max: 500 };
    const prices = filteredProducts.map((p) => p.promotionPrice || p.price);
    return {
      min: Math.floor(Math.min(...prices)),
      max: Math.ceil(Math.max(...prices)),
    };
  }, [filteredProducts]);

  const availableBrands = useMemo(() => {
    const set = new Set<string>();
    filteredProducts.forEach((p) => {
      if (p.brand?.trim()) set.add(p.brand.trim());
    });
    return Array.from(set);
  }, [filteredProducts]);

  const availableManufacturers = useMemo(() => {
    const set = new Set<string>();
    filteredProducts.forEach((p) => {
      if (p.manufacturer?.trim()) set.add(p.manufacturer.trim());
    });
    return Array.from(set);
  }, [filteredProducts]);

  const availableColorFacets = useMemo(() => {
    const map = new Map<string, string>();
    filteredProducts.forEach((p) => {
      for (const group of p.modifiers || []) {
        for (const opt of group.options || []) {
          if (opt.colorHex && opt.name.trim()) {
            if (!map.has(opt.name.trim())) {
              map.set(opt.name.trim(), opt.colorHex);
            }
          }
        }
      }
    });
    return Array.from(map.entries()).map(([name, colorHex]) => ({ name, colorHex }));
  }, [filteredProducts]);

  const facetedProducts = useMemo(() => {
    const minP = priceMinInput !== '' ? Number(priceMinInput.replace(',', '.')) : null;
    const maxP = priceMaxInput !== '' ? Number(priceMaxInput.replace(',', '.')) : null;

    const list = filteredProducts.filter((p) => {
      const price = p.promotionPrice || p.price;
      if (minP !== null && Number.isFinite(minP) && price < minP) return false;
      if (maxP !== null && Number.isFinite(maxP) && price > maxP) return false;
      if (onlyInStock && p.inStock === false) return false;
      if (selectedBrands.length > 0 && !selectedBrands.includes((p.brand || '').trim())) {
        return false;
      }
      if (
        selectedManufacturers.length > 0 &&
        !selectedManufacturers.includes((p.manufacturer || '').trim())
      ) {
        return false;
      }
      if (selectedColors.length > 0) {
        const optionNames = new Set<string>();
        (p.modifiers || []).forEach((g) =>
          (g.options || []).forEach((o) => {
            if (o.name?.trim()) optionNames.add(o.name.trim());
          })
        );
        if (!selectedColors.some((c) => optionNames.has(c))) return false;
      }
      return true;
    });

    if (sortBy === 'price_asc') {
      return [...list].sort((a, b) => (a.promotionPrice || a.price) - (b.promotionPrice || b.price));
    }
    if (sortBy === 'price_desc') {
      return [...list].sort((a, b) => (b.promotionPrice || b.price) - (a.promotionPrice || a.price));
    }
    if (sortBy === 'discount') {
      return [...list].sort((a, b) => getProductDiscountPct(b) - getProductDiscountPct(a));
    }
    return list;
  }, [
    filteredProducts,
    priceMinInput,
    priceMaxInput,
    onlyInStock,
    selectedBrands,
    selectedManufacturers,
    selectedColors,
    sortBy,
  ]);

  const hasActiveFacets =
    selectedBrands.length > 0 ||
    selectedManufacturers.length > 0 ||
    selectedColors.length > 0 ||
    onlyInStock ||
    priceMinInput !== '' ||
    priceMaxInput !== '';

  const resetFacets = () => {
    setSelectedBrands([]);
    setSelectedManufacturers([]);
    setSelectedColors([]);
    setOnlyInStock(false);
    setPriceMinInput('');
    setPriceMaxInput('');
  };

  const headingStyle: React.CSSProperties = {
    fontFamily: `'${element.style.fontFamily || typography.headingFont}', sans-serif`,
    fontWeight: element.style.fontWeight ?? typography.headingWeight,
    letterSpacing: `${element.style.letterSpacing ?? typography.letterSpacing}em`,
    lineHeight: element.style.lineHeight ?? 1.2,
    color: element.style.textColor || colors.textPrimary,
  };

  const bodyStyle: React.CSSProperties = {
    fontFamily: `'${element.style.fontFamily || typography.bodyFont}', sans-serif`,
    fontWeight: element.style.fontWeight ?? typography.bodyWeight,
    lineHeight: element.style.lineHeight ?? typography.lineHeight,
    color: element.style.textColor || colors.textSecondary,
  };

  const primaryButtonStyle = (override?: {
    bg?: string;
    color?: string;
    shape?: string;
    size?: string;
  }): React.CSSProperties => {
    const size = override?.size || element.style.buttonSize || 'md';
    const height =
      size === 'sm' ? Math.max(34, buttons.height - 8) : size === 'lg' ? buttons.height + 8 : buttons.height;
    return {
      fontFamily: `'${typography.buttonFont}', sans-serif`,
      backgroundColor: override?.bg || element.style.backgroundColor || buttons.backgroundColor,
      color: override?.color || element.style.textColor || buttons.textColor,
      borderColor: element.style.borderColor || buttons.borderColor,
      borderWidth: `${element.style.borderWidth ?? buttons.borderWidth}px`,
      borderStyle: (element.style.borderWidth ?? buttons.borderWidth) > 0 ? 'solid' : 'none',
      borderRadius: getButtonRadius(tokens, override?.shape || element.style.buttonShape),
      height: `${height}px`,
      paddingLeft: `${buttons.paddingX}px`,
      paddingRight: `${buttons.paddingX}px`,
      fontWeight: 600,
    };
  };

  const buttonHoverClass =
    (element.style.hoverEffect || buttons.hoverEffect) === 'lift'
      ? 'hover:-translate-y-0.5 hover:shadow-md'
      : (element.style.hoverEffect || buttons.hoverEffect) === 'glow'
        ? 'hover:shadow-lg hover:brightness-110'
        : (element.style.hoverEffect || buttons.hoverEffect) === 'outline'
          ? 'hover:opacity-85'
          : 'hover:brightness-95';

  const renderInlineEditable = (
    propKey: string,
    value: string,
    className: string,
    style?: React.CSSProperties,
    multiline = false,
    revealOptions?: {
      enabled?: boolean;
      align?: 'left' | 'center' | 'right';
      delay?: number;
      blur?: number;
      yOffset?: number;
      duration?: number;
      stagger?: number;
    }
  ) => {
    if (mode === 'editor' && editingField === propKey && ctx.onInlineUpdateProps) {
      if (multiline) {
        return (
          <textarea
            autoFocus
            value={value}
            onChange={(e) => ctx.onInlineUpdateProps?.(element.id, { [propKey]: e.target.value })}
            onBlur={() => setEditingField(null)}
            onClick={(e) => e.stopPropagation()}
            rows={3}
            style={style}
            className={`${className} w-full bg-white/90 text-slate-900 rounded-lg px-2 py-1 ring-2 ring-blue-500 outline-none resize-none`}
          />
        );
      }
      return (
        <input
          autoFocus
          type="text"
          value={value}
          onChange={(e) => ctx.onInlineUpdateProps?.(element.id, { [propKey]: e.target.value })}
          onBlur={() => setEditingField(null)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === 'Escape') setEditingField(null);
          }}
          onClick={(e) => e.stopPropagation()}
          style={style}
          className={`${className} w-full bg-white/90 text-slate-900 rounded-lg px-2 py-0.5 ring-2 ring-blue-500 outline-none`}
        />
      );
    }

    const useReveal = Boolean(revealOptions?.enabled && value.trim().length > 0);

    return (
      <span
        onDoubleClick={(e) => {
          if (mode === 'editor' && ctx.onInlineUpdateProps) {
            e.stopPropagation();
            setEditingField(propKey);
          }
        }}
        title={mode === 'editor' ? 'Clique duas vezes para editar o texto diretamente' : undefined}
        style={style}
        className={`${className} ${mode === 'editor' ? 'cursor-text' : ''} ${useReveal ? 'block w-full' : ''}`}
      >
        {useReveal ? (
          <RevealText
            key={`${element.id}-${propKey}-${textRevealKey}`}
            as="span"
            inheritStyle
            align={revealOptions?.align || 'left'}
            blur={revealOptions?.blur ?? activeEffects.blur}
            yOffset={revealOptions?.yOffset ?? activeEffects.yOffset}
            duration={revealOptions?.duration ?? activeEffects.duration}
            stagger={revealOptions?.stagger ?? activeEffects.stagger}
            delay={revealOptions?.delay ?? (elementAnimDelay ?? activeEffects.delay)}
            once={activeEffects.once}
            immediate={Boolean(ctx.immediateReveal) || localReplayKey > 0}
          >
            {value}
          </RevealText>
        ) : (
          value
        )}
      </span>
    );
  };

  const getChosenCardModifier = (product: Product): ChosenModifier[] | undefined => {
    const picked = cardSwatches[product.id];
    if (!picked) return undefined;
    return [
      {
        groupName: picked.groupName,
        optionName: picked.optionName,
        price: picked.price,
        colorHex: picked.colorHex,
      },
    ];
  };

  const renderProductCard = (product: Product, cardStyle = 'standard') => {
    const finalPrice = product.promotionPrice || product.price;
    const discountPct = getProductDiscountPct(product);
    const swatches = extractProductSwatches(product);
    const activeSwatch = cardSwatches[product.id] || swatches[0];
    const isWishlisted = ctx.wishlistIds?.has(product.id) ?? false;

    const isShopify = cardStyle === 'shopify';
    const isIzakaya = cardStyle === 'izakaya';
    const isMinimal = cardStyle === 'minimal';
    const isEditorial = cardStyle === 'editorial';
    const isTech = cardStyle === 'tech';

    if (isIzakaya) {
      return (
        <div
          key={product.id}
          onClick={() => {
            if (mode !== 'editor') ctx.onSelectProduct(product, getChosenCardModifier(product));
          }}
          style={{
            backgroundColor: colors.surface || '#121212',
            borderColor: 'rgba(255,255,255,0.14)',
            borderRadius: `${layout.cardRadius || 14}px`,
            fontFamily: `'${typography.bodyFont}', sans-serif`,
          }}
          className={`group flex flex-col overflow-hidden border transition-all duration-300 ${
            mode !== 'editor'
              ? 'cursor-pointer hover:-translate-y-0.5 hover:border-white/40'
              : ''
          }`}
        >
          {/* Imagem em estúdio escuro com brilho sutil terracota */}
          <div
            style={{
              background:
                'radial-gradient(circle at 50% 55%, rgba(184,70,26,0.22), #0e0e0e 72%)',
            }}
            className="relative aspect-[1/0.86] overflow-hidden"
          >
            {product.imageUrl ? (
              <img
                src={product.imageUrl}
                alt={product.name}
                loading="lazy"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-white/25">
                <ImageIcon className="w-8 h-8" />
              </div>
            )}
            {discountPct > 0 && (
              <span
                style={{ backgroundColor: colors.primary }}
                className="absolute top-2.5 left-2.5 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-white rounded-full"
              >
                -{discountPct}%
              </span>
            )}
          </div>

          <div className="flex-1 flex flex-col p-3.5 sm:p-4">
            <h4
              style={{
                fontFamily: `'${typography.headingFont}', sans-serif`,
                color: colors.textPrimary || '#F2F2F2',
              }}
              className="text-[15px] font-medium leading-snug line-clamp-1"
            >
              {product.name}
            </h4>
            <p
              style={{ color: colors.textSecondary || '#9B9B9B' }}
              className="text-[12.5px] font-light leading-snug line-clamp-1 mt-0.5"
            >
              {product.description || product.category}
            </p>

            <div className="mt-auto pt-3 flex items-center justify-between gap-2">
              <div className="flex items-baseline gap-1.5 tabular-nums">
                <span
                  style={{ color: colors.textPrimary || '#F2F2F2' }}
                  className="text-[16px] font-medium tracking-wide"
                >
                  {formatPrice(finalPrice)}
                </span>
                {product.promotionPrice && product.promotionPrice < product.price && (
                  <span
                    style={{ color: colors.textSecondary || '#9B9B9B' }}
                    className="text-[11px] line-through opacity-70"
                  >
                    {formatPrice(product.price)}
                  </span>
                )}
              </div>

              {mode !== 'editor' && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    ctx.onQuickAddProduct(product, getChosenCardModifier(product));
                  }}
                  aria-label={`Adicionar ${product.name} à sacola`}
                  className="w-8 h-8 rounded-full border border-white/25 bg-black/30 text-[#F2F2F2] hover:bg-white hover:text-black hover:border-white flex items-center justify-center shrink-0 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      );
    }

    if (isShopify) {
      return (
        <div
          key={product.id}
          onClick={() => {
            if (mode !== 'editor') ctx.onSelectProduct(product, getChosenCardModifier(product));
          }}
          style={{
            backgroundColor: '#FFFFFF',
            borderColor: colors.border,
            borderRadius: `${layout.cardRadius}px`,
          }}
          className={`group flex flex-col overflow-hidden border transition-all duration-300 ${
            mode !== 'editor' ? 'cursor-pointer hover:shadow-lg hover:border-slate-300' : ''
          }`}
        >
          {/* Imagem + Badges */}
          <div
            style={{ backgroundColor: colors.background }}
            className="relative aspect-square overflow-hidden"
          >
            {product.imageUrl ? (
              <img
                src={product.imageUrl}
                alt={product.name}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
            ) : (
              <div
                style={{ color: colors.textSecondary }}
                className="w-full h-full flex items-center justify-center opacity-40"
              >
                <ImageIcon className="w-8 h-8" />
              </div>
            )}

            {/* % OFF ou Oferta */}
            {(discountPct > 0 || product.onOffer) && (
              <span
                style={{ backgroundColor: colors.primary, color: buttons.textColor }}
                className="absolute top-2.5 left-2.5 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded tabular-nums"
              >
                {discountPct > 0 ? `${discountPct}% OFF` : 'OFERTA'}
              </span>
            )}

            {/* Botão Favoritar */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (mode !== 'editor') ctx.onToggleWishlist?.(product.id);
              }}
              aria-label="Favoritar produto"
              style={{
                backgroundColor: colors.surface,
                borderColor: colors.border,
                color: colors.textSecondary,
              }}
              className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full border shadow-sm flex items-center justify-center hover:text-rose-500 transition-colors"
            >
              <Heart
                className={`w-3.5 h-3.5 ${isWishlisted ? 'fill-rose-500 text-rose-500' : ''}`}
              />
            </button>

            {/* Selo opcional (ex: Últimas unidades) */}
            {product.badgeText && (
              <span
                style={{ backgroundColor: colors.primary, color: buttons.textColor }}
                className="absolute bottom-2.5 right-2.5 px-2.5 py-0.5 text-[10px] font-semibold rounded-md shadow-sm"
              >
                {product.badgeText}
              </span>
            )}
          </div>

          {/* Info + Swatches + Ações */}
          <div className="flex-1 flex flex-col p-3.5 sm:p-4">
            <span
              style={{ color: colors.textSecondary }}
              className="text-[10px] font-bold uppercase tracking-[0.08em] truncate mb-1 opacity-80"
            >
              {product.brand || product.category}
            </span>
            <h4
              style={{
                fontFamily: `'${typography.headingFont}', sans-serif`,
                color: colors.textPrimary,
              }}
              className="text-[13px] sm:text-[14px] font-semibold leading-snug line-clamp-2 min-h-[2.4em]"
            >
              {product.name}
            </h4>

            {/* Preço empilhado estilo Shopify */}
            <div className="mt-2.5 tabular-nums">
              {product.promotionPrice && product.promotionPrice < product.price ? (
                <p
                  style={{ color: colors.textSecondary }}
                  className="text-[11px] line-through leading-none mb-0.5 opacity-75"
                >
                  {formatPrice(product.price)}
                </p>
              ) : (
                <div className="h-[13px]" />
              )}
              <p
                style={{ color: colors.textPrimary }}
                className="text-base sm:text-[17px] font-extrabold tracking-tight leading-tight"
              >
                {formatPrice(finalPrice + (activeSwatch?.price || 0))}
              </p>
            </div>

            {/* Bolinhas de Cor / Sabor interativas */}
            {swatches.length > 0 && (
              <div className="flex items-center gap-1.5 mt-2.5 flex-wrap">
                {swatches.slice(0, 6).map((sw) => {
                  const isPicked = activeSwatch?.optionId === sw.optionId;
                  return (
                    <button
                      key={sw.optionId}
                      type="button"
                      title={`${sw.groupName}: ${sw.optionName}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setCardSwatches((prev) => ({ ...prev, [product.id]: sw }));
                      }}
                      className={`w-4 h-4 rounded-full border transition-all ${
                        isPicked ? 'ring-2 ring-offset-1 scale-110' : 'hover:scale-110'
                      }`}
                      style={{
                        backgroundColor: sw.colorHex,
                        borderColor: isPicked ? colors.primary : colors.border,
                      }}
                      aria-label={`Selecionar ${sw.optionName}`}
                    />
                  );
                })}
                {swatches.length > 6 && (
                  <span
                    style={{ color: colors.textSecondary }}
                    className="text-[10px] font-semibold"
                  >
                    +{swatches.length - 6}
                  </span>
                )}
              </div>
            )}

            {/* Linha de CTA dupla: COMPRAR + Ícone Carrinho */}
            <div className="mt-auto pt-3.5 flex items-center gap-1.5">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (mode !== 'editor') {
                    ctx.onSelectProduct(product, getChosenCardModifier(product));
                  }
                }}
                style={{
                  backgroundColor: colors.primary,
                  color: buttons.textColor,
                  borderRadius: getButtonRadius(tokens),
                }}
                className="flex-1 h-9 text-[11px] font-bold uppercase tracking-wider hover:brightness-95 transition-all"
              >
                COMPRAR
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (mode !== 'editor') {
                    ctx.onQuickAddProduct(product, getChosenCardModifier(product));
                  }
                }}
                style={{
                  backgroundColor: colors.primary,
                  color: buttons.textColor,
                  borderRadius: getButtonRadius(tokens),
                }}
                className="w-9 h-9 flex items-center justify-center shrink-0 hover:brightness-95 transition-all"
                aria-label={`Adicionar ${product.name} à sacola`}
              >
                <ShoppingCart className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div
        key={product.id}
        onClick={() => {
          if (mode !== 'editor') ctx.onSelectProduct(product, getChosenCardModifier(product));
        }}
        style={{
          backgroundColor: isMinimal ? 'transparent' : colors.surface,
          borderColor: colors.border,
          borderRadius: `${layout.cardRadius}px`,
        }}
        className={`group flex flex-col overflow-hidden transition-all duration-300 ${
          mode !== 'editor' ? 'cursor-pointer hover:-translate-y-0.5' : ''
        } ${isMinimal ? '' : 'border'}`}
      >
        <div
          style={{
            borderRadius: isMinimal ? `${layout.cardRadius}px` : undefined,
            ...getImageTreatment(layout.imageStyle, colors.border),
          }}
          className={`relative overflow-hidden bg-slate-100 ${
            isEditorial ? 'aspect-[4/5]' : 'aspect-square'
          }`}
        >
          {product.imageUrl ? (
            <img
              src={product.imageUrl}
              alt={product.name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-slate-300">
              <ImageIcon className="w-8 h-8" />
            </div>
          )}
          {(discountPct > 0 || product.onOffer) && (
            <span
              style={{ backgroundColor: colors.accent, color: '#FFFFFF' }}
              className="absolute top-2.5 left-2.5 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded"
            >
              {discountPct > 0 ? `${discountPct}% OFF` : 'Oferta'}
            </span>
          )}
        </div>

        <div className={`flex-1 flex flex-col ${isMinimal ? 'pt-3' : 'p-3.5 sm:p-4'}`}>
          <span
            style={{ color: colors.textSecondary }}
            className="text-[11px] font-semibold uppercase tracking-wider mb-1 truncate"
          >
            {product.brand || product.category}
          </span>
          <h4
            style={{
              ...headingStyle,
              fontSize: isTech ? '14px' : '15px',
              fontWeight: 600,
              color: colors.textPrimary,
            }}
            className="line-clamp-2 mb-2"
          >
            {product.name}
          </h4>

          {swatches.length > 0 && (
            <div className="flex items-center gap-1.5 mb-2">
              {swatches.slice(0, 5).map((sw) => {
                const isPicked = activeSwatch?.optionId === sw.optionId;
                return (
                  <button
                    key={sw.optionId}
                    type="button"
                    title={`${sw.groupName}: ${sw.optionName}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setCardSwatches((prev) => ({ ...prev, [product.id]: sw }));
                    }}
                    className={`w-3.5 h-3.5 rounded-full border ${
                      isPicked ? 'ring-2 ring-offset-1 ring-slate-700' : 'border-slate-300'
                    }`}
                    style={{ backgroundColor: sw.colorHex }}
                  />
                );
              })}
            </div>
          )}

          <div className="mt-auto flex items-center justify-between gap-2 pt-1">
            <div className="flex items-baseline gap-1.5 tabular-nums">
              <span
                style={{ color: colors.primary }}
                className="font-bold text-sm sm:text-base"
              >
                {formatPrice(finalPrice)}
              </span>
              {product.promotionPrice && product.promotionPrice < product.price && (
                <span
                  style={{ color: colors.textSecondary }}
                  className="text-xs line-through opacity-70"
                >
                  {formatPrice(product.price)}
                </span>
              )}
            </div>

            {mode !== 'editor' && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  ctx.onQuickAddProduct(product, getChosenCardModifier(product));
                }}
                style={{
                  backgroundColor: colors.primary,
                  color: buttons.textColor,
                  borderRadius: getButtonRadius(tokens),
                }}
                className="w-8 h-8 flex items-center justify-center shrink-0 hover:opacity-90 transition-opacity"
                aria-label={`Adicionar ${product.name}`}
              >
                <ShoppingBag className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  switch (element.type) {
    // =========================================================================
    // ESTRUTURA DA LOJA
    // =========================================================================
    case 'announcement_bar': {
      const text = String(element.props.text || '');
      const linkText = String(element.props.linkText || '');
      const isMarquee = element.props.variant === 'marquee';

      if (isMarquee) {
        const parts = text
          .split(/\s*[+·|]\s*/)
          .map((s) => s.trim())
          .filter(Boolean);
        return (
          <div
            style={{
              backgroundColor: element.style.backgroundColor || colors.secondary,
              color: element.style.textColor || '#FFFFFF',
            }}
            className="w-full px-4 py-2 text-[11px] sm:text-xs font-medium overflow-hidden"
          >
            <div
              style={{ maxWidth: `${layout.maxWidth}px` }}
              className="mx-auto flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-center"
            >
              {(parts.length > 0 ? parts : [text]).map((item, idx) => (
                <React.Fragment key={idx}>
                  {idx > 0 && <span className="opacity-50 font-bold">+</span>}
                  <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                    {idx === 0 && <Truck className="w-3.5 h-3.5 opacity-85 shrink-0" />}
                    {idx === 1 && <QrCode className="w-3.5 h-3.5 opacity-85 shrink-0" />}
                    {idx === 2 && <ShieldCheck className="w-3.5 h-3.5 opacity-85 shrink-0" />}
                    {idx === 0 ? renderInlineEditable('text', item, '') : item}
                  </span>
                </React.Fragment>
              ))}
              {linkText && mode !== 'editor' && (
                <button
                  type="button"
                  onClick={() => ctx.onNavigatePage('produtos')}
                  className="underline underline-offset-2 font-bold ml-1 opacity-95 hover:opacity-100"
                >
                  {linkText}
                </button>
              )}
            </div>
          </div>
        );
      }

      return (
        <div
          style={{
            backgroundColor: element.style.backgroundColor || colors.secondary,
            color: element.style.textColor || '#FFFFFF',
          }}
          className="w-full px-4 py-2 text-xs sm:text-[13px] flex items-center justify-center gap-3 text-center"
        >
          {renderInlineEditable('text', text, 'font-medium')}
          {linkText && (
            <button
              type="button"
              onClick={() => mode !== 'editor' && ctx.onNavigatePage('produtos')}
              className="underline underline-offset-2 font-semibold shrink-0 opacity-90 hover:opacity-100"
            >
              {linkText}
            </button>
          )}
        </div>
      );
    }

    case 'store_header': {
      const showSearch = element.props.showSearch !== false;
      const showCart = element.props.showCart !== false;
      const showNav = element.props.showNavigation !== false;
      const isShopifyHeader = layout.headerVariant === 'shopify';
      const isIzakayaHeader = layout.headerVariant === 'izakaya';

      if (isIzakayaHeader) {
        const brandSubtitle = String(element.props.brandSubtitle || '寿司 · 日本料理');
        const ctaLabel = String(element.props.ctaText || 'Faça seu pedido');
        const navItems = [
          { label: 'Início', pageId: 'inicio' },
          { label: 'Cardápio', pageId: 'produtos' },
          { label: 'Sobre', pageId: 'sobre' },
          { label: 'Contato', pageId: 'contato' },
        ];

        return (
          <header
            style={{
              backgroundColor: 'rgba(10, 10, 10, 0.94)',
              color: colors.textPrimary || '#F2F2F2',
              borderBottom: '1px solid rgba(255,255,255,0.12)',
              fontFamily: `'${typography.bodyFont}', sans-serif`,
            }}
            className="w-full sticky top-0 z-30 backdrop-blur-md"
          >
            <div
              style={{ maxWidth: `${layout.maxWidth}px`, minHeight: `${Math.max(70, layout.headerHeight)}px` }}
              className="mx-auto px-4 sm:px-6 flex items-center justify-between gap-4"
            >
              {/* Brand lockup com brasão Seigaiha ou logo real da loja */}
              <button
                type="button"
                onClick={() => {
                  if (mode !== 'editor') {
                    ctx.onSelectCategory('Tudo');
                    ctx.onNavigatePage('inicio');
                  }
                }}
                className="inline-flex flex-col items-center leading-none text-center shrink-0 group"
              >
                {store.logoUrl ? (
                  <img
                    src={store.logoUrl}
                    alt={store.name}
                    className="h-9 w-auto max-w-[120px] object-contain mb-1"
                  />
                ) : (
                  <IzakayaWaveCrest className="w-[74px] sm:w-[86px] h-auto opacity-95 group-hover:opacity-100 transition-opacity" />
                )}
                <span
                  style={{
                    fontFamily: `'${typography.headingFont}', sans-serif`,
                    color: colors.textPrimary || '#F2F2F2',
                  }}
                  className="text-[14px] sm:text-[16px] font-light uppercase tracking-[0.24em] mt-1"
                >
                  {store.name}
                </span>
                {brandSubtitle && (
                  <span
                    style={{ color: colors.textSecondary || '#9B9B9B' }}
                    className="text-[8.5px] tracking-[0.3em] mt-1 opacity-80"
                  >
                    {brandSubtitle}
                  </span>
                )}
              </button>

              {/* Navegação central limpa */}
              {showNav && device !== 'mobile' && (
                <nav className="flex items-center gap-7 lg:gap-10">
                  {navItems.map((item) => {
                    const isActive =
                      ctx.activePageId === item.pageId ||
                      (item.pageId === 'inicio' && ctx.activePageId === 'page-home') ||
                      (item.pageId === 'produtos' && ctx.activePageId === 'page-products') ||
                      (item.pageId === 'sobre' && ctx.activePageId === 'page-about') ||
                      (item.pageId === 'contato' && ctx.activePageId === 'page-contact');
                    return (
                      <button
                        key={item.pageId}
                        type="button"
                        onClick={() => {
                          if (mode === 'editor') return;
                          if (item.pageId === 'produtos' && ctx.activePageId === 'page-home') {
                            const menuEl = document.getElementById('produtos');
                            if (menuEl) {
                              menuEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
                              return;
                            }
                          }
                          ctx.onNavigatePage(item.pageId);
                        }}
                        className={`relative py-1 text-[14px] font-light transition-colors ${
                          isActive ? 'text-white' : 'text-white/75 hover:text-white'
                        }`}
                      >
                        {item.label}
                        {isActive && (
                          <span className="absolute left-0 right-0 -bottom-0.5 h-[1.5px] bg-white" />
                        )}
                      </button>
                    );
                  })}
                </nav>
              )}

              {/* Ações à direita: Pill CTA + Sacola Shopify + Menu Mobile */}
              <div className="flex items-center gap-2.5 shrink-0">
                {showCart && (
                  <button
                    type="button"
                    onClick={() => {
                      if (mode === 'editor') return;
                      if (ctx.cartCount > 0) {
                        ctx.onOpenCart();
                      } else {
                        const menuEl = document.getElementById('produtos');
                        if (menuEl) menuEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        else ctx.onOpenCart();
                      }
                    }}
                    className="inline-flex items-center gap-2 px-4 sm:px-5 h-10 rounded-full border border-white/65 bg-black/25 text-[#F2F2F2] text-xs sm:text-[13.5px] font-normal hover:bg-white hover:text-black transition-colors"
                  >
                    <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                    <span className="whitespace-nowrap">
                      {ctx.cartCount > 0 ? `Sacola (${ctx.cartCount})` : ctaLabel}
                    </span>
                  </button>
                )}

                {showNav && device === 'mobile' && (
                  <button
                    type="button"
                    onClick={() => setIzakayaMobileMenuOpen((v) => !v)}
                    aria-label="Abrir menu"
                    className="w-10 h-10 rounded-full border border-white/30 bg-black/30 text-white flex items-center justify-center"
                  >
                    {izakayaMobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
                  </button>
                )}
              </div>
            </div>

            {/* Menu mobile suspenso */}
            {showNav && device === 'mobile' && izakayaMobileMenuOpen && (
              <div className="border-t border-white/10 bg-[#0A0A0A] px-4 py-3 flex flex-col gap-1">
                {navItems.map((item) => (
                  <button
                    key={item.pageId}
                    type="button"
                    onClick={() => {
                      setIzakayaMobileMenuOpen(false);
                      if (mode !== 'editor') ctx.onNavigatePage(item.pageId);
                    }}
                    className="w-full text-left py-2.5 px-2 text-sm font-light text-white/85 hover:text-white border-b border-white/[0.06] last:border-b-0"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </header>
        );
      }

      if (isShopifyHeader) {
        const showUtilityBar = element.props.showUtilityBar !== false;
        const showCategoryNav = element.props.showCategoryNav !== false;
        const instaHandle = formatInstagramHandle(store.instagramUrl);
        const instaHref = resolveInstagramHref(store.instagramUrl);
        const wishlistCount = ctx.wishlistIds?.size || 0;

        return (
          <header
            style={{
              backgroundColor: element.style.backgroundColor || colors.background,
              color: colors.textPrimary,
              borderBottom: `1px solid ${colors.border}`,
            }}
            className="w-full"
          >
            {/* Faixa utilitária de contato (WhatsApp / Telefone / E-mail / Instagram) */}
            {showUtilityBar && device !== 'mobile' && (store.whatsapp || store.contactEmail || store.instagramUrl) && (
              <div
                style={{
                  borderBottom: `1px solid ${colors.border}`,
                  backgroundColor: colors.surface,
                  color: colors.textSecondary,
                }}
                className="w-full px-4 sm:px-6 py-1.5 text-[11px]"
              >
                <div
                  style={{ maxWidth: `${layout.maxWidth}px` }}
                  className="mx-auto flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-4 flex-wrap">
                    {store.whatsapp && (
                      <a
                        href={mode === 'editor' ? undefined : `https://wa.me/${store.whatsapp.replace(/\D/g, '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => mode === 'editor' && e.preventDefault()}
                        className="inline-flex items-center gap-1.5 hover:opacity-80 transition-opacity"
                      >
                        <MessageCircle className="w-3.5 h-3.5" style={{ color: colors.success }} />
                        <span>WhatsApp</span>
                      </a>
                    )}
                    {store.whatsapp && (
                      <span className="inline-flex items-center gap-1.5">
                        <Phone className="w-3 h-3 opacity-70" />
                        <span>{store.whatsapp}</span>
                      </span>
                    )}
                    {store.contactEmail && (
                      <span className="inline-flex items-center gap-1.5">
                        <Mail className="w-3 h-3 opacity-70" />
                        <span>{store.contactEmail}</span>
                      </span>
                    )}
                  </div>
                  {instaHandle && (
                    <a
                      href={mode === 'editor' ? undefined : instaHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => mode === 'editor' && e.preventDefault()}
                      className="inline-flex items-center gap-1.5 hover:opacity-80 font-medium transition-opacity"
                    >
                      <Instagram className="w-3.5 h-3.5" />
                      <span>{instaHandle}</span>
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* Barra principal estilo Shopify */}
            <div
              style={{ minHeight: `${layout.headerHeight}px` }}
              className="w-full px-4 sm:px-6 flex items-center"
            >
              <div
                style={{ maxWidth: `${layout.maxWidth}px` }}
                className="w-full mx-auto flex items-center justify-between gap-4"
              >
                {/* Logo + Marca */}
                <button
                  type="button"
                  onClick={() => {
                    if (mode !== 'editor') {
                      ctx.onSelectCategory('Tudo');
                      ctx.onNavigatePage('inicio');
                    }
                  }}
                  className="flex items-center gap-2.5 shrink-0 text-left"
                >
                  {store.logoUrl ? (
                    <img
                      src={store.logoUrl}
                      alt={store.name}
                      className="w-9 h-9 object-contain shrink-0"
                    />
                  ) : (
                    <div
                      style={{ backgroundColor: colors.primary, color: '#FFFFFF' }}
                      className="w-9 h-9 rounded-lg flex items-center justify-center"
                    >
                      <Store className="w-4 h-4" />
                    </div>
                  )}
                  <span
                    style={{
                      fontFamily: `'${typography.headingFont}', sans-serif`,
                      color: colors.textPrimary,
                    }}
                    className="text-base sm:text-lg font-extrabold tracking-tight uppercase truncate max-w-[170px]"
                  >
                    {store.name}
                  </span>
                </button>

                {/* Categorias em caixa alta no centro */}
                {showNav && device !== 'mobile' && (
                  <nav className="flex items-center gap-5 overflow-x-auto scrollbar-hide">
                    {showCategoryNav && activeCategories.length > 0
                      ? activeCategories.slice(0, 6).map((cat) => {
                          const isCatActive = ctx.selectedCategory === cat.name;
                          return (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => {
                                ctx.onSelectCategory(cat.name);
                                ctx.onNavigatePage('produtos');
                              }}
                              style={{
                                color: isCatActive ? colors.primary : colors.textPrimary,
                              }}
                              className="text-[11px] font-bold uppercase tracking-[0.08em] py-1 whitespace-nowrap hover:opacity-75 transition-opacity"
                            >
                              {cat.name}
                            </button>
                          );
                        })
                      : ctx.pages.slice(0, 5).map((page) => (
                          <button
                            key={page.id}
                            type="button"
                            onClick={() => ctx.onNavigatePage(page.id)}
                            style={{
                              color:
                                page.id === ctx.activePageId ? colors.primary : colors.textPrimary,
                            }}
                            className="text-[11px] font-bold uppercase tracking-[0.08em] py-1 whitespace-nowrap hover:opacity-75"
                          >
                            {page.title}
                          </button>
                        ))}
                  </nav>
                )}

                {/* Busca arredondada + Favoritos + Sacola */}
                <div className="flex items-center gap-2.5 shrink-0">
                  {showSearch && device === 'desktop' && (
                    <div
                      style={{
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                      }}
                      className="flex items-center gap-2 px-3.5 h-9 rounded-full border w-48 lg:w-56"
                    >
                      <input
                        type="text"
                        value={ctx.searchQuery}
                        onChange={(e) => {
                          ctx.onSearchChange(e.target.value);
                          if (e.target.value.trim() && mode !== 'editor') {
                            ctx.onNavigatePage('produtos');
                          }
                        }}
                        placeholder="Buscar..."
                        style={{ color: colors.textPrimary }}
                        className="bg-transparent text-xs outline-none flex-1 placeholder:opacity-55"
                      />
                      <Search className="w-3.5 h-3.5 opacity-55 shrink-0" style={{ color: colors.textSecondary }} />
                    </div>
                  )}

                  {device !== 'mobile' && (
                    <button
                      type="button"
                      onClick={() => mode !== 'editor' && ctx.onNavigatePage('produtos')}
                      style={{ color: colors.textPrimary }}
                      className="relative w-9 h-9 rounded-full flex items-center justify-center hover:opacity-75 transition-opacity"
                      aria-label="Favoritos"
                    >
                      <Heart className="w-4 h-4" />
                      {wishlistCount > 0 && (
                        <span
                          style={{ backgroundColor: colors.primary, color: buttons.textColor }}
                          className="absolute top-0.5 right-0.5 min-w-[16px] h-4 px-1 rounded-full text-[9px] font-bold flex items-center justify-center tabular-nums"
                        >
                          {wishlistCount}
                        </span>
                      )}
                    </button>
                  )}

                  {showCart && (
                    <button
                      type="button"
                      onClick={() => mode !== 'editor' && ctx.onOpenCart()}
                      style={{ color: colors.textPrimary }}
                      className="relative w-9 h-9 rounded-full flex items-center justify-center hover:opacity-75 transition-opacity"
                      aria-label="Abrir sacola"
                    >
                      <ShoppingBag className="w-4 h-4" />
                      {ctx.cartCount > 0 && (
                        <span
                          style={{ backgroundColor: colors.primary, color: buttons.textColor }}
                          className="absolute top-0.5 right-0.5 min-w-[16px] h-4 px-1 rounded-full text-[9px] font-bold flex items-center justify-center tabular-nums"
                        >
                          {ctx.cartCount}
                        </span>
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </header>
        );
      }

      const isCentered = layout.headerVariant === 'centered' || layout.headerVariant === 'editorial';
      const isBold = layout.headerVariant === 'bold';
      const headerBg = isBold ? colors.primary : colors.background;
      const headerText = isBold ? '#FFFFFF' : colors.textPrimary;

      return (
        <header
          style={{
            backgroundColor: element.style.backgroundColor || headerBg,
            color: headerText,
            borderBottom: `1px solid ${isBold ? 'transparent' : colors.border}`,
            minHeight: `${layout.headerHeight}px`,
          }}
          className="w-full px-4 sm:px-6 flex items-center"
        >
          <div
            style={{ maxWidth: `${layout.maxWidth}px` }}
            className={`w-full mx-auto flex items-center gap-4 ${
              isCentered ? 'justify-between' : 'justify-between'
            }`}
          >
            {/* Marca */}
            <button
              type="button"
              onClick={() => mode !== 'editor' && ctx.onNavigatePage('inicio')}
              className="flex items-center gap-2.5 shrink-0 text-left"
            >
              {store.logoUrl ? (
                <img
                  src={store.logoUrl}
                  alt={store.name}
                  className="w-9 h-9 object-contain shrink-0"
                />
              ) : (
                <div
                  style={{
                    backgroundColor: isBold ? 'rgba(255,255,255,0.2)' : colors.primary,
                    color: '#FFFFFF',
                  }}
                  className="w-9 h-9 rounded-lg flex items-center justify-center"
                >
                  <Store className="w-4 h-4" />
                </div>
              )}
              <span
                style={{
                  fontFamily: `'${typography.headingFont}', sans-serif`,
                  fontWeight: 700,
                  color: headerText,
                }}
                className="text-base sm:text-lg tracking-tight truncate max-w-[180px]"
              >
                {store.name}
              </span>
            </button>

            {/* Navegação de páginas (desktop/tablet) */}
            {showNav && device !== 'mobile' && (
              <nav className="flex items-center gap-5 overflow-x-auto scrollbar-hide">
                {ctx.pages.slice(0, 6).map((page) => {
                  const isActive = page.id === ctx.activePageId;
                  return (
                    <button
                      key={page.id}
                      type="button"
                      onClick={() => ctx.onNavigatePage(page.id)}
                      style={{
                        color: headerText,
                        opacity: isActive ? 1 : 0.72,
                        borderBottomColor: isActive ? (isBold ? '#FFFFFF' : colors.primary) : 'transparent',
                      }}
                      className="text-xs sm:text-sm font-semibold py-1 border-b-2 transition-all whitespace-nowrap hover:opacity-100"
                    >
                      {page.title}
                    </button>
                  );
                })}
              </nav>
            )}

            {/* Busca + Sacola */}
            <div className="flex items-center gap-2.5 shrink-0">
              {showSearch && device === 'desktop' && (
                <div
                  style={{
                    backgroundColor: isBold ? 'rgba(255,255,255,0.16)' : colors.surface,
                    borderColor: isBold ? 'rgba(255,255,255,0.25)' : colors.border,
                  }}
                  className="flex items-center gap-2 px-3 h-9 rounded-lg border"
                >
                  <Search className="w-3.5 h-3.5 opacity-60" />
                  <input
                    type="text"
                    value={ctx.searchQuery}
                    onChange={(e) => ctx.onSearchChange(e.target.value)}
                    placeholder="Buscar produto..."
                    style={{ color: headerText }}
                    className="bg-transparent text-xs outline-none w-36 placeholder:opacity-60"
                  />
                </div>
              )}

              {showCart && (
                <button
                  type="button"
                  onClick={() => mode !== 'editor' && ctx.onOpenCart()}
                  style={{
                    backgroundColor: isBold ? '#FFFFFF' : colors.primary,
                    color: isBold ? colors.primary : buttons.textColor,
                    borderRadius: getButtonRadius(tokens),
                  }}
                  className="inline-flex items-center gap-2 h-9 px-3.5 text-xs font-bold whitespace-nowrap transition-opacity hover:opacity-90"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Sacola</span>
                  {ctx.cartCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-black/20 text-[10px] tabular-nums">
                      {ctx.cartCount}
                    </span>
                  )}
                </button>
              )}
            </div>
          </div>
        </header>
      );
    }

    case 'navigation_menu': {
      return (
        <nav className="flex flex-wrap items-center gap-4">
          {ctx.pages.map((page) => (
            <button
              key={page.id}
              type="button"
              onClick={() => ctx.onNavigatePage(page.id)}
              style={{
                color: page.id === ctx.activePageId ? colors.primary : colors.textSecondary,
              }}
              className="text-sm font-semibold hover:opacity-80 transition-opacity"
            >
              {page.title}
            </button>
          ))}
        </nav>
      );
    }

    case 'breadcrumbs': {
      const currentPage = ctx.pages.find((p) => p.id === ctx.activePageId);
      return (
        <div
          style={{ color: colors.textSecondary }}
          className="flex items-center gap-1.5 text-xs font-medium"
        >
          <button
            type="button"
            onClick={() => ctx.onNavigatePage('inicio')}
            className="hover:underline"
          >
            {String(element.props.homeLabel || 'Início')}
          </button>
          <ChevronRight className="w-3.5 h-3.5 opacity-60" />
          <span style={{ color: colors.textPrimary }} className="font-semibold">
            {currentPage?.title || 'Página'}
          </span>
        </div>
      );
    }

    case 'hero_banner': {
      const eyebrow = String(element.props.eyebrow || '');
      const title = String(element.props.title || store.name);
      const subtitle = String(element.props.subtitle || '');
      const ctaText = String(element.props.ctaText || 'Ver produtos');
      const secondaryCtaText = String(element.props.secondaryCtaText || '');
      const heroLayout = String(element.props.layout || 'split');
      const useStoreBanners = element.props.useStoreBanners !== false;
      const customImageUrl = String(element.props.imageUrl || '');
      const fallbackBanner =
        useStoreBanners && store.banners.length > 0 ? store.banners[0].imageUrl : '';
      const resolvedImage = customImageUrl || fallbackBanner || activeProducts[0]?.imageUrl || '';
      const darkHero = Boolean(element.props.darkHero);
      const heroHeight = element.style.height || 380;

      if (heroLayout === 'izakaya') {
        const brandSubtitle = String(element.props.brandSubtitle || '寿司 · 日本料理');
        const perks = Array.isArray(element.props.perks)
          ? (element.props.perks as string[])
          : ['Delivery Rápido', 'Qualidade Garantida', 'Sabor Incomparável'];

        return (
          <div
            style={{
              minHeight: device === 'mobile' ? '490px' : `${Math.max(540, heroHeight)}px`,
              backgroundColor: colors.background || '#0A0A0A',
              fontFamily: `'${typography.bodyFont}', sans-serif`,
            }}
            className="relative w-full overflow-hidden flex items-center border-b border-white/[0.08]"
          >
            {/* Padrão japonês Seigaiha sutil à esquerda */}
            <div
              aria-hidden="true"
              style={{
                backgroundImage: SEIGAIHA_WAVE_BG,
                backgroundSize: '40px 20px',
                maskImage: 'linear-gradient(90deg, #000 0%, rgba(0,0,0,0.45) 45%, transparent 78%)',
                WebkitMaskImage:
                  'linear-gradient(90deg, #000 0%, rgba(0,0,0,0.45) 45%, transparent 78%)',
              }}
              className="absolute inset-0 pointer-events-none"
            />

            {/* Brilho quente terracota + foto de estúdio à direita */}
            <div
              aria-hidden="true"
              style={{
                background: `radial-gradient(62% 72% at 76% 52%, ${colors.primary || '#B8461A'}88 0%, rgba(138,50,19,0.22) 48%, transparent 75%)`,
              }}
              className="absolute inset-0 pointer-events-none"
            />

            {resolvedImage && (
              <img
                src={resolvedImage}
                alt={title}
                className={`absolute inset-0 w-full h-full object-cover ${
                  device === 'mobile' ? 'object-center opacity-45' : 'object-right opacity-95'
                }`}
              />
            )}

            {/* Scrim cinematográfico escuro à esquerda para leitura impecável */}
            <div
              aria-hidden="true"
              style={{
                background:
                  device === 'mobile'
                    ? 'linear-gradient(180deg, rgba(10,10,10,0.78) 0%, rgba(10,10,10,0.88) 100%)'
                    : 'linear-gradient(90deg, #0A0A0A 0%, rgba(10,10,10,0.95) 34%, rgba(10,10,10,0.55) 56%, rgba(10,10,10,0.12) 100%)',
              }}
              className="absolute inset-0 pointer-events-none"
            />

            <div
              style={{ maxWidth: `${layout.maxWidth}px` }}
              className="relative z-10 w-full mx-auto px-5 sm:px-8 py-12 sm:py-16"
            >
              <div
                className={`flex flex-col items-center text-center ${
                  device === 'mobile' ? 'max-w-md mx-auto' : 'max-w-[520px]'
                }`}
              >
                {/* Brasão de ondas Seigaiha ou logo real */}
                {store.logoUrl ? (
                  <img
                    src={store.logoUrl}
                    alt={store.name}
                    className="h-16 w-auto max-w-[180px] object-contain mb-3"
                  />
                ) : (
                  <IzakayaWaveCrest className="w-32 sm:w-40 h-auto mb-2 opacity-95" />
                )}

                <h1
                  style={{
                    fontFamily: `'${typography.headingFont}', sans-serif`,
                    color: colors.textPrimary || '#F2F2F2',
                    fontSize:
                      device === 'mobile'
                        ? '32px'
                        : `${Math.max(40, Math.min(54, typography.headingSize + 6))}px`,
                    lineHeight: 1.08,
                  }}
                  className="font-light uppercase tracking-[0.22em] w-full"
                >
                  {renderInlineEditable('title', title, '', undefined, false, {
                    enabled: shouldAnimateText,
                    align: 'center',
                  })}
                </h1>

                {brandSubtitle && (
                  <p
                    style={{ color: colors.textSecondary || '#9B9B9B' }}
                    className="text-xs sm:text-sm tracking-[0.38em] mt-2.5 opacity-90"
                  >
                    {brandSubtitle}
                  </p>
                )}

                {(subtitle || eyebrow) && (
                  <p
                    style={{ color: 'rgba(242,242,242,0.88)' }}
                    className="mt-5 text-[12px] sm:text-[13.5px] font-light uppercase tracking-[0.28em] leading-relaxed max-w-[360px]"
                  >
                    {renderInlineEditable('subtitle', subtitle || eyebrow, '', undefined, true, {
                      enabled: shouldAnimateText,
                      align: 'center',
                      delay: (elementAnimDelay ?? activeEffects.delay) + 0.14,
                      stagger: Math.max(0.015, activeEffects.stagger * 0.65),
                    })}
                  </p>
                )}

                {ctaText && (
                  <div className="mt-7">
                    <button
                      type="button"
                      onClick={() => {
                        if (mode === 'editor') return;
                        const menuEl = document.getElementById('produtos');
                        if (menuEl) {
                          menuEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        } else {
                          ctx.onNavigatePage('produtos');
                        }
                      }}
                      className="inline-flex items-center gap-2.5 px-7 h-11 rounded-full border border-white/65 bg-black/30 text-[#F2F2F2] text-sm font-normal hover:bg-white hover:text-black transition-colors"
                    >
                      <MessageCircle className="w-4 h-4 shrink-0" />
                      <span>{ctaText}</span>
                    </button>
                  </div>
                )}

                {/* 3 diferenciais com divisores sutis */}
                {perks.length > 0 && (
                  <div className="mt-10 pt-2 flex flex-wrap items-center justify-center gap-y-3 text-left">
                    {perks.slice(0, 3).map((perk, idx) => (
                      <div
                        key={idx}
                        className={`flex items-center gap-2.5 px-4 sm:px-5 text-[12px] font-light text-white/85 ${
                          idx > 0 ? 'sm:border-l sm:border-white/20' : ''
                        }`}
                      >
                        {idx === 0 ? (
                          <Truck className="w-4 h-4 text-white/80 shrink-0" />
                        ) : idx === 1 ? (
                          <ShieldCheck className="w-4 h-4 text-white/80 shrink-0" />
                        ) : (
                          <Sparkles className="w-4 h-4 text-white/80 shrink-0" />
                        )}
                        <span className="leading-tight max-w-[96px]">{perk}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      }

      if (heroLayout === 'shopify_full') {
        return (
          <div
            style={{
              minHeight: `${Math.max(300, heroHeight)}px`,
              backgroundColor: colors.secondary,
            }}
            className="relative w-full overflow-hidden flex items-center"
          >
            {resolvedImage && (
              <img
                src={resolvedImage}
                alt={title}
                className="absolute inset-0 w-full h-full object-cover object-center"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/50 to-black/25" />
            <div
              style={{ maxWidth: `${layout.maxWidth}px` }}
              className="relative z-10 w-full mx-auto px-6 sm:px-10 py-14 sm:py-20"
            >
              <div className="max-w-xl space-y-4 text-white">
                {eyebrow && (
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/80">
                    {renderInlineEditable('eyebrow', eyebrow, '')}
                  </p>
                )}
                <h1
                  style={{
                    ...headingStyle,
                    color: '#FFFFFF',
                    fontSize: device === 'mobile' ? '28px' : `${Math.max(34, typography.headingSize + 4)}px`,
                    lineHeight: 1.08,
                  }}
                  className="font-extrabold tracking-tight"
                >
                  {renderInlineEditable('title', title, '', undefined, false, {
                    enabled: shouldAnimateText,
                    align: 'left',
                  })}
                </h1>
                {subtitle && (
                  <p className="text-sm sm:text-base text-white/85 leading-relaxed max-w-lg">
                    {renderInlineEditable('subtitle', subtitle, '', undefined, true, {
                      enabled: shouldAnimateText,
                      align: 'left',
                      delay: (elementAnimDelay ?? activeEffects.delay) + 0.14,
                      stagger: Math.max(0.015, activeEffects.stagger * 0.6),
                    })}
                  </p>
                )}
                {ctaText && (
                  <div className="pt-2 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => mode !== 'editor' && ctx.onNavigatePage('produtos')}
                      style={{
                        backgroundColor: '#FFFFFF',
                        color: colors.textPrimary,
                        borderRadius: getButtonRadius(tokens),
                      }}
                      className="inline-flex items-center gap-2 px-7 h-11 text-xs font-extrabold uppercase tracking-wider shadow-lg hover:bg-slate-100 transition-all"
                    >
                      {ctaText}
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      }

      if (heroLayout === 'banner' && resolvedImage) {
        return (
          <div
            style={{
              borderRadius: `${layout.cardRadius}px`,
              minHeight: `${Math.max(220, heroHeight)}px`,
            }}
            className="relative w-full overflow-hidden flex items-end p-6 sm:p-10"
          >
            <img
              src={resolvedImage}
              alt={title}
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
            <div className="relative z-10 max-w-2xl space-y-3 text-white">
              {eyebrow && (
                <p className="text-xs font-bold uppercase tracking-[0.14em] opacity-85">
                  {renderInlineEditable('eyebrow', eyebrow, '')}
                </p>
              )}
              <h1
                style={{
                  ...headingStyle,
                  color: '#FFFFFF',
                  fontSize: device === 'mobile' ? '26px' : `${typography.headingSize}px`,
                }}
              >
                {renderInlineEditable('title', title, '', undefined, false, {
                  enabled: shouldAnimateText,
                  align: 'left',
                })}
              </h1>
              {subtitle && (
                <p className="text-sm sm:text-base text-white/85 max-w-xl">
                  {renderInlineEditable('subtitle', subtitle, '', undefined, true, {
                    enabled: shouldAnimateText,
                    align: 'left',
                    delay: (elementAnimDelay ?? activeEffects.delay) + 0.14,
                    stagger: Math.max(0.015, activeEffects.stagger * 0.6),
                  })}
                </p>
              )}
              {ctaText && (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => mode !== 'editor' && ctx.onNavigatePage('produtos')}
                    style={primaryButtonStyle()}
                    className={`inline-flex items-center gap-2 text-sm transition-all ${buttonHoverClass}`}
                  >
                    {ctaText}
                  </button>
                </div>
              )}
            </div>
          </div>
        );
      }

      const isSplit = heroLayout === 'split' && device !== 'mobile';

      return (
        <div
          style={{
            minHeight: `${Math.max(240, heroHeight)}px`,
          }}
          className={`grid gap-8 items-center ${
            isSplit ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
          }`}
        >
          <div
            className={`space-y-4 ${
              heroLayout === 'centered' ? 'text-center mx-auto max-w-2xl' : 'text-left'
            }`}
          >
            {eyebrow && (
              <p
                style={{ color: darkHero ? colors.accent : colors.primary }}
                className="text-xs font-bold uppercase tracking-[0.14em]"
              >
                {renderInlineEditable('eyebrow', eyebrow, '')}
              </p>
            )}
            <h1
              style={{
                ...headingStyle,
                color: darkHero ? '#FFFFFF' : element.style.textColor || colors.textPrimary,
                fontSize: device === 'mobile' ? '28px' : `${typography.headingSize}px`,
              }}
            >
              {renderInlineEditable('title', title, '', undefined, false, {
                enabled: shouldAnimateText,
                align: heroLayout === 'centered' ? 'center' : 'left',
              })}
            </h1>
            {subtitle && (
              <p
                style={{
                  ...bodyStyle,
                  color: darkHero ? 'rgba(255,255,255,0.78)' : colors.textSecondary,
                  fontSize: `${typography.bodySize + 1}px`,
                }}
              >
                {renderInlineEditable('subtitle', subtitle, '', undefined, true)}
              </p>
            )}
            <div
              className={`flex flex-wrap items-center gap-3 pt-2 ${
                heroLayout === 'centered' ? 'justify-center' : 'justify-start'
              }`}
            >
              {ctaText && (
                <button
                  type="button"
                  onClick={() => mode !== 'editor' && ctx.onNavigatePage('produtos')}
                  style={primaryButtonStyle()}
                  className={`inline-flex items-center gap-2 text-sm transition-all ${buttonHoverClass}`}
                >
                  {ctaText}
                </button>
              )}
              {secondaryCtaText && (
                <button
                  type="button"
                  onClick={() => mode !== 'editor' && ctx.onNavigatePage('categorias')}
                  style={{
                    borderRadius: getButtonRadius(tokens),
                    height: `${buttons.height}px`,
                    paddingLeft: `${buttons.paddingX}px`,
                    paddingRight: `${buttons.paddingX}px`,
                    borderColor: darkHero ? 'rgba(255,255,255,0.3)' : colors.border,
                    color: darkHero ? '#FFFFFF' : colors.textPrimary,
                  }}
                  className="inline-flex items-center gap-2 text-sm font-semibold border hover:opacity-80 transition-opacity"
                >
                  {secondaryCtaText}
                </button>
              )}
            </div>
          </div>

          {(isSplit || resolvedImage) && (
            <div
              style={{
                borderRadius: `${layout.cardRadius}px`,
                borderColor: darkHero ? 'rgba(255,255,255,0.12)' : colors.border,
                backgroundColor: darkHero ? 'rgba(255,255,255,0.05)' : colors.surface,
              }}
              className="overflow-hidden border aspect-[16/10] w-full flex items-center justify-center relative"
            >
              {resolvedImage ? (
                <img src={resolvedImage} alt={title} className="w-full h-full object-cover" />
              ) : (
                <div className="text-center p-6 opacity-50">
                  <ImageIcon className="w-10 h-10 mx-auto mb-2" />
                  <p className="text-xs font-medium">
                    Selecione este banner para enviar uma imagem no painel direito
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      );
    }

    case 'store_footer': {
      const isShopifyFooter = layout.footerVariant === 'shopify';
      const isIzakayaFooter = layout.footerVariant === 'izakaya';

      if (isIzakayaFooter) {
        const brandSubtitle = String(element.props.brandSubtitle || '寿司 · 日本料理');
        const footerTagline = String(
          element.props.copyrightNote || 'SUSHI DE QUALIDADE, SEMPRE COM VOCÊ'
        );
        const instaHandle = formatInstagramHandle(store.instagramUrl);
        const instaHref = resolveInstagramHref(store.instagramUrl);
        const openHours =
          Array.isArray(store.businessHours) && store.businessHours.length > 0
            ? store.businessHours.find((h) => !h.closed)
            : null;
        const hoursDisplay = openHours
          ? `Todos os dias das ${openHours.open} às ${openHours.close}`
          : 'Todos os dias das 18h às 23h';

        return (
          <footer
            style={{
              backgroundColor: colors.background || '#0A0A0A',
              color: colors.textPrimary || '#F2F2F2',
              borderTop: '1px solid rgba(255,255,255,0.14)',
              fontFamily: `'${typography.bodyFont}', sans-serif`,
            }}
            className="w-full"
          >
            <div
              style={{ maxWidth: `${layout.maxWidth}px` }}
              className={`mx-auto px-5 sm:px-8 py-12 grid gap-8 ${
                device === 'mobile'
                  ? 'grid-cols-1'
                  : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr_0.7fr] lg:divide-x lg:divide-white/[0.12]'
              }`}
            >
              {/* Col 1: Brasão e Marca */}
              <div className="flex flex-col items-start justify-center lg:pr-6">
                <div className="inline-flex flex-col items-center leading-none">
                  {store.logoUrl ? (
                    <img
                      src={store.logoUrl}
                      alt={store.name}
                      className="h-10 w-auto max-w-[140px] object-contain mb-1.5"
                    />
                  ) : (
                    <IzakayaWaveCrest className="w-[88px] h-auto opacity-90" />
                  )}
                  <span
                    style={{ fontFamily: `'${typography.headingFont}', sans-serif` }}
                    className="text-base font-light uppercase tracking-[0.24em] mt-1.5 text-[#F2F2F2]"
                  >
                    {store.name}
                  </span>
                  {brandSubtitle && (
                    <span className="text-[9px] tracking-[0.32em] text-[#9B9B9B] mt-1.5">
                      {brandSubtitle}
                    </span>
                  )}
                </div>
              </div>

              {/* Col 2: Contato */}
              <div className="lg:px-7 space-y-3">
                <h4 className="text-[14px] font-medium text-[#F2F2F2]">Contato</h4>
                <div className="space-y-2.5 text-[13.5px] font-light text-[#D4D4D4]">
                  {store.whatsapp && (
                    <a
                      href={
                        mode === 'editor'
                          ? undefined
                          : `https://wa.me/${store.whatsapp.replace(/\D/g, '')}`
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => mode === 'editor' && e.preventDefault()}
                      className="flex items-center gap-2.5 hover:text-white transition-colors"
                    >
                      <MessageCircle className="w-4 h-4 text-white/75 shrink-0" />
                      <span>{store.whatsapp}</span>
                    </a>
                  )}
                  {instaHandle && (
                    <a
                      href={mode === 'editor' ? undefined : instaHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => mode === 'editor' && e.preventDefault()}
                      className="flex items-center gap-2.5 hover:text-white transition-colors"
                    >
                      <Instagram className="w-4 h-4 text-white/75 shrink-0" />
                      <span>{instaHandle}</span>
                    </a>
                  )}
                  {!store.whatsapp && !instaHandle && (
                    <p className="text-[#9B9B9B] text-xs">
                      Configure seu WhatsApp e Instagram em Configurações.
                    </p>
                  )}
                </div>
              </div>

              {/* Col 3: Horário de Atendimento */}
              <div className="lg:px-7 space-y-3">
                <h4 className="text-[14px] font-medium text-[#F2F2F2]">Horário de Atendimento</h4>
                <div className="flex items-start gap-2.5 text-[13.5px] font-light text-[#D4D4D4]">
                  <Clock className="w-4 h-4 text-white/75 shrink-0 mt-0.5" />
                  <span>{hoursDisplay}</span>
                </div>
              </div>

              {/* Col 4: Siga-nos */}
              <div className="lg:pl-7 space-y-3">
                <h4 className="text-[14px] font-medium text-[#F2F2F2]">Siga-nos</h4>
                <div className="flex items-center gap-3.5 text-white/80">
                  {instaHref && (
                    <a
                      href={mode === 'editor' ? undefined : instaHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => mode === 'editor' && e.preventDefault()}
                      aria-label="Instagram"
                      className="w-9 h-9 rounded-full border border-white/20 flex items-center justify-center hover:border-white hover:text-white transition-colors"
                    >
                      <Instagram className="w-4 h-4" />
                    </a>
                  )}
                  {store.whatsapp && (
                    <a
                      href={
                        mode === 'editor'
                          ? undefined
                          : `https://wa.me/${store.whatsapp.replace(/\D/g, '')}`
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => mode === 'editor' && e.preventDefault()}
                      aria-label="WhatsApp"
                      className="w-9 h-9 rounded-full border border-white/20 flex items-center justify-center hover:border-white hover:text-white transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => mode !== 'editor' && ctx.onOpenCart()}
                    aria-label="Abrir sacola"
                    className="w-9 h-9 rounded-full border border-white/20 flex items-center justify-center hover:border-white hover:text-white transition-colors"
                  >
                    <ShoppingBag className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Faixa inferior com padrão Seigaiha */}
            <div
              style={{
                borderTop: '1px solid rgba(255,255,255,0.12)',
                backgroundImage: SEIGAIHA_WAVE_BG,
                backgroundSize: '40px 20px',
              }}
              className="py-5 px-4 text-center"
            >
              <p className="text-[10.5px] sm:text-[11px] font-light uppercase tracking-[0.26em] text-[#9B9B9B]">
                {store.name} · {footerTagline}
              </p>
            </div>
          </footer>
        );
      }

      if (isShopifyFooter) {
        const instaHandle = formatInstagramHandle(store.instagramUrl);
        const instaHref = resolveInstagramHref(store.instagramUrl);
        const hoursEntries = store.businessHours || [];

        return (
          <footer
            style={{
              backgroundColor: element.style.backgroundColor || '#FFFFFF',
              borderTop: `1px solid ${colors.border}`,
              color: colors.textSecondary,
            }}
            className="w-full pt-12 pb-6 px-5 sm:px-8"
          >
            <div
              style={{ maxWidth: `${layout.maxWidth}px` }}
              className={`mx-auto grid gap-8 ${
                device === 'mobile'
                  ? 'grid-cols-1'
                  : device === 'tablet'
                    ? 'grid-cols-2'
                    : 'grid-cols-1 md:grid-cols-4'
              }`}
            >
              {/* Col 1: Sobre + Instagram */}
              <div className="space-y-3">
                <div className="flex items-center gap-2.5">
                  {store.logoUrl && (
                    <img
                      src={store.logoUrl}
                      alt={store.name}
                      className="w-8 h-8 object-contain shrink-0"
                    />
                  )}
                  <span
                    style={{
                      fontFamily: `'${typography.headingFont}', sans-serif`,
                      color: colors.textPrimary,
                    }}
                    className="text-base font-extrabold uppercase tracking-tight"
                  >
                    {store.name}
                  </span>
                </div>
                <p style={{ color: colors.textSecondary }} className="text-xs leading-relaxed">
                  {store.description ||
                    'Loja oficial com produtos selecionados, compra rápida e atendimento direto pelo WhatsApp.'}
                </p>
                {instaHandle && (
                  <a
                    href={mode === 'editor' ? undefined : instaHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => mode === 'editor' && e.preventDefault()}
                    style={{ color: colors.textPrimary }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold hover:underline pt-1"
                  >
                    <Instagram className="w-3.5 h-3.5" />
                    <span>{instaHandle}</span>
                  </a>
                )}
              </div>

              {/* Col 2: Categorias */}
              <div className="space-y-2.5">
                <h4
                  style={{ color: colors.textPrimary }}
                  className="text-[11px] font-extrabold uppercase tracking-[0.1em]"
                >
                  Categorias
                </h4>
                <div className="flex flex-col gap-1.5">
                  {activeCategories.slice(0, 5).map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        ctx.onSelectCategory(cat.name);
                        ctx.onNavigatePage('produtos');
                      }}
                      style={{ color: colors.textSecondary }}
                      className="text-xs text-left hover:underline hover:opacity-100"
                    >
                      {cat.name}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      ctx.onSelectCategory('Tudo');
                      ctx.onNavigatePage('produtos');
                    }}
                    style={{ color: colors.textPrimary }}
                    className="text-xs font-semibold text-left underline underline-offset-2 pt-1"
                  >
                    Ver todas
                  </button>
                </div>
              </div>

              {/* Col 3: Contato */}
              <div className="space-y-2.5">
                <h4
                  style={{ color: colors.textPrimary }}
                  className="text-[11px] font-extrabold uppercase tracking-[0.1em]"
                >
                  Contato
                </h4>
                <div style={{ color: colors.textSecondary }} className="space-y-2 text-xs">
                  {store.whatsapp && (
                    <a
                      href={mode === 'editor' ? undefined : `https://wa.me/${store.whatsapp.replace(/\D/g, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => mode === 'editor' && e.preventDefault()}
                      className="flex items-center gap-2 hover:underline"
                    >
                      <MessageCircle className="w-3.5 h-3.5 shrink-0" style={{ color: colors.success }} />
                      <span>{store.whatsapp}</span>
                    </a>
                  )}
                  {store.contactEmail && (
                    <p className="flex items-center gap-2">
                      <Mail className="w-3.5 h-3.5 opacity-65 shrink-0" />
                      <span className="truncate">{store.contactEmail}</span>
                    </p>
                  )}
                  {(store.address || store.city) && (
                    <p className="flex items-start gap-2">
                      <MapPin className="w-3.5 h-3.5 opacity-65 shrink-0 mt-0.5" />
                      <span>
                        {[store.address, store.neighborhood, store.city].filter(Boolean).join(', ')}
                      </span>
                    </p>
                  )}
                </div>
              </div>

              {/* Col 4: Atendimento & Horários */}
              <div className="space-y-2.5">
                <h4
                  style={{ color: colors.textPrimary }}
                  className="text-[11px] font-extrabold uppercase tracking-[0.1em] flex items-center gap-1.5"
                >
                  <Clock className="w-3.5 h-3.5" />
                  Atendimento
                </h4>
                <div className="space-y-1 text-xs">
                  {hoursEntries.length > 0 ? (
                    hoursEntries.slice(0, 4).map((h, i) => (
                      <div key={i} className="flex items-center justify-between gap-2">
                        <span style={{ color: colors.textSecondary }}>{h.day}</span>
                        <span
                          style={{ color: colors.textPrimary }}
                          className="font-semibold tabular-nums"
                        >
                          {!h.closed ? `${h.open} – ${h.close}` : 'Fechado'}
                        </span>
                      </div>
                    ))
                  ) : (
                    <p style={{ color: colors.textSecondary }}>
                      Atendimento online todos os dias via WhatsApp.
                    </p>
                  )}
                </div>
                <p
                  style={{ color: colors.textSecondary }}
                  className="text-[11px] pt-1.5 leading-relaxed opacity-85"
                >
                  Compra finalizada rapidamente pelo WhatsApp com acompanhamento do pedido.
                </p>
              </div>
            </div>

            <div
              style={{
                maxWidth: `${layout.maxWidth}px`,
                borderColor: colors.border,
                color: colors.textSecondary,
              }}
              className="mx-auto mt-10 pt-5 border-t text-[11px] flex flex-wrap items-center justify-between gap-3"
            >
              <span>
                © {new Date().getFullYear()} {store.name}.{' '}
                {String(element.props.copyrightNote || 'Todos os direitos reservados.')}
              </span>
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => ctx.onNavigatePage('politicas')}
                  className="hover:underline"
                >
                  Políticas e Privacidade
                </button>
                <button
                  type="button"
                  onClick={() => ctx.onNavigatePage('sobre')}
                  className="hover:underline"
                >
                  Sobre a Loja
                </button>
                <button
                  type="button"
                  onClick={() => ctx.onNavigatePage('contato')}
                  className="hover:underline"
                >
                  Contato
                </button>
              </div>
            </div>
          </footer>
        );
      }

      const isDark = layout.footerVariant === 'dark';
      const footerBg = isDark ? '#0B1120' : colors.surface;
      const footerTitle = isDark ? '#FFFFFF' : colors.textPrimary;
      const footerText = isDark ? '#94A3B8' : colors.textSecondary;

      return (
        <footer
          style={{
            backgroundColor: element.style.backgroundColor || footerBg,
            borderTop: `1px solid ${isDark ? '#1E293B' : colors.border}`,
          }}
          className="w-full py-10 px-5 sm:px-8"
        >
          <div
            style={{ maxWidth: `${layout.maxWidth}px` }}
            className={`mx-auto grid gap-8 ${
              device === 'mobile' ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-3'
            }`}
          >
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                {store.logoUrl && (
                  <img
                    src={store.logoUrl}
                    alt={store.name}
                    className="w-8 h-8 object-contain shrink-0"
                  />
                )}
                <span
                  style={{
                    fontFamily: `'${typography.headingFont}', sans-serif`,
                    color: footerTitle,
                  }}
                  className="text-base font-bold"
                >
                  {store.name}
                </span>
              </div>
              <p style={{ color: footerText }} className="text-xs leading-relaxed">
                {store.description || 'Loja oficial com atendimento rápido e pedido online.'}
              </p>
            </div>

            <div className="space-y-2">
              <h4 style={{ color: footerTitle }} className="text-xs font-bold uppercase tracking-wider">
                Páginas
              </h4>
              <div className="flex flex-col gap-1.5">
                {ctx.pages.slice(0, 6).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => ctx.onNavigatePage(p.id)}
                    style={{ color: footerText }}
                    className="text-xs text-left hover:underline"
                  >
                    {p.title}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <h4 style={{ color: footerTitle }} className="text-xs font-bold uppercase tracking-wider">
                Contato
              </h4>
              {element.props.showAddress !== false && (store.address || store.city) && (
                <p style={{ color: footerText }} className="text-xs flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{[store.address, store.neighborhood, store.city].filter(Boolean).join(' • ')}</span>
                </p>
              )}
              {store.whatsapp && (
                <p style={{ color: footerText }} className="text-xs flex items-center gap-2">
                  <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>WhatsApp: {store.whatsapp}</span>
                </p>
              )}
            </div>
          </div>

          <div
            style={{
              maxWidth: `${layout.maxWidth}px`,
              borderColor: isDark ? '#1E293B' : colors.border,
              color: footerText,
            }}
            className="mx-auto mt-8 pt-5 border-t text-[11px] flex flex-wrap justify-between gap-2"
          >
            <span>
              © {new Date().getFullYear()} {store.name}.{' '}
              {String(element.props.copyrightNote || 'Todos os direitos reservados.')}
            </span>
          </div>
        </footer>
      );
    }

    // =========================================================================
    // PRODUTOS E VENDAS (100% DADOS REAIS DA LOJA)
    // =========================================================================
    case 'product_grid': {
      const title = String(element.props.title || 'Nossos Produtos');
      const subtitle = String(element.props.subtitle || '');
      const maxItems = Number(element.props.maxItems || 24);
      const showCatFilter = element.props.showCategoryFilter !== false;
      const showSearch = Boolean(element.props.showSearchFilter);
      const showFacetedFilters = Boolean(element.props.showFacetedFilters);
      const cardStyle = String(
        element.props.cardStyle ||
          (layout.headerVariant === 'shopify'
            ? 'shopify'
            : layout.headerVariant === 'izakaya'
              ? 'izakaya'
              : 'standard')
      );

      if (showFacetedFilters) {
        const items = facetedProducts.slice(0, maxItems);
        const headingLabel = ctx.selectedCategory === 'Tudo' ? title : ctx.selectedCategory;

        const toggleInList = (list: string[], val: string, setter: (v: string[]) => void) => {
          setter(list.includes(val) ? list.filter((item) => item !== val) : [...list, val]);
        };

        const renderFiltersSidebar = () => (
          <aside className="space-y-6 text-sm">
            <div className="flex items-center justify-between">
              <h3 style={{ color: colors.textPrimary }} className="text-sm font-bold">
                Filtros
              </h3>
              {hasActiveFacets && (
                <button
                  type="button"
                  onClick={resetFacets}
                  style={{ color: colors.primary }}
                  className="text-xs font-semibold hover:underline"
                >
                  Limpar
                </button>
              )}
            </div>

            {/* Categorias rápidas no sidebar */}
            {activeCategories.length > 0 && (
              <div className="space-y-2">
                <p
                  style={{ color: colors.textSecondary }}
                  className="text-[10px] font-bold uppercase tracking-[0.12em]"
                >
                  Categoria
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => ctx.onSelectCategory('Tudo')}
                    style={{
                      backgroundColor: ctx.selectedCategory === 'Tudo' ? colors.primary : colors.surface,
                      color: ctx.selectedCategory === 'Tudo' ? buttons.textColor : colors.textPrimary,
                      borderColor:
                        ctx.selectedCategory === 'Tudo' ? colors.primary : colors.border,
                    }}
                    className="px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors"
                  >
                    Todas
                  </button>
                  {activeCategories.map((cat) => {
                    const active = ctx.selectedCategory === cat.name;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => ctx.onSelectCategory(cat.name)}
                        style={{
                          backgroundColor: active ? colors.primary : colors.surface,
                          color: active ? buttons.textColor : colors.textPrimary,
                          borderColor: active ? colors.primary : colors.border,
                        }}
                        className="px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors"
                      >
                        {cat.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* PREÇO */}
            <div className="space-y-2.5 pt-2 border-t" style={{ borderColor: colors.border }}>
              <p
                style={{ color: colors.textSecondary }}
                className="text-[10px] font-bold uppercase tracking-[0.12em]"
              >
                Preço
              </p>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  value={priceMinInput}
                  onChange={(e) => setPriceMinInput(e.target.value)}
                  placeholder={`R$ ${catalogPriceBounds.min}`}
                  style={{
                    borderColor: colors.border,
                    backgroundColor: colors.surface,
                    color: colors.textPrimary,
                  }}
                  className="w-full px-2.5 py-1.5 rounded-lg border text-xs outline-none tabular-nums placeholder:opacity-50"
                />
                <span style={{ color: colors.textSecondary }} className="text-xs">
                  –
                </span>
                <input
                  type="number"
                  min={0}
                  value={priceMaxInput}
                  onChange={(e) => setPriceMaxInput(e.target.value)}
                  placeholder={`R$ ${catalogPriceBounds.max}`}
                  style={{
                    borderColor: colors.border,
                    backgroundColor: colors.surface,
                    color: colors.textPrimary,
                  }}
                  className="w-full px-2.5 py-1.5 rounded-lg border text-xs outline-none tabular-nums placeholder:opacity-50"
                />
              </div>
              <input
                type="range"
                min={catalogPriceBounds.min}
                max={Math.max(catalogPriceBounds.max, catalogPriceBounds.min + 1)}
                value={priceMaxInput !== '' ? Number(priceMaxInput) : catalogPriceBounds.max}
                onChange={(e) => setPriceMaxInput(e.target.value)}
                style={{ accentColor: colors.primary, backgroundColor: colors.border }}
                className="w-full h-1.5 rounded-lg cursor-pointer"
              />
              <div
                style={{ color: colors.textSecondary }}
                className="flex justify-between text-[11px] tabular-nums"
              >
                <span>{formatPrice(catalogPriceBounds.min)}</span>
                <span>{formatPrice(catalogPriceBounds.max)}</span>
              </div>
            </div>

            {/* MARCA */}
            {availableBrands.length > 0 && (
              <div className="space-y-2 pt-2 border-t" style={{ borderColor: colors.border }}>
                <p
                  style={{ color: colors.textSecondary }}
                  className="text-[10px] font-bold uppercase tracking-[0.12em]"
                >
                  Marca
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {availableBrands.map((brand) => {
                    const checked = selectedBrands.includes(brand);
                    return (
                      <button
                        key={brand}
                        type="button"
                        onClick={() => toggleInList(selectedBrands, brand, setSelectedBrands)}
                        style={{
                          backgroundColor: checked ? colors.primary : colors.surface,
                          color: checked ? buttons.textColor : colors.textPrimary,
                          borderColor: checked ? colors.primary : colors.border,
                        }}
                        className="px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors"
                      >
                        {brand}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* DISPONIBILIDADE */}
            <div className="space-y-2 pt-2 border-t" style={{ borderColor: colors.border }}>
              <p
                style={{ color: colors.textSecondary }}
                className="text-[10px] font-bold uppercase tracking-[0.12em]"
              >
                Disponibilidade
              </p>
              <button
                type="button"
                onClick={() => setOnlyInStock((v) => !v)}
                style={{
                  backgroundColor: onlyInStock ? colors.primary : colors.surface,
                  color: onlyInStock ? buttons.textColor : colors.textPrimary,
                  borderColor: onlyInStock ? colors.primary : colors.border,
                }}
                className="px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors"
              >
                Em estoque
              </button>
            </div>

            {/* COR / VARIAÇÃO */}
            {availableColorFacets.length > 0 && (
              <div className="space-y-2 pt-2 border-t" style={{ borderColor: colors.border }}>
                <p
                  style={{ color: colors.textSecondary }}
                  className="text-[10px] font-bold uppercase tracking-[0.12em]"
                >
                  Cor / Variação
                </p>
                <div className="space-y-2">
                  {availableColorFacets.map((facet) => {
                    const checked = selectedColors.includes(facet.name);
                    return (
                      <label
                        key={facet.name}
                        style={{ color: colors.textPrimary }}
                        className="flex items-center gap-2.5 cursor-pointer text-xs hover:opacity-80"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            toggleInList(selectedColors, facet.name, setSelectedColors)
                          }
                          style={{ accentColor: colors.primary }}
                          className="w-3.5 h-3.5 rounded"
                        />
                        <span
                          className="w-3.5 h-3.5 rounded-full border shrink-0"
                          style={{ backgroundColor: facet.colorHex, borderColor: colors.border }}
                        />
                        <span className="truncate">{facet.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {/* FABRICANTE */}
            {availableManufacturers.length > 0 && (
              <div className="space-y-2 pt-2 border-t" style={{ borderColor: colors.border }}>
                <p
                  style={{ color: colors.textSecondary }}
                  className="text-[10px] font-bold uppercase tracking-[0.12em]"
                >
                  Fabricante
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {availableManufacturers.map((mfg) => {
                    const checked = selectedManufacturers.includes(mfg);
                    return (
                      <button
                        key={mfg}
                        type="button"
                        onClick={() =>
                          toggleInList(selectedManufacturers, mfg, setSelectedManufacturers)
                        }
                        style={{
                          backgroundColor: checked ? colors.primary : colors.surface,
                          color: checked ? buttons.textColor : colors.textPrimary,
                          borderColor: checked ? colors.primary : colors.border,
                        }}
                        className="px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors"
                      >
                        {mfg}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </aside>
        );

        return (
          <div id="produtos" className="space-y-6">
            {/* Breadcrumb + Título + Ordenar */}
            <div className="space-y-2">
              <div
                style={{ color: colors.textSecondary }}
                className="flex items-center gap-1.5 text-xs"
              >
                <button
                  type="button"
                  onClick={() => {
                    ctx.onSelectCategory('Tudo');
                    ctx.onNavigatePage('inicio');
                  }}
                  className="hover:underline"
                >
                  Início
                </button>
                <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                <span style={{ color: colors.textPrimary }} className="font-semibold">
                  {headingLabel}
                </span>
              </div>

              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1
                    style={{
                      ...headingStyle,
                      fontSize: device === 'mobile' ? '24px' : '30px',
                    }}
                  >
                    {headingLabel}
                  </h1>
                  <p
                    style={{ color: colors.textSecondary }}
                    className="text-xs mt-1 tabular-nums"
                  >
                    {facetedProducts.length}{' '}
                    {facetedProducts.length === 1 ? 'produto' : 'produtos'}
                  </p>
                </div>

                <div className="flex items-center gap-2.5">
                  {device === 'mobile' && (
                    <button
                      type="button"
                      onClick={() => setMobileFiltersOpen((v) => !v)}
                      style={{
                        borderColor: colors.border,
                        backgroundColor: colors.surface,
                        color: colors.textPrimary,
                      }}
                      className="inline-flex items-center gap-1.5 px-3 h-9 rounded-lg border text-xs font-semibold"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      Filtros
                    </button>
                  )}
                  <div className="flex items-center gap-2 text-xs">
                    <span style={{ color: colors.textSecondary }}>Ordenar:</span>
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                      style={{
                        borderColor: colors.border,
                        backgroundColor: colors.surface,
                        color: colors.textPrimary,
                      }}
                      className="h-9 px-3 rounded-lg border text-xs font-semibold outline-none"
                    >
                      <option value="relevance">Relevância</option>
                      <option value="price_asc">Menor preço</option>
                      <option value="price_desc">Maior preço</option>
                      <option value="discount">Maior desconto</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>

            {device === 'mobile' && mobileFiltersOpen && (
              <div
                style={{ borderColor: colors.border, backgroundColor: colors.surface }}
                className="p-4 rounded-xl border"
              >
                {renderFiltersSidebar()}
              </div>
            )}

            <div
              className={`grid gap-8 items-start ${
                device === 'mobile' ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-[230px_1fr]'
              }`}
            >
              {device !== 'mobile' && renderFiltersSidebar()}

              <div>
                {items.length > 0 ? (
                  <div
                    style={{
                      ...getGridColsClass(
                        device,
                        Math.min(3, layout.productColumnsDesktop),
                        2,
                        2
                      ),
                      gap: `${layout.productGap}px`,
                    }}
                  >
                    {items.map((p) => renderProductCard(p, cardStyle))}
                  </div>
                ) : (
                  <div
                    style={{ borderColor: colors.border, backgroundColor: colors.surface }}
                    className="border border-dashed rounded-2xl p-12 text-center space-y-2"
                  >
                    <ShoppingBag className="w-8 h-8 mx-auto opacity-35" />
                    <p style={{ color: colors.textPrimary }} className="text-sm font-semibold">
                      Nenhum produto encontrado com esses filtros
                    </p>
                    {hasActiveFacets && (
                      <button
                        type="button"
                        onClick={resetFacets}
                        style={{ color: colors.primary }}
                        className="text-xs font-bold underline"
                      >
                        Limpar todos os filtros
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      }

      const items = filteredProducts.slice(0, maxItems);
      const isIzakayaGrid = cardStyle === 'izakaya';

      if (isIzakayaGrid) {
        const eyebrowLabel = String(element.props.eyebrow || 'NOSSO');
        return (
          <div
            id="produtos"
            style={{ fontFamily: `'${typography.bodyFont}', sans-serif` }}
            className="space-y-8"
          >
            {/* Título centralizado com fios laterais (NOSSO / CARDÁPIO) */}
            <div className="text-center space-y-1.5">
              {eyebrowLabel && (
                <p
                  style={{ color: colors.textSecondary || '#9B9B9B' }}
                  className="text-[11px] font-normal uppercase tracking-[0.42em]"
                >
                  {renderInlineEditable('eyebrow', eyebrowLabel, '')}
                </p>
              )}
              <div className="flex items-center justify-center gap-4 sm:gap-6">
                <span
                  aria-hidden="true"
                  className="hidden sm:block flex-1 max-w-[200px] h-px bg-gradient-to-r from-transparent to-white/25"
                />
                <h2
                  style={{
                    fontFamily: `'${typography.headingFont}', sans-serif`,
                    color: colors.textPrimary || '#F2F2F2',
                  }}
                  className="text-2xl sm:text-[32px] font-light uppercase tracking-[0.28em]"
                >
                  {renderInlineEditable('title', title, '')}
                </h2>
                <span
                  aria-hidden="true"
                  className="hidden sm:block flex-1 max-w-[200px] h-px bg-gradient-to-l from-transparent to-white/25"
                />
              </div>
            </div>

            {/* Busca opcional no cardápio Izakaya */}
            {showSearch && (
              <div className="flex justify-center">
                <div
                  style={{
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    color: colors.textPrimary,
                  }}
                  className="flex items-center gap-2.5 px-4 h-11 rounded-full border w-full max-w-md"
                >
                  <Search className="w-4 h-4 opacity-50 shrink-0" />
                  <input
                    type="text"
                    value={ctx.searchQuery}
                    onChange={(e) => ctx.onSearchChange(e.target.value)}
                    placeholder="Buscar no cardápio..."
                    style={{ color: colors.textPrimary }}
                    className="bg-transparent text-sm font-light outline-none flex-1 placeholder:opacity-50"
                  />
                </div>
              </div>
            )}

            {/* Abas de categoria em pílula estilo Kim Sushi */}
            {showCatFilter && activeCategories.length > 0 && (
              <div className="flex items-center sm:justify-center gap-2.5 overflow-x-auto pb-1.5 scrollbar-hide">
                <button
                  type="button"
                  onClick={() => ctx.onSelectCategory('Tudo')}
                  className={`px-5 py-2 rounded-full text-[13.5px] border whitespace-nowrap transition-all ${
                    ctx.selectedCategory === 'Tudo'
                      ? 'bg-[#F2F2F2] text-[#0A0A0A] border-[#F2F2F2] font-medium'
                      : 'bg-transparent text-[#D4D4D4] border-white/25 hover:border-white/70 hover:text-white font-light'
                  }`}
                >
                  Todos
                </button>
                {activeCategories.map((cat) => {
                  const active = ctx.selectedCategory === cat.name;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => ctx.onSelectCategory(cat.name)}
                      className={`px-5 py-2 rounded-full text-[13.5px] border whitespace-nowrap transition-all ${
                        active
                          ? 'bg-[#F2F2F2] text-[#0A0A0A] border-[#F2F2F2] font-medium'
                          : 'bg-transparent text-[#D4D4D4] border-white/25 hover:border-white/70 hover:text-white font-light'
                      }`}
                    >
                      {cat.name}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Grade 5 colunas desktop / 3 tablet / 2 mobile */}
            {items.length > 0 ? (
              <div
                style={{
                  ...getGridColsClass(
                    device,
                    layout.productColumnsDesktop,
                    layout.productColumnsTablet,
                    layout.productColumnsMobile
                  ),
                  gap: `${layout.productGap}px`,
                }}
              >
                {items.map((p) => renderProductCard(p, 'izakaya'))}
              </div>
            ) : (
              <div
                style={{
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                }}
                className="border border-dashed rounded-2xl p-10 text-center"
              >
                <ShoppingBag className="w-8 h-8 mx-auto mb-2 opacity-30" />
                <p style={{ color: colors.textPrimary }} className="text-sm font-medium">
                  Nenhum item encontrado nesta categoria
                </p>
                <p style={{ color: colors.textSecondary }} className="text-xs mt-1">
                  Cadastre produtos ou altere o filtro para visualizar o cardápio.
                </p>
              </div>
            )}
          </div>
        );
      }

      return (
        <div id="produtos" className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h2 style={{ ...headingStyle, fontSize: `${typography.subtitleSize + 6}px` }}>
                {renderInlineEditable('title', title, '')}
              </h2>
              {subtitle && (
                <p style={bodyStyle} className="text-sm mt-1">
                  {renderInlineEditable('subtitle', subtitle, '')}
                </p>
              )}
            </div>

            {showSearch && (
              <div
                style={{ backgroundColor: colors.surface, borderColor: colors.border }}
                className="flex items-center gap-2 px-3 h-10 rounded-xl border w-full sm:w-64"
              >
                <Search className="w-4 h-4 opacity-50" />
                <input
                  type="text"
                  value={ctx.searchQuery}
                  onChange={(e) => ctx.onSearchChange(e.target.value)}
                  placeholder="Filtrar catálogo..."
                  style={{ color: colors.textPrimary }}
                  className="bg-transparent text-sm outline-none flex-1"
                />
              </div>
            )}
          </div>

          {showCatFilter && activeCategories.length > 0 && (
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
              <button
                type="button"
                onClick={() => ctx.onSelectCategory('Tudo')}
                style={{
                  backgroundColor: ctx.selectedCategory === 'Tudo' ? colors.primary : colors.surface,
                  color: ctx.selectedCategory === 'Tudo' ? buttons.textColor : colors.textPrimary,
                  borderColor: colors.border,
                  borderRadius: getButtonRadius(tokens),
                }}
                className="px-4 py-2 text-xs font-semibold border whitespace-nowrap transition-colors"
              >
                Tudo
              </button>
              {activeCategories.map((cat) => {
                const active = ctx.selectedCategory === cat.name;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => ctx.onSelectCategory(cat.name)}
                    style={{
                      backgroundColor: active ? colors.primary : colors.surface,
                      color: active ? buttons.textColor : colors.textPrimary,
                      borderColor: colors.border,
                      borderRadius: getButtonRadius(tokens),
                    }}
                    className="px-4 py-2 text-xs font-semibold border whitespace-nowrap transition-colors"
                  >
                    {cat.name}
                  </button>
                );
              })}
            </div>
          )}

          {items.length > 0 ? (
            <div
              style={{
                ...getGridColsClass(
                  device,
                  layout.productColumnsDesktop,
                  layout.productColumnsTablet,
                  layout.productColumnsMobile
                ),
                gap: `${layout.productGap}px`,
              }}
            >
              {items.map((p) => renderProductCard(p, cardStyle))}
            </div>
          ) : (
            <div
              style={{ borderColor: colors.border, backgroundColor: colors.surface }}
              className="border border-dashed rounded-2xl p-10 text-center"
            >
              <ShoppingBag className="w-8 h-8 mx-auto mb-2 opacity-35" />
              <p style={{ color: colors.textPrimary }} className="text-sm font-semibold">
                Nenhum produto ativo encontrado neste filtro
              </p>
              <p style={{ color: colors.textSecondary }} className="text-xs mt-1">
                Os produtos cadastrados no módulo Produtos da sua loja aparecem automaticamente aqui.
              </p>
            </div>
          )}
        </div>
      );
    }

    case 'featured_product': {
      const targetId = String(element.props.productId || '');
      const featured =
        activeProducts.find((p) => p.id === targetId) ||
        activeProducts.find((p) => p.onOffer) ||
        activeProducts[0];
      const eyebrow = String(element.props.eyebrow || 'Escolha da casa');
      const ctaText = String(element.props.ctaText || 'Comprar agora');

      if (!featured) {
        return (
          <div
            style={{ borderColor: colors.border, backgroundColor: colors.surface }}
            className="border border-dashed rounded-2xl p-8 text-center"
          >
            <p style={{ color: colors.textSecondary }} className="text-sm">
              Cadastre ao menos um produto ativo na loja para exibir o bloco Produto em Destaque.
            </p>
          </div>
        );
      }

      const finalPrice = featured.promotionPrice || featured.price;

      return (
        <div
          style={{
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderRadius: `${layout.cardRadius}px`,
          }}
          className={`grid gap-6 sm:gap-10 p-5 sm:p-8 border items-center ${
            device === 'mobile' ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'
          }`}
        >
          <div
            style={{
              borderRadius: `${Math.max(4, layout.cardRadius - 4)}px`,
              backgroundColor: colors.background,
            }}
            className="aspect-[4/3] overflow-hidden"
          >
            {featured.imageUrl ? (
              <img src={featured.imageUrl} alt={featured.name} className="w-full h-full object-cover" />
            ) : (
              <div
                style={{ color: colors.textSecondary }}
                className="w-full h-full flex items-center justify-center opacity-40"
              >
                <ImageIcon className="w-10 h-10" />
              </div>
            )}
          </div>
          <div className="space-y-4">
            <span
              style={{ color: colors.primary }}
              className="text-xs font-bold uppercase tracking-[0.14em]"
            >
              {eyebrow}
            </span>
            <h2 style={{ ...headingStyle, fontSize: `${typography.subtitleSize + 10}px` }}>
              {featured.name}
            </h2>
            <p style={bodyStyle} className="text-sm leading-relaxed">
              {featured.description}
            </p>
            <div className="flex items-baseline gap-3 tabular-nums">
              <span style={{ color: colors.primary }} className="text-2xl font-bold">
                {formatPrice(finalPrice)}
              </span>
              {featured.promotionPrice && featured.promotionPrice < featured.price && (
                <span style={{ color: colors.textSecondary }} className="text-sm line-through opacity-70">
                  {formatPrice(featured.price)}
                </span>
              )}
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => mode !== 'editor' && ctx.onSelectProduct(featured)}
                style={primaryButtonStyle()}
                className={`inline-flex items-center gap-2 text-sm transition-all ${buttonHoverClass}`}
              >
                <ShoppingBag className="w-4 h-4" />
                {ctaText}
              </button>
            </div>
          </div>
        </div>
      );
    }

    case 'product_list': {
      const title = String(element.props.title || 'Lista de Produtos');
      const maxItems = Number(element.props.maxItems || 10);
      const items = filteredProducts.slice(0, maxItems);
      return (
        <div className="space-y-4">
          <h2 style={{ ...headingStyle, fontSize: `${typography.subtitleSize + 4}px` }}>
            {renderInlineEditable('title', title, '')}
          </h2>
          {items.length > 0 ? (
            <div className="space-y-3">
              {items.map((p) => (
                <div
                  key={p.id}
                  onClick={() => mode !== 'editor' && ctx.onSelectProduct(p)}
                  style={{
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderRadius: `${layout.cardRadius}px`,
                  }}
                  className="p-3.5 border flex items-center gap-4 cursor-pointer hover:opacity-95 transition-opacity"
                >
                  <img
                    src={p.imageUrl}
                    alt={p.name}
                    style={{ backgroundColor: colors.background }}
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl object-cover shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p style={{ color: colors.textSecondary }} className="text-[11px] uppercase font-semibold">
                      {p.brand || p.category}
                    </p>
                    <h4 style={{ ...headingStyle, fontSize: '15px' }} className="truncate">
                      {p.name}
                    </h4>
                    <p style={bodyStyle} className="text-xs line-clamp-2 mt-0.5">
                      {p.description}
                    </p>
                  </div>
                  <div className="text-right shrink-0 space-y-1.5">
                    <p style={{ color: colors.primary }} className="font-bold text-sm sm:text-base tabular-nums">
                      {formatPrice(p.promotionPrice || p.price)}
                    </p>
                    {mode !== 'editor' && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          ctx.onQuickAddProduct(p);
                        }}
                        style={{
                          backgroundColor: colors.primary,
                          color: buttons.textColor,
                          borderRadius: getButtonRadius(tokens),
                        }}
                        className="px-3 py-1.5 text-xs font-semibold"
                      >
                        Adicionar
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p style={bodyStyle} className="text-sm">
              Nenhum produto ativo cadastrado no momento.
            </p>
          )}
        </div>
      );
    }

    case 'category_showcase': {
      const title = String(element.props.title ?? 'Categorias');
      const subtitle = String(element.props.subtitle || '');
      const variant = String(element.props.variant || 'cards');
      const maxCategories = Number(element.props.maxCategories || 8);

      const getCategoryImage = (catName: string, icon?: string): string | null => {
        if (icon && /^https?:\/\//i.test(icon)) return icon;
        const matchProduct = activeProducts.find((p) => p.category === catName && p.imageUrl);
        return matchProduct?.imageUrl || activeProducts[0]?.imageUrl || null;
      };

      if (variant === 'bubbles') {
        const list = activeCategories.slice(0, maxCategories);
        if (list.length === 0) return null;
        return (
          <div id="categorias" className="space-y-4">
            {title && (
              <h2
                style={{ ...headingStyle, fontSize: `${typography.subtitleSize + 2}px` }}
                className="text-center"
              >
                {renderInlineEditable('title', title, '')}
              </h2>
            )}
            <div className="flex items-start justify-center gap-5 sm:gap-8 overflow-x-auto pb-2 scrollbar-hide">
              {list.map((cat) => {
                const img = getCategoryImage(cat.name, cat.icon);
                const isSelected = ctx.selectedCategory === cat.name;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      ctx.onSelectCategory(cat.name);
                      if (mode !== 'editor') ctx.onNavigatePage('produtos');
                    }}
                    className="group flex flex-col items-center gap-2 shrink-0 w-20 sm:w-24"
                  >
                    <div
                      style={{
                        borderColor: isSelected ? colors.primary : colors.border,
                        backgroundColor: colors.surface,
                      }}
                      className="w-16 h-16 sm:w-20 sm:h-20 rounded-full p-0.5 border-2 overflow-hidden transition-transform group-hover:scale-105"
                    >
                      {img ? (
                        <img
                          src={img}
                          alt={cat.name}
                          className="w-full h-full rounded-full object-cover"
                        />
                      ) : (
                        <div
                          style={{ backgroundColor: colors.surface, color: colors.textSecondary }}
                          className="w-full h-full rounded-full flex items-center justify-center"
                        >
                          <Tag className="w-5 h-5" />
                        </div>
                      )}
                    </div>
                    <span
                      style={{ color: colors.textPrimary }}
                      className="text-xs font-semibold text-center leading-tight line-clamp-2"
                    >
                      {cat.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      }

      if (variant === 'editorial_cards') {
        const list = activeCategories.slice(0, Math.min(3, maxCategories));
        if (list.length === 0) return null;
        return (
          <div className="space-y-5">
            {title && (
              <h2 style={{ ...headingStyle, fontSize: `${typography.subtitleSize + 4}px` }}>
                {renderInlineEditable('title', title, '')}
              </h2>
            )}
            <div
              style={{
                ...getGridColsClass(device, Math.min(3, list.length), 2, 1),
                gap: '18px',
              }}
            >
              {list.map((cat) => {
                const img = getCategoryImage(cat.name, cat.icon);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      ctx.onSelectCategory(cat.name);
                      if (mode !== 'editor') ctx.onNavigatePage('produtos');
                    }}
                    style={{ borderRadius: `${layout.cardRadius}px` }}
                    className="group relative aspect-[16/10] w-full overflow-hidden bg-slate-900 text-left"
                  >
                    {img && (
                      <img
                        src={img}
                        alt={cat.name}
                        className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-black/15" />
                    <div className="relative z-10 h-full p-5 sm:p-6 flex flex-col justify-end text-white">
                      <h3
                        style={{ fontFamily: `'${typography.headingFont}', sans-serif` }}
                        className="text-lg sm:text-xl font-bold tracking-tight"
                      >
                        {cat.name}
                      </h3>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-white/85 mt-1 group-hover:translate-x-1 transition-transform">
                        Ver todos os produtos <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
            {mode !== 'editor' && (
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => {
                    ctx.onSelectCategory('Tudo');
                    ctx.onNavigatePage('produtos');
                  }}
                  style={{ color: colors.textSecondary }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold hover:underline"
                >
                  Ver todas as categorias <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        );
      }

      return (
        <div id="categorias" className="space-y-4">
          {title && (
            <div>
              <h2 style={{ ...headingStyle, fontSize: `${typography.subtitleSize + 4}px` }}>
                {renderInlineEditable('title', title, '')}
              </h2>
              {subtitle && (
                <p style={bodyStyle} className="text-sm mt-1">
                  {renderInlineEditable('subtitle', subtitle, '')}
                </p>
              )}
            </div>
          )}
          {activeCategories.length > 0 ? (
            <div
              style={{
                ...getGridColsClass(device, 4, 3, 2),
                gap: `${Math.max(12, layout.productGap - 4)}px`,
              }}
            >
              {activeCategories.map((cat) => {
                const count = activeProducts.filter((p) => p.category === cat.name).length;
                const isSelected = ctx.selectedCategory === cat.name;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      ctx.onSelectCategory(cat.name);
                      if (mode !== 'editor') ctx.onNavigatePage('produtos');
                    }}
                    style={{
                      backgroundColor: isSelected ? colors.primary : colors.surface,
                      color: isSelected ? buttons.textColor : colors.textPrimary,
                      borderColor: isSelected ? colors.primary : colors.border,
                      borderRadius: `${layout.cardRadius}px`,
                    }}
                    className="p-4 border text-left transition-all hover:-translate-y-0.5"
                  >
                    <p className="font-bold text-sm truncate">{cat.name}</p>
                    <p className="text-xs opacity-70 mt-1 tabular-nums">
                      {count} {count === 1 ? 'item' : 'itens'}
                    </p>
                  </button>
                );
              })}
            </div>
          ) : (
            <p style={bodyStyle} className="text-sm">
              Cadastre categorias ativas para exibi-las automaticamente aqui.
            </p>
          )}
        </div>
      );
    }

    case 'bestsellers':
    case 'deals_showcase':
    case 'promo_products':
    case 'new_arrivals': {
      const title = String(
        element.props.title ||
          (element.type === 'bestsellers'
            ? 'Mais Vendidos'
            : element.type === 'deals_showcase'
              ? 'Ofertas da Semana'
              : element.type === 'promo_products'
                ? 'Em Promoção'
                : 'Novidades')
      );
      const subtitle = String(element.props.subtitle || '');
      const maxItems = Number(element.props.maxItems || 4);
      const cardStyle = String(
        element.props.cardStyle || (layout.headerVariant === 'shopify' ? 'shopify' : 'standard')
      );
      const centeredTitle = Boolean(element.props.centeredTitle);

      let subset = activeProducts;
      if (element.type === 'deals_showcase' || element.type === 'promo_products') {
        const promoOnly = activeProducts.filter(
          (p) => p.onOffer || (p.promotionPrice && p.promotionPrice < p.price)
        );
        subset = promoOnly.length > 0 ? promoOnly : activeProducts;
      } else if (element.type === 'new_arrivals') {
        subset = [...activeProducts].reverse();
      }
      const items = subset.slice(0, maxItems);

      return (
        <div id={element.type === 'deals_showcase' ? 'ofertas' : undefined} className="space-y-5">
          {centeredTitle ? (
            <div className="relative flex flex-col items-center text-center">
              <h2
                style={{
                  ...headingStyle,
                  fontSize: device === 'mobile' ? '22px' : `${typography.subtitleSize + 6}px`,
                }}
              >
                {renderInlineEditable('title', title, '')}
              </h2>
              {subtitle && (
                <p style={bodyStyle} className="text-sm mt-1">
                  {renderInlineEditable('subtitle', subtitle, '')}
                </p>
              )}
              {mode !== 'editor' && device !== 'mobile' && (
                <button
                  type="button"
                  onClick={() => {
                    ctx.onSelectCategory('Tudo');
                    ctx.onNavigatePage('produtos');
                  }}
                  style={{ color: colors.textSecondary }}
                  className="absolute right-0 top-1/2 -translate-y-1/2 text-xs font-semibold hover:underline inline-flex items-center gap-1"
                >
                  Ver todos <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ) : (
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 style={{ ...headingStyle, fontSize: `${typography.subtitleSize + 4}px` }}>
                  {renderInlineEditable('title', title, '')}
                </h2>
                {subtitle && (
                  <p style={bodyStyle} className="text-sm mt-1">
                    {renderInlineEditable('subtitle', subtitle, '')}
                  </p>
                )}
              </div>
              {mode !== 'editor' && (
                <button
                  type="button"
                  onClick={() => ctx.onNavigatePage('produtos')}
                  style={{ color: colors.primary }}
                  className="text-xs font-bold hover:underline shrink-0"
                >
                  Ver todos →
                </button>
              )}
            </div>
          )}

          {items.length > 0 ? (
            <div
              style={{
                ...getGridColsClass(
                  device,
                  layout.productColumnsDesktop,
                  layout.productColumnsTablet,
                  layout.productColumnsMobile
                ),
                gap: `${layout.productGap}px`,
              }}
            >
              {items.map((p) => renderProductCard(p, cardStyle))}
            </div>
          ) : (
            <p style={bodyStyle} className="text-sm text-center py-6">
              Nenhum produto disponível para esta vitrine no momento.
            </p>
          )}
        </div>
      );
    }

    case 'buy_button': {
      const text = String(element.props.text || 'Comprar agora');
      const align =
        element.style.textAlign === 'center'
          ? 'justify-center'
          : element.style.textAlign === 'right'
            ? 'justify-end'
            : 'justify-start';
      return (
        <div className={`flex ${align}`}>
          <button
            type="button"
            onClick={() => mode !== 'editor' && ctx.onNavigatePage('produtos')}
            style={primaryButtonStyle()}
            className={`inline-flex items-center gap-2 text-sm transition-all ${buttonHoverClass}`}
          >
            <ShoppingBag className="w-4 h-4" />
            {renderInlineEditable('text', text, '')}
          </button>
        </div>
      );
    }

    // =========================================================================
    // CONTEÚDO E APRESENTAÇÃO
    // =========================================================================
    case 'heading': {
      const text = String(element.props.text || 'Título');
      const fontSize = element.style.fontSize || typography.headingSize;
      const align = element.style.textAlign || 'left';
      return (
        <div style={{ textAlign: align }}>
          <h2 style={{ ...headingStyle, fontSize: `${fontSize}px` }}>
            {renderInlineEditable('text', text, '', undefined, false, {
              enabled: shouldAnimateText,
              align,
            })}
          </h2>
        </div>
      );
    }

    case 'text': {
      const text = String(element.props.text || '');
      const fontSize = element.style.fontSize || typography.bodySize;
      const align = element.style.textAlign || 'left';
      return (
        <p
          style={{
            ...bodyStyle,
            fontSize: `${fontSize}px`,
            textAlign: align,
          }}
        >
          {renderInlineEditable('text', text, '', undefined, true, {
            enabled: shouldAnimateText,
            align,
            stagger: Math.max(0.014, activeEffects.stagger * 0.55),
          })}
        </p>
      );
    }

    case 'reveal_text': {
      const eyebrow = String(element.props.eyebrow || '');
      const headline = String(
        element.props.text || 'Cada detalhe foi pensado para encantar seus clientes.'
      );
      const subtitle = String(element.props.subtitle || '');
      const size = String(element.props.size || 'display') as
        | 'sm'
        | 'base'
        | 'lg'
        | 'xl'
        | '2xl'
        | 'display'
        | 'huge';
      const align = (String(element.props.align || element.style.textAlign || 'center') as
        | 'left'
        | 'center'
        | 'right');
      const blurVal =
        typeof element.props.blur === 'number' ? element.props.blur : activeEffects.blur;
      const yOffsetVal =
        typeof element.props.yOffset === 'number' ? element.props.yOffset : activeEffects.yOffset;
      const durationVal =
        typeof element.props.duration === 'number'
          ? element.props.duration
          : activeEffects.duration;
      const staggerVal =
        typeof element.props.stagger === 'number'
          ? element.props.stagger
          : activeEffects.stagger;
      const delayVal =
        typeof element.props.delay === 'number'
          ? element.props.delay
          : elementAnimDelay ?? activeEffects.delay;
      const eyebrowColor = String(element.props.eyebrowColor || colors.primary);
      const textColor = element.style.textColor || colors.textPrimary;
      const subtitleColor = colors.textSecondary;
      const blockBg = element.style.backgroundColor;
      const blockRadius = element.style.borderRadius ?? layout.cardRadius;
      const padY = element.style.paddingY ?? 36;
      const padX = element.style.paddingX ?? 20;

      const alignFlexClass =
        align === 'left'
          ? 'items-start text-left'
          : align === 'right'
            ? 'items-end text-right'
            : 'items-center text-center';

      const revealEnabledForBlock =
        elementAnimEffect !== 'none' &&
        (mode !== 'editor' || activeEffects.previewInEditor || Boolean(ctx.immediateReveal) || localReplayKey > 0);
      const isImmediate = Boolean(ctx.immediateReveal) || localReplayKey > 0;
      const blockReplayKey = `${element.id}-${textRevealKey}-${blurVal}-${yOffsetVal}-${durationVal}-${staggerVal}-${delayVal}-${size}-${align}`;

      return (
        <div
          style={{
            backgroundColor: blockBg || undefined,
            borderRadius: blockBg ? `${blockRadius}px` : undefined,
            paddingTop: `${padY}px`,
            paddingBottom: `${padY}px`,
            paddingLeft: `${padX}px`,
            paddingRight: `${padX}px`,
          }}
          className={`relative group/reveal flex flex-col ${alignFlexClass} gap-4 w-full`}
        >
          {mode === 'editor' && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLocalReplayKey((k) => k + 1);
              }}
              title="Reproduzir efeito de fade in"
              className="absolute top-2 left-2 z-20 inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-900/85 hover:bg-slate-900 text-white text-[10px] font-semibold shadow opacity-0 group-hover/reveal:opacity-100 transition-opacity"
            >
              <Play className="w-2.5 h-2.5" />
              <span>Testar efeito</span>
            </button>
          )}

          {eyebrow && (
            <div
              style={{
                color: eyebrowColor,
                fontFamily: `'${typography.buttonFont}', sans-serif`,
              }}
              className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.22em] max-w-2xl w-full"
            >
              {renderInlineEditable('eyebrow', eyebrow, '', undefined, false, {
                enabled: revealEnabledForBlock,
                align,
                blur: Math.max(4, Math.round(blurVal * 0.6)),
                yOffset: Math.round(yOffsetVal * 0.6),
                duration: Math.max(0.45, durationVal * 0.8),
                stagger: Math.max(0.015, staggerVal * 0.5),
                delay: delayVal,
              })}
            </div>
          )}

          <div
            style={{
              ...headingStyle,
              color: textColor,
            }}
            className="w-full"
          >
            {mode === 'editor' && editingField === 'text' && ctx.onInlineUpdateProps ? (
              renderInlineEditable('text', headline, 'text-2xl sm:text-3xl font-bold', undefined, true)
            ) : (
              <div
                onDoubleClick={(e) => {
                  if (mode === 'editor' && ctx.onInlineUpdateProps) {
                    e.stopPropagation();
                    setEditingField('text');
                  }
                }}
                title={mode === 'editor' ? 'Clique duas vezes para editar o texto' : undefined}
                className={mode === 'editor' ? 'cursor-text w-full' : 'w-full'}
              >
                {revealEnabledForBlock ? (
                  <RevealText
                    key={blockReplayKey}
                    as="h2"
                    size={size}
                    align={align}
                    blur={blurVal}
                    yOffset={yOffsetVal}
                    duration={durationVal}
                    stagger={staggerVal}
                    delay={delayVal + (eyebrow ? 0.12 : 0)}
                    once={activeEffects.once}
                    immediate={isImmediate}
                    className="px-0"
                    style={{
                      fontFamily: `'${element.style.fontFamily || typography.headingFont}', sans-serif`,
                      fontWeight: element.style.fontWeight ?? typography.headingWeight,
                      color: textColor,
                      maxWidth: '100%',
                    }}
                  >
                    {headline}
                  </RevealText>
                ) : (
                  <h2
                    style={{
                      fontFamily: `'${element.style.fontFamily || typography.headingFont}', sans-serif`,
                      fontWeight: element.style.fontWeight ?? typography.headingWeight,
                      color: textColor,
                      fontSize:
                        size === 'huge'
                          ? 'clamp(2.5rem, 7vw, 5.5rem)'
                          : size === 'display' || size === '2xl'
                            ? 'clamp(2rem, 5vw, 4rem)'
                            : size === 'xl'
                              ? 'clamp(1.75rem, 4vw, 2.75rem)'
                              : size === 'lg'
                                ? 'clamp(1.375rem, 3vw, 2rem)'
                                : size === 'base'
                                  ? 'clamp(1rem, 2vw, 1.375rem)'
                                  : 'clamp(0.875rem, 1.5vw, 1.125rem)',
                      lineHeight: 1.18,
                      textAlign: align,
                    }}
                  >
                    {headline}
                  </h2>
                )}
              </div>
            )}
          </div>

          {subtitle && (
            <div
              style={{
                ...bodyStyle,
                color: subtitleColor,
              }}
              className="text-sm sm:text-base max-w-2xl leading-relaxed w-full"
            >
              {renderInlineEditable('subtitle', subtitle, '', undefined, true, {
                enabled: revealEnabledForBlock,
                align,
                blur: Math.max(4, Math.round(blurVal * 0.7)),
                yOffset: Math.round(yOffsetVal * 0.7),
                duration: durationVal,
                stagger: Math.max(0.015, staggerVal * 0.6),
                delay: delayVal + 0.28,
              })}
            </div>
          )}
        </div>
      );
    }

    case 'image': {
      const imageUrl = String(element.props.imageUrl || '');
      const alt = String(element.props.alt || 'Imagem da loja');
      const caption = String(element.props.caption || '');
      const aspect = element.style.aspectRatio || '16/9';
      const aspectClass =
        aspect === '1/1'
          ? 'aspect-square'
          : aspect === '4/3'
            ? 'aspect-[4/3]'
            : aspect === '3/4'
              ? 'aspect-[3/4]'
              : aspect === '21/9'
                ? 'aspect-[21/9]'
                : aspect === 'auto'
                  ? ''
                  : 'aspect-video';

      return (
        <figure className="space-y-2">
          <div
            style={{
              borderRadius: `${element.style.borderRadius ?? layout.cardRadius}px`,
              borderColor: element.style.borderColor || colors.border,
              borderWidth: element.style.borderWidth ? `${element.style.borderWidth}px` : undefined,
              borderStyle: element.style.borderWidth ? 'solid' : undefined,
              backgroundColor: colors.surface,
            }}
            className={`w-full overflow-hidden ${aspectClass} flex items-center justify-center`}
          >
            {imageUrl ? (
              <img
                src={imageUrl}
                alt={alt}
                style={{
                  objectFit: element.style.objectFit || 'cover',
                  objectPosition: element.style.objectPosition || 'center',
                }}
                className="w-full h-full"
              />
            ) : (
              <div className="p-8 text-center opacity-50">
                <ImageIcon className="w-8 h-8 mx-auto mb-2" />
                <p className="text-xs font-medium">
                  Clique aqui e selecione ou envie uma imagem no painel direito
                </p>
              </div>
            )}
          </div>
          {caption && (
            <figcaption style={{ color: colors.textSecondary }} className="text-xs text-center">
              {caption}
            </figcaption>
          )}
        </figure>
      );
    }

    case 'gallery': {
      const title = String(element.props.title || 'Galeria');
      const customImgs = Array.isArray(element.props.images)
        ? (element.props.images as string[]).filter(Boolean)
        : [];
      const fallbackImgs =
        customImgs.length > 0
          ? customImgs
          : activeProducts
              .map((p) => p.imageUrl)
              .filter(Boolean)
              .slice(0, 6);
      return (
        <div className="space-y-4">
          <h2 style={{ ...headingStyle, fontSize: `${typography.subtitleSize + 2}px` }}>
            {renderInlineEditable('title', title, '')}
          </h2>
          {fallbackImgs.length > 0 ? (
            <div style={{ ...getGridColsClass(device, 3, 2, 2), gap: '14px' }}>
              {fallbackImgs.map((src, i) => (
                <div
                  key={`${src}-${i}`}
                  style={{ borderRadius: `${layout.cardRadius}px`, borderColor: colors.border }}
                  className="aspect-[4/3] overflow-hidden border bg-slate-100"
                >
                  <img src={src} alt={`Foto ${i + 1}`} className="w-full h-full object-cover" />
                </div>
              ))}
            </div>
          ) : (
            <p style={bodyStyle} className="text-sm">
              Adicione imagens na galeria ou cadastre produtos com foto.
            </p>
          )}
        </div>
      );
    }

    case 'video': {
      const title = String(element.props.title || 'Vídeo da Loja');
      const videoUrl = String(element.props.videoUrl || '');
      return (
        <div
          style={{
            backgroundColor: colors.secondary,
            borderRadius: `${element.style.borderRadius ?? layout.cardRadius}px`,
          }}
          className="aspect-video w-full overflow-hidden flex flex-col items-center justify-center text-white p-6 text-center gap-3"
        >
          <div className="w-14 h-14 rounded-full bg-white/15 flex items-center justify-center">
            <Play className="w-6 h-6 ml-0.5" />
          </div>
          <p className="font-bold text-base">{title}</p>
          <p className="text-xs text-white/70 max-w-md">
            {videoUrl
              ? `Link de vídeo configurado: ${videoUrl}`
              : 'Informe uma URL segura de vídeo no painel de propriedades à direita.'}
          </p>
        </div>
      );
    }

    case 'promo_banner': {
      const eyebrow = String(element.props.eyebrow || 'Campanha');
      const title = String(element.props.title || 'Condições exclusivas');
      const description = String(element.props.description || '');
      const ctaText = String(element.props.ctaText || 'Ver produtos');
      const imageUrl = String(element.props.imageUrl || '');
      const isIzakayaBanner = element.props.variant === 'izakaya';

      if (isIzakayaBanner) {
        const highlightText = String(element.props.highlightText || '');
        return (
          <div
            style={{
              backgroundColor: '#0D0D0D',
              borderColor: 'rgba(255,255,255,0.14)',
              borderRadius: '18px',
              fontFamily: `'${typography.bodyFont}', sans-serif`,
            }}
            className="relative overflow-hidden border min-h-[250px] sm:min-h-[290px] flex items-center"
          >
            {/* Brilho quente âmbar/terracota atrás da macro de sushi */}
            <div
              aria-hidden="true"
              style={{
                background: `radial-gradient(56% 78% at 74% 55%, ${colors.primary || '#B8461A'}80 0%, rgba(154,58,20,0.2) 50%, transparent 76%)`,
              }}
              className="absolute inset-0 pointer-events-none"
            />
            {imageUrl && (
              <img
                src={imageUrl}
                alt={title}
                loading="lazy"
                className="absolute inset-0 w-full h-full object-cover object-right opacity-90"
              />
            )}
            <div
              aria-hidden="true"
              style={{
                background:
                  device === 'mobile'
                    ? 'linear-gradient(180deg, rgba(13,13,13,0.88) 0%, rgba(13,13,13,0.72) 100%)'
                    : 'linear-gradient(90deg, #0D0D0D 0%, rgba(13,13,13,0.95) 42%, rgba(13,13,13,0.48) 68%, rgba(13,13,13,0.12) 100%)',
              }}
              className="absolute inset-0 pointer-events-none"
            />
            <div className="relative z-10 px-6 sm:px-11 py-9 sm:py-12 max-w-[520px] space-y-3.5">
              <h3
                style={{
                  fontFamily: `'${typography.headingFont}', sans-serif`,
                  color: '#F2F2F2',
                }}
                className="text-2xl sm:text-[34px] font-light leading-[1.18]"
              >
                {renderInlineEditable('title', title, '')}
                {highlightText && (
                  <>
                    {' '}
                    <strong className="font-semibold text-white">{highlightText}</strong>
                  </>
                )}
              </h3>
              {description && (
                <p className="text-sm sm:text-[15.5px] font-light text-white/80 max-w-sm leading-relaxed">
                  {renderInlineEditable('description', description, '', undefined, true)}
                </p>
              )}
              {ctaText && (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (mode === 'editor') return;
                      if (ctx.cartCount > 0) {
                        ctx.onOpenCart();
                      } else {
                        const menuEl = document.getElementById('produtos');
                        if (menuEl) menuEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        else ctx.onNavigatePage('produtos');
                      }
                    }}
                    className="inline-flex items-center gap-2.5 px-6 h-11 rounded-full border border-white/65 bg-black/30 text-[#F2F2F2] text-sm font-normal hover:bg-white hover:text-black transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" />
                    <span>{ctaText}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        );
      }

      return (
        <div
          style={{
            backgroundColor: element.style.backgroundColor || colors.secondary,
            color: '#FFFFFF',
            borderRadius: `${element.style.borderRadius ?? layout.cardRadius}px`,
          }}
          className="relative overflow-hidden p-6 sm:p-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6"
        >
          {imageUrl && (
            <>
              <img
                src={imageUrl}
                alt={title}
                className="absolute inset-0 w-full h-full object-cover opacity-35"
              />
              <div className="absolute inset-0 bg-black/45" />
            </>
          )}
          <div className="relative z-10 space-y-2 max-w-xl">
            <span className="text-xs font-bold uppercase tracking-[0.14em] opacity-80">
              {eyebrow}
            </span>
            <h3 style={{ ...headingStyle, color: '#FFFFFF', fontSize: `${typography.subtitleSize + 6}px` }}>
              {renderInlineEditable('title', title, '')}
            </h3>
            {description && (
              <p className="text-sm text-white/80">
                {renderInlineEditable('description', description, '', undefined, true)}
              </p>
            )}
          </div>
          {ctaText && (
            <button
              type="button"
              onClick={() => mode !== 'editor' && ctx.onNavigatePage('produtos')}
              style={primaryButtonStyle({ bg: colors.primary, color: buttons.textColor })}
              className={`relative z-10 inline-flex items-center gap-2 text-sm shrink-0 transition-all ${buttonHoverClass}`}
            >
              {ctaText}
            </button>
          )}
        </div>
      );
    }

    case 'testimonials': {
      const title = String(element.props.title || 'Depoimentos');
      const items = Array.isArray(element.props.items)
        ? (element.props.items as Array<{ author: string; role: string; quote: string }>)
        : [];
      return (
        <div className="space-y-5">
          <h2 style={{ ...headingStyle, fontSize: `${typography.subtitleSize + 4}px` }}>
            {renderInlineEditable('title', title, '')}
          </h2>
          <div style={{ ...getGridColsClass(device, Math.min(3, Math.max(1, items.length)), 2, 1), gap: '18px' }}>
            {items.map((item, idx) => (
              <div
                key={idx}
                style={{
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderRadius: `${layout.cardRadius}px`,
                }}
                className="p-5 border space-y-3"
              >
                <p style={{ color: colors.textPrimary }} className="text-sm leading-relaxed">
                  “{item.quote}”
                </p>
                <div>
                  <p style={{ color: colors.textPrimary }} className="text-xs font-bold">
                    {item.author}
                  </p>
                  <p style={{ color: colors.textSecondary }} className="text-[11px]">
                    {item.role}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    case 'reviews_showcase': {
      const title = String(element.props.title || 'Avaliações dos Clientes');
      const isShopifyVerified = element.props.variant === 'shopify_verified';
      const maxItems = Number(element.props.maxItems || (isShopifyVerified ? 4 : 3));
      const list = approvedReviews.slice(0, maxItems);

      if (isShopifyVerified) {
        const avg =
          approvedReviews.length > 0
            ? (
                approvedReviews.reduce((acc, r) => acc + r.rating, 0) / approvedReviews.length
              ).toFixed(1).replace('.', ',')
            : '5,0';

        return (
          <div className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h2 style={{ ...headingStyle, fontSize: `${typography.subtitleSize + 4}px` }}>
                    {renderInlineEditable('title', title, '')}
                  </h2>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Loja verificada
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <span
                  style={{ color: colors.textPrimary }}
                  className="text-2xl font-extrabold tabular-nums"
                >
                  {avg}
                </span>
                <div>
                  <div className="flex items-center gap-0.5 text-amber-400">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-current" />
                    ))}
                  </div>
                  <p style={{ color: colors.textSecondary }} className="text-[11px] tabular-nums">
                    {approvedReviews.length > 0
                      ? `Baseado em ${approvedReviews.length} avaliações`
                      : 'Avaliações reais de clientes'}
                  </p>
                </div>
              </div>
            </div>

            {list.length > 0 ? (
              <div style={{ ...getGridColsClass(device, 4, 2, 1), gap: '16px' }}>
                {list.map((rev) => (
                  <div
                    key={rev.id}
                    style={{
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      borderRadius: `${layout.cardRadius}px`,
                    }}
                    className="p-5 border flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center gap-2.5">
                        <div
                          style={{
                            backgroundColor: colors.background,
                            color: colors.textPrimary,
                            borderColor: colors.border,
                          }}
                          className="w-8 h-8 rounded-full border text-xs font-bold flex items-center justify-center uppercase"
                        >
                          {rev.customerName.slice(0, 2)}
                        </div>
                        <div className="min-w-0">
                          <p
                            style={{ color: colors.textPrimary }}
                            className="text-xs font-bold truncate"
                          >
                            {rev.customerName}
                          </p>
                          <div className="flex items-center gap-0.5 text-amber-400">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star
                                key={i}
                                className={`w-3 h-3 ${i < rev.rating ? 'fill-current' : 'opacity-25'}`}
                              />
                            ))}
                          </div>
                        </div>
                      </div>
                      <p
                        style={{ color: colors.textSecondary }}
                        className="text-xs sm:text-[13px] leading-relaxed"
                      >
                        “{rev.comment}”
                      </p>
                    </div>
                    <p
                      style={{ color: colors.success }}
                      className="text-[10px] font-semibold flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      Compra verificada
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div
                style={{ borderColor: colors.border, backgroundColor: colors.surface }}
                className="p-6 rounded-xl border border-dashed text-center"
              >
                <p style={{ color: colors.textSecondary }} className="text-xs">
                  As avaliações reais dos clientes cadastradas no painel Avaliações aparecerão automaticamente aqui.
                </p>
              </div>
            )}
          </div>
        );
      }

      return (
        <div className="space-y-4">
          <h2 style={{ ...headingStyle, fontSize: `${typography.subtitleSize + 4}px` }}>
            {renderInlineEditable('title', title, '')}
          </h2>
          {list.length > 0 ? (
            <div style={{ ...getGridColsClass(device, 3, 2, 1), gap: '16px' }}>
              {list.map((rev) => (
                <div
                  key={rev.id}
                  style={{
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderRadius: `${layout.cardRadius}px`,
                  }}
                  className="p-5 border space-y-2.5"
                >
                  <div className="flex items-center gap-0.5 text-amber-500">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`w-3.5 h-3.5 ${i < rev.rating ? 'fill-current' : 'opacity-25'}`}
                      />
                    ))}
                  </div>
                  <p style={{ color: colors.textPrimary }} className="text-sm leading-relaxed">
                    {rev.comment}
                  </p>
                  <p style={{ color: colors.textSecondary }} className="text-xs font-semibold">
                    {rev.customerName}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div
              style={{ borderColor: colors.border, backgroundColor: colors.surface }}
              className="p-6 rounded-xl border border-dashed text-center"
            >
              <p style={{ color: colors.textSecondary }} className="text-xs">
                As avaliações reais aprovadas no painel Avaliações aparecerão automaticamente aqui.
              </p>
            </div>
          )}
        </div>
      );
    }

    case 'faq': {
      const title = String(element.props.title || 'Perguntas Frequentes');
      const isSplitImage = element.props.variant === 'split_image';
      const items = Array.isArray(element.props.items)
        ? (element.props.items as Array<{ question: string; answer: string }>)
        : [];
      const sideImage =
        String(element.props.imageUrl || '') ||
        store.banners[0]?.imageUrl ||
        activeProducts[0]?.imageUrl ||
        '';

      if (isSplitImage) {
        return (
          <div className="space-y-6">
            <h2
              style={{ ...headingStyle, fontSize: `${typography.subtitleSize + 6}px` }}
              className="text-center"
            >
              {renderInlineEditable('title', title, '')}
            </h2>
            <div
              className={`grid gap-8 items-start ${
                device === 'mobile' ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'
              }`}
            >
              <div
                style={{
                  borderRadius: `${layout.cardRadius}px`,
                  borderColor: colors.border,
                  backgroundColor: colors.surface,
                }}
                className="aspect-[4/3] w-full overflow-hidden border"
              >
                {sideImage ? (
                  <img src={sideImage} alt={store.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-300">
                    <ImageIcon className="w-10 h-10" />
                  </div>
                )}
              </div>

              <div className="divide-y border-y" style={{ borderColor: colors.border }}>
                {items.map((item, idx) => {
                  const isOpen = openFaqIndex === idx;
                  return (
                    <div key={idx}>
                      <button
                        type="button"
                        onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                        className="w-full py-4 flex items-center justify-between gap-3 text-left"
                      >
                        <span style={{ color: colors.textPrimary }} className="font-semibold text-sm">
                          {item.question}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 shrink-0 transition-transform ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                          style={{ color: colors.textSecondary }}
                        />
                      </button>
                      {isOpen && (
                        <div
                          style={{ color: colors.textSecondary }}
                          className="pb-4 text-sm leading-relaxed"
                        >
                          {item.answer}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      }

      return (
        <div className="space-y-4">
          <h2 style={{ ...headingStyle, fontSize: `${typography.subtitleSize + 4}px` }}>
            {renderInlineEditable('title', title, '')}
          </h2>
          <div className="space-y-2.5">
            {items.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={idx}
                  style={{
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderRadius: `${Math.min(16, layout.cardRadius)}px`,
                  }}
                  className="border overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left"
                  >
                    <span style={{ color: colors.textPrimary }} className="font-semibold text-sm">
                      {item.question}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                      style={{ color: colors.textSecondary }}
                    />
                  </button>
                  {isOpen && (
                    <div
                      style={{ color: colors.textSecondary, borderColor: colors.border }}
                      className="px-5 pb-4 pt-1 text-sm leading-relaxed border-t"
                    >
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    case 'about_store': {
      const eyebrow = String(element.props.eyebrow || 'Sobre a loja');
      const title = String(element.props.title || store.name);
      const body = String(element.props.body || store.description || '');
      const highlights = Array.isArray(element.props.highlights)
        ? (element.props.highlights as string[])
        : [];
      return (
        <div id="sobre" className="space-y-4 max-w-3xl">
          <span
            style={{ color: colors.primary }}
            className="text-xs font-bold uppercase tracking-[0.14em]"
          >
            {eyebrow}
          </span>
          <h2 style={{ ...headingStyle, fontSize: `${typography.subtitleSize + 8}px` }}>
            {renderInlineEditable('title', title, '')}
          </h2>
          <p style={bodyStyle} className="text-sm sm:text-base leading-relaxed">
            {renderInlineEditable('body', body, '', undefined, true)}
          </p>
          {highlights.length > 0 && (
            <div className="flex flex-wrap gap-3 pt-2">
              {highlights.map((h, i) => (
                <span
                  key={i}
                  style={{
                    backgroundColor: colors.background,
                    borderColor: colors.border,
                    color: colors.textPrimary,
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold"
                >
                  <Check className="w-3.5 h-3.5" style={{ color: colors.success }} />
                  {h}
                </span>
              ))}
            </div>
          )}
        </div>
      );
    }

    case 'contact_block': {
      const title = String(element.props.title || 'Fale com a gente');
      const subtitle = String(element.props.subtitle || '');
      return (
        <div
          id="contato"
          style={{
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderRadius: `${layout.cardRadius}px`,
          }}
          className="p-6 sm:p-8 border grid grid-cols-1 md:grid-cols-2 gap-6 items-center"
        >
          <div className="space-y-3">
            <h2 style={{ ...headingStyle, fontSize: `${typography.subtitleSize + 4}px` }}>
              {renderInlineEditable('title', title, '')}
            </h2>
            {subtitle && (
              <p style={bodyStyle} className="text-sm">
                {renderInlineEditable('subtitle', subtitle, '')}
              </p>
            )}
            <div className="space-y-2 pt-2 text-sm">
              {store.address && (
                <p style={{ color: colors.textPrimary }} className="flex items-center gap-2">
                  <MapPin className="w-4 h-4" style={{ color: colors.primary }} />
                  <span>
                    {[store.address, store.neighborhood, store.city].filter(Boolean).join(', ')}
                  </span>
                </p>
              )}
              {store.whatsapp && (
                <p style={{ color: colors.textPrimary }} className="flex items-center gap-2">
                  <MessageCircle className="w-4 h-4" style={{ color: colors.success }} />
                  <span>{store.whatsapp}</span>
                </p>
              )}
            </div>
          </div>
          <div className="flex flex-col sm:items-end gap-3">
            {store.whatsapp && (
              <a
                href={mode === 'editor' ? undefined : `https://wa.me/${store.whatsapp.replace(/\D/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => mode === 'editor' && e.preventDefault()}
                style={primaryButtonStyle({ bg: colors.success, color: '#FFFFFF' })}
                className="inline-flex items-center justify-center gap-2 text-sm"
              >
                <MessageCircle className="w-4 h-4" />
                Chamar no WhatsApp
              </a>
            )}
          </div>
        </div>
      );
    }

    // =========================================================================
    // MARKETING
    // =========================================================================
    case 'promo_strip': {
      const text = String(element.props.text || '');
      const badge = String(element.props.badge || 'Destaque');
      return (
        <div
          style={{ backgroundColor: colors.primary, color: buttons.textColor }}
          className="w-full py-3 px-4 flex flex-wrap items-center justify-center gap-3 text-sm font-semibold text-center"
        >
          <span className="px-2 py-0.5 rounded bg-black/20 text-[11px] font-bold uppercase tracking-wider">
            {badge}
          </span>
          {renderInlineEditable('text', text, '')}
        </div>
      );
    }

    case 'coupon_card': {
      const title = String(element.props.title || 'Cupons Ativos');
      const subtitle = String(element.props.subtitle || '');
      return (
        <div className="space-y-4">
          <div>
            <h2 style={{ ...headingStyle, fontSize: `${typography.subtitleSize + 4}px` }}>
              {renderInlineEditable('title', title, '')}
            </h2>
            {subtitle && (
              <p style={bodyStyle} className="text-sm mt-1">
                {subtitle}
              </p>
            )}
          </div>
          {activeCoupons.length > 0 ? (
            <div style={{ ...getGridColsClass(device, 3, 2, 1), gap: '14px' }}>
              {activeCoupons.map((cp) => (
                <div
                  key={cp.id}
                  style={{
                    backgroundColor: colors.surface,
                    borderColor: colors.primary,
                    borderRadius: `${layout.cardRadius}px`,
                  }}
                  className="p-4 border border-dashed flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5" style={{ color: colors.primary }}>
                      <Ticket className="w-4 h-4" />
                      <span className="font-mono font-bold text-sm tracking-wider">{cp.code}</span>
                    </div>
                    <p style={{ color: colors.textSecondary }} className="text-xs mt-1">
                      {cp.discountType === 'percentage'
                        ? `${cp.discountValue}% de desconto`
                        : `R$ ${cp.discountValue.toFixed(2).replace('.', ',')} OFF`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(cp.code).catch(() => undefined);
                      setCopiedCode(cp.code);
                      setTimeout(() => setCopiedCode(null), 1800);
                    }}
                    style={{
                      backgroundColor: colors.primary,
                      color: buttons.textColor,
                      borderRadius: getButtonRadius(tokens),
                    }}
                    className="px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1 shrink-0"
                  >
                    {copiedCode === cp.code ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" /> Copiar
                      </>
                    )}
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div
              style={{ borderColor: colors.border, backgroundColor: colors.surface }}
              className="p-6 rounded-xl border border-dashed text-center"
            >
              <Tag className="w-6 h-6 mx-auto mb-1.5 opacity-40" />
              <p style={{ color: colors.textSecondary }} className="text-xs">
                Os cupons ativos cadastrados no módulo Cupons da loja aparecem automaticamente aqui.
              </p>
            </div>
          )}
        </div>
      );
    }

    case 'offer_countdown': {
      const title = String(element.props.title || 'Oferta especial válida hoje');
      const subtitle = String(element.props.subtitle || '');
      const hours = Math.max(1, Math.min(72, Number(element.props.hoursRemaining || 6)));
      const ctaText = String(element.props.ctaText || 'Ver ofertas');
      return (
        <div
          style={{
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderRadius: `${layout.cardRadius}px`,
          }}
          className="p-6 sm:p-8 border flex flex-col md:flex-row items-center justify-between gap-6"
        >
          <div className="space-y-1.5 text-center md:text-left">
            <h3 style={{ ...headingStyle, fontSize: `${typography.subtitleSize + 4}px` }}>
              {renderInlineEditable('title', title, '')}
            </h3>
            {subtitle && <p style={bodyStyle} className="text-sm">{subtitle}</p>}
          </div>
          <div className="flex items-center gap-3 tabular-nums">
            {[
              { val: String(hours).padStart(2, '0'), lbl: 'Horas' },
              { val: '42', lbl: 'Min' },
              { val: '18', lbl: 'Seg' },
            ].map((unit) => (
              <div
                key={unit.lbl}
                style={{ backgroundColor: colors.background, borderColor: colors.border }}
                className="w-16 py-2.5 rounded-xl border text-center"
              >
                <p style={{ color: colors.primary }} className="text-xl font-bold leading-none">
                  {unit.val}
                </p>
                <p style={{ color: colors.textSecondary }} className="text-[10px] uppercase mt-1">
                  {unit.lbl}
                </p>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => mode !== 'editor' && ctx.onNavigatePage('produtos')}
            style={primaryButtonStyle()}
            className="text-sm shrink-0"
          >
            {ctaText}
          </button>
        </div>
      );
    }

    case 'cta_block': {
      const title = String(element.props.title || 'Pronto para pedir?');
      const subtitle = String(element.props.subtitle || '');
      const ctaText = String(element.props.ctaText || 'Explorar catálogo');
      const isShopifyNewsletter = element.props.variant === 'shopify_newsletter';

      if (isShopifyNewsletter) {
        return (
          <div
            style={{ maxWidth: `${layout.maxWidth}px` }}
            className="mx-auto w-full flex flex-col lg:flex-row lg:items-center justify-between gap-6"
          >
            <div className="space-y-1 max-w-md">
              <p
                style={{ color: colors.textSecondary }}
                className="text-[11px] font-extrabold uppercase tracking-[0.1em]"
              >
                {store.name}
              </p>
              <h3 style={{ ...headingStyle, fontSize: '20px' }}>
                {renderInlineEditable('title', title, '')}
              </h3>
              {subtitle && (
                <p style={bodyStyle} className="text-xs sm:text-sm">
                  {renderInlineEditable('subtitle', subtitle, '')}
                </p>
              )}
            </div>

            {newsletterSent ? (
              <div
                style={{
                  backgroundColor: `${colors.success}1A`,
                  borderColor: `${colors.success}40`,
                  color: colors.success,
                }}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border text-xs font-semibold"
              >
                <CheckCircle2 className="w-4 h-4" />
                Cadastro confirmado! Você receberá as novidades e ofertas da {store.name}.
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (mode !== 'editor' && (newsletterPhone.trim() || newsletterEmail.trim())) {
                    setNewsletterSent(true);
                  }
                }}
                className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1 lg:max-w-2xl"
              >
                <input
                  type="text"
                  value={newsletterName}
                  onChange={(e) => setNewsletterName(e.target.value)}
                  placeholder="Nome"
                  style={{
                    borderColor: colors.border,
                    backgroundColor: colors.background,
                    color: colors.textPrimary,
                  }}
                  className="flex-1 h-10 px-3.5 rounded-lg border text-xs outline-none placeholder:opacity-50"
                />
                <input
                  type="text"
                  value={newsletterPhone}
                  onChange={(e) => setNewsletterPhone(e.target.value)}
                  placeholder="WhatsApp"
                  style={{
                    borderColor: colors.border,
                    backgroundColor: colors.background,
                    color: colors.textPrimary,
                  }}
                  className="flex-1 h-10 px-3.5 rounded-lg border text-xs outline-none placeholder:opacity-50"
                />
                <input
                  type="email"
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="E-mail"
                  style={{
                    borderColor: colors.border,
                    backgroundColor: colors.background,
                    color: colors.textPrimary,
                  }}
                  className="flex-1 h-10 px-3.5 rounded-lg border text-xs outline-none placeholder:opacity-50"
                />
                <button
                  type="submit"
                  style={{
                    backgroundColor: colors.primary,
                    color: buttons.textColor,
                    borderRadius: getButtonRadius(tokens),
                    fontFamily: `'${typography.buttonFont}', sans-serif`,
                  }}
                  className="h-10 px-5 text-xs font-bold whitespace-nowrap hover:brightness-95 transition-all"
                >
                  {ctaText}
                </button>
              </form>
            )}
          </div>
        );
      }

      return (
        <div
          style={{
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderRadius: `${layout.cardRadius}px`,
          }}
          className="p-8 sm:p-12 border text-center space-y-4"
        >
          <h2 style={{ ...headingStyle, fontSize: `${typography.subtitleSize + 8}px` }}>
            {renderInlineEditable('title', title, '')}
          </h2>
          {subtitle && (
            <p style={bodyStyle} className="text-sm sm:text-base max-w-xl mx-auto">
              {renderInlineEditable('subtitle', subtitle, '', undefined, true)}
            </p>
          )}
          <div className="pt-2">
            <button
              type="button"
              onClick={() => mode !== 'editor' && ctx.onNavigatePage('produtos')}
              style={primaryButtonStyle()}
              className={`inline-flex items-center gap-2 text-sm transition-all ${buttonHoverClass}`}
            >
              {ctaText}
            </button>
          </div>
        </div>
      );
    }

    case 'store_benefits': {
      const items = Array.isArray(element.props.items)
        ? (element.props.items as Array<{ title: string; description: string }>)
        : [];
      const isShopifyStrip = element.props.variant === 'shopify_strip';
      const isIzakayaStrip = element.props.variant === 'izakaya';

      if (isIzakayaStrip) {
        return (
          <div
            style={{
              backgroundImage: SEIGAIHA_WAVE_BG,
              backgroundSize: '40px 20px',
              fontFamily: `'${typography.bodyFont}', sans-serif`,
            }}
            className="w-full py-6 sm:py-8 px-4 sm:px-6"
          >
            <div
              style={{ maxWidth: '940px' }}
              className={`mx-auto rounded-2xl border border-white/[0.14] bg-[#0E0E0E]/95 grid ${
                device === 'mobile'
                  ? 'grid-cols-1 divide-y divide-white/[0.12]'
                  : 'grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-white/[0.14]'
              }`}
            >
              {items.slice(0, 3).map((item, idx) => (
                <div
                  key={idx}
                  className="px-6 py-5 sm:py-6 flex items-center justify-center gap-3.5 text-[#E5E5E5]"
                >
                  {idx === 0 ? (
                    <Clock className="w-6 h-6 text-white/85 shrink-0 stroke-[1.4]" />
                  ) : idx === 1 ? (
                    <Truck className="w-6 h-6 text-white/85 shrink-0 stroke-[1.4]" />
                  ) : (
                    <CreditCard className="w-6 h-6 text-white/85 shrink-0 stroke-[1.4]" />
                  )}
                  <div className="min-w-0 text-left">
                    <p className="text-[13.5px] font-light leading-snug text-[#F2F2F2]">
                      {item.title}
                    </p>
                    {item.description && (
                      <p className="text-[11.5px] font-light text-[#9B9B9B] leading-snug mt-0.5">
                        {item.description}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      }

      if (isShopifyStrip) {
        return (
          <div
            style={{
              ...getGridColsClass(device, Math.min(4, Math.max(1, items.length)), 2, 1),
              gap: '16px',
            }}
          >
            {items.map((item, idx) => (
              <div key={idx} className="flex items-center gap-3 py-1">
                <div
                  style={{
                    color: colors.primary,
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  }}
                  className="w-9 h-9 rounded-full border flex items-center justify-center shrink-0"
                >
                  {idx === 0 ? (
                    <Truck className="w-4 h-4" />
                  ) : idx === 1 ? (
                    <QrCode className="w-4 h-4" />
                  ) : idx === 2 ? (
                    <ShieldCheck className="w-4 h-4" />
                  ) : (
                    <RefreshCw className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <p style={{ color: colors.textPrimary }} className="text-xs font-bold leading-snug">
                    {item.title}
                  </p>
                  <p style={{ color: colors.textSecondary }} className="text-[11px] leading-snug">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        );
      }

      return (
        <div style={{ ...getGridColsClass(device, 3, 3, 1), gap: '16px' }}>
          {items.map((item, idx) => (
            <div
              key={idx}
              style={{
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: `${layout.cardRadius}px`,
              }}
              className="p-5 border flex items-start gap-3.5"
            >
              <div
                style={{ backgroundColor: `${colors.primary}15`, color: colors.primary }}
                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              >
                {idx === 0 ? (
                  <Sparkles className="w-5 h-5" />
                ) : idx === 1 ? (
                  <Clock className="w-5 h-5" />
                ) : (
                  <ShieldCheck className="w-5 h-5" />
                )}
              </div>
              <div>
                <h4 style={{ ...headingStyle, fontSize: '15px' }}>{item.title}</h4>
                <p style={bodyStyle} className="text-xs mt-1 leading-relaxed">
                  {item.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      );
    }

    case 'social_links': {
      const title = String(element.props.title || 'Acompanhe nossas redes');
      return (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h3 style={{ ...headingStyle, fontSize: '16px' }}>{title}</h3>
          <div className="flex items-center gap-2.5">
            {store.instagramUrl && (
              <a
                href={mode === 'editor' ? undefined : resolveInstagramHref(store.instagramUrl)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => mode === 'editor' && e.preventDefault()}
                style={{
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  color: colors.textPrimary,
                  borderRadius: getButtonRadius(tokens),
                }}
                className="inline-flex items-center gap-2 px-4 py-2 border text-xs font-semibold"
              >
                <Instagram className="w-4 h-4" />
                Instagram
              </a>
            )}
            {store.whatsapp && (
              <a
                href={mode === 'editor' ? undefined : `https://wa.me/${store.whatsapp.replace(/\D/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => mode === 'editor' && e.preventDefault()}
                style={{
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  color: colors.textPrimary,
                  borderRadius: getButtonRadius(tokens),
                }}
                className="inline-flex items-center gap-2 px-4 py-2 border text-xs font-semibold"
              >
                <MessageCircle className="w-4 h-4" />
                WhatsApp
              </a>
            )}
          </div>
        </div>
      );
    }

    // =========================================================================
    // ORGANIZAÇÃO
    // =========================================================================
    case 'columns': {
      return (
        <div style={{ ...getGridColsClass(device, 2, 2, 1), gap: '20px' }}>
          <div
            style={{
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: `${layout.cardRadius}px`,
            }}
            className="p-5 border space-y-2"
          >
            <h4 style={{ ...headingStyle, fontSize: '17px' }}>
              {renderInlineEditable('leftTitle', String(element.props.leftTitle || 'Coluna 1'), '')}
            </h4>
            <p style={bodyStyle} className="text-sm">
              {renderInlineEditable('leftText', String(element.props.leftText || ''), '', undefined, true)}
            </p>
          </div>
          <div
            style={{
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: `${layout.cardRadius}px`,
            }}
            className="p-5 border space-y-2"
          >
            <h4 style={{ ...headingStyle, fontSize: '17px' }}>
              {renderInlineEditable('rightTitle', String(element.props.rightTitle || 'Coluna 2'), '')}
            </h4>
            <p style={bodyStyle} className="text-sm">
              {renderInlineEditable('rightText', String(element.props.rightText || ''), '', undefined, true)}
            </p>
          </div>
        </div>
      );
    }

    case 'container':
    case 'custom_section': {
      return (
        <div
          style={{
            backgroundColor: element.style.backgroundColor || colors.surface,
            borderColor: colors.border,
            borderRadius: `${layout.cardRadius}px`,
          }}
          className="p-6 border space-y-2"
        >
          <h3 style={{ ...headingStyle, fontSize: '18px' }}>
            {renderInlineEditable('title', String(element.props.title || 'Container'), '')}
          </h3>
          <p style={bodyStyle} className="text-sm">
            {renderInlineEditable('text', String(element.props.text || ''), '', undefined, true)}
          </p>
        </div>
      );
    }

    case 'grid_block': {
      const items = Array.isArray(element.props.items)
        ? (element.props.items as Array<{ title: string; description: string }>)
        : [];
      return (
        <div style={{ ...getGridColsClass(device, 3, 2, 1), gap: '16px' }}>
          {items.map((item, i) => (
            <div
              key={i}
              style={{
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: `${layout.cardRadius}px`,
              }}
              className="p-5 border space-y-1.5"
            >
              <h4 style={{ ...headingStyle, fontSize: '15px' }}>{item.title}</h4>
              <p style={bodyStyle} className="text-xs leading-relaxed">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      );
    }

    case 'spacer': {
      const h = element.style.height || 40;
      return (
        <div
          style={{ height: `${h}px` }}
          className={`w-full flex items-center justify-center ${
            mode === 'editor' ? 'border border-dashed border-blue-300/70 rounded-lg bg-blue-50/30' : ''
          }`}
        >
          {mode === 'editor' && (
            <span className="text-[10px] font-mono text-blue-600">Espaçador {h}px</span>
          )}
        </div>
      );
    }

    case 'divider': {
      const thickness = Number(element.props.thickness || 1);
      return (
        <hr
          style={{
            borderColor: element.style.borderColor || colors.border,
            borderTopWidth: `${thickness}px`,
          }}
          className="w-full"
        />
      );
    }

    default:
      return null;
  }
};
