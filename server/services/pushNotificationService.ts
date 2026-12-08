import * as webpush from 'web-push';
import type { AuthAccessContext } from '../../packages/shared-types/saas.ts';
import { getServerEnv, type ServerEnvConfig } from '../config/env.ts';
import { requirePostgresPool } from '../db/postgres.ts';
import { withAuthenticatedRlsScope } from '../db/rlsContext.ts';
import { HttpError } from '../middleware/errorHandler.ts';
import type { SqlQueryable } from './authService.ts';

export type MerchantPushEventType =
  | 'new_order'
  | 'order_canceled'
  | 'payment_confirmed'
  | 'low_stock'
  | 'new_review'
  | 'system_updates'
  | 'admin_alerts';

export type CustomerPushEventType =
  | 'order_confirmed'
  | 'payment_approved'
  | 'order_shipped'
  | 'order_out_for_delivery'
  | 'order_completed'
  | 'order_update';

export type PushEventType = MerchantPushEventType | CustomerPushEventType;

export interface PushSubscriptionPublicRecord {
  id: string;
  storeId: string;
  audience: 'merchant' | 'customer';
  deviceLabel: string | null;
  userAgent: string | null;
  isActive: boolean;
  lastSentAt: string | null;
  createdAt: string;
}

export interface PushPreferencesRecord {
  newOrder: boolean;
  orderCanceled: boolean;
  paymentConfirmed: boolean;
  lowStock: boolean;
  newReview: boolean;
  systemUpdates: boolean;
  adminAlerts: boolean;
}

export interface SendPushInput {
  audience: 'merchant' | 'customer';
  eventType: PushEventType;
  title: string;
  body: string;
  url?: string;
  orderId?: string;
  tag?: string;
  storeSlug?: string;
}

export interface PushSendSummary {
  sent: number;
  failed: number;
  deactivated: number;
  skippedByConfig?: boolean;
}

export type PushDispatcher = (
  subscription: { endpoint: string; keys: { p256dh: string; auth: string } },
  payload: string
) => Promise<void>;

export interface PushNotificationServiceOptions {
  env?: ServerEnvConfig;
  db?: SqlQueryable;
  pushDispatcher?: PushDispatcher;
}

const BASE64URL_REGEX = /^[A-Za-z0-9_-]{16,256}$/;

const MERCHANT_EVENT_TO_COLUMN: Record<MerchantPushEventType, string> = {
  new_order: 'new_order',
  order_canceled: 'order_canceled',
  payment_confirmed: 'payment_confirmed',
  low_stock: 'low_stock',
  new_review: 'new_review',
  system_updates: 'system_updates',
  admin_alerts: 'admin_alerts',
};

const VALID_MERCHANT_EVENTS = new Set<string>(Object.keys(MERCHANT_EVENT_TO_COLUMN));
const VALID_CUSTOMER_EVENTS = new Set<string>([
  'order_confirmed',
  'payment_approved',
  'order_shipped',
  'order_out_for_delivery',
  'order_completed',
  'order_update',
]);

function isPrivateOrLocalHostname(hostname: string): boolean {
  const host = hostname.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) return true;
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '::1' ||
    host === '0.0.0.0' ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return true;
  }
  // Bloqueia endereços IPv4 privados / link-local / metadata cloud
  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const [a, b] = [Number(ipv4Match[1]), Number(ipv4Match[2])];
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 192 && b === 168) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
  }
  return false;
}

export function validatePushSubscriptionPayload(raw: unknown): {
  endpoint: string;
  p256dh: string;
  auth: string;
  deviceLabel: string | null;
} {
  if (!raw || typeof raw !== 'object') {
    throw new HttpError(400, 'INVALID_PUSH_SUBSCRIPTION', 'Payload de inscrição push inválido.');
  }
  const obj = raw as Record<string, unknown>;
  const endpoint = typeof obj.endpoint === 'string' ? obj.endpoint.trim() : '';
  const keys = obj.keys && typeof obj.keys === 'object' ? (obj.keys as Record<string, unknown>) : null;
  const p256dh = typeof keys?.p256dh === 'string' ? keys.p256dh.trim() : '';
  const auth = typeof keys?.auth === 'string' ? keys.auth.trim() : '';

  if (!endpoint || endpoint.length > 2048) {
    throw new HttpError(400, 'INVALID_PUSH_ENDPOINT', 'Endpoint de notificação push inválido.');
  }

  let parsed: URL;
  try {
    parsed = new URL(endpoint);
  } catch {
    throw new HttpError(400, 'INVALID_PUSH_ENDPOINT', 'URL de endpoint push malformada.');
  }

  if (parsed.protocol !== 'https:' || isPrivateOrLocalHostname(parsed.hostname)) {
    throw new HttpError(
      400,
      'INVALID_PUSH_ENDPOINT',
      'Endpoint push deve utilizar HTTPS em serviço público válido.'
    );
  }

  if (!BASE64URL_REGEX.test(p256dh) || !BASE64URL_REGEX.test(auth)) {
    throw new HttpError(
      400,
      'INVALID_PUSH_KEYS',
      'Chaves criptográficas da inscrição push (p256dh/auth) são inválidas.'
    );
  }

  const rawLabel = typeof obj.deviceLabel === 'string' ? obj.deviceLabel.trim() : '';
  const deviceLabel = rawLabel ? rawLabel.slice(0, 100) : null;

  return { endpoint, p256dh, auth, deviceLabel };
}

function sanitizeSafeRelativeUrl(raw?: string): string {
  if (!raw || typeof raw !== 'string') return '/admin';
  const trimmed = raw.trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed.slice(0, 300);
  }
  return '/admin';
}

function mapPreferenceRow(row?: Record<string, unknown>): PushPreferencesRecord {
  return {
    newOrder: row?.new_order !== undefined ? Boolean(row.new_order) : true,
    orderCanceled: row?.order_canceled !== undefined ? Boolean(row.order_canceled) : true,
    paymentConfirmed: row?.payment_confirmed !== undefined ? Boolean(row.payment_confirmed) : true,
    lowStock: row?.low_stock !== undefined ? Boolean(row.low_stock) : true,
    newReview: row?.new_review !== undefined ? Boolean(row.new_review) : true,
    systemUpdates: row?.system_updates !== undefined ? Boolean(row.system_updates) : true,
    adminAlerts: row?.admin_alerts !== undefined ? Boolean(row.admin_alerts) : true,
  };
}

function mapSubscriptionRow(row: Record<string, unknown>): PushSubscriptionPublicRecord {
  return {
    id: String(row.id),
    storeId: String(row.store_id),
    audience: row.audience === 'customer' ? 'customer' : 'merchant',
    deviceLabel: row.device_label ? String(row.device_label) : null,
    userAgent: row.user_agent ? String(row.user_agent) : null,
    isActive: Boolean(row.is_active),
    lastSentAt: row.last_sent_at ? new Date(String(row.last_sent_at)).toISOString() : null,
    createdAt: new Date(String(row.created_at)).toISOString(),
  };
}

export function createPushNotificationService(options: PushNotificationServiceOptions = {}) {
  const env = options.env ?? getServerEnv();

  const resolveDb = (): SqlQueryable => {
    if (options.db) return options.db;
    return requirePostgresPool(env);
  };

  const getPublicVapidConfig = () => ({
    enabled: env.isWebPushConfigured,
    publicKey: env.isWebPushConfigured ? env.vapidPublicKey : null,
  });

  const dispatchWebPush: PushDispatcher = async (subscription, payload) => {
    if (options.pushDispatcher) {
      await options.pushDispatcher(subscription, payload);
      return;
    }
    if (!env.isWebPushConfigured) {
      throw new HttpError(
        503,
        'WEBPUSH_NOT_CONFIGURED',
        'Chaves VAPID não configuradas no ambiente do servidor.'
      );
    }
    webpush.setVapidDetails(env.vapidSubject, env.vapidPublicKey, env.vapidPrivateKey);
    await webpush.sendNotification(subscription, payload, { TTL: 60 * 60 });
  };

  async function listMerchantSubscriptions(
    actor: AuthAccessContext,
    storeId: string
  ): Promise<PushSubscriptionPublicRecord[]> {
    const db = resolveDb();
    return withAuthenticatedRlsScope({ actorUserId: actor.user.id, db, env }, async (client) => {
      const result = await client.query<Record<string, unknown>>(
        `SELECT id, store_id, audience, device_label, user_agent, is_active, last_sent_at, created_at
         FROM public.push_subscriptions
         WHERE store_id = $1 AND user_id = $2 AND audience = 'merchant' AND is_active = TRUE
         ORDER BY created_at DESC
         LIMIT 25`,
        [storeId, actor.user.id]
      );
      return result.rows.map(mapSubscriptionRow);
    });
  }

  async function upsertMerchantSubscription(
    actor: AuthAccessContext,
    storeId: string,
    rawBody: unknown,
    userAgent?: string
  ): Promise<PushSubscriptionPublicRecord> {
    const validated = validatePushSubscriptionPayload(rawBody);
    const db = resolveDb();
    const safeUa = userAgent ? userAgent.trim().slice(0, 260) : null;

    return withAuthenticatedRlsScope({ actorUserId: actor.user.id, db, env }, async (client) => {
      const result = await client.query<Record<string, unknown>>(
        `INSERT INTO public.push_subscriptions (
           store_id, user_id, audience, endpoint, p256dh, auth_secret, device_label, user_agent, is_active, failure_count, last_error, updated_at
         ) VALUES ($1, $2, 'merchant', $3, $4, $5, $6, $7, TRUE, 0, NULL, NOW())
         ON CONFLICT (store_id, endpoint) DO UPDATE
         SET user_id = EXCLUDED.user_id,
             p256dh = EXCLUDED.p256dh,
             auth_secret = EXCLUDED.auth_secret,
             device_label = COALESCE(EXCLUDED.device_label, public.push_subscriptions.device_label),
             user_agent = COALESCE(EXCLUDED.user_agent, public.push_subscriptions.user_agent),
             is_active = TRUE,
             failure_count = 0,
             last_error = NULL,
             updated_at = NOW()
         RETURNING id, store_id, audience, device_label, user_agent, is_active, last_sent_at, created_at`,
        [
          storeId,
          actor.user.id,
          validated.endpoint,
          validated.p256dh,
          validated.auth,
          validated.deviceLabel,
          safeUa,
        ]
      );
      return mapSubscriptionRow(result.rows[0]);
    });
  }

  async function deleteMerchantSubscription(
    actor: AuthAccessContext,
    storeId: string,
    subscriptionId: string
  ): Promise<{ deleted: boolean }> {
    const db = resolveDb();
    return withAuthenticatedRlsScope({ actorUserId: actor.user.id, db, env }, async (client) => {
      const result = await client.query(
        `DELETE FROM public.push_subscriptions
         WHERE id = $1 AND store_id = $2 AND user_id = $3 AND audience = 'merchant'`,
        [subscriptionId, storeId, actor.user.id]
      );
      return { deleted: (result.rowCount ?? 0) > 0 };
    });
  }

  async function getMerchantPreferences(
    actor: AuthAccessContext,
    storeId: string
  ): Promise<PushPreferencesRecord> {
    const db = resolveDb();
    return withAuthenticatedRlsScope({ actorUserId: actor.user.id, db, env }, async (client) => {
      const result = await client.query<Record<string, unknown>>(
        `SELECT new_order, order_canceled, payment_confirmed, low_stock, new_review, system_updates, admin_alerts
         FROM public.push_notification_preferences
         WHERE store_id = $1 AND user_id = $2
         LIMIT 1`,
        [storeId, actor.user.id]
      );
      return mapPreferenceRow(result.rows[0]);
    });
  }

  async function updateMerchantPreferences(
    actor: AuthAccessContext,
    storeId: string,
    rawBody: unknown
  ): Promise<PushPreferencesRecord> {
    if (!rawBody || typeof rawBody !== 'object') {
      throw new HttpError(400, 'INVALID_PUSH_PREFERENCES', 'Preferências de notificação inválidas.');
    }
    const obj = rawBody as Record<string, unknown>;
    const current = await getMerchantPreferences(actor, storeId);
    const next: PushPreferencesRecord = {
      newOrder: typeof obj.newOrder === 'boolean' ? obj.newOrder : current.newOrder,
      orderCanceled:
        typeof obj.orderCanceled === 'boolean' ? obj.orderCanceled : current.orderCanceled,
      paymentConfirmed:
        typeof obj.paymentConfirmed === 'boolean' ? obj.paymentConfirmed : current.paymentConfirmed,
      lowStock: typeof obj.lowStock === 'boolean' ? obj.lowStock : current.lowStock,
      newReview: typeof obj.newReview === 'boolean' ? obj.newReview : current.newReview,
      systemUpdates:
        typeof obj.systemUpdates === 'boolean' ? obj.systemUpdates : current.systemUpdates,
      adminAlerts: typeof obj.adminAlerts === 'boolean' ? obj.adminAlerts : current.adminAlerts,
    };

    const db = resolveDb();
    return withAuthenticatedRlsScope({ actorUserId: actor.user.id, db, env }, async (client) => {
      const result = await client.query<Record<string, unknown>>(
        `INSERT INTO public.push_notification_preferences (
           store_id, user_id, new_order, order_canceled, payment_confirmed, low_stock, new_review, system_updates, admin_alerts, updated_at
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
         ON CONFLICT (store_id, user_id) DO UPDATE
         SET new_order = EXCLUDED.new_order,
             order_canceled = EXCLUDED.order_canceled,
             payment_confirmed = EXCLUDED.payment_confirmed,
             low_stock = EXCLUDED.low_stock,
             new_review = EXCLUDED.new_review,
             system_updates = EXCLUDED.system_updates,
             admin_alerts = EXCLUDED.admin_alerts,
             updated_at = NOW()
         RETURNING new_order, order_canceled, payment_confirmed, low_stock, new_review, system_updates, admin_alerts`,
        [
          storeId,
          actor.user.id,
          next.newOrder,
          next.orderCanceled,
          next.paymentConfirmed,
          next.lowStock,
          next.newReview,
          next.systemUpdates,
          next.adminAlerts,
        ]
      );
      return mapPreferenceRow(result.rows[0]);
    });
  }

  async function registerCustomerOrderSubscription(
    storeId: string,
    rawBody: unknown,
    userAgent?: string
  ): Promise<{ subscribed: boolean }> {
    const validated = validatePushSubscriptionPayload(rawBody);
    const obj = rawBody as Record<string, unknown>;
    const orderId = typeof obj.orderId === 'string' ? obj.orderId.trim() : '';
    if (!orderId || orderId.length > 120) {
      throw new HttpError(400, 'INVALID_ORDER_REFERENCE', 'Identificador do pedido é obrigatório.');
    }

    const db = resolveDb();
    const safeUa = userAgent ? userAgent.trim().slice(0, 260) : null;
    await db.query(
      `INSERT INTO public.push_subscriptions (
         store_id, user_id, audience, order_reference, endpoint, p256dh, auth_secret, device_label, user_agent, is_active, failure_count, last_error, updated_at
       ) VALUES ($1, NULL, 'customer', $2, $3, $4, $5, $6, $7, TRUE, 0, NULL, NOW())
       ON CONFLICT (store_id, endpoint) DO UPDATE
       SET order_reference = EXCLUDED.order_reference,
           p256dh = EXCLUDED.p256dh,
           auth_secret = EXCLUDED.auth_secret,
           device_label = COALESCE(EXCLUDED.device_label, public.push_subscriptions.device_label),
           user_agent = COALESCE(EXCLUDED.user_agent, public.push_subscriptions.user_agent),
           is_active = TRUE,
           failure_count = 0,
           last_error = NULL,
           updated_at = NOW()`,
      [
        storeId,
        orderId,
        validated.endpoint,
        validated.p256dh,
        validated.auth,
        validated.deviceLabel,
        safeUa,
      ]
    );
    return { subscribed: true };
  }

  async function unregisterCustomerOrderSubscription(
    storeId: string,
    endpoint: string
  ): Promise<{ unsubscribed: boolean }> {
    const trimmed = (endpoint || '').trim();
    if (!trimmed) {
      throw new HttpError(400, 'INVALID_PUSH_ENDPOINT', 'Endpoint push é obrigatório.');
    }
    const db = resolveDb();
    const res = await db.query(
      `DELETE FROM public.push_subscriptions
       WHERE store_id = $1 AND audience = 'customer' AND endpoint = $2`,
      [storeId, trimmed]
    );
    return { unsubscribed: (res.rowCount ?? 0) > 0 };
  }

  async function sendStorePushNotification(
    storeId: string,
    rawInput: unknown
  ): Promise<PushSendSummary> {
    if (!rawInput || typeof rawInput !== 'object') {
      throw new HttpError(400, 'INVALID_PUSH_PAYLOAD', 'Payload de notificação inválido.');
    }
    const obj = rawInput as Record<string, unknown>;
    const audience = obj.audience === 'customer' ? 'customer' : 'merchant';
    const eventType = typeof obj.eventType === 'string' ? obj.eventType.trim() : '';
    const title = typeof obj.title === 'string' ? obj.title.trim().slice(0, 120) : '';
    const body = typeof obj.body === 'string' ? obj.body.trim().slice(0, 260) : '';
    const orderId = typeof obj.orderId === 'string' ? obj.orderId.trim().slice(0, 120) : undefined;
    const storeSlug =
      typeof obj.storeSlug === 'string' ? obj.storeSlug.trim().slice(0, 100) : undefined;
    const url = sanitizeSafeRelativeUrl(typeof obj.url === 'string' ? obj.url : undefined);
    const tag = typeof obj.tag === 'string' ? obj.tag.trim().slice(0, 80) : eventType;

    if (!title || !body) {
      throw new HttpError(400, 'INVALID_PUSH_PAYLOAD', 'Título e mensagem são obrigatórios.');
    }

    if (audience === 'merchant' && !VALID_MERCHANT_EVENTS.has(eventType)) {
      throw new HttpError(400, 'INVALID_EVENT_TYPE', 'Tipo de evento de notificação inválido.');
    }
    if (audience === 'customer') {
      if (!VALID_CUSTOMER_EVENTS.has(eventType)) {
        throw new HttpError(400, 'INVALID_EVENT_TYPE', 'Tipo de evento de cliente inválido.');
      }
      if (!orderId) {
        throw new HttpError(
          400,
          'ORDER_REFERENCE_REQUIRED',
          'Notificações para clientes exigem orderId vinculado à loja.'
        );
      }
    }

    if (!env.isWebPushConfigured && !options.pushDispatcher) {
      return { sent: 0, failed: 0, deactivated: 0, skippedByConfig: true };
    }

    const db = resolveDb();
    let rows: Array<Record<string, unknown>> = [];

    if (audience === 'merchant') {
      const prefCol = MERCHANT_EVENT_TO_COLUMN[eventType as MerchantPushEventType];
      // prefCol vem de mapa fixo validado (sem interpolação de entrada do usuário)
      const result = await db.query<Record<string, unknown>>(
        `SELECT s.id, s.endpoint, s.p256dh, s.auth_secret
         FROM public.push_subscriptions s
         LEFT JOIN public.push_notification_preferences p
           ON p.store_id = s.store_id AND p.user_id = s.user_id
         WHERE s.store_id = $1
           AND s.audience = 'merchant'
           AND s.is_active = TRUE
           AND COALESCE(p.${prefCol}, TRUE) = TRUE`,
        [storeId]
      );
      rows = result.rows;
    } else {
      const result = await db.query<Record<string, unknown>>(
        `SELECT id, endpoint, p256dh, auth_secret
         FROM public.push_subscriptions
         WHERE store_id = $1
           AND audience = 'customer'
           AND order_reference = $2
           AND is_active = TRUE`,
        [storeId, orderId]
      );
      rows = result.rows;
    }

    const payloadString = JSON.stringify({
      title,
      body,
      url,
      tag,
      eventType,
      storeSlug: storeSlug || null,
      orderId: orderId || null,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
    });

    let sent = 0;
    let failed = 0;
    let deactivated = 0;

    for (const row of rows) {
      const subId = String(row.id);
      try {
        await dispatchWebPush(
          {
            endpoint: String(row.endpoint),
            keys: {
              p256dh: String(row.p256dh),
              auth: String(row.auth_secret),
            },
          },
          payloadString
        );
        sent += 1;
        await db.query(
          `UPDATE public.push_subscriptions
           SET last_sent_at = NOW(), failure_count = 0, last_error = NULL, updated_at = NOW()
           WHERE id = $1`,
          [subId]
        );
      } catch (err: unknown) {
        failed += 1;
        const statusCode =
          typeof err === 'object' && err !== null && 'statusCode' in err
            ? Number((err as { statusCode?: unknown }).statusCode)
            : 0;
        const errMessage = (err instanceof Error ? err.message : String(err)).slice(0, 240);

        // 404 ou 410 indica inscrição expirada/revogada no navegador -> desativa imediatamente
        if (statusCode === 404 || statusCode === 410) {
          deactivated += 1;
          await db.query(
            `UPDATE public.push_subscriptions
             SET is_active = FALSE, failure_count = failure_count + 1, last_error = $2, updated_at = NOW()
             WHERE id = $1`,
            [subId, errMessage]
          );
        } else {
          await db.query(
            `UPDATE public.push_subscriptions
             SET failure_count = failure_count + 1,
                 is_active = CASE WHEN failure_count + 1 >= 5 THEN FALSE ELSE is_active END,
                 last_error = $2,
                 updated_at = NOW()
             WHERE id = $1`,
            [subId, errMessage]
          );
        }
      }
    }

    return { sent, failed, deactivated };
  }

  return {
    getPublicVapidConfig,
    listMerchantSubscriptions,
    upsertMerchantSubscription,
    deleteMerchantSubscription,
    getMerchantPreferences,
    updateMerchantPreferences,
    registerCustomerOrderSubscription,
    unregisterCustomerOrderSubscription,
    sendStorePushNotification,
  };
}

export type PushNotificationService = ReturnType<typeof createPushNotificationService>;
