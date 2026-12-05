export interface VariationOption {
  id: string;
  name: string;
  priceDelta: number;
}

export interface VariationGroup {
  id: string;
  name: string;
  required: boolean;
  multiple: boolean;
  min?: number;
  max?: number;
  options: VariationOption[];
}

export interface SelectedOption {
  groupId: string;
  groupName: string;
  optionId: string;
  optionName: string;
  priceDelta: number;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  originalPrice?: number;
  image: string;
  categoryId: string;
  isAvailable: boolean;
  isFeatured: boolean;
  variations?: VariationGroup[];
  createdAt: Date;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  order: number;
}

export interface CartItem {
  id: string;
  product: Product;
  quantity: number;
  notes?: string;
  selectedOptions?: SelectedOption[];
  unitPrice: number;
}

export type PaymentMethod = 'pix' | 'dinheiro' | 'cartao' | 'outro';
export type PaymentStatus = 'pending' | 'paid';
export type DeliveryMethod = 'delivery' | 'pickup';

export interface Order {
  id: string;
  items: CartItem[];
  customerName: string;
  customerPhone: string;
  customerAddress?: string;
  total: number;
  status: 'pending' | 'confirmed' | 'preparing' | 'delivered' | 'cancelled';
  createdAt: Date;
  notes?: string;
  fulfillmentType?: 'now' | 'scheduled';
  scheduledFor?: string;
  deliveryMethod?: DeliveryMethod;
  paymentMethod?: PaymentMethod;
  paymentStatus?: PaymentStatus;
  pointsEarned?: number;
  pointsRedeemed?: number;
  pointsDiscount?: number;
}

export interface Coupon {
  id: string;
  code: string;
  discount: number;
  type: 'percentage' | 'fixed';
  isActive: boolean;
  expiresAt?: Date;
  minOrder?: number;
}

export interface GalleryImage {
  id: string;
  url: string;
  title: string;
  order: number;
}

export interface PromoBanner {
  id: string;
  title: string;
  imageUrl: string;
  link?: string;
  startDate?: string;
  endDate?: string;
  active: boolean;
}

export interface Review {
  id: string;
  productId: string;
  orderId?: string;
  customerName: string;
  rating: number;
  comment?: string;
  createdAt: Date;
}

export interface CustomerPoints {
  phone: string;
  points: number;
}

export interface DaySchedule {
  open: boolean;
  start: string;
  end: string;
}

export type WeekSchedule = Record<0 | 1 | 2 | 3 | 4 | 5 | 6, DaySchedule>;

export interface StoreSettings {
  name: string;
  description: string;
  logoUrl: string;
  bannerUrl: string;
  primaryColor: string;
  secondaryColor: string;
  whatsappNumber: string;
  address: string;
  openingHours: string;
  deliveryFee: number;
  minOrder: number;
  isOpen: boolean;
  instagram?: string;
  facebook?: string;
  schedule?: WeekSchedule;
  schedulingEnabled?: boolean;
  minLeadMinutes?: number;
  slotIntervalMinutes?: number;
  // Loyalty
  loyaltyEnabled?: boolean;
  pointsPerReal?: number;
  pointValue?: number; // R$ por ponto ao resgatar
  // Delivery methods
  pickupEnabled?: boolean;
  deliveryEnabled?: boolean;
  // Payment
  paymentMethods?: PaymentMethod[];
}

export interface AppState {
  products: Product[];
  categories: Category[];
  cart: CartItem[];
  orders: Order[];
  coupons: Coupon[];
  gallery: GalleryImage[];
  banners: PromoBanner[];
  reviews: Review[];
  customerPoints: CustomerPoints[];
  settings: StoreSettings;
  isAuthenticated: boolean;
}
