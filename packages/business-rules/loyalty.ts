import type { CustomerPoints, StoreSettings } from '../shared-types';
import { roundCurrency } from './pricing';

export function calculateEarnedPoints(
  finalValue: number,
  settings: Pick<StoreSettings, 'loyaltyEnabled' | 'pointsPerReal'>
): number {
  if (!settings.loyaltyEnabled) return 0;
  const pointsPerReal = settings.pointsPerReal ?? 1;
  if (pointsPerReal <= 0 || finalValue <= 0) return 0;
  return Math.floor(finalValue * pointsPerReal);
}

export function calculatePointsDiscountValue(
  pointsToRedeem: number,
  settings: Pick<StoreSettings, 'loyaltyEnabled' | 'pointValue'>
): number {
  if (!settings.loyaltyEnabled || pointsToRedeem <= 0) return 0;
  const pointValue = settings.pointValue ?? 0;
  if (pointValue <= 0) return 0;
  return roundCurrency(pointsToRedeem * pointValue);
}

export function applyCustomerPointsDelta(
  customers: CustomerPoints[],
  params: { phone: string; delta: number; name?: string; storeId?: string }
): CustomerPoints[] {
  const idx = customers.findIndex((c) => c.phone === params.phone);
  if (idx === -1) {
    return [
      ...customers,
      {
        store_id: params.storeId,
        phone: params.phone,
        name: params.name,
        points: Math.max(0, params.delta),
        totalSpent: 0,
        ordersCount: 0,
      },
    ];
  }
  return customers.map((c, i) =>
    i === idx
      ? {
          ...c,
          name: params.name || c.name,
          points: Math.max(0, c.points + params.delta),
        }
      : c
  );
}

export function applyOrderToCustomerPoints(
  customers: CustomerPoints[],
  params: {
    phone: string;
    customerName: string;
    finalValue: number;
    earnedPoints: number;
    redeemedPoints?: number;
    storeId?: string;
  }
): CustomerPoints[] {
  const idx = customers.findIndex((c) => c.phone === params.phone);
  if (idx === -1) {
    return [
      ...customers,
      {
        store_id: params.storeId,
        phone: params.phone,
        name: params.customerName,
        points: Math.max(0, params.earnedPoints),
        totalSpent: params.finalValue,
        ordersCount: 1,
      },
    ];
  }

  return customers.map((c, i) =>
    i === idx
      ? {
          ...c,
          name: params.customerName,
          points: Math.max(0, c.points + params.earnedPoints - (params.redeemedPoints || 0)),
          totalSpent: c.totalSpent + params.finalValue,
          ordersCount: c.ordersCount + 1,
        }
      : c
  );
}
