import type { AllowedStoreFont } from './saas.ts';

export type BuilderDeviceMode = 'desktop' | 'tablet' | 'mobile';

export type BuilderSaveState =
  | 'saved'
  | 'pending'
  | 'saving'
  | 'error'
  | 'published';

export type BuilderTemplateCategory =
  | 'Moderno'
  | 'Minimalista'
  | 'Elegante'
  | 'Premium'
  | 'Colorido'
  | 'Tecnológico'
  | 'Comercial'
  | 'Promocional';

export type BuilderElementCategory =
  | 'structure'
  | 'commerce'
  | 'content'
  | 'marketing'
  | 'organization';

export type BuilderElementType =
  // Estrutura da loja
  | 'store_header'
  | 'navigation_menu'
  | 'announcement_bar'
  | 'hero_banner'
  | 'store_footer'
  | 'breadcrumbs'
  // Produtos e vendas
  | 'product_grid'
  | 'featured_product'
  | 'product_list'
  | 'category_showcase'
  | 'bestsellers'
  | 'deals_showcase'
  | 'promo_products'
  | 'buy_button'
  | 'new_arrivals'
  // Conteúdo e apresentação
  | 'heading'
  | 'text'
  | 'reveal_text'
  | 'image'
  | 'gallery'
  | 'video'
  | 'promo_banner'
  | 'testimonials'
  | 'reviews_showcase'
  | 'faq'
  | 'about_store'
  | 'contact_block'
  // Marketing
  | 'promo_strip'
  | 'coupon_card'
  | 'offer_countdown'
  | 'cta_block'
  | 'store_benefits'
  | 'social_links'
  // Organização
  | 'columns'
  | 'container'
  | 'spacer'
  | 'divider'
  | 'grid_block'
  | 'custom_section';

export type BuilderSystemPageKey =
  | 'home'
  | 'products'
  | 'categories'
  | 'about'
  | 'contact'
  | 'policies';

export interface BuilderDeviceVisibility {
  desktop: boolean;
  tablet: boolean;
  mobile: boolean;
}

export interface BuilderColorTokens {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  surface: string;
  textPrimary: string;
  textSecondary: string;
  border: string;
  success: string;
  warning: string;
  error: string;
  scrollbarColor?: string;
}

export interface BuilderTypographyTokens {
  headingFont: AllowedStoreFont;
  bodyFont: AllowedStoreFont;
  buttonFont: AllowedStoreFont;
  headingSize: number; // px (22..64)
  subtitleSize: number; // px (16..34)
  bodySize: number; // px (13..20)
  headingWeight: 300 | 400 | 500 | 600 | 700 | 800;
  bodyWeight: 300 | 400 | 500 | 600;
  lineHeight: number; // 1.1..2.0
  letterSpacing: number; // -0.05..0.15 em
}

export type BuilderButtonShape = 'square' | 'rounded' | 'pill';
export type BuilderButtonHoverEffect = 'lift' | 'darken' | 'outline' | 'glow';
export type BuilderButtonClickEffect = 'press' | 'subtle' | 'none';

export interface BuilderButtonTokens {
  shape: BuilderButtonShape;
  radius: number; // 0..999
  height: number; // 36..60
  paddingX: number; // 12..40
  backgroundColor: string;
  textColor: string;
  borderColor: string;
  borderWidth: number; // 0..3
  hoverEffect: BuilderButtonHoverEffect;
  clickEffect: BuilderButtonClickEffect;
}

export type BuilderImageStyle = 'clean' | 'bordered' | 'elevated' | 'soft';

export interface BuilderLayoutTokens {
  maxWidth: number; // 960..1440
  sectionGap: number; // 0..96
  marginX: number; // 12..48
  sectionPaddingY: number; // 12..96
  productColumnsDesktop: 2 | 3 | 4 | 5;
  productColumnsTablet: 2 | 3;
  productColumnsMobile: 1 | 2;
  productGap: number; // 8..40
  cardWidth: 'compact' | 'standard' | 'wide';
  cardRadius: number; // 0..32
  imageStyle: BuilderImageStyle;
  headerHeight: number; // 56..104
  headerVariant: 'classic' | 'centered' | 'minimal' | 'editorial' | 'bold' | 'shopify' | 'izakaya';
  footerVariant: 'classic' | 'minimal' | 'columns' | 'dark' | 'shopify' | 'izakaya';
}

export type BuilderScrollEffectStyle =
  | 'none'
  | 'fade-blur-up'
  | 'fade-up'
  | 'fade-in'
  | 'slide-left'
  | 'slide-right'
  | 'zoom-soft';

export type BuilderEffectPresetId =
  | 'editorial-blur'
  | 'subtle-clean'
  | 'cinematic'
  | 'minimal-fade'
  | 'off';

export interface BuilderEffectsTokens {
  enabled: boolean;
  preset: BuilderEffectPresetId;
  textRevealEnabled: boolean;
  elementRevealEnabled: boolean;
  elementEffect: BuilderScrollEffectStyle;
  blur: number; // px (0..20)
  yOffset: number; // px (0..48)
  duration: number; // seconds (0.25..1.6)
  stagger: number; // seconds (0.01..0.12)
  delay: number; // seconds (0..0.8)
  once: boolean;
  previewInEditor: boolean;
}

export interface BuilderAnimationOverride {
  effect: 'inherit' | BuilderScrollEffectStyle;
  delay?: number; // seconds (0..1)
}

export interface BuilderDesignTokens {
  colors: BuilderColorTokens;
  typography: BuilderTypographyTokens;
  buttons: BuilderButtonTokens;
  layout: BuilderLayoutTokens;
  effects?: BuilderEffectsTokens;
}

export interface BuilderElementStyle {
  textColor?: string;
  backgroundColor?: string;
  borderColor?: string;
  borderWidth?: number;
  borderRadius?: number;
  fontSize?: number;
  fontWeight?: 400 | 500 | 600 | 700 | 800;
  fontFamily?: AllowedStoreFont;
  lineHeight?: number;
  letterSpacing?: number;
  textAlign?: 'left' | 'center' | 'right';
  paddingY?: number;
  paddingX?: number;
  marginBottom?: number;
  height?: number;
  aspectRatio?: 'auto' | '16/9' | '4/3' | '1/1' | '21/9' | '3/4';
  objectFit?: 'cover' | 'contain' | 'fill';
  objectPosition?: 'center' | 'top' | 'bottom' | 'left' | 'right';
  buttonShape?: BuilderButtonShape;
  buttonSize?: 'sm' | 'md' | 'lg';
  hoverEffect?: BuilderButtonHoverEffect;
  shadow?: 'none' | 'sm' | 'md' | 'lg';
  animation?: BuilderAnimationOverride;
}

export interface BuilderElementNode {
  id: string;
  type: BuilderElementType;
  label: string;
  hidden?: boolean;
  locked?: boolean;
  visibility: BuilderDeviceVisibility;
  props: Record<string, unknown>;
  style: BuilderElementStyle;
}

export interface BuilderSectionSettings {
  backgroundColor: string;
  backgroundImageUrl?: string | null;
  backgroundOverlayOpacity?: number; // 0..0.85
  paddingTop: number; // 0..120
  paddingBottom: number; // 0..120
  paddingX: number; // 0..64
  width: 'contained' | 'full' | 'narrow';
  minHeight?: number; // 0..720
  alignment: 'left' | 'center' | 'right';
  layout: 'stack' | 'grid-2' | 'grid-3' | 'grid-4' | 'split';
  gap: number; // 0..64
  borderRadius?: number;
  borderBottom?: boolean;
  animation?: BuilderAnimationOverride;
}

export interface BuilderSectionNode {
  id: string;
  name: string;
  kind: BuilderElementType | 'custom_section';
  hidden: boolean;
  locked: boolean;
  visibility: BuilderDeviceVisibility;
  settings: BuilderSectionSettings;
  elements: BuilderElementNode[];
}

export interface BuilderPageNode {
  id: string;
  slug: string;
  title: string;
  isSystem: boolean;
  systemKey?: BuilderSystemPageKey;
  seoDescription?: string;
  sections: BuilderSectionNode[];
}

export interface StoreBuilderDocument {
  schemaVersion: number;
  templateId: string;
  templateName: string;
  templateVersion: string;
  tokens: BuilderDesignTokens;
  pages: BuilderPageNode[];
  updatedAt: string;
}

export interface BuilderTemplateDefinition {
  id: string;
  name: string;
  description: string;
  shortDescription: string;
  category: BuilderTemplateCategory;
  tags: string[];
  previewAccent: string;
  previewSecondary: string;
  previewBackground: string;
  previewSurface: string;
  previewImageUrl?: string;
  mobileOptimized: boolean;
  isDefaultTemplate?: boolean;
  featured?: boolean;
  niche?: string;
  createdAt: string;
  version: string;
  highlights: string[];
  createDocument: (storeMeta?: {
    storeName?: string;
    logoUrl?: string | null;
    tagline?: string;
  }) => StoreBuilderDocument;
}

export interface StoreBuilderVersionSummary {
  id: string;
  storeId: string;
  versionNumber: number;
  source: 'publish' | 'template_apply' | 'restore' | 'manual_snapshot';
  label: string;
  templateId: string;
  createdBy: string | null;
  createdAt: string;
}

export interface StoreBuilderStateResponse {
  storeId: string;
  activeTemplateId: string;
  templateVersion: string;
  draftConfig: StoreBuilderDocument | null;
  publishedConfig: StoreBuilderDocument | null;
  draftVersion: number;
  publishedVersion: number;
  draftUpdatedAt: string | null;
  publishedAt: string | null;
  hasUnpublishedChanges: boolean;
  versions: StoreBuilderVersionSummary[];
}

export type BuilderSelectionTarget =
  | { kind: 'section'; pageId: string; sectionId: string }
  | { kind: 'element'; pageId: string; sectionId: string; elementId: string }
  | null;
