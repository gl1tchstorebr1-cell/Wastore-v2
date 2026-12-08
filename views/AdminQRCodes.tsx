import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Copy,
  Download,
  Edit3,
  Eye,
  LayoutGrid,
  PauseCircle,
  PlayCircle,
  Plus,
  QrCode,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  QrBusinessTemplate,
  QrCodeMode,
  QrCodeType,
  QrTemplateHydrationContext,
  StoreQrCodeRecord,
} from '../packages/shared-types/qrcode';
import { useAppContext } from '../store';
import { useAuth } from '../src/contexts/AuthContext';
import { useStoreContext } from '../src/contexts/StoreContext';
import {
  createDefaultQrDesignConfig,
  getQrRoleCapabilities,
  isCouponSelectableForQr,
  QR_TYPE_LABELS,
  resolveQrCodeContent,
  validateQrCodeConfiguration,
} from '../src/lib/qrcodes/qrContentBuilders';
import { exportQrCodeFile } from '../src/lib/qrcodes/qrRenderer';
import { QR_BUSINESS_TEMPLATES } from '../src/lib/qrcodes/qrTemplates';
import {
  createStoreQrCode,
  deleteStoreQrCode,
  duplicateStoreQrCode,
  listStoreQrCodes,
  recordQrCodeDownload,
  updateStoreQrCode,
  type QrServiceRequestContext,
} from '../src/services/qrcodes/qrCodeService';
import { QrEditorStudio, type QrEditorDraft } from '../components/qrcodes/QrEditorStudio';
import { QrSvgPreview } from '../components/qrcodes/QrSvgPreview';
import { QrTestModal } from '../components/qrcodes/QrTestModal';

const TYPE_FILTER_OPTIONS: Array<{ value: 'all' | QrCodeType; label: string }> = [
  { value: 'all', label: 'Todos' },
  { value: 'site', label: 'Site' },
  { value: 'product', label: 'Produto' },
  { value: 'category', label: 'Categoria' },
  { value: 'pix', label: 'PIX' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'coupon', label: 'Cupom' },
  { value: 'tracking', label: 'Rastreio' },
  { value: 'review', label: 'Avaliação' },
  { value: 'contact', label: 'Contato' },
];

function formatShortDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return '—';
  }
}

export const AdminQRCodes: React.FC = () => {
  const { settings, products, categories, coupons, orders } = useAppContext();
  const { authMode, accessToken, accessContext, platformRole, activeStoreRole } = useAuth();
  const { activeStore, storeDomains, storeRole } = useStoreContext();

  const resolvedStoreId = activeStore?.id || settings.subdomain || 'default-store';
  const resolvedStoreSlug = activeStore?.slug || settings.subdomain || 'minha-loja';
  const resolvedStoreName = activeStore?.name || settings.name || 'Minha Loja';
  const effectiveRole = storeRole ?? activeStoreRole;

  const capabilities = useMemo(
    () => getQrRoleCapabilities(platformRole, effectiveRole, authMode === 'legacy'),
    [platformRole, effectiveRole, authMode]
  );

  const serviceCtx = useMemo<QrServiceRequestContext>(
    () => ({
      storeId: resolvedStoreId,
      storeSlug: resolvedStoreSlug,
      accessToken: accessToken || undefined,
      actorId: accessContext?.user.id,
      actorName:
        accessContext?.user.fullName ||
        accessContext?.user.email ||
        settings.adminFullName ||
        'Administrador',
      useRemoteApi: authMode === 'supabase' && Boolean(accessToken && activeStore?.id),
    }),
    [
      resolvedStoreId,
      resolvedStoreSlug,
      accessToken,
      accessContext,
      settings.adminFullName,
      authMode,
      activeStore?.id,
    ]
  );

  const [activeTab, setActiveTab] = useState<'list' | 'templates'>('list');
  const [qrList, setQrList] = useState<StoreQrCodeRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | QrCodeType>('all');
  const [modeFilter, setModeFilter] = useState<'all' | QrCodeMode>('all');
  const [editorDraft, setEditorDraft] = useState<QrEditorDraft | null>(null);
  const [inspectRecord, setInspectRecord] = useState<StoreQrCodeRecord | null>(null);
  const [pendingDelete, setPendingDelete] = useState<StoreQrCodeRecord | null>(null);
  const [bannerMessage, setBannerMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const showMessage = useCallback((type: 'success' | 'error', text: string) => {
    setBannerMessage({ type, text });
    window.setTimeout(() => {
      setBannerMessage((curr) => (curr?.text === text ? null : curr));
    }, 3600);
  }, []);

  const loadQrCodes = useCallback(async () => {
    setIsLoading(true);
    try {
      const items = await listStoreQrCodes(serviceCtx);
      setQrList(items);
    } catch {
      showMessage('error', 'Não foi possível carregar os QR Codes da loja.');
    } finally {
      setIsLoading(false);
    }
  }, [serviceCtx, showMessage]);

  useEffect(() => {
    void loadQrCodes();
  }, [loadQrCodes]);

  const templateContext = useMemo<QrTemplateHydrationContext>(() => {
    const firstActiveCoupon = coupons.find((c) => isCouponSelectableForQr(c).ok);
    const firstAvailableProduct =
      products.find((p) => p.active && p.inStock !== false) || products[0];
    return {
      storeName: resolvedStoreName,
      storeSlug: resolvedStoreSlug,
      primaryColor: settings.primaryColor || '#1D4ED8',
      secondaryColor: settings.secondaryColor || '#0F172A',
      logoUrl: settings.logoUrl || '',
      whatsapp: settings.whatsapp || '',
      instagramUrl: settings.instagramUrl || '',
      facebookUrl: settings.facebookUrl || '',
      email: settings.contactEmail || '',
      address: settings.address || '',
      city: 'SAO PAULO',
      pixKey: settings.pixKey || '',
      pixType: settings.pixType || 'random',
      firstProductId: firstAvailableProduct?.id,
      firstProductName: firstAvailableProduct?.name,
      firstCategoryName: categories[0]?.name || 'Destaques',
      firstActiveCouponId: firstActiveCoupon?.id,
      firstActiveCouponCode: firstActiveCoupon?.code,
    };
  }, [resolvedStoreName, resolvedStoreSlug, settings, products, categories, coupons]);

  // Filtra conforme RBAC (ex.: caixa vê apenas PIX, Produto e Rastreio) + filtros da tela
  const visibleQrCodes = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return qrList.filter((item) => {
      if (
        capabilities.allowedReadTypes !== 'all' &&
        !capabilities.allowedReadTypes.includes(item.qrType)
      ) {
        return false;
      }
      if (typeFilter !== 'all' && item.qrType !== typeFilter) return false;
      if (modeFilter !== 'all' && item.mode !== modeFilter) return false;
      if (query) {
        const haystack = [
          item.name,
          QR_TYPE_LABELS[item.qrType],
          item.resourceLabel || '',
          item.campaignTag || '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
  }, [qrList, capabilities.allowedReadTypes, typeFilter, modeFilter, searchQuery]);

  // Detecta se o recurso vinculado (produto/categoria/cupom) foi removido ou inativado
  const getBrokenResourceWarning = useCallback(
    (record: StoreQrCodeRecord): string | null => {
      if (record.qrType === 'product' && record.payloadConfig.productId) {
        const prod = products.find((p) => p.id === record.payloadConfig.productId);
        if (!prod) return 'O produto vinculado foi removido do catálogo. Edite o destino.';
        if (!prod.active || prod.inStock === false)
          return 'O produto vinculado está indisponível no momento.';
      }
      if (record.qrType === 'coupon' && record.payloadConfig.couponId) {
        const coupon = coupons.find((c) => c.id === record.payloadConfig.couponId);
        if (!coupon) return 'O cupom vinculado foi removido. Edite o destino.';
        const check = isCouponSelectableForQr(coupon);
        if (!check.ok) return check.reason || 'O cupom vinculado não está mais ativo.';
      }
      if (record.qrType === 'category' && record.payloadConfig.categoryName) {
        const builtin = ['Destaques', 'Lançamentos', 'Mais vendidos', 'Ofertas'];
        const exists =
          builtin.includes(record.payloadConfig.categoryName) ||
          categories.some((c) => c.name === record.payloadConfig.categoryName);
        if (!exists) return 'A categoria vinculada foi alterada ou removida. Revise o destino.';
      }
      return null;
    },
    [products, coupons, categories]
  );

  const openNewBlankEditor = () => {
    const defaultDesign = createDefaultQrDesignConfig({
      primaryColor: settings.primaryColor || '#1D4ED8',
      secondaryColor: settings.secondaryColor || '#0F172A',
      logoUrl: settings.logoUrl || '',
    });
    setEditorDraft({
      name: `QR Code · ${resolvedStoreName}`,
      qrType: 'site',
      mode: 'dynamic',
      isActive: true,
      payloadConfig: { sitePreset: 'home' },
      designConfig: defaultDesign,
    });
  };

  const openTemplateInEditor = (template: QrBusinessTemplate) => {
    const built = template.build(templateContext);
    const baseDesign = createDefaultQrDesignConfig({
      primaryColor: settings.primaryColor || '#1D4ED8',
      secondaryColor: settings.secondaryColor || '#0F172A',
      logoUrl: settings.logoUrl || '',
    });
    setEditorDraft({
      name: built.name,
      qrType: template.qrType,
      mode: template.defaultMode,
      isActive: true,
      payloadConfig: built.payloadConfig,
      designConfig: {
        ...baseDesign,
        ...built.designConfig,
      },
    });
  };

  const openEditRecord = (record: StoreQrCodeRecord) => {
    const fallbackDesign = createDefaultQrDesignConfig({
      primaryColor: settings.primaryColor || '#1D4ED8',
      secondaryColor: settings.secondaryColor || '#0F172A',
      logoUrl: settings.logoUrl || '',
    });
    setEditorDraft({
      id: record.id,
      shortCode: record.shortCode,
      name: record.name,
      qrType: record.qrType,
      mode: record.mode,
      isActive: record.isActive,
      payloadConfig: record.payloadConfig || {},
      designConfig: { ...fallbackDesign, ...(record.designConfig || {}) },
    });
  };

  const handleSaveDraft = async (payload: {
    id?: string;
    name: string;
    qrType: QrCodeType;
    mode: QrCodeMode;
    isActive: boolean;
    targetUrl: string | null;
    encodedContent: string;
    payloadConfig: StoreQrCodeRecord['payloadConfig'];
    designConfig: StoreQrCodeRecord['designConfig'];
    resourceType: string | null;
    resourceId: string | null;
    resourceLabel: string | null;
    campaignTag: string | null;
  }) => {
    setIsSaving(true);
    try {
      let saved: StoreQrCodeRecord;
      if (payload.id) {
        saved = await updateStoreQrCode(serviceCtx, payload.id, payload, resolvedStoreName);
        setQrList((prev) => prev.map((item) => (item.id === saved.id ? saved : item)));
        showMessage('success', 'Alterações do QR Code salvas com sucesso.');
      } else {
        saved = await createStoreQrCode(serviceCtx, payload, resolvedStoreName);
        setQrList((prev) => [saved, ...prev]);
        showMessage('success', 'Novo QR Code criado e salvo na loja.');
      }
      setEditorDraft(null);
      setActiveTab('list');
      return saved;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao salvar o QR Code.';
      showMessage('error', msg);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDuplicate = async (record: StoreQrCodeRecord) => {
    try {
      const copy = await duplicateStoreQrCode(serviceCtx, record.id, resolvedStoreName);
      setQrList((prev) => [copy, ...prev]);
      showMessage('success', `QR Code "${record.name}" duplicado.`);
    } catch (err) {
      showMessage('error', err instanceof Error ? err.message : 'Erro ao duplicar QR Code.');
    }
  };

  const handleToggleActive = async (record: StoreQrCodeRecord) => {
    try {
      const updated = await updateStoreQrCode(
        serviceCtx,
        record.id,
        { isActive: !record.isActive },
        resolvedStoreName
      );
      setQrList((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      showMessage(
        'success',
        updated.isActive ? 'QR Code dinâmico ativado.' : 'QR Code dinâmico pausado.'
      );
    } catch (err) {
      showMessage('error', err instanceof Error ? err.message : 'Erro ao atualizar status.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    try {
      await deleteStoreQrCode(serviceCtx, pendingDelete.id);
      setQrList((prev) => prev.filter((item) => item.id !== pendingDelete.id));
      showMessage('success', `QR Code "${pendingDelete.name}" excluído.`);
    } catch (err) {
      showMessage('error', err instanceof Error ? err.message : 'Erro ao excluir QR Code.');
    } finally {
      setPendingDelete(null);
    }
  };

  const handleQuickDownload = async (record: StoreQrCodeRecord) => {
    try {
      const fallbackDesign = createDefaultQrDesignConfig({
        primaryColor: settings.primaryColor || '#1D4ED8',
        secondaryColor: settings.secondaryColor || '#0F172A',
        logoUrl: settings.logoUrl || '',
      });
      const mergedDesign = { ...fallbackDesign, ...(record.designConfig || {}) };
      await exportQrCodeFile({
        content: record.encodedContent,
        design: mergedDesign,
        format: mergedDesign.exportFormat || 'png',
        sizePx: mergedDesign.exportSize || 1000,
        fileName: mergedDesign.exportFileName || record.name,
        storeName: resolvedStoreName,
        title: record.name,
        subtitle: record.targetUrl || record.resourceLabel || undefined,
      });
      const nextCount = await recordQrCodeDownload(serviceCtx, record.id);
      setQrList((prev) =>
        prev.map((item) => (item.id === record.id ? { ...item, downloadCount: nextCount } : item))
      );
      showMessage('success', `QR Code "${record.name}" baixado.`);
    } catch {
      showMessage('error', 'Não foi possível baixar o arquivo do QR Code.');
    }
  };

  const handleRecordDownloadInEditor = useCallback(
    async (qrId: string) => {
      try {
        const nextCount = await recordQrCodeDownload(serviceCtx, qrId);
        setQrList((prev) =>
          prev.map((item) => (item.id === qrId ? { ...item, downloadCount: nextCount } : item))
        );
      } catch {
        // Contador secundário não bloqueia o download
      }
    },
    [serviceCtx]
  );

  const inspectValidation = useMemo(() => {
    if (!inspectRecord) return null;
    const fallbackDesign = createDefaultQrDesignConfig({
      primaryColor: settings.primaryColor || '#1D4ED8',
      secondaryColor: settings.secondaryColor || '#0F172A',
      logoUrl: settings.logoUrl || '',
    });
    const mergedDesign = { ...fallbackDesign, ...(inspectRecord.designConfig || {}) };
    return {
      design: mergedDesign,
      validation: validateQrCodeConfiguration({
        encodedContent: inspectRecord.encodedContent,
        design: mergedDesign,
      }),
    };
  }, [inspectRecord, settings.primaryColor, settings.secondaryColor, settings.logoUrl]);

  const allowedTypeFilterOptions = useMemo(() => {
    if (capabilities.allowedReadTypes === 'all') return TYPE_FILTER_OPTIONS;
    return TYPE_FILTER_OPTIONS.filter(
      (opt) => opt.value === 'all' || capabilities.allowedReadTypes.includes(opt.value)
    );
  }, [capabilities.allowedReadTypes]);

  // Se o editor estiver aberto, renderiza o Studio em tela cheia dentro do AdminLayout
  if (editorDraft) {
    return (
      <div className="max-w-7xl mx-auto">
        <QrEditorStudio
          initialDraft={editorDraft}
          storeName={resolvedStoreName}
          storeSlug={resolvedStoreSlug}
          storeDomains={storeDomains}
          settings={settings}
          products={products}
          categories={categories}
          coupons={coupons}
          orders={orders}
          capabilities={capabilities}
          isSaving={isSaving}
          onBack={() => setEditorDraft(null)}
          onSave={handleSaveDraft}
          onRecordDownload={handleRecordDownloadInEditor}
        />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Cabeçalho principal */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            QR Codes da Loja
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Crie códigos personalizados para divulgar sua loja, produtos e canais de atendimento.
          </p>
        </div>

        {capabilities.canCreate && (
          <button
            type="button"
            onClick={openNewBlankEditor}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium px-5 py-2.5 shadow-xs transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Criar QR Code
          </button>
        )}
      </div>

      {/* Mensagem de feedback */}
      {bannerMessage && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            bannerMessage.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
              : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800 text-red-700 dark:text-red-200'
          }`}
          role="status"
        >
          {bannerMessage.text}
        </div>
      )}

      {/* Navegação por abas */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800/80 p-1">
          <button
            type="button"
            onClick={() => setActiveTab('list')}
            className={`min-h-[40px] inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
              activeTab === 'list'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
            Meus QR Codes ({visibleQrCodes.length})
          </button>
          {capabilities.canCreate && (
            <button
              type="button"
              onClick={() => setActiveTab('templates')}
              className={`min-h-[40px] inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                activeTab === 'templates'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              Modelos prontos ({QR_BUSINESS_TEMPLATES.length})
            </button>
          )}
        </div>

        <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          {qrList.length} código{qrList.length === 1 ? '' : 's'} salvos ·{' '}
          {qrList.reduce((acc, q) => acc + (q.scanCount || 0), 0)} leituras dinâmicas ·{' '}
          {qrList.reduce((acc, q) => acc + (q.downloadCount || 0), 0)} downloads
        </div>
      </div>

      {/* ABA 1: MEUS QR CODES */}
      {activeTab === 'list' && (
        <div className="space-y-4">
          {/* Busca e filtros */}
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por nome, recurso ou campanha..."
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-10 pr-4 text-sm text-slate-900 dark:text-white placeholder:text-slate-400"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as 'all' | QrCodeType)}
                aria-label="Filtrar por tipo de QR Code"
                className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-800 dark:text-slate-100"
              >
                {allowedTypeFilterOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    Tipo: {opt.label}
                  </option>
                ))}
              </select>

              <select
                value={modeFilter}
                onChange={(e) => setModeFilter(e.target.value as 'all' | QrCodeMode)}
                aria-label="Filtrar por modo"
                className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-800 dark:text-slate-100"
              >
                <option value="all">Modo: Todos</option>
                <option value="dynamic">Dinâmicos</option>
                <option value="static">Estáticos</option>
              </select>
            </div>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-52 rounded-2xl bg-slate-100 dark:bg-slate-800/60 animate-pulse"
                />
              ))}
            </div>
          ) : visibleQrCodes.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-8 sm:p-12 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400 flex items-center justify-center mx-auto">
                <QrCode className="w-6 h-6" />
              </div>
              <div className="max-w-md mx-auto">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  {qrList.length === 0
                    ? 'Nenhum QR Code criado ainda'
                    : 'Nenhum QR Code encontrado para este filtro'}
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  {qrList.length === 0
                    ? 'Crie seu primeiro código personalizado para vitrine, PIX no balcão, cardápio, WhatsApp ou cupons da loja.'
                    : 'Limpe a busca ou ajuste os filtros para visualizar seus QR Codes.'}
                </p>
              </div>
              {capabilities.canCreate && qrList.length === 0 && (
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={openNewBlankEditor}
                    className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium px-5 py-2.5 whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4" />
                    Criar QR Code
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('templates')}
                    className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-sm font-medium px-5 py-2.5 whitespace-nowrap"
                  >
                    <Sparkles className="w-4 h-4" />
                    Explorar 13 modelos prontos
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {visibleQrCodes.map((record) => {
                const brokenWarning = getBrokenResourceWarning(record);
                const fallbackDesign = createDefaultQrDesignConfig({
                  primaryColor: settings.primaryColor || '#1D4ED8',
                  secondaryColor: settings.secondaryColor || '#0F172A',
                  logoUrl: settings.logoUrl || '',
                });
                const cardDesign = { ...fallbackDesign, ...(record.designConfig || {}) };

                return (
                  <article
                    key={record.id}
                    className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-col gap-4 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
                  >
                    <div className="flex items-start gap-4">
                      <button
                        type="button"
                        onClick={() => setInspectRecord(record)}
                        className="w-24 h-24 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-2 flex items-center justify-center shrink-0 hover:border-blue-500 transition-colors"
                        title="Visualizar e testar QR Code"
                      >
                        <QrSvgPreview
                          content={record.encodedContent}
                          design={{ ...cardDesign, borderPreset: 'none', labelEnabled: false }}
                          renderSize={220}
                          alt={record.name}
                          className="w-full h-full"
                        />
                      </button>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-semibold text-slate-900 dark:text-white leading-snug line-clamp-2">
                            {record.name}
                          </h3>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {QR_TYPE_LABELS[record.qrType]} ·{' '}
                          {record.mode === 'dynamic'
                            ? record.isActive
                              ? 'Dinâmico ativo'
                              : 'Dinâmico pausado'
                            : 'Estático'}
                        </p>
                        {record.resourceLabel && (
                          <p className="text-xs text-slate-600 dark:text-slate-300 truncate">
                            {record.resourceLabel}
                          </p>
                        )}
                        <p className="text-[11px] text-slate-400 dark:text-slate-500 tabular-nums pt-0.5">
                          Criado em {formatShortDate(record.createdAt)}
                          {record.createdByName ? ` por ${record.createdByName}` : ''}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          {record.mode === 'dynamic' ? `${record.scanCount} leituras · ` : ''}
                          {record.downloadCount} downloads
                          {record.campaignTag ? ` · #${record.campaignTag}` : ''}
                        </p>
                      </div>
                    </div>

                    {brokenWarning && (
                      <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 px-3 py-2 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span className="flex-1">{brokenWarning}</span>
                      </div>
                    )}

                    {/* Ações do card */}
                    <div className="mt-auto pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setInspectRecord(record)}
                        className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Visualizar
                      </button>

                      {capabilities.canDownload && (
                        <button
                          type="button"
                          onClick={() => handleQuickDownload(record)}
                          className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Baixar
                        </button>
                      )}

                      {capabilities.canEdit && (
                        <button
                          type="button"
                          onClick={() => openEditRecord(record)}
                          className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Editar
                        </button>
                      )}

                      {capabilities.canDuplicate && (
                        <button
                          type="button"
                          onClick={() => handleDuplicate(record)}
                          className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                          title="Duplicar QR Code"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          Duplicar
                        </button>
                      )}

                      {capabilities.canEdit && record.mode === 'dynamic' && (
                        <button
                          type="button"
                          onClick={() => handleToggleActive(record)}
                          className="min-h-[38px] inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                          title={record.isActive ? 'Pausar redirecionamento' : 'Reativar redirecionamento'}
                        >
                          {record.isActive ? (
                            <>
                              <PauseCircle className="w-3.5 h-3.5" />
                              Pausar
                            </>
                          ) : (
                            <>
                              <PlayCircle className="w-3.5 h-3.5" />
                              Ativar
                            </>
                          )}
                        </button>
                      )}

                      {capabilities.canDelete && (
                        <button
                          type="button"
                          onClick={() => setPendingDelete(record)}
                          className="min-h-[38px] ml-auto inline-flex items-center justify-center rounded-lg border border-transparent hover:border-red-200 dark:hover:border-red-900 hover:bg-red-50 dark:hover:bg-red-950/40 px-2 py-1.5 text-xs font-medium text-red-600 dark:text-red-400"
                          aria-label={`Excluir ${record.name}`}
                          title="Excluir QR Code"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ABA 2: 13 MODELOS PRONTOS PARA O NEGÓCIO */}
      {activeTab === 'templates' && capabilities.canCreate && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {QR_BUSINESS_TEMPLATES.map((template) => {
            const built = template.build(templateContext);
            const baseDesign = createDefaultQrDesignConfig({
              primaryColor: settings.primaryColor || '#1D4ED8',
              secondaryColor: settings.secondaryColor || '#0F172A',
              logoUrl: settings.logoUrl || '',
            });
            const previewDesign = { ...baseDesign, ...built.designConfig };
            const resolvedPreview = resolveQrCodeContent({
              qrType: template.qrType,
              mode: 'static',
              payloadConfig: built.payloadConfig,
              sources: {
                storeSlug: resolvedStoreSlug,
                storeName: resolvedStoreName,
                storeDomains,
                settings,
                products,
                categories,
                coupons,
                orders,
                fallbackOrigin: typeof window !== 'undefined' ? window.location.origin : undefined,
              },
            });
            const fallbackSample =
              resolvedPreview.encodedContent ||
              `https://${resolvedStoreSlug}.zapstore.app`;

            return (
              <div
                key={template.id}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-col gap-3 hover:border-blue-300 dark:hover:border-blue-800 transition-colors"
              >
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700 p-4 flex items-center justify-center">
                  <div className="w-36">
                    <QrSvgPreview
                      content={fallbackSample}
                      design={previewDesign}
                      renderSize={280}
                      alt={template.name}
                    />
                  </div>
                </div>

                <div className="space-y-1 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {template.name}
                    </h3>
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 shrink-0">
                      {template.badgeLabel}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {template.subtitle}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => openTemplateInEditor(template)}
                  className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-medium px-3 py-2 transition-colors whitespace-nowrap"
                >
                  Usar modelo
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal de teste/visualização de QR salvo */}
      {inspectRecord && inspectValidation && (
        <QrTestModal
          isOpen={true}
          onClose={() => setInspectRecord(null)}
          name={inspectRecord.name}
          qrType={inspectRecord.qrType}
          mode={inspectRecord.mode}
          encodedContent={inspectRecord.encodedContent}
          targetUrl={inspectRecord.targetUrl}
          resourceLabel={inspectRecord.resourceLabel}
          storeName={resolvedStoreName}
          design={inspectValidation.design}
          validation={inspectValidation.validation}
          onDownloadPng={
            capabilities.canDownload ? () => void handleQuickDownload(inspectRecord) : undefined
          }
        />
      )}

      {/* Modal de confirmação de exclusão (sem window.confirm) */}
      {pendingDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Excluir QR Code?
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Tem certeza que deseja excluir <strong>{pendingDelete.name}</strong>?
              {pendingDelete.mode === 'dynamic'
                ? ' Como este é um QR Code dinâmico, códigos já impressos deixarão de redirecionar.'
                : ' Esta ação remove o registro do painel administrativo.'}
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="min-h-[42px] rounded-xl bg-red-600 hover:bg-red-700 text-white px-4 py-2 text-sm font-medium"
              >
                Excluir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminQRCodes;
