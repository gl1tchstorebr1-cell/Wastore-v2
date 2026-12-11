import {
  Coupon,
  CustomerCrmProfile,
  CustomerPoints,
  Order,
  OrderMethod,
  OrderStatus,
} from '../shared-types';
import { formatBrPhoneInput, onlyDigits } from './whatsappOrder';

export type CustomerSegment = 'vip' | 'recorrente' | 'novo' | 'em_risco' | 'inativo';

export type CrmMessageTemplateId = 'recompra' | 'cupom' | 'vip' | 'novidade';

export interface CustomerFavoriteItem {
  name: string;
  quantity: number;
}

export interface AggregatedCustomer {
  phoneKey: string;
  displayPhone: string;
  hasValidPhone: boolean;
  name: string;
  ordersCount: number;
  completedOrdersCount: number;
  canceledOrdersCount: number;
  totalSpent: number;
  averageTicket: number;
  firstOrderAt: string | null;
  lastOrderAt: string | null;
  daysSinceLastOrder: number | null;
  favoriteItems: CustomerFavoriteItem[];
  preferredMethod: OrderMethod | null;
  preferredPayment: string | null;
  lastAddress: string | null;
  points: number;
  segment: CustomerSegment;
  notes: string;
  tags: string[];
  lastContactedAt: string | null;
  orders: Order[];
}

export interface CrmSummaryMetrics {
  totalCustomers: number;
  recurringCustomers: number;
  repurchaseRate: number;
  vipCustomers: number;
  atRiskOrInactive: number;
  totalLtv: number;
  averageLtv: number;
}

export function normalizeCustomerPhoneKey(phone?: string | null): string {
  const digits = onlyDigits(phone || '');
  if (!digits) return '';
  // Strip leading Brazilian country code 55 when 12–13 digits so (11) 99999-9999 and 5511999999999 match
  if (digits.length >= 12 && digits.startsWith('55')) {
    return digits.slice(2);
  }
  return digits;
}

export function classifyCustomerSegment(params: {
  ordersCount: number;
  totalSpent: number;
  daysSinceLastOrder: number | null;
}): CustomerSegment {
  const { ordersCount, totalSpent, daysSinceLastOrder } = params;
  if (ordersCount === 0) return 'novo';
  if (daysSinceLastOrder !== null && daysSinceLastOrder >= 45) return 'inativo';
  if (daysSinceLastOrder !== null && daysSinceLastOrder >= 15) return 'em_risco';
  if (ordersCount >= 4 || totalSpent >= 350) return 'vip';
  if (ordersCount >= 2) return 'recorrente';
  return 'novo';
}

export const CUSTOMER_SEGMENT_META: Record<
  CustomerSegment,
  { label: string; description: string; textColorClass: string }
> = {
  vip: {
    label: 'VIP',
    description: '4+ pedidos ou R$ 350+ gastos',
    textColorClass: 'text-emerald-700 dark:text-emerald-400',
  },
  recorrente: {
    label: 'Recorrente',
    description: '2 ou mais pedidos ativos',
    textColorClass: 'text-blue-700 dark:text-blue-400',
  },
  novo: {
    label: 'Novo',
    description: '1º pedido ou recém-cadastrado',
    textColorClass: 'text-slate-700 dark:text-slate-300',
  },
  em_risco: {
    label: 'Em risco',
    description: 'Sem pedir entre 15 e 44 dias',
    textColorClass: 'text-amber-700 dark:text-amber-400',
  },
  inativo: {
    label: 'Inativo',
    description: 'Sem pedir há 45 dias ou mais',
    textColorClass: 'text-red-700 dark:text-red-400',
  },
};

export function aggregateCustomersFromOrders(
  orders: Order[],
  customerPoints: CustomerPoints[],
  crmProfiles: CustomerCrmProfile[],
  nowMs: number = Date.now()
): AggregatedCustomer[] {
  const pointsMap = new Map<string, CustomerPoints>();
  for (const cp of customerPoints) {
    const key = normalizeCustomerPhoneKey(cp.phone);
    if (key) pointsMap.set(key, cp);
  }

  const profileMap = new Map<string, CustomerCrmProfile>();
  for (const prof of crmProfiles) {
    const key = normalizeCustomerPhoneKey(prof.phoneKey) || prof.phoneKey;
    if (key) profileMap.set(key, prof);
  }

  interface Bucket {
    phoneKey: string;
    rawPhone: string;
    name: string;
    orders: Order[];
  }

  const buckets = new Map<string, Bucket>();

  for (const order of orders) {
    const phoneKey = normalizeCustomerPhoneKey(order.customerPhone);
    const bucketKey = phoneKey || `name:${(order.customerName || 'cliente').trim().toLowerCase()}`;
    const existing = buckets.get(bucketKey);
    if (existing) {
      existing.orders.push(order);
      if (!existing.name && order.customerName) existing.name = order.customerName;
      if (!existing.rawPhone && order.customerPhone) existing.rawPhone = order.customerPhone;
    } else {
      buckets.set(bucketKey, {
        phoneKey: bucketKey,
        rawPhone: order.customerPhone || '',
        name: order.customerName?.trim() || 'Cliente sem nome',
        orders: [order],
      });
    }
  }

  // Merge loyalty-only customers
  for (const [phoneKey, cp] of pointsMap.entries()) {
    if (!buckets.has(phoneKey)) {
      buckets.set(phoneKey, {
        phoneKey,
        rawPhone: cp.phone,
        name: cp.name?.trim() || 'Cliente Fidelidade',
        orders: [],
      });
    }
  }

  // Merge manually added CRM contacts
  for (const [phoneKey, prof] of profileMap.entries()) {
    if (!buckets.has(phoneKey)) {
      buckets.set(phoneKey, {
        phoneKey,
        rawPhone: prof.displayPhone || phoneKey,
        name: prof.name?.trim() || 'Contato CRM',
        orders: [],
      });
    }
  }

  const result: AggregatedCustomer[] = [];

  for (const bucket of buckets.values()) {
    const sortedOrders = [...bucket.orders].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    const validOrders = sortedOrders.filter((o) => o.status !== OrderStatus.CANCELADO);
    const canceledOrdersCount = sortedOrders.length - validOrders.length;
    const completedOrdersCount = validOrders.filter((o) => o.status === OrderStatus.CONCLUIDO).length;

    const totalSpent = validOrders.reduce((sum, o) => sum + Number(o.finalValue || 0), 0);
    const ordersCount = validOrders.length;
    const averageTicket = ordersCount > 0 ? totalSpent / ordersCount : 0;

    const lastOrderAt = sortedOrders[0]?.createdAt || null;
    const firstOrderAt = sortedOrders[sortedOrders.length - 1]?.createdAt || null;
    const daysSinceLastOrder = lastOrderAt
      ? Math.max(0, Math.floor((nowMs - new Date(lastOrderAt).getTime()) / (1000 * 60 * 60 * 24)))
      : null;

    const itemCountMap = new Map<string, number>();
    const methodCounts: Record<OrderMethod, number> = { delivery: 0, pickup: 0 };
    const paymentCounts = new Map<string, number>();
    let lastAddress: string | null = null;

    for (const order of validOrders) {
      if (order.method === 'delivery' || order.method === 'pickup') {
        methodCounts[order.method] += 1;
      }
      if (order.paymentMethod) {
        paymentCounts.set(order.paymentMethod, (paymentCounts.get(order.paymentMethod) || 0) + 1);
      }
      if (!lastAddress && order.address) {
        lastAddress = order.address;
      }
      for (const item of order.items || []) {
        const itemName = item.name?.trim();
        if (itemName) {
          itemCountMap.set(itemName, (itemCountMap.get(itemName) || 0) + (item.quantity || 1));
        }
      }
    }

    const favoriteItems: CustomerFavoriteItem[] = Array.from(itemCountMap.entries())
      .map(([name, quantity]) => ({ name, quantity }))
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 4);

    const preferredMethod: OrderMethod | null =
      methodCounts.delivery === 0 && methodCounts.pickup === 0
        ? null
        : methodCounts.delivery >= methodCounts.pickup
          ? 'delivery'
          : 'pickup';

    const preferredPayment =
      Array.from(paymentCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] || null;

    const pointsEntry = pointsMap.get(bucket.phoneKey);
    const profile = profileMap.get(bucket.phoneKey);

    const cleanDigits = normalizeCustomerPhoneKey(bucket.rawPhone);
    const hasValidPhone = cleanDigits.length >= 10 && cleanDigits.length <= 11;
    const displayPhone = hasValidPhone
      ? formatBrPhoneInput(cleanDigits)
      : bucket.rawPhone || 'Sem telefone';

    const segment = classifyCustomerSegment({
      ordersCount,
      totalSpent,
      daysSinceLastOrder,
    });

    result.push({
      phoneKey: bucket.phoneKey,
      displayPhone,
      hasValidPhone,
      name: profile?.name?.trim() || sortedOrders[0]?.customerName?.trim() || bucket.name,
      ordersCount,
      completedOrdersCount,
      canceledOrdersCount,
      totalSpent,
      averageTicket,
      firstOrderAt,
      lastOrderAt,
      daysSinceLastOrder,
      favoriteItems,
      preferredMethod,
      preferredPayment,
      lastAddress,
      points: pointsEntry?.points || 0,
      segment,
      notes: profile?.notes || '',
      tags: Array.isArray(profile?.tags) ? profile.tags : [],
      lastContactedAt: profile?.lastContactedAt || null,
      orders: sortedOrders,
    });
  }

  return result.sort((a, b) => {
    const timeA = a.lastOrderAt ? new Date(a.lastOrderAt).getTime() : 0;
    const timeB = b.lastOrderAt ? new Date(b.lastOrderAt).getTime() : 0;
    return timeB - timeA || b.totalSpent - a.totalSpent;
  });
}

export function calculateCrmMetrics(customers: AggregatedCustomer[]): CrmSummaryMetrics {
  const totalCustomers = customers.length;
  const recurringCustomers = customers.filter((c) => c.ordersCount >= 2).length;
  const customersWithOrders = customers.filter((c) => c.ordersCount >= 1).length;
  const repurchaseRate =
    customersWithOrders > 0 ? Math.round((recurringCustomers / customersWithOrders) * 100) : 0;
  const vipCustomers = customers.filter((c) => c.segment === 'vip').length;
  const atRiskOrInactive = customers.filter(
    (c) => c.segment === 'em_risco' || c.segment === 'inativo'
  ).length;
  const totalLtv = customers.reduce((sum, c) => sum + c.totalSpent, 0);
  const averageLtv = customersWithOrders > 0 ? totalLtv / customersWithOrders : 0;

  return {
    totalCustomers,
    recurringCustomers,
    repurchaseRate,
    vipCustomers,
    atRiskOrInactive,
    totalLtv,
    averageLtv,
  };
}

export function buildCustomerWhatsAppMessage(params: {
  storeName: string;
  customerName: string;
  template: CrmMessageTemplateId;
  coupon?: Coupon | null;
  favoriteItem?: string;
  storeUrl?: string;
}): string {
  const firstName = (params.customerName || 'cliente').trim().split(/\s+/)[0] || 'cliente';
  const storeName = params.storeName || 'nossa loja';
  const linkSuffix = params.storeUrl ? `\n\nPeça direto pelo nosso catálogo: ${params.storeUrl}` : '';

  const couponText = params.coupon
    ? `\n\nUse o cupom *${params.coupon.code}* para ganhar ${
        params.coupon.discountType === 'percentage'
          ? `${params.coupon.discountValue}% de desconto`
          : `R$ ${params.coupon.discountValue.toFixed(2).replace('.', ',')} de desconto`
      } no seu próximo pedido!`
    : '';

  switch (params.template) {
    case 'cupom':
      return `Olá, ${firstName}! Tudo bem? Aqui é da *${storeName}*. Separamos um benefício especial para você voltar a pedir com a gente.${couponText}${linkSuffix}`;
    case 'vip':
      return `Olá, ${firstName}! Passando para agradecer por ser um cliente especial da *${storeName}*.${
        params.favoriteItem ? ` Sabemos que você adora *${params.favoriteItem}*!` : ''
      }${couponText}${linkSuffix}`;
    case 'novidade':
      return `Olá, ${firstName}! Chegaram novidades fresquinhas na *${storeName}* e lembramos de você.${couponText}${linkSuffix}`;
    case 'recompra':
    default:
      return `Olá, ${firstName}! Faz um tempinho desde o seu último pedido na *${storeName}* e sentimos sua falta.${
        params.favoriteItem ? ` Que tal repetir *${params.favoriteItem}* hoje?` : ''
      }${couponText}${linkSuffix}`;
  }
}

export function buildCustomerWhatsAppUrl(phone: string, message: string): string | null {
  const clean = normalizeCustomerPhoneKey(phone);
  if (clean.length < 10) return null;
  const fullNumber = clean.startsWith('55') ? clean : `55${clean}`;
  return `https://wa.me/${fullNumber}?text=${encodeURIComponent(message)}`;
}

function escapeCsvField(value: string | number): string {
  const str = String(value ?? '');
  if (str.includes(';') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportCustomersToCsv(customers: AggregatedCustomer[]): string {
  const headers = [
    'Nome',
    'WhatsApp',
    'Segmento',
    'Pedidos',
    'Total Gasto (R$)',
    'Ticket Médio (R$)',
    'Último Pedido',
    'Dias sem pedir',
    'Pontos',
    'Tags',
    'Observações',
  ];

  const rows = customers.map((c) => [
    c.name,
    c.displayPhone,
    CUSTOMER_SEGMENT_META[c.segment].label,
    c.ordersCount,
    c.totalSpent.toFixed(2).replace('.', ','),
    c.averageTicket.toFixed(2).replace('.', ','),
    c.lastOrderAt ? new Date(c.lastOrderAt).toLocaleDateString('pt-BR') : '-',
    c.daysSinceLastOrder !== null ? c.daysSinceLastOrder : '-',
    c.points,
    c.tags.join(', '),
    c.notes,
  ]);

  const lines = [headers, ...rows].map((cols) => cols.map(escapeCsvField).join(';'));
  return `\uFEFF${lines.join('\r\n')}`;
}
