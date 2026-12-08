import crypto from 'node:crypto';
import type {
  QrCodeMode,
  QrCodeType,
  QrDesignConfig,
  QrPayloadConfig,
  StoreQrCodeRecord,
} from '../../packages/shared-types/qrcode.ts';
import type { AuthAccessContext, StoreMemberRole } from '../../packages/shared-types/saas.ts';
import {
  getQrRoleCapabilities,
  QR_CASHIER_ALLOWED_TYPES,
  sanitizeSvgMarkup,
} from '../../src/lib/qrcodes/qrContentBuilders.ts';
import { getServerEnv, type ServerEnvConfig } from '../config/env.ts';
import { requirePostgresPool } from '../db/postgres.ts';
import { withAuthenticatedRlsScope } from '../db/rlsContext.ts';
import { HttpError } from '../middleware/errorHandler.ts';
import type { SqlQueryable } from './authService.ts';

export interface QrCodeServiceOptions {
  env?: ServerEnvConfig;
  db?: SqlQueryable;
}

export interface PublicResolvedQrRecord {
  shortCode: string;
  targetUrl: string;
  name: string;
  qrType: QrCodeType;
  storeName: string;
  storeSlug: string;
}

const VALID_QR_TYPES = new Set<QrCodeType>([
  'site',
  'product',
  'category',
  'pix',
  'instagram',
  'whatsapp',
  'coupon',
  'tracking',
  'review',
  'contact',
]);

const VALID_QR_MODES = new Set<QrCodeMode>(['static', 'dynamic']);

const SHORT_CODE_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

function generateShortCode(length = 8): string {
  const bytes = crypto.randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += SHORT_CODE_ALPHABET[bytes[i] % SHORT_CODE_ALPHABET.length];
  }
  return out;
}

export function isSafeHttpUrl(rawUrl: string): boolean {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//') && !/^\/\s*javascript:/i.test(trimmed);
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function assertSafeLogoUrl(rawLogoUrl: unknown): void {
  if (typeof rawLogoUrl !== 'string' || !rawLogoUrl.trim()) return;
  const trimmed = rawLogoUrl.trim();
  if (/^(javascript|vbscript):/i.test(trimmed)) {
    throw new HttpError(400, 'INVALID_QR_LOGO', 'URL de logo não permitida.');
  }
  if (trimmed.startsWith('data:image/svg+xml')) {
    const commaIdx = trimmed.indexOf(',');
    if (commaIdx === -1) {
      throw new HttpError(400, 'INVALID_QR_LOGO', 'Logo SVG inválida.');
    }
    const header = trimmed.slice(0, commaIdx).toLowerCase();
    const body = trimmed.slice(commaIdx + 1);
    const decoded = header.includes(';base64')
      ? Buffer.from(body, 'base64').toString('utf8')
      : decodeURIComponent(body);
    const check = sanitizeSvgMarkup(decoded);
    if (!check.ok) {
      throw new HttpError(400, 'UNSAFE_QR_LOGO_SVG', check.error || 'Logo SVG bloqueada por segurança.');
    }
    return;
  }
  if (trimmed.startsWith('data:image/png;') || trimmed.startsWith('data:image/jpeg;') || trimmed.startsWith('data:image/webp;')) {
    if (trimmed.length > 3_200_000) {
      throw new HttpError(400, 'QR_LOGO_TOO_LARGE', 'A logo enviada excede o limite máximo de 2 MB.');
    }
    return;
  }
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://') || trimmed.startsWith('/')) {
    return;
  }
  throw new HttpError(400, 'INVALID_QR_LOGO', 'Formato de logo não permitido.');
}

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

function validateQrMutationPayload(
  rawBody: unknown,
  isPartial = false
): {
  name?: string;
  qrType?: QrCodeType;
  mode?: QrCodeMode;
  isActive?: boolean;
  targetUrl?: string | null;
  encodedContent?: string;
  payloadConfig?: QrPayloadConfig;
  designConfig?: QrDesignConfig;
  resourceType?: string | null;
  resourceId?: string | null;
  resourceLabel?: string | null;
  campaignTag?: string | null;
} {
  if (!rawBody || typeof rawBody !== 'object') {
    throw new HttpError(400, 'INVALID_QR_PAYLOAD', 'Corpo da requisição de QR Code inválido.');
  }
  const body = rawBody as Record<string, unknown>;
  const result: ReturnType<typeof validateQrMutationPayload> = {};

  if (!isPartial || body.name !== undefined) {
    const name = sanitizeText(body.name, 120);
    if (!name) {
      throw new HttpError(400, 'INVALID_QR_NAME', 'Informe um nome para identificar o QR Code.');
    }
    result.name = name;
  }

  if (!isPartial || body.qrType !== undefined) {
    const qrType = String(body.qrType || '') as QrCodeType;
    if (!VALID_QR_TYPES.has(qrType)) {
      throw new HttpError(400, 'INVALID_QR_TYPE', 'Tipo de QR Code inválido.');
    }
    result.qrType = qrType;
  }

  if (!isPartial || body.mode !== undefined) {
    const mode = (body.mode ? String(body.mode) : 'static') as QrCodeMode;
    if (!VALID_QR_MODES.has(mode)) {
      throw new HttpError(400, 'INVALID_QR_MODE', 'Modo de QR Code inválido (static ou dynamic).');
    }
    result.mode = mode;
  }

  if (body.isActive !== undefined) {
    result.isActive = Boolean(body.isActive);
  }

  if (body.targetUrl !== undefined) {
    const target = sanitizeText(body.targetUrl, 2000);
    if (target) {
      if (!isSafeHttpUrl(target)) {
        throw new HttpError(
          400,
          'UNSAFE_QR_TARGET_URL',
          'URL de destino inválida ou com protocolo não permitido. Utilize apenas links http:// ou https://.'
        );
      }
      result.targetUrl = target;
    } else {
      result.targetUrl = null;
    }
  }

  if (!isPartial || body.encodedContent !== undefined) {
    const encodedContent = sanitizeText(body.encodedContent, 2500);
    if (!encodedContent) {
      throw new HttpError(400, 'EMPTY_QR_CONTENT', 'O conteúdo do QR Code não pode ficar vazio.');
    }
    if (/^(javascript|vbscript|data:text\/html)/i.test(encodedContent)) {
      throw new HttpError(400, 'UNSAFE_QR_CONTENT', 'Conteúdo não permitido por segurança.');
    }
    result.encodedContent = encodedContent;
  }

  if (body.payloadConfig !== undefined) {
    if (!body.payloadConfig || typeof body.payloadConfig !== 'object' || Array.isArray(body.payloadConfig)) {
      throw new HttpError(400, 'INVALID_QR_PAYLOAD_CONFIG', 'Configuração de conteúdo do QR Code inválida.');
    }
    result.payloadConfig = body.payloadConfig as QrPayloadConfig;
  } else if (!isPartial) {
    result.payloadConfig = {};
  }

  if (body.designConfig !== undefined) {
    if (!body.designConfig || typeof body.designConfig !== 'object' || Array.isArray(body.designConfig)) {
      throw new HttpError(400, 'INVALID_QR_DESIGN_CONFIG', 'Configuração visual do QR Code inválida.');
    }
    const design = body.designConfig as Record<string, unknown>;
    assertSafeLogoUrl(design.logoUrl);
    result.designConfig = design as unknown as QrDesignConfig;
  } else if (!isPartial) {
    result.designConfig = {} as QrDesignConfig;
  }

  if (body.resourceType !== undefined) {
    result.resourceType = sanitizeText(body.resourceType, 64) || null;
  }
  if (body.resourceId !== undefined) {
    result.resourceId = sanitizeText(body.resourceId, 128) || null;
  }
  if (body.resourceLabel !== undefined) {
    result.resourceLabel = sanitizeText(body.resourceLabel, 160) || null;
  }
  if (body.campaignTag !== undefined) {
    result.campaignTag = sanitizeText(body.campaignTag, 80) || null;
  }

  // QR dinâmico exige targetUrl seguro para redirecionamento
  if (result.mode === 'dynamic' && !isPartial && !result.targetUrl) {
    throw new HttpError(
      400,
      'DYNAMIC_QR_REQUIRES_URL',
      'QR Codes dinâmicos exigem uma URL de destino válida (http:// ou https://).'
    );
  }

  return result;
}

function mapQrRow(row: Record<string, unknown>): StoreQrCodeRecord {
  return {
    id: String(row.id),
    storeId: String(row.store_id),
    shortCode: row.short_code ? String(row.short_code) : null,
    name: String(row.name),
    qrType: String(row.qr_type) as QrCodeType,
    mode: String(row.mode) as QrCodeMode,
    isActive: Boolean(row.is_active),
    targetUrl: row.target_url ? String(row.target_url) : null,
    encodedContent: String(row.encoded_content),
    payloadConfig: (row.payload_config && typeof row.payload_config === 'object'
      ? row.payload_config
      : {}) as QrPayloadConfig,
    designConfig: (row.design_config && typeof row.design_config === 'object'
      ? row.design_config
      : {}) as QrDesignConfig,
    resourceType: row.resource_type ? String(row.resource_type) : null,
    resourceId: row.resource_id ? String(row.resource_id) : null,
    resourceLabel: row.resource_label ? String(row.resource_label) : null,
    campaignTag: row.campaign_tag ? String(row.campaign_tag) : null,
    scanCount: Number(row.scan_count ?? 0),
    downloadCount: Number(row.download_count ?? 0),
    createdBy: row.created_by ? String(row.created_by) : null,
    createdByName: row.created_by_name ? String(row.created_by_name) : null,
    updatedBy: row.updated_by ? String(row.updated_by) : null,
    updatedByName: row.updated_by_name ? String(row.updated_by_name) : null,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
  };
}

export function createQrCodeService(options: QrCodeServiceOptions = {}) {
  const env = options.env ?? getServerEnv();
  const getDb = (): SqlQueryable => options.db ?? requirePostgresPool(env);

  function assertCapability(
    actor: AuthAccessContext,
    storeRole: StoreMemberRole | null,
    action: 'view' | 'create' | 'edit' | 'duplicate' | 'download' | 'delete',
    qrType?: QrCodeType
  ) {
    const caps = getQrRoleCapabilities(actor.platformRole, storeRole, false);
    const allowedMap = {
      view: caps.canView,
      create: caps.canCreate,
      edit: caps.canEdit,
      duplicate: caps.canDuplicate,
      download: caps.canDownload,
      delete: caps.canDelete,
    };
    if (!allowedMap[action]) {
      throw new HttpError(
        403,
        'QR_FORBIDDEN',
        'Seu perfil não possui permissão para executar esta ação em QR Codes da Loja.'
      );
    }
    if (qrType && caps.allowedReadTypes !== 'all' && !caps.allowedReadTypes.includes(qrType)) {
      throw new HttpError(
        403,
        'QR_TYPE_FORBIDDEN',
        'Seu perfil possui acesso apenas aos QR Codes de PIX, Produto e Rastreio.'
      );
    }
    return caps;
  }

  async function listStoreQrCodes(
    actor: AuthAccessContext,
    storeId: string,
    storeRole: StoreMemberRole | null,
    filters?: { search?: string; qrType?: string; mode?: string }
  ): Promise<StoreQrCodeRecord[]> {
    const caps = assertCapability(actor, storeRole, 'view');
    const db = getDb();

    return withAuthenticatedRlsScope({ actorUserId: actor.user.id, db, env }, async (client) => {
      const conditions: string[] = ['store_id = $1'];
      const params: unknown[] = [storeId];

      if (caps.allowedReadTypes !== 'all') {
        params.push(QR_CASHIER_ALLOWED_TYPES);
        conditions.push(`qr_type = ANY($${params.length}::text[])`);
      }

      if (filters?.qrType && VALID_QR_TYPES.has(filters.qrType as QrCodeType)) {
        if (
          caps.allowedReadTypes !== 'all' &&
          !caps.allowedReadTypes.includes(filters.qrType as QrCodeType)
        ) {
          return [];
        }
        params.push(filters.qrType);
        conditions.push(`qr_type = $${params.length}`);
      }

      if (filters?.mode && VALID_QR_MODES.has(filters.mode as QrCodeMode)) {
        params.push(filters.mode);
        conditions.push(`mode = $${params.length}`);
      }

      if (filters?.search && filters.search.trim()) {
        params.push(`%${filters.search.trim()}%`);
        conditions.push(
          `(name ILIKE $${params.length} OR COALESCE(resource_label, '') ILIKE $${params.length} OR COALESCE(campaign_tag, '') ILIKE $${params.length})`
        );
      }

      const res = await client.query<Record<string, unknown>>(
        `SELECT *
           FROM public.store_qr_codes
          WHERE ${conditions.join(' AND ')}
          ORDER BY updated_at DESC, created_at DESC
          LIMIT 250`,
        params
      );

      return res.rows.map(mapQrRow);
    });
  }

  async function createStoreQrCode(
    actor: AuthAccessContext,
    storeId: string,
    storeRole: StoreMemberRole | null,
    rawBody: unknown
  ): Promise<StoreQrCodeRecord> {
    assertCapability(actor, storeRole, 'create');
    const input = validateQrMutationPayload(rawBody, false);
    const db = getDb();
    const actorName = actor.user.fullName || actor.user.email || 'Usuário';
    const shortCode = input.mode === 'dynamic' ? generateShortCode(8) : null;

    return withAuthenticatedRlsScope({ actorUserId: actor.user.id, db, env }, async (client) => {
      const res = await client.query<Record<string, unknown>>(
        `INSERT INTO public.store_qr_codes (
           store_id,
           short_code,
           name,
           qr_type,
           mode,
           is_active,
           target_url,
           encoded_content,
           payload_config,
           design_config,
           resource_type,
           resource_id,
           resource_label,
           campaign_tag,
           created_by,
           created_by_name,
           updated_by,
           updated_by_name
         ) VALUES (
           $1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10::jsonb,
           $11, $12, $13, $14, $15, $16, $15, $16
         )
         RETURNING *`,
        [
          storeId,
          shortCode,
          input.name,
          input.qrType,
          input.mode ?? 'static',
          input.isActive ?? true,
          input.targetUrl ?? null,
          input.encodedContent,
          JSON.stringify(input.payloadConfig ?? {}),
          JSON.stringify(input.designConfig ?? {}),
          input.resourceType ?? null,
          input.resourceId ?? null,
          input.resourceLabel ?? null,
          input.campaignTag ?? null,
          actor.user.id,
          actorName,
        ]
      );

      return mapQrRow(res.rows[0]);
    });
  }

  async function updateStoreQrCode(
    actor: AuthAccessContext,
    storeId: string,
    storeRole: StoreMemberRole | null,
    qrId: string,
    rawBody: unknown
  ): Promise<StoreQrCodeRecord> {
    assertCapability(actor, storeRole, 'edit');
    const input = validateQrMutationPayload(rawBody, true);
    const db = getDb();
    const actorName = actor.user.fullName || actor.user.email || 'Usuário';

    return withAuthenticatedRlsScope({ actorUserId: actor.user.id, db, env }, async (client) => {
      const existingRes = await client.query<Record<string, unknown>>(
        `SELECT * FROM public.store_qr_codes WHERE id = $1 AND store_id = $2 LIMIT 1`,
        [qrId, storeId]
      );
      if (existingRes.rows.length === 0) {
        throw new HttpError(404, 'QR_NOT_FOUND', 'QR Code não encontrado nesta loja.');
      }
      const existing = mapQrRow(existingRes.rows[0]);

      const nextMode = input.mode ?? existing.mode;
      const nextTargetUrl = input.targetUrl !== undefined ? input.targetUrl : existing.targetUrl;
      const nextShortCode =
        nextMode === 'dynamic' ? existing.shortCode || generateShortCode(8) : existing.shortCode;

      if (nextMode === 'dynamic' && (!nextTargetUrl || !isSafeHttpUrl(nextTargetUrl))) {
        throw new HttpError(
          400,
          'DYNAMIC_QR_REQUIRES_URL',
          'QR Codes dinâmicos exigem uma URL de destino válida (http:// ou https://).'
        );
      }

      const res = await client.query<Record<string, unknown>>(
        `UPDATE public.store_qr_codes
            SET short_code = $3,
                name = $4,
                qr_type = $5,
                mode = $6,
                is_active = $7,
                target_url = $8,
                encoded_content = $9,
                payload_config = $10::jsonb,
                design_config = $11::jsonb,
                resource_type = $12,
                resource_id = $13,
                resource_label = $14,
                campaign_tag = $15,
                updated_by = $16,
                updated_by_name = $17,
                updated_at = NOW()
          WHERE id = $1 AND store_id = $2
          RETURNING *`,
        [
          qrId,
          storeId,
          nextShortCode,
          input.name ?? existing.name,
          input.qrType ?? existing.qrType,
          nextMode,
          input.isActive !== undefined ? input.isActive : existing.isActive,
          nextTargetUrl,
          input.encodedContent ?? existing.encodedContent,
          JSON.stringify(input.payloadConfig ?? existing.payloadConfig),
          JSON.stringify(input.designConfig ?? existing.designConfig),
          input.resourceType !== undefined ? input.resourceType : existing.resourceType,
          input.resourceId !== undefined ? input.resourceId : existing.resourceId,
          input.resourceLabel !== undefined ? input.resourceLabel : existing.resourceLabel,
          input.campaignTag !== undefined ? input.campaignTag : existing.campaignTag,
          actor.user.id,
          actorName,
        ]
      );

      return mapQrRow(res.rows[0]);
    });
  }

  async function duplicateStoreQrCode(
    actor: AuthAccessContext,
    storeId: string,
    storeRole: StoreMemberRole | null,
    qrId: string
  ): Promise<StoreQrCodeRecord> {
    assertCapability(actor, storeRole, 'duplicate');
    const db = getDb();
    const actorName = actor.user.fullName || actor.user.email || 'Usuário';

    return withAuthenticatedRlsScope({ actorUserId: actor.user.id, db, env }, async (client) => {
      const existingRes = await client.query<Record<string, unknown>>(
        `SELECT * FROM public.store_qr_codes WHERE id = $1 AND store_id = $2 LIMIT 1`,
        [qrId, storeId]
      );
      if (existingRes.rows.length === 0) {
        throw new HttpError(404, 'QR_NOT_FOUND', 'QR Code original não encontrado nesta loja.');
      }
      const source = mapQrRow(existingRes.rows[0]);
      const copyName = `${source.name} (Cópia)`.slice(0, 120);
      const nextShortCode = source.mode === 'dynamic' ? generateShortCode(8) : null;

      const res = await client.query<Record<string, unknown>>(
        `INSERT INTO public.store_qr_codes (
           store_id,
           short_code,
           name,
           qr_type,
           mode,
           is_active,
           target_url,
           encoded_content,
           payload_config,
           design_config,
           resource_type,
           resource_id,
           resource_label,
           campaign_tag,
           created_by,
           created_by_name,
           updated_by,
           updated_by_name
         ) VALUES (
           $1, $2, $3, $4, $5, TRUE, $6, $7, $8::jsonb, $9::jsonb,
           $10, $11, $12, $13, $14, $15, $14, $15
         )
         RETURNING *`,
        [
          storeId,
          nextShortCode,
          copyName,
          source.qrType,
          source.mode,
          source.targetUrl,
          source.encodedContent,
          JSON.stringify(source.payloadConfig),
          JSON.stringify(source.designConfig),
          source.resourceType,
          source.resourceId,
          source.resourceLabel,
          source.campaignTag,
          actor.user.id,
          actorName,
        ]
      );

      return mapQrRow(res.rows[0]);
    });
  }

  async function deleteStoreQrCode(
    actor: AuthAccessContext,
    storeId: string,
    storeRole: StoreMemberRole | null,
    qrId: string
  ): Promise<{ deleted: true; id: string }> {
    assertCapability(actor, storeRole, 'delete');
    const db = getDb();

    return withAuthenticatedRlsScope({ actorUserId: actor.user.id, db, env }, async (client) => {
      const res = await client.query<{ id: string }>(
        `DELETE FROM public.store_qr_codes
          WHERE id = $1 AND store_id = $2
          RETURNING id`,
        [qrId, storeId]
      );
      if (res.rows.length === 0) {
        throw new HttpError(404, 'QR_NOT_FOUND', 'QR Code não encontrado para exclusão.');
      }
      return { deleted: true, id: String(res.rows[0].id) };
    });
  }

  async function incrementDownloadCount(
    actor: AuthAccessContext,
    storeId: string,
    storeRole: StoreMemberRole | null,
    qrId: string
  ): Promise<{ id: string; downloadCount: number }> {
    const caps = assertCapability(actor, storeRole, 'download');
    const db = getDb();

    // Verifica existência e escopo de leitura do usuário sob RLS (incluindo restrição de cashier)
    const visible = await withAuthenticatedRlsScope(
      { actorUserId: actor.user.id, db, env },
      async (client) => {
        const checkRes = await client.query<{ id: string; qr_type: string; download_count: number }>(
          `SELECT id, qr_type, download_count
             FROM public.store_qr_codes
            WHERE id = $1 AND store_id = $2
            LIMIT 1`,
          [qrId, storeId]
        );
        return checkRes.rows[0] ?? null;
      }
    );

    if (!visible) {
      throw new HttpError(404, 'QR_NOT_FOUND', 'QR Code não encontrado ou sem permissão de acesso.');
    }

    if (
      caps.allowedReadTypes !== 'all' &&
      !caps.allowedReadTypes.includes(visible.qr_type as QrCodeType)
    ) {
      throw new HttpError(
        403,
        'QR_TYPE_FORBIDDEN',
        'Seu perfil possui acesso apenas aos QR Codes de PIX, Produto e Rastreio.'
      );
    }

    // Incremento seguro do contador (atendentes e caixas podem baixar sem precisar de UPDATE geral)
    const updateRes = await db.query<{ id: string; download_count: number }>(
      `UPDATE public.store_qr_codes
          SET download_count = download_count + 1
        WHERE id = $1 AND store_id = $2
        RETURNING id, download_count`,
      [qrId, storeId]
    );

    const row = updateRes.rows[0];
    return {
      id: String(row?.id ?? qrId),
      downloadCount: Number(row?.download_count ?? visible.download_count + 1),
    };
  }

  async function resolvePublicDynamicQr(shortCode: string): Promise<PublicResolvedQrRecord> {
    const cleanCode = sanitizeText(shortCode, 32).toLowerCase();
    if (!/^[a-z0-9_-]{4,32}$/.test(cleanCode)) {
      throw new HttpError(404, 'QR_SHORT_CODE_NOT_FOUND', 'QR Code não encontrado.');
    }

    const db = getDb();
    const res = await db.query<{
      id: string;
      short_code: string;
      name: string;
      qr_type: string;
      is_active: boolean;
      target_url: string | null;
      store_name: string;
      store_slug: string;
      store_status: string;
    }>(
      `SELECT q.id,
              q.short_code,
              q.name,
              q.qr_type,
              q.is_active,
              q.target_url,
              s.name AS store_name,
              s.slug AS store_slug,
              s.status AS store_status
         FROM public.store_qr_codes q
         JOIN public.stores s ON s.id = q.store_id
        WHERE LOWER(q.short_code) = $1
          AND q.mode = 'dynamic'
        LIMIT 1`,
      [cleanCode]
    );

    if (res.rows.length === 0) {
      throw new HttpError(404, 'QR_SHORT_CODE_NOT_FOUND', 'QR Code não encontrado.');
    }

    const row = res.rows[0];
    if (!row.is_active || !['active', 'trial'].includes(String(row.store_status))) {
      throw new HttpError(
        410,
        'QR_CODE_INACTIVE',
        'Este QR Code foi pausado ou a loja está temporariamente indisponível.'
      );
    }

    const targetUrl = (row.target_url || '').trim();
    if (!targetUrl || !isSafeHttpUrl(targetUrl)) {
      throw new HttpError(
        410,
        'QR_INVALID_DESTINATION',
        'O destino configurado para este QR Code não está disponível.'
      );
    }

    await db.query(
      `UPDATE public.store_qr_codes
          SET scan_count = scan_count + 1
        WHERE id = $1`,
      [row.id]
    );

    return {
      shortCode: String(row.short_code),
      targetUrl,
      name: String(row.name),
      qrType: String(row.qr_type) as QrCodeType,
      storeName: String(row.store_name),
      storeSlug: String(row.store_slug),
    };
  }

  return {
    listStoreQrCodes,
    createStoreQrCode,
    updateStoreQrCode,
    duplicateStoreQrCode,
    deleteStoreQrCode,
    incrementDownloadCount,
    resolvePublicDynamicQr,
  };
}

export type QrCodeService = ReturnType<typeof createQrCodeService>;
