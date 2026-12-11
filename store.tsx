import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import {
  StoreSettings,
  Product,
  Order,
  OrderStatus,
  INITIAL_HOURS,
  Category,
  Coupon,
  CartItem,
  Banner,
  Review,
  CustomerPoints,
  CustomerCrmProfile,
} from './types';
import { localStorageAdapter, STORAGE_KEYS } from './src/services/storage/localStorageAdapter';
import {
  applyCustomerPointsDelta,
  applyOrderToCustomerPoints,
  calculateEarnedPoints,
  calculateProductRating,
  DEFAULT_DELIVERY_RULES,
  DEFAULT_UPSELL_SETTINGS,
  generateOrderCode,
  normalizeCustomerPhoneKey,
} from './packages/business-rules';
import { sanitizeDeliveryLocation } from './packages/validation';
import {
  frontendCommerceService,
  type AdminCommercePayload,
  type PublicCommercePayload,
} from './src/services/commerce/commerceService';

interface AppContextType {
  settings: StoreSettings;
  products: Product[];
  categories: Category[];
  orders: Order[];
  coupons: Coupon[];
  cart: CartItem[];
  reviews: Review[];
  customerPoints: CustomerPoints[];
  crmProfiles: CustomerCrmProfile[];
  addToCart: (item: CartItem) => void;
  removeFromCart: (index: number) => void;
  updateCartQty: (index: number, delta: number) => void;
  clearCart: () => void;
  saveProduct: (product: Partial<Product>) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  saveCategory: (category: Partial<Category>) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  saveCoupon: (coupon: Partial<Coupon>) => Promise<void>;
  deleteCoupon: (id: string) => Promise<void>;
  saveSettings: (newSettings: StoreSettings) => Promise<void>;
  replaceCatalogFromTemplate: (payload: {
    categories: Category[];
    products: Product[];
    banners?: Banner[];
    segment?: string;
    reviews?: Review[];
  }) => Promise<void>;
  createOrder: (order: Partial<Order>) => Promise<void>;
  updateOrderStatus: (id: string, status: OrderStatus) => Promise<void>;
  updateOrderPayment: (id: string, status: 'pending' | 'paid') => Promise<void>;
  clearOrders: () => Promise<void>;
  addReview: (review: Omit<Review, 'id' | 'createdAt'>) => Promise<void>;
  deleteReview: (id: string) => Promise<void>;
  getProductRating: (productId: string) => { avg: number; count: number };
  adjustCustomerPoints: (phone: string, delta: number, name?: string) => void;
  saveCustomerCrmProfile: (
    profile: Omit<CustomerCrmProfile, 'updatedAt'> & { updatedAt?: string }
  ) => void;
  markCustomerContacted: (phoneKey: string, name?: string, displayPhone?: string) => void;
  deleteCustomerCrmProfile: (phoneKey: string) => void;
  isLoggedIn: boolean;
  login: (u: string, p: string) => boolean;
  logout: () => void;
  orderNotifications: Order[];
  dismissOrderNotification: (id: string) => void;
  clearOrderNotifications: () => void;
  orderSoundEnabled: boolean;
  toggleOrderSound: () => void;
  bindRemoteSession: (session: { storeId: string; accessToken: string } | null) => void;
  hydrateFromRemote: (payload: PublicCommercePayload | AdminCommercePayload) => void;
  receiveRealtimeOrder: (order: Order, notifyIfNew?: boolean) => void;
  receiveOrdersCleared: () => void;
}


const AppContext = createContext<AppContextType | undefined>(undefined);

const LEGACY_BURGER_ASSET_PATTERNS = [
  'photo-1594212699903-ec8a3eca50f5',
  'photo-1568901346375-23c9450c58cd',
  'photo-1550547660-d9450f859349',
];

export const isLegacyBurgerLabAssetUrl = (url?: string | null): boolean => {
  if (!url) return false;
  const normalized = url.trim().toLowerCase();
  return LEGACY_BURGER_ASSET_PATTERNS.some((pattern) => normalized.includes(pattern));
};

export const sanitizeStoreLogoUrl = (url?: string | null): string => {
  if (!url || !url.trim()) return '';
  if (isLegacyBurgerLabAssetUrl(url)) return '';
  return url.trim();
};

const sanitizeHydratedSettings = (raw: StoreSettings): StoreSettings => {
  const next: StoreSettings = { ...INITIAL_SETTINGS, ...raw };

  if (isLegacyBurgerLabAssetUrl(next.logoUrl)) {
    next.logoUrl = '';
  }
  if (isLegacyBurgerLabAssetUrl(next.coverImageUrl)) {
    next.coverImageUrl = '';
  }
  if (next.name?.trim().toLowerCase() === 'burger lab') {
    next.name = 'Minha Loja';
  }
  if (next.subdomain?.trim().toLowerCase() === 'burgerlab') {
    next.subdomain = 'minha-loja';
  }
  if (next.contactEmail?.trim().toLowerCase() === 'fome@burgerlab.com') {
    next.contactEmail = 'contato@sualoja.com.br';
  }
  if (next.pixKey?.trim().toLowerCase() === 'fome@burgerlab.com') {
    next.pixKey = '';
  }
  if (next.adminFullName?.trim().toLowerCase() === 'chef burger') {
    next.adminFullName = 'Responsável da Loja';
  }
  if (next.welcomeMessage?.toLowerCase().includes('burger lab')) {
    next.welcomeMessage = 'Olá! Bem-vindo à nossa loja. Como podemos ajudar?';
  }
  if (next.description?.trim() === 'Experiência gastronômica em cada mordida!') {
    next.description = 'Catálogo online com atendimento direto pelo WhatsApp.';
  }

  return next;
};

// Categorias iniciais neutras para lojas em modo local
const INITIAL_CATEGORIES: Category[] = [
  { id: 'cat_1', store_id: '1', name: 'Destaques', order_index: 1, active: true },
  { id: 'cat_2', store_id: '1', name: 'Lançamentos', order_index: 2, active: true },
  { id: 'cat_3', store_id: '1', name: 'Mais Vendidos', order_index: 3, active: true },
  { id: 'cat_4', store_id: '1', name: 'Ofertas', order_index: 4, active: true },
];

const INITIAL_BANNERS: Banner[] = [];

const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'p1',
    store_id: '1',
    category: 'Destaques',
    name: 'Produto Destaque 01',
    description: 'Exemplo de produto configurável com preço promocional, variações e envio rápido pelo WhatsApp.',
    price: 149.90,
    imageUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
    active: true,
    modifiers: [],
    ref: 'PRD-01',
    onOffer: true,
    promotionPrice: 119.90,
  },
  {
    id: 'p2',
    store_id: '1',
    category: 'Lançamentos',
    name: 'Produto Lançamento 02',
    description: 'Personalize nome, fotos, categorias e variações diretamente pelo painel administrativo.',
    price: 89.90,
    imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
    active: true,
    modifiers: [],
    ref: 'PRD-02',
  },
  {
    id: 'p3',
    store_id: '1',
    category: 'Mais Vendidos',
    name: 'Produto Essencial 03',
    description: 'Item de demonstração pronto para ser substituído pelo catálogo real do seu estabelecimento.',
    price: 199.00,
    imageUrl: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80',
    active: true,
    modifiers: [],
    ref: 'PRD-03',
  },
  {
    id: 'p4',
    store_id: '1',
    category: 'Ofertas',
    name: 'Kit Promocional 04',
    description: 'Combo especial com desconto aplicado direto na vitrine e fechamento rápido no WhatsApp.',
    price: 129.90,
    imageUrl: 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=800&q=80',
    active: true,
    modifiers: [],
    ref: 'PRD-04',
    onOffer: true,
    promotionPrice: 99.90,
  },
];

const INITIAL_SETTINGS: StoreSettings = {
  id: '1',
  name: 'Minha Loja',
  description: 'Catálogo online com atendimento direto pelo WhatsApp.',
  segment: 'Varejo',
  subdomain: 'minha-loja',
  whatsapp: '5511999999999',
  primaryColor: '#1D4ED8',
  secondaryColor: '#F3F4F6',
  backgroundColor: '#FFFFFF',
  textColor: '#111827',
  fontFamily: 'Inter',
  buttonRadius: 12,
  cardRadius: 24,
  showCategoryIcons: true,
  logoUrl: '',
  coverImageUrl: '',
  qrCodeUrl: '',
  banners: INITIAL_BANNERS,
  welcomeMessage: 'Olá! Bem-vindo à nossa loja. Como podemos ajudar?',
  minOrderValue: 0,
  businessHours: INITIAL_HOURS,
  layoutType: 'grid',
  address: 'Av. Paulista',
  zipCode: '01310-100',
  number: '1000',
  neighborhood: 'Bela Vista',
  complement: 'Sala 10',
  landmark: '',
  state: 'São Paulo',
  city: 'São Paulo',
  showAddressOnFooter: true,
  instagramUrl: '',
  facebookUrl: '',
  youtubeUrl: '',
  contactEmail: 'contato@sualoja.com.br',
  acceptCash: true,
  acceptDebit: true,
  debitFlags: 'Visa, Mastercard, Elo',
  acceptCredit: true,
  creditFlags: 'Visa, Mastercard, Elo',
  acceptPix: true,
  pixKey: '',
  pixType: 'Email',
  acceptTicket: false,
  acceptOtherPayment: false,
  deliveryMode: 'daily',
  allowsDelivery: true,
  allowsPickup: true,
  allowsOtherDelivery: false,
  adminFullName: 'Responsável da Loja',
  adminBirthDate: '',
  adminDocType: 'CPF',
  adminDocNumber: '',
  loyaltyEnabled: true,
  pointsPerReal: 1,
  pointValue: 0.1,
  upsell: DEFAULT_UPSELL_SETTINGS,
  deliveryRules: DEFAULT_DELIVERY_RULES,
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isLoggedIn, setIsLoggedIn] = useState(() => localStorageAdapter.getRaw(STORAGE_KEYS.ADMIN_AUTH) === 'true');
  const [settings, setSettings] = useState<StoreSettings>(() =>
    sanitizeHydratedSettings(localStorageAdapter.getJson(STORAGE_KEYS.SETTINGS, INITIAL_SETTINGS))
  );
  const [products, setProducts] = useState<Product[]>(() => localStorageAdapter.getJson(STORAGE_KEYS.PRODUCTS, INITIAL_PRODUCTS));
  const [categories, setCategories] = useState<Category[]>(() => localStorageAdapter.getJson(STORAGE_KEYS.CATEGORIES, INITIAL_CATEGORIES));
  const [orders, setOrders] = useState<Order[]>(() => localStorageAdapter.getJson(STORAGE_KEYS.ORDERS, []));
  const [coupons, setCoupons] = useState<Coupon[]>(() => localStorageAdapter.getJson(STORAGE_KEYS.COUPONS, []));
  const [reviews, setReviews] = useState<Review[]>(() => localStorageAdapter.getJson(STORAGE_KEYS.REVIEWS, []));
  const [customerPoints, setCustomerPoints] = useState<CustomerPoints[]>(() => localStorageAdapter.getJson(STORAGE_KEYS.POINTS, []));
  const [crmProfiles, setCrmProfiles] = useState<CustomerCrmProfile[]>(() =>
    localStorageAdapter.getJson(STORAGE_KEYS.CRM_PROFILES, [])
  );
  const [orderNotifications, setOrderNotifications] = useState<Order[]>([]);
  const [orderSoundEnabled, setOrderSoundEnabled] = useState<boolean>(() => {
    const saved = localStorageAdapter.getRaw(STORAGE_KEYS.ADMIN_ORDER_SOUND);
    return saved === null ? true : saved === 'true';
  });

  const knownOrderIdsRef = useRef<Set<string>>(new Set(orders.map(o => o.id)));
  const remoteSessionRef = useRef<{ storeId: string; accessToken: string } | null>(null);

  const [cart, setCart] = useState<CartItem[]>([]);

  useEffect(() => { localStorageAdapter.setJson(STORAGE_KEYS.SETTINGS, settings); }, [settings]);
  useEffect(() => { localStorageAdapter.setJson(STORAGE_KEYS.PRODUCTS, products); }, [products]);
  useEffect(() => { localStorageAdapter.setJson(STORAGE_KEYS.CATEGORIES, categories); }, [categories]);
  useEffect(() => { localStorageAdapter.setJson(STORAGE_KEYS.ORDERS, orders); }, [orders]);
  useEffect(() => { localStorageAdapter.setJson(STORAGE_KEYS.COUPONS, coupons); }, [coupons]);
  useEffect(() => { localStorageAdapter.setJson(STORAGE_KEYS.REVIEWS, reviews); }, [reviews]);
  useEffect(() => { localStorageAdapter.setJson(STORAGE_KEYS.POINTS, customerPoints); }, [customerPoints]);
  useEffect(() => { localStorageAdapter.setJson(STORAGE_KEYS.CRM_PROFILES, crmProfiles); }, [crmProfiles]);
  useEffect(() => { localStorageAdapter.setRaw(STORAGE_KEYS.ADMIN_ORDER_SOUND, String(orderSoundEnabled)); }, [orderSoundEnabled]);

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEYS.ORDERS && event.newValue) {
        try {
          const incomingOrders: Order[] = JSON.parse(event.newValue);
          if (!Array.isArray(incomingOrders)) return;

          const newlyArrived = incomingOrders.filter(
            (order) => order && order.id && !knownOrderIdsRef.current.has(order.id)
          );

          incomingOrders.forEach((order) => {
            if (order?.id) knownOrderIdsRef.current.add(order.id);
          });

          setOrders(incomingOrders);

          if (newlyArrived.length > 0) {
            setOrderNotifications((prev) => {
              const existingIds = new Set(prev.map((o) => o.id));
              const uniqueNew = newlyArrived.filter((o) => !existingIds.has(o.id));
              return [...uniqueNew, ...prev];
            });
          }
        } catch {
          // Ignore malformed storage payload
        }
      } else if (event.key === STORAGE_KEYS.POINTS && event.newValue) {
        try {
          const incomingPoints = JSON.parse(event.newValue);
          if (Array.isArray(incomingPoints)) setCustomerPoints(incomingPoints);
        } catch {
          // Ignore malformed storage payload
        }
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const dismissOrderNotification = useCallback((id: string) => {
    setOrderNotifications((prev) => prev.filter((o) => o.id !== id));
  }, []);

  const clearOrderNotifications = useCallback(() => {
    setOrderNotifications([]);
  }, []);

  const toggleOrderSound = useCallback(() => {
    setOrderSoundEnabled((prev) => !prev);
  }, []);

  const bindRemoteSession = useCallback(
    (session: { storeId: string; accessToken: string } | null) => {
      remoteSessionRef.current = session;
    },
    []
  );

  const hydrateFromRemote = useCallback(
    (payload: PublicCommercePayload | AdminCommercePayload) => {
      if (!payload) return;

      if (payload.settings && typeof payload.settings === 'object') {
        setSettings((prev) =>
          sanitizeHydratedSettings({
            ...prev,
            ...payload.settings,
            id: payload.storeId || prev.id,
          })
        );
      } else if (payload.storeId) {
        setSettings((prev) => (prev.id === payload.storeId ? prev : { ...prev, id: payload.storeId }));
      }

      if (Array.isArray(payload.categories) && payload.categories.length > 0) {
        setCategories(payload.categories);
      }
      if (Array.isArray(payload.products) && payload.products.length > 0) {
        setProducts(payload.products);
      }
      if (Array.isArray(payload.coupons) && payload.coupons.length > 0) {
        setCoupons(payload.coupons);
      }
      if (Array.isArray(payload.reviews) && payload.reviews.length > 0) {
        setReviews(payload.reviews);
      }

      if ('orders' in payload && Array.isArray(payload.orders)) {
        payload.orders.forEach((o) => {
          if (o?.id) knownOrderIdsRef.current.add(o.id);
        });
        setOrders(payload.orders);
      }
      if ('customerPoints' in payload && Array.isArray(payload.customerPoints)) {
        setCustomerPoints(payload.customerPoints);
      }
      if ('crmProfiles' in payload && Array.isArray(payload.crmProfiles)) {
        setCrmProfiles(payload.crmProfiles);
      }
    },
    []
  );

  const receiveRealtimeOrder = useCallback((incomingOrder: Order, notifyIfNew = true) => {
    if (!incomingOrder?.id) return;
    const wasKnown = knownOrderIdsRef.current.has(incomingOrder.id);
    knownOrderIdsRef.current.add(incomingOrder.id);

    setOrders((prev) => {
      const exists = prev.some((o) => o.id === incomingOrder.id);
      if (exists) {
        return prev.map((o) => (o.id === incomingOrder.id ? { ...o, ...incomingOrder } : o));
      }
      return [incomingOrder, ...prev];
    });

    if (notifyIfNew && !wasKnown) {
      setOrderNotifications((prev) => {
        if (prev.some((o) => o.id === incomingOrder.id)) return prev;
        return [incomingOrder, ...prev];
      });
    }
  }, []);

  const receiveOrdersCleared = useCallback(() => {
    knownOrderIdsRef.current.clear();
    setOrders([]);
    setOrderNotifications([]);
  }, []);


  const login = (u: string, p: string) => {
    if (u === 'admin' && p === '123') {
      setIsLoggedIn(true);
      localStorageAdapter.setRaw(STORAGE_KEYS.ADMIN_AUTH, 'true');
      return true;
    }
    return false;
  };

  const logout = () => {
    setIsLoggedIn(false);
    localStorageAdapter.remove(STORAGE_KEYS.ADMIN_AUTH);
  };

  const addToCart = (item: CartItem) => {
    setCart(prev => [...prev, item]);
  };

  const removeFromCart = (index: number) => {
    setCart(prev => prev.filter((_, i) => i !== index));
  };

  const updateCartQty = (index: number, delta: number) => {
    setCart(prev => prev.map((item, i) => i === index ? { ...item, quantity: Math.max(1, item.quantity + delta) } : item));
  };

  const clearCart = () => setCart([]);

  const saveSettings = async (s: StoreSettings) => {
    setSettings(s);
    const session = remoteSessionRef.current;
    if (session) {
      await frontendCommerceService
        .saveSettings(session.storeId, session.accessToken, s)
        .catch(() => undefined);
    }
  };

  const replaceCatalogFromTemplate = async (payload: {
    categories: Category[];
    products: Product[];
    banners?: Banner[];
    segment?: string;
    reviews?: Review[];
  }) => {
    const targetStoreId = remoteSessionRef.current?.storeId || settings.id || '1';
    const nextCategories = payload.categories.map((cat, idx) => ({
      ...cat,
      store_id: targetStoreId,
      order_index: cat.order_index || idx + 1,
    }));
    const nextProducts = payload.products.map((prod) => ({
      ...prod,
      store_id: targetStoreId,
    }));
    setCategories(nextCategories);
    setProducts(nextProducts);
    if (payload.reviews && payload.reviews.length > 0) {
      setReviews(
        payload.reviews.map((rev) => ({
          ...rev,
          store_id: targetStoreId,
        }))
      );
    }
    setCart([]);
    setSettings((prev) => ({
      ...prev,
      segment: payload.segment || prev.segment,
      banners: payload.banners && payload.banners.length > 0 ? payload.banners : prev.banners,
    }));

    const session = remoteSessionRef.current;
    if (session) {
      await frontendCommerceService
        .replaceCatalog(session.storeId, session.accessToken, {
          categories: nextCategories,
          products: nextProducts,
        })
        .catch(() => undefined);
    }
  };

  const saveProduct = async (p: Partial<Product>) => {
    const resolvedId = p.id || Date.now().toString();
    let mergedProduct: Product | null = null;
    setProducts((prev) => {
      const exists = prev.find((item) => item.id === resolvedId);
      if (exists) {
        mergedProduct = { ...exists, ...p, id: resolvedId };
        return prev.map((item) => (item.id === resolvedId ? mergedProduct! : item));
      }
      mergedProduct = {
        ...p,
        id: resolvedId,
        store_id: p.store_id || remoteSessionRef.current?.storeId || settings.id,
      } as Product;
      return [...prev, mergedProduct];
    });

    const session = remoteSessionRef.current;
    if (session && mergedProduct) {
      await frontendCommerceService
        .upsertProduct(session.storeId, session.accessToken, mergedProduct)
        .catch(() => undefined);
    }
  };

  const deleteProduct = async (id: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
    const session = remoteSessionRef.current;
    if (session) {
      await frontendCommerceService
        .deleteProduct(session.storeId, session.accessToken, id)
        .catch(() => undefined);
    }
  };

  const saveCategory = async (c: Partial<Category>) => {
    const resolvedId = c.id || Date.now().toString();
    let mergedCategory: Category | null = null;
    setCategories((prev) => {
      const exists = prev.find((item) => item.id === resolvedId);
      if (exists) {
        mergedCategory = { ...exists, ...c, id: resolvedId };
        return prev.map((item) => (item.id === resolvedId ? mergedCategory! : item));
      }
      mergedCategory = {
        ...c,
        id: resolvedId,
        store_id: c.store_id || remoteSessionRef.current?.storeId || settings.id,
      } as Category;
      return [...prev, mergedCategory];
    });

    const session = remoteSessionRef.current;
    if (session && mergedCategory) {
      await frontendCommerceService
        .upsertCategory(session.storeId, session.accessToken, mergedCategory)
        .catch(() => undefined);
    }
  };

  const deleteCategory = async (id: string) => {
    setCategories((prev) => prev.filter((c) => c.id !== id));
    const session = remoteSessionRef.current;
    if (session) {
      await frontendCommerceService
        .deleteCategory(session.storeId, session.accessToken, id)
        .catch(() => undefined);
    }
  };

  const saveCoupon = async (c: Partial<Coupon>) => {
    const resolvedId = c.id || Date.now().toString();
    let mergedCoupon: Coupon | null = null;
    setCoupons((prev) => {
      const exists = prev.find((item) => item.id === resolvedId);
      if (exists) {
        mergedCoupon = { ...exists, ...c, id: resolvedId };
        return prev.map((item) => (item.id === resolvedId ? mergedCoupon! : item));
      }
      mergedCoupon = {
        ...c,
        id: resolvedId,
        store_id: c.store_id || remoteSessionRef.current?.storeId || settings.id,
      } as Coupon;
      return [...prev, mergedCoupon];
    });

    const session = remoteSessionRef.current;
    if (session && mergedCoupon) {
      await frontendCommerceService
        .upsertCoupon(session.storeId, session.accessToken, mergedCoupon)
        .catch(() => undefined);
    }
  };

  const deleteCoupon = async (id: string) => {
    setCoupons((prev) => prev.filter((c) => c.id !== id));
    const session = remoteSessionRef.current;
    if (session) {
      await frontendCommerceService
        .deleteCoupon(session.storeId, session.accessToken, id)
        .catch(() => undefined);
    }
  };

  const adjustCustomerPoints = (phone: string, delta: number, name?: string) => {
    setCustomerPoints((prev) =>
      applyCustomerPointsDelta(prev, { phone, delta, name, storeId: settings.id })
    );
    const session = remoteSessionRef.current;
    if (session) {
      void frontendCommerceService
        .adjustCustomerPoints(session.storeId, session.accessToken, { phone, delta, name })
        .catch(() => undefined);
    }
  };

  const saveCustomerCrmProfile = useCallback(
    (profile: Omit<CustomerCrmProfile, 'updatedAt'> & { updatedAt?: string }) => {
      const normalizedKey = normalizeCustomerPhoneKey(profile.phoneKey) || profile.phoneKey.trim();
      if (!normalizedKey) return;
      const nextProfile: CustomerCrmProfile = {
        ...profile,
        phoneKey: normalizedKey,
        tags: Array.from(new Set((profile.tags || []).map((t) => t.trim()).filter(Boolean))),
        updatedAt: new Date().toISOString(),
      };
      setCrmProfiles((prev) => {
        const exists = prev.some(
          (p) => (normalizeCustomerPhoneKey(p.phoneKey) || p.phoneKey) === normalizedKey
        );
        if (exists) {
          return prev.map((p) =>
            (normalizeCustomerPhoneKey(p.phoneKey) || p.phoneKey) === normalizedKey
              ? { ...p, ...nextProfile }
              : p
          );
        }
        return [nextProfile, ...prev];
      });
      const session = remoteSessionRef.current;
      if (session) {
        void frontendCommerceService
          .upsertCrmProfile(session.storeId, session.accessToken, nextProfile)
          .catch(() => undefined);
      }
    },
    []
  );

  const markCustomerContacted = useCallback(
    (phoneKey: string, name?: string, displayPhone?: string) => {
      const normalizedKey = normalizeCustomerPhoneKey(phoneKey) || phoneKey.trim();
      if (!normalizedKey) return;
      const nowIso = new Date().toISOString();
      let persistedProfile: CustomerCrmProfile = {
        phoneKey: normalizedKey,
        name,
        displayPhone,
        tags: [],
        notes: '',
        lastContactedAt: nowIso,
        updatedAt: nowIso,
      };
      setCrmProfiles((prev) => {
        const existing = prev.find(
          (p) => (normalizeCustomerPhoneKey(p.phoneKey) || p.phoneKey) === normalizedKey
        );
        if (existing) {
          persistedProfile = { ...existing, lastContactedAt: nowIso, updatedAt: nowIso };
          return prev.map((p) =>
            (normalizeCustomerPhoneKey(p.phoneKey) || p.phoneKey) === normalizedKey
              ? persistedProfile
              : p
          );
        }
        return [persistedProfile, ...prev];
      });
      const session = remoteSessionRef.current;
      if (session) {
        void frontendCommerceService
          .upsertCrmProfile(session.storeId, session.accessToken, persistedProfile)
          .catch(() => undefined);
      }
    },
    []
  );

  const deleteCustomerCrmProfile = useCallback((phoneKey: string) => {
    const normalizedKey = normalizeCustomerPhoneKey(phoneKey) || phoneKey.trim();
    setCrmProfiles((prev) =>
      prev.filter((p) => (normalizeCustomerPhoneKey(p.phoneKey) || p.phoneKey) !== normalizedKey)
    );
    const session = remoteSessionRef.current;
    if (session) {
      void frontendCommerceService
        .deleteCrmProfile(session.storeId, session.accessToken, normalizedKey)
        .catch(() => undefined);
    }
  }, []);

  const createOrder = async (order: Partial<Order>) => {
    const earned = calculateEarnedPoints(order.finalValue || 0, settings);
    const validDeliveryLocation =
      order.method === 'delivery' ? sanitizeDeliveryLocation(order.deliveryLocation) : undefined;
    const newOrder = {
      ...order,
      deliveryLocation: validDeliveryLocation,
      store_id: order.store_id || remoteSessionRef.current?.storeId || settings.id,
      id: order.id || generateOrderCode(),
      createdAt: new Date().toISOString(),
      status: OrderStatus.NOVO,
      paymentStatus: order.paymentStatus || 'pending',
      pointsEarned: order.pointsEarned ?? earned,
    } as Order;
    knownOrderIdsRef.current.add(newOrder.id);
    setOrders((prev) => [newOrder, ...prev]);
    setOrderNotifications((prev) => [newOrder, ...prev.filter((o) => o.id !== newOrder.id)]);

    if (newOrder.customerPhone) {
      setCustomerPoints((prev) =>
        applyOrderToCustomerPoints(prev, {
          phone: newOrder.customerPhone!,
          customerName: newOrder.customerName,
          finalValue: newOrder.finalValue,
          earnedPoints: earned,
          redeemedPoints: newOrder.pointsRedeemed || 0,
          storeId: newOrder.store_id,
        })
      );
    }

    // Persiste o pedido no PostgreSQL via API pública para cair em tempo real no /admin/orders
    await frontendCommerceService.createPublicOrder(newOrder).catch(() => undefined);
  };

  const updateOrderStatus = async (id: string, status: OrderStatus) => {
    setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o)));
    const session = remoteSessionRef.current;
    if (session) {
      await frontendCommerceService
        .updateOrderStatus(session.storeId, session.accessToken, id, status)
        .catch(() => undefined);
    }
  };

  const updateOrderPayment = async (id: string, paymentStatus: 'pending' | 'paid') => {
    setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, paymentStatus } : o)));
    const session = remoteSessionRef.current;
    if (session) {
      await frontendCommerceService
        .updateOrderPayment(session.storeId, session.accessToken, id, paymentStatus)
        .catch(() => undefined);
    }
  };

  const clearOrders = async () => {
    if (window.confirm('Deseja apagar o histórico?')) {
      knownOrderIdsRef.current.clear();
      setOrders([]);
      setOrderNotifications([]);
      const session = remoteSessionRef.current;
      if (session) {
        await frontendCommerceService
          .clearOrders(session.storeId, session.accessToken)
          .catch(() => undefined);
      }
    }
  };

  const addReview = async (review: Omit<Review, 'id' | 'createdAt'>) => {
    const newReview: Review = {
      ...review,
      store_id: review.store_id || remoteSessionRef.current?.storeId || settings.id,
      id: `rev_${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setReviews((prev) => [newReview, ...prev]);
    await frontendCommerceService.createPublicReview(newReview).catch(() => undefined);
  };

  const deleteReview = async (id: string) => {
    setReviews((prev) => prev.filter((r) => r.id !== id));
    const session = remoteSessionRef.current;
    if (session) {
      await frontendCommerceService
        .deleteReview(session.storeId, session.accessToken, id)
        .catch(() => undefined);
    }
  };

  const getProductRating = (productId: string) => calculateProductRating(reviews, productId);

  return (
    <AppContext.Provider value={{
      settings, products, categories, orders, coupons, cart, reviews, customerPoints, crmProfiles,
      addToCart, removeFromCart, updateCartQty, clearCart,
      saveCoupon, deleteCoupon, saveCategory, deleteCategory, saveProduct, deleteProduct, saveSettings, replaceCatalogFromTemplate,
      createOrder, updateOrderStatus, updateOrderPayment, clearOrders,
      addReview, deleteReview, getProductRating, adjustCustomerPoints,
      saveCustomerCrmProfile, markCustomerContacted, deleteCustomerCrmProfile,
      isLoggedIn, login, logout,
      orderNotifications, dismissOrderNotification, clearOrderNotifications,
      orderSoundEnabled, toggleOrderSound,
      bindRemoteSession, hydrateFromRemote, receiveRealtimeOrder, receiveOrdersCleared
    }}>
      {children}
    </AppContext.Provider>
  );

};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useAppContext missing');
  return context;
};
