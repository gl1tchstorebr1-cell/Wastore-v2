import React, { Suspense, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation, Navigate, useNavigate } from 'react-router-dom';
import { Ban, Building2, ExternalLink, LogOut, Menu, ShieldAlert, Store, Volume2, VolumeX } from 'lucide-react';
import type { AppPermission } from '@shared';
import { AppProvider, useAppContext } from './store';
import { AuthProvider, useAuth } from './src/contexts/AuthContext';
import { StoreProvider, useStoreContext } from './src/contexts/StoreContext';
import { ThemeProvider, useTheme } from './src/contexts/ThemeContext';
import { PWAProvider } from './src/contexts/PWAContext';
import { ThemeToggle } from './src/components/ui/theme-toggle';
import { frontendAuthorizationService } from './src/services/auth/authorizationService';
import { Login } from './views/Login';
import { ResetPassword } from './views/ResetPassword';
import { StoreSignup } from './views/StoreSignup';
import { ActivateStoreInvite } from './views/ActivateStoreInvite';
import { TenantStorefront } from './views/TenantStorefront';
import { LegalTerms } from './views/LegalTerms';
import { LegalPrivacy } from './views/LegalPrivacy';
import { SupportCenter } from './views/SupportCenter';
import { AdminSidebar, MobileSidebar, AdminMobileBottomNav } from './components/admin/AdminSidebar';
import { AdminOrderToast } from './components/admin/AdminOrderToast';
import { Button, Card } from './components/admin/AdminUI';
import { StoreOnboardingForm } from './components/onboarding/StoreOnboardingForm';
import { SuperAdminLayout } from './components/super-admin/SuperAdminLayout';
import {
  InstallAppButton,
  InstallAppModal,
  OfflineIndicator,
  UpdateAvailable,
} from './components/pwa';
import { frontendOnboardingService } from './src/services/onboarding/onboardingService';

const AdminDashboard = React.lazy(() =>
  import('./views/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);
const AdminProducts = React.lazy(() =>
  import('./views/AdminProducts').then((m) => ({ default: m.AdminProducts }))
);
const AdminCategories = React.lazy(() =>
  import('./views/AdminCategories').then((m) => ({ default: m.AdminCategories }))
);
const AdminCoupons = React.lazy(() =>
  import('./views/AdminCoupons').then((m) => ({ default: m.AdminCoupons }))
);
const AdminOrders = React.lazy(() =>
  import('./views/AdminOrders').then((m) => ({ default: m.AdminOrders }))
);
const AdminSettings = React.lazy(() =>
  import('./views/AdminSettings').then((m) => ({ default: m.AdminSettings }))
);
const AdminPlan = React.lazy(() =>
  import('./views/AdminPlan').then((m) => ({ default: m.AdminPlan }))
);
const AdminGallery = React.lazy(() =>
  import('./views/AdminGallery').then((m) => ({ default: m.AdminGallery }))
);
const VisualEditor = React.lazy(() =>
  import('./views/VisualEditor').then((m) => ({ default: m.VisualEditor }))
);
const AdminTeam = React.lazy(() =>
  import('./views/AdminTeam').then((m) => ({ default: m.AdminTeam }))
);
const AdminBranding = React.lazy(() =>
  import('./views/AdminBranding').then((m) => ({ default: m.AdminBranding }))
);
const AdminLoyalty = React.lazy(() =>
  import('./views/AdminLoyalty').then((m) => ({ default: m.AdminLoyalty }))
);
const AdminFinance = React.lazy(() =>
  import('./views/AdminFinance').then((m) => ({ default: m.AdminFinance }))
);
const AdminReviews = React.lazy(() =>
  import('./views/AdminReviews').then((m) => ({ default: m.AdminReviews }))
);
const AdminTracking = React.lazy(() =>
  import('./views/AdminTracking').then((m) => ({ default: m.AdminTracking }))
);
const AdminQRCodes = React.lazy(() =>
  import('./views/AdminQRCodes').then((m) => ({ default: m.AdminQRCodes }))
);
const DynamicQrRedirect = React.lazy(() =>
  import('./views/DynamicQrRedirect').then((m) => ({ default: m.DynamicQrRedirect }))
);
const OrderTracking = React.lazy(() =>
  import('./views/OrderTracking').then((m) => ({ default: m.OrderTracking }))
);
const LandingPage = React.lazy(() =>
  import('./views/LandingPage').then((m) => ({ default: m.LandingPage }))
);
const SuperAdminDashboard = React.lazy(() =>
  import('./views/super-admin/SuperAdminDashboard').then((m) => ({ default: m.SuperAdminDashboard }))
);
const SuperAdminStores = React.lazy(() =>
  import('./views/super-admin/SuperAdminStores').then((m) => ({ default: m.SuperAdminStores }))
);
const SuperAdminStoreDetail = React.lazy(() =>
  import('./views/super-admin/SuperAdminStoreDetail').then((m) => ({
    default: m.SuperAdminStoreDetail,
  }))
);
const SuperAdminUsers = React.lazy(() =>
  import('./views/super-admin/SuperAdminUsers').then((m) => ({ default: m.SuperAdminUsers }))
);
const SuperAdminPlans = React.lazy(() =>
  import('./views/super-admin/SuperAdminPlans').then((m) => ({ default: m.SuperAdminPlans }))
);
const SuperAdminSettings = React.lazy(() =>
  import('./views/super-admin/SuperAdminSettings').then((m) => ({ default: m.SuperAdminSettings }))
);
const SuperAdminAuditLogs = React.lazy(() =>
  import('./views/super-admin/SuperAdminAuditLogs').then((m) => ({ default: m.SuperAdminAuditLogs }))
);

const RouteLoadingFallback: React.FC = () => (
  <div className="min-h-[50vh] flex items-center justify-center p-6">
    <div className="text-center space-y-2.5">
      <div className="w-8 h-8 border-2 border-blue-700 border-t-transparent rounded-full animate-spin mx-auto" />
      <p className="text-xs font-medium text-gray-500">Carregando módulo...</p>
    </div>
  </div>
);

const NoStoreOnboarding: React.FC = () => {
  const { accessToken, accessContext, refreshAccessContext, selectActiveStore, signOut } = useAuth();
  const { refreshStoreContext } = useStoreContext();

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-8 px-4 flex items-center justify-center">
      <Card className="p-6 sm:p-8 w-full max-w-3xl shadow-xl space-y-6">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-gray-900">Cadastre seu primeiro estabelecimento</h1>
            <p className="text-sm text-gray-600 mt-1">
              Sua conta ({accessContext?.user.email}) está autenticada, mas ainda não pertence a
              nenhuma loja. Preencha os dados abaixo para criar seu estabelecimento ou peça ao
              proprietário para associar seu e-mail na aba Equipe.
            </p>
          </div>
        </div>

        <StoreOnboardingForm
          mode="self_service"
          defaultEmail={accessContext?.user.email || ''}
          defaultResponsibleName={accessContext?.user.fullName || ''}
          defaultPhone={accessContext?.user.phone || ''}
          submitLabel="Criar estabelecimento e acessar painel"
          onSubmit={async (payload) => {
            if (!accessToken) throw new Error('Sessão expirada. Faça login novamente.');
            const result = await frontendOnboardingService.createStoreSelfService(
              accessToken,
              payload
            );
            await refreshAccessContext();
            selectActiveStore(result.store.id);
            await refreshStoreContext();
          }}
        />

        <div className="pt-3 border-t border-gray-100 flex justify-between items-center text-xs">
          <button
            type="button"
            onClick={() => void refreshAccessContext()}
            className="font-semibold text-blue-600 hover:text-blue-800"
          >
            Já fui associado — atualizar acesso
          </button>
          <button
            type="button"
            onClick={() => void signOut()}
            className="inline-flex items-center gap-1.5 font-semibold text-red-600 hover:text-red-700"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sair
          </button>
        </div>
      </Card>
    </div>
  );
};

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredPermission?: AppPermission;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, requiredPermission }) => {
  const {
    isInitializing,
    isLoadingAccess,
    isAuthenticated,
    isPasswordRecoveryMode,
    authMode,
    accessContext,
    memberships,
    platformRole,
    accessError,
    hasPermission,
    signOut,
  } = useAuth();
  const {
    status: storeStatus,
    errorMessage: storeErrorMessage,
    availableStores,
    selectStore,
    refreshStoreContext,
  } = useStoreContext();
  const navigate = useNavigate();
  const location = useLocation();

  const isWaitingSupabaseAccess =
    authMode === 'supabase' && !accessContext && !accessError;

  if (
    isInitializing ||
    isLoadingAccess ||
    isWaitingSupabaseAccess ||
    (authMode === 'supabase' && storeStatus === 'loading')
  ) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm text-gray-500">Validando sessão e estabelecimento...</p>
        </div>
      </div>
    );
  }

  if (isPasswordRecoveryMode) {
    return <Navigate to="/admin/reset-password" replace />;
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/admin/login"
        state={{ from: `${location.pathname}${location.search}` }}
        replace
      />
    );
  }

  if (authMode === 'supabase') {
    if (accessError) {
      return (
        <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
          <Card className="p-8 w-full max-w-md text-center space-y-4">
            <ShieldAlert className="w-10 h-10 text-red-600 mx-auto" />
            <h2 className="text-lg font-bold text-gray-900">Falha ao validar permissões</h2>
            <p className="text-sm text-gray-600">{accessError}</p>
            <Button onClick={() => void signOut()} className="w-full">
              Sair e entrar novamente
            </Button>
          </Card>
        </div>
      );
    }

    const isPlatformRoute =
      requiredPermission === 'platform:manage' || requiredPermission === 'platform:read';

    if (platformRole === 'platform_owner' && memberships.length === 0) {
      return <Navigate to="/super-admin" replace />;
    }

    if (!isPlatformRoute && (storeStatus === 'no_store' || (memberships.length === 0 && !platformRole))) {
      return <NoStoreOnboarding />;
    }

    if (!isPlatformRoute && (storeStatus === 'suspended' || storeStatus === 'canceled')) {
      const otherStores = availableStores.filter(
        (m) =>
          m.storeStatus === 'active' ||
          m.storeStatus === 'trial' ||
          m.storeStatus === 'pending_setup'
      );
      return (
        <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
          <Card className="p-8 w-full max-w-md text-center space-y-4">
            <Ban className="w-10 h-10 text-red-600 mx-auto" />
            <h2 className="text-lg font-bold text-gray-900">
              {storeStatus === 'suspended' ? 'Estabelecimento suspenso' : 'Estabelecimento cancelado'}
            </h2>
            <p className="text-sm text-gray-600">
              {storeErrorMessage ||
                'Este estabelecimento está temporariamente bloqueado para operações.'}
            </p>
            {otherStores.length > 0 && (
              <div className="space-y-2 pt-2">
                <p className="text-xs font-semibold text-gray-500">
                  Acessar outro estabelecimento ativo:
                </p>
                {otherStores.map((m) => (
                  <Button
                    key={m.storeId}
                    onClick={() => selectStore(m.storeId)}
                    className="w-full"
                  >
                    Abrir {m.storeName}
                  </Button>
                ))}
              </div>
            )}
            <div className="pt-2 flex justify-center gap-4 text-xs">
              <button
                type="button"
                onClick={() => void refreshStoreContext()}
                className="font-semibold text-blue-600 hover:text-blue-800"
              >
                Tentar novamente
              </button>
              <button
                type="button"
                onClick={() => void signOut()}
                className="font-semibold text-red-600 hover:text-red-700"
              >
                Sair
              </button>
            </div>
          </Card>
        </div>
      );
    }

    if (
      !isPlatformRoute &&
      (storeStatus === 'not_found' || storeStatus === 'forbidden' || storeStatus === 'error')
    ) {
      return (
        <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
          <Card className="p-8 w-full max-w-md text-center space-y-4">
            <ShieldAlert className="w-10 h-10 text-amber-600 mx-auto" />
            <h2 className="text-lg font-bold text-gray-900">
              {storeStatus === 'not_found'
                ? 'Estabelecimento não encontrado'
                : 'Sem acesso ao estabelecimento'}
            </h2>
            <p className="text-sm text-gray-600">
              {storeErrorMessage || 'Não foi possível validar seu acesso a este estabelecimento.'}
            </p>
            <div className="flex flex-col gap-2">
              <Button onClick={() => void refreshStoreContext()} className="w-full">
                Recarregar contexto
              </Button>
              <button
                type="button"
                onClick={() => void signOut()}
                className="text-xs font-semibold text-red-600 hover:text-red-700 py-1"
              >
                Sair da conta
              </button>
            </div>
          </Card>
        </div>
      );
    }

    if (requiredPermission && !hasPermission(requiredPermission)) {
      return (
        <AdminLayout>
          <div className="p-6 max-w-xl mx-auto">
            <Card className="p-8 text-center space-y-4">
              <ShieldAlert className="w-10 h-10 text-amber-600 mx-auto" />
              <h2 className="text-lg font-bold text-gray-900">Acesso restrito</h2>
              <p className="text-sm text-gray-600">
                Seu papel atual não possui permissão para acessar esta seção do estabelecimento.
              </p>
              <Button onClick={() => navigate('/admin')}>Voltar ao início</Button>
            </Card>
          </div>
        </AdminLayout>
      );
    }
  }

  return <>{children}</>;
};

const SuperAdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    isInitializing,
    isLoadingAccess,
    isAuthenticated,
    isPasswordRecoveryMode,
    authMode,
    accessContext,
    platformRole,
    accessError,
    signOut,
  } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const isWaitingSupabaseAccess =
    authMode === 'supabase' && !accessContext && !accessError;

  if (isInitializing || isLoadingAccess || isWaitingSupabaseAccess) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm text-gray-500">Validando credenciais do Super Admin...</p>
        </div>
      </div>
    );
  }

  if (isPasswordRecoveryMode) {
    return <Navigate to="/admin/reset-password" replace />;
  }

  if (!isAuthenticated || authMode !== 'supabase') {
    return (
      <Navigate
        to="/admin/login"
        state={{ from: `${location.pathname}${location.search}` }}
        replace
      />
    );
  }

  if (accessError) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
        <Card className="p-8 w-full max-w-md text-center space-y-4">
          <ShieldAlert className="w-10 h-10 text-red-600 mx-auto" />
          <h2 className="text-lg font-bold text-gray-900">Falha ao validar acesso global</h2>
          <p className="text-sm text-gray-600">{accessError}</p>
          <Button onClick={() => void signOut()} className="w-full">
            Sair e entrar novamente
          </Button>
        </Card>
      </div>
    );
  }

  if (platformRole !== 'platform_owner') {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
        <Card className="p-8 w-full max-w-md text-center space-y-4">
          <ShieldAlert className="w-10 h-10 text-red-600 mx-auto" />
          <h2 className="text-lg font-bold text-gray-900">Acesso exclusivo do Super Admin</h2>
          <p className="text-sm text-gray-600">
            Esta área é restrita ao proprietário da plataforma (platform_owner) autenticado via
            Supabase Auth. Lojistas e demais papéis não possuem permissão de acesso.
          </p>
          <div className="flex flex-col gap-2">
            <Button onClick={() => navigate('/admin', { replace: true })} className="w-full">
              Ir para painel do estabelecimento
            </Button>
            <button
              type="button"
              onClick={() => void signOut()}
              className="text-xs font-semibold text-red-600 hover:text-red-700 py-1"
            >
              Encerrar sessão
            </button>
          </div>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
};

const ROUTE_LABELS: Record<string, string> = {
  '/admin': 'Início',
  '/admin/orders': 'Pedidos',
  '/admin/products': 'Produtos',
  '/admin/categories': 'Categorias',
  '/admin/coupons': 'Cupons',
  '/admin/gallery': 'Banners',
  '/admin/settings': 'Configurações',
  '/admin/branding': 'Identidade Visual',
  '/admin/plan': 'Plano',
  '/admin/loyalty': 'Fidelidade',
  '/admin/finance': 'Financeiro',
  '/admin/reviews': 'Avaliações',
  '/admin/tracking': 'Rastreio',
  '/admin/qrcodes': 'QR Codes',
  '/admin/team': 'Equipe',
};

const AdminLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { orderSoundEnabled, toggleOrderSound } = useAppContext();
  const { authMode, memberships, activeStoreId, activeMembership, platformRole, selectActiveStore } =
    useAuth();
  const { activeStore } = useStoreContext();
  const { theme } = useTheme();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('zap_admin_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const handleToggleSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('zap_admin_sidebar_collapsed', String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const currentLabel = ROUTE_LABELS[location.pathname] || 'Admin';
  const activeStoreSlug = activeStore?.slug || activeMembership?.storeSlug || '';
  const publicStoreUrl = activeStoreSlug ? `/loja/${activeStoreSlug}` : null;
  const activeRoleLabel = platformRole
    ? frontendAuthorizationService.getRoleLabel(platformRole)
    : activeMembership
      ? frontendAuthorizationService.getRoleLabel(activeMembership.role)
      : null;

  return (
    <div className={theme === 'dark' ? 'dark' : ''}>
      <div className="min-h-screen bg-[#F8FAFC] dark:bg-gray-950 dark:text-gray-100 transition-colors">
        <AdminSidebar
          collapsed={sidebarCollapsed}
          onToggleCollapse={handleToggleSidebar}
          onOpenMobileDrawer={() => setMobileNavOpen(true)}
        />
        <MobileSidebar open={mobileNavOpen} onClose={() => setMobileNavOpen(false)} />

        <div
          className={`flex flex-col min-h-screen transition-[padding] duration-200 md:pl-[76px] ${
            sidebarCollapsed ? 'lg:pl-[76px]' : 'lg:pl-[248px]'
          }`}
        >
          <header className="sticky top-0 z-30 bg-white/90 dark:bg-gray-900/90 backdrop-blur-md border-b border-gray-100 dark:border-gray-800 h-14 flex items-center px-3 sm:px-4 lg:px-6 gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="md:hidden w-11 h-11 -ml-1.5 inline-flex items-center justify-center text-gray-700 dark:text-gray-200 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 shrink-0"
              aria-label="Abrir menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0 flex-1">
              <span className="text-gray-400 hidden sm:inline shrink-0">Admin</span>
              <span className="text-gray-300 hidden sm:inline shrink-0">/</span>
              <span className="font-semibold text-gray-900 dark:text-gray-100 truncate">
                {currentLabel}
              </span>
              {authMode === 'supabase' && activeStore && (
                <span
                  title={`Tenant validado pelo servidor (${activeStore.id})`}
                  className="hidden md:inline-flex items-center px-2 py-0.5 rounded-md bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-200 text-[11px] font-mono shrink-0"
                >
                  /{activeStore.slug}
                </span>
              )}
              {authMode === 'supabase' && activeRoleLabel && (
                <span className="hidden xl:inline-flex items-center px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 text-[11px] font-semibold shrink-0">
                  {activeRoleLabel}
                </span>
              )}
            </div>

            {authMode === 'supabase' && memberships.length > 1 && (
              <select
                aria-label="Selecionar estabelecimento"
                value={activeStoreId || ''}
                onChange={(e) => selectActiveStore(e.target.value)}
                className="h-9 px-2.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-xs font-semibold text-gray-700 dark:text-gray-200 max-w-[120px] sm:max-w-[160px] truncate"
              >
                {memberships.map((m) => (
                  <option key={m.storeId} value={m.storeId}>
                    {m.storeName}
                  </option>
                ))}
              </select>
            )}

            <InstallAppButton variant="compact" />

            <button
              type="button"
              onClick={toggleOrderSound}
              title={
                orderSoundEnabled
                  ? 'Silenciar alerta sonoro de pedidos'
                  : 'Ativar alerta sonoro de pedidos'
              }
              aria-label={
                orderSoundEnabled
                  ? 'Silenciar alerta sonoro de pedidos'
                  : 'Ativar alerta sonoro de pedidos'
              }
              className={`inline-flex items-center justify-center gap-1.5 min-w-[40px] h-10 sm:h-9 sm:px-2.5 rounded-xl sm:rounded-full text-xs font-semibold border transition-colors shrink-0 ${
                orderSoundEnabled
                  ? 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800/60 dark:bg-blue-950/40 dark:text-blue-300'
                  : 'border-gray-200 bg-white text-gray-400 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-500'
              }`}
            >
              {orderSoundEnabled ? (
                <Volume2 className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              ) : (
                <VolumeX className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              )}
              <span className="hidden lg:inline text-[11px] font-semibold">
                {orderSoundEnabled ? 'Alerta ativo' : 'Silenciado'}
              </span>
            </button>
            <div className="inline-flex items-center gap-2 rounded-xl sm:rounded-full border border-gray-200 bg-white px-2 sm:px-3 py-1.5 shadow-sm dark:border-gray-700 dark:bg-gray-900 shrink-0">
              <span className="hidden lg:inline text-[11px] font-semibold text-gray-500 dark:text-gray-400">
                Tema
              </span>
              <ThemeToggle />
            </div>
            {publicStoreUrl && (
              <a
                href={publicStoreUrl}
                target="_blank"
                rel="noopener noreferrer"
                title={`Abrir loja em nova guia (${publicStoreUrl})`}
                aria-label="Ver minha loja"
                className="inline-flex items-center justify-center gap-1.5 min-w-[40px] h-10 sm:h-9 px-2.5 sm:px-3 rounded-xl sm:rounded-lg text-xs font-semibold text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors shrink-0 whitespace-nowrap"
              >
                <Store className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                <span className="hidden sm:inline">Ver minha loja</span>
                <ExternalLink className="w-3 h-3 opacity-60 hidden sm:inline" />
              </a>
            )}
          </header>

          <main className="flex-1 min-w-0 pb-[76px] md:pb-0">{children}</main>
        </div>

        <AdminMobileBottomNav onOpenMenu={() => setMobileNavOpen(true)} />
      </div>
    </div>
  );
};

const AdminToastBridge: React.FC = () => {
  const location = useLocation();
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) return null;
  if (
    !location.pathname.startsWith('/admin') ||
    location.pathname === '/admin/login' ||
    location.pathname === '/admin/reset-password'
  ) {
    return null;
  }

  return <AdminOrderToast />;
};

const isPlatformInfrastructureHost = (hostname: string): boolean => {
  const host = hostname.trim().toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host === '127.0.0.1' ||
    /^\d{1,3}(?:\.\d{1,3}){3}$/.test(host) ||
    host.endsWith('.run.app') ||
    host.endsWith('.vercel.app') ||
    host.endsWith('.web.app') ||
    host.endsWith('.firebaseapp.com') ||
    host.endsWith('.aistudio.google.com')
  ) {
    return true;
  }
  return false;
};

const RootEntry: React.FC = () => {
  const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
  if (!isPlatformInfrastructureHost(hostname)) {
    return <TenantStorefront mode="host" />;
  }
  return <LandingPage />;
};

const App: React.FC = () => {
  return (
    <AppProvider>
      <AuthProvider>
        <StoreProvider>
          <ThemeProvider>
            <PWAProvider>
              <Router>
              <OfflineIndicator />
              <Suspense fallback={<RouteLoadingFallback />}>
              <Routes>
              <Route path="/" element={<RootEntry />} />
              <Route path="/q/:shortCode" element={<DynamicQrRedirect />} />
              <Route path="/loja/:slug" element={<TenantStorefront mode="slug" />} />
              <Route path="/loja/:slug/pedido/:id" element={<OrderTracking />} />
              <Route path="/cadastrar-loja" element={<StoreSignup />} />
              <Route path="/ativar-loja" element={<ActivateStoreInvite />} />
              <Route path="/termos" element={<LegalTerms />} />
              <Route path="/privacidade" element={<LegalPrivacy />} />
              <Route path="/suporte" element={<SupportCenter />} />
              <Route path="/admin/login" element={<Login />} />
              <Route path="/admin/reset-password" element={<ResetPassword />} />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute requiredPermission="store:read">
                    <AdminLayout>
                      <AdminDashboard />
                    </AdminLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/categories"
                element={
                  <ProtectedRoute requiredPermission="catalog:read">
                    <AdminLayout>
                      <AdminCategories />
                    </AdminLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/products"
                element={
                  <ProtectedRoute requiredPermission="catalog:read">
                    <AdminLayout>
                      <AdminProducts />
                    </AdminLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/coupons"
                element={
                  <ProtectedRoute requiredPermission="catalog:write">
                    <AdminLayout>
                      <AdminCoupons />
                    </AdminLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/orders"
                element={
                  <ProtectedRoute requiredPermission="orders:read">
                    <AdminLayout>
                      <AdminOrders />
                    </AdminLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/settings"
                element={
                  <ProtectedRoute requiredPermission="settings:write">
                    <AdminLayout>
                      <AdminSettings />
                    </AdminLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/branding"
                element={
                  <ProtectedRoute requiredPermission="settings:write">
                    <AdminLayout>
                      <AdminBranding />
                    </AdminLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/plan"
                element={
                  <ProtectedRoute requiredPermission="settings:read">
                    <AdminLayout>
                      <AdminPlan />
                    </AdminLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/gallery"
                element={
                  <ProtectedRoute requiredPermission="catalog:write">
                    <AdminLayout>
                      <AdminGallery />
                    </AdminLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/loyalty"
                element={
                  <ProtectedRoute requiredPermission="settings:write">
                    <AdminLayout>
                      <AdminLoyalty />
                    </AdminLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/finance"
                element={
                  <ProtectedRoute requiredPermission="finance:read">
                    <AdminLayout>
                      <AdminFinance />
                    </AdminLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/reviews"
                element={
                  <ProtectedRoute requiredPermission="store:read">
                    <AdminLayout>
                      <AdminReviews />
                    </AdminLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/tracking"
                element={
                  <ProtectedRoute requiredPermission="orders:read">
                    <AdminLayout>
                      <AdminTracking />
                    </AdminLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/qrcodes"
                element={
                  <ProtectedRoute requiredPermission="store:read">
                    <AdminLayout>
                      <AdminQRCodes />
                    </AdminLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/team"
                element={
                  <ProtectedRoute requiredPermission="team:read">
                    <AdminLayout>
                      <AdminTeam />
                    </AdminLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/platform/stores"
                element={<Navigate to="/super-admin/stores" replace />}
              />
              <Route
                path="/super-admin"
                element={
                  <SuperAdminRoute>
                    <SuperAdminLayout>
                      <SuperAdminDashboard />
                    </SuperAdminLayout>
                  </SuperAdminRoute>
                }
              />
              <Route
                path="/super-admin/stores"
                element={
                  <SuperAdminRoute>
                    <SuperAdminLayout>
                      <SuperAdminStores />
                    </SuperAdminLayout>
                  </SuperAdminRoute>
                }
              />
              <Route
                path="/super-admin/stores/:storeId"
                element={
                  <SuperAdminRoute>
                    <SuperAdminLayout>
                      <SuperAdminStoreDetail />
                    </SuperAdminLayout>
                  </SuperAdminRoute>
                }
              />
              <Route
                path="/super-admin/users"
                element={
                  <SuperAdminRoute>
                    <SuperAdminLayout>
                      <SuperAdminUsers />
                    </SuperAdminLayout>
                  </SuperAdminRoute>
                }
              />
              <Route
                path="/super-admin/plans"
                element={
                  <SuperAdminRoute>
                    <SuperAdminLayout>
                      <SuperAdminPlans />
                    </SuperAdminLayout>
                  </SuperAdminRoute>
                }
              />
              <Route
                path="/super-admin/settings"
                element={
                  <SuperAdminRoute>
                    <SuperAdminLayout>
                      <SuperAdminSettings />
                    </SuperAdminLayout>
                  </SuperAdminRoute>
                }
              />
              <Route
                path="/super-admin/audit-logs"
                element={
                  <SuperAdminRoute>
                    <SuperAdminLayout>
                      <SuperAdminAuditLogs />
                    </SuperAdminLayout>
                  </SuperAdminRoute>
                }
              />
              <Route
                path="/admin/editor"
                element={
                  <ProtectedRoute requiredPermission="settings:write">
                    <VisualEditor />
                  </ProtectedRoute>
                }
              />
              <Route path="/login" element={<Navigate to="/admin/login" replace />} />
              <Route
                path="/super-admin/login"
                element={<Navigate to="/admin/login" state={{ from: '/super-admin' }} replace />}
              />
              <Route path="/superadmin" element={<Navigate to="/super-admin" replace />} />
              <Route path="/superadmin/*" element={<Navigate to="/super-admin" replace />} />
              <Route path="/super-admin/*" element={<Navigate to="/super-admin" replace />} />
              <Route path="/pedido/:id" element={<OrderTracking />} />
              <Route path="*" element={<Navigate to="/" />} />
            </Routes>
              </Suspense>
              <AdminToastBridge />
              <UpdateAvailable />
              <InstallAppModal />
              </Router>
            </PWAProvider>
          </ThemeProvider>
        </StoreProvider>
      </AuthProvider>
    </AppProvider>
  );
};

export default App;
