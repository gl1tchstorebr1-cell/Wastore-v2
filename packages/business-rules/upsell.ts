import {
  CartItem,
  Order,
  OrderStatus,
  Product,
  UpsellSettings,
} from '../shared-types';

export const DEFAULT_UPSELL_SETTINGS: UpsellSettings = {
  enabled: true,
  title: 'Aproveite e leve junto',
  subtitle: 'Adicione ao seu pedido com 1 clique',
  maxItems: 4,
  showInCart: true,
  showInCheckout: true,
  showOnProductPage: true,
  discountPercent: 0,
  featuredProductIds: [],
};

export interface UpsellRecommendation {
  product: Product;
  unitPrice: number;
  originalPrice: number;
  upsellDiscountPct: number;
  reasonLabel: string;
  score: number;
}

export interface UpsellPairInsight {
  productAName: string;
  productBName: string;
  coPurchaseCount: number;
}

export function resolveUpsellSettings(settings?: Partial<UpsellSettings>): UpsellSettings {
  return {
    ...DEFAULT_UPSELL_SETTINGS,
    ...(settings || {}),
    maxItems: Math.min(6, Math.max(1, Number(settings?.maxItems ?? DEFAULT_UPSELL_SETTINGS.maxItems))),
    discountPercent: Math.min(
      50,
      Math.max(0, Number(settings?.discountPercent ?? DEFAULT_UPSELL_SETTINGS.discountPercent))
    ),
    featuredProductIds: Array.isArray(settings?.featuredProductIds)
      ? settings.featuredProductIds
      : DEFAULT_UPSELL_SETTINGS.featuredProductIds,
  };
}

export function calculateUpsellUnitPrice(
  product: Product,
  upsellDiscountPercent: number
): { unitPrice: number; originalPrice: number; effectiveDiscountPct: number } {
  const basePrice =
    product.promotionPrice && product.promotionPrice > 0 && product.promotionPrice < product.price
      ? product.promotionPrice
      : product.price;
  const clampedPct = Math.min(50, Math.max(0, Number(upsellDiscountPercent || 0)));

  if (clampedPct > 0) {
    const discounted = Math.max(0.01, Number((basePrice * (1 - clampedPct / 100)).toFixed(2)));
    return {
      unitPrice: discounted,
      originalPrice: product.price,
      effectiveDiscountPct: Math.round(((product.price - discounted) / Math.max(0.01, product.price)) * 100),
    };
  }

  const promoPct =
    basePrice < product.price
      ? Math.round(((product.price - basePrice) / Math.max(0.01, product.price)) * 100)
      : 0;

  return {
    unitPrice: basePrice,
    originalPrice: product.price,
    effectiveDiscountPct: promoPct,
  };
}

export function getUpsellRecommendations(params: {
  products: Product[];
  cartItems: CartItem[];
  orders?: Order[];
  settings?: Partial<UpsellSettings>;
  anchorProductId?: string;
  limit?: number;
}): UpsellRecommendation[] {
  const { products, cartItems, orders = [], anchorProductId } = params;
  const cfg = resolveUpsellSettings(params.settings);
  if (!cfg.enabled) return [];

  const maxResults = params.limit ?? cfg.maxItems;
  const cartProductIds = new Set<string>(cartItems.map((c) => c.id));
  if (anchorProductId) cartProductIds.add(anchorProductId);

  const cartCategories = new Set<string>(cartItems.map((c) => c.category).filter(Boolean));
  const anchorProduct = anchorProductId ? products.find((p) => p.id === anchorProductId) : undefined;
  if (anchorProduct?.category) cartCategories.add(anchorProduct.category);

  const cartAvgPrice =
    cartItems.length > 0
      ? cartItems.reduce((sum, item) => sum + item.finalPrice, 0) / cartItems.length
      : anchorProduct
        ? anchorProduct.promotionPrice || anchorProduct.price
        : 0;

  // Explicit upsell IDs linked to items in cart or anchor product
  const explicitUpsellIds = new Set<string>();
  for (const item of cartItems) {
    (item.upsellProductIds || []).forEach((id) => explicitUpsellIds.add(id));
  }
  (anchorProduct?.upsellProductIds || []).forEach((id) => explicitUpsellIds.add(id));

  const curatedFeaturedIds = new Set<string>(cfg.featuredProductIds);

  // Build real co-occurrence & popularity counts from non-cancelled orders
  const coPurchaseCounts = new Map<string, number>();
  const globalOrderCounts = new Map<string, number>();

  for (const order of orders) {
    if (order.status === OrderStatus.CANCELADO) continue;
    const itemKeys = (order.items || [])
      .map((i) => i.productId || i.id || i.name.trim().toLowerCase())
      .filter(Boolean);

    let overlapsCart = false;
    for (const item of order.items || []) {
      const pid = item.productId || item.id;
      if (pid && cartProductIds.has(pid)) {
        overlapsCart = true;
        break;
      }
    }

    for (const key of itemKeys) {
      globalOrderCounts.set(key, (globalOrderCounts.get(key) || 0) + 1);
      if (overlapsCart) {
        coPurchaseCounts.set(key, (coPurchaseCounts.get(key) || 0) + 1);
      }
    }
  }

  const candidates = products.filter(
    (p) => p.active && p.inStock !== false && !cartProductIds.has(p.id)
  );

  const scored: UpsellRecommendation[] = candidates.map((product) => {
    let score = 0;
    let reasonLabel = 'Combina com seu pedido';

    const byNameKey = product.name.trim().toLowerCase();
    const coCount =
      (coPurchaseCounts.get(product.id) || 0) + (coPurchaseCounts.get(byNameKey) || 0);
    const popularity =
      (globalOrderCounts.get(product.id) || 0) + (globalOrderCounts.get(byNameKey) || 0);

    if (explicitUpsellIds.has(product.id)) {
      score += 120;
      reasonLabel = 'Indicado para este item';
    }

    if (coCount > 0) {
      score += Math.min(90, coCount * 35);
      if (!explicitUpsellIds.has(product.id)) {
        reasonLabel = 'Quem comprou também levou';
      }
    }

    if (product.isUpsellFeatured || curatedFeaturedIds.has(product.id)) {
      score += 55;
      if (score < 100 && coCount === 0) {
        reasonLabel = 'Sugestão da loja';
      }
    }

    if (cartCategories.size > 0 && product.category && !cartCategories.has(product.category)) {
      score += 22;
    }

    const { unitPrice, originalPrice, effectiveDiscountPct } = calculateUpsellUnitPrice(
      product,
      cfg.discountPercent
    );

    if (cartAvgPrice > 0 && unitPrice <= cartAvgPrice * 0.65) {
      score += 16;
    }

    if (product.onOffer || effectiveDiscountPct > 0) {
      score += 14;
      if (coCount === 0 && !explicitUpsellIds.has(product.id) && !product.isUpsellFeatured) {
        reasonLabel = effectiveDiscountPct > 0 ? `${effectiveDiscountPct}% OFF` : 'Em oferta';
      }
    }

    if (popularity > 0) {
      score += Math.min(25, popularity * 4);
      if (coCount === 0 && !explicitUpsellIds.has(product.id) && !product.isUpsellFeatured && !product.onOffer) {
        reasonLabel = 'Mais pedido';
      }
    }

    // Prefer items without mandatory modifiers for seamless 1-click add-to-cart
    const hasMandatoryModifiers = (product.modifiers || []).some((g) => g.min > 0);
    if (!hasMandatoryModifiers) {
      score += 8;
    }

    return {
      product,
      unitPrice,
      originalPrice,
      upsellDiscountPct: effectiveDiscountPct,
      reasonLabel,
      score,
    };
  });

  scored.sort((a, b) => b.score - a.score || a.unitPrice - b.unitPrice);
  return scored.slice(0, maxResults);
}

export function getTopCoPurchasedPairs(orders: Order[], limit = 6): UpsellPairInsight[] {
  const pairMap = new Map<string, { a: string; b: string; count: number }>();

  for (const order of orders) {
    if (order.status === OrderStatus.CANCELADO) continue;
    const uniqueNames: string[] = Array.from(
      new Set((order.items || []).map((i) => i.name.trim()).filter(Boolean))
    );
    if (uniqueNames.length < 2) continue;

    for (let i = 0; i < uniqueNames.length; i += 1) {
      for (let j = i + 1; j < uniqueNames.length; j += 1) {
        const sorted = [uniqueNames[i], uniqueNames[j]].sort((x, y) => x.localeCompare(y));
        const key = `${sorted[0]}|||${sorted[1]}`;
        const existing = pairMap.get(key);
        if (existing) {
          existing.count += 1;
        } else {
          pairMap.set(key, { a: sorted[0], b: sorted[1], count: 1 });
        }
      }
    }
  }

  return Array.from(pairMap.values())
    .sort((x, y) => y.count - x.count)
    .slice(0, limit)
    .map((entry) => ({
      productAName: entry.a,
      productBName: entry.b,
      coPurchaseCount: entry.count,
    }));
}
