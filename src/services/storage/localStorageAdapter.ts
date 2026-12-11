export const STORAGE_KEYS = {
  ADMIN_AUTH: 'zap_admin_auth',
  SETTINGS: 'zap_settings',
  PRODUCTS: 'zap_products',
  CATEGORIES: 'zap_categories',
  ORDERS: 'zap_orders',
  COUPONS: 'zap_coupons',
  REVIEWS: 'zap_reviews',
  POINTS: 'zap_points',
  CRM_PROFILES: 'zap_crm_profiles',
  ADMIN_ORDER_SOUND: 'zap_admin_order_sound',
} as const;

export const localStorageAdapter = {
  getJson<T>(key: string, defaultValue: T): T {
    if (typeof window === 'undefined') return defaultValue;
    try {
      const saved = window.localStorage.getItem(key);
      if (!saved) return defaultValue;
      return JSON.parse(saved) as T;
    } catch {
      return defaultValue;
    }
  },

  setJson<T>(key: string, value: T): boolean {
    if (typeof window === 'undefined') return false;
    try {
      const serialized = JSON.stringify(value);
      if (window.localStorage.getItem(key) !== serialized) {
        window.localStorage.setItem(key, serialized);
      }
      return true;
    } catch {
      return false;
    }
  },

  getRaw(key: string): string | null {
    if (typeof window === 'undefined') return null;
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },

  setRaw(key: string, value: string): boolean {
    if (typeof window === 'undefined') return false;
    try {
      if (window.localStorage.getItem(key) !== value) {
        window.localStorage.setItem(key, value);
      }
      return true;
    } catch {
      return false;
    }
  },

  remove(key: string): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Ignore storage removal errors in restricted environments
    }
  },
};
