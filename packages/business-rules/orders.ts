import type { Review } from '../shared-types';

export function generateOrderCode(timestamp: number = Date.now()): string {
  return `PED-${timestamp.toString().slice(-6)}`;
}

export function calculateProductRating(
  reviews: Review[],
  productId: string
): { avg: number; count: number } {
  const list = reviews.filter((r) => r.productId === productId);
  if (list.length === 0) return { avg: 0, count: 0 };
  const avg = list.reduce((sum, r) => sum + r.rating, 0) / list.length;
  return { avg, count: list.length };
}
