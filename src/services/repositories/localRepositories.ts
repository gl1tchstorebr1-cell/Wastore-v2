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
import { localStorageAdapter, STORAGE_KEYS } from '../storage/localStorageAdapter';
import type { StoreRepositories } from './contracts';

export interface LocalRepositoryDefaults {
  settings: StoreSettings;
  products: Product[];
  categories: Category[];
}

export function createLocalStoreRepositories(
  defaults: LocalRepositoryDefaults
): StoreRepositories {
  return {
    settings: {
      async get(_storeId: string) {
        return localStorageAdapter.getJson<StoreSettings>(STORAGE_KEYS.SETTINGS, defaults.settings);
      },
      async save(_storeId: string, settings: StoreSettings) {
        localStorageAdapter.setJson(STORAGE_KEYS.SETTINGS, settings);
        return settings;
      },
    },

    catalog: {
      async listProducts(_storeId: string) {
        return localStorageAdapter.getJson<Product[]>(STORAGE_KEYS.PRODUCTS, defaults.products);
      },
      async saveProduct(storeId: string, product: Partial<Product>) {
        const current = localStorageAdapter.getJson<Product[]>(STORAGE_KEYS.PRODUCTS, defaults.products);
        const exists = current.some((item) => item.id === product.id);
        const next = exists
          ? current.map((item) => (item.id === product.id ? { ...item, ...product } : item))
          : [...current, { ...product, store_id: product.store_id || storeId, id: product.id || Date.now().toString() } as Product];
        localStorageAdapter.setJson(STORAGE_KEYS.PRODUCTS, next);
        return next;
      },
      async deleteProduct(_storeId: string, productId: string) {
        const current = localStorageAdapter.getJson<Product[]>(STORAGE_KEYS.PRODUCTS, defaults.products);
        const next = current.filter((item) => item.id !== productId);
        localStorageAdapter.setJson(STORAGE_KEYS.PRODUCTS, next);
        return next;
      },
      async listCategories(_storeId: string) {
        return localStorageAdapter.getJson<Category[]>(STORAGE_KEYS.CATEGORIES, defaults.categories);
      },
      async saveCategory(storeId: string, category: Partial<Category>) {
        const current = localStorageAdapter.getJson<Category[]>(STORAGE_KEYS.CATEGORIES, defaults.categories);
        const exists = current.some((item) => item.id === category.id);
        const next = exists
          ? current.map((item) => (item.id === category.id ? { ...item, ...category } : item))
          : [...current, { ...category, store_id: category.store_id || storeId, id: category.id || Date.now().toString() } as Category];
        localStorageAdapter.setJson(STORAGE_KEYS.CATEGORIES, next);
        return next;
      },
      async deleteCategory(_storeId: string, categoryId: string) {
        const current = localStorageAdapter.getJson<Category[]>(STORAGE_KEYS.CATEGORIES, defaults.categories);
        const next = current.filter((item) => item.id !== categoryId);
        localStorageAdapter.setJson(STORAGE_KEYS.CATEGORIES, next);
        return next;
      },
    },

    coupons: {
      async list(_storeId: string) {
        return localStorageAdapter.getJson<Coupon[]>(STORAGE_KEYS.COUPONS, []);
      },
      async save(storeId: string, coupon: Partial<Coupon>) {
        const current = localStorageAdapter.getJson<Coupon[]>(STORAGE_KEYS.COUPONS, []);
        const exists = current.some((item) => item.id === coupon.id);
        const next = exists
          ? current.map((item) => (item.id === coupon.id ? { ...item, ...coupon } : item))
          : [...current, { ...coupon, store_id: coupon.store_id || storeId, id: coupon.id || Date.now().toString() } as Coupon];
        localStorageAdapter.setJson(STORAGE_KEYS.COUPONS, next);
        return next;
      },
      async delete(_storeId: string, couponId: string) {
        const current = localStorageAdapter.getJson<Coupon[]>(STORAGE_KEYS.COUPONS, []);
        const next = current.filter((item) => item.id !== couponId);
        localStorageAdapter.setJson(STORAGE_KEYS.COUPONS, next);
        return next;
      },
    },

    orders: {
      async list(_storeId: string) {
        return localStorageAdapter.getJson<Order[]>(STORAGE_KEYS.ORDERS, []);
      },
      async create(_storeId: string, order: Order) {
        const current = localStorageAdapter.getJson<Order[]>(STORAGE_KEYS.ORDERS, []);
        const next = [order, ...current];
        localStorageAdapter.setJson(STORAGE_KEYS.ORDERS, next);
        return next;
      },
      async updateStatus(_storeId: string, orderId: string, status: OrderStatus) {
        const current = localStorageAdapter.getJson<Order[]>(STORAGE_KEYS.ORDERS, []);
        const next = current.map((o) => (o.id === orderId ? { ...o, status } : o));
        localStorageAdapter.setJson(STORAGE_KEYS.ORDERS, next);
        return next;
      },
      async updatePaymentStatus(_storeId: string, orderId: string, paymentStatus: 'pending' | 'paid') {
        const current = localStorageAdapter.getJson<Order[]>(STORAGE_KEYS.ORDERS, []);
        const next = current.map((o) => (o.id === orderId ? { ...o, paymentStatus } : o));
        localStorageAdapter.setJson(STORAGE_KEYS.ORDERS, next);
        return next;
      },
      async clear(_storeId: string) {
        localStorageAdapter.setJson(STORAGE_KEYS.ORDERS, []);
      },
    },

    reviews: {
      async list(_storeId: string) {
        return localStorageAdapter.getJson<Review[]>(STORAGE_KEYS.REVIEWS, []);
      },
      async add(_storeId: string, review: Review) {
        const current = localStorageAdapter.getJson<Review[]>(STORAGE_KEYS.REVIEWS, []);
        const next = [review, ...current];
        localStorageAdapter.setJson(STORAGE_KEYS.REVIEWS, next);
        return next;
      },
      async delete(_storeId: string, reviewId: string) {
        const current = localStorageAdapter.getJson<Review[]>(STORAGE_KEYS.REVIEWS, []);
        const next = current.filter((r) => r.id !== reviewId);
        localStorageAdapter.setJson(STORAGE_KEYS.REVIEWS, next);
        return next;
      },
    },

    loyalty: {
      async list(_storeId: string) {
        return localStorageAdapter.getJson<CustomerPoints[]>(STORAGE_KEYS.POINTS, []);
      },
      async saveAll(_storeId: string, customers: CustomerPoints[]) {
        localStorageAdapter.setJson(STORAGE_KEYS.POINTS, customers);
        return customers;
      },
    },
  };
}
