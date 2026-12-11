import React, { Suspense, useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation, Navigate, useNavigate } from 'react-router-dom';
import { Ban, ExternalLink, LogOut, Menu, ShieldAlert, Store, Volume2, VolumeX } from 'lucide-react';
import type { AppPermission } from '@shared';
import { AppProvider, useAppContext } from './store';
import { AuthProvider, useAuth } from './src/contexts/AuthContext';
import { StoreProvider, useStoreContext } from './src/contexts/StoreContext';
import { ThemeProvider, useTheme } from './src/contexts/ThemeContext';
import { PWAProvider } from './src/contexts/PWAContext';
import { ThemeToggle } from './src/components/ui/theme-toggle';
import { frontendAuthorizationService } from './src/services/auth/authorizationService';
import { frontendBrandingService } from './src/services/branding/brandingService';
import { frontendCommerceService } from './src/services/commerce/commerceService';
import { applyDocumentFavicon } from './src/lib/applyStoreBranding';
import { Login } from './views/Login';
import { ResetPassword } from './views/ResetPassword';
import { TenantStorefront } from './views/TenantStorefront';
import { LegalTerms } from './views/LegalTerms';
import { LegalPrivacy } from './views/LegalPrivacy';
import { AdminSidebar, MobileSidebar, AdminMobileBottomNav } from './components/admin/AdminSidebar';
import { AdminOrderToast } from './components/admin/AdminOrderToast';
import { Button, Card } from './components/admin/AdminUI';
import {
  InstallAppButton,
  InstallAppModal,
  OfflineIndicator,
  UpdateAvailable,
} from './components/pwa';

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
const AdminCustomers = React.lazy(() =>
  import('./views/AdminCustomers').then((m) => ({ default: m.AdminCustomers }))
);
const AdminUpsell = React.lazy(() =>
  import('./views/AdminUpsell').then((m) => ({ default: m.AdminUpsell }))
);
const AdminReceipts = React.lazy(() =>
  import('./views/AdminReceipts').then((m) => ({ default: m.AdminReceipts }))
);
const OrderTracking = React.lazy(() =>
  import('./views/OrderTracking').then((m) => ({ default: m.OrderTracking }))
);

const RouteLoadingFallback: React.FC = () => (
  <div className="min-h-[50vh] flex items-center justify-center p-6">
    <div className="text-center space-y-2.5">
      <div className="w-8 h-8 border-2 border-blue-700 border-t-transparent rounded-full animate-spin mx-auto" />
      <p className="text-xs font-medium text-gray-500">Carregando módulo...</p>
    </div>
  </div>
);

const NoStoreAccessNotice: React.FC = () => {
  const { accessContext, refreshAccessContext, signOut } = useAuth();
  const { refreshStoreContext } = useStoreContext();

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-8 px-4 flex items-center justify-center">
      <Card className="p-6 sm:p-8 w-full max-w-md shadow-xl text-center space-y-5">
        <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <div className="space-y-2">
          <h1 className="text-lg font-bold text-gray-900">Acesso pendente à equipe</h1>
          <p className="text-sm text-gray-600">
            Sua conta (<span className="font-semibold text-gray-800">{accessContext?.user.email}</span>) está
            autenticada, mas ainda não foi associada à equipe deste estabelecimento. Solicite ao
            proprietário da loja para adicionar seu e-mail em <span className="font-semibold">Equipe</span>.
          </p>
        </div>
        <div className="flex flex-col gap-2 pt-1">
          <Button
            type="button"
            onClick={() => {
              void refreshAccessContext().then(() => refreshStoreContext());
            }}
            className="w-full"
          >
            Verificar acesso novamente
          </Button>
          <button
            type="button"
            onClick={() => void signOut()}
            className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-red-600 hover:text-red-700 py-2"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sair da conta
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

    if (storeStatus === 'no_store' || (memberships.length === 0 && !platformRole)) {
      return <NoStoreAccessNotice />;
    }

    if (storeStatus === 'suspended' || storeStatus === 'canceled') {
      return (
        <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
          <Card className="p-8 w-full max-w-md text-center space-y-4">
            <Ban className="w-10 h-10 text-red-600 mx-auto" />
            <h2 className="text-lg font-bold text-gray-900">
              {storeStatus === 'suspended' ? 'Estabelecimento suspenso' : 'Estabelecimento inativo'}
            </h2>
            <p className="text-sm text-gray-600">
              {storeErrorMessage ||
                'Este estabelecimento está temporariamente bloqueado para operações.'}
            </p>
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

    if (storeStatus === 'not_found' || storeStatus === 'forbidden' || storeStatus === 'error') {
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

const ROUTE_LABELS: Record<string, string> = {
  '/admin': 'Início',
  '/admin/orders': 'Pedidos',
  '/admin/customers': 'Clientes (CRM)',
  '/admin/products': 'Produtos',
  '/admin/categories': 'Categorias',
  '/admin/coupons': 'Cupons',
  '/admin/upsell': 'Upsell',
  '/admin/gallery': 'Banners',
  '/admin/settings': 'Configurações',
  '/admin/branding': 'Identidade Visual',
  '/admin/loyalty': 'Fidelidade',
  '/admin/finance': 'Financeiro',
  '/admin/reviews': 'Avaliações',
  '/admin/tracking': 'Rastreio',
  '/admin/qrcodes': 'QR Codes',
  '/admin/team': 'Equipe',
};

const AdminLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const { orderSoundEnabled, toggleOrderSound } = useAppContext();
  const { authMode, activeMembership, platformRole } = useAuth();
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
  const activeRoleLabel = activeMembership
    ? frontendAuthorizationService.getRoleLabel(activeMembership.role)
    : platformRole
      ? frontendAuthorizationService.getRoleLabel(platformRole)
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
              {authMode === 'supabase' && activeRoleLabel && (
                <span className="hidden xl:inline-flex items-center px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 text-[11px] font-semibold shrink-0">
                  {activeRoleLabel}
                </span>
              )}
            </div>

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
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              title="Abrir loja em nova guia"
              aria-label="Ver minha loja"
              className="inline-flex items-center justify-center gap-1.5 min-w-[40px] h-10 sm:h-9 px-2.5 sm:px-3 rounded-xl sm:rounded-lg text-xs font-semibold text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors shrink-0 whitespace-nowrap"
            >
              <Store className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              <span className="hidden sm:inline">Ver minha loja</span>
              <ExternalLink className="w-3 h-3 opacity-60 hidden sm:inline" />
            </a>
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

const StoreFaviconSync: React.FC = () => {
  const { storeSettings } = useStoreContext();

  useEffect(() => {
    if (storeSettings) {
      applyDocumentFavicon(storeSettings.favicon_url ?? null);
      return;
    }

    let active = true;
    frontendBrandingService
      .resolvePublicStoreCurrent()
      .then((res) => {
        if (!active) return;
        if (res?.identity?.faviconUrl) {
          applyDocumentFavicon(res.identity.faviconUrl);
        }
      })
      .catch(() => {
        // Fallback silencioso quando offline ou em modo local
      });

    return () => {
      active = false;
    };
  }, [storeSettings]);

  return null;
};

const StoreCommerceSyncBridge: React.FC = () => {
  const { authMode, accessToken } = useAuth();
  const { activeStore } = useStoreContext();
  const {
    bindRemoteSession,
    hydrateFromRemote,
    receiveRealtimeOrder,
    receiveOrdersCleared,
  } = useAppContext();

  // 1. Hidratação pública do catálogo, cupons, avaliações e regras de entrega
  useEffect(() => {
    let active = true;
    frontendCommerceService
      .getPublicCommerce()
      .then((bundle) => {
        if (active && bundle) {
          hydrateFromRemote(bundle);
        }
      })
      .catch(() => {
        // Fallback silencioso para estado local quando offline ou sem banco configurado
      });

    return () => {
      active = false;
    };
  }, [hydrateFromRemote]);

  // 2. Sessão administrativa autenticada: hidrata pedidos/fidelidade/CRM e assina tempo real
  useEffect(() => {
    if (authMode !== 'supabase' || !accessToken || !activeStore?.id) {
      bindRemoteSession(null);
      return;
    }

    const storeId = activeStore.id;
    bindRemoteSession({ storeId, accessToken });

    let cancelled = false;

    const refreshAdminState = () => {
      frontendCommerceService
        .getAdminCommerce(storeId, accessToken)
        .then((bundle) => {
          if (!cancelled && bundle) {
            hydrateFromRemote(bundle);
          }
        })
        .catch(() => {
          // Mantém cache local se banco ou migration 0015 ainda estiver indisponível
        });
    };

    refreshAdminState();

    // Canal 1: SSE autenticado do servidor Express (entrega imediata no mesmo host)
    const unsubscribeSse = frontendCommerceService.subscribeToOrdersSse({
      storeId,
      accessToken,
      onEvent: (event) => {
        if (event.type === 'order:created') {
          receiveRealtimeOrder(event.order, true);
        } else if (event.type === 'order:updated') {
          receiveRealtimeOrder(event.order, false);
        } else if (event.type === 'orders:cleared') {
          receiveOrdersCleared();
        } else if (event.type === 'catalog:updated') {
          refreshAdminState();
        }
      },
      onReconnected: () => {
        refreshAdminState();
      },
    });

    // Canal 2: Supabase Realtime (postgres_changes entre instâncias serverless / dispositivos)
    const unsubscribeSupabase = frontendCommerceService.subscribeToSupabaseRealtime({
      storeId,
      onOrderUpsert: (order, isInsert) => {
        receiveRealtimeOrder(order, isInsert);
      },
      onCatalogChange: () => {
        refreshAdminState();
      },
    });

    return () => {
      cancelled = true;
      unsubscribeSse();
      unsubscribeSupabase();
    };
  }, [
    authMode,
    accessToken,
    activeStore?.id,
    bindRemoteSession,
    hydrateFromRemote,
    receiveRealtimeOrder,
    receiveOrdersCleared,
  ]);

  return null;
};

const App: React.FC = () => {
  return (
    <AppProvider>
      <AuthProvider>
        <StoreProvider>
          <ThemeProvider>
            <PWAProvider>
              <Router>
                <StoreFaviconSync />
                <StoreCommerceSyncBridge />
                <OfflineIndicator />
                <Suspense fallback={<RouteLoadingFallback />}>
                  <Routes>
                    <Route path="/" element={<TenantStorefront />} />
                    <Route path="/q/:shortCode" element={<DynamicQrRedirect />} />
                    <Route path="/pedido/:id" element={<OrderTracking />} />
                    <Route path="/loja/:slug" element={<Navigate to="/" replace />} />
                    <Route path="/loja/:slug/pedido/:id" element={<OrderTracking />} />
                    <Route path="/termos" element={<LegalTerms />} />
                    <Route path="/privacidade" element={<LegalPrivacy />} />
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
                      path="/admin/upsell"
                      element={
                        <ProtectedRoute requiredPermission="catalog:write">
                          <AdminLayout>
                            <AdminUpsell />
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
                      path="/admin/receipts"
                      element={
                        <ProtectedRoute requiredPermission="orders:read">
                          <AdminLayout>
                            <AdminReceipts />
                          </AdminLayout>
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/customers"
                      element={
                        <ProtectedRoute requiredPermission="orders:read">
                          <AdminLayout>
                            <AdminCustomers />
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
                      path="/admin/editor"
                      element={
                        <ProtectedRoute requiredPermission="settings:write">
                          <VisualEditor />
                        </ProtectedRoute>
                      }
                    />
                    <Route path="/login" element={<Navigate to="/admin/login" replace />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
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
