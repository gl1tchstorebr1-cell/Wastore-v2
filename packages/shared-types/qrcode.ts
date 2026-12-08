export type QrCodeType =
  | 'site'
  | 'product'
  | 'category'
  | 'pix'
  | 'instagram'
  | 'whatsapp'
  | 'coupon'
  | 'tracking'
  | 'review'
  | 'contact';

export type QrCodeMode = 'static' | 'dynamic';

export type QrBodyStyle =
  | 'classic_square'
  | 'rounded_square'
  | 'dots'
  | 'circles'
  | 'soft_dots'
  | 'diamonds'
  | 'hexagons'
  | 'rounded_pixel'
  | 'organic'
  | 'minimalist'
  | 'geometric';

export type QrEyeFrameStyle = 'square' | 'rounded' | 'circle' | 'leaf' | 'cushion' | 'inset';

export type QrEyeBallStyle = 'square' | 'rounded' | 'circle' | 'diamond' | 'leaf' | 'star';

export type QrBorderPreset =
  | 'none'
  | 'square'
  | 'slightly_rounded'
  | 'rounded'
  | 'full_rounded'
  | 'capsule'
  | 'soft_shadow'
  | 'brand_color';

export type QrLogoShape = 'circle' | 'square' | 'rounded';

export type QrErrorCorrectionLevel = 'L' | 'M' | 'Q' | 'H';

export type QrExportFormat = 'png' | 'svg' | 'pdf' | 'webp';

export type QrGradientType = 'none' | 'linear' | 'radial';

export type QrReadabilityStatus =
  | 'excellent'
  | 'adequate'
  | 'warning_low_contrast'
  | 'warning_large_logo'
  | 'invalid';

export type QrSiteDestinationPreset =
  | 'home'
  | 'offers'
  | 'releases'
  | 'bestsellers'
  | 'contact'
  | 'reviews'
  | 'custom_page';

export type QrProductAction = 'open_product' | 'add_to_cart' | 'buy_whatsapp';

export type QrPixKeyType = 'cpf' | 'cnpj' | 'email' | 'phone' | 'random';

export type QrWhatsAppIntent =
  | 'product_question'
  | 'place_order'
  | 'support'
  | 'quote'
  | 'custom';

export type QrCouponDestination = 'store_with_coupon' | 'apply_discount' | 'copy_code';

export type QrReviewTargetType = 'store' | 'product' | 'order';

export interface QrPayloadConfig {
  // 1. Site
  sitePreset?: QrSiteDestinationPreset;
  customPageSlug?: string;
  // 2. Produto
  productId?: string;
  productAction?: QrProductAction;
  // 3. Categoria
  categoryName?: string;
  // 4. PIX
  pixKey?: string;
  pixKeyType?: QrPixKeyType;
  pixMerchantName?: string;
  pixCity?: string;
  pixAmount?: string;
  pixTxId?: string;
  pixDescription?: string;
  // 5. Instagram
  instagramUsername?: string;
  instagramUrl?: string;
  instagramPromoText?: string;
  // 6. WhatsApp
  whatsappCountryCode?: string;
  whatsappPhone?: string;
  whatsappIntent?: QrWhatsAppIntent;
  whatsappMessage?: string;
  // 7. Cupom
  couponId?: string;
  couponCode?: string;
  couponDestination?: QrCouponDestination;
  // 8. Rastreio
  trackingMode?: 'general' | 'specific_order';
  orderId?: string;
  // 9. Avaliação
  reviewTargetType?: QrReviewTargetType;
  reviewProductId?: string;
  reviewOrderId?: string;
  // 10. Contato (vCard)
  contactStoreName?: string;
  contactWhatsapp?: string;
  contactEmail?: string;
  contactWebsite?: string;
  contactAddress?: string;
  contactHours?: string;
  contactInstagram?: string;
  contactFacebook?: string;
  // Campanha
  campaignTag?: string;
}

export interface QrDesignConfig {
  // Cores
  fgColor: string;
  bgColor: string;
  transparentBg: boolean;
  eyeFrameColor: string;
  eyeBallColor: string;
  useCustomEyeColors: boolean;
  allowInvertedColors: boolean;
  // Gradiente
  gradientType: QrGradientType;
  gradientStartColor: string;
  gradientEndColor: string;
  gradientAngle: number;
  applyGradientToEyes: boolean;
  // Formato
  bodyStyle: QrBodyStyle;
  eyeFrameStyle: QrEyeFrameStyle;
  eyeBallStyle: QrEyeBallStyle;
  moduleThickness: number; // 0.65 a 1.0
  quietZone: number; // 1 a 8 módulos
  errorCorrectionLevel: QrErrorCorrectionLevel;
  // Logo
  logoUrl: string;
  logoSource: 'none' | 'brand' | 'upload';
  logoSizePercent: number; // 10 a 32 (% da largura do QR)
  logoMargin: number; // 0 a 16 px
  logoWhiteBackdrop: boolean;
  logoShape: QrLogoShape;
  logoTintColor?: string;
  // Borda
  borderPreset: QrBorderPreset;
  borderThickness: number; // 0 a 16 px
  borderRadius: number; // 0 a 64 px
  borderPadding: number; // 8 a 48 px
  borderColor: string;
  borderBgColor: string;
  borderShadow: boolean;
  borderOpacity: number; // 0.2 a 1.0
  // Texto
  labelEnabled: boolean;
  labelText: string;
  labelPosition: 'top' | 'bottom';
  labelColor: string;
  labelFontSize: number; // 12 a 28
  labelBold: boolean;
  // Exportação padrão
  exportFormat: QrExportFormat;
  exportSize: number;
  exportFileName: string;
}

export interface StoreQrCodeRecord {
  id: string;
  storeId: string;
  shortCode: string | null;
  name: string;
  qrType: QrCodeType;
  mode: QrCodeMode;
  isActive: boolean;
  targetUrl: string | null;
  encodedContent: string;
  payloadConfig: QrPayloadConfig;
  designConfig: QrDesignConfig;
  resourceType: string | null;
  resourceId: string | null;
  resourceLabel: string | null;
  campaignTag: string | null;
  scanCount: number;
  downloadCount: number;
  createdBy: string | null;
  createdByName: string | null;
  updatedBy: string | null;
  updatedByName: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface QrValidationIssue {
  code: string;
  severity: 'error' | 'warning' | 'info';
  message: string;
}

export interface QrValidationResult {
  status: QrReadabilityStatus;
  statusLabel: string;
  isValid: boolean;
  contrastRatio: number;
  effectiveEcc: QrErrorCorrectionLevel;
  densityLevel: 'low' | 'medium' | 'high';
  issues: QrValidationIssue[];
}

export interface QrRoleCapabilities {
  canView: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canDuplicate: boolean;
  canDownload: boolean;
  canDelete: boolean;
  canGenerateSpecificOrderQr: boolean;
  allowedReadTypes: QrCodeType[] | 'all';
}

export interface QrBusinessTemplate {
  id: string;
  name: string;
  subtitle: string;
  qrType: QrCodeType;
  defaultMode: QrCodeMode;
  badgeLabel: string;
  build: (context: QrTemplateHydrationContext) => {
    name: string;
    payloadConfig: QrPayloadConfig;
    designConfig: Partial<QrDesignConfig>;
  };
}

export interface QrTemplateHydrationContext {
  storeName: string;
  storeSlug: string;
  primaryColor: string;
  secondaryColor: string;
  logoUrl: string;
  whatsapp: string;
  instagramUrl: string;
  facebookUrl: string;
  email: string;
  address: string;
  city: string;
  pixKey: string;
  pixType: string;
  firstProductId?: string;
  firstProductName?: string;
  firstCategoryName?: string;
  firstActiveCouponId?: string;
  firstActiveCouponCode?: string;
}
