import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import type { Pool, PoolClient } from 'pg';
import type {
  AllowedStoreFont,
  AuthAccessContext,
  PublicStoreResolutionMethod,
  PublicStoreResolutionResult,
  StoreAppearanceConfig,
  StoreAssetKind,
  StoreDomainType,
  StoreGeneralConfig,
  StoreSegment,
  StoreVisualIdentity,
  TenantStatus,
  UploadedBrandingAssetResult,
} from '../../packages/shared-types/saas.ts';
import {
  ALLOWED_STORE_FONTS,
  containsUnsafeHtmlOrJs,
  extractSubdomainSlug,
  isAllowedStoreFont,
  isForbiddenVisualKey,
  isSafeHttpUrl,
  isValidHexColor,
  isValidHostname,
  normalizeHostname,
  normalizeSlug,
  validateBrandingImageBytes,
} from '../../packages/validation/index.ts';
import { getServerEnv, type ServerEnvConfig } from '../config/env.ts';
import { requirePostgresPool } from '../db/postgres.ts';
import { withAuthenticatedRlsScope } from '../db/rlsContext.ts';
import { getSupabaseAdminClient } from '../integrations/supabaseAdmin.ts';
import { HttpError } from '../middleware/errorHandler.ts';
import type { SqlQueryable } from './authService.ts';

const STORE_ASSETS_BUCKET = 'store-assets';
const OPERATIONAL_STORE_STATUSES: readonly TenantStatus[] = ['pending_setup', 'trial', 'active'];

const VALID_HEADER_STYLES = ['solid', 'minimal', 'banner'] as const;
const VALID_CARD_RADII = ['sm', 'md', 'lg', 'xl'] as const;
const VALID_BUTTON_RADII = ['sm', 'md', 'lg', 'full'] as const;
const VALID_LAYOUT_TYPES = ['grid', 'list'] as const;
const ALLOWED_APPEARANCE_KEYS = new Set([
  'headerStyle',
  'cardRadius',
  'buttonRadius',
  'layoutType',
  'showCategoryIcons',
  'showStoreDescription',
  'tagline',
]);

const ALLOWED_BRANDING_UPDATE_KEYS = new Set([
  'commercialName',
  'logoUrl',
  'faviconUrl',
  'primaryColor',
  'secondaryColor',
  'accentColor',
  'backgroundColor',
  'textColor',
  'fontFamily',
  'appearance',
]);

const IPV4_REGEX = /^\d{1,3}(?:\.\d{1,3}){3}$/;

export interface BrandingStorageUploadInput {
  bucket: string;
  storagePath: string;
  bytes: Uint8Array;
  mimeType: string;
  accessToken?: string;
}

export type BrandingStorageUploader = (
  input: BrandingStorageUploadInput
) => Promise<{ publicUrl: string }>;

export interface StoreBrandingServiceOptions {
  env?: ServerEnvConfig;
  db?: SqlQueryable;
  storageUploader?: BrandingStorageUploader;
}

interface StoreBrandingRow {
  store_id: string;
  slug: string;
  store_name: string;
  commercial_name: string | null;
  status: TenantStatus;
  segment: StoreSegment | null;
  logo_url: string | null;
  favicon_url: string | null;
  primary_color: string | null;
  secondary_color: string | null;
  accent_color: string | null;
  background_color: string | null;
  text_color: string | null;
  font_family: string | null;
  appearance_config: StoreAppearanceConfig | null;
  general_config: StoreGeneralConfig | null;
  published_builder_config?: import('../../packages/shared-types/builder.ts').StoreBuilderDocument | null;
  updated_at: string;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function assertNoUnsafeHtmlOrJs(value: unknown, path = 'root'): void {
  if (typeof value === 'string') {
    if (containsUnsafeHtmlOrJs(value)) {
      throw new HttpError(
        400,
        'UNSAFE_VISUAL_CONTENT',
        `Conteúdo HTML ou JavaScript não é permitido nas configurações visuais (${path}).`
      );
    }
    return;
  }

  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      assertNoUnsafeHtmlOrJs(value[i], `${path}[${i}]`);
    }
    return;
  }

  if (isPlainObject(value)) {
    for (const [key, nested] of Object.entries(value)) {
      if (isForbiddenVisualKey(key)) {
        throw new HttpError(
          400,
          'UNSAFE_VISUAL_CONTENT',
          `O campo "${key}" não é permitido por segurança nas configurações visuais.`
        );
      }
      assertNoUnsafeHtmlOrJs(nested, `${path}.${key}`);
    }
  }
}

function sanitizeAppearance(raw: StoreAppearanceConfig | null | undefined): StoreVisualIdentity['appearance'] {
  const source = isPlainObject(raw) ? raw : {};
  const headerStyle = VALID_HEADER_STYLES.includes(source.headerStyle as (typeof VALID_HEADER_STYLES)[number])
    ? (source.headerStyle as StoreVisualIdentity['appearance']['headerStyle'])
    : 'solid';
  const cardRadius = VALID_CARD_RADII.includes(source.cardRadius as (typeof VALID_CARD_RADII)[number])
    ? (source.cardRadius as StoreVisualIdentity['appearance']['cardRadius'])
    : 'lg';
  const buttonRadius = VALID_BUTTON_RADII.includes(
    source.buttonRadius as (typeof VALID_BUTTON_RADII)[number]
  )
    ? (source.buttonRadius as StoreVisualIdentity['appearance']['buttonRadius'])
    : 'lg';
  const layoutType = VALID_LAYOUT_TYPES.includes(source.layoutType as (typeof VALID_LAYOUT_TYPES)[number])
    ? (source.layoutType as StoreVisualIdentity['appearance']['layoutType'])
    : 'grid';

  const rawTagline = typeof source.tagline === 'string' ? source.tagline.trim() : '';
  const tagline = rawTagline && !containsUnsafeHtmlOrJs(rawTagline) ? rawTagline.slice(0, 160) : '';

  return {
    headerStyle,
    cardRadius,
    buttonRadius,
    layoutType,
    showCategoryIcons: source.showCategoryIcons !== false,
    showStoreDescription: source.showStoreDescription !== false,
    tagline,
  };
}

function mapRowToVisualIdentity(row: StoreBrandingRow): StoreVisualIdentity {
  const general = isPlainObject(row.general_config) ? row.general_config : {};
  const fontFamily: AllowedStoreFont = isAllowedStoreFont(row.font_family)
    ? row.font_family
    : 'DM Sans';
  const whatsapp =
    typeof general.whatsapp === 'string' && !containsUnsafeHtmlOrJs(general.whatsapp)
      ? general.whatsapp.trim() || null
      : null;
  const description =
    typeof general.description === 'string' && !containsUnsafeHtmlOrJs(general.description)
      ? general.description.trim() || null
      : null;

  return {
    storeId: row.store_id,
    slug: row.slug,
    storeName: row.store_name,
    commercialName: (row.commercial_name || row.store_name).trim(),
    status: row.status,
    segment: row.segment ?? 'outros',
    logoUrl:
      row.logo_url &&
      isSafeHttpUrl(row.logo_url) &&
      !row.logo_url.includes('photo-1594212699903-ec8a3eca50f5') &&
      !row.logo_url.includes('photo-1568901346375-23c9450c58cd')
        ? row.logo_url
        : null,
    faviconUrl: row.favicon_url && isSafeHttpUrl(row.favicon_url) ? row.favicon_url : null,
    primaryColor: row.primary_color && isValidHexColor(row.primary_color) ? row.primary_color : '#F97316',
    secondaryColor:
      row.secondary_color && isValidHexColor(row.secondary_color) ? row.secondary_color : '#1E293B',
    accentColor: row.accent_color && isValidHexColor(row.accent_color) ? row.accent_color : '#10B981',
    backgroundColor:
      row.background_color && isValidHexColor(row.background_color) ? row.background_color : '#FFFFFF',
    textColor: row.text_color && isValidHexColor(row.text_color) ? row.text_color : '#0F172A',
    fontFamily,
    appearance: sanitizeAppearance(row.appearance_config),
    publicContact: {
      whatsapp,
      description,
    },
    updatedAt: row.updated_at,
  };
}

function extractCleanHostname(rawHost: string | undefined | null): string | null {
  if (!rawHost) return null;
  // Em proxies reversos, X-Forwarded-Host pode vir como lista separada por vírgula; usamos o primeiro.
  const firstEntry = rawHost.split(',')[0]?.trim() ?? '';
  if (!firstEntry) return null;
  const withoutProtocol = firstEntry.replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
  const withoutPort = withoutProtocol.split(':')[0] ?? '';
  const normalized = normalizeHostname(withoutPort);
  if (
    !normalized ||
    normalized === 'localhost' ||
    normalized === '127.0.0.1' ||
    normalized.endsWith('.local') ||
    IPV4_REGEX.test(normalized) ||
    !isValidHostname(normalized)
  ) {
    return null;
  }
  return normalized;
}

const SELECT_PUBLIC_STORE_BRANDING_SQL = `
  SELECT s.id AS store_id,
         s.slug,
         s.name AS store_name,
         s.commercial_name,
         s.status,
         s.segment,
         ss.logo_url,
         ss.favicon_url,
         ss.primary_color,
         ss.secondary_color,
         ss.accent_color,
         ss.background_color,
         ss.text_color,
         ss.font_family,
         ss.appearance_config,
         ss.general_config,
         sbc.published_config AS published_builder_config,
         COALESCE(ss.updated_at, s.updated_at)::text AS updated_at
  FROM public.stores s
  LEFT JOIN public.store_settings ss ON ss.store_id = s.id
  LEFT JOIN public.store_builder_configs sbc ON sbc.store_id = s.id
`;

export function createStoreBrandingService(options: StoreBrandingServiceOptions = {}) {
  const getEnv = () => options.env ?? getServerEnv();
  const getDb = (): SqlQueryable =>
    options.db ?? (requirePostgresPool(getEnv()) as Pool | PoolClient);

  const defaultStorageUploader: BrandingStorageUploader = async (input) => {
    const env = getEnv();
    const adminClient = getSupabaseAdminClient(env);

    const storageClient =
      adminClient ??
      (env.supabaseUrl && env.supabaseAnonKey && input.accessToken
        ? createClient(env.supabaseUrl, env.supabaseAnonKey, {
            auth: {
              persistSession: false,
              autoRefreshToken: false,
              detectSessionInUrl: false,
            },
            global: {
              headers: {
                Authorization: `Bearer ${input.accessToken}`,
              },
            },
          })
        : null);

    if (!storageClient) {
      throw new HttpError(
        503,
        'STORAGE_NOT_CONFIGURED',
        'Supabase Storage não está configurado no ambiente do servidor.'
      );
    }

    const { error } = await storageClient.storage
      .from(input.bucket)
      .upload(input.storagePath, Buffer.from(input.bytes), {
        contentType: input.mimeType,
        upsert: true,
        cacheControl: '3600',
      });

    if (error) {
      throw new HttpError(
        502,
        'STORAGE_UPLOAD_FAILED',
        `Não foi possível enviar o arquivo para o Supabase Storage: ${error.message}`
      );
    }

    const { data } = storageClient.storage.from(input.bucket).getPublicUrl(input.storagePath);
    if (!data?.publicUrl || !isSafeHttpUrl(data.publicUrl)) {
      throw new HttpError(
        502,
        'STORAGE_PUBLIC_URL_INVALID',
        'Falha ao obter a URL pública do arquivo enviado.'
      );
    }

    return { publicUrl: data.publicUrl };
  };

  const uploader = options.storageUploader ?? defaultStorageUploader;

  /**
   * Resolve publicamente um estabelecimento por:
   * 1. Slug de rota (/loja/:slug)
   * 2. Domínio próprio ou subdomínio verificado em public.store_domains
   * 3. Subdomínio gerenciado (<slug>.<APP_ROOT_DOMAIN>)
   *
   * Nunca expõe dados sensíveis e bloqueia lojas suspensas/canceladas.
   */
  const resolvePublicStore = async (params: {
    slug?: string;
    hostname?: string;
  }): Promise<PublicStoreResolutionResult> => {
    const db = getDb();
    const env = getEnv();

    let row: StoreBrandingRow | null = null;
    let resolvedBy: PublicStoreResolutionMethod = 'route_slug';
    let resolvedHostname: string | null = null;

    if (params.slug !== undefined && params.slug.trim() !== '') {
      const normalized = normalizeSlug(params.slug);
      if (!normalized || normalized.length < 3 || normalized.length > 63) {
        throw new HttpError(404, 'STORE_NOT_FOUND', 'Estabelecimento não encontrado.');
      }

      const res = await db.query<StoreBrandingRow>(
        `${SELECT_PUBLIC_STORE_BRANDING_SQL}
         WHERE lower(s.slug) = lower($1)
         LIMIT 1`,
        [normalized]
      );
      row = res.rows[0] ?? null;
      resolvedBy = 'route_slug';

      if (!row) {
        throw new HttpError(404, 'STORE_NOT_FOUND', 'Estabelecimento não encontrado.');
      }
    } else {
      const cleanHost = extractCleanHostname(params.hostname);
      if (!cleanHost) {
        throw new HttpError(
          404,
          'DOMAIN_NOT_FOUND',
          'Domínio não reconhecido ou não associado a nenhum estabelecimento.'
        );
      }

      resolvedHostname = cleanHost;

      // 1) Busca em store_domains exclusivamente domínios com verification_status = 'verified'
      const domainRes = await db.query<StoreBrandingRow & { domain_type: StoreDomainType }>(
        `SELECT s.id AS store_id,
                s.slug,
                s.name AS store_name,
                s.commercial_name,
                s.status,
                s.segment,
                ss.logo_url,
                ss.favicon_url,
                ss.primary_color,
                ss.secondary_color,
                ss.accent_color,
                ss.background_color,
                ss.text_color,
                ss.font_family,
                ss.appearance_config,
                ss.general_config,
                sbc.published_config AS published_builder_config,
                COALESCE(ss.updated_at, s.updated_at)::text AS updated_at,
                sd.domain_type
         FROM public.store_domains sd
         INNER JOIN public.stores s ON s.id = sd.store_id
         LEFT JOIN public.store_settings ss ON ss.store_id = s.id
         LEFT JOIN public.store_builder_configs sbc ON sbc.store_id = s.id
         WHERE lower(sd.hostname) = lower($1)
           AND sd.verification_status = 'verified'
         LIMIT 1`,
        [cleanHost]
      );

      if (domainRes.rows[0]) {
        row = domainRes.rows[0];
        resolvedBy = domainRes.rows[0].domain_type === 'subdomain' ? 'subdomain' : 'verified_domain';
      } else {
        // 2) Fallback para subdomínio gerenciado (<slug>.<APP_ROOT_DOMAIN>)
        const subSlug = extractSubdomainSlug(cleanHost, env.appRootDomain);
        if (subSlug) {
          const subRes = await db.query<StoreBrandingRow>(
            `${SELECT_PUBLIC_STORE_BRANDING_SQL}
             WHERE lower(s.slug) = lower($1)
             LIMIT 1`,
            [subSlug]
          );
          if (subRes.rows[0]) {
            row = subRes.rows[0];
            resolvedBy = 'subdomain';
          }
        }
      }

      if (!row) {
        throw new HttpError(
          404,
          'DOMAIN_NOT_FOUND',
          'Nenhum estabelecimento ativo encontrado para este domínio.'
        );
      }
    }

    if (!OPERATIONAL_STORE_STATUSES.includes(row.status)) {
      throw new HttpError(
        404,
        'STORE_INACTIVE',
        'Este estabelecimento não está disponível no momento.'
      );
    }

    return {
      resolvedBy,
      hostname: resolvedHostname,
      identity: mapRowToVisualIdentity(row),
      publishedBuilderConfig: row.published_builder_config ?? null,
    };
  };

  /**
   * Resolve publicamente a loja única configurada neste deploy.
   * Ordem de resolução:
   * 1. STORE_ID (UUID) do ambiente (.env)
   * 2. STORE_SLUG do ambiente (.env)
   * 3. Estabelecimento único existente em public.stores
   *
   * Nunca expõe dados sensíveis e bloqueia loja suspensa/cancelada.
   */
  const resolveCurrentPublicStore = async (): Promise<PublicStoreResolutionResult> => {
    const db = getDb();
    const env = getEnv();
    let row: StoreBrandingRow | null = null;

    if (env.storeId) {
      const res = await db.query<StoreBrandingRow>(
        `${SELECT_PUBLIC_STORE_BRANDING_SQL}
         WHERE s.id = $1
         LIMIT 1`,
        [env.storeId]
      );
      row = res.rows[0] ?? null;
    } else if (env.storeSlug) {
      const res = await db.query<StoreBrandingRow>(
        `${SELECT_PUBLIC_STORE_BRANDING_SQL}
         WHERE lower(s.slug) = lower($1)
         LIMIT 1`,
        [env.storeSlug]
      );
      row = res.rows[0] ?? null;
    } else {
      const res = await db.query<StoreBrandingRow>(
        `${SELECT_PUBLIC_STORE_BRANDING_SQL}
         ORDER BY s.created_at ASC
         LIMIT 1`
      );
      row = res.rows[0] ?? null;
    }

    if (!row) {
      throw new HttpError(
        404,
        'STORE_NOT_FOUND',
        'Nenhuma loja configurada para este ambiente. Execute npm run setup:store.'
      );
    }

    if (!OPERATIONAL_STORE_STATUSES.includes(row.status)) {
      throw new HttpError(
        404,
        'STORE_INACTIVE',
        'Este estabelecimento não está disponível no momento.'
      );
    }

    return {
      resolvedBy: 'single_store',
      hostname: null,
      identity: mapRowToVisualIdentity(row),
      publishedBuilderConfig: row.published_builder_config ?? null,
    };
  };

  /**
   * Carrega a identidade visual completa da loja sob RLS real do PostgreSQL.
   */
  const getStoreBranding = async (
    actor: AuthAccessContext,
    storeId: string
  ): Promise<StoreVisualIdentity> => {
    const row = await withAuthenticatedRlsScope(
      {
        actorUserId: actor.user.id,
        db: getDb(),
        env: getEnv(),
      },
      async (scopedDb) => {
        const res = await scopedDb.query<StoreBrandingRow>(
          `${SELECT_PUBLIC_STORE_BRANDING_SQL}
           WHERE s.id = $1
           LIMIT 1`,
          [storeId]
        );
        return res.rows[0] ?? null;
      }
    );

    if (!row) {
      throw new HttpError(
        403,
        'STORE_ACCESS_DENIED',
        'A política RLS do banco bloqueou o acesso à identidade visual deste estabelecimento.'
      );
    }

    return mapRowToVisualIdentity(row);
  };

  /**
   * Atualiza a identidade visual do estabelecimento com sanitização estrita,
   * bloqueio de HTML/JS arbitrário e persistência sob RLS do PostgreSQL.
   */
  const updateStoreBranding = async (
    actor: AuthAccessContext,
    storeId: string,
    rawBody: unknown
  ): Promise<StoreVisualIdentity> => {
    if (!isPlainObject(rawBody)) {
      throw new HttpError(400, 'INVALID_PAYLOAD', 'Payload de identidade visual inválido.');
    }

    // Bloqueia qualquer campo proibido ou conteúdo HTML/JS em qualquer nível
    assertNoUnsafeHtmlOrJs(rawBody, 'branding');

    for (const key of Object.keys(rawBody)) {
      if (!ALLOWED_BRANDING_UPDATE_KEYS.has(key)) {
        throw new HttpError(
          400,
          'UNSUPPORTED_BRANDING_FIELD',
          `Campo "${key}" não é permitido na personalização visual.`
        );
      }
    }

    let commercialName: string | undefined;
    if (rawBody.commercialName !== undefined) {
      if (typeof rawBody.commercialName !== 'string') {
        throw new HttpError(400, 'INVALID_COMMERCIAL_NAME', 'Nome comercial inválido.');
      }
      const trimmed = rawBody.commercialName.trim();
      if (trimmed.length < 2 || trimmed.length > 140) {
        throw new HttpError(
          400,
          'INVALID_COMMERCIAL_NAME',
          'Nome comercial deve ter entre 2 e 140 caracteres.'
        );
      }
      commercialName = trimmed;
    }

    const validateOptionalUrl = (
      val: unknown,
      fieldName: 'logoUrl' | 'faviconUrl'
    ): string | null | undefined => {
      if (val === undefined) return undefined;
      if (val === null || val === '') return null;
      if (typeof val !== 'string' || !isSafeHttpUrl(val)) {
        throw new HttpError(
          400,
          'INVALID_ASSET_URL',
          `${fieldName} deve ser uma URL HTTP/HTTPS válida.`
        );
      }
      return val.trim();
    };

    const logoUrl = validateOptionalUrl(rawBody.logoUrl, 'logoUrl');
    const faviconUrl = validateOptionalUrl(rawBody.faviconUrl, 'faviconUrl');

    const validateOptionalHex = (val: unknown, label: string): string | undefined => {
      if (val === undefined) return undefined;
      if (typeof val !== 'string' || !isValidHexColor(val)) {
        throw new HttpError(
          400,
          'INVALID_COLOR',
          `${label} deve estar no formato hexadecimal #RRGGBB.`
        );
      }
      return val.trim().toUpperCase();
    };

    const primaryColor = validateOptionalHex(rawBody.primaryColor, 'Cor primária');
    const secondaryColor = validateOptionalHex(rawBody.secondaryColor, 'Cor secundária');
    const accentColor = validateOptionalHex(rawBody.accentColor, 'Cor de destaque');
    const backgroundColor = validateOptionalHex(rawBody.backgroundColor, 'Cor de fundo');
    const textColor = validateOptionalHex(rawBody.textColor, 'Cor dos textos');

    let fontFamily: AllowedStoreFont | undefined;
    if (rawBody.fontFamily !== undefined) {
      if (!isAllowedStoreFont(rawBody.fontFamily)) {
        throw new HttpError(
          400,
          'INVALID_FONT_FAMILY',
          `Tipografia não permitida. Escolha entre: ${ALLOWED_STORE_FONTS.join(', ')}.`
        );
      }
      fontFamily = rawBody.fontFamily;
    }

    let appearancePatch: Partial<StoreVisualIdentity['appearance']> | undefined;
    if (rawBody.appearance !== undefined) {
      if (!isPlainObject(rawBody.appearance)) {
        throw new HttpError(400, 'INVALID_APPEARANCE', 'Configurações visuais inválidas.');
      }
      appearancePatch = {};
      for (const [key, val] of Object.entries(rawBody.appearance)) {
        if (!ALLOWED_APPEARANCE_KEYS.has(key)) {
          throw new HttpError(
            400,
            'UNSUPPORTED_APPEARANCE_FIELD',
            `Configuração visual "${key}" não é permitida.`
          );
        }

        if (key === 'headerStyle') {
          if (!VALID_HEADER_STYLES.includes(val as (typeof VALID_HEADER_STYLES)[number])) {
            throw new HttpError(400, 'INVALID_APPEARANCE', 'Estilo de cabeçalho inválido.');
          }
          appearancePatch.headerStyle = val as StoreVisualIdentity['appearance']['headerStyle'];
        } else if (key === 'cardRadius') {
          if (!VALID_CARD_RADII.includes(val as (typeof VALID_CARD_RADII)[number])) {
            throw new HttpError(400, 'INVALID_APPEARANCE', 'Arredondamento dos cartões inválido.');
          }
          appearancePatch.cardRadius = val as StoreVisualIdentity['appearance']['cardRadius'];
        } else if (key === 'buttonRadius') {
          if (!VALID_BUTTON_RADII.includes(val as (typeof VALID_BUTTON_RADII)[number])) {
            throw new HttpError(400, 'INVALID_APPEARANCE', 'Arredondamento dos botões inválido.');
          }
          appearancePatch.buttonRadius = val as StoreVisualIdentity['appearance']['buttonRadius'];
        } else if (key === 'layoutType') {
          if (!VALID_LAYOUT_TYPES.includes(val as (typeof VALID_LAYOUT_TYPES)[number])) {
            throw new HttpError(400, 'INVALID_APPEARANCE', 'Tipo de layout inválido.');
          }
          appearancePatch.layoutType = val as StoreVisualIdentity['appearance']['layoutType'];
        } else if (key === 'showCategoryIcons') {
          if (typeof val !== 'boolean') {
            throw new HttpError(400, 'INVALID_APPEARANCE', 'showCategoryIcons deve ser booleano.');
          }
          appearancePatch.showCategoryIcons = val;
        } else if (key === 'showStoreDescription') {
          if (typeof val !== 'boolean') {
            throw new HttpError(
              400,
              'INVALID_APPEARANCE',
              'showStoreDescription deve ser booleano.'
            );
          }
          appearancePatch.showStoreDescription = val;
        } else if (key === 'tagline') {
          if (typeof val !== 'string' || val.trim().length > 160) {
            throw new HttpError(
              400,
              'INVALID_APPEARANCE',
              'Subtítulo visual (tagline) deve ter no máximo 160 caracteres.'
            );
          }
          appearancePatch.tagline = val.trim();
        }
      }
    }

    const updatedRow = await withAuthenticatedRlsScope(
      {
        actorUserId: actor.user.id,
        db: getDb(),
        env: getEnv(),
      },
      async (scopedDb) => {
        // Garante existência da linha de settings e carrega appearance atual sob RLS
        const existingRes = await scopedDb.query<{
          id: string;
          appearance_config: StoreAppearanceConfig | null;
        }>(
          `SELECT id, appearance_config
           FROM public.store_settings
           WHERE store_id = $1
           LIMIT 1`,
          [storeId]
        );

        if (!existingRes.rows[0]) {
          await scopedDb.query(
            `INSERT INTO public.store_settings (store_id)
             VALUES ($1)
             ON CONFLICT (store_id) DO NOTHING`,
            [storeId]
          );
        }

        if (commercialName !== undefined) {
          const storeUpdate = await scopedDb.query(
            `UPDATE public.stores
             SET commercial_name = $2,
                 updated_at = NOW()
             WHERE id = $1
             RETURNING id`,
            [storeId, commercialName]
          );
          if (!storeUpdate.rows[0]) {
            throw new HttpError(
              403,
              'STORE_ACCESS_DENIED',
              'Sem permissão RLS para alterar o nome comercial deste estabelecimento.'
            );
          }
        }

        const setClauses: string[] = [];
        const values: unknown[] = [storeId];

        const pushField = (column: string, val: unknown) => {
          values.push(val);
          setClauses.push(`${column} = $${values.length}`);
        };

        if (logoUrl !== undefined) pushField('logo_url', logoUrl);
        if (faviconUrl !== undefined) pushField('favicon_url', faviconUrl);
        if (primaryColor !== undefined) pushField('primary_color', primaryColor);
        if (secondaryColor !== undefined) pushField('secondary_color', secondaryColor);
        if (accentColor !== undefined) pushField('accent_color', accentColor);
        if (backgroundColor !== undefined) pushField('background_color', backgroundColor);
        if (textColor !== undefined) pushField('text_color', textColor);
        if (fontFamily !== undefined) pushField('font_family', fontFamily);

        if (appearancePatch !== undefined) {
          const mergedAppearance = {
            ...sanitizeAppearance(existingRes.rows[0]?.appearance_config),
            ...appearancePatch,
          };
          values.push(JSON.stringify(mergedAppearance));
          setClauses.push(`appearance_config = $${values.length}::jsonb`);
        }

        if (setClauses.length > 0) {
          let settingsUpdate;
          try {
            settingsUpdate = await scopedDb.query(
              `UPDATE public.store_settings
               SET ${setClauses.join(', ')},
                   updated_at = NOW()
               WHERE store_id = $1
               RETURNING id`,
              values
            );
          } catch (err) {
            const pgErr = err as { code?: string; constraint?: string; message?: string };
            if (
              pgErr?.code === '23514' &&
              (pgErr.constraint === 'chk_store_settings_font_family_allowed' ||
                /font_family/i.test(pgErr.message || ''))
            ) {
              throw new HttpError(
                400,
                'FONT_MIGRATION_PENDING',
                'A fonte selecionada ainda não está liberada no banco. Execute as migrations pendentes (npm run db:migrate) ou escolha outra fonte.'
              );
            }
            throw err;
          }
          if (!settingsUpdate.rows[0]) {
            throw new HttpError(
              403,
              'STORE_ACCESS_DENIED',
              'A política RLS impediu a atualização visual deste estabelecimento.'
            );
          }
        }

        const refreshed = await scopedDb.query<StoreBrandingRow>(
          `${SELECT_PUBLIC_STORE_BRANDING_SQL}
           WHERE s.id = $1
           LIMIT 1`,
          [storeId]
        );
        return refreshed.rows[0] ?? null;
      }
    );

    if (!updatedRow) {
      throw new HttpError(404, 'STORE_NOT_FOUND', 'Estabelecimento não encontrado.');
    }

    return mapRowToVisualIdentity(updatedRow);
  };

  /**
   * Valida formato, magic bytes e tamanho, faz upload isolado no bucket store-assets
   * sob o prefixo stores/<store_id>/branding/ e salva a URL na tabela store_settings sob RLS.
   */
  const uploadStoreBrandingAsset = async (
    actor: AuthAccessContext,
    storeId: string,
    accessToken: string | undefined,
    rawBody: unknown
  ): Promise<{ asset: UploadedBrandingAssetResult; identity: StoreVisualIdentity }> => {
    if (!isPlainObject(rawBody)) {
      throw new HttpError(400, 'INVALID_PAYLOAD', 'Payload de upload inválido.');
    }

    const kind = rawBody.kind;
    if (kind !== 'logo' && kind !== 'favicon' && kind !== 'builder_asset') {
      throw new HttpError(
        400,
        'INVALID_ASSET_KIND',
        'Tipo de ativo deve ser "logo", "favicon" ou "builder_asset".'
      );
    }

    const mimeType = typeof rawBody.mimeType === 'string' ? rawBody.mimeType.trim().toLowerCase() : '';
    const rawDataBase64 = typeof rawBody.dataBase64 === 'string' ? rawBody.dataBase64.trim() : '';

    if (!mimeType || !rawDataBase64) {
      throw new HttpError(
        400,
        'MISSING_IMAGE_DATA',
        'Informe mimeType e dataBase64 válidos para enviar a imagem.'
      );
    }

    // Remove eventual prefixo data:image/...;base64,
    const strippedBase64 = rawDataBase64.includes(',')
      ? rawDataBase64.slice(rawDataBase64.indexOf(',') + 1)
      : rawDataBase64;

    // Pré-checagem de tamanho antes de alocar buffer gigante (base64 expande ~33%)
    if (strippedBase64.length > 3_200_000) {
      throw new HttpError(400, 'FILE_TOO_LARGE', 'Imagem excede o tamanho máximo permitido (2 MB).');
    }

    if (!/^[A-Za-z0-9+/=\s]+$/.test(strippedBase64)) {
      throw new HttpError(400, 'INVALID_BASE64', 'Conteúdo base64 da imagem inválido.');
    }

    const bytes = new Uint8Array(Buffer.from(strippedBase64, 'base64'));
    const validation = validateBrandingImageBytes(bytes, mimeType, kind as StoreAssetKind);
    if (!validation.valid || !validation.extension) {
      const code = validation.error?.includes('tamanho máximo')
        ? 'FILE_TOO_LARGE'
        : 'INVALID_IMAGE_FORMAT';
      throw new HttpError(400, code, validation.error || 'Arquivo de imagem inválido.');
    }

    // Caminho estritamente isolado por tenant para compatibilidade com a RLS do Supabase Storage
    const randomSuffix = crypto.randomBytes(6).toString('hex');
    const folder = kind === 'builder_asset' ? 'builder' : 'branding';
    const storagePath = `stores/${storeId}/${folder}/${kind}-${Date.now()}-${randomSuffix}.${validation.extension}`;

    const uploaded = await uploader({
      bucket: STORE_ASSETS_BUCKET,
      storagePath,
      bytes,
      mimeType,
      accessToken,
    });

    const identity =
      kind === 'builder_asset'
        ? await getStoreBranding(actor, storeId)
        : await updateStoreBranding(
            actor,
            storeId,
            kind === 'logo' ? { logoUrl: uploaded.publicUrl } : { faviconUrl: uploaded.publicUrl }
          );

    return {
      asset: {
        kind,
        bucket: STORE_ASSETS_BUCKET,
        storagePath,
        publicUrl: uploaded.publicUrl,
        mimeType,
        sizeBytes: bytes.byteLength,
        storageProvider: 'supabase_storage',
      },
      identity,
    };
  };

  return {
    resolvePublicStore,
    resolveCurrentPublicStore,
    getStoreBranding,
    updateStoreBranding,
    uploadStoreBrandingAsset,
  };
}

export type StoreBrandingService = ReturnType<typeof createStoreBrandingService>;
