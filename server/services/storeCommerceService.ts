import type { Pool, PoolClient } from 'pg';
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
} from '../../packages/shared-types/domain.ts';
import type { AuthAccessContext } from '../../packages/shared-types/saas.ts';
import { getServerEnv, type ServerEnvConfig } from '../config/env.ts';
import { requirePostgresPool } from '../db/postgres.ts';
import { withAuthenticatedRlsScope } from '../db/rlsContext.ts';
import { HttpError } from '../middleware/errorHandler.ts';
import type { SqlQueryable } from './authService.ts';
import type { OrderRealtimeHub } from './orderRealtimeHub.ts';
import type { PushNotificationService } from './pushNotificationService.ts';
import type { StoreBrandingService } from './storeBrandingService.ts';

export interface StoreCommerceServiceOptions {
  env?: ServerEnvConfig;
  db?: SqlQueryable;
  storeBrandingService: StoreBrandingService;
  realtimeHub?: OrderRealtimeHub;
  pushNotificationService?: PushNotificationService;
}

export interface PublicCommerceBundle {
  storeId: string;
  categories: Category[];
  products: Product[];
  coupons: Coupon[];
  reviews: Review[];
  settings: Partial<StoreSettings> | null;
}

export interface AdminCommerceBundle extends PublicCommerceBundle {
  orders: Order[];
  customerPoints: CustomerPoints[];
  crmProfiles: CustomerCrmProfile[];
}

const VALID_ORDER_STATUSES = new Set<string>([
  'Novo',
  'Em Preparação',
  'Saiu para Entrega',
  'Concluído',
  'Cancelado',
]);

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function cleanString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function safeNumber(value: unknown, fallback = 0): number {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

function normalizePhoneKey(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length >= 12 && digits.startsWith('55')) {
    return digits.slice(2);
  }
  return digits;
}

function mapCategoryRow(row: Record<string, unknown>): Category {
  return {
    id: String(row.id),
    store_id: String(row.store_id),
    name: String(row.name),
    order_index: safeNumber(row.order_index, 0),
    active: Boolean(row.active),
  };
}

function mapProductRow(row: Record<string, unknown>): Product {
  const payload = asRecord(row.payload);
  return {
    ...(payload as Partial<Product>),
    id: String(row.id),
    store_id: String(row.store_id),
    category: String(row.category_name || payload.category || 'Geral'),
    name: String(row.name),
    description: String(row.description ?? ''),
    price: safeNumber(row.price, 0),
    promotionPrice:
      row.promotion_price !== null && row.promotion_price !== undefined
        ? safeNumber(row.promotion_price)
        : undefined,
    imageUrl: String(row.image_url ?? ''),
    active: Boolean(row.active),
    inStock: row.in_stock !== false,
    onOffer: Boolean(row.on_offer),
    isUpsellFeatured: Boolean(row.is_upsell_featured),
    ref: row.ref ? String(row.ref) : undefined,
    modifiers: Array.isArray(payload.modifiers) ? (payload.modifiers as Product['modifiers']) : [],
  };
}

function mapCouponRow(row: Record<string, unknown>): Coupon {
  const payload = asRecord(row.payload);
  const rawExpires = String(row.expires_at ?? '');
  const [fallbackDate = '', fallbackTime = ''] = rawExpires.split(' ');
  return {
    id: String(row.id),
    store_id: String(row.store_id),
    name: String(payload.name ?? row.code ?? ''),
    description: String(payload.description ?? ''),
    code: String(row.code),
    discountType: row.discount_type === 'fixed' ? 'fixed' : 'percentage',
    discountValue: safeNumber(row.discount_value, 0),
    maxDiscountValue:
      row.max_discount_value !== null && row.max_discount_value !== undefined
        ? safeNumber(row.max_discount_value)
        : undefined,
    quantity: Math.max(0, Math.round(safeNumber(row.quantity, 0))),
    usedCount: Math.max(0, Math.round(safeNumber(row.used_count, 0))),
    validUntilDate: String(payload.validUntilDate ?? fallbackDate),
    validUntilTime: String(payload.validUntilTime ?? fallbackTime),
    active: Boolean(row.active),
  };
}

export function mapOrderRow(row: Record<string, unknown>): Order {
  const payload = asRecord(row.payload);
  return {
    ...(payload as Partial<Order>),
    id: String(row.id),
    store_id: String(row.store_id),
    customerName: String(row.customer_name),
    customerPhone: row.customer_phone ? String(row.customer_phone) : undefined,
    method: row.method === 'pickup' ? 'pickup' : 'delivery',
    status: (VALID_ORDER_STATUSES.has(String(row.status))
      ? String(row.status)
      : 'Novo') as OrderStatus,
    paymentMethod: String(row.payment_method || 'A combinar'),
    paymentStatus: row.payment_status === 'paid' ? 'paid' : 'pending',
    totalValue: safeNumber(row.total_value, 0),
    deliveryFee: safeNumber(row.delivery_fee, 0),
    discount: safeNumber(row.discount, 0),
    finalValue: safeNumber(row.final_value, 0),
    couponCode: row.coupon_code ? String(row.coupon_code) : undefined,
    scheduledFor: row.scheduled_for ? String(row.scheduled_for) : undefined,
    estimatedDeliveryText: row.estimated_delivery_text
      ? String(row.estimated_delivery_text)
      : undefined,
    deliveryDistanceKm:
      row.delivery_distance_km !== null && row.delivery_distance_km !== undefined
        ? safeNumber(row.delivery_distance_km)
        : undefined,
    items: Array.isArray(payload.items) ? (payload.items as Order['items']) : [],
    createdAt: row.created_at
      ? new Date(String(row.created_at)).toISOString()
      : new Date().toISOString(),
  };
}

function mapReviewRow(row: Record<string, unknown>): Review {
  return {
    id: String(row.id),
    store_id: String(row.store_id),
    productId: String(row.product_id),
    productName: row.product_name ? String(row.product_name) : undefined,
    orderId: row.order_id ? String(row.order_id) : undefined,
    customerName: String(row.customer_name),
    rating: Math.min(5, Math.max(1, Math.round(safeNumber(row.rating, 5)))),
    comment: row.comment ? String(row.comment) : undefined,
    createdAt: row.created_at
      ? new Date(String(row.created_at)).toISOString()
      : new Date().toISOString(),
  };
}

function mapPointsRow(row: Record<string, unknown>): CustomerPoints {
  return {
    store_id: String(row.store_id),
    phone: String(row.phone),
    name: row.customer_name ? String(row.customer_name) : undefined,
    points: Math.max(0, Math.round(safeNumber(row.points, 0))),
    totalSpent: safeNumber(row.total_spent, 0),
    ordersCount: Math.max(0, Math.round(safeNumber(row.orders_count, 0))),
  };
}

function mapCrmRow(row: Record<string, unknown>): CustomerCrmProfile {
  return {
    phoneKey: String(row.phone_key),
    name: row.name ? String(row.name) : undefined,
    displayPhone: row.display_phone ? String(row.display_phone) : undefined,
    notes: String(row.notes ?? ''),
    tags: Array.isArray(row.tags) ? (row.tags as string[]) : [],
    lastContactedAt: row.last_contacted_at
      ? new Date(String(row.last_contacted_at)).toISOString()
      : undefined,
    updatedAt: row.updated_at
      ? new Date(String(row.updated_at)).toISOString()
      : new Date().toISOString(),
  };
}

function isRelationMissingError(error: unknown): boolean {
  const err = error as { code?: string };
  return err?.code === '42P01';
}

export function createStoreCommerceService(options: StoreCommerceServiceOptions) {
  const getEnv = () => options.env ?? getServerEnv();
  const getDb = (): SqlQueryable =>
    options.db ?? (requirePostgresPool(getEnv()) as Pool | PoolClient);

  const resolvePublicStoreId = async (): Promise<{ storeId: string; storeSlug: string; storeName: string }> => {
    const resolved = await options.storeBrandingService.resolveCurrentPublicStore();
    return {
      storeId: resolved.identity.storeId,
      storeSlug: resolved.identity.slug,
      storeName: resolved.identity.commercialName || resolved.identity.storeName,
    };
  };

  // =========================================================================
  // VITRINE PÚBLICA (Catálogo, Pedidos, Rastreio e Avaliações)
  // =========================================================================

  const getPublicStoreCommerce = async (): Promise<PublicCommerceBundle> => {
    const { storeId } = await resolvePublicStoreId();
    const db = getDb();

    try {
      const [catRes, prodRes, couponRes, revRes, cfgRes] = await Promise.all([
        db.query<Record<string, unknown>>(
          `SELECT id, store_id, name, order_index, active
           FROM public.store_categories
           WHERE store_id = $1
           ORDER BY order_index ASC, name ASC`,
          [storeId]
        ),
        db.query<Record<string, unknown>>(
          `SELECT id, store_id, category_name, name, description, price, promotion_price,
                  image_url, active, in_stock, on_offer, is_upsell_featured, ref, payload
           FROM public.store_products
           WHERE store_id = $1
           ORDER BY created_at ASC, name ASC`,
          [storeId]
        ),
        db.query<Record<string, unknown>>(
          `SELECT id, store_id, code, discount_type, discount_value, max_discount_value,
                  quantity, used_count, expires_at, active, payload
           FROM public.store_coupons
           WHERE store_id = $1 AND active = TRUE
           ORDER BY created_at DESC`,
          [storeId]
        ),
        db.query<Record<string, unknown>>(
          `SELECT id, store_id, product_id, product_name, order_id, customer_name, rating, comment, created_at
           FROM public.store_reviews
           WHERE store_id = $1
           ORDER BY created_at DESC
           LIMIT 200`,
          [storeId]
        ),
        db.query<{ settings_json: Partial<StoreSettings> }>(
          `SELECT settings_json
           FROM public.store_commerce_config
           WHERE store_id = $1
           LIMIT 1`,
          [storeId]
        ),
      ]);

      return {
        storeId,
        categories: catRes.rows.map(mapCategoryRow),
        products: prodRes.rows.map(mapProductRow),
        coupons: couponRes.rows.map(mapCouponRow),
        reviews: revRes.rows.map(mapReviewRow),
        settings: cfgRes.rows[0]?.settings_json ?? null,
      };
    } catch (error) {
      if (isRelationMissingError(error)) {
        throw new HttpError(
          503,
          'COMMERCE_SCHEMA_PENDING',
          'As tabelas comerciais (migration 0015) ainda não foram aplicadas ao banco.'
        );
      }
      throw error;
    }
  };

  const createPublicOrder = async (rawBody: unknown): Promise<Order> => {
    const body = asRecord(rawBody);
    const { storeId, storeSlug, storeName } = await resolvePublicStoreId();

    const customerName = cleanString(body.customerName, 160);
    if (customerName.length < 2) {
      throw new HttpError(400, 'INVALID_CUSTOMER_NAME', 'Informe o nome completo do cliente.');
    }

    const items = Array.isArray(body.items) ? body.items : [];
    if (items.length === 0 || items.length > 100) {
      throw new HttpError(400, 'INVALID_ORDER_ITEMS', 'O pedido deve conter entre 1 e 100 itens.');
    }

    const method = body.method === 'pickup' ? 'pickup' : 'delivery';
    const orderId =
      cleanString(body.id, 48).replace(/[^a-zA-Z0-9_-]/g, '') ||
      `PED-${Math.floor(100000 + Math.random() * 900000)}`;
    const customerPhone = cleanString(body.customerPhone, 32) || null;
    const paymentMethod = cleanString(body.paymentMethod, 64) || 'A combinar';
    const totalValue = Math.max(0, Number(safeNumber(body.totalValue, 0).toFixed(2)));
    const deliveryFee = method === 'pickup' ? 0 : Math.max(0, Number(safeNumber(body.deliveryFee, 0).toFixed(2)));
    const discount = Math.min(totalValue, Math.max(0, Number(safeNumber(body.discount, 0).toFixed(2))));
    const finalValue = Math.max(0, Number((totalValue + deliveryFee - discount).toFixed(2)));
    const couponCode = cleanString(body.couponCode, 64) || null;
    const scheduledFor = cleanString(body.scheduledFor, 80) || null;
    const estimatedDeliveryText = cleanString(body.estimatedDeliveryText, 80) || null;
    const deliveryDistanceKm =
      typeof body.deliveryDistanceKm === 'number' && Number.isFinite(body.deliveryDistanceKm)
        ? Math.min(500, Math.max(0, Number(body.deliveryDistanceKm.toFixed(2))))
        : null;

    const rawDetails = asRecord(body.deliveryDetails);
    const sanitizedDeliveryDetails =
      method === 'delivery' && Object.keys(rawDetails).length > 0
        ? {
            street: cleanString(rawDetails.street, 160) || undefined,
            number: cleanString(rawDetails.number, 24) || undefined,
            complement: cleanString(rawDetails.complement, 100) || undefined,
            neighborhood: cleanString(rawDetails.neighborhood, 100) || undefined,
            city: cleanString(rawDetails.city, 100) || undefined,
            state: cleanString(rawDetails.state, 4) || undefined,
            zipCode: cleanString(rawDetails.zipCode, 16) || undefined,
            landmark: cleanString(rawDetails.landmark, 160) || undefined,
          }
        : undefined;

    const rawLoc = asRecord(body.deliveryLocation);
    const rawLat = Number(rawLoc.lat);
    const rawLng = Number(rawLoc.lng);
    const sanitizedDeliveryLocation =
      method === 'delivery' &&
      Number.isFinite(rawLat) &&
      Number.isFinite(rawLng) &&
      Math.abs(rawLat) <= 90 &&
      Math.abs(rawLng) <= 180
        ? {
            lat: Number(rawLat.toFixed(6)),
            lng: Number(rawLng.toFixed(6)),
            accuracy:
              typeof rawLoc.accuracy === 'number' && Number.isFinite(rawLoc.accuracy)
                ? Math.max(0, Math.round(rawLoc.accuracy))
                : undefined,
            source: rawLoc.source === 'gps' ? 'gps' : 'manual',
            capturedAt: cleanString(rawLoc.capturedAt, 40) || new Date().toISOString(),
          }
        : undefined;

    const payloadToPersist: Record<string, unknown> = {
      items,
      storeSlug: cleanString(body.storeSlug, 80) || storeSlug,
      storeName: cleanString(body.storeName, 120) || storeName,
      storeWhatsapp: cleanString(body.storeWhatsapp, 32) || undefined,
      storeLogoUrl: cleanString(body.storeLogoUrl, 500) || undefined,
      storePrimaryColor: cleanString(body.storePrimaryColor, 24) || undefined,
      address: cleanString(body.address, 400) || undefined,
      deliveryDetails: sanitizedDeliveryDetails,
      deliveryLocation: sanitizedDeliveryLocation,
      changeFor: cleanString(body.changeFor, 60) || undefined,
      pointsEarned: Math.max(0, Math.round(safeNumber(body.pointsEarned, 0))),
      pointsRedeemed: Math.max(0, Math.round(safeNumber(body.pointsRedeemed, 0))),
      pointsDiscount: Math.max(0, Number(safeNumber(body.pointsDiscount, 0).toFixed(2))),
    };

    const db = getDb();
    const res = await db.query<Record<string, unknown>>(
      `INSERT INTO public.store_orders (
         id, store_id, customer_name, customer_phone, method, status, payment_method,
         payment_status, total_value, delivery_fee, discount, final_value, coupon_code,
         scheduled_for, estimated_delivery_text, delivery_distance_km, payload
       )
       VALUES ($1, $2, $3, $4, $5, 'Novo', $6, 'pending', $7, $8, $9, $10, $11, $12, $13, $14, $15::jsonb)
       ON CONFLICT (store_id, id) DO UPDATE
       SET updated_at = NOW()
       RETURNING *`,
      [
        orderId,
        storeId,
        customerName,
        customerPhone,
        method,
        paymentMethod,
        totalValue,
        deliveryFee,
        discount,
        finalValue,
        couponCode,
        scheduledFor,
        estimatedDeliveryText,
        deliveryDistanceKm,
        JSON.stringify(payloadToPersist),
      ]
    );

    const savedOrder = mapOrderRow(res.rows[0]);

    // Incrementa uso do cupom (best-effort)
    if (couponCode) {
      await db
        .query(
          `UPDATE public.store_coupons
           SET used_count = used_count + 1, updated_at = NOW()
           WHERE store_id = $1 AND upper(code) = upper($2)`,
          [storeId, couponCode]
        )
        .catch(() => undefined);
    }

    // Atualiza pontos de fidelidade do cliente (best-effort)
    if (customerPhone) {
      const cleanPhone = normalizePhoneKey(customerPhone);
      if (cleanPhone.length >= 8) {
        const earned = Math.max(0, Math.round(safeNumber(body.pointsEarned, 0)));
        const redeemed = Math.max(0, Math.round(safeNumber(body.pointsRedeemed, 0)));
        await db
          .query(
            `INSERT INTO public.store_customer_points (
               store_id, phone, customer_name, points, total_spent, orders_count
             )
             VALUES ($1, $2, $3, GREATEST(0, $4 - $5), $6, 1)
             ON CONFLICT (store_id, phone) DO UPDATE
             SET customer_name = COALESCE(EXCLUDED.customer_name, public.store_customer_points.customer_name),
                 points = GREATEST(0, public.store_customer_points.points + $4 - $5),
                 total_spent = public.store_customer_points.total_spent + $6,
                 orders_count = public.store_customer_points.orders_count + 1,
                 updated_at = NOW()`,
            [storeId, cleanPhone, customerName, earned, redeemed, finalValue]
          )
          .catch(() => undefined);
      }
    }

    // Publica evento em tempo real via SSE hub
    options.realtimeHub?.publish({
      type: 'order:created',
      storeId,
      order: savedOrder,
      timestamp: new Date().toISOString(),
    });

    // Dispara notificação Push para o lojista (assíncrono, não bloqueia o checkout)
    if (options.pushNotificationService) {
      const valueStr = finalValue.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
      void options.pushNotificationService
        .sendStorePushNotification(storeId, {
          audience: 'merchant',
          eventType: 'new_order',
          title: `Novo pedido #${savedOrder.id}`,
          body: `${customerName} · ${valueStr}${scheduledFor ? ` · Agendado: ${scheduledFor}` : ''}`,
          url: '/admin/orders',
          orderId: savedOrder.id,
          storeSlug,
        })
        .catch(() => undefined);
    }

    return savedOrder;
  };

  const getPublicOrderByCode = async (orderCode: string): Promise<Order | null> => {
    const cleanCode = cleanString(orderCode, 64);
    if (!cleanCode) return null;
    const { storeId } = await resolvePublicStoreId();
    const db = getDb();

    const res = await db.query<Record<string, unknown>>(
      `SELECT *
       FROM public.store_orders
       WHERE store_id = $1 AND id = $2
       LIMIT 1`,
      [storeId, cleanCode]
    );

    return res.rows[0] ? mapOrderRow(res.rows[0]) : null;
  };

  const createPublicReview = async (rawBody: unknown): Promise<Review> => {
    const body = asRecord(rawBody);
    const { storeId } = await resolvePublicStoreId();
    const productId = cleanString(body.productId, 80);
    const customerName = cleanString(body.customerName, 120);
    const rating = Math.min(5, Math.max(1, Math.round(safeNumber(body.rating, 5))));

    if (!productId || !customerName) {
      throw new HttpError(400, 'INVALID_REVIEW', 'Produto e nome do cliente são obrigatórios.');
    }

    const reviewId =
      cleanString(body.id, 64).replace(/[^a-zA-Z0-9_-]/g, '') || `rev_${Date.now()}`;
    const db = getDb();
    const res = await db.query<Record<string, unknown>>(
      `INSERT INTO public.store_reviews (
         id, store_id, product_id, product_name, order_id, customer_name, rating, comment
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        reviewId,
        storeId,
        productId,
        cleanString(body.productName, 160) || null,
        cleanString(body.orderId, 64) || null,
        customerName,
        rating,
        cleanString(body.comment, 1000) || null,
      ]
    );

    return mapReviewRow(res.rows[0]);
  };

  // =========================================================================
  // PAINEL ADMIN (Autenticado sob RLS real do PostgreSQL)
  // =========================================================================

  const getAdminCommerceState = async (
    actor: AuthAccessContext,
    storeId: string
  ): Promise<AdminCommerceBundle> => {
    return withAuthenticatedRlsScope(
      { actorUserId: actor.user.id, db: getDb(), env: getEnv() },
      async (scopedDb) => {
        const [catRes, prodRes, couponRes, orderRes, revRes, pointsRes, crmRes, cfgRes] =
          await Promise.all([
            scopedDb.query<Record<string, unknown>>(
              `SELECT * FROM public.store_categories WHERE store_id = $1 ORDER BY order_index ASC, name ASC`,
              [storeId]
            ),
            scopedDb.query<Record<string, unknown>>(
              `SELECT * FROM public.store_products WHERE store_id = $1 ORDER BY created_at ASC, name ASC`,
              [storeId]
            ),
            scopedDb.query<Record<string, unknown>>(
              `SELECT * FROM public.store_coupons WHERE store_id = $1 ORDER BY created_at DESC`,
              [storeId]
            ),
            scopedDb.query<Record<string, unknown>>(
              `SELECT * FROM public.store_orders WHERE store_id = $1 ORDER BY created_at DESC LIMIT 500`,
              [storeId]
            ),
            scopedDb.query<Record<string, unknown>>(
              `SELECT * FROM public.store_reviews WHERE store_id = $1 ORDER BY created_at DESC LIMIT 300`,
              [storeId]
            ),
            scopedDb.query<Record<string, unknown>>(
              `SELECT * FROM public.store_customer_points WHERE store_id = $1 ORDER BY updated_at DESC`,
              [storeId]
            ),
            scopedDb.query<Record<string, unknown>>(
              `SELECT * FROM public.store_crm_profiles WHERE store_id = $1 ORDER BY updated_at DESC`,
              [storeId]
            ),
            scopedDb.query<{ settings_json: Partial<StoreSettings> }>(
              `SELECT settings_json FROM public.store_commerce_config WHERE store_id = $1 LIMIT 1`,
              [storeId]
            ),
          ]);

        return {
          storeId,
          categories: catRes.rows.map(mapCategoryRow),
          products: prodRes.rows.map(mapProductRow),
          coupons: couponRes.rows.map(mapCouponRow),
          orders: orderRes.rows.map(mapOrderRow),
          reviews: revRes.rows.map(mapReviewRow),
          customerPoints: pointsRes.rows.map(mapPointsRow),
          crmProfiles: crmRes.rows.map(mapCrmRow),
          settings: cfgRes.rows[0]?.settings_json ?? null,
        };
      }
    );
  };

  const upsertCategory = async (
    actor: AuthAccessContext,
    storeId: string,
    categoryId: string,
    rawBody: unknown
  ): Promise<Category> => {
    const body = asRecord(rawBody);
    const id = cleanString(categoryId || body.id, 80);
    const name = cleanString(body.name, 120);
    if (!id || !name) {
      throw new HttpError(400, 'INVALID_CATEGORY', 'ID e nome da categoria são obrigatórios.');
    }

    const saved = await withAuthenticatedRlsScope(
      { actorUserId: actor.user.id, db: getDb(), env: getEnv() },
      async (scopedDb) => {
        const res = await scopedDb.query<Record<string, unknown>>(
          `INSERT INTO public.store_categories (id, store_id, name, order_index, active)
           VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT (store_id, id) DO UPDATE
           SET name = EXCLUDED.name,
               order_index = EXCLUDED.order_index,
               active = EXCLUDED.active,
               updated_at = NOW()
           RETURNING *`,
          [id, storeId, name, Math.round(safeNumber(body.order_index, 0)), body.active !== false]
        );
        return mapCategoryRow(res.rows[0]);
      }
    );

    options.realtimeHub?.publish({
      type: 'catalog:updated',
      storeId,
      timestamp: new Date().toISOString(),
    });
    return saved;
  };

  const deleteCategory = async (
    actor: AuthAccessContext,
    storeId: string,
    categoryId: string
  ): Promise<{ deleted: boolean }> => {
    await withAuthenticatedRlsScope(
      { actorUserId: actor.user.id, db: getDb(), env: getEnv() },
      async (scopedDb) => {
        await scopedDb.query(
          `DELETE FROM public.store_categories WHERE store_id = $1 AND id = $2`,
          [storeId, cleanString(categoryId, 80)]
        );
      }
    );
    options.realtimeHub?.publish({
      type: 'catalog:updated',
      storeId,
      timestamp: new Date().toISOString(),
    });
    return { deleted: true };
  };

  const upsertProduct = async (
    actor: AuthAccessContext,
    storeId: string,
    productId: string,
    rawBody: unknown
  ): Promise<Product> => {
    const body = asRecord(rawBody);
    const id = cleanString(productId || body.id, 80);
    const name = cleanString(body.name, 180);
    if (!id || !name) {
      throw new HttpError(400, 'INVALID_PRODUCT', 'ID e nome do produto são obrigatórios.');
    }

    const price = Math.max(0, Number(safeNumber(body.price, 0).toFixed(2)));
    const promotionPrice =
      body.promotionPrice !== undefined && body.promotionPrice !== null && body.promotionPrice !== ''
        ? Math.max(0, Number(safeNumber(body.promotionPrice, 0).toFixed(2)))
        : null;

    const extraPayload: Record<string, unknown> = {
      modifiers: Array.isArray(body.modifiers) ? body.modifiers : [],
      upsellProductIds: Array.isArray(body.upsellProductIds) ? body.upsellProductIds : undefined,
      galleryImages: Array.isArray(body.galleryImages) ? body.galleryImages : undefined,
      sku: cleanString(body.sku, 64) || undefined,
      stockQuantity:
        typeof body.stockQuantity === 'number' && Number.isFinite(body.stockQuantity)
          ? body.stockQuantity
          : undefined,
    };

    const saved = await withAuthenticatedRlsScope(
      { actorUserId: actor.user.id, db: getDb(), env: getEnv() },
      async (scopedDb) => {
        const res = await scopedDb.query<Record<string, unknown>>(
          `INSERT INTO public.store_products (
             id, store_id, category_name, name, description, price, promotion_price,
             image_url, active, in_stock, on_offer, is_upsell_featured, ref, payload
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14::jsonb)
           ON CONFLICT (store_id, id) DO UPDATE
           SET category_name = EXCLUDED.category_name,
               name = EXCLUDED.name,
               description = EXCLUDED.description,
               price = EXCLUDED.price,
               promotion_price = EXCLUDED.promotion_price,
               image_url = EXCLUDED.image_url,
               active = EXCLUDED.active,
               in_stock = EXCLUDED.in_stock,
               on_offer = EXCLUDED.on_offer,
               is_upsell_featured = EXCLUDED.is_upsell_featured,
               ref = EXCLUDED.ref,
               payload = EXCLUDED.payload,
               updated_at = NOW()
           RETURNING *`,
          [
            id,
            storeId,
            cleanString(body.category, 120) || 'Geral',
            name,
            cleanString(body.description, 2000),
            price,
            promotionPrice,
            cleanString(body.imageUrl, 2000),
            body.active !== false,
            body.inStock !== false,
            Boolean(body.onOffer),
            Boolean(body.isUpsellFeatured),
            cleanString(body.ref, 64) || null,
            JSON.stringify(extraPayload),
          ]
        );
        return mapProductRow(res.rows[0]);
      }
    );

    options.realtimeHub?.publish({
      type: 'catalog:updated',
      storeId,
      timestamp: new Date().toISOString(),
    });
    return saved;
  };

  const deleteProduct = async (
    actor: AuthAccessContext,
    storeId: string,
    productId: string
  ): Promise<{ deleted: boolean }> => {
    await withAuthenticatedRlsScope(
      { actorUserId: actor.user.id, db: getDb(), env: getEnv() },
      async (scopedDb) => {
        await scopedDb.query(
          `DELETE FROM public.store_products WHERE store_id = $1 AND id = $2`,
          [storeId, cleanString(productId, 80)]
        );
      }
    );
    options.realtimeHub?.publish({
      type: 'catalog:updated',
      storeId,
      timestamp: new Date().toISOString(),
    });
    return { deleted: true };
  };

  const replaceCatalog = async (
    actor: AuthAccessContext,
    storeId: string,
    rawBody: unknown
  ): Promise<{ categoriesCount: number; productsCount: number }> => {
    const body = asRecord(rawBody);
    const categories = Array.isArray(body.categories) ? body.categories : [];
    const products = Array.isArray(body.products) ? body.products : [];

    await withAuthenticatedRlsScope(
      { actorUserId: actor.user.id, db: getDb(), env: getEnv() },
      async (scopedDb) => {
        await scopedDb.query(`DELETE FROM public.store_products WHERE store_id = $1`, [storeId]);
        await scopedDb.query(`DELETE FROM public.store_categories WHERE store_id = $1`, [storeId]);

        for (let i = 0; i < categories.length; i += 1) {
          const cat = asRecord(categories[i]);
          const id = cleanString(cat.id, 80) || `cat_${i + 1}`;
          const name = cleanString(cat.name, 120) || `Categoria ${i + 1}`;
          await scopedDb.query(
            `INSERT INTO public.store_categories (id, store_id, name, order_index, active)
             VALUES ($1, $2, $3, $4, $5)
             ON CONFLICT (store_id, id) DO UPDATE
             SET name = EXCLUDED.name, order_index = EXCLUDED.order_index, active = EXCLUDED.active`,
            [id, storeId, name, Math.round(safeNumber(cat.order_index, i + 1)), cat.active !== false]
          );
        }

        for (let i = 0; i < products.length; i += 1) {
          const prod = asRecord(products[i]);
          const id = cleanString(prod.id, 80) || `prod_${i + 1}`;
          const name = cleanString(prod.name, 180) || `Produto ${i + 1}`;
          const price = Math.max(0, Number(safeNumber(prod.price, 0).toFixed(2)));
          const promo =
            prod.promotionPrice !== undefined && prod.promotionPrice !== null && prod.promotionPrice !== ''
              ? Math.max(0, Number(safeNumber(prod.promotionPrice, 0).toFixed(2)))
              : null;
          await scopedDb.query(
            `INSERT INTO public.store_products (
               id, store_id, category_name, name, description, price, promotion_price,
               image_url, active, in_stock, on_offer, is_upsell_featured, ref, payload
             )
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14::jsonb)
             ON CONFLICT (store_id, id) DO UPDATE
             SET category_name = EXCLUDED.category_name, name = EXCLUDED.name,
                 description = EXCLUDED.description, price = EXCLUDED.price,
                 promotion_price = EXCLUDED.promotion_price, image_url = EXCLUDED.image_url,
                 active = EXCLUDED.active, in_stock = EXCLUDED.in_stock,
                 on_offer = EXCLUDED.on_offer, payload = EXCLUDED.payload`,
            [
              id,
              storeId,
              cleanString(prod.category, 120) || 'Geral',
              name,
              cleanString(prod.description, 2000),
              price,
              promo,
              cleanString(prod.imageUrl, 2000),
              prod.active !== false,
              prod.inStock !== false,
              Boolean(prod.onOffer),
              Boolean(prod.isUpsellFeatured),
              cleanString(prod.ref, 64) || null,
              JSON.stringify({
                modifiers: Array.isArray(prod.modifiers) ? prod.modifiers : [],
              }),
            ]
          );
        }
      }
    );

    options.realtimeHub?.publish({
      type: 'catalog:updated',
      storeId,
      timestamp: new Date().toISOString(),
    });

    return { categoriesCount: categories.length, productsCount: products.length };
  };

  const upsertCoupon = async (
    actor: AuthAccessContext,
    storeId: string,
    couponId: string,
    rawBody: unknown
  ): Promise<Coupon> => {
    const body = asRecord(rawBody);
    const id = cleanString(couponId || body.id, 80);
    const code = cleanString(body.code, 64).toUpperCase();
    if (!id || !code) {
      throw new HttpError(400, 'INVALID_COUPON', 'ID e código do cupom são obrigatórios.');
    }

    return withAuthenticatedRlsScope(
      { actorUserId: actor.user.id, db: getDb(), env: getEnv() },
      async (scopedDb) => {
        const res = await scopedDb.query<Record<string, unknown>>(
          `INSERT INTO public.store_coupons (
             id, store_id, code, discount_type, discount_value, max_discount_value,
             quantity, used_count, expires_at, active, payload
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb)
           ON CONFLICT (store_id, id) DO UPDATE
           SET code = EXCLUDED.code,
               discount_type = EXCLUDED.discount_type,
               discount_value = EXCLUDED.discount_value,
               max_discount_value = EXCLUDED.max_discount_value,
               quantity = EXCLUDED.quantity,
               used_count = EXCLUDED.used_count,
               expires_at = EXCLUDED.expires_at,
               active = EXCLUDED.active,
               payload = EXCLUDED.payload,
               updated_at = NOW()
           RETURNING *`,
            [
              id,
              storeId,
              code,
              body.discountType === 'fixed' ? 'fixed' : 'percentage',
              Math.max(0, Number(safeNumber(body.discountValue, 0).toFixed(2))),
              body.maxDiscountValue !== undefined && body.maxDiscountValue !== null
                ? Math.max(0, Number(safeNumber(body.maxDiscountValue, 0).toFixed(2)))
                : null,
              Math.max(0, Math.round(safeNumber(body.quantity, 0))),
              Math.max(0, Math.round(safeNumber(body.usedCount, 0))),
              [cleanString(body.validUntilDate, 20), cleanString(body.validUntilTime, 10)]
                .filter(Boolean)
                .join(' '),
              body.active !== false,
              JSON.stringify({
                name: cleanString(body.name, 120),
                description: cleanString(body.description, 300),
                validUntilDate: cleanString(body.validUntilDate, 20),
                validUntilTime: cleanString(body.validUntilTime, 10),
              }),
            ]
        );
        return mapCouponRow(res.rows[0]);
      }
    );
  };

  const deleteCoupon = async (
    actor: AuthAccessContext,
    storeId: string,
    couponId: string
  ): Promise<{ deleted: boolean }> => {
    await withAuthenticatedRlsScope(
      { actorUserId: actor.user.id, db: getDb(), env: getEnv() },
      async (scopedDb) => {
        await scopedDb.query(
          `DELETE FROM public.store_coupons WHERE store_id = $1 AND id = $2`,
          [storeId, cleanString(couponId, 80)]
        );
      }
    );
    return { deleted: true };
  };

  const updateOrderStatus = async (
    actor: AuthAccessContext,
    storeId: string,
    orderId: string,
    rawStatus: unknown,
    storeSlug?: string
  ): Promise<Order> => {
    const nextStatus = cleanString(rawStatus, 40);
    if (!VALID_ORDER_STATUSES.has(nextStatus)) {
      throw new HttpError(400, 'INVALID_ORDER_STATUS', 'Status de pedido inválido.');
    }

    const updated = await withAuthenticatedRlsScope(
      { actorUserId: actor.user.id, db: getDb(), env: getEnv() },
      async (scopedDb) => {
        const res = await scopedDb.query<Record<string, unknown>>(
          `UPDATE public.store_orders
           SET status = $3, updated_at = NOW()
           WHERE store_id = $1 AND id = $2
           RETURNING *`,
          [storeId, cleanString(orderId, 64), nextStatus]
        );
        if (!res.rows[0]) {
          throw new HttpError(404, 'ORDER_NOT_FOUND', 'Pedido não encontrado.');
        }
        return mapOrderRow(res.rows[0]);
      }
    );

    options.realtimeHub?.publish({
      type: 'order:updated',
      storeId,
      order: updated,
      timestamp: new Date().toISOString(),
    });

    if (options.pushNotificationService) {
      const eventType =
        nextStatus === 'Em Preparação'
          ? 'order_confirmed'
          : nextStatus === 'Saiu para Entrega'
            ? 'order_out_for_delivery'
            : nextStatus === 'Concluído'
              ? 'order_completed'
              : 'order_update';

      void options.pushNotificationService
        .sendStorePushNotification(storeId, {
          audience: 'customer',
          eventType,
          title: `Pedido #${updated.id}: ${nextStatus}`,
          body: `O status do seu pedido foi atualizado para ${nextStatus}.`,
          url: `/pedido/${encodeURIComponent(updated.id)}`,
          orderId: updated.id,
          storeSlug,
        })
        .catch(() => undefined);
    }

    return updated;
  };

  const updateOrderPayment = async (
    actor: AuthAccessContext,
    storeId: string,
    orderId: string,
    rawPaymentStatus: unknown
  ): Promise<Order> => {
    const paymentStatus = rawPaymentStatus === 'paid' ? 'paid' : 'pending';
    const updated = await withAuthenticatedRlsScope(
      { actorUserId: actor.user.id, db: getDb(), env: getEnv() },
      async (scopedDb) => {
        const res = await scopedDb.query<Record<string, unknown>>(
          `UPDATE public.store_orders
           SET payment_status = $3, updated_at = NOW()
           WHERE store_id = $1 AND id = $2
           RETURNING *`,
          [storeId, cleanString(orderId, 64), paymentStatus]
        );
        if (!res.rows[0]) {
          throw new HttpError(404, 'ORDER_NOT_FOUND', 'Pedido não encontrado.');
        }
        return mapOrderRow(res.rows[0]);
      }
    );

    options.realtimeHub?.publish({
      type: 'order:updated',
      storeId,
      order: updated,
      timestamp: new Date().toISOString(),
    });

    return updated;
  };

  const clearOrders = async (
    actor: AuthAccessContext,
    storeId: string
  ): Promise<{ cleared: boolean }> => {
    await withAuthenticatedRlsScope(
      { actorUserId: actor.user.id, db: getDb(), env: getEnv() },
      async (scopedDb) => {
        await scopedDb.query(`DELETE FROM public.store_orders WHERE store_id = $1`, [storeId]);
      }
    );
    options.realtimeHub?.publish({
      type: 'orders:cleared',
      storeId,
      timestamp: new Date().toISOString(),
    });
    return { cleared: true };
  };

  const deleteReview = async (
    actor: AuthAccessContext,
    storeId: string,
    reviewId: string
  ): Promise<{ deleted: boolean }> => {
    await withAuthenticatedRlsScope(
      { actorUserId: actor.user.id, db: getDb(), env: getEnv() },
      async (scopedDb) => {
        await scopedDb.query(
          `DELETE FROM public.store_reviews WHERE store_id = $1 AND id = $2`,
          [storeId, cleanString(reviewId, 80)]
        );
      }
    );
    return { deleted: true };
  };

  const adjustCustomerPoints = async (
    actor: AuthAccessContext,
    storeId: string,
    rawBody: unknown
  ): Promise<CustomerPoints> => {
    const body = asRecord(rawBody);
    const phone = normalizePhoneKey(cleanString(body.phone, 32));
    if (phone.length < 6) {
      throw new HttpError(400, 'INVALID_PHONE', 'Telefone inválido para ajuste de pontos.');
    }
    const delta = Math.round(safeNumber(body.delta, 0));
    const name = cleanString(body.name, 140) || null;

    return withAuthenticatedRlsScope(
      { actorUserId: actor.user.id, db: getDb(), env: getEnv() },
      async (scopedDb) => {
        const res = await scopedDb.query<Record<string, unknown>>(
          `INSERT INTO public.store_customer_points (store_id, phone, customer_name, points, total_spent, orders_count)
           VALUES ($1, $2, $3, GREATEST(0, $4), 0, 0)
           ON CONFLICT (store_id, phone) DO UPDATE
           SET customer_name = COALESCE(EXCLUDED.customer_name, public.store_customer_points.customer_name),
               points = GREATEST(0, public.store_customer_points.points + $4),
               updated_at = NOW()
           RETURNING *`,
          [storeId, phone, name, delta]
        );
        return mapPointsRow(res.rows[0]);
      }
    );
  };

  const upsertCrmProfile = async (
    actor: AuthAccessContext,
    storeId: string,
    phoneKeyParam: string,
    rawBody: unknown
  ): Promise<CustomerCrmProfile> => {
    const body = asRecord(rawBody);
    const phoneKey = cleanString(phoneKeyParam || body.phoneKey, 64);
    if (!phoneKey) {
      throw new HttpError(400, 'INVALID_PHONE_KEY', 'Identificador do cliente é obrigatório.');
    }
    const tags = Array.isArray(body.tags)
      ? Array.from(
          new Set(
            body.tags
              .filter((t): t is string => typeof t === 'string')
              .map((t) => t.trim().slice(0, 40))
              .filter(Boolean)
          )
        ).slice(0, 20)
      : [];

    return withAuthenticatedRlsScope(
      { actorUserId: actor.user.id, db: getDb(), env: getEnv() },
      async (scopedDb) => {
        const res = await scopedDb.query<Record<string, unknown>>(
          `INSERT INTO public.store_crm_profiles (
             store_id, phone_key, name, display_phone, notes, tags, last_contacted_at
           )
           VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7)
           ON CONFLICT (store_id, phone_key) DO UPDATE
           SET name = COALESCE(EXCLUDED.name, public.store_crm_profiles.name),
               display_phone = COALESCE(EXCLUDED.display_phone, public.store_crm_profiles.display_phone),
               notes = EXCLUDED.notes,
               tags = EXCLUDED.tags,
               last_contacted_at = COALESCE(EXCLUDED.last_contacted_at, public.store_crm_profiles.last_contacted_at),
               updated_at = NOW()
           RETURNING *`,
          [
            storeId,
            phoneKey,
            cleanString(body.name, 140) || null,
            cleanString(body.displayPhone, 32) || null,
            cleanString(body.notes, 2000),
            JSON.stringify(tags),
            typeof body.lastContactedAt === 'string' && body.lastContactedAt.trim()
              ? body.lastContactedAt
              : null,
          ]
        );
        return mapCrmRow(res.rows[0]);
      }
    );
  };

  const deleteCrmProfile = async (
    actor: AuthAccessContext,
    storeId: string,
    phoneKey: string
  ): Promise<{ deleted: boolean }> => {
    await withAuthenticatedRlsScope(
      { actorUserId: actor.user.id, db: getDb(), env: getEnv() },
      async (scopedDb) => {
        await scopedDb.query(
          `DELETE FROM public.store_crm_profiles WHERE store_id = $1 AND phone_key = $2`,
          [storeId, cleanString(phoneKey, 64)]
        );
      }
    );
    return { deleted: true };
  };

  const saveCommerceSettings = async (
    actor: AuthAccessContext,
    storeId: string,
    rawBody: unknown
  ): Promise<Partial<StoreSettings>> => {
    const body = asRecord(rawBody);
    return withAuthenticatedRlsScope(
      { actorUserId: actor.user.id, db: getDb(), env: getEnv() },
      async (scopedDb) => {
        const res = await scopedDb.query<{ settings_json: Partial<StoreSettings> }>(
          `INSERT INTO public.store_commerce_config (store_id, settings_json)
           VALUES ($1, $2::jsonb)
           ON CONFLICT (store_id) DO UPDATE
           SET settings_json = EXCLUDED.settings_json,
               updated_at = NOW()
           RETURNING settings_json`,
          [storeId, JSON.stringify(body)]
        );
        return res.rows[0]?.settings_json ?? (body as Partial<StoreSettings>);
      }
    );
  };

  return {
    getPublicStoreCommerce,
    createPublicOrder,
    getPublicOrderByCode,
    createPublicReview,
    getAdminCommerceState,
    upsertCategory,
    deleteCategory,
    upsertProduct,
    deleteProduct,
    replaceCatalog,
    upsertCoupon,
    deleteCoupon,
    updateOrderStatus,
    updateOrderPayment,
    clearOrders,
    deleteReview,
    adjustCustomerPoints,
    upsertCrmProfile,
    deleteCrmProfile,
    saveCommerceSettings,
  };
}

export type StoreCommerceService = ReturnType<typeof createStoreCommerceService>;
