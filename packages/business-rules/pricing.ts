import type { CartItem, Coupon, Product } from '../shared-types';

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function getEffectiveProductPrice(product: Pick<Product, 'price' | 'promotionPrice' | 'onOffer'>): number {
  if (
    product.onOffer &&
    typeof product.promotionPrice === 'number' &&
    product.promotionPrice > 0 &&
    product.promotionPrice < product.price
  ) {
    return roundCurrency(product.promotionPrice);
  }
  return roundCurrency(product.price);
}

export function calculateCartItemUnitPrice(item: Pick<CartItem, 'finalPrice' | 'price' | 'promotionPrice' | 'onOffer' | 'chosenModifiers'>): number {
  if (typeof item.finalPrice === 'number' && Number.isFinite(item.finalPrice) && item.finalPrice >= 0) {
    return roundCurrency(item.finalPrice);
  }
  const basePrice = getEffectiveProductPrice(item);
  const modifiersTotal = (item.chosenModifiers || []).reduce((sum, mod) => sum + (mod.price || 0), 0);
  return roundCurrency(basePrice + modifiersTotal);
}

export function calculateCartSubtotal(items: CartItem[]): number {
  const total = items.reduce((sum, item) => {
    const unitPrice = calculateCartItemUnitPrice(item);
    return sum + unitPrice * Math.max(1, item.quantity || 1);
  }, 0);
  return roundCurrency(total);
}

export function calculateCouponDiscount(subtotal: number, coupon?: Coupon | null): number {
  if (!coupon || !coupon.active || subtotal <= 0) return 0;

  let discount = 0;
  if (coupon.discountType === 'percentage') {
    discount = subtotal * (coupon.discountValue / 100);
    if (typeof coupon.maxDiscountValue === 'number' && coupon.maxDiscountValue > 0) {
      discount = Math.min(discount, coupon.maxDiscountValue);
    }
  } else {
    discount = coupon.discountValue;
  }

  return roundCurrency(Math.max(0, Math.min(subtotal, discount)));
}

export function calculateOrderFinalValue(params: {
  subtotal: number;
  deliveryFee?: number;
  couponDiscount?: number;
  pointsDiscount?: number;
}): number {
  const deliveryFee = Math.max(0, params.deliveryFee || 0);
  const couponDiscount = Math.max(0, params.couponDiscount || 0);
  const pointsDiscount = Math.max(0, params.pointsDiscount || 0);
  const raw = params.subtotal + deliveryFee - couponDiscount - pointsDiscount;
  return roundCurrency(Math.max(0, raw));
}
