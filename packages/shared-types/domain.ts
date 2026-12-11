export enum OrderStatus {
  NOVO = 'Novo',
  EM_PREPARACAO = 'Em Preparação',
  SAIU_ENTREGA = 'Saiu para Entrega',
  CONCLUIDO = 'Concluído',
  CANCELADO = 'Cancelado',
}

export interface Banner {
  id: string;
  store_id?: string;
  imageUrl: string;
  link?: string;
  active: boolean;
}

export interface BusinessHours {
  day: string;
  open: string;
  close: string;
  closed: boolean;
}

export type LayoutType = 'grid' | 'list' | 'compact';

export interface StoreSettings {
  id: string;
  name: string;
  description: string;
  segment: string;
  subdomain: string;
  whatsapp: string;
  primaryColor: string;
  secondaryColor: string;
  backgroundColor: string;
  textColor: string;
  fontFamily: 'Inter' | 'Poppins' | 'Roboto' | 'Montserrat' | 'Open Sans';
  buttonRadius: number;
  cardRadius: number;
  showCategoryIcons: boolean;
  logoUrl: string;
  coverImageUrl?: string;
  qrCodeUrl: string;
  banners: Banner[];
  welcomeMessage: string;
  minOrderValue: number;
  businessHours: BusinessHours[];
  layoutType: LayoutType;
  // Localização
  address: string;
  zipCode: string;
  number: string;
  neighborhood: string;
  complement: string;
  landmark: string;
  state: string;
  city: string;
  showAddressOnFooter: boolean;
  // Social
  instagramUrl?: string;
  facebookUrl?: string;
  youtubeUrl?: string;
  contactEmail?: string;
  // Pagamento
  acceptCash: boolean;
  acceptDebit: boolean;
  debitFlags: string;
  acceptCredit: boolean;
  creditFlags: string;
  acceptPix: boolean;
  pixKey: string;
  pixType: string;
  acceptTicket: boolean;
  acceptOtherPayment: boolean;
  // Entrega
  deliveryMode: 'text' | 'daily' | '24h';
  allowsDelivery: boolean;
  allowsPickup: boolean;
  allowsOtherDelivery: boolean;
  // Estatísticas
  googleAnalyticsId?: string;
  facebookPixelId?: string;
  additionalHtml?: string;
  // Usuário
  adminFullName: string;
  adminBirthDate: string;
  adminDocType: 'CPF' | 'CNPJ';
  adminDocNumber: string;
  // Fidelidade
  loyaltyEnabled?: boolean;
  pointsPerReal?: number;
  pointValue?: number;
  // Upsell (Sacola, Checkout e Produto)
  upsell?: UpsellSettings;
  // Regras reais de entrega, frete e funcionamento
  deliveryRules?: DeliveryRulesConfig;
  // Impressora térmica & recibos
  receiptPrinter?: ThermalPrinterSettings;
}

export type ThermalPaperWidth = '58mm' | '80mm';
export type ThermalFontSize = 'compact' | 'normal' | 'large';
export type ReceiptTemplateMode = 'customer' | 'kitchen' | 'delivery';
export type AutoPrintTicketMode = 'customer' | 'kitchen' | 'both';

export interface ThermalPrinterSettings {
  paperWidth: ThermalPaperWidth;
  fontSize: ThermalFontSize;
  defaultMode: ReceiptTemplateMode;
  copies: number;
  autoPrintNewOrders: boolean;
  autoPrintMode: AutoPrintTicketMode;
  showLogo: boolean;
  showStoreDocument: boolean;
  showStoreAddress: boolean;
  showStoreWhatsapp: boolean;
  showItemPricesOnKitchen: boolean;
  showTrackingQrCode: boolean;
  headerNote: string;
  footerMessage: string;
  cutPaper: boolean;
  openCashDrawer: boolean;
  feedLines: number;
  serialBaudRate: number;
}

export interface ReceiptPrintRecord {
  id: string;
  orderId: string;
  customerName: string;
  mode: ReceiptTemplateMode | 'both';
  channel: 'browser' | 'serial';
  paperWidth: ThermalPaperWidth;
  copies: number;
  printedAt: string;
}

export type DeliveryFeeMode = 'fixed' | 'neighborhood' | 'distance';

export type ClosedStoreBehavior = 'block' | 'schedule' | 'allow';

export interface DeliveryNeighborhoodZone {
  id: string;
  name: string;
  fee: number;
  estimatedMinutes?: number;
  active: boolean;
}

export interface DeliveryDistanceTier {
  id: string;
  maxKm: number;
  fee: number;
  estimatedMinutes?: number;
}

export interface DeliveryRulesConfig {
  feeMode: DeliveryFeeMode;
  fixedFee: number;
  freeShippingThreshold: number;
  estimatedTimeMin: number;
  estimatedTimeMax: number;
  pickupEstimatedMinutes: number;
  storeLat?: number;
  storeLng?: number;
  maxDistanceKm?: number;
  neighborhoods: DeliveryNeighborhoodZone[];
  distanceTiers: DeliveryDistanceTier[];
  allowUnlistedNeighborhood: boolean;
  closedBehavior: ClosedStoreBehavior;
  scheduleSlotIntervalMinutes: number;
  scheduleAdvanceDays: number;
}

export interface UpsellSettings {
  enabled: boolean;
  title: string;
  subtitle: string;
  maxItems: number;
  showInCart: boolean;
  showInCheckout: boolean;
  showOnProductPage: boolean;
  discountPercent: number;
  featuredProductIds: string[];
}

export interface CustomerCrmProfile {
  phoneKey: string;
  name?: string;
  displayPhone?: string;
  notes?: string;
  tags: string[];
  lastContactedAt?: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  store_id: string;
  name: string;
  order_index: number;
  active: boolean;
  icon?: string;
}

export interface Coupon {
  id: string;
  store_id?: string;
  name: string;
  description: string;
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  maxDiscountValue?: number;
  quantity: number;
  usedCount: number;
  validUntilDate: string;
  validUntilTime: string;
  active: boolean;
}

export interface ModifierOption {
  id: string;
  name: string;
  price: number;
  colorHex?: string;
  sku?: string;
  inStock?: boolean;
}

export interface ModifierGroup {
  id: string;
  name: string;
  min: number;
  max: number;
  displayType?: 'buttons' | 'color_swatch';
  options: ModifierOption[];
}

export interface Product {
  id: string;
  store_id: string;
  name: string;
  description: string;
  price: number;
  promotionPrice?: number;
  imageUrl: string;
  active: boolean;
  category: string;
  modifiers: ModifierGroup[];
  ref?: string;
  brand?: string;
  manufacturer?: string;
  inStock?: boolean;
  badgeText?: string;
  onOffer?: boolean;
  isIntegrated?: boolean;
  isUpsellFeatured?: boolean;
  upsellProductIds?: string[];
  galleryUrls?: string[];
}

export interface ChosenModifier {
  groupName: string;
  optionName: string;
  price: number;
  colorHex?: string;
}

export interface CartItem extends Product {
  quantity: number;
  finalPrice: number;
  chosenModifiers: ChosenModifier[];
  observations: string;
}

export interface OrderItem {
  id?: string;
  productId?: string;
  name: string;
  price?: number;
  finalPrice?: number;
  quantity: number;
  imageUrl?: string;
  chosenModifiers?: ChosenModifier[];
  observations?: string;
}

export type OrderMethod = 'delivery' | 'pickup';

export interface OrderDeliveryLocation {
  lat: number;
  lng: number;
  accuracy?: number;
}

export interface CheckoutData {
  method: OrderMethod;
  customerName: string;
  customerPhone: string;
  neighborhood: string;
  zipCode: string;
  number: string;
  street: string;
  complement: string;
  landmark: string;
  city: string;
  state?: string;
  deliveryLocation?: OrderDeliveryLocation;
  paymentMethod: string;
  changeFor?: string;
  couponCode?: string;
  scheduledFor?: string;
}

export interface OrderDeliveryDetails {
  street?: string;
  number?: string;
  complement?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  landmark?: string;
}

export interface Order {
  id: string;
  store_id: string;
  storeSlug?: string;
  storeName?: string;
  storeWhatsapp?: string;
  storeLogoUrl?: string;
  storePrimaryColor?: string;
  customerName: string;
  customerPhone?: string;
  items: OrderItem[];
  totalValue: number;
  deliveryFee: number;
  discount: number;
  finalValue: number;
  method: OrderMethod;
  address?: string;
  deliveryDetails?: OrderDeliveryDetails;
  deliveryLocation?: OrderDeliveryLocation;
  paymentMethod: string;
  changeFor?: string;
  couponCode?: string;
  status: OrderStatus;
  createdAt: string;
  paymentStatus?: 'pending' | 'paid';
  pointsEarned?: number;
  pointsRedeemed?: number;
  pointsDiscount?: number;
  scheduledFor?: string;
  estimatedDeliveryText?: string;
  deliveryDistanceKm?: number;
}

export interface Review {
  id: string;
  store_id?: string;
  productId: string;
  productName?: string;
  orderId?: string;
  customerName: string;
  rating: number;
  comment?: string;
  createdAt: string;
}

export interface CustomerPoints {
  store_id?: string;
  phone: string;
  name?: string;
  points: number;
  totalSpent: number;
  ordersCount: number;
}

export const DAYS_WEEK = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];

export const INITIAL_HOURS: BusinessHours[] = DAYS_WEEK.map((day) => ({
  day,
  open: '08:00',
  close: '22:00',
  closed: false,
}));
