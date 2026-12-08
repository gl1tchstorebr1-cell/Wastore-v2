import type {
  QrBorderPreset,
  QrCodeMode,
  QrCodeType,
  QrDesignConfig,
  QrErrorCorrectionLevel,
  QrPayloadConfig,
  QrPixKeyType,
  QrReadabilityStatus,
  QrRoleCapabilities,
  QrValidationIssue,
  QrValidationResult,
  QrWhatsAppIntent,
} from '../../../packages/shared-types/qrcode.ts';
import type {
  PlatformRole,
  StoreDomainRecord,
  StoreMemberRole,
} from '../../../packages/shared-types/saas.ts';
import type { Category, Coupon, Order, Product, StoreSettings } from '../../../types.ts';

export const QR_TYPE_LABELS: Record<QrCodeType, string> = {
  site: 'Site da Loja',
  product: 'Produto',
  category: 'Categoria',
  pix: 'PIX',
  instagram: 'Instagram',
  whatsapp: 'WhatsApp',
  coupon: 'Cupom',
  tracking: 'Rastreio de Pedido',
  review: 'Avaliação',
  contact: 'Contato da Loja',
};

export const QR_CASHIER_ALLOWED_TYPES: readonly QrCodeType[] = ['pix', 'product', 'tracking'];

export function getQrRoleCapabilities(
  platformRole: PlatformRole | null,
  storeRole: StoreMemberRole | null,
  isLegacyLocalMode = false
): QrRoleCapabilities {
  if (isLegacyLocalMode || platformRole === 'platform_owner' || storeRole === 'store_owner') {
    return {
      canView: true,
      canCreate: true,
      canEdit: true,
      canDuplicate: true,
      canDownload: true,
      canDelete: true,
      canGenerateSpecificOrderQr: true,
      allowedReadTypes: 'all',
    };
  }
  if (storeRole === 'store_admin') {
    return {
      canView: true,
      canCreate: true,
      canEdit: true,
      canDuplicate: true,
      canDownload: true,
      canDelete: true,
      canGenerateSpecificOrderQr: true,
      allowedReadTypes: 'all',
    };
  }
  if (storeRole === 'manager') {
    return {
      canView: true,
      canCreate: true,
      canEdit: true,
      canDuplicate: true,
      canDownload: true,
      canDelete: false,
      canGenerateSpecificOrderQr: true,
      allowedReadTypes: 'all',
    };
  }
  if (storeRole === 'attendant') {
    return {
      canView: true,
      canCreate: false,
      canEdit: false,
      canDuplicate: false,
      canDownload: true,
      canDelete: false,
      canGenerateSpecificOrderQr: true,
      allowedReadTypes: 'all',
    };
  }
  if (storeRole === 'cashier') {
    return {
      canView: true,
      canCreate: false,
      canEdit: false,
      canDuplicate: false,
      canDownload: true,
      canDelete: false,
      canGenerateSpecificOrderQr: true,
      allowedReadTypes: [...QR_CASHIER_ALLOWED_TYPES],
    };
  }
  if (platformRole === 'platform_support') {
    return {
      canView: true,
      canCreate: false,
      canEdit: false,
      canDuplicate: false,
      canDownload: true,
      canDelete: false,
      canGenerateSpecificOrderQr: false,
      allowedReadTypes: 'all',
    };
  }
  return {
    canView: false,
    canCreate: false,
    canEdit: false,
    canDuplicate: false,
    canDownload: false,
    canDelete: false,
    canGenerateSpecificOrderQr: false,
    allowedReadTypes: [],
  };
}

export function createDefaultQrDesignConfig(brand?: {
  primaryColor?: string;
  secondaryColor?: string;
  logoUrl?: string;
  storeSlug?: string;
}): QrDesignConfig {
  const primary = normalizeHexColor(brand?.primaryColor, '#0F172A');
  const logoUrl = (brand?.logoUrl || '').trim();
  const slug = sanitizeFileSlug(brand?.storeSlug || 'minha-loja');
  return {
    fgColor: '#0F172A',
    bgColor: '#FFFFFF',
    transparentBg: false,
    eyeFrameColor: primary,
    eyeBallColor: '#0F172A',
    useCustomEyeColors: false,
    allowInvertedColors: false,
    gradientType: 'none',
    gradientStartColor: primary,
    gradientEndColor: '#0F172A',
    gradientAngle: 135,
    applyGradientToEyes: true,
    bodyStyle: 'rounded_square',
    eyeFrameStyle: 'rounded',
    eyeBallStyle: 'rounded',
    moduleThickness: 0.92,
    quietZone: 3,
    errorCorrectionLevel: logoUrl ? 'H' : 'M',
    logoUrl,
    logoSource: logoUrl ? 'brand' : 'none',
    logoSizePercent: 20,
    logoMargin: 6,
    logoWhiteBackdrop: true,
    logoShape: 'rounded',
    borderPreset: 'rounded',
    borderThickness: 3,
    borderRadius: 24,
    borderPadding: 20,
    borderColor: '#E2E8F0',
    borderBgColor: '#FFFFFF',
    borderShadow: true,
    borderOpacity: 1,
    labelEnabled: false,
    labelText: 'Escaneie para acessar',
    labelPosition: 'bottom',
    labelColor: '#0F172A',
    labelFontSize: 16,
    labelBold: true,
    exportFormat: 'png',
    exportSize: 1000,
    exportFileName: `qr-loja-${slug}`,
  };
}

export function applyBorderPresetToDesign(
  current: QrDesignConfig,
  preset: QrBorderPreset,
  brandPrimaryColor = '#1D4ED8'
): QrDesignConfig {
  const safeBrand = normalizeHexColor(brandPrimaryColor, '#1D4ED8');
  switch (preset) {
    case 'none':
      return {
        ...current,
        borderPreset: preset,
        borderThickness: 0,
        borderRadius: 0,
        borderPadding: 12,
        borderShadow: false,
      };
    case 'square':
      return {
        ...current,
        borderPreset: preset,
        borderThickness: 3,
        borderRadius: 0,
        borderPadding: 20,
        borderColor: '#0F172A',
        borderShadow: false,
      };
    case 'slightly_rounded':
      return {
        ...current,
        borderPreset: preset,
        borderThickness: 2,
        borderRadius: 12,
        borderPadding: 18,
        borderColor: '#CBD5E1',
        borderShadow: false,
      };
    case 'rounded':
      return {
        ...current,
        borderPreset: preset,
        borderThickness: 3,
        borderRadius: 24,
        borderPadding: 22,
        borderColor: '#E2E8F0',
        borderShadow: false,
      };
    case 'full_rounded':
      return {
        ...current,
        borderPreset: preset,
        borderThickness: 4,
        borderRadius: 42,
        borderPadding: 26,
        borderColor: '#CBD5E1',
        borderShadow: false,
      };
    case 'capsule':
      return {
        ...current,
        borderPreset: preset,
        borderThickness: 5,
        borderRadius: 56,
        borderPadding: 28,
        borderColor: safeBrand,
        borderShadow: true,
      };
    case 'soft_shadow':
      return {
        ...current,
        borderPreset: preset,
        borderThickness: 1,
        borderRadius: 28,
        borderPadding: 24,
        borderColor: '#E2E8F0',
        borderShadow: true,
      };
    case 'brand_color':
      return {
        ...current,
        borderPreset: preset,
        borderThickness: 6,
        borderRadius: 28,
        borderPadding: 24,
        borderColor: safeBrand,
        borderShadow: true,
      };
  }
}

export function normalizeHexColor(raw?: string | null, fallback = '#0F172A'): string {
  const trimmed = (raw || '').trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toUpperCase();
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const [, r, g, b] = trimmed;
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return fallback;
}

export function sanitizeFileSlug(raw: string): string {
  return (
    raw
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'codigo'
  );
}

export function buildSuggestedExportFileName(
  type: QrCodeType,
  storeSlug: string,
  resourceLabel?: string | null
): string {
  const slug = sanitizeFileSlug(storeSlug || 'loja');
  const suffix = resourceLabel ? sanitizeFileSlug(resourceLabel) : slug;
  switch (type) {
    case 'site':
      return `qr-loja-${slug}`;
    case 'product':
      return `qr-produto-${suffix}`;
    case 'category':
      return `qr-categoria-${suffix}`;
    case 'pix':
      return `qr-pix-${slug}`;
    case 'instagram':
      return `qr-instagram-${slug}`;
    case 'whatsapp':
      return `qr-whatsapp-${slug}`;
    case 'coupon':
      return `qr-cupom-${suffix}`;
    case 'tracking':
      return `qr-rastreio-${suffix}`;
    case 'review':
      return `qr-avaliacao-${suffix}`;
    case 'contact':
      return `qr-contato-${slug}`;
  }
}

export function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function resolveStorePublicBaseUrl(input: {
  storeSlug?: string | null;
  storeDomains?: StoreDomainRecord[];
  fallbackOrigin?: string;
}): { baseUrl: string; source: 'custom_domain' | 'subdomain' | 'slug' } {
  const domains = input.storeDomains || [];
  const verifiedCustom =
    domains.find(
      (d) =>
        d.domain_type === 'custom' &&
        d.verification_status === 'verified' &&
        d.is_primary
    ) ||
    domains.find((d) => d.domain_type === 'custom' && d.verification_status === 'verified');

  if (verifiedCustom?.hostname) {
    return {
      baseUrl: `https://${verifiedCustom.hostname.replace(/^https?:\/\//i, '').replace(/\/+$/, '')}`,
      source: 'custom_domain',
    };
  }

  const verifiedSubdomain = domains.find(
    (d) => d.domain_type === 'subdomain' && d.verification_status === 'verified'
  );
  if (verifiedSubdomain?.hostname) {
    return {
      baseUrl: `https://${verifiedSubdomain.hostname.replace(/^https?:\/\//i, '').replace(/\/+$/, '')}`,
      source: 'subdomain',
    };
  }

  const origin = (
    input.fallbackOrigin ||
    (typeof window !== 'undefined' && window.location?.origin ? window.location.origin : 'https://zapstore.app')
  ).replace(/\/+$/, '');
  const slug = sanitizeFileSlug(input.storeSlug || 'minha-loja');
  return {
    baseUrl: `${origin}/loja/${slug}`,
    source: 'slug',
  };
}

export function buildDynamicRedirectUrl(shortCode: string, fallbackOrigin?: string): string {
  const origin = (
    fallbackOrigin ||
    (typeof window !== 'undefined' && window.location?.origin ? window.location.origin : 'https://zapstore.app')
  ).replace(/\/+$/, '');
  return `${origin}/q/${encodeURIComponent(shortCode)}`;
}

// ============================================================================
// VALIDAÇÕES ESPECÍFICAS: CPF, CNPJ, PIX EMVCo (BR Code CRC16), INSTAGRAM, WHATSAPP
// ============================================================================

export function onlyDigits(raw: string): string {
  return (raw || '').replace(/\D/g, '');
}

export function isValidCpf(raw: string): boolean {
  const digits = onlyDigits(raw);
  if (digits.length !== 11 || /^(\d)\1{10}$/.test(digits)) return false;
  let sum = 0;
  for (let i = 0; i < 9; i += 1) sum += Number(digits[i]) * (10 - i);
  let d1 = (sum * 10) % 11;
  if (d1 === 10) d1 = 0;
  if (d1 !== Number(digits[9])) return false;

  sum = 0;
  for (let i = 0; i < 10; i += 1) sum += Number(digits[i]) * (11 - i);
  let d2 = (sum * 10) % 11;
  if (d2 === 10) d2 = 0;
  return d2 === Number(digits[10]);
}

export function isValidCnpj(raw: string): boolean {
  const digits = onlyDigits(raw);
  if (digits.length !== 14 || /^(\d)\1{13}$/.test(digits)) return false;
  const calc = (base: string, weights: number[]) => {
    const sum = weights.reduce((acc, w, idx) => acc + Number(base[idx]) * w, 0);
    const mod = sum % 11;
    return mod < 2 ? 0 : 11 - mod;
  };
  const d1 = calc(digits, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  if (d1 !== Number(digits[12])) return false;
  const d2 = calc(digits, [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  return d2 === Number(digits[13]);
}

export function validatePixKey(key: string, type: QrPixKeyType): { valid: boolean; normalized: string; error?: string } {
  const trimmed = (key || '').trim();
  if (!trimmed) {
    return { valid: false, normalized: '', error: 'Informe a chave PIX.' };
  }
  switch (type) {
    case 'cpf': {
      const digits = onlyDigits(trimmed);
      if (!isValidCpf(digits)) {
        return { valid: false, normalized: digits, error: 'CPF da chave PIX inválido.' };
      }
      return { valid: true, normalized: digits };
    }
    case 'cnpj': {
      const digits = onlyDigits(trimmed);
      if (!isValidCnpj(digits)) {
        return { valid: false, normalized: digits, error: 'CNPJ da chave PIX inválido.' };
      }
      return { valid: true, normalized: digits };
    }
    case 'email': {
      const lower = trimmed.toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(lower) || lower.length > 77) {
        return { valid: false, normalized: lower, error: 'E-mail da chave PIX inválido.' };
      }
      return { valid: true, normalized: lower };
    }
    case 'phone': {
      const digits = onlyDigits(trimmed);
      const withCountry = digits.startsWith('55') && digits.length >= 12 ? digits : `55${digits}`;
      if (!/^55\d{10,11}$/.test(withCountry)) {
        return {
          valid: false,
          normalized: `+${withCountry}`,
          error: 'Telefone PIX deve ter DDD + número válido (ex.: +5511999999999).',
        };
      }
      return { valid: true, normalized: `+${withCountry}` };
    }
    case 'random': {
      if (!/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(trimmed)) {
        return {
          valid: false,
          normalized: trimmed,
          error: 'Chave aleatória (EVP) deve seguir o formato UUID (ex.: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx).',
        };
      }
      return { valid: true, normalized: trimmed.toLowerCase() };
    }
  }
}

function normalizePixText(raw: string, maxLength: number, fallback: string): string {
  const cleaned = (raw || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9 .\-_/]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return (cleaned || fallback).slice(0, maxLength);
}

function formatEmvField(id: string, value: string): string {
  const len = String(value.length).padStart(2, '0');
  return `${id}${len}${value}`;
}

/**
 * CRC16-CCITT (polinômio 0x1021, valor inicial 0xFFFF) exigido pelo padrão Bacen BR Code / EMVCo.
 */
export function computeCrc16Ccitt(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i += 1) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit += 1) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export function generatePixBrCode(input: {
  pixKey: string;
  pixKeyType: QrPixKeyType;
  merchantName: string;
  merchantCity: string;
  amount?: string;
  txId?: string;
  description?: string;
}): { payload: string; valid: boolean; error?: string } {
  const keyValidation = validatePixKey(input.pixKey, input.pixKeyType);
  if (!keyValidation.valid) {
    return { payload: '', valid: false, error: keyValidation.error };
  }

  const merchantName = normalizePixText(input.merchantName, 25, 'LOJA').toUpperCase();
  const merchantCity = normalizePixText(input.merchantCity, 15, 'BRASIL').toUpperCase();
  const description = input.description
    ? normalizePixText(input.description, 45, '')
    : '';
  const txIdRaw = (input.txId || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9]/g, '')
    .slice(0, 25);
  const txId = txIdRaw || '***';

  let amountFormatted = '';
  if (input.amount && input.amount.trim()) {
    const numeric = Number(input.amount.replace(',', '.'));
    if (!Number.isFinite(numeric) || numeric <= 0 || numeric > 9999999.99) {
      return { payload: '', valid: false, error: 'Valor do PIX deve ser um número positivo válido.' };
    }
    amountFormatted = numeric.toFixed(2);
  }

  const merchantAccountParts = [
    formatEmvField('00', 'br.gov.bcb.pix'),
    formatEmvField('01', keyValidation.normalized),
  ];
  if (description) {
    merchantAccountParts.push(formatEmvField('02', description));
  }
  const merchantAccountInfo = formatEmvField('26', merchantAccountParts.join(''));
  const additionalDataField = formatEmvField('62', formatEmvField('05', txId));

  const fields = [
    formatEmvField('00', '01'), // Payload Format Indicator
    merchantAccountInfo,
    formatEmvField('52', '0000'), // Merchant Category Code
    formatEmvField('53', '986'), // Currency BRL
    ...(amountFormatted ? [formatEmvField('54', amountFormatted)] : []),
    formatEmvField('58', 'BR'), // Country Code
    formatEmvField('59', merchantName),
    formatEmvField('60', merchantCity),
    additionalDataField,
  ];

  const partial = `${fields.join('')}6304`;
  const crc = computeCrc16Ccitt(partial);
  return { payload: `${partial}${crc}`, valid: true };
}

export function buildInstagramUrl(input: {
  username?: string;
  url?: string;
}): { url: string; handle: string; valid: boolean; error?: string } {
  const rawUrl = (input.url || '').trim();
  const rawUser = (input.username || '').trim();

  let handle = '';
  if (rawUser) {
    handle = rawUser.replace(/^@+/, '').replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').split(/[/?#]/)[0].trim();
  } else if (rawUrl) {
    try {
      const normalized = rawUrl.startsWith('http') ? rawUrl : `https://${rawUrl}`;
      const parsed = new URL(normalized);
      if (!/^(www\.)?(instagram\.com|instagr\.am)$/i.test(parsed.hostname)) {
        return { url: '', handle: '', valid: false, error: 'Informe um endereço válido do Instagram (instagram.com/usuario).' };
      }
      handle = parsed.pathname.replace(/^\/+|\/+$/g, '').split('/')[0] || '';
    } catch {
      return { url: '', handle: '', valid: false, error: 'URL do Instagram malformada.' };
    }
  }

  if (!handle) {
    return { url: '', handle: '', valid: false, error: 'Informe o nome de usuário ou link do Instagram.' };
  }

  if (!/^[A-Za-z0-9._]{1,30}$/.test(handle) || handle.startsWith('.') || handle.endsWith('.') || handle.includes('..')) {
    return {
      url: '',
      handle,
      valid: false,
      error: 'Nome de usuário do Instagram inválido. Use apenas letras, números, ponto e sublinhado.',
    };
  }

  return {
    url: `https://instagram.com/${handle}`,
    handle,
    valid: true,
  };
}

export const WHATSAPP_INTENT_MESSAGES: Record<QrWhatsAppIntent, string> = {
  product_question: 'Olá! Gostaria de tirar uma dúvida sobre um produto da loja.',
  place_order: 'Olá! Quero fazer um pedido agora.',
  support: 'Olá! Preciso de atendimento e suporte.',
  quote: 'Olá! Gostaria de solicitar um orçamento.',
  custom: '',
};

export function buildWhatsAppQrUrl(input: {
  countryCode?: string;
  phone?: string;
  intent?: QrWhatsAppIntent;
  message?: string;
}): { url: string; normalizedPhone: string; valid: boolean; error?: string } {
  const countryDigits = onlyDigits(input.countryCode || '55');
  const rawPhoneDigits = onlyDigits(input.phone || '');

  if (!countryDigits || countryDigits.length < 1 || countryDigits.length > 3) {
    return {
      url: '',
      normalizedPhone: '',
      valid: false,
      error: 'Código internacional do país obrigatório (use 55 para o Brasil).',
    };
  }

  if (!rawPhoneDigits) {
    return {
      url: '',
      normalizedPhone: '',
      valid: false,
      error: 'Informe o número de WhatsApp da loja.',
    };
  }

  // Se o número já vier com 55 na frente e o código for 55, evita duplicar 5555...
  let fullDigits = rawPhoneDigits;
  if (countryDigits === '55') {
    if (rawPhoneDigits.length >= 12 && rawPhoneDigits.startsWith('55')) {
      fullDigits = rawPhoneDigits;
    } else {
      fullDigits = `55${rawPhoneDigits}`;
    }
    if (!/^55\d{10,11}$/.test(fullDigits)) {
      return {
        url: '',
        normalizedPhone: fullDigits,
        valid: false,
        error: 'Número brasileiro inválido. Use DDD + número (10 ou 11 dígitos) com código 55.',
      };
    }
  } else {
    fullDigits = rawPhoneDigits.startsWith(countryDigits)
      ? rawPhoneDigits
      : `${countryDigits}${rawPhoneDigits}`;
    if (fullDigits.length < 8 || fullDigits.length > 15) {
      return {
        url: '',
        normalizedPhone: fullDigits,
        valid: false,
        error: 'Número internacional de WhatsApp inválido.',
      };
    }
  }

  const intent = input.intent || 'place_order';
  const msg = (input.message || '').trim() || WHATSAPP_INTENT_MESSAGES[intent] || '';
  const query = msg ? `?text=${encodeURIComponent(msg)}` : '';
  return {
    url: `https://wa.me/${fullDigits}${query}`,
    normalizedPhone: fullDigits,
    valid: true,
  };
}

function escapeVCardField(raw: string): string {
  return (raw || '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .trim();
}

export function buildStoreVCard(input: {
  storeName?: string;
  whatsapp?: string;
  email?: string;
  website?: string;
  address?: string;
  hours?: string;
  instagram?: string;
  facebook?: string;
}): { vcard: string; valid: boolean; error?: string } {
  const name = (input.storeName || '').trim();
  if (!name) {
    return { vcard: '', valid: false, error: 'Informe o nome da loja para o cartão de contato.' };
  }
  const phoneDigits = onlyDigits(input.whatsapp || '');
  const formattedPhone = phoneDigits
    ? `+${phoneDigits.startsWith('55') && phoneDigits.length >= 12 ? phoneDigits : `55${phoneDigits}`}`
    : '';
  const notes: string[] = [];
  if (input.hours?.trim()) notes.push(`Horário: ${input.hours.trim()}`);
  if (input.instagram?.trim()) notes.push(`Instagram: ${input.instagram.trim()}`);
  if (input.facebook?.trim()) notes.push(`Facebook: ${input.facebook.trim()}`);

  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `FN:${escapeVCardField(name)}`,
    `ORG:${escapeVCardField(name)}`,
    ...(formattedPhone ? [`TEL;TYPE=CELL,VOICE:${formattedPhone}`] : []),
    ...(input.email?.trim() ? [`EMAIL;TYPE=WORK:${escapeVCardField(input.email)}`] : []),
    ...(input.website?.trim() && isSafeHttpUrl(input.website.trim())
      ? [`URL:${input.website.trim()}`]
      : []),
    ...(input.address?.trim() ? [`ADR;TYPE=WORK:;;${escapeVCardField(input.address)};;;;Brasil`] : []),
    ...(notes.length > 0 ? [`NOTE:${escapeVCardField(notes.join(' | '))}`] : []),
    'END:VCARD',
  ];

  return { vcard: lines.join('\n'), valid: true };
}

export function isCouponExpired(coupon: Coupon): boolean {
  if (!coupon.validUntilDate) return false;
  const dateStr = coupon.validUntilTime
    ? `${coupon.validUntilDate}T${coupon.validUntilTime}:00`
    : `${coupon.validUntilDate}T23:59:59`;
  const ts = Date.parse(dateStr);
  if (Number.isNaN(ts)) return false;
  return ts < Date.now();
}

export function isCouponSelectableForQr(coupon: Coupon): { ok: boolean; reason?: string } {
  if (!coupon.active) {
    return { ok: false, reason: 'Cupom inativo não pode receber QR Code.' };
  }
  if (isCouponExpired(coupon)) {
    return { ok: false, reason: 'Cupom expirado não pode receber QR Code.' };
  }
  if (coupon.quantity > 0 && coupon.usedCount >= coupon.quantity) {
    return { ok: false, reason: 'Cupom esgotado não pode receber QR Code.' };
  }
  return { ok: true };
}

// ============================================================================
// CONSTRUTOR UNIFICADO DE DESTINO + CONTEÚDO DO QR CODE
// ============================================================================

export interface StoreQrDataSources {
  storeSlug: string;
  storeName: string;
  storeDomains?: StoreDomainRecord[];
  settings: StoreSettings;
  products: Product[];
  categories: Category[];
  coupons: Coupon[];
  orders: Order[];
  fallbackOrigin?: string;
}

export interface ResolvedQrDestination {
  encodedContent: string;
  targetUrl: string | null;
  resourceType: string | null;
  resourceId: string | null;
  resourceLabel: string | null;
  contentErrors: QrValidationIssue[];
  contentWarnings: QrValidationIssue[];
  isDestinationAvailable: boolean;
}

export function resolveQrCodeContent(input: {
  qrType: QrCodeType;
  mode: QrCodeMode;
  shortCode?: string | null;
  payloadConfig: QrPayloadConfig;
  sources: StoreQrDataSources;
}): ResolvedQrDestination {
  const { qrType, mode, shortCode, payloadConfig, sources } = input;
  const { baseUrl } = resolveStorePublicBaseUrl({
    storeSlug: sources.storeSlug,
    storeDomains: sources.storeDomains,
    fallbackOrigin: sources.fallbackOrigin,
  });

  const errors: QrValidationIssue[] = [];
  const warnings: QrValidationIssue[] = [];
  let targetUrl: string | null = null;
  let encodedContent = '';
  let resourceType: string | null = qrType;
  let resourceId: string | null = null;
  let resourceLabel: string | null = sources.storeName;
  let isDestinationAvailable = true;

  const appendCampaign = (urlStr: string): string => {
    const tag = (payloadConfig.campaignTag || '').trim();
    if (!tag || !isSafeHttpUrl(urlStr)) return urlStr;
    try {
      const parsed = new URL(urlStr);
      parsed.searchParams.set('utm_source', 'qrcode');
      parsed.searchParams.set('utm_campaign', sanitizeFileSlug(tag));
      return parsed.toString();
    } catch {
      return urlStr;
    }
  };

  switch (qrType) {
    case 'site': {
      const preset = payloadConfig.sitePreset || 'home';
      const url = new URL(baseUrl);
      if (preset === 'offers') {
        url.searchParams.set('secao', 'ofertas');
        resourceLabel = `${sources.storeName} · Ofertas`;
      } else if (preset === 'releases') {
        url.searchParams.set('secao', 'lancamentos');
        resourceLabel = `${sources.storeName} · Lançamentos`;
      } else if (preset === 'bestsellers') {
        url.searchParams.set('secao', 'mais-vendidos');
        resourceLabel = `${sources.storeName} · Mais vendidos`;
      } else if (preset === 'contact') {
        url.searchParams.set('secao', 'contato');
        resourceLabel = `${sources.storeName} · Contato`;
      } else if (preset === 'reviews') {
        url.searchParams.set('secao', 'avaliacoes');
        resourceLabel = `${sources.storeName} · Avaliações`;
      } else if (preset === 'custom_page') {
        const slug = sanitizeFileSlug(payloadConfig.customPageSlug || '');
        if (!slug || !(payloadConfig.customPageSlug || '').trim()) {
          errors.push({
            code: 'CUSTOM_PAGE_REQUIRED',
            severity: 'error',
            message: 'Informe o slug da página personalizada do Editor Visual.',
          });
        } else {
          url.searchParams.set('pagina', slug);
          resourceLabel = `${sources.storeName} · /${slug}`;
        }
      } else {
        resourceLabel = `${sources.storeName} · Página inicial`;
      }
      targetUrl = appendCampaign(url.toString());
      encodedContent = targetUrl;
      break;
    }

    case 'product': {
      const product = sources.products.find((p) => p.id === payloadConfig.productId);
      resourceType = 'product';
      resourceId = payloadConfig.productId || null;

      if (!product) {
        isDestinationAvailable = false;
        resourceLabel = 'Produto indisponível ou removido';
        errors.push({
          code: 'PRODUCT_NOT_FOUND',
          severity: 'error',
          message: 'Selecione um produto ativo do catálogo. O produto vinculado não existe mais.',
        });
      } else {
        resourceLabel = product.name;
        if (!product.active) {
          isDestinationAvailable = false;
          errors.push({
            code: 'PRODUCT_INACTIVE',
            severity: 'error',
            message: `O produto "${product.name}" está inativo. Ative-o ou escolha outro produto.`,
          });
        }
        const action = payloadConfig.productAction || 'open_product';
        if (action === 'buy_whatsapp') {
          const price = product.promotionPrice && product.promotionPrice > 0 ? product.promotionPrice : product.price;
          const wa = buildWhatsAppQrUrl({
            countryCode: '55',
            phone: sources.settings.whatsapp,
            intent: 'custom',
            message: `Olá! Quero comprar o produto "${product.name}" (R$ ${price.toFixed(2).replace('.', ',')}) da ${sources.storeName}.`,
          });
          if (!wa.valid) {
            errors.push({
              code: 'STORE_WHATSAPP_MISSING',
              severity: 'error',
              message: wa.error || 'Configure o WhatsApp da loja para gerar compra direta.',
            });
          } else {
            targetUrl = wa.url;
            encodedContent = wa.url;
          }
        } else {
          const url = new URL(baseUrl);
          url.searchParams.set('produto', product.id);
          if (action === 'add_to_cart') {
            url.searchParams.set('acao', 'add-to-cart');
          }
          targetUrl = appendCampaign(url.toString());
          encodedContent = targetUrl;
        }
      }
      break;
    }

    case 'category': {
      const categoryName = (payloadConfig.categoryName || '').trim();
      resourceType = 'category';
      resourceId = categoryName || null;
      resourceLabel = categoryName || 'Categoria';

      const builtinPresets = new Set(['Destaques', 'Lançamentos', 'Mais Vendidos', 'Ofertas']);
      const existingCat = sources.categories.find(
        (c) => c.name.toLowerCase() === categoryName.toLowerCase()
      );

      if (!categoryName) {
        isDestinationAvailable = false;
        errors.push({
          code: 'CATEGORY_REQUIRED',
          severity: 'error',
          message: 'Selecione uma categoria para gerar o QR Code.',
        });
      } else if (!builtinPresets.has(categoryName) && (!existingCat || !existingCat.active)) {
        isDestinationAvailable = false;
        errors.push({
          code: 'CATEGORY_UNAVAILABLE',
          severity: 'error',
          message: `A categoria "${categoryName}" está inativa ou foi removida.`,
        });
      } else {
        const url = new URL(baseUrl);
        url.searchParams.set('categoria', categoryName);
        targetUrl = appendCampaign(url.toString());
        encodedContent = targetUrl;
      }
      break;
    }

    case 'pix': {
      resourceType = 'pix';
      resourceLabel = payloadConfig.pixMerchantName || sources.storeName || 'PIX';
      const pix = generatePixBrCode({
        pixKey: payloadConfig.pixKey || '',
        pixKeyType: payloadConfig.pixKeyType || 'random',
        merchantName: payloadConfig.pixMerchantName || sources.storeName,
        merchantCity: payloadConfig.pixCity || sources.settings.city || 'SAO PAULO',
        amount: payloadConfig.pixAmount,
        txId: payloadConfig.pixTxId,
        description: payloadConfig.pixDescription,
      });
      if (!pix.valid) {
        errors.push({
          code: 'INVALID_PIX',
          severity: 'error',
          message: pix.error || 'Chave PIX inválida.',
        });
      } else {
        encodedContent = pix.payload;
        targetUrl = null;
      }
      if (mode === 'dynamic') {
        warnings.push({
          code: 'PIX_STATIC_RECOMMENDED',
          severity: 'warning',
          message: 'Pagamentos PIX devem ser escaneados diretamente pelo app do banco. O código gerado usa o padrão BR Code direto.',
        });
      }
      break;
    }

    case 'instagram': {
      resourceType = 'instagram';
      const ig = buildInstagramUrl({
        username: payloadConfig.instagramUsername,
        url: payloadConfig.instagramUrl,
      });
      if (!ig.valid) {
        errors.push({
          code: 'INVALID_INSTAGRAM',
          severity: 'error',
          message: ig.error || 'Perfil do Instagram inválido.',
        });
      } else {
        resourceLabel = `@${ig.handle}`;
        targetUrl = ig.url;
        encodedContent = ig.url;
      }
      break;
    }

    case 'whatsapp': {
      resourceType = 'whatsapp';
      const wa = buildWhatsAppQrUrl({
        countryCode: payloadConfig.whatsappCountryCode || '55',
        phone: payloadConfig.whatsappPhone || sources.settings.whatsapp,
        intent: payloadConfig.whatsappIntent || 'place_order',
        message: payloadConfig.whatsappMessage,
      });
      if (!wa.valid) {
        errors.push({
          code: 'INVALID_WHATSAPP',
          severity: 'error',
          message: wa.error || 'Número de WhatsApp inválido.',
        });
      } else {
        resourceLabel = `+${wa.normalizedPhone}`;
        targetUrl = wa.url;
        encodedContent = wa.url;
      }
      break;
    }

    case 'coupon': {
      const coupon =
        sources.coupons.find((c) => c.id === payloadConfig.couponId) ||
        sources.coupons.find(
          (c) =>
            payloadConfig.couponCode &&
            c.code.toUpperCase() === payloadConfig.couponCode.toUpperCase()
        );
      resourceType = 'coupon';
      resourceId = coupon?.id || payloadConfig.couponId || null;

      if (!coupon) {
        isDestinationAvailable = false;
        resourceLabel = 'Cupom indisponível';
        errors.push({
          code: 'COUPON_NOT_FOUND',
          severity: 'error',
          message: 'Selecione um cupom ativo da loja. O cupom anterior foi removido.',
        });
      } else {
        resourceLabel = `${coupon.code} (${coupon.name})`;
        const check = isCouponSelectableForQr(coupon);
        if (!check.ok) {
          isDestinationAvailable = false;
          errors.push({
            code: 'COUPON_EXPIRED_OR_INACTIVE',
            severity: 'error',
            message: check.reason || 'Cupom expirado ou inativo.',
          });
        } else {
          const url = new URL(baseUrl);
          url.searchParams.set('cupom', coupon.code);
          url.searchParams.set('modo_cupom', payloadConfig.couponDestination || 'store_with_coupon');
          targetUrl = appendCampaign(url.toString());
          encodedContent = targetUrl;
        }
      }
      break;
    }

    case 'tracking': {
      resourceType = 'tracking';
      const trackingMode = payloadConfig.trackingMode || 'general';
      const origin = (
        sources.fallbackOrigin ||
        (typeof window !== 'undefined' && window.location?.origin ? window.location.origin : 'https://zapstore.app')
      ).replace(/\/+$/, '');
      if (trackingMode === 'specific_order') {
        const order = sources.orders.find((o) => o.id === payloadConfig.orderId);
        if (!order) {
          isDestinationAvailable = false;
          errors.push({
            code: 'ORDER_NOT_FOUND',
            severity: 'error',
            message: 'Selecione um pedido válido para gerar o QR Code de rastreio.',
          });
        } else {
          resourceId = order.id;
          resourceLabel = `Pedido #${order.id}`;
          targetUrl = `${origin}/loja/${sanitizeFileSlug(sources.storeSlug)}/pedido/${encodeURIComponent(order.id)}`;
          encodedContent = targetUrl;
        }
      } else {
        resourceLabel = 'Página de rastreio';
        const url = new URL(baseUrl);
        url.searchParams.set('secao', 'rastreio');
        targetUrl = appendCampaign(url.toString());
        encodedContent = targetUrl;
      }
      break;
    }

    case 'review': {
      resourceType = 'review';
      const target = payloadConfig.reviewTargetType || 'store';
      const url = new URL(baseUrl);
      url.searchParams.set('avaliacao', '1');
      if (target === 'product') {
        const product = sources.products.find((p) => p.id === payloadConfig.reviewProductId);
        if (!product) {
          isDestinationAvailable = false;
          errors.push({
            code: 'REVIEW_PRODUCT_MISSING',
            severity: 'error',
            message: 'Selecione o produto que será avaliado pelo cliente.',
          });
        } else {
          resourceId = product.id;
          resourceLabel = `Avaliação · ${product.name}`;
          url.searchParams.set('produto', product.id);
          targetUrl = appendCampaign(url.toString());
          encodedContent = targetUrl;
        }
      } else if (target === 'order') {
        const order = sources.orders.find((o) => o.id === payloadConfig.reviewOrderId);
        if (!order) {
          isDestinationAvailable = false;
          errors.push({
            code: 'REVIEW_ORDER_MISSING',
            severity: 'error',
            message: 'Selecione o pedido para direcionar o cliente à avaliação.',
          });
        } else {
          const origin = (
            sources.fallbackOrigin ||
            (typeof window !== 'undefined' && window.location?.origin ? window.location.origin : 'https://zapstore.app')
          ).replace(/\/+$/, '');
          resourceId = order.id;
          resourceLabel = `Avaliação · Pedido #${order.id}`;
          targetUrl = `${origin}/loja/${sanitizeFileSlug(sources.storeSlug)}/pedido/${encodeURIComponent(order.id)}?avaliacao=1`;
          encodedContent = targetUrl;
        }
      } else {
        resourceLabel = `Avaliação · ${sources.storeName}`;
        targetUrl = appendCampaign(url.toString());
        encodedContent = targetUrl;
      }
      break;
    }

    case 'contact': {
      resourceType = 'contact';
      resourceLabel = payloadConfig.contactStoreName || sources.storeName;
      const vcard = buildStoreVCard({
        storeName: payloadConfig.contactStoreName || sources.storeName,
        whatsapp: payloadConfig.contactWhatsapp || sources.settings.whatsapp,
        email: payloadConfig.contactEmail || sources.settings.contactEmail,
        website: payloadConfig.contactWebsite || baseUrl,
        address: payloadConfig.contactAddress,
        hours: payloadConfig.contactHours,
        instagram: payloadConfig.contactInstagram || sources.settings.instagramUrl,
        facebook: payloadConfig.contactFacebook || sources.settings.facebookUrl,
      });
      if (!vcard.valid) {
        errors.push({
          code: 'INVALID_CONTACT',
          severity: 'error',
          message: vcard.error || 'Dados de contato incompletos.',
        });
      } else {
        encodedContent = vcard.vcard;
        targetUrl = payloadConfig.contactWebsite || baseUrl;
      }
      break;
    }
  }

  // QR Code Dinâmico usa URL intermediária do SaaS quando há URL HTTP válida (exceto PIX BR Code e vCard direto)
  if (mode === 'dynamic' && qrType !== 'pix' && qrType !== 'contact' && targetUrl) {
    const code = (shortCode || '').trim() || 'preview';
    encodedContent = buildDynamicRedirectUrl(code, sources.fallbackOrigin);
  }

  return {
    encodedContent,
    targetUrl,
    resourceType,
    resourceId,
    resourceLabel,
    contentErrors: errors,
    contentWarnings: warnings,
    isDestinationAvailable,
  };
}

// ============================================================================
// VALIDAÇÃO DE CONTRASTE, LEGIBILIDADE E SEGURANÇA DE LOGO
// ============================================================================

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const safe = normalizeHexColor(hex, '#0F172A').slice(1);
  return {
    r: parseInt(safe.slice(0, 2), 16),
    g: parseInt(safe.slice(2, 4), 16),
    b: parseInt(safe.slice(4, 6), 16),
  };
}

export function getRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const channel = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function getContrastRatio(hexA: string, hexB: string): number {
  const l1 = getRelativeLuminance(hexA);
  const l2 = getRelativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

export function validateQrCodeConfiguration(input: {
  encodedContent: string;
  design: QrDesignConfig;
  contentErrors?: QrValidationIssue[];
  contentWarnings?: QrValidationIssue[];
}): QrValidationResult {
  const issues: QrValidationIssue[] = [
    ...(input.contentErrors || []),
    ...(input.contentWarnings || []),
  ];

  const { design, encodedContent } = input;
  const hasLogo = Boolean(design.logoUrl && design.logoSource !== 'none');
  const effectiveEcc: QrErrorCorrectionLevel = hasLogo ? 'H' : design.errorCorrectionLevel;

  if (!encodedContent.trim()) {
    issues.push({
      code: 'EMPTY_CONTENT',
      severity: 'error',
      message: 'Conteúdo do QR Code está vazio ou incompleto.',
    });
  }

  // Verifica contraste real do primeiro plano (e gradiente, quando ativo) contra o fundo
  const effectiveBg = design.transparentBg ? '#FFFFFF' : normalizeHexColor(design.bgColor, '#FFFFFF');
  const fgSamples: string[] =
    design.gradientType !== 'none'
      ? [
          normalizeHexColor(design.gradientStartColor, '#0F172A'),
          normalizeHexColor(design.gradientEndColor, '#0F172A'),
        ]
      : [normalizeHexColor(design.fgColor, '#0F172A')];

  const bgLum = getRelativeLuminance(effectiveBg);
  const minContrast = Math.min(...fgSamples.map((fg) => getContrastRatio(fg, effectiveBg)));
  const fgLums = fgSamples.map(getRelativeLuminance);
  const isInverted = fgLums.some((l) => l > bgLum + 0.04);

  if (isInverted && !design.allowInvertedColors) {
    issues.push({
      code: 'INVERTED_COLORS_BLOCKED',
      severity: 'error',
      message:
        'O código está mais claro que o fundo. Vários leitores de câmera falham com cores invertidas — ative a confirmação avançada ou use código escuro em fundo claro.',
    });
  } else if (isInverted && design.allowInvertedColors) {
    issues.push({
      code: 'INVERTED_COLORS_WARNING',
      severity: 'warning',
      message: 'Modo avançado com cores invertidas ativo. Teste em diferentes celulares antes de imprimir.',
    });
  }

  if (minContrast < 3.0) {
    issues.push({
      code: 'CRITICAL_LOW_CONTRAST',
      severity: 'error',
      message:
        design.gradientType !== 'none'
          ? `O gradiente reduziu o contraste para ${minContrast}:1 (mínimo recomendado: 4.5:1).`
          : `Contraste insuficiente (${minContrast}:1). Escureça o QR Code ou clareie o fundo.`,
    });
  } else if (minContrast < 4.5) {
    issues.push({
      code: 'LOW_CONTRAST',
      severity: 'warning',
      message:
        design.gradientType !== 'none'
          ? `Atenção: uma das cores do gradiente tem contraste moderado (${minContrast}:1).`
          : `Contraste moderado (${minContrast}:1). Recomenda-se ao menos 4.5:1 para leitura rápida.`,
    });
  }

  // Logo muito grande
  let logoTooLarge = false;
  if (hasLogo) {
    if (design.logoSizePercent > 30) {
      logoTooLarge = true;
      issues.push({
        code: 'LOGO_TOO_LARGE_ERROR',
        severity: 'error',
        message: 'A logo ocupa mais de 30% do QR Code e pode impedir a leitura. Reduza para até 24%.',
      });
    } else if (design.logoSizePercent > 24) {
      logoTooLarge = true;
      issues.push({
        code: 'LOGO_TOO_LARGE_WARNING',
        severity: 'warning',
        message: 'Logo grande (acima de 24%). Recomenda-se entre 16% e 22% com correção de erro H.',
      });
    }
  }

  // Margem (quiet zone) e proximidade da borda
  if (design.quietZone < 2) {
    issues.push({
      code: 'INSUFFICIENT_QUIET_ZONE',
      severity: 'warning',
      message: 'Margem livre (quiet zone) muito pequena. Recomenda-se ao menos 2 módulos ao redor do QR Code.',
    });
  }
  if (design.borderPreset !== 'none' && design.borderPadding < 10) {
    issues.push({
      code: 'BORDER_TOO_CLOSE',
      severity: 'warning',
      message: 'A borda está muito próxima dos módulos do QR Code. Aumente o espaçamento interno.',
    });
  }

  // Densidade
  const charLen = encodedContent.length;
  const densityLevel: 'low' | 'medium' | 'high' =
    charLen > 320 ? 'high' : charLen > 140 ? 'medium' : 'low';
  if (charLen > 360) {
    issues.push({
      code: 'HIGH_DENSITY',
      severity: 'warning',
      message:
        'QR Code muito denso devido ao tamanho do conteúdo. Considere usar QR Code Dinâmico ou encurtar a mensagem para facilitar a leitura.',
    });
  }

  const hasError = issues.some((i) => i.severity === 'error');
  const hasLowContrastWarning = issues.some(
    (i) => i.code === 'LOW_CONTRAST' || i.code === 'CRITICAL_LOW_CONTRAST'
  );
  const hasAnyWarning = issues.some((i) => i.severity === 'warning');

  let status: QrReadabilityStatus = 'excellent';
  let statusLabel = 'Excelente legibilidade';

  if (hasError) {
    status = 'invalid';
    statusLabel = 'Erro: QR Code inválido';
  } else if (logoTooLarge) {
    status = 'warning_large_logo';
    statusLabel = 'Atenção: logo muito grande';
  } else if (hasLowContrastWarning) {
    status = 'warning_low_contrast';
    statusLabel = 'Atenção: baixo contraste';
  } else if (hasAnyWarning || minContrast < 7) {
    status = 'adequate';
    statusLabel = 'Legibilidade adequada';
  }

  return {
    status,
    statusLabel,
    isValid: !hasError,
    contrastRatio: minContrast,
    effectiveEcc,
    densityLevel,
    issues,
  };
}

// ============================================================================
// SANITIZAÇÃO DE LOGO ENVIADA (PNG, JPG, WebP, SVG SEGURO — MÁX. 2MB)
// ============================================================================

export const MAX_QR_LOGO_BYTES = 2 * 1024 * 1024;
const ALLOWED_LOGO_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/svg+xml',
]);

export function sanitizeSvgMarkup(rawSvg: string): { ok: boolean; sanitized?: string; error?: string } {
  const trimmed = (rawSvg || '').trim();
  if (!/<svg[\s>]/i.test(trimmed)) {
    return { ok: false, error: 'Arquivo SVG inválido.' };
  }
  // Bloqueia scripts, manipuladores inline, foreignObject, objetos externos e esquemas perigosos
  const dangerousPatterns = [
    /<script[\s>]/i,
    /<foreignObject[\s>]/i,
    /<iframe[\s>]/i,
    /<object[\s>]/i,
    /<embed[\s>]/i,
    /\son[a-z]+\s*=/i,
    /javascript\s*:/i,
    /vbscript\s*:/i,
    /data\s*:\s*text\/html/i,
  ];
  for (const pattern of dangerousPatterns) {
    if (pattern.test(trimmed)) {
      return {
        ok: false,
        error: 'Este SVG contém scripts ou recursos ativos bloqueados por segurança. Use um SVG estático limpo ou PNG/WebP.',
      };
    }
  }
  return { ok: true, sanitized: trimmed };
}

export async function validateAndReadUploadedLogo(
  file: File
): Promise<{ ok: boolean; dataUrl?: string; error?: string }> {
  if (!ALLOWED_LOGO_MIMES.has(file.type)) {
    return {
      ok: false,
      error: 'Formato não permitido. Envie uma imagem PNG, JPG, WebP ou SVG estático.',
    };
  }
  if (file.size > MAX_QR_LOGO_BYTES) {
    return {
      ok: false,
      error: 'A imagem da logo excede o limite máximo de 2 MB.',
    };
  }

  if (file.type === 'image/svg+xml') {
    const text = await file.text();
    const check = sanitizeSvgMarkup(text);
    if (!check.ok || !check.sanitized) {
      return { ok: false, error: check.error };
    }
    const encoded = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(check.sanitized)}`;
    return { ok: true, dataUrl: encoded };
  }

  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result.startsWith('data:image/')) {
        resolve({ ok: false, error: 'Não foi possível ler a imagem selecionada.' });
        return;
      }
      resolve({ ok: true, dataUrl: result });
    };
    reader.onerror = () => resolve({ ok: false, error: 'Falha ao ler o arquivo da logo.' });
    reader.readAsDataURL(file);
  });
}
