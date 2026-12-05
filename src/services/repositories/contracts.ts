import type {
  Category,
  Coupon,
  CustomerPoints,
  Order,
  OrderStatus,
  Product,
  Review,
  StoreSettings,
} from '@shared';

export interface StoreSettingsRepository {
  get(storeId: string): Promise<StoreSettings>;
  save(storeId: string, settings: StoreSettings): Promise<StoreSettings>;
}

export interface CatalogRepository {
  listProducts(storeId: string): Promise<Product[]>;
  saveProduct(storeId: string, product: Partial<Product>): Promise<Product[]>;
  deleteProduct(storeId: string, productId: string): Promise<Product[]>;
  listCategories(storeId: string): Promise<Category[]>;
  saveCategory(storeId: string, category: Partial<Category>): Promise<Category[]>;
  deleteCategory(storeId: string, categoryId: string): Promise<Category[]>;
}

export interface CouponRepository {
  list(storeId: string): Promise<Coupon[]>;
  save(storeId: string, coupon: Partial<Coupon>): Promise<Coupon[]>;
  delete(storeId: string, couponId: string): Promise<Coupon[]>;
}

export interface OrderRepository {
  list(storeId: string): Promise<Order[]>;
  create(storeId: string, order: Order): Promise<Order[]>;
  updateStatus(storeId: string, orderId: string, status: OrderStatus): Promise<Order[]>;
  updatePaymentStatus(
    storeId: string,
    orderId: string,
    paymentStatus: 'pending' | 'paid'
  ): Promise<Order[]>;
  clear(storeId: string): Promise<void>;
}

export interface ReviewRepository {
  list(storeId: string): Promise<Review[]>;
  add(storeId: string, review: Review): Promise<Review[]>;
  delete(storeId: string, reviewId: string): Promise<Review[]>;
}

export interface LoyaltyRepository {
  list(storeId: string): Promise<CustomerPoints[]>;
  saveAll(storeId: string, customers: CustomerPoints[]): Promise<CustomerPoints[]>;
}

export interface StoreRepositories {
  settings: StoreSettingsRepository;
  catalog: CatalogRepository;
  coupons: CouponRepository;
  orders: OrderRepository;
  reviews: ReviewRepository;
  loyalty: LoyaltyRepository;
}
