import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import {
  Product, Category, CartItem, Order, Coupon, GalleryImage, StoreSettings, AppState,
  SelectedOption, PromoBanner, Review, CustomerPoints, PaymentMethod, PaymentStatus, DeliveryMethod
} from './types';
import { defaultWeekSchedule } from './lib/schedule';

const defaultSettings: StoreSettings = {
  name: 'Loja Zap',
  description: 'Sua loja virtual com pedidos via WhatsApp',
  logoUrl: 'https://api.dicebear.com/7.x/shapes/svg?seed=store',
  bannerUrl: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=1200',
  primaryColor: '#dc2626',
  secondaryColor: '#1f2937',
  whatsappNumber: '5511999999999',
  address: 'Rua Exemplo, 123 - Centro',
  openingHours: 'Seg-Sex: 9h-18h | Sáb: 9h-13h',
  deliveryFee: 5.00,
  minOrder: 20.00,
  isOpen: true,
  schedule: defaultWeekSchedule,
  schedulingEnabled: true,
  minLeadMinutes: 30,
  slotIntervalMinutes: 30,
  loyaltyEnabled: true,
  pointsPerReal: 1,
  pointValue: 0.05,
  pickupEnabled: true,
  deliveryEnabled: true,
  paymentMethods: ['pix', 'dinheiro', 'cartao'],
};

const defaultCategories: Category[] = [
  { id: '1', name: 'Destaques', icon: '⭐', order: 0 },
  { id: '2', name: 'Lanches', icon: '🍔', order: 1 },
  { id: '3', name: 'Bebidas', icon: '🥤', order: 2 },
  { id: '4', name: 'Sobremesas', icon: '🍰', order: 3 },
];

const defaultProducts: Product[] = [
  {
    id: '1',
    name: 'X-Burger Especial',
    description: 'Pão, hambúrguer 180g, queijo, alface, tomate e molho especial',
    price: 25.90,
    originalPrice: 32.90,
    image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400',
    categoryId: '2',
    isAvailable: true,
    isFeatured: true,
    createdAt: new Date(),
  },
  {
    id: '2',
    name: 'Refrigerante 350ml',
    description: 'Coca-Cola, Guaraná ou Fanta',
    price: 6.00,
    image: 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=400',
    categoryId: '3',
    isAvailable: true,
    isFeatured: false,
    createdAt: new Date(),
  },
  {
    id: '3',
    name: 'Brownie com Sorvete',
    description: 'Brownie de chocolate com sorvete de creme e calda',
    price: 18.90,
    image: 'https://images.unsplash.com/photo-1564355808539-22fda35bed7e?w=400',
    categoryId: '4',
    isAvailable: true,
    isFeatured: true,
    createdAt: new Date(),
  },
];

interface CreateOrderInput {
  customerName: string;
  customerPhone: string;
  customerAddress?: string;
  notes?: string;
  fulfillmentType?: 'now' | 'scheduled';
  scheduledFor?: string;
  deliveryMethod?: DeliveryMethod;
  paymentMethod?: PaymentMethod;
  pointsRedeemed?: number;
}

interface AppContextType extends AppState {
  login: (user: string, pass: string) => boolean;
  logout: () => void;

  addProduct: (product: Omit<Product, 'id' | 'createdAt'>) => void;
  updateProduct: (id: string, product: Partial<Product>) => void;
  deleteProduct: (id: string) => void;

  addCategory: (category: Omit<Category, 'id'>) => void;
  updateCategory: (id: string, category: Partial<Category>) => void;
  deleteCategory: (id: string) => void;

  addToCart: (product: Product, quantity?: number, notes?: string, selectedOptions?: SelectedOption[]) => void;
  updateCartItem: (cartItemId: string, quantity: number) => void;
  removeFromCart: (cartItemId: string) => void;
  clearCart: () => void;
  getCartTotal: () => number;

  createOrder: (input: CreateOrderInput) => Order;
  updateOrderStatus: (id: string, status: Order['status']) => void;
  updateOrderPayment: (id: string, status: PaymentStatus) => void;
  getOrder: (id: string) => Order | undefined;

  addCoupon: (coupon: Omit<Coupon, 'id'>) => void;
  updateCoupon: (id: string, coupon: Partial<Coupon>) => void;
  deleteCoupon: (id: string) => void;
  applyCoupon: (code: string, total: number) => { valid: boolean; discount: number; message: string };

  addGalleryImage: (image: Omit<GalleryImage, 'id'>) => void;
  deleteGalleryImage: (id: string) => void;

  // Banners
  addBanner: (banner: Omit<PromoBanner, 'id'>) => void;
  updateBanner: (id: string, banner: Partial<PromoBanner>) => void;
  deleteBanner: (id: string) => void;
  getActiveBanners: () => PromoBanner[];

  // Reviews
  addReview: (review: Omit<Review, 'id' | 'createdAt'>) => void;
  getProductReviews: (productId: string) => Review[];
  getProductRating: (productId: string) => { avg: number; count: number };

  // Loyalty
  getCustomerPoints: (phone: string) => number;

  updateSettings: (settings: Partial<StoreSettings>) => void;
  sendWhatsAppOrder: (order: Order) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const STORAGE_KEY = 'loja-zap-data';
const AUTH_KEY = 'loja-zap-auth';

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [products, setProducts] = useState<Product[]>(defaultProducts);
  const [categories, setCategories] = useState<Category[]>(defaultCategories);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [gallery, setGallery] = useState<GalleryImage[]>([]);
  const [banners, setBanners] = useState<PromoBanner[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [customerPoints, setCustomerPoints] = useState<CustomerPoints[]>([]);
  const [settings, setSettings] = useState<StoreSettings>(defaultSettings);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const savedData = localStorage.getItem(STORAGE_KEY);
    if (savedData) {
      const data = JSON.parse(savedData);
      if (data.products) setProducts(data.products);
      if (data.categories) setCategories(data.categories);
      if (data.orders) setOrders(data.orders);
      if (data.coupons) setCoupons(data.coupons);
      if (data.gallery) setGallery(data.gallery);
      if (data.banners) setBanners(data.banners);
      if (data.reviews) setReviews(data.reviews);
      if (data.customerPoints) setCustomerPoints(data.customerPoints);
      if (data.settings) setSettings({ ...defaultSettings, ...data.settings });
    }
    const auth = localStorage.getItem(AUTH_KEY);
    if (auth === 'true') setIsAuthenticated(true);
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      products, categories, orders, coupons, gallery, banners, reviews, customerPoints, settings
    }));
  }, [products, categories, orders, coupons, gallery, banners, reviews, customerPoints, settings]);

  const generateId = () => Math.random().toString(36).substr(2, 9);

  const login = (user: string, pass: string): boolean => {
    if (user === 'admin' && pass === 'admin') {
      setIsAuthenticated(true);
      localStorage.setItem(AUTH_KEY, 'true');
      return true;
    }
    return false;
  };
  const logout = () => {
    setIsAuthenticated(false);
    localStorage.removeItem(AUTH_KEY);
  };

  const addProduct = (p: Omit<Product, 'id' | 'createdAt'>) =>
    setProducts(prev => [...prev, { ...p, id: generateId(), createdAt: new Date() }]);
  const updateProduct = (id: string, p: Partial<Product>) =>
    setProducts(prev => prev.map(x => x.id === id ? { ...x, ...p } : x));
  const deleteProduct = (id: string) => setProducts(prev => prev.filter(x => x.id !== id));

  const addCategory = (c: Omit<Category, 'id'>) =>
    setCategories(prev => [...prev, { ...c, id: generateId() }]);
  const updateCategory = (id: string, c: Partial<Category>) =>
    setCategories(prev => prev.map(x => x.id === id ? { ...x, ...c } : x));
  const deleteCategory = (id: string) => setCategories(prev => prev.filter(x => x.id !== id));

  const optionsKey = (opts?: SelectedOption[]) =>
    (opts || []).map(o => o.optionId).sort().join('|');

  const addToCart = (product: Product, quantity = 1, notes?: string, selectedOptions?: SelectedOption[]) => {
    const extras = (selectedOptions || []).reduce((s, o) => s + o.priceDelta, 0);
    const unitPrice = product.price + extras;
    const key = optionsKey(selectedOptions);
    setCart(prev => {
      const existing = prev.find(item =>
        item.product.id === product.id && optionsKey(item.selectedOptions) === key
      );
      if (existing) {
        return prev.map(item =>
          item.id === existing.id
            ? { ...item, quantity: item.quantity + quantity, notes: notes || item.notes }
            : item
        );
      }
      return [...prev, { id: generateId(), product, quantity, notes, selectedOptions, unitPrice }];
    });
  };
  const updateCartItem = (cartItemId: string, quantity: number) => {
    if (quantity <= 0) return removeFromCart(cartItemId);
    setCart(prev => prev.map(item => item.id === cartItemId ? { ...item, quantity } : item));
  };
  const removeFromCart = (cartItemId: string) =>
    setCart(prev => prev.filter(item => item.id !== cartItemId));
  const clearCart = () => setCart([]);
  const getCartTotal = () =>
    cart.reduce((total, item) => total + (item.unitPrice * item.quantity), 0);

  // Loyalty helpers
  const getCustomerPoints = (phone: string) => {
    const normalized = phone.replace(/\D/g, '');
    return customerPoints.find(c => c.phone === normalized)?.points ?? 0;
  };
  const addCustomerPoints = (phone: string, delta: number) => {
    const normalized = phone.replace(/\D/g, '');
    if (!normalized) return;
    setCustomerPoints(prev => {
      const existing = prev.find(c => c.phone === normalized);
      if (existing) {
        return prev.map(c => c.phone === normalized ? { ...c, points: Math.max(0, c.points + delta) } : c);
      }
      return [...prev, { phone: normalized, points: Math.max(0, delta) }];
    });
  };

  const createOrder = (input: CreateOrderInput): Order => {
    const subtotal = getCartTotal();
    const deliveryFee = input.deliveryMethod === 'pickup' ? 0 : settings.deliveryFee;
    const pointValue = settings.pointValue ?? 0.05;
    const pointsRedeemed = Math.max(0, Math.floor(input.pointsRedeemed || 0));
    const available = getCustomerPoints(input.customerPhone);
    const actualRedeemed = Math.min(pointsRedeemed, available);
    const pointsDiscount = actualRedeemed * pointValue;
    const total = Math.max(0, subtotal + deliveryFee - pointsDiscount);
    const pointsEarned = settings.loyaltyEnabled
      ? Math.floor(subtotal * (settings.pointsPerReal ?? 1))
      : 0;

    const order: Order = {
      id: generateId(),
      items: [...cart],
      customerName: input.customerName,
      customerPhone: input.customerPhone,
      customerAddress: input.customerAddress,
      total,
      status: 'pending',
      createdAt: new Date(),
      notes: input.notes,
      fulfillmentType: input.fulfillmentType,
      scheduledFor: input.scheduledFor,
      deliveryMethod: input.deliveryMethod,
      paymentMethod: input.paymentMethod,
      paymentStatus: 'pending',
      pointsEarned,
      pointsRedeemed: actualRedeemed,
      pointsDiscount,
    };
    setOrders(prev => [order, ...prev]);
    // Update loyalty wallet
    if (settings.loyaltyEnabled) {
      addCustomerPoints(input.customerPhone, pointsEarned - actualRedeemed);
    }
    clearCart();
    return order;
  };

  const updateOrderStatus = (id: string, status: Order['status']) =>
    setOrders(prev => prev.map(o => o.id === id ? { ...o, status } : o));

  const updateOrderPayment = (id: string, status: PaymentStatus) =>
    setOrders(prev => prev.map(o => o.id === id ? { ...o, paymentStatus: status } : o));

  const getOrder = (id: string) => orders.find(o => o.id === id);

  const addCoupon = (c: Omit<Coupon, 'id'>) => setCoupons(prev => [...prev, { ...c, id: generateId() }]);
  const updateCoupon = (id: string, c: Partial<Coupon>) =>
    setCoupons(prev => prev.map(x => x.id === id ? { ...x, ...c } : x));
  const deleteCoupon = (id: string) => setCoupons(prev => prev.filter(x => x.id !== id));
  const applyCoupon = (code: string, total: number) => {
    const coupon = coupons.find(c => c.code.toUpperCase() === code.toUpperCase() && c.isActive);
    if (!coupon) return { valid: false, discount: 0, message: 'Cupom inválido' };
    if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
      return { valid: false, discount: 0, message: 'Cupom expirado' };
    }
    if (coupon.minOrder && total < coupon.minOrder) {
      return { valid: false, discount: 0, message: `Pedido mínimo: R$ ${coupon.minOrder.toFixed(2)}` };
    }
    const discount = coupon.type === 'percentage' ? (total * coupon.discount / 100) : coupon.discount;
    return { valid: true, discount, message: 'Cupom aplicado!' };
  };

  const addGalleryImage = (img: Omit<GalleryImage, 'id'>) =>
    setGallery(prev => [...prev, { ...img, id: generateId() }]);
  const deleteGalleryImage = (id: string) => setGallery(prev => prev.filter(g => g.id !== id));

  // Banners
  const addBanner = (b: Omit<PromoBanner, 'id'>) =>
    setBanners(prev => [...prev, { ...b, id: generateId() }]);
  const updateBanner = (id: string, b: Partial<PromoBanner>) =>
    setBanners(prev => prev.map(x => x.id === id ? { ...x, ...b } : x));
  const deleteBanner = (id: string) => setBanners(prev => prev.filter(x => x.id !== id));
  const getActiveBanners = () => {
    const now = new Date();
    return banners.filter(b => {
      if (!b.active) return false;
      if (b.startDate && new Date(b.startDate) > now) return false;
      if (b.endDate && new Date(b.endDate) < now) return false;
      return true;
    });
  };

  // Reviews
  const addReview = (r: Omit<Review, 'id' | 'createdAt'>) =>
    setReviews(prev => [...prev, { ...r, id: generateId(), createdAt: new Date() }]);
  const getProductReviews = (productId: string) =>
    reviews.filter(r => r.productId === productId);
  const getProductRating = (productId: string) => {
    const list = reviews.filter(r => r.productId === productId);
    if (list.length === 0) return { avg: 0, count: 0 };
    const avg = list.reduce((s, r) => s + r.rating, 0) / list.length;
    return { avg, count: list.length };
  };

  const updateSettings = (newSettings: Partial<StoreSettings>) =>
    setSettings(prev => ({ ...prev, ...newSettings }));

  const sendWhatsAppOrder = (order: Order) => {
    const items = order.items.map(item => {
      const opts = (item.selectedOptions || []).map(o =>
        `   ◦ ${o.groupName}: ${o.optionName}${o.priceDelta ? ` (+R$ ${o.priceDelta.toFixed(2)})` : ''}`
      ).join('\n');
      return `• ${item.quantity}x ${item.product.name} - R$ ${(item.unitPrice * item.quantity).toFixed(2)}` +
        (opts ? `\n${opts}` : '') +
        (item.notes ? `\n   📝 ${item.notes}` : '');
    }).join('\n');

    let whenLine = '';
    if (order.fulfillmentType === 'scheduled' && order.scheduledFor) {
      const d = new Date(order.scheduledFor);
      whenLine = `⏰ *Agendado:* ${d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}\n`;
    } else if (order.fulfillmentType === 'now') {
      whenLine = `⚡ *Entrega:* O quanto antes\n`;
    }

    const methodLine = order.deliveryMethod === 'pickup'
      ? `🏪 *Retirada no balcão*\n`
      : order.deliveryMethod === 'delivery'
        ? `🛵 *Entrega no endereço*\n`
        : '';

    const payLabels: Record<string, string> = { pix: 'PIX', dinheiro: 'Dinheiro', cartao: 'Cartão', outro: 'Outro' };
    const payLine = order.paymentMethod
      ? `💳 *Pagamento:* ${payLabels[order.paymentMethod] || order.paymentMethod}\n`
      : '';

    const feeLine = order.deliveryMethod === 'pickup'
      ? ''
      : `🚚 *Taxa de entrega:* R$ ${settings.deliveryFee.toFixed(2)}\n`;

    const pointsLine = order.pointsRedeemed && order.pointsRedeemed > 0
      ? `🎁 *Pontos resgatados:* ${order.pointsRedeemed} (-R$ ${(order.pointsDiscount || 0).toFixed(2)})\n`
      : '';
    const earnedLine = order.pointsEarned
      ? `⭐ *Pontos ganhos:* +${order.pointsEarned}\n`
      : '';

    const trackingUrl = `${window.location.origin}/pedido/${order.id}`;

    const message = `🛒 *NOVO PEDIDO - ${settings.name}*\n\n` +
      `👤 *Cliente:* ${order.customerName}\n` +
      `📱 *Telefone:* ${order.customerPhone}\n` +
      (order.customerAddress ? `📍 *Endereço:* ${order.customerAddress}\n` : '') +
      methodLine +
      whenLine +
      payLine +
      `\n📦 *Itens:*\n${items}\n\n` +
      feeLine +
      pointsLine +
      `💰 *TOTAL:* R$ ${order.total.toFixed(2)}\n` +
      earnedLine +
      (order.notes ? `\n📝 *Observações:* ${order.notes}\n` : '') +
      `\n🔗 Acompanhe: ${trackingUrl}`;

    const encodedMessage = encodeURIComponent(message);
    window.open(`https://wa.me/${settings.whatsappNumber}?text=${encodedMessage}`, '_blank');
  };

  return (
    <AppContext.Provider value={{
      products, categories, cart, orders, coupons, gallery, banners, reviews, customerPoints, settings, isAuthenticated,
      login, logout,
      addProduct, updateProduct, deleteProduct,
      addCategory, updateCategory, deleteCategory,
      addToCart, updateCartItem, removeFromCart, clearCart, getCartTotal,
      createOrder, updateOrderStatus, updateOrderPayment, getOrder,
      addCoupon, updateCoupon, deleteCoupon, applyCoupon,
      addGalleryImage, deleteGalleryImage,
      addBanner, updateBanner, deleteBanner, getActiveBanners,
      addReview, getProductReviews, getProductRating,
      getCustomerPoints,
      updateSettings, sendWhatsAppOrder,
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useAppContext must be used within AppProvider');
  return context;
};
