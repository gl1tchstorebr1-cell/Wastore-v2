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

// Categorias com imagens 100% funcionais (IDs estáveis do Unsplash)
const INITIAL_CATEGORIES: Category[] = [
  { id: 'cat_1', store_id: '1', name: 'Hambúrgueres', order_index: 1, active: true, icon: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=300&h=300&q=80' },
  { id: 'cat_2', store_id: '1', name: 'Acompanhamentos', order_index: 2, active: true, icon: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=300&h=300&q=80' },
  { id: 'cat_3', store_id: '1', name: 'Bebidas', order_index: 3, active: true, icon: 'https://images.unsplash.com/photo-1622483767028-3f66f344507c?auto=format&fit=crop&w=300&h=300&q=80' },
  { id: 'cat_4', store_id: '1', name: 'Sobremesas', order_index: 4, active: true, icon: 'https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&w=300&h=300&q=80' },
  { id: 'cat_5', store_id: '1', name: 'Combos', order_index: 5, active: true, icon: 'https://images.unsplash.com/photo-1521305916504-4a1121188589?auto=format&fit=crop&w=300&h=300&q=80' },
];

// Banners com imagens 100% funcionais
const INITIAL_BANNERS: Banner[] = [
  {
    id: 'b1',
    imageUrl: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1920&h=600&q=80',
    active: true
  },
  {
    id: 'b2',
    imageUrl: 'https://images.unsplash.com/photo-1514327605112-b887c0e61c0a?auto=format&fit=crop&w=1920&h=600&q=80',
    active: true
  },
  {
    id: 'b3',
    imageUrl: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1920&h=600&q=80',
    active: true
  }
];

// Produtos com imagens 100% funcionais
const INITIAL_PRODUCTS: Product[] = [
  { 
    id: 'p1', store_id: '1', category: 'Hambúrgueres', name: 'Classic Burger', 
    description: 'Pão brioche selado na manteiga, blend bovino 160g suculento, fatias de queijo cheddar derretido e nossa exclusiva maionese artesanal da casa.', 
    price: 28.90, 
    imageUrl: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80', 
    galleryUrls: [
      'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1512152272829-e3139592d56f?auto=format&fit=crop&w=800&q=80'
    ],
    active: true, modifiers: [], ref: 'BRG-01', onOffer: true, promotionPrice: 24.90
  },
  { 
    id: 'p2', store_id: '1', category: 'Acompanhamentos', name: 'Batata Rústica XL', 
    description: 'Porção generosa de batatas rústicas cortadas à mão, temperadas com alecrim fresco e sal grosso, acompanhadas de molho barbecue.', 
    price: 18.90, 
    imageUrl: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=800&q=80', 
    active: true, modifiers: [], ref: 'SD-01' 
  },
  { 
    id: 'p3', store_id: '1', category: 'Bebidas', name: 'Soda Italiana Blue', 
    description: 'Refrescante soda italiana sabor blueberry com gelo e fatias de limão siciliano.', 
    price: 12.50, 
    imageUrl: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=800&q=80', 
    active: true, modifiers: [], ref: 'DRK-01' 
  },
  { 
    id: 'p4', store_id: '1', category: 'Sobremesas', name: 'Double Choco Donut', 
    description: 'Donut artesanal recheado com creme de avelã e cobertura de chocolate belga.', 
    price: 14.00, 
    imageUrl: 'https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&w=800&q=80', 
    active: true, modifiers: [], ref: 'SW-01' 
  },
];

const INITIAL_SETTINGS: StoreSettings = {
  id: '1', name: 'Burger Lab', description: 'Experiência gastronômica em cada mordida!', segment: 'Alimentação', subdomain: 'burgerlab',
  whatsapp: '5581920011857', primaryColor: '#0012d5', secondaryColor: '#F3F4F6', backgroundColor: '#FFFFFF', textColor: '#111827',
  fontFamily: 'Inter', buttonRadius: 12, cardRadius: 24, showCategoryIcons: true,
  logoUrl: 'https://images.unsplash.com/photo-1594212699903-ec8a3eca50f5?auto=format&fit=crop&w=200&h=200&q=80', 
  coverImageUrl: 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=1200&h=480&q=80',
  qrCodeUrl: '',
  banners: INITIAL_BANNERS, 
  welcomeMessage: 'Olá! Bem-vindo ao Burger Lab. O que vamos pedir hoje?', 
  minOrderValue: 20, businessHours: INITIAL_HOURS, layoutType: 'grid',
  address: 'Av. Paulista', zipCode: '01310-100', number: '1000', neighborhood: 'Bela Vista',
  complement: 'Térreo', landmark: 'Próximo ao MASP', state: 'São Paulo', city: 'São Paulo',
  showAddressOnFooter: true,
  instagramUrl: 'https://instagram.com', facebookUrl: 'https://facebook.com', youtubeUrl: '',
  contactEmail: 'fome@burgerlab.com',
  acceptCash: true, acceptDebit: true, debitFlags: 'Visa, Mastercard, Elo',
  acceptCredit: true, creditFlags: 'Visa, Mastercard, Elo',
  acceptPix: true, pixKey: 'fome@burgerlab.com', pixType: 'Email',
  acceptTicket: false, acceptOtherPayment: false,
  deliveryMode: 'daily', allowsDelivery: true, allowsPickup: true, allowsOtherDelivery: false,
  adminFullName: 'Chef Burger', adminBirthDate: '1985-05-20', adminDocType: 'CPF', adminDocNumber: '111.222.333-44',
  loyaltyEnabled: true, pointsPerReal: 1, pointValue: 0.1
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isLoggedIn, setIsLoggedIn] = useState(() => localStorageAdapter.getRaw(STORAGE_KEYS.ADMIN_AUTH) === 'true');
  const [settings, setSettings] = useState<StoreSettings>(() => localStorageAdapter.getJson(STORAGE_KEYS.SETTINGS, INITIAL_SETTINGS));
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
    const newOrder = {
      ...order,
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
