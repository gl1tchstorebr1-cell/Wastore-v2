import { apiClient } from '../api/httpClient';

export interface VapidConfigResponse {
  enabled: boolean;
  publicKey: string | null;
}

export interface PushSubscriptionItem {
  id: string;
  storeId: string;
  audience: 'merchant' | 'customer';
  deviceLabel: string | null;
  userAgent: string | null;
  isActive: boolean;
  lastSentAt: string | null;
  createdAt: string;
}

export interface PushNotificationPreferences {
  newOrder: boolean;
  orderCanceled: boolean;
  paymentConfirmed: boolean;
  lowStock: boolean;
  newReview: boolean;
  systemUpdates: boolean;
  adminAlerts: boolean;
}

export const DEFAULT_PUSH_PREFERENCES: PushNotificationPreferences = {
  newOrder: true,
  orderCanceled: true,
  paymentConfirmed: true,
  lowStock: true,
  newReview: true,
  systemUpdates: true,
  adminAlerts: true,
};

export function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function buildDeviceLabel(): string {
  if (typeof navigator === 'undefined') return 'Dispositivo Web';
  const ua = navigator.userAgent;
  const os = /iphone/i.test(ua)
    ? 'iPhone'
    : /ipad/i.test(ua)
      ? 'iPad'
      : /android/i.test(ua)
        ? 'Android'
        : /windows/i.test(ua)
          ? 'Windows'
          : /mac os/i.test(ua)
            ? 'macOS'
            : 'Desktop';
  const browser = /edg/i.test(ua)
    ? 'Edge'
    : /chrome|crios/i.test(ua)
      ? 'Chrome'
      : /safari/i.test(ua)
        ? 'Safari'
        : /firefox/i.test(ua)
          ? 'Firefox'
          : 'Navegador';
  return `${os} · ${browser}`;
}

export const frontendPushService = {
  async getVapidPublicKey(): Promise<VapidConfigResponse> {
    return apiClient.get<VapidConfigResponse>('/push/vapid-public-key');
  },

  async listMerchantSubscriptions(
    accessToken: string,
    storeId: string
  ): Promise<PushSubscriptionItem[]> {
    return apiClient.get<PushSubscriptionItem[]>(
      `/stores/${encodeURIComponent(storeId)}/push/subscriptions`,
      { accessToken }
    );
  },

  async registerMerchantSubscription(
    accessToken: string,
    storeId: string,
    subscription: PushSubscriptionJSON
  ): Promise<PushSubscriptionItem> {
    return apiClient.post<PushSubscriptionItem>(
      `/stores/${encodeURIComponent(storeId)}/push/subscriptions`,
      {
        endpoint: subscription.endpoint,
        keys: subscription.keys,
        deviceLabel: buildDeviceLabel(),
      },
      { accessToken }
    );
  },

  async removeMerchantSubscription(
    accessToken: string,
    storeId: string,
    subscriptionId: string
  ): Promise<void> {
    await apiClient.delete(
      `/stores/${encodeURIComponent(storeId)}/push/subscriptions/${encodeURIComponent(subscriptionId)}`,
      { accessToken }
    );
  },

  async getMerchantPreferences(
    accessToken: string,
    storeId: string
  ): Promise<PushNotificationPreferences> {
    return apiClient.get<PushNotificationPreferences>(
      `/stores/${encodeURIComponent(storeId)}/push/preferences`,
      { accessToken }
    );
  },

  async updateMerchantPreferences(
    accessToken: string,
    storeId: string,
    prefs: Partial<PushNotificationPreferences>,
    idempotencyKey?: string
  ): Promise<PushNotificationPreferences> {
    const headers: Record<string, string> = {};
    if (idempotencyKey) {
      headers['X-Idempotency-Key'] = idempotencyKey;
    }
    return apiClient.patch<PushNotificationPreferences>(
      `/stores/${encodeURIComponent(storeId)}/push/preferences`,
      prefs,
      { accessToken, headers }
    );
  },

  async sendTestNotification(
    accessToken: string,
    storeId: string
  ): Promise<{ sent: number; failed: number; deactivated: number }> {
    return apiClient.post<{ sent: number; failed: number; deactivated: number }>(
      `/stores/${encodeURIComponent(storeId)}/push/send`,
      {
        audience: 'merchant',
        eventType: 'admin_alerts',
        title: 'Notificações ZapStore ativas',
        body: 'Este dispositivo está configurado para receber alertas em tempo real da sua loja.',
        url: '/admin/orders',
      },
      { accessToken }
    );
  },

  async registerCustomerOrderSubscription(
    storeSlug: string,
    orderId: string,
    subscription: PushSubscriptionJSON
  ): Promise<void> {
    await apiClient.post(
      `/public/stores/${encodeURIComponent(storeSlug)}/push/customer-subscribe`,
      {
        orderId,
        endpoint: subscription.endpoint,
        keys: subscription.keys,
        deviceLabel: buildDeviceLabel(),
      }
    );
  },

  async unregisterCustomerOrderSubscription(storeSlug: string, endpoint: string): Promise<void> {
    await apiClient.post(
      `/public/stores/${encodeURIComponent(storeSlug)}/push/customer-unsubscribe`,
      { endpoint }
    );
  },
};
