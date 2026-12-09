import type {
  AllowedStoreFont,
  Coupon,
  OrderDeliveryLocation,
  OrderMethod,
  PlanCode,
  StoreAssetKind,
  StoreSegment,
} from '../shared-types';

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  fieldErrors?: Record<string, string>;
}

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;
const HOSTNAME_REGEX =
  /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const STORE_SEGMENTS: readonly StoreSegment[] = [
  'alimentacao',
  'moda',
  'servicos',
  'varejo',
  'saude',
  'beleza',
  'outros',
] as const;

export const STORE_SEGMENT_LABELS: Record<StoreSegment, string> = {
  alimentacao: 'Alimentação & Delivery',
  moda: 'Moda & Acessórios',
  servicos: 'Serviços',
  varejo: 'Varejo & Comércio Geral',
  saude: 'Saúde & Bem-estar',
  beleza: 'Beleza & Estética',
  outros: 'Outros segmentos',
};

export const PLAN_CODES: readonly PlanCode[] = ['free', 'starter', 'pro', 'enterprise'] as const;

export const ALLOWED_STORE_FONTS: readonly AllowedStoreFont[] = [
  'DM Sans',
  'Inter',
  'Poppins',
  'Roboto',
  'Montserrat',
  'Open Sans',
  'Plus Jakarta Sans',
  'Lato',
  'Outfit',
  'Manrope',
  'Playfair Display',
  'Lora',
  'Space Grotesk',
  'Cormorant Garamond',
  'Jost',
] as const;

export const BRANDING_IMAGE_ALLOWED_MIMES: Record<StoreAssetKind, readonly string[]> = {
  logo: ['image/png', 'image/jpeg', 'image/webp'],
  favicon: ['image/png', 'image/webp', 'image/x-icon', 'image/vnd.microsoft.icon'],
  builder_asset: ['image/png', 'image/jpeg', 'image/webp'],
};

export const BRANDING_IMAGE_MAX_BYTES: Record<StoreAssetKind, number> = {
  logo: 2 * 1024 * 1024, // 2 MB
  favicon: 512 * 1024, // 512 KB
  builder_asset: 2 * 1024 * 1024, // 2 MB
};

const FORBIDDEN_VISUAL_KEYS = new Set([
  'customhtml',
  'additionalhtml',
  'customjs',
  'javascript',
  'script',
  'scripts',
  'customcss',
  'inlinehtml',
  'rawhtml',
]);

const UNSAFE_HTML_JS_PATTERNS: readonly RegExp[] = [
  /<\s*script\b/i,
  /<\s*\/\s*script\s*>/i,
  /<\s*iframe\b/i,
  /<\s*object\b/i,
  /<\s*embed\b/i,
  /<\s*svg\b/i,
  /<\s*style\b/i,
  /<\s*[a-z][^>]*>/i,
  /javascript\s*:/i,
  /vbscript\s*:/i,
  /data\s*:\s*text\/html/i,
  /\bon[a-z]{2,20}\s*=/i,
];

export function isAllowedStoreFont(value: unknown): value is AllowedStoreFont {
  return typeof value === 'string' && ALLOWED_STORE_FONTS.includes(value as AllowedStoreFont);
}

export function containsUnsafeHtmlOrJs(value: string): boolean {
  return UNSAFE_HTML_JS_PATTERNS.some((pattern) => pattern.test(value));
}

export function isForbiddenVisualKey(key: string): boolean {
  return FORBIDDEN_VISUAL_KEYS.has(key.trim().toLowerCase());
}

export function isSafeHttpUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > 2048 || containsUnsafeHtmlOrJs(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function validateBrandingImageBytes(
  bytes: Uint8Array,
  mimeType: string,
  kind: StoreAssetKind
): { valid: boolean; error?: string; extension?: string } {
  const normalizedMime = mimeType.trim().toLowerCase();
  const allowedMimes = BRANDING_IMAGE_ALLOWED_MIMES[kind];

  if (normalizedMime === 'image/svg+xml') {
    return {
      valid: false,
      error: 'Arquivos SVG não são permitidos por segurança. Use PNG, JPEG ou WebP.',
    };
  }

  if (!allowedMimes.includes(normalizedMime)) {
    return {
      valid: false,
      error:
        kind === 'favicon'
          ? 'Formato inválido para favicon. Use PNG, WebP ou ICO.'
          : 'Formato inválido para imagem. Use PNG, JPEG ou WebP.',
    };
  }

  const maxBytes = BRANDING_IMAGE_MAX_BYTES[kind];
  if (bytes.byteLength === 0) {
    return { valid: false, error: 'O arquivo de imagem está vazio.' };
  }
  if (bytes.byteLength > maxBytes) {
    const limitLabel = kind === 'favicon' ? '512 KB' : '2 MB';
    return {
      valid: false,
      error: `Imagem excede o tamanho máximo permitido (${limitLabel}).`,
    };
  }

  // Validação real de assinatura binária (magic bytes)
  const isPng =
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47;
  const isJpeg = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isWebp =
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50;
  const isIco =
    bytes.length >= 4 &&
    bytes[0] === 0x00 &&
    bytes[1] === 0x00 &&
    bytes[2] === 0x01 &&
    bytes[3] === 0x00;

  if (normalizedMime === 'image/png' && isPng) return { valid: true, extension: 'png' };
  if (normalizedMime === 'image/jpeg' && isJpeg) return { valid: true, extension: 'jpg' };
  if (normalizedMime === 'image/webp' && isWebp) return { valid: true, extension: 'webp' };
  if (
    (normalizedMime === 'image/x-icon' || normalizedMime === 'image/vnd.microsoft.icon') &&
    isIco
  ) {
    return { valid: true, extension: 'ico' };
  }

  return {
    valid: false,
    error: 'O conteúdo binário do arquivo não corresponde ao formato de imagem informado.',
  };
}

export function extractSubdomainSlug(rawHostname: string, rootDomain: string): string | null {
  const host = normalizeHostname(rawHostname.split(':')[0] ?? '');
  const root = normalizeHostname(rootDomain.split(':')[0] ?? '');
  if (!host || !root || host === root || !host.endsWith(`.${root}`)) {
    return null;
  }

  const candidate = host.slice(0, -(root.length + 1));
  // Apenas 1 nível de subdomínio (<slug>.<rootDomain>)
  if (!candidate || candidate.includes('.') || !isValidSlug(candidate)) {
    return null;
  }
  return candidate;
}

export const RESERVED_STORE_SLUGS = [
  'admin',
  'api',
  'app',
  'assets',
  'auth',
  'billing',
  'checkout',
  'dashboard',
  'docs',
  'health',
  'help',
  'login',
  'logout',
  'owner',
  'pedido',
  'pedidos',
  'platform',
  'pricing',
  'public',
  'register',
  'root',
  'settings',
  'signup',
  'static',
  'status',
  'store',
  'stores',
  'superadmin',
  'support',
  'system',
  'webhooks',
  'www',
] as const;

const RESERVED_STORE_SLUG_SET = new Set<string>(RESERVED_STORE_SLUGS);

export function normalizeSlug(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function isReservedStoreSlug(slug: string): boolean {
  return RESERVED_STORE_SLUG_SET.has(slug.trim().toLowerCase());
}

export function isValidSlug(slug: string): boolean {
  return (
    slug.length >= 3 &&
    slug.length <= 63 &&
    slug === slug.toLowerCase() &&
    SLUG_REGEX.test(slug) &&
    !isReservedStoreSlug(slug)
  );
}

export function isValidEmail(email: string): boolean {
  const cleaned = email.trim().toLowerCase();
  return cleaned.length >= 5 && cleaned.length <= 254 && EMAIL_REGEX.test(cleaned);
}

export function sanitizeDocument(doc: string): string {
  return doc.replace(/\D/g, '');
}

function isValidCpfDigits(digits: string): boolean {
  if (digits.length !== 11 || /^(\d)\1{10}$/.test(digits)) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += Number(digits[i]) * (10 - i);
  let check1 = (sum * 10) % 11;
  if (check1 === 10) check1 = 0;
  if (check1 !== Number(digits[9])) return false;

  sum = 0;
  for (let i = 0; i < 10; i++) sum += Number(digits[i]) * (11 - i);
  let check2 = (sum * 10) % 11;
  if (check2 === 10) check2 = 0;
  return check2 === Number(digits[10]);
}

function isValidCnpjDigits(digits: string): boolean {
  if (digits.length !== 14 || /^(\d)\1{13}$/.test(digits)) return false;
  const weights1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const weights2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += Number(digits[i]) * weights1[i];
  const rem1 = sum % 11;
  const check1 = rem1 < 2 ? 0 : 11 - rem1;
  if (check1 !== Number(digits[12])) return false;

  sum = 0;
  for (let i = 0; i < 13; i++) sum += Number(digits[i]) * weights2[i];
  const rem2 = sum % 11;
  const check2 = rem2 < 2 ? 0 : 11 - rem2;
  return check2 === Number(digits[13]);
}

export function isValidCpfOrCnpj(doc: string): boolean {
  const digits = sanitizeDocument(doc);
  if (digits.length === 11) return isValidCpfDigits(digits);
  if (digits.length === 14) return isValidCnpjDigits(digits);
  return false;
}

export function isValidStoreSegment(value: unknown): value is StoreSegment {
  return typeof value === 'string' && STORE_SEGMENTS.includes(value as StoreSegment);
}

export function isValidPlanCode(value: unknown): value is PlanCode {
  return typeof value === 'string' && PLAN_CODES.includes(value as PlanCode);
}

export function isValidHexColor(value: string): boolean {
  return HEX_COLOR_REGEX.test(value.trim());
}

export function normalizeHostname(value: string): string {
  return value.trim().toLowerCase().replace(/\.$/, '');
}

export function isValidHostname(hostname: string): boolean {
  const normalized = normalizeHostname(hostname);
  return (
    normalized.length >= 4 &&
    normalized.length <= 253 &&
    normalized === hostname &&
    HOSTNAME_REGEX.test(normalized)
  );
}

export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value.trim());
}

export function sanitizePhone(phone: string): string {
  return phone.replace(/\D/g, '');
}

export function isValidBrazilianPhone(phone: string): boolean {
  const digits = sanitizePhone(phone);
  return digits.length >= 10 && digits.length <= 13;
}

export function isValidMoneyAmount(value: number): boolean {
  return Number.isFinite(value) && value >= 0;
}

export interface NormalizedStoreOnboardingData {
  commercialName: string;
  responsibleName: string;
  email: string;
  phone: string;
  businessDocument: string | null;
  segment: StoreSegment;
  storeName: string;
  slug: string;
  selectedPlanCode: PlanCode;
  initialStatus: 'pending_setup' | 'trial';
}

export function validateStoreOnboardingInput(raw: {
  commercialName?: unknown;
  responsibleName?: unknown;
  email?: unknown;
  phone?: unknown;
  businessDocument?: unknown;
  segment?: unknown;
  storeName?: unknown;
  slug?: unknown;
  selectedPlanCode?: unknown;
  initialStatus?: unknown;
}): {
  valid: boolean;
  errors: string[];
  fieldErrors: Record<string, string>;
  normalized?: NormalizedStoreOnboardingData;
} {
  const errors: string[] = [];
  const fieldErrors: Record<string, string> = {};

  const addError = (field: string, message: string) => {
    fieldErrors[field] = message;
    errors.push(message);
  };

  const commercialName = typeof raw.commercialName === 'string' ? raw.commercialName.trim() : '';
  if (commercialName.length < 2 || commercialName.length > 140) {
    addError('commercialName', 'Nome comercial deve ter entre 2 e 140 caracteres.');
  }

  const responsibleName = typeof raw.responsibleName === 'string' ? raw.responsibleName.trim() : '';
  if (responsibleName.length < 2 || responsibleName.length > 120) {
    addError('responsibleName', 'Nome do responsável deve ter entre 2 e 120 caracteres.');
  }

  const email = typeof raw.email === 'string' ? raw.email.trim().toLowerCase() : '';
  if (!isValidEmail(email)) {
    addError('email', 'Informe um e-mail válido.');
  }

  const phone = typeof raw.phone === 'string' ? raw.phone.trim() : '';
  if (!isValidBrazilianPhone(phone)) {
    addError('phone', 'Informe um telefone/WhatsApp válido com DDD.');
  }

  const rawDoc = typeof raw.businessDocument === 'string' ? raw.businessDocument.trim() : '';
  let businessDocument: string | null = null;
  if (rawDoc.length > 0) {
    if (!isValidCpfOrCnpj(rawDoc)) {
      addError('businessDocument', 'Documento empresarial (CPF ou CNPJ) inválido.');
    } else {
      businessDocument = sanitizeDocument(rawDoc);
    }
  }

  const segment = isValidStoreSegment(raw.segment) ? raw.segment : null;
  if (!segment) {
    addError('segment', 'Selecione um segmento válido.');
  }

  const storeName = typeof raw.storeName === 'string' ? raw.storeName.trim() : '';
  if (storeName.length < 2 || storeName.length > 120) {
    addError('storeName', 'Nome identificador da loja deve ter entre 2 e 120 caracteres.');
  }

  const rawSlug = typeof raw.slug === 'string' ? raw.slug : '';
  const slug = normalizeSlug(rawSlug || storeName);
  if (isReservedStoreSlug(slug)) {
    addError('slug', 'Este slug é reservado pela plataforma. Escolha outro identificador.');
  } else if (!isValidSlug(slug)) {
    addError(
      'slug',
      'Slug inválido. Use entre 3 e 63 caracteres (letras minúsculas, números e hífens).'
    );
  }

  const selectedPlanCode: PlanCode =
    raw.selectedPlanCode === undefined || raw.selectedPlanCode === null || raw.selectedPlanCode === ''
      ? 'starter'
      : isValidPlanCode(raw.selectedPlanCode)
        ? raw.selectedPlanCode
        : (addError('selectedPlanCode', 'Plano selecionado inválido.'), 'starter');

  let initialStatus: 'pending_setup' | 'trial' = 'trial';
  if (raw.initialStatus !== undefined && raw.initialStatus !== null && raw.initialStatus !== '') {
    if (raw.initialStatus === 'pending_setup' || raw.initialStatus === 'trial') {
      initialStatus = raw.initialStatus;
    } else {
      addError(
        'initialStatus',
        'Estado inicial inválido. Apenas pending_setup ou trial são permitidos no cadastro.'
      );
    }
  }

  if (errors.length > 0 || !segment) {
    return { valid: false, errors, fieldErrors };
  }

  return {
    valid: true,
    errors: [],
    fieldErrors: {},
    normalized: {
      commercialName,
      responsibleName,
      email,
      phone,
      businessDocument,
      segment,
      storeName,
      slug,
      selectedPlanCode,
      initialStatus,
    },
  };
}

export function validateCouponAvailability(
  coupon: Coupon,
  referenceDate: Date = new Date()
): ValidationResult {
  const errors: string[] = [];

  if (!coupon.active) {
    errors.push('Cupom inativo.');
  }
  if (coupon.quantity > 0 && coupon.usedCount >= coupon.quantity) {
    errors.push('Limite de usos do cupom atingido.');
  }
  if (coupon.validUntilDate) {
    const timePart = coupon.validUntilTime || '23:59';
    const expiresAt = new Date(`${coupon.validUntilDate}T${timePart}:00`);
    if (!Number.isNaN(expiresAt.getTime()) && referenceDate > expiresAt) {
      errors.push('Cupom expirado.');
    }
  }

  return { valid: errors.length === 0, errors };
}

export function isValidDeliveryLocation(value: unknown): value is OrderDeliveryLocation {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  const { lat, lng, accuracy } = candidate;
  if (typeof lat !== 'number' || !Number.isFinite(lat) || lat < -90 || lat > 90) {
    return false;
  }
  if (typeof lng !== 'number' || !Number.isFinite(lng) || lng < -180 || lng > 180) {
    return false;
  }
  if (
    accuracy !== undefined &&
    (typeof accuracy !== 'number' || !Number.isFinite(accuracy) || accuracy < 0)
  ) {
    return false;
  }
  return true;
}

export function sanitizeDeliveryLocation(value: unknown): OrderDeliveryLocation | undefined {
  if (!isValidDeliveryLocation(value)) return undefined;
  return {
    lat: Number(value.lat.toFixed(6)),
    lng: Number(value.lng.toFixed(6)),
    ...(typeof value.accuracy === 'number' ? { accuracy: Math.round(value.accuracy) } : {}),
  };
}

export interface OrderInputValidation {
  customerName: string;
  customerPhone?: string;
  method: OrderMethod;
  address?: string;
  deliveryLocation?: OrderDeliveryLocation;
  itemsCount: number;
  subtotal: number;
  minOrderValue?: number;
}

export function validateOrderInput(input: OrderInputValidation): ValidationResult {
  const errors: string[] = [];

  if (!input.customerName || input.customerName.trim().length < 2) {
    errors.push('Nome do cliente é obrigatório.');
  }
  if (input.customerPhone && !isValidBrazilianPhone(input.customerPhone)) {
    errors.push('Telefone do cliente inválido.');
  }
  if (input.itemsCount <= 0) {
    errors.push('O pedido precisa conter ao menos um item.');
  }
  if (input.method === 'delivery' && (!input.address || input.address.trim().length < 4)) {
    errors.push('Endereço de entrega é obrigatório.');
  }
  if (input.deliveryLocation !== undefined && !isValidDeliveryLocation(input.deliveryLocation)) {
    errors.push('Coordenadas de localização de entrega inválidas.');
  }
  if (!isValidMoneyAmount(input.subtotal)) {
    errors.push('Subtotal do pedido inválido.');
  }
  if (
    typeof input.minOrderValue === 'number' &&
    input.minOrderValue > 0 &&
    input.subtotal < input.minOrderValue
  ) {
    errors.push(`Pedido mínimo de R$ ${input.minOrderValue.toFixed(2)}.`);
  }

  return { valid: errors.length === 0, errors };
}

export * from './builder.ts';
