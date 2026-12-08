import React, { useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingBag,
  FolderOpen,
  Package,
  Palette,
  Ticket,
  Image as ImageIcon,
  Settings,
  Store,
  LogOut,
  X,
  Award,
  DollarSign,
  MessageSquare,
  Link2,
  Users,
  ShieldCheck,
  Sparkles,
  ExternalLink,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  QrCode,
} from 'lucide-react';
import type { AppPermission } from '@shared';
import { sanitizeStoreLogoUrl, useAppContext } from '../../store';
import { useAuth } from '../../src/contexts/AuthContext';
import { useStoreContext } from '../../src/contexts/StoreContext';
import { OrderStatus } from '../../types';

interface NavItem {
  label: string;
  path: string;
  icon: React.ComponentType<{ className?: string }>;
  end?: boolean;
  permission?: AppPermission;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Operação',
    items: [
      { label: 'Início', path: '/admin', icon: LayoutDashboard, end: true, permission: 'store:read' },
      { label: 'Pedidos', path: '/admin/orders', icon: ShoppingBag, permission: 'orders:read' },
      { label: 'Rastreio', path: '/admin/tracking', icon: Link2, permission: 'orders:read' },
    ],
  },
  {
    title: 'Catálogo & Marketing',
    items: [
      { label: 'Produtos', path: '/admin/products', icon: Package, permission: 'catalog:read' },
      { label: 'Categorias', path: '/admin/categories', icon: FolderOpen, permission: 'catalog:read' },
      { label: 'Cupons', path: '/admin/coupons', icon: Ticket, permission: 'catalog:write' },
      { label: 'Banners', path: '/admin/gallery', icon: ImageIcon, permission: 'catalog:write' },
      { label: 'Fidelidade', path: '/admin/loyalty', icon: Award, permission: 'settings:write' },
      { label: 'Avaliações', path: '/admin/reviews', icon: MessageSquare, permission: 'store:read' },
    ],
  },
  {
    title: 'Vitrine & Marca',
    items: [
      { label: 'Editor Visual', path: '/admin/editor', icon: Palette, permission: 'settings:write' },
      { label: 'Identidade Visual', path: '/admin/branding', icon: Sparkles, permission: 'settings:write' },
      { label: 'QR Codes', path: '/admin/qrcodes', icon: QrCode, permission: 'store:read' },
    ],
  },
  {
    title: 'Gestão',
    items: [
      { label: 'Financeiro', path: '/admin/finance', icon: DollarSign, permission: 'finance:read' },
      { label: 'Equipe', path: '/admin/team', icon: Users, permission: 'team:read' },
      { label: 'Configurações', path: '/admin/settings', icon: Settings, permission: 'settings:write' },
    ],
  },
];

interface SidebarContentProps {
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  onNavigate?: () => void;
  onOpenFullDrawer?: () => void;
}

const SidebarContent: React.FC<SidebarContentProps> = ({
  collapsed = false,
  onToggleCollapse,
  onNavigate,
  onOpenFullDrawer,
}) => {
  const { settings, orders } = useAppContext();
  const { signOut, hasPermission, activeMembership, authMode, platformRole } = useAuth();
  const { activeStore, storeSettings } = useStoreContext();
  const navigate = useNavigate();

  const newOrdersCount = orders.filter((o) => o.status === OrderStatus.NOVO).length;
  const activeStoreSlug = activeStore?.slug || activeMembership?.storeSlug || '';
  const publicStoreUrl = activeStoreSlug ? `/loja/${activeStoreSlug}` : null;
  const sidebarLogoUrl = sanitizeStoreLogoUrl(
    activeStore ? storeSettings?.logo_url : settings.logoUrl
  );
  const sidebarPrimaryColor =
    (activeStore ? storeSettings?.primary_color : settings.primaryColor) || '#1D4ED8';
  const displayStoreName =
    activeStore?.commercial_name || activeStore?.name || activeMembership?.storeName || settings.name;

  const visibleGroups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => !item.permission || hasPermission(item.permission)),
  })).filter((group) => group.items.length > 0);

  const handleLogout = async () => {
    await signOut();
    onNavigate?.();
    navigate('/admin/login');
  };

  return (
    <div className="h-full flex flex-col bg-white dark:bg-gray-900 border-r border-gray-100 dark:border-gray-800">
      {/* Cabeçalho da loja */}
      <div
        className={`border-b border-gray-100 dark:border-gray-800 flex items-center ${
          collapsed ? 'flex-col justify-center gap-2 px-2 py-3.5' : 'justify-between gap-2.5 px-4 py-4'
        }`}
      >
        <div className={`flex items-center gap-3 min-w-0 ${collapsed ? 'justify-center' : ''}`}>
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 overflow-hidden"
            style={{ backgroundColor: sidebarPrimaryColor }}
            title={displayStoreName}
          >
            {sidebarLogoUrl ? (
              <img src={sidebarLogoUrl} alt={displayStoreName} className="w-full h-full object-cover" />
            ) : (
              <Store className="w-5 h-5 text-white" />
            )}
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="text-sm font-bold text-gray-900 dark:text-gray-100 truncate">
                {displayStoreName}
              </p>
              <p className="text-[11px] font-medium text-gray-400 truncate">
                {authMode === 'supabase' ? 'Painel Multi-Tenant' : 'Painel Local'}
              </p>
            </div>
          )}
        </div>

        {onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            title={collapsed ? 'Expandir barra lateral' : 'Recolher barra lateral'}
            aria-label={collapsed ? 'Expandir barra lateral' : 'Recolher barra lateral'}
            className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-gray-400 hover:text-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors shrink-0"
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        )}

        {onOpenFullDrawer && collapsed && (
          <button
            type="button"
            onClick={onOpenFullDrawer}
            title="Expandir menu completo"
            aria-label="Expandir menu completo"
            className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-gray-500 hover:text-blue-700 hover:bg-blue-50 transition-colors"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Navegação agrupada */}
      <nav
        aria-label="Navegação administrativa"
        className={`flex-1 overflow-y-auto overscroll-contain py-3 ${
          collapsed ? 'px-2 space-y-3' : 'px-3 space-y-4'
        }`}
      >
        {visibleGroups.map((group) => (
          <div key={group.title} className="space-y-0.5">
            {!collapsed && (
              <p className="px-3 pb-1 text-[11px] font-semibold text-gray-400 tracking-wide">
                {group.title}
              </p>
            )}
            {group.items.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                onClick={onNavigate}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  `relative flex items-center rounded-xl text-sm font-medium transition-colors ${
                    collapsed
                      ? 'justify-center h-11 w-full px-0'
                      : 'gap-3 min-h-[42px] px-3 py-2'
                  } ${
                    isActive
                      ? 'bg-blue-50 text-blue-700 font-semibold dark:bg-blue-950/60 dark:text-blue-300'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-800/70'
                  }`
                }
              >
                <item.icon className="w-[18px] h-[18px] shrink-0" />
                {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
                {item.path === '/admin/orders' && newOrdersCount > 0 && (
                  <span
                    className={`${
                      collapsed
                        ? 'absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 text-[9px]'
                        : 'min-w-[20px] h-5 px-1.5 text-[10px]'
                    } rounded-full bg-blue-700 text-white font-bold inline-flex items-center justify-center tabular-nums`}
                  >
                    {newOrdersCount > 99 ? '99+' : newOrdersCount}
                  </span>
                )}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      {/* Ações de rodapé */}
      <div className={`border-t border-gray-100 dark:border-gray-800 space-y-1 ${collapsed ? 'p-2' : 'p-3'}`}>
        {authMode === 'supabase' && platformRole === 'platform_owner' && (
          <NavLink
            to="/super-admin"
            onClick={onNavigate}
            title={collapsed ? 'Painel Super Admin' : undefined}
            className={`flex items-center rounded-xl text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 transition-colors mb-1 ${
              collapsed ? 'justify-center h-11' : 'gap-3 min-h-[42px] px-3 py-2.5'
            }`}
          >
            <ShieldCheck className="w-4 h-4 text-blue-400 shrink-0" />
            {!collapsed && <span className="truncate">Painel Super Admin</span>}
          </NavLink>
        )}
        {publicStoreUrl && (
          <a
            href={publicStoreUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onNavigate}
            title={`Abrir loja em nova guia (${publicStoreUrl})`}
            className={`flex items-center rounded-xl text-sm font-medium text-gray-600 hover:text-blue-700 hover:bg-blue-50/70 transition-colors ${
              collapsed ? 'justify-center h-11' : 'justify-between gap-3 min-h-[42px] px-3 py-2'
            }`}
          >
            <span className="flex items-center gap-3 min-w-0">
              <Store className="w-[18px] h-[18px] shrink-0" />
              {!collapsed && <span className="truncate">Ver minha loja</span>}
            </span>
            {!collapsed && <ExternalLink className="w-3.5 h-3.5 opacity-60 shrink-0" />}
          </a>
        )}
        <button
          type="button"
          onClick={() => void handleLogout()}
          title={collapsed ? 'Sair' : undefined}
          className={`w-full flex items-center rounded-xl text-sm font-medium text-red-600 hover:bg-red-50 transition-colors ${
            collapsed ? 'justify-center h-11' : 'gap-3 min-h-[42px] px-3 py-2'
          }`}
        >
          <LogOut className="w-[18px] h-[18px] shrink-0" />
          {!collapsed && <span>Sair</span>}
        </button>
      </div>
    </div>
  );
};

interface AdminSidebarProps {
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  onOpenMobileDrawer?: () => void;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  collapsed = false,
  onToggleCollapse,
  onOpenMobileDrawer,
}) => (
  <>
    {/* Tablet (768px - 1023px): trilho compacto fixo + gatilho de expansão */}
    <aside className="hidden md:block lg:hidden fixed left-0 top-0 h-screen w-[76px] z-40">
      <SidebarContent collapsed onOpenFullDrawer={onOpenMobileDrawer} />
    </aside>

    {/* Desktop (>= 1024px): sidebar completa ou recolhível */}
    <aside
      className={`hidden lg:block fixed left-0 top-0 h-screen z-40 transition-[width] duration-200 ${
        collapsed ? 'w-[76px]' : 'w-[248px]'
      }`}
    >
      <SidebarContent collapsed={collapsed} onToggleCollapse={onToggleCollapse} />
    </aside>
  </>
);

interface MobileSidebarProps {
  open: boolean;
  onClose: () => void;
}

export const MobileSidebar: React.FC<MobileSidebarProps> = ({ open, onClose }) => {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="lg:hidden fixed inset-0 z-[80] animate-in fade-in duration-150" role="dialog" aria-modal="true" aria-label="Menu principal">
      <div className="absolute inset-0 bg-slate-950/55 backdrop-blur-xs" onClick={onClose} />
      <div className="absolute left-0 top-0 h-full w-[85vw] max-w-[300px] shadow-2xl animate-in slide-in-from-left duration-200">
        <div className="relative h-full">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3 right-3 w-11 h-11 rounded-xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center text-gray-600 dark:text-gray-200 z-10 hover:bg-gray-200 transition-colors"
            aria-label="Fechar menu"
          >
            <X className="w-5 h-5" />
          </button>
          <SidebarContent onNavigate={onClose} />
        </div>
      </div>
    </div>
  );
};

interface AdminMobileBottomNavProps {
  onOpenMenu: () => void;
}

export const AdminMobileBottomNav: React.FC<AdminMobileBottomNavProps> = ({ onOpenMenu }) => {
  const { orders } = useAppContext();
  const { hasPermission } = useAuth();
  const newOrdersCount = orders.filter((o) => o.status === OrderStatus.NOVO).length;

  const quickTabs = [
    { label: 'Início', path: '/admin', icon: LayoutDashboard, end: true, visible: hasPermission('store:read') },
    { label: 'Pedidos', path: '/admin/orders', icon: ShoppingBag, end: false, visible: hasPermission('orders:read'), badge: newOrdersCount },
    { label: 'Produtos', path: '/admin/products', icon: Package, end: false, visible: hasPermission('catalog:read') },
  ].filter((t) => t.visible);

  return (
    <nav
      aria-label="Navegação rápida mobile"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-gray-900/95 backdrop-blur-md border-t border-gray-200 dark:border-gray-800 pb-safe"
    >
      <div
        className="grid items-center h-[60px] px-1"
        style={{ gridTemplateColumns: `repeat(${quickTabs.length + 1}, minmax(0, 1fr))` }}
      >
        {quickTabs.map((tab) => (
          <NavLink
            key={tab.path}
            to={tab.path}
            end={tab.end}
            className={({ isActive }) =>
              `relative flex flex-col items-center justify-center h-full gap-0.5 text-[11px] font-medium transition-colors ${
                isActive ? 'text-blue-700 dark:text-blue-400 font-semibold' : 'text-gray-500 dark:text-gray-400'
              }`
            }
          >
            <span className="relative inline-flex">
              <tab.icon className="w-5 h-5" />
              {typeof tab.badge === 'number' && tab.badge > 0 && (
                <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-blue-700 text-white text-[9px] font-bold inline-flex items-center justify-center tabular-nums">
                  {tab.badge > 99 ? '99+' : tab.badge}
                </span>
              )}
            </span>
            <span className="leading-none truncate max-w-full px-1">{tab.label}</span>
          </NavLink>
        ))}

        <button
          type="button"
          onClick={onOpenMenu}
          className="flex flex-col items-center justify-center h-full gap-0.5 text-[11px] font-medium text-gray-500 dark:text-gray-400 hover:text-blue-700 transition-colors"
          aria-label="Abrir todos os módulos"
        >
          <Menu className="w-5 h-5" />
          <span className="leading-none">Mais</span>
        </button>
      </div>
    </nav>
  );
};
