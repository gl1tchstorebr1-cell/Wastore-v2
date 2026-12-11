import type {
  Category,
  Coupon,
  CustomerCrmProfile,
  CustomerPoints,
  Order,
  OrderStatus,
  Product,
  Review,
  StoreSettings,
} from '@shared';
import { apiConfig } from '../../config/api';
import { getSupabaseClient } from '../../lib/supabase';
import { apiClient } from '../api/httpClient';

export interface PublicCommercePayload {
  storeId: string;
  categories: Category[];
  products: Product[];
  coupons: Coupon[];
  reviews: Review[];
  settings: Partial<StoreSettings> | null;
}

export interface AdminCommercePayload extends PublicCommercePayload {
  orders: Order[];
  customerPoints: CustomerPoints[];
  crmProfiles: CustomerCrmProfile[];
}

export type RealtimeOrderEvent =
  | { type: 'order:created'; storeId: string; order: Order; timestamp: string }
  | { type: 'order:updated'; storeId: string; order: Order; timestamp: string }
  | { type: 'orders:cleared'; storeId: string; timestamp: string }
  | { type: 'catalog:updated'; storeId: string; timestamp: string };

const VALID_ORDER_STATUSES = new Set<string>([
  'Novo',
  'Em Preparação',
  'Saiu para Entrega',
  'Concluído',
  'Cancelado',
]);

export function mapSupabaseOrderRow(row: Record<string, unknown>): Order | null {
  if (!row || !row.id || !row.store_id) return null;
  const payload =
    row.payload && typeof row.payload === 'object' && !Array.isArray(row.payload)
      ? (row.payload as Record<string, unknown>)
      : {};

  return {
    ...(payload as Partial<Order>),
    id: String(row.id),
    store_id: String(row.store_id),
    customerName: String(row.customer_name || 'Cliente'),
    customerPhone: row.customer_phone ? String(row.customer_phone) : undefined,
    method: row.method === 'pickup' ? 'pickup' : 'delivery',
    status: (VALID_ORDER_STATUSES.has(String(row.status))
      ? String(row.status)
      : 'Novo') as OrderStatus,
    paymentMethod: String(row.payment_method || 'A combinar'),
    paymentStatus: row.payment_status === 'paid' ? 'paid' : 'pending',
    totalValue: Number(row.total_value) || 0,
    deliveryFee: Number(row.delivery_fee) || 0,
    discount: Number(row.discount) || 0,
    finalValue: Number(row.final_value) || 0,
    couponCode: row.coupon_code ? String(row.coupon_code) : undefined,
    scheduledFor: row.scheduled_for ? String(row.scheduled_for) : undefined,
    estimatedDeliveryText: row.estimated_delivery_text
      ? String(row.estimated_delivery_text)
      : undefined,
    deliveryDistanceKm:
      row.delivery_distance_km !== null && row.delivery_distance_km !== undefined
        ? Number(row.delivery_distance_km)
        : undefined,
    items: Array.isArray(payload.items) ? (payload.items as Order['items']) : [],
    createdAt: row.created_at
      ? new Date(String(row.created_at)).toISOString()
      : new Date().toISOString(),
  };
}

export const frontendCommerceService = {
  // === VITRINE PÚBLICA ===
  async getPublicCommerce(): Promise<PublicCommercePayload | null> {
    return apiClient.get<PublicCommercePayload | null>('/api/public/stores/commerce');
  },

  async createPublicOrder(order: Partial<Order>): Promise<Order | null> {
    return apiClient.post<Order | null>('/api/public/stores/orders', order);
  },

  async getPublicOrderByCode(orderCode: string): Promise<Order | null> {
    return apiClient.get<Order | null>(
      `/api/public/stores/orders/${encodeURIComponent(orderCode.trim())}`
    );
  },

  async createPublicReview(review: Omit<Review, 'id' | 'createdAt'> & { id?: string }): Promise<Review | null> {
    return apiClient.post<Review | null>('/api/public/stores/reviews', review);
  },

  // === PAINEL ADMIN (AUTENTICADO SOB RLS) ===
  async getAdminCommerce(storeId: string, accessToken: string): Promise<AdminCommercePayload> {
    return apiClient.get<AdminCommercePayload>(`/api/stores/${encodeURIComponent(storeId)}/commerce`, {
      accessToken,
    });
  },

  async saveSettings(storeId: string, accessToken: string, settings: StoreSettings): Promise<void> {
    await apiClient.put(
      `/api/stores/${encodeURIComponent(storeId)}/commerce/settings`,
      settings,
      { accessToken }
    );
  },

  async upsertCategory(storeId: string, accessToken: string, category: Category): Promise<void> {
    await apiClient.put(
      `/api/stores/${encodeURIComponent(storeId)}/commerce/categories/${encodeURIComponent(category.id)}`,
      category,
      { accessToken }
    );
  },

  async deleteCategory(storeId: string, accessToken: string, categoryId: string): Promise<void> {
    await apiClient.delete(
      `/api/stores/${encodeURIComponent(storeId)}/commerce/categories/${encodeURIComponent(categoryId)}`,
      { accessToken }
    );
  },

  async upsertProduct(storeId: string, accessToken: string, product: Product): Promise<void> {
    await apiClient.put(
      `/api/stores/${encodeURIComponent(storeId)}/commerce/products/${encodeURIComponent(product.id)}`,
      product,
      { accessToken }
    );
  },

  async deleteProduct(storeId: string, accessToken: string, productId: string): Promise<void> {
    await apiClient.delete(
      `/api/stores/${encodeURIComponent(storeId)}/commerce/products/${encodeURIComponent(productId)}`,
      { accessToken }
    );
  },

  async replaceCatalog(
    storeId: string,
    accessToken: string,
    payload: { categories: Category[]; products: Product[] }
  ): Promise<void> {
    await apiClient.post(
      `/api/stores/${encodeURIComponent(storeId)}/commerce/catalog/replace`,
      payload,
      { accessToken }
    );
  },

  async upsertCoupon(storeId: string, accessToken: string, coupon: Coupon): Promise<void> {
    await apiClient.put(
      `/api/stores/${encodeURIComponent(storeId)}/commerce/coupons/${encodeURIComponent(coupon.id)}`,
      coupon,
      { accessToken }
    );
  },

  async deleteCoupon(storeId: string, accessToken: string, couponId: string): Promise<void> {
    await apiClient.delete(
      `/api/stores/${encodeURIComponent(storeId)}/commerce/coupons/${encodeURIComponent(couponId)}`,
      { accessToken }
    );
  },

  async updateOrderStatus(
    storeId: string,
    accessToken: string,
    orderId: string,
    status: OrderStatus
  ): Promise<void> {
    await apiClient.patch(
      `/api/stores/${encodeURIComponent(storeId)}/commerce/orders/${encodeURIComponent(orderId)}/status`,
      { status },
      { accessToken }
    );
  },

  async updateOrderPayment(
    storeId: string,
    accessToken: string,
    orderId: string,
    paymentStatus: 'pending' | 'paid'
  ): Promise<void> {
    await apiClient.patch(
      `/api/stores/${encodeURIComponent(storeId)}/commerce/orders/${encodeURIComponent(orderId)}/payment`,
      { paymentStatus },
      { accessToken }
    );
  },

  async clearOrders(storeId: string, accessToken: string): Promise<void> {
    await apiClient.delete(`/api/stores/${encodeURIComponent(storeId)}/commerce/orders`, {
      accessToken,
    });
  },

  async deleteReview(storeId: string, accessToken: string, reviewId: string): Promise<void> {
    await apiClient.delete(
      `/api/stores/${encodeURIComponent(storeId)}/commerce/reviews/${encodeURIComponent(reviewId)}`,
      { accessToken }
    );
  },

  async adjustCustomerPoints(
    storeId: string,
    accessToken: string,
    payload: { phone: string; delta: number; name?: string }
  ): Promise<void> {
    await apiClient.post(
      `/api/stores/${encodeURIComponent(storeId)}/commerce/points/adjust`,
      payload,
      { accessToken }
    );
  },

  async upsertCrmProfile(
    storeId: string,
    accessToken: string,
    profile: CustomerCrmProfile
  ): Promise<void> {
    await apiClient.put(
      `/api/stores/${encodeURIComponent(storeId)}/commerce/crm/${encodeURIComponent(profile.phoneKey)}`,
      profile,
      { accessToken }
    );
  },

  async deleteCrmProfile(storeId: string, accessToken: string, phoneKey: string): Promise<void> {
    await apiClient.delete(
      `/api/stores/${encodeURIComponent(storeId)}/commerce/crm/${encodeURIComponent(phoneKey)}`,
      { accessToken }
    );
  },

  /**
   * Stream SSE autenticado via fetch + Authorization Bearer (sem expor token na URL)
   * com reconexão automática exponencial.
   */
  subscribeToOrdersSse(params: {
    storeId: string;
    accessToken: string;
    onEvent: (event: RealtimeOrderEvent) => void;
    onReconnected?: () => void;
  }): () => void {
    let closed = false;
    let attempt = 0;
    let controller: AbortController | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    const url = `${apiConfig.baseUrl.replace(/\/$/, '')}/api/stores/${encodeURIComponent(
      params.storeId
    )}/commerce/orders/stream`;

    const connect = async () => {
      if (closed) return;
      controller = new AbortController();

      try {
        const response = await fetch(url, {
          method: 'GET',
          headers: {
            Accept: 'text/event-stream',
            Authorization: `Bearer ${params.accessToken}`,
          },
          signal: controller.signal,
        });

        if (!response.ok || !response.body) {
          throw new Error(`SSE HTTP ${response.status}`);
        }

        const wasReconnect = attempt > 0;
        attempt = 0;
        if (wasReconnect) {
          params.onReconnected?.();
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (!closed) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const blocks = buffer.split('\n\n');
          buffer = blocks.pop() || '';

          for (const block of blocks) {
            const lines = block.split('\n');
            let dataPayload = '';
            for (const line of lines) {
              if (line.startsWith('data:')) {
                dataPayload += line.slice(5).trim();
              }
            }
            if (!dataPayload) continue;
            try {
              const parsed = JSON.parse(dataPayload) as RealtimeOrderEvent;
              if (parsed && parsed.type) {
                params.onEvent(parsed);
              }
            } catch {
              // Ignora mensagens keep-alive ou malformadas
            }
          }
        }
      } catch {
        // Reconecta silenciosamente com backoff exponencial
      }

      if (!closed) {
        attempt += 1;
        const delayMs = Math.min(30000, 1500 * Math.pow(2, Math.min(attempt, 4)));
        reconnectTimer = setTimeout(() => {
          void connect();
        }, delayMs);
      }
    };

    void connect();

    return () => {
      closed = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      controller?.abort();
    };
  },

  /**
   * Assina alterações em tempo real direto no Supabase Realtime (postgres_changes)
   * para store_orders e catálogo, garantindo entrega instantânea mesmo entre instâncias serverless.
   */
  subscribeToSupabaseRealtime(params: {
    storeId: string;
    onOrderUpsert: (order: Order, isInsert: boolean) => void;
    onCatalogChange?: () => void;
  }): () => void {
    const supabase = getSupabaseClient();
    if (!supabase) return () => undefined;

    const channel = supabase
      .channel(`store-commerce-${params.storeId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'store_orders',
          filter: `store_id=eq.${params.storeId}`,
        },
        (payload) => {
          const mapped = mapSupabaseOrderRow(payload.new as Record<string, unknown>);
          if (mapped) params.onOrderUpsert(mapped, true);
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'store_orders',
          filter: `store_id=eq.${params.storeId}`,
        },
        (payload) => {
          const mapped = mapSupabaseOrderRow(payload.new as Record<string, unknown>);
          if (mapped) params.onOrderUpsert(mapped, false);
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'store_products',
          filter: `store_id=eq.${params.storeId}`,
        },
        () => {
          params.onCatalogChange?.();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  },
};
