import React, { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Building2,
  CreditCard,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  Store,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../src/contexts/AuthContext';
import { useTheme } from '../../src/contexts/ThemeContext';
import { ThemeToggle } from '../../src/components/ui/theme-toggle';

interface SuperAdminNavItem {
  label: string;
  path: string;
  icon: React.ComponentType<{ className?: string }>;
  end?: boolean;
}

const SUPER_ADMIN_NAV: SuperAdminNavItem[] = [
  { label: 'Visão Geral', path: '/super-admin', icon: LayoutDashboard, end: true },
  { label: 'Estabelecimentos', path: '/super-admin/stores', icon: Building2 },
  { label: 'Usuários e Permissões', path: '/super-admin/users', icon: Users },
  { label: 'Planos e Cobrança', path: '/super-admin/plans', icon: CreditCard },
  { label: 'Configurações Gerais', path: '/super-admin/settings', icon: Settings },
  { label: 'Histórico de Auditoria', path: '/super-admin/audit-logs', icon: History },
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
  onNavigate?: () => void;
}

const SidebarBody: React.FC<SidebarBodyProps> = ({ onNavigate }) => {
  const { accessContext, memberships, signOut } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut();
    onNavigate?.();
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="h-full flex flex-col bg-slate-950 text-slate-100 border-r border-slate-800/80">
      <div className="px-5 py-5 border-b border-slate-800/80 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-lg shadow-blue-950/50">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-bold text-white tracking-tight truncate">ZapStore SaaS</p>
          <p className="text-[10px] font-bold uppercase tracking-widest text-blue-400">
            Super Admin
          </p>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Navegação Super Admin">
        {SUPER_ADMIN_NAV.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-900'
              }`
            }
          >
            <item.icon className="w-[18px] h-[18px] shrink-0" />
            <span className="truncate">{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-3 border-t border-slate-800/80 space-y-1.5">
        <div className="px-3 py-2 rounded-xl bg-slate-900/90 border border-slate-800">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Proprietário da Plataforma
          </p>
          <p className="text-xs font-medium text-slate-200 truncate mt-0.5">
            {accessContext?.user.email || 'platform_owner'}
          </p>
        </div>

        {memberships.length > 0 && (
          <NavLink
            to="/admin"
            onClick={onNavigate}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-900 transition-colors"
          >
            <Store className="w-4 h-4 shrink-0" />
            <span>Ir para painel de lojista</span>
          </NavLink>
        )}

        <button
          type="button"
          onClick={() => void handleLogout()}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-red-400 hover:text-red-300 hover:bg-red-950/40 transition-colors"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Encerrar sessão</span>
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

  const sectionLabel = getCurrentSectionLabel(location.pathname);

  return (
    <div className={theme === 'dark' ? 'dark' : ''}>
      <div className="min-h-screen bg-[#F8FAFC] dark:bg-gray-950 dark:text-gray-100 transition-colors">
        <aside className="hidden lg:block fixed left-0 top-0 h-screen w-[256px] z-40">
          <SidebarBody />
        </aside>

        {mobileOpen && (
          <div className="lg:hidden fixed inset-0 z-[80]">
            <div
              className="absolute inset-0 bg-slate-950/60 backdrop-blur-xs"
              onClick={() => setMobileOpen(false)}
            />
            <div className="absolute left-0 top-0 h-full w-[82%] max-w-xs">
              <div className="relative h-full">
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Fechar menu"
                  className="absolute top-4 right-3 w-9 h-9 rounded-full bg-slate-800 text-slate-200 flex items-center justify-center z-10"
                >
                  <X className="w-4 h-4" />
                </button>
                <SidebarBody onNavigate={() => setMobileOpen(false)} />
              </div>
            </div>
          </div>
        )}

        <div className="lg:pl-[256px] flex flex-col min-h-screen">
          <header className="sticky top-0 z-30 bg-white/90 dark:bg-gray-900/90 backdrop-blur-md border-b border-gray-200/80 dark:border-gray-800 h-14 flex items-center px-4 lg:px-6 gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 text-gray-700 dark:text-gray-200 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
              aria-label="Abrir menu Super Admin"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-sm min-w-0 flex-1">
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-slate-900 text-white text-[11px] font-bold tracking-wide shrink-0">
                <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
                Super Admin
              </span>
              <span className="text-gray-300 hidden sm:inline">/</span>
              <span className="font-semibold text-gray-900 dark:text-gray-100 truncate">
                {sectionLabel}
              </span>
            </div>

            <span className="hidden md:inline-flex items-center text-xs text-gray-500 dark:text-gray-400 truncate max-w-[220px]">
              {accessContext?.user.email}
            </span>

            <div className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-3 py-1.5 shadow-sm dark:border-gray-700 dark:bg-gray-900">
              <span className="hidden sm:inline text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Tema
              </span>
              <ThemeToggle />
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
        </div>
      </div>
    </div>
  );
};
