import type {
  AllowedStoreFont,
  BuilderAnimationOverride,
  BuilderButtonClickEffect,
  BuilderButtonHoverEffect,
  BuilderButtonShape,
  BuilderDesignTokens,
  BuilderEffectPresetId,
  BuilderEffectsTokens,
  BuilderElementNode,
  BuilderElementType,
  BuilderImageStyle,
  BuilderPageNode,
  BuilderScrollEffectStyle,
  BuilderSectionNode,
  BuilderSystemPageKey,
  StoreBuilderDocument,
} from '../shared-types';
import {
  containsUnsafeHtmlOrJs,
  isAllowedStoreFont,
  isForbiddenVisualKey,
  isSafeHttpUrl,
  isValidHexColor,
  normalizeSlug,
} from './index.ts';

export const BUILDER_SCHEMA_VERSION = 1;
export const MAX_BUILDER_PAYLOAD_BYTES = 750_000;
export const MAX_BUILDER_PAGES = 20;
export const MAX_SECTIONS_PER_PAGE = 30;
export const MAX_ELEMENTS_PER_SECTION = 24;

export const BUILDER_SYSTEM_PAGE_KEYS: readonly BuilderSystemPageKey[] = [
  'home',
  'products',
  'categories',
  'about',
  'contact',
  'policies',
] as const;

export const ALLOWED_BUILDER_ELEMENT_TYPES: readonly BuilderElementType[] = [
  'store_header',
  'navigation_menu',
  'announcement_bar',
  'hero_banner',
  'store_footer',
  'breadcrumbs',
  'product_grid',
  'featured_product',
  'product_list',
  'category_showcase',
  'bestsellers',
  'deals_showcase',
  'promo_products',
  'buy_button',
  'new_arrivals',
  'heading',
  'text',
  'reveal_text',
  'image',
  'gallery',
  'video',
  'promo_banner',
  'testimonials',
  'reviews_showcase',
  'faq',
  'about_store',
  'contact_block',
  'promo_strip',
  'coupon_card',
  'offer_countdown',
  'cta_block',
  'store_benefits',
  'social_links',
  'columns',
  'container',
  'spacer',
  'divider',
  'grid_block',
  'custom_section',
] as const;

const ELEMENT_TYPE_SET = new Set<string>(ALLOWED_BUILDER_ELEMENT_TYPES);
const BUTTON_SHAPES = new Set<BuilderButtonShape>(['square', 'rounded', 'pill']);
const BUTTON_HOVER_EFFECTS = new Set<BuilderButtonHoverEffect>(['lift', 'darken', 'outline', 'glow']);
const BUTTON_CLICK_EFFECTS = new Set<BuilderButtonClickEffect>(['press', 'subtle', 'none']);
const IMAGE_STYLES = new Set<BuilderImageStyle>(['clean', 'bordered', 'elevated', 'soft']);
const HEADER_VARIANTS = new Set(['classic', 'centered', 'minimal', 'editorial', 'bold', 'shopify', 'izakaya']);
const FOOTER_VARIANTS = new Set(['classic', 'minimal', 'columns', 'dark', 'shopify', 'izakaya']);
const SECTION_WIDTHS = new Set(['contained', 'full', 'narrow']);
const SECTION_ALIGNMENTS = new Set(['left', 'center', 'right']);
const SECTION_LAYOUTS = new Set(['stack', 'grid-2', 'grid-3', 'grid-4', 'split']);
const SCROLL_EFFECT_STYLES = new Set<BuilderScrollEffectStyle>([
  'none',
  'fade-blur-up',
  'fade-up',
  'fade-in',
  'slide-left',
  'slide-right',
  'zoom-soft',
]);
const EFFECT_PRESET_IDS = new Set<BuilderEffectPresetId>([
  'editorial-blur',
  'subtle-clean',
  'cinematic',
  'minimal-fade',
  'off',
]);

export const DEFAULT_BUILDER_EFFECTS_TOKENS: BuilderEffectsTokens = {
  enabled: true,
  preset: 'editorial-blur',
  textRevealEnabled: true,
  elementRevealEnabled: true,
  elementEffect: 'fade-blur-up',
  blur: 10,
  yOffset: 24,
  duration: 0.78,
  stagger: 0.045,
  delay: 0,
  once: true,
  previewInEditor: true,
};
const EXTRA_FORBIDDEN_KEYS = new Set([
  '__proto__',
  'constructor',
  'prototype',
  'dangerouslysetinnerhtml',
  'innerhtml',
  'outerhtml',
  'eval',
  'function',
  'srcdoc',
]);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function clampNumber(val: unknown, fallback: number, min: number, max: number): number {
  const num = typeof val === 'number' && Number.isFinite(val) ? val : fallback;
  return Math.min(max, Math.max(min, num));
}

function safeHex(val: unknown, fallback: string): string {
  if (typeof val === 'string' && isValidHexColor(val)) {
    return val.trim().toUpperCase();
  }
  return fallback;
}

function safeFont(val: unknown, fallback: AllowedStoreFont): AllowedStoreFont {
  return isAllowedStoreFont(val) ? val : fallback;
}

export function isSafeBuilderLink(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.length > 2048 || containsUnsafeHtmlOrJs(trimmed)) return false;
  if (trimmed.startsWith('/') || trimmed.startsWith('#')) {
    return !/^\/\//.test(trimmed);
  }
  return isSafeHttpUrl(trimmed);
}

export function assertSafeBuilderJsonTree(value: unknown, path = 'builder', depth = 0): void {
  if (depth > 16) {
    throw new Error(`Profundidade máxima de JSON excedida em ${path}.`);
  }

  if (typeof value === 'string') {
    if (value.length > 10_000) {
      throw new Error(`Texto excede o limite máximo permitido em ${path}.`);
    }
    if (containsUnsafeHtmlOrJs(value)) {
      throw new Error(`Conteúdo HTML ou JavaScript não é permitido no editor (${path}).`);
    }
    return;
  }

  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      assertSafeBuilderJsonTree(value[i], `${path}[${i}]`, depth + 1);
    }
    return;
  }

  if (isPlainObject(value)) {
    for (const [key, nested] of Object.entries(value)) {
      const lowered = key.trim().toLowerCase();
      if (isForbiddenVisualKey(lowered) || EXTRA_FORBIDDEN_KEYS.has(lowered)) {
        throw new Error(`Campo "${key}" não é permitido por segurança na configuração visual.`);
      }
      // Valida campos de link/URL conhecidos
      if (
        typeof nested === 'string' &&
        nested.trim() !== '' &&
        /(url|href|link|src)$/i.test(key)
      ) {
        const isImageOrVideo = /(image|video|logo|banner|avatar|src|backgroundimage)/i.test(key);
        if (isImageOrVideo) {
          // Permite caminhos internos (/assets/...) ou URLs http(s) válidas; bloqueia javascript:/data:text/html
          const trimmed = nested.trim();
          const isInternalAsset = trimmed.startsWith('/') && !trimmed.startsWith('//');
          const isSafeDataImage =
            /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=\s]+$/i.test(trimmed);
          if (!isInternalAsset && !isSafeHttpUrl(trimmed) && !isSafeDataImage) {
            throw new Error(`URL de mídia inválida ou insegura em ${path}.${key}.`);
          }
        } else if (!isSafeBuilderLink(nested)) {
          throw new Error(`Link inválido ou inseguro em ${path}.${key}.`);
        }
      }
      assertSafeBuilderJsonTree(nested, `${path}.${key}`, depth + 1);
    }
  }
}

export function sanitizeBuilderTokens(raw: unknown): BuilderDesignTokens {
  const src = isPlainObject(raw) ? raw : {};
  const c = isPlainObject(src.colors) ? src.colors : {};
  const t = isPlainObject(src.typography) ? src.typography : {};
  const b = isPlainObject(src.buttons) ? src.buttons : {};
  const l = isPlainObject(src.layout) ? src.layout : {};

  const primary = safeHex(c.primary, '#1D4ED8');

  return {
    colors: {
      primary,
      secondary: safeHex(c.secondary, '#0F172A'),
      accent: safeHex(c.accent, '#10B981'),
      background: safeHex(c.background, '#FFFFFF'),
      surface: safeHex(c.surface, '#F8FAFC'),
      textPrimary: safeHex(c.textPrimary, '#0F172A'),
      textSecondary: safeHex(c.textSecondary, '#475569'),
      border: safeHex(c.border, '#E2E8F0'),
      success: safeHex(c.success, '#16A34A'),
      warning: safeHex(c.warning, '#D97706'),
      error: safeHex(c.error, '#DC2626'),
      ...(typeof c.scrollbarColor === 'string' && c.scrollbarColor.trim()
        ? { scrollbarColor: safeHex(c.scrollbarColor, primary) }
        : {}),
    },
    typography: {
      headingFont: safeFont(t.headingFont, 'Plus Jakarta Sans'),
      bodyFont: safeFont(t.bodyFont, 'DM Sans'),
      buttonFont: safeFont(t.buttonFont, 'Plus Jakarta Sans'),
      headingSize: clampNumber(t.headingSize, 36, 22, 64),
      subtitleSize: clampNumber(t.subtitleSize, 20, 14, 36),
      bodySize: clampNumber(t.bodySize, 15, 12, 22),
      headingWeight: ([300, 400, 500, 600, 700, 800].includes(Number(t.headingWeight))
        ? Number(t.headingWeight)
        : 700) as 300 | 400 | 500 | 600 | 700 | 800,
      bodyWeight: ([300, 400, 500, 600].includes(Number(t.bodyWeight))
        ? Number(t.bodyWeight)
        : 400) as 300 | 400 | 500 | 600,
      lineHeight: clampNumber(t.lineHeight, 1.55, 1.1, 2.0),
      letterSpacing: clampNumber(t.letterSpacing, -0.01, -0.05, 0.15),
    },
    buttons: {
      shape: BUTTON_SHAPES.has(b.shape as BuilderButtonShape)
        ? (b.shape as BuilderButtonShape)
        : 'rounded',
      radius: clampNumber(b.radius, 12, 0, 999),
      height: clampNumber(b.height, 44, 34, 64),
      paddingX: clampNumber(b.paddingX, 22, 10, 48),
      backgroundColor: safeHex(b.backgroundColor, primary),
      textColor: safeHex(b.textColor, '#FFFFFF'),
      borderColor: safeHex(b.borderColor, primary),
      borderWidth: clampNumber(b.borderWidth, 0, 0, 3),
      hoverEffect: BUTTON_HOVER_EFFECTS.has(b.hoverEffect as BuilderButtonHoverEffect)
        ? (b.hoverEffect as BuilderButtonHoverEffect)
        : 'lift',
      clickEffect: BUTTON_CLICK_EFFECTS.has(b.clickEffect as BuilderButtonClickEffect)
        ? (b.clickEffect as BuilderButtonClickEffect)
        : 'press',
    },
    layout: {
      maxWidth: clampNumber(l.maxWidth, 1280, 960, 1440),
      sectionGap: clampNumber(l.sectionGap, 24, 0, 96),
      marginX: clampNumber(l.marginX, 20, 8, 48),
      sectionPaddingY: clampNumber(l.sectionPaddingY, 40, 8, 96),
      productColumnsDesktop: ([2, 3, 4, 5].includes(Number(l.productColumnsDesktop))
        ? Number(l.productColumnsDesktop)
        : 4) as 2 | 3 | 4 | 5,
      productColumnsTablet: ([2, 3].includes(Number(l.productColumnsTablet))
        ? Number(l.productColumnsTablet)
        : 3) as 2 | 3,
      productColumnsMobile: ([1, 2].includes(Number(l.productColumnsMobile))
        ? Number(l.productColumnsMobile)
        : 2) as 1 | 2,
      productGap: clampNumber(l.productGap, 20, 8, 40),
      cardWidth: (['compact', 'standard', 'wide'].includes(String(l.cardWidth))
        ? String(l.cardWidth)
        : 'standard') as 'compact' | 'standard' | 'wide',
      cardRadius: clampNumber(l.cardRadius, 16, 0, 32),
      imageStyle: IMAGE_STYLES.has(l.imageStyle as BuilderImageStyle)
        ? (l.imageStyle as BuilderImageStyle)
        : 'clean',
      headerHeight: clampNumber(l.headerHeight, 72, 52, 108),
      headerVariant: (HEADER_VARIANTS.has(String(l.headerVariant))
        ? String(l.headerVariant)
        : 'classic') as BuilderDesignTokens['layout']['headerVariant'],
      footerVariant: (FOOTER_VARIANTS.has(String(l.footerVariant))
        ? String(l.footerVariant)
        : 'classic') as BuilderDesignTokens['layout']['footerVariant'],
    },
    ...(isPlainObject(src.effects)
      ? {
          effects: {
            enabled: src.effects.enabled !== false,
            preset: EFFECT_PRESET_IDS.has(src.effects.preset as BuilderEffectPresetId)
              ? (src.effects.preset as BuilderEffectPresetId)
              : DEFAULT_BUILDER_EFFECTS_TOKENS.preset,
            textRevealEnabled: src.effects.textRevealEnabled !== false,
            elementRevealEnabled: src.effects.elementRevealEnabled !== false,
            elementEffect: SCROLL_EFFECT_STYLES.has(
              src.effects.elementEffect as BuilderScrollEffectStyle
            )
              ? (src.effects.elementEffect as BuilderScrollEffectStyle)
              : DEFAULT_BUILDER_EFFECTS_TOKENS.elementEffect,
            blur: clampNumber(src.effects.blur, DEFAULT_BUILDER_EFFECTS_TOKENS.blur, 0, 20),
            yOffset: clampNumber(
              src.effects.yOffset,
              DEFAULT_BUILDER_EFFECTS_TOKENS.yOffset,
              0,
              48
            ),
            duration: clampNumber(
              src.effects.duration,
              DEFAULT_BUILDER_EFFECTS_TOKENS.duration,
              0.25,
              1.6
            ),
            stagger: clampNumber(
              src.effects.stagger,
              DEFAULT_BUILDER_EFFECTS_TOKENS.stagger,
              0.01,
              0.12
            ),
            delay: clampNumber(src.effects.delay, DEFAULT_BUILDER_EFFECTS_TOKENS.delay, 0, 0.8),
            once: src.effects.once !== false,
            previewInEditor: src.effects.previewInEditor !== false,
          },
        }
      : {}),
  };
}

function sanitizeAnimationOverride(raw: unknown): BuilderAnimationOverride | undefined {
  if (!isPlainObject(raw)) return undefined;
  const effectRaw = String(raw.effect || 'inherit');
  const effect =
    effectRaw === 'inherit' || SCROLL_EFFECT_STYLES.has(effectRaw as BuilderScrollEffectStyle)
      ? (effectRaw as BuilderAnimationOverride['effect'])
      : 'inherit';
  const delay =
    typeof raw.delay === 'number' && Number.isFinite(raw.delay)
      ? Math.min(1, Math.max(0, raw.delay))
      : undefined;
  return delay !== undefined ? { effect, delay } : { effect };
}

function sanitizeElementNode(raw: unknown, idx: number): BuilderElementNode {
  if (!isPlainObject(raw)) {
    throw new Error(`Elemento #${idx + 1} inválido.`);
  }
  const type = typeof raw.type === 'string' ? raw.type : '';
  if (!ELEMENT_TYPE_SET.has(type)) {
    throw new Error(`Tipo de componente não permitido: "${type}".`);
  }
  const id =
    typeof raw.id === 'string' && raw.id.trim().length > 0
      ? raw.id.trim().slice(0, 80)
      : `el-${idx + 1}`;
  const label =
    typeof raw.label === 'string' && raw.label.trim().length > 0
      ? raw.label.trim().slice(0, 80)
      : type;
  const vis = isPlainObject(raw.visibility) ? raw.visibility : {};
  const style = isPlainObject(raw.style) ? raw.style : {};
  const props = isPlainObject(raw.props) ? raw.props : {};

  return {
    id,
    type: type as BuilderElementType,
    label,
    hidden: Boolean(raw.hidden),
    locked: Boolean(raw.locked),
    visibility: {
      desktop: vis.desktop !== false,
      tablet: vis.tablet !== false,
      mobile: vis.mobile !== false,
    },
    props,
    style: {
      ...style,
      textColor:
        typeof style.textColor === 'string' && isValidHexColor(style.textColor)
          ? style.textColor.toUpperCase()
          : undefined,
      backgroundColor:
        typeof style.backgroundColor === 'string' && isValidHexColor(style.backgroundColor)
          ? style.backgroundColor.toUpperCase()
          : undefined,
      borderColor:
        typeof style.borderColor === 'string' && isValidHexColor(style.borderColor)
          ? style.borderColor.toUpperCase()
          : undefined,
      fontFamily: isAllowedStoreFont(style.fontFamily) ? style.fontFamily : undefined,
      animation: sanitizeAnimationOverride(style.animation),
    },
  };
}

function sanitizeSectionNode(raw: unknown, idx: number): BuilderSectionNode {
  if (!isPlainObject(raw)) {
    throw new Error(`Seção #${idx + 1} inválida.`);
  }
  const id =
    typeof raw.id === 'string' && raw.id.trim().length > 0
      ? raw.id.trim().slice(0, 80)
      : `sec-${idx + 1}`;
  const name =
    typeof raw.name === 'string' && raw.name.trim().length > 0
      ? raw.name.trim().slice(0, 80)
      : `Seção ${idx + 1}`;
  const kind =
    typeof raw.kind === 'string' && ELEMENT_TYPE_SET.has(raw.kind)
      ? (raw.kind as BuilderElementType)
      : 'custom_section';

  const vis = isPlainObject(raw.visibility) ? raw.visibility : {};
  const s = isPlainObject(raw.settings) ? raw.settings : {};
  const elementsRaw = Array.isArray(raw.elements) ? raw.elements : [];
  if (elementsRaw.length > MAX_ELEMENTS_PER_SECTION) {
    throw new Error(
      `Seção "${name}" excede o máximo de ${MAX_ELEMENTS_PER_SECTION} elementos.`
    );
  }

  return {
    id,
    name,
    kind,
    hidden: Boolean(raw.hidden),
    locked: Boolean(raw.locked),
    visibility: {
      desktop: vis.desktop !== false,
      tablet: vis.tablet !== false,
      mobile: vis.mobile !== false,
    },
    settings: {
      backgroundColor:
        typeof s.backgroundColor === 'string' &&
        (s.backgroundColor === 'transparent' || isValidHexColor(s.backgroundColor))
          ? s.backgroundColor
          : 'transparent',
      backgroundImageUrl:
        typeof s.backgroundImageUrl === 'string' && s.backgroundImageUrl.trim() !== ''
          ? s.backgroundImageUrl.trim()
          : null,
      backgroundOverlayOpacity: clampNumber(s.backgroundOverlayOpacity, 0, 0, 0.85),
      paddingTop: clampNumber(s.paddingTop, 28, 0, 120),
      paddingBottom: clampNumber(s.paddingBottom, 28, 0, 120),
      paddingX: clampNumber(s.paddingX, 20, 0, 64),
      width: (SECTION_WIDTHS.has(String(s.width)) ? String(s.width) : 'contained') as
        | 'contained'
        | 'full'
        | 'narrow',
      minHeight: clampNumber(s.minHeight, 0, 0, 720),
      alignment: (SECTION_ALIGNMENTS.has(String(s.alignment)) ? String(s.alignment) : 'left') as
        | 'left'
        | 'center'
        | 'right',
      layout: (SECTION_LAYOUTS.has(String(s.layout)) ? String(s.layout) : 'stack') as
        | 'stack'
        | 'grid-2'
        | 'grid-3'
        | 'grid-4'
        | 'split',
      gap: clampNumber(s.gap, 16, 0, 64),
      borderRadius: clampNumber(s.borderRadius, 0, 0, 40),
      borderBottom: Boolean(s.borderBottom),
      animation: sanitizeAnimationOverride(s.animation),
    },
    elements: elementsRaw.map((el, elIdx) => sanitizeElementNode(el, elIdx)),
  };
}

function sanitizePageNode(raw: unknown, idx: number): BuilderPageNode {
  if (!isPlainObject(raw)) {
    throw new Error(`Página #${idx + 1} inválida.`);
  }
  const id =
    typeof raw.id === 'string' && raw.id.trim().length > 0
      ? raw.id.trim().slice(0, 80)
      : `page-${idx + 1}`;
  const title =
    typeof raw.title === 'string' && raw.title.trim().length > 0
      ? raw.title.trim().slice(0, 80)
      : `Página ${idx + 1}`;
  const slugCandidate = normalizeSlug(typeof raw.slug === 'string' ? raw.slug : title);
  const slug = slugCandidate || `pagina-${idx + 1}`;
  const isSystem = Boolean(raw.isSystem);
  const systemKey =
    typeof raw.systemKey === 'string' &&
    BUILDER_SYSTEM_PAGE_KEYS.includes(raw.systemKey as BuilderSystemPageKey)
      ? (raw.systemKey as BuilderSystemPageKey)
      : undefined;

  const sectionsRaw = Array.isArray(raw.sections) ? raw.sections : [];
  if (sectionsRaw.length > MAX_SECTIONS_PER_PAGE) {
    throw new Error(`Página "${title}" excede o máximo de ${MAX_SECTIONS_PER_PAGE} seções.`);
  }

  return {
    id,
    slug,
    title,
    isSystem,
    systemKey,
    seoDescription:
      typeof raw.seoDescription === 'string' ? raw.seoDescription.trim().slice(0, 180) : undefined,
    sections: sectionsRaw.map((sec, sIdx) => sanitizeSectionNode(sec, sIdx)),
  };
}

export function validateAndSanitizeBuilderDocument(raw: unknown): StoreBuilderDocument {
  if (!isPlainObject(raw)) {
    throw new Error('Configuração do editor visual deve ser um objeto JSON válido.');
  }

  const serializedSize = JSON.stringify(raw).length;
  if (serializedSize > MAX_BUILDER_PAYLOAD_BYTES) {
    throw new Error(
      `Configuração do editor excede o limite permitido (${Math.round(MAX_BUILDER_PAYLOAD_BYTES / 1000)} KB).`
    );
  }

  // Varredura recursiva bloqueando HTML/JS, event handlers, chaves proibidas e URLs inseguras
  assertSafeBuilderJsonTree(raw, 'builder');

  const templateId =
    typeof raw.templateId === 'string' && raw.templateId.trim().length >= 2
      ? normalizeSlug(raw.templateId).slice(0, 64)
      : 'default-zapstore';
  const templateName =
    typeof raw.templateName === 'string' && raw.templateName.trim().length >= 2
      ? raw.templateName.trim().slice(0, 80)
      : 'Template Padrão — Atual';
  const templateVersion =
    typeof raw.templateVersion === 'string' && raw.templateVersion.trim().length >= 1
      ? raw.templateVersion.trim().slice(0, 20)
      : '1.0.0';

  const pagesRaw = Array.isArray(raw.pages) ? raw.pages : [];
  if (pagesRaw.length === 0) {
    throw new Error('A loja precisa ter ao menos a Página Inicial configurada.');
  }
  if (pagesRaw.length > MAX_BUILDER_PAGES) {
    throw new Error(`Limite máximo de ${MAX_BUILDER_PAGES} páginas excedido.`);
  }

  const pages = pagesRaw.map((p, idx) => sanitizePageNode(p, idx));

  // Garante existência da página inicial obrigatória
  const hasHome = pages.some((p) => p.systemKey === 'home' || p.slug === 'inicio' || p.slug === 'home');
  if (!hasHome) {
    throw new Error('A Página Inicial obrigatória não pode ser removida.');
  }

  // Evita slugs duplicados
  const seenSlugs = new Set<string>();
  for (const page of pages) {
    if (seenSlugs.has(page.slug)) {
      throw new Error(`Slug de página duplicado: "${page.slug}".`);
    }
    seenSlugs.add(page.slug);
  }

  return {
    schemaVersion: BUILDER_SCHEMA_VERSION,
    templateId,
    templateName,
    templateVersion,
    tokens: sanitizeBuilderTokens(raw.tokens),
    pages,
    updatedAt: new Date().toISOString(),
  };
}
