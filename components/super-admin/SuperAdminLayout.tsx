import React, { useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Building2,
  CreditCard,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShieldCheck,
  Store,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../src/contexts/AuthContext';
import { useTheme } from '../../src/contexts/ThemeContext';
import { ThemeToggle } from '../../src/components/ui/theme-toggle';
import { InstallAppButton } from '../pwa';

interface SuperAdminNavItem {
  label: string;
  shortLabel: string;
  path: string;
  icon: React.ComponentType<{ className?: string }>;
  end?: boolean;
}

const SUPER_ADMIN_NAV: SuperAdminNavItem[] = [
  { label: 'Visão Geral', shortLabel: 'Início', path: '/super-admin', icon: LayoutDashboard, end: true },
  { label: 'Estabelecimentos', shortLabel: 'Lojas', path: '/super-admin/stores', icon: Building2 },
  { label: 'Usuários e Permissões', shortLabel: 'Usuários', path: '/super-admin/users', icon: Users },
  { label: 'Planos e Cobrança', shortLabel: 'Planos', path: '/super-admin/plans', icon: CreditCard },
  { label: 'Configurações Gerais', shortLabel: 'Config.', path: '/super-admin/settings', icon: Settings },
  { label: 'Histórico de Auditoria', shortLabel: 'Auditoria', path: '/super-admin/audit-logs', icon: History },
];

function getCurrentSectionLabel(pathname: string): string {
  if (pathname === '/super-admin') return 'Visão Geral';
  if (pathname.startsWith('/super-admin/stores/')) return 'Detalhes do Estabelecimento';
  if (pathname.startsWith('/super-admin/stores')) return 'Estabelecimentos';
  if (pathname.startsWith('/super-admin/users')) return 'Usuários e Permissões';
  if (pathname.startsWith('/super-admin/plans')) return 'Planos e Cobrança';
  if (pathname.startsWith('/super-admin/settings')) return 'Configurações Gerais';
  if (pathname.startsWith('/super-admin/audit-logs')) return 'Histórico de Auditoria';
  return 'Super Admin';
}

interface SidebarBodyProps {
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  onOpenFullDrawer?: () => void;
  onNavigate?: () => void;
}

const SidebarBody: React.FC<SidebarBodyProps> = ({
  collapsed = false,
  onToggleCollapse,
  onOpenFullDrawer,
  onNavigate,
}) => {
  const { accessContext, memberships, signOut } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut();
    onNavigate?.();
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="h-full flex flex-col bg-slate-950 text-slate-100 border-r border-slate-800/80">
      <div
        className={`border-b border-slate-800/80 flex items-center ${
          collapsed ? 'flex-col justify-center gap-2 px-2 py-3.5' : 'justify-between gap-2.5 px-4 py-4'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-lg shadow-blue-950/50">
            <ShieldCheck className="w-5 h-5" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="text-sm font-bold text-white tracking-tight truncate">ZapStore SaaS</p>
              <p className="text-[11px] font-semibold text-blue-400">Super Admin</p>
            </div>
          )}
        </div>

        {onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            title={collapsed ? 'Expandir barra lateral' : 'Recolher barra lateral'}
            aria-label={collapsed ? 'Expandir barra lateral' : 'Recolher barra lateral'}
            className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0"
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
            title="Expandir menu Super Admin"
            aria-label="Expandir menu Super Admin"
            className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        )}
      </div>

      <nav
        className={`flex-1 py-4 space-y-1 overflow-y-auto overscroll-contain ${
          collapsed ? 'px-2' : 'px-3'
        }`}
        aria-label="Navegação Super Admin"
      >
        {SUPER_ADMIN_NAV.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.end}
            onClick={onNavigate}
            title={collapsed ? item.label : undefined}
            className={({ isActive }) =>
              `flex items-center rounded-xl text-sm font-medium transition-colors ${
                collapsed
                  ? 'justify-center h-11 w-full px-0'
                  : 'gap-3 min-h-[44px] px-3 py-2.5'
              } ${
                isActive
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-900'
              }`
            }
          >
            <item.icon className="w-[18px] h-[18px] shrink-0" />
            {!collapsed && <span className="truncate">{item.label}</span>}
          </NavLink>
        ))}
      </nav>

      <div className={`border-t border-slate-800/80 space-y-1.5 ${collapsed ? 'p-2' : 'p-3'}`}>
        {!collapsed && (
          <div className="px-3 py-2 rounded-xl bg-slate-900/90 border border-slate-800">
            <p className="text-[11px] font-semibold text-slate-400">Proprietário da Plataforma</p>
            <p className="text-xs font-medium text-slate-200 truncate mt-0.5">
              {accessContext?.user.email || 'platform_owner'}
            </p>
          </div>
        )}

        {memberships.length > 0 && (
          <NavLink
            to="/admin"
            onClick={onNavigate}
            title={collapsed ? 'Ir para painel de lojista' : undefined}
            className={`flex items-center rounded-xl text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-900 transition-colors ${
              collapsed ? 'justify-center h-11' : 'gap-3 min-h-[42px] px-3 py-2.5'
            }`}
          >
            <Store className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Ir para painel de lojista</span>}
          </NavLink>
        )}

        <button
          type="button"
          onClick={() => void handleLogout()}
          title={collapsed ? 'Encerrar sessão' : undefined}
          className={`w-full flex items-center rounded-xl text-xs font-semibold text-red-400 hover:text-red-300 hover:bg-red-950/40 transition-colors ${
            collapsed ? 'justify-center h-11' : 'gap-3 min-h-[42px] px-3 py-2.5'
          }`}
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!collapsed && <span>Encerrar sessão</span>}
        </button>
      </div>
    </div>
  );
};

export const SuperAdminLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const { theme } = useTheme();
  const { accessContext } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen]);

  const sectionLabel = getCurrentSectionLabel(location.pathname);

  return (
    <div className={theme === 'dark' ? 'dark' : ''}>
      <div className="min-h-screen bg-[#F8FAFC] dark:bg-gray-950 dark:text-gray-100 transition-colors">
        {/* Tablet compact rail */}
        <aside className="hidden md:block lg:hidden fixed left-0 top-0 h-screen w-[76px] z-40">
          <SidebarBody collapsed onOpenFullDrawer={() => setMobileOpen(true)} />
        </aside>

        {/* Desktop collapsible sidebar */}
        <aside
          className={`hidden lg:block fixed left-0 top-0 h-screen z-40 transition-[width] duration-200 ${
            collapsed ? 'w-[76px]' : 'w-[256px]'
          }`}
        >
          <SidebarBody collapsed={collapsed} onToggleCollapse={() => setCollapsed((c) => !c)} />
        </aside>

        {/* Mobile / Tablet drawer */}
        {mobileOpen && (
          <div className="lg:hidden fixed inset-0 z-[80]" role="dialog" aria-modal="true" aria-label="Menu Super Admin">
            <div
              className="absolute inset-0 bg-slate-950/60 backdrop-blur-xs"
              onClick={() => setMobileOpen(false)}
            />
            <div className="absolute left-0 top-0 h-full w-[85vw] max-w-[300px] shadow-2xl">
              <div className="relative h-full">
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Fechar menu"
                  className="absolute top-3 right-3 w-11 h-11 rounded-xl bg-slate-800 text-slate-200 flex items-center justify-center z-10 hover:bg-slate-700"
                >
                  <X className="w-5 h-5" />
                </button>
                <SidebarBody onNavigate={() => setMobileOpen(false)} />
              </div>
            </div>
          </div>
        )}

        <div
          className={`flex flex-col min-h-screen transition-[padding] duration-200 md:pl-[76px] ${
            collapsed ? 'lg:pl-[76px]' : 'lg:pl-[256px]'
          }`}
        >
          <header className="sticky top-0 z-30 bg-white/90 dark:bg-gray-900/90 backdrop-blur-md border-b border-gray-200/80 dark:border-gray-800 h-14 flex items-center px-3 sm:px-4 lg:px-6 gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="md:hidden w-11 h-11 -ml-1.5 inline-flex items-center justify-center text-gray-700 dark:text-gray-200 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 shrink-0"
              aria-label="Abrir menu Super Admin"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-sm min-w-0 flex-1">
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-slate-900 text-white text-[11px] font-bold tracking-wide shrink-0">
                <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
                <span className="hidden xs:inline">Super Admin</span>
              </span>
              <span className="text-gray-300 hidden sm:inline">/</span>
              <span className="font-semibold text-gray-900 dark:text-gray-100 truncate">
                {sectionLabel}
              </span>
            </div>

            <span className="hidden lg:inline-flex items-center text-xs text-gray-500 dark:text-gray-400 truncate max-w-[220px]">
              {accessContext?.user.email}
            </span>

            <InstallAppButton variant="compact" />

            <div className="inline-flex items-center gap-2 rounded-xl sm:rounded-full border border-gray-200 bg-white px-2 sm:px-3 py-1.5 shadow-sm dark:border-gray-700 dark:bg-gray-900 shrink-0">
              <span className="hidden sm:inline text-[11px] font-semibold text-gray-500 dark:text-gray-400">
                Tema
              </span>
              <ThemeToggle />
            </div>
          </header>

          <main className="flex-1 min-w-0 p-3.5 sm:p-6 lg:p-8 pb-[84px] md:pb-8 max-w-7xl w-full mx-auto">
            {children}
          </main>
        </div>

        {/* Mobile Bottom Navigation */}
        <nav
          aria-label="Navegação rápida Super Admin"
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-slate-950/95 backdrop-blur-md border-t border-slate-800 pb-safe"
        >
          <div className="grid grid-cols-4 items-center h-[60px] px-1">
            {SUPER_ADMIN_NAV.slice(0, 3).map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center h-full gap-0.5 text-[11px] font-medium transition-colors ${
                    isActive ? 'text-blue-400 font-semibold' : 'text-slate-400'
                  }`
                }
              >
                <item.icon className="w-5 h-5" />
                <span className="leading-none truncate max-w-full px-1">{item.shortLabel}</span>
              </NavLink>
            ))}
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="flex flex-col items-center justify-center h-full gap-0.5 text-[11px] font-medium text-slate-400 hover:text-white transition-colors"
              aria-label="Abrir todos os módulos Super Admin"
            >
              <Menu className="w-5 h-5" />
              <span className="leading-none">Mais</span>
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
};
