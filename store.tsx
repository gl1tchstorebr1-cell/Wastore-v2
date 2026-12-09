import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { StoreSettings, Product, Order, OrderStatus, INITIAL_HOURS, Category, Coupon, CartItem, Banner, Review, CustomerPoints } from './types';
import { localStorageAdapter, STORAGE_KEYS } from './src/services/storage/localStorageAdapter';
import {
  applyCustomerPointsDelta,
  applyOrderToCustomerPoints,
  calculateEarnedPoints,
  calculateProductRating,
  generateOrderCode,
} from './packages/business-rules';
import { sanitizeDeliveryLocation } from './packages/validation';

interface AppContextType {
  settings: StoreSettings;
  products: Product[];
  categories: Category[];
  orders: Order[];
  coupons: Coupon[];
  cart: CartItem[];
  reviews: Review[];
  customerPoints: CustomerPoints[];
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
  isLoggedIn: boolean;
  login: (u: string, p: string) => boolean;
  logout: () => void;
  orderNotifications: Order[];
  dismissOrderNotification: (id: string) => void;
  clearOrderNotifications: () => void;
  orderSoundEnabled: boolean;
  toggleOrderSound: () => void;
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
  const [orderNotifications, setOrderNotifications] = useState<Order[]>([]);
  const [orderSoundEnabled, setOrderSoundEnabled] = useState<boolean>(() => {
    const saved = localStorageAdapter.getRaw(STORAGE_KEYS.ADMIN_ORDER_SOUND);
    return saved === null ? true : saved === 'true';
  });

  const knownOrderIdsRef = useRef<Set<string>>(new Set(orders.map(o => o.id)));

  const [cart, setCart] = useState<CartItem[]>([]);

  useEffect(() => { localStorageAdapter.setJson(STORAGE_KEYS.SETTINGS, settings); }, [settings]);
  useEffect(() => { localStorageAdapter.setJson(STORAGE_KEYS.PRODUCTS, products); }, [products]);
  useEffect(() => { localStorageAdapter.setJson(STORAGE_KEYS.CATEGORIES, categories); }, [categories]);
  useEffect(() => { localStorageAdapter.setJson(STORAGE_KEYS.ORDERS, orders); }, [orders]);
  useEffect(() => { localStorageAdapter.setJson(STORAGE_KEYS.COUPONS, coupons); }, [coupons]);
  useEffect(() => { localStorageAdapter.setJson(STORAGE_KEYS.REVIEWS, reviews); }, [reviews]);
  useEffect(() => { localStorageAdapter.setJson(STORAGE_KEYS.POINTS, customerPoints); }, [customerPoints]);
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

  const saveSettings = async (s: StoreSettings) => { setSettings(s); };

  const replaceCatalogFromTemplate = async (payload: {
    categories: Category[];
    products: Product[];
    banners?: Banner[];
    segment?: string;
    reviews?: Review[];
  }) => {
    const targetStoreId = settings.id || '1';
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
  };

  const saveProduct = async (p: Partial<Product>) => {
    setProducts(prev => {
      const exists = prev.find(item => item.id === p.id);
      if (exists) return prev.map(item => item.id === p.id ? { ...item, ...p } : item);
      return [...prev, { ...p, id: p.id || Date.now().toString() } as Product];
    });
  };

  const deleteProduct = async (id: string) => setProducts(prev => prev.filter(p => p.id !== id));

  const saveCategory = async (c: Partial<Category>) => {
    setCategories(prev => {
      const exists = prev.find(item => item.id === c.id);
      if (exists) return prev.map(item => item.id === c.id ? { ...item, ...c } : item);
      return [...prev, { ...c, id: c.id || Date.now().toString() } as Category];
    });
  };

  const deleteCategory = async (id: string) => setCategories(prev => prev.filter(c => c.id !== id));

  const saveCoupon = async (c: Partial<Coupon>) => {
    setCoupons(prev => {
      const exists = prev.find(item => item.id === c.id);
      if (exists) return prev.map(item => item.id === c.id ? { ...item, ...c } : item);
      return [...prev, { ...c, id: c.id || Date.now().toString() } as Coupon];
    });
  };

  const deleteCoupon = async (id: string) => setCoupons(prev => prev.filter(c => c.id !== id));

  const adjustCustomerPoints = (phone: string, delta: number, name?: string) => {
    setCustomerPoints(prev =>
      applyCustomerPointsDelta(prev, { phone, delta, name, storeId: settings.id })
    );
  };

  const createOrder = async (order: Partial<Order>) => {
    const earned = calculateEarnedPoints(order.finalValue || 0, settings);
    const validDeliveryLocation =
      order.method === 'delivery' ? sanitizeDeliveryLocation(order.deliveryLocation) : undefined;
    const newOrder = {
      ...order,
      deliveryLocation: validDeliveryLocation,
      store_id: order.store_id || settings.id,
      id: order.id || generateOrderCode(),
      createdAt: new Date().toISOString(),
      status: OrderStatus.NOVO,
      paymentStatus: order.paymentStatus || 'pending',
      pointsEarned: order.pointsEarned ?? earned,
    } as Order;
    knownOrderIdsRef.current.add(newOrder.id);
    setOrders(prev => [newOrder, ...prev]);
    setOrderNotifications(prev => [newOrder, ...prev.filter(o => o.id !== newOrder.id)]);

    if (newOrder.customerPhone) {
      setCustomerPoints(prev =>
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
  };

  const updateOrderStatus = async (id: string, status: OrderStatus) => {
    setOrders(prev => prev.map(o => o.id === id ? { ...o, status } : o));
  };

  const updateOrderPayment = async (id: string, paymentStatus: 'pending' | 'paid') => {
    setOrders(prev => prev.map(o => o.id === id ? { ...o, paymentStatus } : o));
  };

  const clearOrders = async () => {
    if (window.confirm('Deseja apagar o histórico?')) {
      knownOrderIdsRef.current.clear();
      setOrders([]);
      setOrderNotifications([]);
    }
  };

  const addReview = async (review: Omit<Review, 'id' | 'createdAt'>) => {
    setReviews(prev => [{
      ...review,
      store_id: review.store_id || settings.id,
      id: `rev_${Date.now()}`,
      createdAt: new Date().toISOString(),
    }, ...prev]);
  };

  const deleteReview = async (id: string) => {
    setReviews(prev => prev.filter(r => r.id !== id));
  };

  const getProductRating = (productId: string) => calculateProductRating(reviews, productId);

  return (
    <AppContext.Provider value={{
      settings, products, categories, orders, coupons, cart, reviews, customerPoints,
      addToCart, removeFromCart, updateCartQty, clearCart,
      saveCoupon, deleteCoupon, saveCategory, deleteCategory, saveProduct, deleteProduct, saveSettings, replaceCatalogFromTemplate,
      createOrder, updateOrderStatus, updateOrderPayment, clearOrders,
      addReview, deleteReview, getProductRating, adjustCustomerPoints,
      isLoggedIn, login, logout,
      orderNotifications, dismissOrderNotification, clearOrderNotifications,
      orderSoundEnabled, toggleOrderSound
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
