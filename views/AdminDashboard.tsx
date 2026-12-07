import React, { useState, useMemo, useRef, useEffect, useCallback, useDeferredValue } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import {
  DollarSign,
  BarChart3,
  ShoppingCart,
  TrendingUp,
  Search,
  CreditCard,
  ArrowUpDown,
  ChevronRight,
  Package,
  Filter,
  Receipt,
  Store,
  Tag,
  Layers,
  Sparkles,
  ShoppingBag,
  Palette,
  Plus,
  Ticket,
  Settings,
  ClipboardList,
  ArrowLeft,
  Flame,
  Boxes,
} from 'lucide-react';
import { sanitizeStoreLogoUrl, useAppContext } from '../store';
import { Order, OrderItem, OrderStatus } from '../types';
import { useTheme } from '../src/contexts/ThemeContext';
import { useStoreContext } from '../src/contexts/StoreContext';
import { attachTilt3D } from '../src/lib/tilt3d';

const formatCurrency = (value: number): string =>
  (Number.isFinite(value) ? value : 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });

const formatDateTime = (iso: string): string => {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const getOrderAmount = (order: Order): number => {
  const raw = typeof order.finalValue === 'number' && order.finalValue > 0 ? order.finalValue : order.totalValue;
  return Number.isFinite(raw) ? raw : 0;
};

const getOrderItemSubtotal = (item: OrderItem): number => {
  const unitPrice = typeof item.finalPrice === 'number' ? item.finalPrice : Number(item.price || 0);
  const qty = Number(item.quantity) || 0;
  return Number.isFinite(unitPrice * qty) ? unitPrice * qty : 0;
};

const getCustomerKey = (order: Order): string => {
  const cleanPhone = (order.customerPhone || '').replace(/\D/g, '');
  if (cleanPhone.length >= 8) return `phone:${cleanPhone}`;
  return `name:${(order.customerName || 'Cliente').trim().toLowerCase()}`;
};

const getInitials = (name: string): string => {
  const parts = (name || 'CL').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const normalizePaymentLabel = (raw?: string): { key: string; label: string } => {
  const trimmed = (raw || 'Não informado').trim();
  const lower = trimmed.toLowerCase();
  if (lower.includes('pix')) return { key: 'PIX', label: 'Pix' };
  if (lower.includes('crédito') || lower.includes('credito') || lower.includes('credit')) {
    return { key: 'CREDITO', label: 'Cartão de Crédito' };
  }
  if (lower.includes('débito') || lower.includes('debito') || lower.includes('debit')) {
    return { key: 'DEBITO', label: 'Cartão de Débito' };
  }
  if (lower.includes('dinheiro') || lower.includes('cash') || lower.includes('espécie')) {
    return { key: 'DINHEIRO', label: 'Dinheiro' };
  }
  if (lower.includes('vale') || lower.includes('ticket') || lower.includes('vr')) {
    return { key: 'VALE', label: 'Vale / Ticket' };
  }
  return { key: trimmed.toUpperCase(), label: trimmed };
};

const CATEGORY_PALETTES = [
  {
    icon: ShoppingBag,
    badgeLight: 'bg-blue-50 text-blue-700 border-blue-200',
    badgeDark: 'dark:bg-blue-500/15 dark:text-blue-400 dark:border-blue-500/30',
    bar: 'bg-gradient-to-r from-blue-600 to-indigo-500',
  },
  {
    icon: Layers,
    badgeLight: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    badgeDark: 'dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30',
    bar: 'bg-gradient-to-r from-indigo-600 to-blue-500',
  },
  {
    icon: Flame,
    badgeLight: 'bg-amber-50 text-amber-700 border-amber-200',
    badgeDark: 'dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
    bar: 'bg-gradient-to-r from-amber-500 to-orange-500',
  },
  {
    icon: Sparkles,
    badgeLight: 'bg-sky-50 text-sky-700 border-sky-200',
    badgeDark: 'dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30',
    bar: 'bg-gradient-to-r from-sky-500 to-blue-600',
  },
  {
    icon: Tag,
    badgeLight: 'bg-purple-50 text-purple-700 border-purple-200',
    badgeDark: 'dark:bg-purple-500/15 dark:text-purple-300 dark:border-purple-500/30',
    bar: 'bg-gradient-to-r from-purple-600 to-indigo-500',
  },
  {
    icon: Boxes,
    badgeLight: 'bg-rose-50 text-rose-700 border-rose-200',
    badgeDark: 'dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30',
    bar: 'bg-gradient-to-r from-rose-500 to-pink-500',
  },
] as const;

const PIE_HEX_COLORS = ['#2563EB', '#6366F1', '#0EA5E9', '#F59E0B', '#8B5CF6', '#EC4899'];
const PIE_DOT_CLASSES = [
  'bg-blue-600',
  'bg-indigo-500',
  'bg-sky-500',
  'bg-amber-500',
  'bg-purple-500',
  'bg-pink-500',
];

// ==========================================
// ANIMATED COUNTER COMPONENT
// ==========================================
const AnimatedCounter = React.memo(
  ({
    value,
    prefix = '',
    suffix = '',
    decimals = 0,
  }: {
    value: number;
    prefix?: string;
    suffix?: string;
    decimals?: number;
  }) => {
    const [displayValue, setDisplayValue] = useState(0);
    const currentValRef = useRef(0);

    useEffect(() => {
      const end = Number.isFinite(value) ? value : 0;
      const start = currentValRef.current;

      if (
        Math.abs(end - start) < 0.0001 ||
        (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
      ) {
        currentValRef.current = end;
        setDisplayValue(end);
        return;
      }

      const duration = start === 0 ? 580 : 360;
      const startTime = performance.now();
      let rafId = 0;

      const updateCount = (currentTime: number) => {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const easeProgress = 1 - Math.pow(1 - progress, 3);
        const current = start + (end - start) * easeProgress;

        currentValRef.current = current;
        setDisplayValue(current);

        if (progress < 1) {
          rafId = requestAnimationFrame(updateCount);
        } else {
          currentValRef.current = end;
        }
      };

      rafId = requestAnimationFrame(updateCount);
      return () => cancelAnimationFrame(rafId);
    }, [value]);

    const formatted = displayValue.toLocaleString('pt-BR', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });

    return (
      <span>
        {prefix}
        {formatted}
        {suffix}
      </span>
    );
  }
);

// ==========================================
// SPOTLIGHT CARD COMPONENT (3D Tilt + Glow)
// ==========================================
const SpotlightCard = React.memo(
  ({
    children,
    className = '',
    onClick,
  }: {
    children: React.ReactNode;
    className?: string;
    onClick?: () => void;
  }) => {
    const cardRef = useRef<HTMLDivElement>(null);
    const glowRef = useRef<HTMLDivElement>(null);
    const rectRef = useRef<DOMRect | null>(null);
    const rafRef = useRef<number | null>(null);
    const pointerPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

    useEffect(() => {
      const detach = attachTilt3D(cardRef.current, 6);
      return () => {
        detach();
        if (rafRef.current !== null) {
          cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
      };
    }, []);

    const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
      const card = cardRef.current;
      if (!card || !glowRef.current) return;
      if (!rectRef.current) {
        rectRef.current = card.getBoundingClientRect();
      }
      pointerPosRef.current.x = e.clientX - rectRef.current.left;
      pointerPosRef.current.y = e.clientY - rectRef.current.top;

      if (rafRef.current === null) {
        rafRef.current = requestAnimationFrame(() => {
          rafRef.current = null;
          if (!glowRef.current) return;
          const { x, y } = pointerPosRef.current;
          glowRef.current.style.background = `radial-gradient(520px circle at ${x}px ${y}px, rgba(37, 99, 235, 0.12), rgba(99, 102, 241, 0.04) 42%, transparent 70%)`;
        });
      }
    }, []);

    const handlePointerEnter = useCallback(() => {
      if (cardRef.current) {
        rectRef.current = cardRef.current.getBoundingClientRect();
      }
      if (glowRef.current) glowRef.current.style.opacity = '1';
    }, []);

    const handlePointerLeave = useCallback(() => {
      rectRef.current = null;
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (glowRef.current) glowRef.current.style.opacity = '0';
    }, []);

    return (
      <div
        ref={cardRef}
        onPointerMove={handlePointerMove}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        onClick={onClick}
        className={`card-borda-conica shadow-[0_14px_34px_-18px_rgba(15,23,42,0.14)] dark:shadow-[0_14px_34px_-18px_rgba(0,0,0,0.82)] will-change-transform ${className}`}
      >
        <div className="conteudo relative overflow-hidden border border-gray-200/80 dark:border-white/[0.06] p-5 transition-colors duration-200 hover:border-blue-400/50 dark:hover:border-white/[0.14]">
          <div
            ref={glowRef}
            className="pointer-events-none absolute -inset-px transition-opacity duration-300 ease-out"
            style={{ opacity: 0 }}
          />
          <div className="relative z-10">{children}</div>
        </div>
      </div>
    );
  }
);

interface CustomerAggregate {
  key: string;
  name: string;
  phone: string;
  ordersCount: number;
  completedOrdersCount: number;
  openOrdersCount: number;
  openValue: number;
  totalSpent: number;
  itemsCount: number;
  lastOrderAt: string;
  byCategory: Record<string, number>;
}

export const AdminDashboard: React.FC = () => {
  const { orders, products, categories, coupons, settings } = useAppContext();
  const { activeStore, storeSettings } = useStoreContext();
  const { theme } = useTheme();
  const navigate = useNavigate();

  const isDark = theme === 'dark';

  const [timeRange, setTimeRange] = useState<'7 days' | '30 days' | '3 months'>('30 days');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedCustomerFilter, setSelectedCustomerFilter] = useState<string>('ALL');

  const [visibleSeries, setVisibleSeries] = useState({
    vendasPeriodo: true,
    recebimentosConfirmados: true,
  });

  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [statusFilter, setStatusFilter] = useState<'All' | 'Completed' | 'Open'>('All');
  const [sortAsc, setSortAsc] = useState(true);
  const [logoError, setLogoError] = useState(false);

  const storeName = activeStore?.commercial_name || activeStore?.name || settings.name || 'Minha Loja';
  const storeSlug = activeStore?.slug || settings.subdomain || 'loja';
  const storeLogoUrl = sanitizeStoreLogoUrl(
    activeStore ? storeSettings?.logo_url : settings.logoUrl
  );

  useEffect(() => {
    setLogoError(false);
  }, [storeLogoUrl]);

  // Map product id & normalized name -> category name
  const { productCategoryById, productCategoryByName } = useMemo(() => {
    const byId = new Map<string, string>();
    const byName = new Map<string, string>();
    for (const p of products) {
      const cat = (p.category || 'Geral').trim() || 'Geral';
      byId.set(p.id, cat);
      byName.set(p.name.trim().toLowerCase(), cat);
    }
    return { productCategoryById: byId, productCategoryByName: byName };
  }, [products]);

  const resolveItemCategory = useCallback(
    (item: OrderItem): string => {
      if (item.productId && productCategoryById.has(item.productId)) {
        return productCategoryById.get(item.productId)!;
      }
      if (item.id && productCategoryById.has(item.id)) {
        return productCategoryById.get(item.id)!;
      }
      const byName = productCategoryByName.get((item.name || '').trim().toLowerCase());
      if (byName) return byName;
      return categories[0]?.name || 'Geral';
    },
    [productCategoryById, productCategoryByName, categories]
  );

  // Valid (non-canceled) orders across the store
  const validOrders = useMemo(
    () => orders.filter((o) => o.status !== OrderStatus.CANCELADO),
    [orders]
  );

  // Dynamic category list from configured store categories + any category used by products or order items
  const allCategories = useMemo(() => {
    const set = new Set<string>();
    const sorted = [...categories].sort((a, b) => (a.order_index ?? 0) - (b.order_index ?? 0));
    for (const c of sorted) {
      if (c.name.trim()) set.add(c.name.trim());
    }
    for (const p of products) {
      if (p.category?.trim()) set.add(p.category.trim());
    }
    for (const o of validOrders) {
      for (const item of o.items || []) {
        set.add(resolveItemCategory(item));
      }
    }
    if (set.size === 0) set.add('Geral');
    return Array.from(set);
  }, [categories, products, validOrders, resolveItemCategory]);

  useEffect(() => {
    if (selectedCategory !== 'ALL' && !allCategories.includes(selectedCategory)) {
      setSelectedCategory('ALL');
    }
  }, [allCategories, selectedCategory]);

  // Customer aggregates built from real orders
  const customersList = useMemo<CustomerAggregate[]>(() => {
    const map = new Map<string, CustomerAggregate>();

    for (const order of validOrders) {
      const key = getCustomerKey(order);
      const amount = getOrderAmount(order);
      const isCompleted = order.status === OrderStatus.CONCLUIDO;
      const isOpen =
        order.status === OrderStatus.NOVO ||
        order.status === OrderStatus.EM_PREPARACAO ||
        order.status === OrderStatus.SAIU_ENTREGA;

      let entry = map.get(key);
      if (!entry) {
        entry = {
          key,
          name: (order.customerName || 'Cliente').trim() || 'Cliente',
          phone: (order.customerPhone || '').trim(),
          ordersCount: 0,
          completedOrdersCount: 0,
          openOrdersCount: 0,
          openValue: 0,
          totalSpent: 0,
          itemsCount: 0,
          lastOrderAt: order.createdAt,
          byCategory: {},
        };
        map.set(key, entry);
      }

      if (!entry.phone && order.customerPhone) {
        entry.phone = order.customerPhone.trim();
      }
      if (new Date(order.createdAt).getTime() > new Date(entry.lastOrderAt).getTime()) {
        entry.lastOrderAt = order.createdAt;
      }

      entry.ordersCount += 1;
      entry.totalSpent += amount;
      if (isCompleted) entry.completedOrdersCount += 1;
      if (isOpen) {
        entry.openOrdersCount += 1;
        entry.openValue += amount;
      }

      for (const item of order.items || []) {
        const cat = resolveItemCategory(item);
        const sub = getOrderItemSubtotal(item);
        entry.byCategory[cat] = (entry.byCategory[cat] || 0) + sub;
        entry.itemsCount += Number(item.quantity) || 0;
      }
    }

    return Array.from(map.values()).sort((a, b) => b.totalSpent - a.totalSpent);
  }, [validOrders, resolveItemCategory]);

  const activeTargetCustomer = useMemo(() => {
    if (selectedCustomerFilter === 'ALL') return null;
    return customersList.find((c) => c.key === selectedCustomerFilter) || null;
  }, [selectedCustomerFilter, customersList]);

  useEffect(() => {
    if (selectedCustomerFilter !== 'ALL' && !activeTargetCustomer) {
      setSelectedCustomerFilter('ALL');
    }
  }, [selectedCustomerFilter, activeTargetCustomer]);

  // Orders scoped to active customer filter (or entire store)
  const scopedValidOrders = useMemo(() => {
    if (!activeTargetCustomer) return validOrders;
    return validOrders.filter((o) => getCustomerKey(o) === activeTargetCustomer.key);
  }, [validOrders, activeTargetCustomer]);

  // Real category breakdown (100% computed from actual order items)
  const categoryStats = useMemo(() => {
    const totals: Record<string, { totalSpent: number; itemsCount: number; ordersCount: number }> = {};
    for (const cat of allCategories) {
      totals[cat] = { totalSpent: 0, itemsCount: 0, ordersCount: 0 };
    }

    for (const order of scopedValidOrders) {
      const seenCats = new Set<string>();
      for (const item of order.items || []) {
        const cat = resolveItemCategory(item);
        if (!totals[cat]) {
          totals[cat] = { totalSpent: 0, itemsCount: 0, ordersCount: 0 };
        }
        totals[cat].totalSpent += getOrderItemSubtotal(item);
        totals[cat].itemsCount += Number(item.quantity) || 0;
        seenCats.add(cat);
      }
      seenCats.forEach((cat) => {
        totals[cat].ordersCount += 1;
      });
    }

    return totals;
  }, [allCategories, scopedValidOrders, resolveItemCategory]);

  const totalSalesAllCategories = useMemo(
    () => scopedValidOrders.reduce((acc, o) => acc + getOrderAmount(o), 0),
    [scopedValidOrders]
  );

  const totalCategoryItemsSubtotal = useMemo(
    () => Object.values(categoryStats).reduce((acc, s) => acc + s.totalSpent, 0),
    [categoryStats]
  );

  const selectedCategorySpent = useMemo(() => {
    if (selectedCategory === 'ALL') return totalSalesAllCategories;
    return categoryStats[selectedCategory]?.totalSpent || 0;
  }, [selectedCategory, totalSalesAllCategories, categoryStats]);

  // Open orders vs confirmed payments vs completion rate
  const {
    openOrdersCount,
    openOrdersValue,
    confirmedOrdersCount,
    confirmedRevenue,
    pendingPaymentValue,
    completedOrdersCount,
    completionRate,
  } = useMemo(() => {
    let openCount = 0;
    let openVal = 0;
    let confCount = 0;
    let confVal = 0;
    let pendVal = 0;
    let compCount = 0;

    for (const o of scopedValidOrders) {
      const amount = getOrderAmount(o);
      const isCompleted = o.status === OrderStatus.CONCLUIDO;
      const isOpen =
        o.status === OrderStatus.NOVO ||
        o.status === OrderStatus.EM_PREPARACAO ||
        o.status === OrderStatus.SAIU_ENTREGA;
      const isPaid = o.paymentStatus === 'paid' || isCompleted;

      if (isCompleted) compCount += 1;
      if (isOpen) {
        openCount += 1;
        openVal += amount;
      }
      if (isPaid) {
        confCount += 1;
        confVal += amount;
      } else {
        pendVal += amount;
      }
    }

    const rate = scopedValidOrders.length > 0 ? (compCount / scopedValidOrders.length) * 100 : 100;

    return {
      openOrdersCount: openCount,
      openOrdersValue: openVal,
      confirmedOrdersCount: confCount,
      confirmedRevenue: confVal,
      pendingPaymentValue: pendVal,
      completedOrdersCount: compCount,
      completionRate: rate,
    };
  }, [scopedValidOrders]);

  const toLocalYmd = useCallback((dateObj: Date) => {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const day = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }, []);

  // Real AreaChart Data: strictly real orders by day
  const chartData = useMemo(() => {
    const days = timeRange === '7 days' ? 7 : timeRange === '30 days' ? 30 : 90;
    const result: Array<{
      date: string;
      vendasPeriodo: number;
      recebimentosConfirmados: number;
    }> = [];

    let referenceDate = new Date();
    const allDates = scopedValidOrders
      .map((o) => new Date(o.createdAt).getTime())
      .filter((t) => !Number.isNaN(t));

    if (allDates.length > 0) {
      const maxTxDate = new Date(Math.max(...allDates));
      if (maxTxDate > referenceDate) {
        referenceDate = maxTxDate;
      }
    }

    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(referenceDate);
      d.setDate(d.getDate() - i);
      const ymd = toLocalYmd(d);
      const dateStr = d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });

      const dayOrders = scopedValidOrders.filter((o) => {
        const parsed = new Date(o.createdAt);
        if (Number.isNaN(parsed.getTime())) return false;
        return toLocalYmd(parsed) === ymd || o.createdAt.startsWith(ymd);
      });

      let daySales = 0;
      let dayConfirmed = 0;

      for (const order of dayOrders) {
        const isConfirmed = order.paymentStatus === 'paid' || order.status === OrderStatus.CONCLUIDO;
        if (selectedCategory === 'ALL') {
          const amount = getOrderAmount(order);
          daySales += amount;
          if (isConfirmed) dayConfirmed += amount;
        } else {
          const catAmount = (order.items || [])
            .filter((it) => resolveItemCategory(it) === selectedCategory)
            .reduce((sum, it) => sum + getOrderItemSubtotal(it), 0);
          daySales += catAmount;
          if (isConfirmed) dayConfirmed += catAmount;
        }
      }

      result.push({
        date: dateStr,
        vendasPeriodo: Number(daySales.toFixed(2)),
        recebimentosConfirmados: Number(dayConfirmed.toFixed(2)),
      });
    }

    return result;
  }, [timeRange, scopedValidOrders, selectedCategory, resolveItemCategory, toLocalYmd]);

  // Trailing 7 days BarChart dataset
  const { last7DaysSalesData, last7DaysSummary } = useMemo(() => {
    let referenceDate = new Date();
    const orderTimestamps = scopedValidOrders
      .map((o) => new Date(o.createdAt).getTime())
      .filter((t) => !Number.isNaN(t));

    if (orderTimestamps.length > 0) {
      const maxTxDate = new Date(Math.max(...orderTimestamps));
      if (maxTxDate > referenceDate) {
        referenceDate = maxTxDate;
      }
    }

    const daysList: Array<{
      date: string;
      fullDate: string;
      weekday: string;
      isoDate: string;
      totalVendas: number;
      quantidadePedidos: number;
      itensVendidos: number;
    }> = [];

    for (let i = 6; i >= 0; i--) {
      const d = new Date(referenceDate);
      d.setDate(d.getDate() - i);
      const ymd = toLocalYmd(d);
      const shortDate = d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
      const weekday = d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
      const fullDate = d.toLocaleDateString('pt-BR', {
        weekday: 'long',
        day: '2-digit',
        month: '2-digit',
      });

      const dayOrders = scopedValidOrders.filter((o) => {
        const parsed = new Date(o.createdAt);
        if (Number.isNaN(parsed.getTime())) return false;
        return toLocalYmd(parsed) === ymd || o.createdAt.startsWith(ymd);
      });

      let dayTotal = 0;
      let dayItems = 0;

      for (const order of dayOrders) {
        if (selectedCategory === 'ALL') {
          dayTotal += getOrderAmount(order);
          dayItems += (order.items || []).reduce((acc, it) => acc + (Number(it.quantity) || 0), 0);
        } else {
          const matching = (order.items || []).filter((it) => resolveItemCategory(it) === selectedCategory);
          dayTotal += matching.reduce((acc, it) => acc + getOrderItemSubtotal(it), 0);
          dayItems += matching.reduce((acc, it) => acc + (Number(it.quantity) || 0), 0);
        }
      }

      daysList.push({
        date: shortDate,
        fullDate: fullDate.charAt(0).toUpperCase() + fullDate.slice(1),
        weekday: weekday.charAt(0).toUpperCase() + weekday.slice(1),
        isoDate: ymd,
        totalVendas: Number(dayTotal.toFixed(2)),
        quantidadePedidos: dayOrders.length,
        itensVendidos: dayItems,
      });
    }

    const total7Days = daysList.reduce((acc, d) => acc + d.totalVendas, 0);
    const totalOrders7Days = daysList.reduce((acc, d) => acc + d.quantidadePedidos, 0);
    const maxDayValue = Math.max(...daysList.map((d) => d.totalVendas), 0);
    const peakDay = maxDayValue > 0 ? daysList.find((d) => d.totalVendas === maxDayValue) || null : null;

    return {
      last7DaysSalesData: daysList,
      last7DaysSummary: {
        total: total7Days,
        dailyAverage: total7Days / 7,
        ordersCount: totalOrders7Days,
        maxDayValue,
        peakDay,
      },
    };
  }, [scopedValidOrders, selectedCategory, resolveItemCategory, toLocalYmd]);

  // Operational metrics
  const operationalMetrics = useMemo(() => {
    const now = new Date();
    const todayPrefix = toLocalYmd(now);
    const monthPrefix = todayPrefix.slice(0, 7);

    let todayRevenue = 0;
    let monthRevenue = 0;
    const methodTotals = new Map<string, { key: string; name: string; value: number }>();
    const productRanking = new Map<string, { name: string; qty: number; revenue: number }>();

    for (const order of scopedValidOrders) {
      const amount = getOrderAmount(order);
      const parsed = new Date(order.createdAt);
      const orderYmd = !Number.isNaN(parsed.getTime()) ? toLocalYmd(parsed) : order.createdAt.slice(0, 10);

      if (orderYmd === todayPrefix) todayRevenue += amount;
      if (orderYmd.startsWith(monthPrefix)) monthRevenue += amount;

      const pm = normalizePaymentLabel(order.paymentMethod);
      const existingPm = methodTotals.get(pm.key) || { key: pm.key, name: pm.label, value: 0 };
      existingPm.value += amount;
      methodTotals.set(pm.key, existingPm);

      for (const item of order.items || []) {
        if (selectedCategory !== 'ALL' && resolveItemCategory(item) !== selectedCategory) continue;
        const itemName = (item.name || 'Produto').trim() || 'Produto';
        const prev = productRanking.get(itemName) || { name: itemName, qty: 0, revenue: 0 };
        prev.qty += Number(item.quantity) || 0;
        prev.revenue += getOrderItemSubtotal(item);
        productRanking.set(itemName, prev);
      }
    }

    const activeProductsCount = products.filter((p) => p.active && p.inStock !== false).length;
    const unavailableProductsCount = products.filter((p) => !p.active || p.inStock === false).length;
    const activeCouponsCount = coupons.filter((c) => c.active).length;
    const avgTicket = scopedValidOrders.length > 0 ? totalSalesAllCategories / scopedValidOrders.length : 0;

    const paymentDistribution = Array.from(methodTotals.values())
      .map((entry) => ({ ...entry, value: Number(entry.value.toFixed(2)) }))
      .sort((a, b) => b.value - a.value);

    const topProducts = Array.from(productRanking.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6)
      .map((p) => ({
        ...p,
        shortName: p.name.length > 18 ? `${p.name.slice(0, 18)}…` : p.name,
        revenue: Number(p.revenue.toFixed(2)),
      }));

    return {
      todayRevenue,
      monthRevenue,
      avgTicket,
      activeCouponsCount,
      activeProductsCount,
      unavailableProductsCount,
      paymentDistribution,
      topProducts,
    };
  }, [
    scopedValidOrders,
    products,
    coupons,
    totalSalesAllCategories,
    selectedCategory,
    resolveItemCategory,
    toLocalYmd,
  ]);

  const tableCategories = useMemo(() => {
    return [...allCategories]
      .sort((a, b) => (categoryStats[b]?.totalSpent || 0) - (categoryStats[a]?.totalSpent || 0))
      .slice(0, 4);
  }, [allCategories, categoryStats]);

  const filteredCustomers = useMemo(() => {
    const q = deferredSearchQuery.trim().toLowerCase();
    return customersList
      .filter((cust) => {
        const matchesSearch =
          !q ||
          cust.name.toLowerCase().includes(q) ||
          cust.phone.toLowerCase().includes(q);
        const matchesStatus =
          statusFilter === 'All' ||
          (statusFilter === 'Completed' && cust.completedOrdersCount > 0) ||
          (statusFilter === 'Open' && cust.openOrdersCount > 0);
        return matchesSearch && matchesStatus;
      })
      .sort((a, b) => {
        if (sortAsc) return a.name.localeCompare(b.name, 'pt-BR');
        return b.name.localeCompare(a.name, 'pt-BR');
      });
  }, [customersList, deferredSearchQuery, statusFilter, sortAsc]);

  const filteredCustomerOrders = useMemo(() => {
    if (!activeTargetCustomer) return [];
    return scopedValidOrders
      .map((order) => {
        const matchingItems =
          selectedCategory === 'ALL'
            ? order.items || []
            : (order.items || []).filter((it) => resolveItemCategory(it) === selectedCategory);
        const filteredSubtotal =
          selectedCategory === 'ALL'
            ? getOrderAmount(order)
            : matchingItems.reduce((acc, it) => acc + getOrderItemSubtotal(it), 0);
        return {
          ...order,
          matchingItems,
          filteredSubtotal,
        };
      })
      .filter((o) => o.matchingItems.length > 0 || selectedCategory === 'ALL')
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [activeTargetCustomer, scopedValidOrders, selectedCategory, resolveItemCategory]);

  const getCategoryMeta = useCallback((index: number) => {
    return CATEGORY_PALETTES[index % CATEGORY_PALETTES.length];
  }, []);

  // Theme-aware Recharts tokens (ZapStore Design System Blue/Indigo)
  const chartGridStroke = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.07)';
  const chartAxisStroke = isDark ? '#9ca3af' : '#64748b';
  const chartCursorFill = isDark ? 'rgba(59, 130, 246, 0.1)' : 'rgba(37, 99, 235, 0.08)';

  const quickShortcuts = [
    { label: 'Editor visual', icon: Palette, path: '/admin/editor' },
    { label: 'Novo produto', icon: Plus, path: '/admin/products?action=new' },
    { label: 'Pedidos', icon: ClipboardList, path: '/admin/orders' },
    { label: 'Cupons', icon: Ticket, path: '/admin/coupons' },
    { label: 'Configurações', icon: Settings, path: '/admin/settings' },
  ];

  const getOrderStatusBadgeClass = (status: OrderStatus) => {
    switch (status) {
      case OrderStatus.CONCLUIDO:
        return 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30';
      case OrderStatus.CANCELADO:
        return 'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/15 dark:text-red-400 dark:border-red-500/30';
      case OrderStatus.SAIU_ENTREGA:
        return 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30';
      case OrderStatus.EM_PREPARACAO:
        return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30';
      default:
        return 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30';
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6 animate-in fade-in duration-300">
      {/* ================================================================ */}
      {/* EXECUTIVE STORE BANNER / CUSTOMER SCOPE FILTER                   */}
      {/* ================================================================ */}
      <div className="executive-surface rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -left-12 w-64 h-40 rounded-full bg-blue-600/[0.08] blur-3xl"
        />

        <div className="flex items-center gap-3.5 relative z-10 min-w-0">
          <div className="w-12 h-12 rounded-full bg-gray-100 dark:bg-gray-800 p-0.5 ring-2 ring-blue-600/30 shadow-sm flex items-center justify-center shrink-0 overflow-hidden">
            {activeTargetCustomer ? (
              <span className="w-full h-full rounded-full bg-blue-700 text-white font-bold text-sm flex items-center justify-center">
                {getInitials(activeTargetCustomer.name)}
              </span>
            ) : storeLogoUrl && !logoError ? (
              <img
                src={storeLogoUrl}
                alt={storeName}
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setLogoError(true)}
                className="w-full h-full rounded-full object-cover"
              />
            ) : (
              <span className="w-full h-full rounded-full bg-blue-700 text-white flex items-center justify-center">
                <Store className="w-5 h-5" />
              </span>
            )}
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
              <h1 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white tracking-tight truncate">
                {activeTargetCustomer ? `Dashboard Individual — ${activeTargetCustomer.name}` : storeName}
              </h1>
              <span className="text-gray-300 dark:text-gray-600 hidden sm:inline" aria-hidden="true">
                ·
              </span>
              <span className="text-xs font-medium text-blue-700 dark:text-blue-400 font-mono tabular-nums">
                {activeTargetCustomer
                  ? activeTargetCustomer.phone || 'Cliente da loja'
                  : `/${storeSlug}`}
              </span>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              {activeTargetCustomer
                ? `Indicadores e gráficos refletindo exclusivamente os pedidos reais deste cliente na ${storeName}.`
                : `Dados reais consolidados de vendas e recebimentos · ${validOrders.length} pedido(s) · ${customersList.length} cliente(s) · ${products.length} produto(s)`}
            </p>
          </div>
        </div>

        <div className="flex flex-col xs:flex-row flex-wrap items-stretch xs:items-center gap-2 w-full sm:w-auto relative z-10">
          <select
            aria-label="Filtrar dashboard por cliente"
            value={selectedCustomerFilter}
            onChange={(e) => setSelectedCustomerFilter(e.target.value)}
            className="w-full xs:w-auto xs:max-w-[260px] min-h-[42px] sm:min-h-[38px] bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 hover:border-blue-500/50 rounded-xl px-3.5 py-2 text-xs text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors cursor-pointer"
          >
            <option value="ALL">Visão Consolidada (Todos os Clientes)</option>
            {customersList.map((cust) => (
              <option key={cust.key} value={cust.key}>
                Cliente: {cust.name}
                {cust.phone ? ` (${cust.phone})` : ''}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => navigate('/admin/editor')}
            className="min-h-[42px] sm:min-h-[38px] px-3.5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-xs text-white font-semibold transition-all active:scale-[0.98] cursor-pointer shadow-sm whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5"
          >
            <Palette className="w-3.5 h-3.5" />
            <span>Editor Visual</span>
          </button>
        </div>
      </div>

      {/* ================================================================ */}
      {/* 1. REAL METRICS CARDS GRID (4 SPOTLIGHT CARDS)                   */}
      {/* ================================================================ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Faturamento / Gasto Real */}
        <SpotlightCard>
          <div className="flex items-center justify-between mb-3">
            <span className="text-gray-500 dark:text-gray-400 text-xs font-medium">
              {activeTargetCustomer ? 'Gasto Total do Cliente' : 'Faturamento Real Registrado'}
            </span>
            <ShoppingCart className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <div className="text-2xl sm:text-[26px] font-bold tracking-tight text-gray-900 dark:text-white tabular-nums">
              <AnimatedCounter value={selectedCategorySpent} prefix="R$ " decimals={2} />
            </div>
            <span className="text-[11px] font-medium text-blue-700 dark:text-blue-400 tabular-nums shrink-0">
              {scopedValidOrders.length} pedido(s)
            </span>
          </div>
          <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-2.5 leading-relaxed">
            {selectedCategory === 'ALL'
              ? activeTargetCustomer
                ? 'Soma real de todos os pedidos válidos deste cliente'
                : 'Soma real de todos os pedidos ativos e concluídos'
              : `Vendas reais na categoria ${selectedCategory}`}
          </p>
        </SpotlightCard>

        {/* Card 2: Pedidos em Andamento */}
        <SpotlightCard onClick={() => navigate('/admin/orders')} className="cursor-pointer">
          <div className="flex items-center justify-between mb-3">
            <span className="text-gray-500 dark:text-gray-400 text-xs font-medium">
              Pedidos em Andamento
            </span>
            <Receipt className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <div className="text-2xl sm:text-[26px] font-bold tracking-tight text-gray-900 dark:text-white tabular-nums">
              <AnimatedCounter value={openOrdersValue} prefix="R$ " decimals={2} />
            </div>
            <span className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400 tabular-nums shrink-0">
              {openOrdersCount} ativo(s)
            </span>
          </div>
          <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-2.5 leading-relaxed">
            {openOrdersCount > 0
              ? 'Pedidos novos, em preparo ou em rota de entrega'
              : 'Nenhum pedido aguardando operação no momento'}
          </p>
        </SpotlightCard>

        {/* Card 3: Recebimentos Confirmados */}
        <SpotlightCard>
          <div className="flex items-center justify-between mb-3">
            <span className="text-gray-500 dark:text-gray-400 text-xs font-medium">
              Recebimentos Confirmados
            </span>
            <DollarSign className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <div className="text-2xl sm:text-[26px] font-bold tracking-tight text-gray-900 dark:text-white tabular-nums">
              <AnimatedCounter value={confirmedRevenue} prefix="R$ " decimals={2} />
            </div>
            <span className="text-[11px] font-medium text-blue-700 dark:text-blue-400 tabular-nums shrink-0">
              {confirmedOrdersCount} pago(s)
            </span>
          </div>
          <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-2.5 leading-relaxed tabular-nums">
            Pendente de confirmação: {formatCurrency(pendingPaymentValue)}
          </p>
        </SpotlightCard>

        {/* Card 4: Taxa de Conclusão Real */}
        <SpotlightCard>
          <div className="flex items-center justify-between mb-3">
            <span className="text-gray-500 dark:text-gray-400 text-xs font-medium">
              Taxa de Conclusão Real
            </span>
            <BarChart3 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <div className="text-2xl sm:text-[26px] font-bold tracking-tight text-gray-900 dark:text-white tabular-nums">
              <AnimatedCounter value={completionRate} suffix="%" decimals={1} />
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-700 dark:text-blue-400 shrink-0">
              <TrendingUp className="w-3 h-3" /> {openOrdersCount === 0 ? 'Em dia' : 'Em operação'}
            </span>
          </div>
          <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-2.5 leading-relaxed tabular-nums">
            {completedOrdersCount} de {scopedValidOrders.length} pedido(s) finalizados com sucesso
          </p>
        </SpotlightCard>
      </div>

      {/* ================================================================ */}
      {/* COMPACT REAL-TIME STORE KPI STRIP + QUICK SHORTCUTS              */}
      {/* ================================================================ */}
      {!activeTargetCustomer && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="executive-surface rounded-xl px-4 py-3">
              <span className="text-[11px] text-gray-500 dark:text-gray-400 font-medium block">
                Faturamento hoje
              </span>
              <span className="text-base font-bold text-gray-900 dark:text-white font-mono tabular-nums mt-0.5 block">
                {formatCurrency(operationalMetrics.todayRevenue)}
              </span>
            </div>

            <div className="executive-surface rounded-xl px-4 py-3">
              <span className="text-[11px] text-gray-500 dark:text-gray-400 font-medium block">
                Faturamento do mês
              </span>
              <span className="text-base font-bold text-blue-700 dark:text-blue-400 font-mono tabular-nums mt-0.5 block">
                {formatCurrency(operationalMetrics.monthRevenue)}
              </span>
            </div>

            <div className="executive-surface rounded-xl px-4 py-3">
              <span className="text-[11px] text-gray-500 dark:text-gray-400 font-medium block">
                Ticket médio
              </span>
              <span className="text-base font-bold text-gray-900 dark:text-white font-mono tabular-nums mt-0.5 block">
                {formatCurrency(operationalMetrics.avgTicket)}
              </span>
            </div>

            <button
              type="button"
              onClick={() => navigate('/admin/coupons')}
              className="executive-surface-interactive rounded-xl px-4 py-3 text-left cursor-pointer"
            >
              <span className="text-[11px] text-indigo-600 dark:text-indigo-400 font-medium block">
                Cupons ativos
              </span>
              <span className="text-base font-bold text-indigo-700 dark:text-indigo-300 font-mono tabular-nums mt-0.5 block">
                {operationalMetrics.activeCouponsCount} / {coupons.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/admin/products')}
              className="executive-surface-interactive rounded-xl px-4 py-3 text-left cursor-pointer"
            >
              <span className="text-[11px] text-gray-500 dark:text-gray-400 font-medium block">
                Produtos ativos
              </span>
              <span className="text-base font-bold text-gray-900 dark:text-white font-mono tabular-nums mt-0.5 block">
                {operationalMetrics.activeProductsCount} / {products.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/admin/products')}
              className="executive-surface-interactive rounded-xl px-4 py-3 text-left cursor-pointer hover:border-red-400/50"
            >
              <span className="text-[11px] text-red-600 dark:text-red-400 font-medium block">
                Pausados / Sem estoque
              </span>
              <span className="text-base font-bold text-red-600 dark:text-red-300 font-mono tabular-nums mt-0.5 block">
                {operationalMetrics.unavailableProductsCount} itens
              </span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {quickShortcuts.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => navigate(item.path)}
                className="executive-surface-interactive rounded-xl px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-200 inline-flex items-center gap-2 cursor-pointer"
              >
                <item.icon className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* 2. DASHBOARD DE VENDAS REAIS POR CATEGORIA                       */}
      {/* ================================================================ */}
      <div className="executive-surface rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Package className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <h2 className="text-base font-semibold tracking-tight text-gray-900 dark:text-white">
                {activeTargetCustomer
                  ? `Consumo por Categoria — ${activeTargetCustomer.name}`
                  : 'Dashboard de Vendas Reais por Categoria'}
              </h2>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              Clique em uma categoria para filtrar os indicadores, os gráficos e o extrato detalhado abaixo.
            </p>
          </div>

          {selectedCategory !== 'ALL' && (
            <button
              type="button"
              onClick={() => setSelectedCategory('ALL')}
              className="self-start sm:self-auto text-xs font-semibold text-blue-700 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 bg-blue-50 dark:bg-blue-500/15 border border-blue-200 dark:border-blue-500/30 px-3 py-1.5 rounded-lg transition cursor-pointer flex items-center gap-1.5"
            >
              <Filter className="w-3.5 h-3.5" />
              <span>Mostrar Todas as Categorias</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {allCategories.map((cat, idx) => {
            const stat = categoryStats[cat] || { totalSpent: 0, itemsCount: 0, ordersCount: 0 };
            const pct =
              totalCategoryItemsSubtotal > 0
                ? (stat.totalSpent / totalCategoryItemsSubtotal) * 100
                : 0;
            const meta = getCategoryMeta(idx);
            const Icon = meta.icon;
            const isSelected = selectedCategory === cat;

            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(isSelected ? 'ALL' : cat)}
                className={`text-left rounded-xl p-4 border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                  isSelected
                    ? 'bg-blue-50/90 dark:bg-blue-950/50 border-blue-600 ring-1 ring-blue-500/40 shadow-sm'
                    : 'bg-gray-50/70 dark:bg-gray-900/60 border-gray-200/80 dark:border-gray-700/70 hover:border-blue-400/60 hover:bg-gray-50 dark:hover:bg-gray-800/80'
                }`}
              >
                <div className="space-y-2 w-full">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border truncate max-w-[80%] ${meta.badgeLight} ${meta.badgeDark}`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{cat}</span>
                    </span>
                    <span className="text-[11px] font-mono tabular-nums text-gray-500 dark:text-gray-400 shrink-0">
                      {pct.toFixed(1)}%
                    </span>
                  </div>

                  <div className="pt-1">
                    <div className="text-xl font-bold text-gray-900 dark:text-white font-mono tabular-nums">
                      {formatCurrency(stat.totalSpent)}
                    </div>
                    <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5 tabular-nums">
                      {stat.itemsCount} item(ns) • {stat.ordersCount} pedido(s)
                    </div>
                  </div>
                </div>

                <div className="w-full space-y-1">
                  <div className="w-full h-1.5 bg-gray-200 dark:bg-gray-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${meta.bar}`}
                      style={{
                        width: `${Math.min(100, Math.max(pct, stat.totalSpent > 0 ? 6 : 0))}%`,
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-gray-500 dark:text-gray-400">
                    <span>{stat.totalSpent === 0 ? 'Sem vendas registradas' : 'Receita confirmada'}</span>
                    {isSelected && (
                      <span className="text-blue-700 dark:text-blue-400 font-semibold">
                        Filtro ativo
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* ================================================================ */}
      {/* 3. REAL ACTIVITY CHARTS (12-COL GRID)                            */}
      {/* ================================================================ */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left: AreaChart */}
        <div className="xl:col-span-7 executive-surface rounded-2xl p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="text-base font-semibold tracking-tight text-gray-900 dark:text-white">
                {activeTargetCustomer
                  ? `Evolução Real de Pedidos — ${activeTargetCustomer.name}`
                  : 'Movimentação Real da Loja & Recebimentos'}
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {selectedCategory === 'ALL'
                  ? 'Histórico diário fiel aos pedidos e recebimentos reais registrados (sem valores simulados)'
                  : `Exibindo evolução real para a categoria: ${selectedCategory}`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Período do gráfico"
                value={timeRange}
                onChange={(e) => setTimeRange(e.target.value as '7 days' | '30 days' | '3 months')}
                className="bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-1.5 text-xs text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 cursor-pointer"
              >
                <option value="7 days">Últimos 7 dias</option>
                <option value="30 days">Últimos 30 dias</option>
                <option value="3 months">Últimos 3 meses</option>
              </select>

              <select
                aria-label="Categoria do gráfico"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-1.5 text-xs text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 cursor-pointer max-w-[190px]"
              >
                <option value="ALL">Todas as Categorias ({allCategories.length})</option>
                {allCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => navigate('/admin/orders')}
                className="bg-blue-700 hover:bg-blue-800 text-white font-semibold text-xs px-3.5 py-1.5 rounded-lg transition-all active:scale-[0.98] shadow-sm cursor-pointer whitespace-nowrap"
              >
                Ver Pedidos
              </button>
            </div>
          </div>

          {/* Interactive Legend */}
          <div className="flex flex-wrap items-center justify-end gap-5 mb-4 text-xs">
            <button
              type="button"
              onClick={() =>
                setVisibleSeries((prev) => ({ ...prev, vendasPeriodo: !prev.vendasPeriodo }))
              }
              className={`flex items-center gap-2 transition-opacity cursor-pointer ${
                visibleSeries.vendasPeriodo ? 'opacity-100' : 'opacity-40'
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-sm bg-blue-600" />
              <span className="text-gray-600 dark:text-gray-300">
                {selectedCategory === 'ALL'
                  ? 'Vendas no Período (R$)'
                  : `Vendas em ${selectedCategory} (R$)`}
              </span>
            </button>
            <button
              type="button"
              onClick={() =>
                setVisibleSeries((prev) => ({
                  ...prev,
                  recebimentosConfirmados: !prev.recebimentosConfirmados,
                }))
              }
              className={`flex items-center gap-2 transition-opacity cursor-pointer ${
                visibleSeries.recebimentosConfirmados ? 'opacity-100' : 'opacity-40'
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-sm bg-indigo-500" />
              <span className="text-gray-600 dark:text-gray-300">Recebimentos Confirmados (R$)</span>
            </button>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradBlueDash" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={isDark ? 0.35 : 0.25} />
                    <stop offset="95%" stopColor="#1D4ED8" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="gradIndigoDash" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366F1" stopOpacity={isDark ? 0.26 : 0.18} />
                    <stop offset="95%" stopColor="#4F46E5" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={chartGridStroke} vertical={false} />
                <XAxis
                  dataKey="date"
                  stroke={chartAxisStroke}
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis hide />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="rounded-xl bg-white/95 dark:bg-gray-900/95 backdrop-blur-md border border-gray-200 dark:border-gray-700 p-3 shadow-xl text-xs space-y-1.5">
                          <div className="text-gray-500 dark:text-gray-400 font-medium mb-1">
                            {label}
                          </div>
                          {payload.map((entry, index) => (
                            <div key={index} className="flex items-center justify-between gap-5">
                              <span style={{ color: entry.color }}>{entry.name}:</span>
                              <span className="font-semibold text-gray-900 dark:text-white font-mono tabular-nums">
                                {formatCurrency(Number(entry.value))}
                              </span>
                            </div>
                          ))}
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                {visibleSeries.recebimentosConfirmados && (
                  <Area
                    type="monotone"
                    dataKey="recebimentosConfirmados"
                    name="Recebimentos Confirmados"
                    stroke="#6366F1"
                    strokeWidth={1.75}
                    fillOpacity={1}
                    fill="url(#gradIndigoDash)"
                    animationDuration={420}
                  />
                )}
                {visibleSeries.vendasPeriodo && (
                  <Area
                    type="monotone"
                    dataKey="vendasPeriodo"
                    name={selectedCategory === 'ALL' ? 'Vendas no Período' : `Vendas (${selectedCategory})`}
                    stroke={isDark ? '#3B82F6' : '#2563EB'}
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#gradBlueDash)"
                    animationDuration={420}
                  />
                )}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right: 7-Day Daily Sales BarChart */}
        <div className="xl:col-span-5 executive-surface rounded-2xl p-5 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <h2 className="text-base font-semibold tracking-tight text-gray-900 dark:text-white">
                    Vendas Totais Diárias (7 Dias)
                  </h2>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {selectedCategory === 'ALL'
                    ? 'Desempenho diário de pedidos válidos na última semana'
                    : `Vendas diárias em: ${selectedCategory}`}
                </p>
              </div>
              <span className="shrink-0 text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-500/30">
                Últimos 7 dias
              </span>
            </div>

            {/* 7-Day Mini KPI Strip */}
            <div className="grid grid-cols-1 xs:grid-cols-3 gap-2">
              <div className="rounded-lg bg-gray-50 dark:bg-gray-900/70 border border-gray-200/80 dark:border-gray-700/70 px-3 py-2">
                <span className="text-[10px] text-gray-500 dark:text-gray-400 block">Total 7d</span>
                <span className="text-sm font-bold text-gray-900 dark:text-white font-mono tabular-nums">
                  {formatCurrency(last7DaysSummary.total)}
                </span>
              </div>
              <div className="rounded-lg bg-gray-50 dark:bg-gray-900/70 border border-gray-200/80 dark:border-gray-700/70 px-3 py-2">
                <span className="text-[10px] text-gray-500 dark:text-gray-400 block">Média/dia</span>
                <span className="text-sm font-bold text-blue-700 dark:text-blue-400 font-mono tabular-nums">
                  {formatCurrency(last7DaysSummary.dailyAverage)}
                </span>
              </div>
              <div className="rounded-lg bg-gray-50 dark:bg-gray-900/70 border border-gray-200/80 dark:border-gray-700/70 px-3 py-2">
                <span className="text-[10px] text-gray-500 dark:text-gray-400 block">Dia Pico</span>
                <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 font-mono tabular-nums truncate block">
                  {last7DaysSummary.peakDay
                    ? `${last7DaysSummary.peakDay.date} (${formatCurrency(last7DaysSummary.peakDay.totalVendas)})`
                    : 'Sem vendas'}
                </span>
              </div>
            </div>
          </div>

          <div className="h-64 w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={last7DaysSalesData} margin={{ top: 10, right: 6, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="barBluePeak" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3B82F6" stopOpacity={1} />
                    <stop offset="100%" stopColor="#1D4ED8" stopOpacity={0.9} />
                  </linearGradient>
                  <linearGradient id="barBlueBase" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#60A5FA" stopOpacity={0.85} />
                    <stop offset="100%" stopColor="#2563EB" stopOpacity={0.7} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={chartGridStroke} vertical={false} />
                <XAxis
                  dataKey="date"
                  stroke={chartAxisStroke}
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke={chartAxisStroke}
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                  width={54}
                  tickFormatter={(value) => `R$ ${Number(value).toFixed(0)}`}
                />
                <Tooltip
                  cursor={{ fill: chartCursorFill }}
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const item = payload[0].payload as (typeof last7DaysSalesData)[number];
                      return (
                        <div className="rounded-lg bg-white dark:bg-gray-900 border border-blue-500/30 p-3 shadow-xl text-xs space-y-1.5">
                          <div className="text-gray-700 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-gray-700 pb-1">
                            {item.fullDate}
                          </div>
                          <div className="flex items-center justify-between gap-4">
                            <span className="text-blue-700 dark:text-blue-400">Vendas Totais:</span>
                            <span className="font-bold text-gray-900 dark:text-white font-mono tabular-nums">
                              {formatCurrency(item.totalVendas)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-4 text-[11px] text-gray-500 dark:text-gray-400">
                            <span>Registros:</span>
                            <span className="text-gray-700 dark:text-gray-200 font-medium tabular-nums">
                              {item.quantidadePedidos} pedido(s) • {item.itensVendidos} item(ns)
                            </span>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar dataKey="totalVendas" name="Vendas Totais" radius={[6, 6, 0, 0]} maxBarSize={38}>
                  {last7DaysSalesData.map((entry, idx) => {
                    const isPeak =
                      last7DaysSummary.maxDayValue > 0 &&
                      entry.totalVendas === last7DaysSummary.maxDayValue;
                    return (
                      <Cell
                        key={`cell-${entry.isoDate}-${idx}`}
                        fill={isPeak ? 'url(#barBluePeak)' : 'url(#barBlueBase)'}
                      />
                    );
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* ================================================================ */}
      {/* 3.B TOP PRODUTOS & VENDAS POR FORMA DE PAGAMENTO                 */}
      {/* ================================================================ */}
      {!activeTargetCustomer && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Top Products BarChart */}
          <div className="lg:col-span-7 executive-surface rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold tracking-tight text-gray-900 dark:text-white">
                  Produtos Mais Vendidos (Receita Real)
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Ranking automático dos itens de maior faturamento na loja
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/admin/products')}
                className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 cursor-pointer whitespace-nowrap"
              >
                Ver Produtos →
              </button>
            </div>

            {operationalMetrics.topProducts.length === 0 ? (
              <div className="h-56 flex flex-col items-center justify-center text-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                <Package className="w-7 h-7 text-gray-300 dark:text-gray-600" />
                <span>Sem vendas suficientes para gerar o ranking de produtos.</span>
              </div>
            ) : (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={operationalMetrics.topProducts}
                    margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={chartGridStroke} vertical={false} />
                    <XAxis
                      dataKey="shortName"
                      stroke={chartAxisStroke}
                      fontSize={10}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      stroke={chartAxisStroke}
                      fontSize={10}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v) => `R$${v}`}
                    />
                    <Tooltip
                      cursor={{ fill: chartCursorFill }}
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const row = payload[0].payload as (typeof operationalMetrics.topProducts)[number];
                        return (
                          <div className="rounded-xl bg-white/95 dark:bg-gray-900/95 backdrop-blur-md border border-gray-200 dark:border-gray-700 p-2.5 shadow-xl text-xs space-y-1">
                            <div className="font-bold text-gray-900 dark:text-white">{row.name}</div>
                            <div className="text-blue-700 dark:text-blue-400 font-mono tabular-nums">
                              {formatCurrency(row.revenue)}
                            </div>
                            <div className="text-gray-500 dark:text-gray-400 tabular-nums">
                              {row.qty} unidade(s)
                            </div>
                          </div>
                        );
                      }}
                    />
                    <Bar
                      dataKey="revenue"
                      fill={isDark ? '#3B82F6' : '#2563EB'}
                      radius={[6, 6, 0, 0]}
                      maxBarSize={36}
                      animationDuration={420}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Payment Method Donut Chart */}
          <div className="lg:col-span-5 executive-surface rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold tracking-tight text-gray-900 dark:text-white">
                  Vendas por Forma de Pagamento
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Distribuição real por meio de recebimento
                </p>
              </div>
              <CreditCard className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            </div>

            {operationalMetrics.paymentDistribution.length === 0 ? (
              <div className="h-56 flex flex-col items-center justify-center text-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                <CreditCard className="w-7 h-7 text-gray-300 dark:text-gray-600" />
                <span>Sem vendas registradas ainda.</span>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                <div className="h-48 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={operationalMetrics.paymentDistribution}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={38}
                        outerRadius={66}
                        paddingAngle={3}
                      >
                        {operationalMetrics.paymentDistribution.map((entry, idx) => (
                          <Cell
                            key={entry.key}
                            fill={PIE_HEX_COLORS[idx % PIE_HEX_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(val: unknown) => formatCurrency(Number(val))}
                        contentStyle={{
                          backgroundColor: isDark ? '#111827' : '#ffffff',
                          borderColor: isDark ? 'rgba(59,130,246,0.35)' : 'rgba(15,23,42,0.12)',
                          color: isDark ? '#f3f4f6' : '#111827',
                          borderRadius: '0.75rem',
                          fontSize: '12px',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="space-y-1.5 text-xs">
                  {operationalMetrics.paymentDistribution.map((entry, idx) => (
                    <div
                      key={entry.key}
                      className="flex items-center justify-between gap-2 p-2 rounded-lg bg-gray-50 dark:bg-gray-900/70 border border-gray-200/80 dark:border-gray-700/70"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                            PIE_DOT_CLASSES[idx % PIE_DOT_CLASSES.length]
                          }`}
                        />
                        <span className="text-gray-700 dark:text-gray-300 truncate">
                          {entry.name}
                        </span>
                      </div>
                      <span className="font-mono font-bold text-gray-900 dark:text-white tabular-nums shrink-0">
                        {formatCurrency(entry.value)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* 4. INDIVIDUAL CUSTOMER HISTORY OR CONSOLIDATED CUSTOMERS TABLE   */}
      {/* ================================================================ */}
      {activeTargetCustomer ? (
        <div className="executive-surface rounded-2xl overflow-hidden">
          <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200 dark:border-gray-700">
            <div>
              <h2 className="text-base font-semibold tracking-tight text-gray-900 dark:text-white">
                Histórico de Pedidos de {activeTargetCustomer.name}
                {selectedCategory !== 'ALL' ? ` — ${selectedCategory}` : ''}
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Extrato real itemizado de acordo com os pedidos registrados na {storeName}.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setSelectedCustomerFilter('ALL')}
                className="flex items-center gap-1.5 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-700 dark:text-white px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Visão Consolidada</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/admin/orders')}
                className="flex items-center gap-1.5 bg-blue-700 hover:bg-blue-800 text-xs font-semibold text-white px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
              >
                <span>Abrir Pedidos</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {filteredCustomerOrders.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                {selectedCategory === 'ALL'
                  ? 'Nenhum pedido registrado para este cliente até o momento.'
                  : `Nenhum pedido na categoria "${selectedCategory}" para este cliente.`}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Assim que novos pedidos forem recebidos, os valores reais aparecerão automaticamente aqui.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200/80 dark:divide-gray-700/80">
              {filteredCustomerOrders.map((order) => (
                <div
                  key={order.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-gray-50/80 dark:hover:bg-gray-800/50 transition-colors"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-blue-700 dark:text-blue-400">
                        #{order.id.slice(0, 8)}
                      </span>
                      <span className="text-[11px] text-gray-500 dark:text-gray-400">
                        • {formatDateTime(order.createdAt)}
                      </span>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${getOrderStatusBadgeClass(
                          order.status
                        )}`}
                      >
                        {order.status}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-0.5">
                      {order.matchingItems.map((it, idx) => {
                        const cat = resolveItemCategory(it);
                        return (
                          <span
                            key={`${order.id}-item-${idx}`}
                            className="inline-flex flex-wrap items-center gap-1.5 px-2.5 py-1 rounded-lg bg-gray-100/80 dark:bg-gray-900 border border-gray-200/90 dark:border-gray-700 text-xs text-gray-700 dark:text-gray-200"
                          >
                            <strong className="text-blue-700 dark:text-blue-400">
                              {it.quantity}x
                            </strong>{' '}
                            <span>{it.name}</span>
                            {it.chosenModifiers && it.chosenModifiers.length > 0 && (
                              <span className="inline-flex items-center gap-1 text-[10px] text-gray-500 dark:text-gray-400">
                                ({it.chosenModifiers.map((m) => m.optionName).join(', ')})
                              </span>
                            )}
                            <span className="text-[10px] text-gray-500 dark:text-gray-400 font-mono tabular-nums">
                              ({formatCurrency(getOrderItemSubtotal(it))})
                            </span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-500/30">
                              {cat}
                            </span>
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  <div className="text-left sm:text-right shrink-0">
                    <div className="text-sm font-bold text-gray-900 dark:text-white font-mono tabular-nums">
                      {formatCurrency(order.filteredSubtotal)}
                    </div>
                    <div className="text-[10px] text-gray-500 dark:text-gray-400">
                      {normalizePaymentLabel(order.paymentMethod).label} •{' '}
                      {order.method === 'pickup' ? 'Retirada' : 'Entrega'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="executive-surface rounded-2xl overflow-hidden">
          {/* Table Header */}
          <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200 dark:border-gray-700">
            <div>
              <h2 className="text-base font-semibold tracking-tight text-gray-900 dark:text-white">
                Consumo Real por Cliente{' '}
                {selectedCategory !== 'ALL' ? `(${selectedCategory})` : '(Todas as Categorias)'}
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Clique em qualquer cliente para inspecionar o dashboard individual com os pedidos reais dele.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/admin/orders')}
              className="self-start sm:self-auto flex items-center gap-2 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-700 dark:text-white px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
            >
              <ClipboardList className="w-3.5 h-3.5" />
              <span>Gerenciar Pedidos</span>
            </button>
          </div>

          {/* Filters Toolbar */}
          <div className="p-3 bg-gray-50/70 dark:bg-gray-900/40 border-b border-gray-200 dark:border-gray-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
            <div className="flex flex-col xs:flex-row flex-wrap items-stretch xs:items-center gap-2 flex-1">
              <div className="relative flex-1 sm:flex-none">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500" />
                <input
                  type="text"
                  placeholder="Buscar cliente ou WhatsApp..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full sm:w-64 min-h-[42px] sm:min-h-[36px] pl-9 pr-3 py-1.5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl text-sm sm:text-xs text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              <select
                aria-label="Filtrar clientes por status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'All' | 'Completed' | 'Open')}
                className="min-h-[42px] sm:min-h-[36px] bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-1.5 text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 cursor-pointer"
              >
                <option value="All">Status: Todos</option>
                <option value="Completed">Com pedidos concluídos</option>
                <option value="Open">Com pedidos em andamento</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSortAsc(!sortAsc)}
                className="w-full sm:w-auto min-h-[42px] sm:min-h-[36px] flex items-center justify-center gap-1.5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 px-3 py-1.5 rounded-xl text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer"
              >
                <ArrowUpDown className="w-3.5 h-3.5" /> Ordenar {sortAsc ? 'A-Z' : 'Z-A'}
              </button>
            </div>
          </div>

          {/* Table Content */}
          {filteredCustomers.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-400 mx-auto flex items-center justify-center">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                  {customersList.length === 0
                    ? 'Nenhum pedido registrado na loja ainda.'
                    : 'Nenhum cliente encontrado com os filtros aplicados.'}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {customersList.length === 0
                    ? 'Compartilhe o catálogo da sua loja ou acompanhe os pedidos recebidos para preencher os indicadores.'
                    : 'Limpe a busca ou ajuste o filtro de status para visualizar todos os clientes.'}
                </p>
              </div>
              {customersList.length === 0 && (
                <button
                  type="button"
                  onClick={() => navigate('/admin/orders')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-xs font-semibold text-white transition-colors cursor-pointer"
                >
                  <span>Ir para Pedidos</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ) : (
            <>
              {/* MOBILE (< md): Cards de clientes */}
              <div className="md:hidden divide-y divide-gray-200/80 dark:divide-gray-700/80">
                {filteredCustomers.map((cust) => (
                  <button
                    key={cust.key}
                    type="button"
                    onClick={() => setSelectedCustomerFilter(cust.key)}
                    className="w-full text-left p-4 hover:bg-gray-50/90 dark:hover:bg-gray-800/50 transition-colors space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-full bg-blue-50 dark:bg-blue-500/15 border border-blue-200 dark:border-blue-500/30 text-blue-700 dark:text-blue-300 font-bold text-xs flex items-center justify-center shrink-0">
                          {getInitials(cust.name)}
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold text-sm text-gray-900 dark:text-white truncate">
                            {cust.name}
                          </div>
                          <div className="text-[11px] text-gray-500 dark:text-gray-400 font-mono truncate">
                            {cust.phone || 'Sem WhatsApp'}
                          </div>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-gray-400 shrink-0" />
                    </div>
                    <div className="grid grid-cols-3 gap-2 pt-1 text-[11px]">
                      <div className="rounded-lg bg-gray-50 dark:bg-gray-900/70 px-2.5 py-1.5">
                        <span className="text-gray-500 block">Pedidos</span>
                        <span className="font-bold text-gray-900 dark:text-white font-mono tabular-nums">
                          {cust.ordersCount}
                        </span>
                      </div>
                      <div className="rounded-lg bg-gray-50 dark:bg-gray-900/70 px-2.5 py-1.5">
                        <span className="text-gray-500 block">Aberto</span>
                        <span className="font-semibold text-indigo-600 dark:text-indigo-400 font-mono tabular-nums">
                          {formatCurrency(cust.openValue)}
                        </span>
                      </div>
                      <div className="rounded-lg bg-blue-50/80 dark:bg-blue-500/15 px-2.5 py-1.5">
                        <span className="text-blue-700/80 dark:text-blue-300 block">Total</span>
                        <span className="font-bold text-blue-700 dark:text-blue-300 font-mono tabular-nums">
                          {formatCurrency(cust.totalSpent)}
                        </span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>

              {/* TABLET & DESKTOP (md+): Tabela completa com rolagem interna */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50/90 dark:bg-gray-900/60 border-b border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 font-medium">
                    <tr>
                      <th className="p-3.5">Cliente</th>
                      <th className="p-3.5">Pedidos</th>
                      {tableCategories.map((cat) => (
                        <th key={cat} className="p-3.5 whitespace-nowrap">
                          {cat}
                        </th>
                      ))}
                      <th className="p-3.5 whitespace-nowrap">Em Andamento</th>
                      <th className="p-3.5 whitespace-nowrap">Total Gasto</th>
                      <th className="p-3.5 text-right">Ação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200/80 dark:divide-gray-700/80">
                    {filteredCustomers.map((cust) => (
                      <tr
                        key={cust.key}
                        onClick={() => setSelectedCustomerFilter(cust.key)}
                        className="hover:bg-gray-50/90 dark:hover:bg-gray-800/50 transition-colors group cursor-pointer"
                        title="Clique para filtrar o dashboard pelos pedidos deste cliente"
                      >
                        <td className="p-3.5">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-blue-50 dark:bg-blue-500/15 border border-blue-200 dark:border-blue-500/30 text-blue-700 dark:text-blue-300 font-bold text-[11px] flex items-center justify-center shrink-0">
                              {getInitials(cust.name)}
                            </div>
                            <div className="min-w-0">
                              <div className="font-semibold text-gray-900 dark:text-white group-hover:text-blue-700 dark:group-hover:text-blue-400 transition-colors truncate max-w-[180px]">
                                {cust.name}
                              </div>
                              <div className="text-[11px] text-gray-500 dark:text-gray-400 font-mono tabular-nums">
                                {cust.phone || 'Sem WhatsApp'}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="p-3.5">
                          <span className="px-2 py-0.5 rounded-md border border-gray-200 dark:border-gray-700 bg-gray-100/80 dark:bg-gray-800 text-gray-700 dark:text-gray-300 font-mono text-[11px] tabular-nums">
                            {cust.ordersCount}
                          </span>
                        </td>
                        {tableCategories.map((cat) => (
                          <td
                            key={`${cust.key}-${cat}`}
                            className="p-3.5 font-mono tabular-nums text-gray-600 dark:text-gray-300 whitespace-nowrap"
                          >
                            {formatCurrency(cust.byCategory[cat] || 0)}
                          </td>
                        ))}
                        <td className="p-3.5 text-indigo-600 dark:text-indigo-400 font-semibold font-mono tabular-nums whitespace-nowrap">
                          {formatCurrency(cust.openValue)}
                        </td>
                        <td className="p-3.5 text-blue-700 dark:text-blue-400 font-bold font-mono tabular-nums whitespace-nowrap">
                          {formatCurrency(cust.totalSpent)}
                        </td>
                        <td className="p-3.5 text-right">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedCustomerFilter(cust.key);
                            }}
                            className="text-blue-700 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 px-2.5 py-1 rounded-md bg-blue-50 dark:bg-blue-500/15 border border-blue-200 dark:border-blue-500/30 text-[11px] font-medium cursor-pointer whitespace-nowrap"
                          >
                            Ver Gasto
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* Footer */}
          <div className="p-4 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
            <div>
              Exibindo {filteredCustomers.length} de {customersList.length} cliente(s) com pedidos
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
