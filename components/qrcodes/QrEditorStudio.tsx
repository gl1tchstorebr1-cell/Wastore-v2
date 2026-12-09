import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  Contact,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FolderOpen,
  Frame,
  Globe,
  Image as ImageIcon,
  Instagram,
  Link2,
  MessageCircle,
  Moon,
  Package,
  Palette,
  QrCode,
  Save,
  Share2,
  Shapes,
  Sparkles,
  Star,
  Sun,
  Tag,
  Trash2,
  Truck,
  Type,
  Upload,
  XCircle,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  QrBodyStyle,
  QrBorderPreset,
  QrCodeMode,
  QrCodeType,
  QrCouponDestination,
  QrDesignConfig,
  QrErrorCorrectionLevel,
  QrExportFormat,
  QrEyeBallStyle,
  QrEyeFrameStyle,
  QrGradientType,
  QrLogoShape,
  QrPayloadConfig,
  QrPixKeyType,
  QrProductAction,
  QrReviewTargetType,
  QrRoleCapabilities,
  QrSiteDestinationPreset,
  QrWhatsAppIntent,
  StoreQrCodeRecord,
} from '../../packages/shared-types/qrcode';
import type { StoreDomainRecord } from '../../packages/shared-types/saas';
import type { Category, Coupon, Order, Product, StoreSettings } from '../../types';
import {
  applyBorderPresetToDesign,
  isCouponSelectableForQr,
  QR_TYPE_LABELS,
  resolveQrCodeContent,
  resolveStorePublicBaseUrl,
  sanitizeFileSlug,
  validateAndReadUploadedLogo,
  validateQrCodeConfiguration,
} from '../../src/lib/qrcodes/qrContentBuilders';
import {
  copyQrImageToClipboard,
  exportQrCodeFile,
  shareQrCodeImage,
} from '../../src/lib/qrcodes/qrRenderer';
import { BodyStyleIcon, EyeBallIcon, EyeFrameIcon, QrSvgPreview } from './QrSvgPreview';
import { QrTestModal } from './QrTestModal';

type AccordionKey =
  | 'content'
  | 'colors'
  | 'shape'
  | 'logo'
  | 'border'
  | 'text'
  | 'export';

export interface QrEditorDraft {
  id?: string;
  shortCode?: string | null;
  name: string;
  qrType: QrCodeType;
  mode: QrCodeMode;
  isActive: boolean;
  payloadConfig: QrPayloadConfig;
  designConfig: QrDesignConfig;
}

interface QrEditorStudioProps {
  initialDraft: QrEditorDraft;
  storeName: string;
  storeSlug: string;
  storeDomains: StoreDomainRecord[];
  settings: StoreSettings;
  products: Product[];
  categories: Category[];
  coupons: Coupon[];
  orders: Order[];
  capabilities: QrRoleCapabilities;
  isSaving: boolean;
  onBack: () => void;
  onSave: (payload: {
    id?: string;
    name: string;
    qrType: QrCodeType;
    mode: QrCodeMode;
    isActive: boolean;
    targetUrl: string | null;
    encodedContent: string;
    payloadConfig: QrPayloadConfig;
    designConfig: QrDesignConfig;
    resourceType: string | null;
    resourceId: string | null;
    resourceLabel: string | null;
    campaignTag: string | null;
  }) => Promise<StoreQrCodeRecord | void>;
  onRecordDownload?: (qrId: string) => void;
}

const QR_TYPE_ITEMS: Array<{
  type: QrCodeType;
  label: string;
  icon: React.FC<{ className?: string }>;
  supportsDynamic: boolean;
}> = [
  { type: 'site', label: 'Site da Loja', icon: Globe, supportsDynamic: true },
  { type: 'product', label: 'Produto', icon: Package, supportsDynamic: true },
  { type: 'category', label: 'Categoria', icon: FolderOpen, supportsDynamic: true },
  { type: 'pix', label: 'PIX', icon: QrCode, supportsDynamic: false },
  { type: 'instagram', label: 'Instagram', icon: Instagram, supportsDynamic: true },
  { type: 'whatsapp', label: 'WhatsApp', icon: MessageCircle, supportsDynamic: true },
  { type: 'coupon', label: 'Cupom', icon: Tag, supportsDynamic: true },
  { type: 'tracking', label: 'Rastreio', icon: Truck, supportsDynamic: true },
  { type: 'review', label: 'Avaliação', icon: Star, supportsDynamic: true },
  { type: 'contact', label: 'Contato', icon: Contact, supportsDynamic: false },
];

const BODY_STYLES: Array<{ value: QrBodyStyle; label: string }> = [
  { value: 'classic_square', label: 'Quadrado' },
  { value: 'rounded_square', label: 'Arredondado' },
  { value: 'dots', label: 'Pontos' },
  { value: 'circles', label: 'Círculos' },
  { value: 'soft_dots', label: 'Suave' },
  { value: 'diamonds', label: 'Diamantes' },
  { value: 'hexagons', label: 'Hexágonos' },
  { value: 'rounded_pixel', label: 'Pixel' },
  { value: 'organic', label: 'Orgânico' },
  { value: 'minimalist', label: 'Minimalista' },
  { value: 'geometric', label: 'Geométrico' },
];

const EYE_FRAME_STYLES: Array<{ value: QrEyeFrameStyle; label: string }> = [
  { value: 'square', label: 'Quadrado' },
  { value: 'rounded', label: 'Arredondado' },
  { value: 'circle', label: 'Circular' },
  { value: 'leaf', label: 'Folha' },
  { value: 'cushion', label: 'Almofada' },
  { value: 'inset', label: 'Duplo' },
];

const EYE_BALL_STYLES: Array<{ value: QrEyeBallStyle; label: string }> = [
  { value: 'square', label: 'Quadrado' },
  { value: 'rounded', label: 'Arredondado' },
  { value: 'circle', label: 'Circular' },
  { value: 'diamond', label: 'Diamante' },
  { value: 'leaf', label: 'Folha' },
  { value: 'star', label: 'Estrela' },
];

const BORDER_PRESETS: Array<{ value: QrBorderPreset; label: string }> = [
  { value: 'none', label: 'Sem borda' },
  { value: 'square', label: 'Quadrada' },
  { value: 'slightly_rounded', label: 'Leve' },
  { value: 'rounded', label: 'Arredondada' },
  { value: 'full_rounded', label: 'Muito redonda' },
  { value: 'capsule', label: 'Cápsula' },
  { value: 'soft_shadow', label: 'Sombra suave' },
  { value: 'brand_color', label: 'Cor da marca' },
];

const CURATED_PALETTES = [
  { label: 'Clássico', fg: '#0F172A', bg: '#FFFFFF', eye: '#0F172A' },
  { label: 'Azul Royal', fg: '#1D4ED8', bg: '#FFFFFF', eye: '#1E3A8A' },
  { label: 'Esmeralda', fg: '#047857', bg: '#FFFFFF', eye: '#064E3B' },
  { label: 'Grafite', fg: '#1E293B', bg: '#F8FAFC', eye: '#0F172A' },
  { label: 'Vinho', fg: '#881337', bg: '#FFFFFF', eye: '#4C0519' },
  { label: 'Índigo', fg: '#3730A3', bg: '#FFFFFF', eye: '#1E1B4B' },
];

const EXPORT_SIZES = [300, 500, 800, 1000, 1500, 2000];

const BUILTIN_CATEGORIES = ['Destaques', 'Lançamentos', 'Mais vendidos', 'Ofertas'];

export const QrEditorStudio: React.FC<QrEditorStudioProps> = ({
  initialDraft,
  storeName,
  storeSlug,
  storeDomains,
  settings,
  products,
  categories,
  coupons,
  orders,
  capabilities,
  isSaving,
  onBack,
  onSave,
  onRecordDownload,
}) => {
  const [name, setName] = useState(initialDraft.name);
  const [qrType, setQrType] = useState<QrCodeType>(initialDraft.qrType);
  const [mode, setMode] = useState<QrCodeMode>(initialDraft.mode);
  const [isActive, setIsActive] = useState(initialDraft.isActive);
  const [payloadConfig, setPayloadConfig] = useState<QrPayloadConfig>(initialDraft.payloadConfig);
  const [design, setDesign] = useState<QrDesignConfig>(initialDraft.designConfig);
  const [openSection, setOpenSection] = useState<AccordionKey>('content');
  const [previewZoom, setPreviewZoom] = useState(100);
  const [darkStage, setDarkStage] = useState(false);
  const [productSearch, setProductSearch] = useState('');
  const [customExportSize, setCustomExportSize] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [isTestModalOpen, setIsTestModalOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const brandPrimary = settings.primaryColor || '#1D4ED8';
  const brandSecondary = settings.secondaryColor || '#0F172A';
  const brandLogoUrl = settings.logoUrl || '';

  const storePublicInfo = useMemo(
    () =>
      resolveStorePublicBaseUrl({
        storeSlug,
        storeDomains,
        fallbackOrigin: typeof window !== 'undefined' ? window.location.origin : undefined,
      }),
    [storeSlug, storeDomains]
  );

  const typeMeta = QR_TYPE_ITEMS.find((t) => t.type === qrType) || QR_TYPE_ITEMS[0];
  const effectiveMode: QrCodeMode = typeMeta.supportsDynamic ? mode : 'static';

  const resolved = useMemo(
    () =>
      resolveQrCodeContent({
        qrType,
        mode: effectiveMode,
        shortCode: initialDraft.shortCode,
        payloadConfig,
        sources: {
          storeSlug,
          storeName,
          storeDomains,
          settings,
          products,
          categories,
          coupons,
          orders,
          fallbackOrigin: typeof window !== 'undefined' ? window.location.origin : undefined,
        },
      }),
    [
      qrType,
      effectiveMode,
      initialDraft.shortCode,
      payloadConfig,
      storeSlug,
      storeName,
      storeDomains,
      settings,
      products,
      categories,
      coupons,
      orders,
    ]
  );

  const validation = useMemo(
    () =>
      validateQrCodeConfiguration({
        encodedContent: resolved.encodedContent,
        design,
        contentErrors: resolved.contentErrors,
        contentWarnings: resolved.contentWarnings,
      }),
    [resolved, design]
  );

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.ref || '').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q)
    );
  }, [products, productSearch]);

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === payloadConfig.productId) || null,
    [products, payloadConfig.productId]
  );

  const allCategoryOptions = useMemo(() => {
    const customNames = categories.map((c) => c.name).filter(Boolean);
    return Array.from(new Set([...BUILTIN_CATEGORIES, ...customNames]));
  }, [categories]);

  const showToast = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    window.setTimeout(() => {
      setFeedback((curr) => (curr?.text === text ? null : curr));
    }, 3400);
  };

  const patchPayload = (patch: Partial<QrPayloadConfig>) => {
    setPayloadConfig((prev) => ({ ...prev, ...patch }));
  };

  const patchDesign = (patch: Partial<QrDesignConfig>) => {
    setDesign((prev) => ({ ...prev, ...patch }));
  };

  const handleSelectType = (nextType: QrCodeType) => {
    setQrType(nextType);
    const meta = QR_TYPE_ITEMS.find((t) => t.type === nextType);
    if (meta && !meta.supportsDynamic) {
      setMode('static');
    }
    // Pre-popula campos úteis da loja sem sobrescrever se usuário já digitou
    if (nextType === 'pix') {
      patchPayload({
        pixKey: payloadConfig.pixKey || settings.pixKey || '',
        pixKeyType: payloadConfig.pixKeyType || 'random',
        pixMerchantName: payloadConfig.pixMerchantName || storeName,
        pixCity: payloadConfig.pixCity || 'SAO PAULO',
      });
    } else if (nextType === 'whatsapp') {
      patchPayload({
        whatsappCountryCode: payloadConfig.whatsappCountryCode || '55',
        whatsappPhone: payloadConfig.whatsappPhone || settings.whatsapp || '',
        whatsappIntent: payloadConfig.whatsappIntent || 'place_order',
      });
    } else if (nextType === 'instagram') {
      patchPayload({
        instagramUrl: payloadConfig.instagramUrl || settings.instagramUrl || '',
      });
    } else if (nextType === 'contact') {
      patchPayload({
        contactStoreName: payloadConfig.contactStoreName || storeName,
        contactWhatsapp: payloadConfig.contactWhatsapp || settings.whatsapp || '',
        contactEmail: payloadConfig.contactEmail || settings.contactEmail || '',
        contactWebsite: payloadConfig.contactWebsite || storePublicInfo.baseUrl,
        contactAddress: payloadConfig.contactAddress || settings.address || '',
        contactInstagram: payloadConfig.contactInstagram || settings.instagramUrl || '',
        contactFacebook: payloadConfig.contactFacebook || settings.facebookUrl || '',
      });
    } else if (nextType === 'product' && !payloadConfig.productId && products[0]) {
      patchPayload({ productId: products[0].id, productAction: 'open_product' });
    } else if (nextType === 'category' && !payloadConfig.categoryName) {
      patchPayload({ categoryName: categories[0]?.name || 'Destaques' });
    }
  };

  const handleUseBrandColors = () => {
    patchDesign({
      fgColor: brandPrimary,
      bgColor: '#FFFFFF',
      eyeFrameColor: brandSecondary,
      eyeBallColor: brandPrimary,
      useCustomEyeColors: true,
      gradientType: 'none',
      borderColor: brandPrimary,
      labelColor: brandSecondary,
    });
    showToast('success', 'Cores da identidade visual da loja aplicadas ao QR Code.');
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setLogoError(null);
    const result = await validateAndReadUploadedLogo(file);
    if (!result.ok || !result.dataUrl) {
      setLogoError(result.error || 'Arquivo inválido.');
      return;
    }
    patchDesign({
      logoUrl: result.dataUrl,
      logoSource: 'upload',
      errorCorrectionLevel: 'H',
    });
    showToast('success', 'Logo adicionada e correção de erro ajustada automaticamente para Alta (H).');
  };

  const handleUseBrandLogo = () => {
    if (!brandLogoUrl) {
      setLogoError('Sua loja ainda não possui uma logo cadastrada em Identidade Visual.');
      return;
    }
    setLogoError(null);
    patchDesign({
      logoUrl: brandLogoUrl,
      logoSource: 'brand',
      errorCorrectionLevel: 'H',
    });
    showToast('success', 'Logo da loja aplicada no centro do QR Code.');
  };

  const handleExport = async (overrideFormat?: QrExportFormat) => {
    if (!validation.isValid) {
      showToast('error', 'Corrija os erros de conteúdo ou contraste antes de exportar.');
      return;
    }
    setIsExporting(true);
    try {
      const fmt = overrideFormat || design.exportFormat;
      await exportQrCodeFile({
        content: resolved.encodedContent,
        design,
        format: fmt,
        sizePx: design.exportSize || 1000,
        fileName: design.exportFileName || name || `qrcode-${qrType}-${storeSlug}`,
        storeName,
        title: name || QR_TYPE_LABELS[qrType],
        subtitle: resolved.targetUrl || resolved.resourceLabel || undefined,
      });
      if (initialDraft.id && onRecordDownload) {
        onRecordDownload(initialDraft.id);
      }
      showToast('success', `QR Code exportado em ${fmt.toUpperCase()} com sucesso.`);
    } catch {
      showToast('error', 'Não foi possível exportar o QR Code neste momento.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleCopyImage = async () => {
    if (!validation.isValid) {
      showToast('error', 'QR Code inválido para cópia.');
      return;
    }
    try {
      const res = await copyQrImageToClipboard(resolved.encodedContent, design, 1000);
      showToast(res.copied ? 'success' : 'error', res.message);
    } catch {
      showToast('error', 'Não foi possível copiar a imagem.');
    }
  };

  const handleCopyContent = async () => {
    if (!resolved.encodedContent) return;
    try {
      await navigator.clipboard.writeText(resolved.encodedContent);
      showToast(
        'success',
        qrType === 'pix'
          ? 'Código PIX Copia e Cola copiado.'
          : 'Conteúdo / URL do QR Code copiado.'
      );
    } catch {
      showToast('error', 'Não foi possível copiar para a área de transferência.');
    }
  };

  const handleShare = async () => {
    if (!validation.isValid) return;
    const res = await shareQrCodeImage({
      content: resolved.encodedContent,
      design,
      title: name || `QR Code · ${storeName}`,
      text: `${name || QR_TYPE_LABELS[qrType]} — ${storeName}`,
      fileName: design.exportFileName || name || `qrcode-${storeSlug}`,
    });
    if (res.message) {
      showToast(res.shared ? 'success' : 'error', res.message);
    }
  };

  const handleSaveSubmit = async () => {
    const cleanName = name.trim();
    if (!cleanName) {
      showToast('error', 'Informe um nome para salvar o QR Code.');
      return;
    }
    if (!validation.isValid) {
      showToast('error', 'Resolva os erros de validação antes de salvar o QR Code.');
      return;
    }
    await onSave({
      id: initialDraft.id,
      name: cleanName,
      qrType,
      mode: effectiveMode,
      isActive,
      targetUrl: resolved.targetUrl,
      encodedContent: resolved.encodedContent,
      payloadConfig,
      designConfig: {
        ...design,
        exportFileName:
          design.exportFileName || sanitizeFileSlug(`${cleanName}-${storeSlug}`),
      },
      resourceType: resolved.resourceType,
      resourceId: resolved.resourceId,
      resourceLabel: resolved.resourceLabel,
      campaignTag: payloadConfig.campaignTag?.trim() || null,
    });
  };

  const canSave = initialDraft.id ? capabilities.canEdit : capabilities.canCreate;

  const statusTone =
    validation.status === 'excellent'
      ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/60'
      : validation.status === 'adequate'
      ? 'text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800/60'
      : validation.status === 'invalid'
      ? 'text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800/60'
      : 'text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/60';

  const StatusIcon =
    validation.status === 'excellent' || validation.status === 'adequate'
      ? CheckCircle2
      : validation.status === 'invalid'
      ? XCircle
      : AlertTriangle;

  const renderAccordionHeader = (
    key: AccordionKey,
    title: string,
    subtitle: string,
    Icon: React.FC<{ className?: string }>
  ) => {
    const isOpen = openSection === key;
    return (
      <button
        type="button"
        onClick={() => setOpenSection(isOpen ? (key === 'content' ? 'colors' : 'content') : key)}
        className="w-full min-h-[56px] flex items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
        aria-expanded={isOpen}
      >
        <div className="flex items-center gap-3 min-w-0">
          <span
            className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
              isOpen
                ? 'bg-blue-700 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Icon className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
              {title}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">{subtitle}</div>
          </div>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
            isOpen ? 'rotate-180 text-blue-700 dark:text-blue-400' : ''
          }`}
        />
      </button>
    );
  };

  return (
    <div className="space-y-4">
      {/* Barra superior do Editor */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <button
            type="button"
            onClick={onBack}
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 shrink-0 transition-colors"
            aria-label="Voltar para Meus QR Codes"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0 flex-1">
            <label htmlFor="qr-name-input" className="sr-only">
              Nome do QR Code
            </label>
            <input
              id="qr-name-input"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={120}
              placeholder="Nome do QR Code (ex.: Cardápio das Mesas, PIX Balcão...)"
              className="w-full text-base sm:text-lg font-semibold bg-transparent text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none border-b border-transparent focus:border-blue-600 pb-0.5"
            />
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {QR_TYPE_LABELS[qrType]} · {effectiveMode === 'dynamic' ? 'QR Dinâmico' : 'QR Estático'} ·{' '}
              {storePublicInfo.source === 'custom_domain'
                ? 'Domínio próprio ativo'
                : storePublicInfo.source === 'subdomain'
                ? 'Subdomínio ativo'
                : 'Endereço principal da loja'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {typeMeta.supportsDynamic && (
            <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-1">
              <button
                type="button"
                onClick={() => setMode('static')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                  effectiveMode === 'static'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
                }`}
              >
                Estático
              </button>
              <button
                type="button"
                onClick={() => setMode('dynamic')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                  effectiveMode === 'dynamic'
                    ? 'bg-blue-700 text-white shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
                }`}
              >
                Dinâmico
              </button>
            </div>
          )}

          {effectiveMode === 'dynamic' && (
            <button
              type="button"
              onClick={() => setIsActive((v) => !v)}
              className={`min-h-[42px] px-3 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                  : 'border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300'
              }`}
            >
              {isActive ? 'Ativo' : 'Pausado'}
            </button>
          )}

          {canSave && (
            <button
              type="button"
              onClick={handleSaveSubmit}
              disabled={isSaving || !validation.isValid}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-sm font-medium px-4 py-2.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Save className="w-4 h-4" />
              {isSaving ? 'Salvando...' : initialDraft.id ? 'Salvar alterações' : 'Salvar QR Code'}
            </button>
          )}
        </div>
      </div>

      {/* Feedback discreto */}
      {feedback && (
        <div
          className={`rounded-xl px-4 py-3 text-sm border flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
              : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800 text-red-700 dark:text-red-200'
          }`}
          role="status"
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Grid 2 colunas: Mobile Preview no topo -> Acordeões abaixo | Desktop Acordeões à esquerda -> Preview fixo à direita */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_390px] xl:grid-cols-[minmax(0,1fr)_430px] gap-5 items-start">
        {/* COLUNA PREVIEW (order-1 no mobile, order-2 no desktop) */}
        <div className="order-1 lg:order-2 lg:sticky lg:top-20 space-y-4">
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Pré-visualização em tempo real
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {effectiveMode === 'dynamic'
                    ? 'Link dinâmico editável mesmo após impressão'
                    : 'Código gerado localmente sem redirecionamento'}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPreviewZoom((z) => Math.max(75, z - 15))}
                  className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                  aria-label="Reduzir zoom"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400 w-9 text-center">
                  {previewZoom}%
                </span>
                <button
                  type="button"
                  onClick={() => setPreviewZoom((z) => Math.min(135, z + 15))}
                  className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                  aria-label="Aumentar zoom"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setDarkStage((v) => !v)}
                  className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                  aria-label={darkStage ? 'Mudar palco para fundo claro' : 'Mudar palco para fundo escuro'}
                  title={darkStage ? 'Fundo claro' : 'Fundo escuro'}
                >
                  {darkStage ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {/* Palco do QR Code */}
            <div
              className={`rounded-2xl border p-5 sm:p-6 flex items-center justify-center overflow-hidden min-h-[260px] transition-colors ${
                darkStage
                  ? 'bg-slate-950 border-slate-800'
                  : 'bg-slate-50/90 border-slate-200/80'
              }`}
            >
              <div
                style={{ width: `${Math.round((240 * previewZoom) / 100)}px` }}
                className="max-w-full transition-all duration-150"
              >
                <QrSvgPreview
                  content={resolved.encodedContent}
                  design={design}
                  renderSize={560}
                  alt={name || 'Prévia do QR Code'}
                />
              </div>
            </div>

            {/* Indicador de legibilidade em tempo real */}
            <div className={`rounded-xl border px-3.5 py-3 ${statusTone}`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <StatusIcon className="w-4 h-4 shrink-0" />
                  <span>{validation.statusLabel}</span>
                </div>
                <span className="text-xs font-semibold tabular-nums">
                  {validation.contrastRatio.toFixed(1)}:1
                </span>
              </div>
              <div className="mt-1 text-xs opacity-90 tabular-nums">
                ECC {validation.effectiveEcc} · Margem {design.quietZone} mód. · Densidade{' '}
                {validation.densityLevel === 'low'
                  ? 'baixa'
                  : validation.densityLevel === 'medium'
                  ? 'média'
                  : 'alta'}
              </div>
              {validation.issues.length > 0 && (
                <ul className="mt-2 pt-2 border-t border-current/15 space-y-1 text-xs">
                  {validation.issues.slice(0, 3).map((issue) => (
                    <li key={`${issue.code}-${issue.message}`}>• {issue.message}</li>
                  ))}
                </ul>
              )}
            </div>

            {/* Ações rápidas da prévia */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setIsTestModalOpen(true)}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-medium px-3 py-2 transition-colors whitespace-nowrap"
              >
                <Eye className="w-4 h-4" />
                Testar leitura
              </button>

              {resolved.targetUrl && resolved.targetUrl.startsWith('http') ? (
                <a
                  href={resolved.targetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-medium px-3 py-2 transition-colors whitespace-nowrap"
                >
                  <ExternalLink className="w-4 h-4" />
                  Abrir conteúdo
                </a>
              ) : (
                <button
                  type="button"
                  onClick={handleCopyContent}
                  disabled={!resolved.encodedContent}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50 text-slate-800 dark:text-slate-100 text-xs font-medium px-3 py-2 transition-colors whitespace-nowrap"
                >
                  <Copy className="w-4 h-4" />
                  {qrType === 'pix' ? 'Copiar PIX' : 'Copiar conteúdo'}
                </button>
              )}

              <button
                type="button"
                onClick={() => handleExport('png')}
                disabled={isExporting || !validation.isValid}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-xs font-medium px-3 py-2 transition-colors whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                Baixar PNG
              </button>
              <button
                type="button"
                onClick={() => handleExport('svg')}
                disabled={isExporting || !validation.isValid}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/40 hover:bg-blue-100/80 dark:hover:bg-blue-900/50 disabled:opacity-50 text-blue-800 dark:text-blue-200 text-xs font-medium px-3 py-2 transition-colors whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                Baixar SVG
              </button>
            </div>
          </div>
        </div>

        {/* COLUNA CONFIGURAÇÕES (7 ACORDEÕES) */}
        <div className="order-2 lg:order-1 space-y-3">
          {/* 1. CONTEÚDO */}
          <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
            {renderAccordionHeader(
              'content',
              '1. Conteúdo e Destino',
              `${QR_TYPE_LABELS[qrType]} · ${resolved.resourceLabel || storeName}`,
              Link2
            )}
            {openSection === 'content' && (
              <div className="px-4 pb-5 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-4">
                {/* Seletor dos 10 tipos */}
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
                    Tipo de QR Code
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {QR_TYPE_ITEMS.map((item) => {
                      const Icon = item.icon;
                      const active = qrType === item.type;
                      return (
                        <button
                          key={item.type}
                          type="button"
                          onClick={() => handleSelectType(item.type)}
                          className={`min-h-[46px] flex flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-xs font-medium transition-colors ${
                            active
                              ? 'border-blue-700 bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-blue-200'
                              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          <span className="truncate max-w-full">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Campos específicos de cada um dos 10 tipos */}
                {qrType === 'site' && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                        Página de destino na loja
                      </label>
                      <select
                        value={payloadConfig.sitePreset || 'home'}
                        onChange={(e) =>
                          patchPayload({ sitePreset: e.target.value as QrSiteDestinationPreset })
                        }
                        className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white"
                      >
                        <option value="home">Página inicial da loja</option>
                        <option value="offers">Página de ofertas</option>
                        <option value="releases">Página de lançamentos</option>
                        <option value="bestsellers">Página de mais vendidos</option>
                        <option value="contact">Página de contato</option>
                        <option value="reviews">Página de avaliações</option>
                        <option value="custom_page">Página personalizada do Editor Visual</option>
                      </select>
                    </div>
                    {payloadConfig.sitePreset === 'custom_page' && (
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                          Slug da página personalizada
                        </label>
                        <input
                          type="text"
                          value={payloadConfig.customPageSlug || ''}
                          onChange={(e) => patchPayload({ customPageSlug: e.target.value })}
                          placeholder="ex.: black-friday ou catalogo-vip"
                          className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white"
                        />
                      </div>
                    )}
                    <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 px-3 py-2.5 text-xs text-slate-600 dark:text-slate-300 break-all">
                      <span className="font-semibold text-slate-800 dark:text-slate-100">Endereço público: </span>
                      {resolved.targetUrl}
                    </div>
                  </div>
                )}

                {qrType === 'product' && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                        Selecionar produto real do catálogo
                      </label>
                      <input
                        type="search"
                        value={productSearch}
                        onChange={(e) => setProductSearch(e.target.value)}
                        placeholder="Buscar por nome, SKU ou categoria..."
                        className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white mb-2"
                      />
                      <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                        {filteredProducts.length === 0 ? (
                          <div className="p-4 text-xs text-slate-500 text-center">
                            Nenhum produto encontrado no catálogo desta loja.
                          </div>
                        ) : (
                          filteredProducts.slice(0, 40).map((product) => {
                            const selected = payloadConfig.productId === product.id;
                            const hasPromo =
                              typeof product.promotionPrice === 'number' &&
                              product.promotionPrice > 0 &&
                              product.promotionPrice < product.price;
                            return (
                              <button
                                key={product.id}
                                type="button"
                                onClick={() => patchPayload({ productId: product.id })}
                                className={`w-full flex items-center gap-3 p-2.5 text-left transition-colors ${
                                  selected
                                    ? 'bg-blue-50 dark:bg-blue-950/40'
                                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                                }`}
                              >
                                <img
                                  src={product.imageUrl}
                                  alt={product.name}
                                  className="w-11 h-11 rounded-lg object-cover bg-slate-100 dark:bg-slate-800 shrink-0"
                                />
                                <div className="min-w-0 flex-1">
                                  <div className="text-sm font-medium text-slate-900 dark:text-white truncate">
                                    {product.name}
                                  </div>
                                  <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums truncate">
                                    {hasPromo ? (
                                      <>
                                        <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                                          R$ {product.promotionPrice!.toFixed(2)}
                                        </span>{' '}
                                        <span className="line-through opacity-60">
                                          R$ {product.price.toFixed(2)}
                                        </span>
                                      </>
                                    ) : (
                                      <span>R$ {product.price.toFixed(2)}</span>
                                    )}
                                    {product.ref ? ` · SKU ${product.ref}` : ''} ·{' '}
                                    {product.active && product.inStock !== false ? 'Ativo' : 'Indisponível'}
                                  </div>
                                </div>
                                {selected && (
                                  <Check className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
                                )}
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>

                    {selectedProduct && (
                      <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3 text-xs space-y-1">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {selectedProduct.name}
                        </div>
                        <div className="text-slate-500 dark:text-slate-400 break-all">
                          URL pública: {resolved.targetUrl}
                        </div>
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                        Ação ao escanear o produto
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {(
                          [
                            { id: 'open_product', label: 'Abrir página do produto' },
                            { id: 'add_to_cart', label: 'Adicionar ao carrinho' },
                            { id: 'buy_whatsapp', label: 'Comprar pelo WhatsApp' },
                          ] as Array<{ id: QrProductAction; label: string }>
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => patchPayload({ productAction: opt.id })}
                            className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-medium transition-colors ${
                              (payloadConfig.productAction || 'open_product') === opt.id
                                ? 'border-blue-700 bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-blue-200'
                                : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {qrType === 'category' && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                        Escolha a categoria pública
                      </label>
                      <select
                        value={payloadConfig.categoryName || ''}
                        onChange={(e) => patchPayload({ categoryName: e.target.value })}
                        className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white"
                      >
                        <option value="">Selecione uma categoria...</option>
                        {allCategoryOptions.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                    {resolved.targetUrl && (
                      <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs text-slate-600 dark:text-slate-300 break-all">
                        {resolved.targetUrl}
                      </div>
                    )}
                  </div>
                )}

                {qrType === 'pix' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                          Tipo da chave PIX
                        </label>
                        <select
                          value={payloadConfig.pixKeyType || 'random'}
                          onChange={(e) =>
                            patchPayload({ pixKeyType: e.target.value as QrPixKeyType })
                          }
                          className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white"
                        >
                          <option value="cpf">CPF</option>
                          <option value="cnpj">CNPJ</option>
                          <option value="email">E-mail</option>
                          <option value="phone">Telefone (+55)</option>
                          <option value="random">Chave aleatória (EVP)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                          Chave PIX
                        </label>
                        <input
                          type="text"
                          value={payloadConfig.pixKey || ''}
                          onChange={(e) => patchPayload({ pixKey: e.target.value })}
                          placeholder="Informe a chave PIX da loja"
                          className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                          Nome do recebedor
                        </label>
                        <input
                          type="text"
                          value={payloadConfig.pixMerchantName || ''}
                          onChange={(e) => patchPayload({ pixMerchantName: e.target.value })}
                          maxLength={25}
                          placeholder={storeName}
                          className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                          Cidade
                        </label>
                        <input
                          type="text"
                          value={payloadConfig.pixCity || ''}
                          onChange={(e) => patchPayload({ pixCity: e.target.value })}
                          maxLength={15}
                          placeholder="SAO PAULO"
                          className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                          Valor (opcional — deixe vazio para valor aberto)
                        </label>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={payloadConfig.pixAmount || ''}
                          onChange={(e) => patchPayload({ pixAmount: e.target.value })}
                          placeholder="Ex.: 49,90"
                          className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                          Identificador da transação (TxID)
                        </label>
                        <input
                          type="text"
                          value={payloadConfig.pixTxId || ''}
                          onChange={(e) => patchPayload({ pixTxId: e.target.value })}
                          maxLength={25}
                          placeholder="BALCAO01 ou ***"
                          className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        Descrição / Mensagem opcional
                      </label>
                      <input
                        type="text"
                        value={payloadConfig.pixDescription || ''}
                        onChange={(e) => patchPayload({ pixDescription: e.target.value })}
                        maxLength={40}
                        placeholder="Pagamento na loja"
                        className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white"
                      />
                    </div>

                    {resolved.encodedContent && (
                      <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                            PIX Copia e Cola (Padrão EMVCo BR Code)
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={handleCopyContent}
                              className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
                            >
                              Copiar código PIX
                            </button>
                            <button
                              type="button"
                              onClick={() => setIsTestModalOpen(true)}
                              className="text-xs font-medium text-slate-700 dark:text-slate-300 hover:underline whitespace-nowrap"
                            >
                              Testar pagamento
                            </button>
                          </div>
                        </div>
                        <p className="font-mono text-[11px] text-slate-600 dark:text-slate-300 break-all">
                          {resolved.encodedContent}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {qrType === 'instagram' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                          Nome de usuário (@)
                        </label>
                        <input
                          type="text"
                          value={payloadConfig.instagramUsername || ''}
                          onChange={(e) => patchPayload({ instagramUsername: e.target.value })}
                          placeholder="@sualoja"
                          className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                          URL completa do perfil (opcional)
                        </label>
                        <input
                          type="url"
                          value={payloadConfig.instagramUrl || ''}
                          onChange={(e) => patchPayload({ instagramUrl: e.target.value })}
                          placeholder="https://instagram.com/sualoja"
                          className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        Texto opcional para divulgação (exibido na etiqueta do QR)
                      </label>
                      <input
                        type="text"
                        value={payloadConfig.instagramPromoText || ''}
                        onChange={(e) => {
                          patchPayload({ instagramPromoText: e.target.value });
                          if (e.target.value.trim()) {
                            patchDesign({ labelEnabled: true, labelText: e.target.value.slice(0, 48) });
                          }
                        }}
                        placeholder="Siga a loja no Instagram!"
                        className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>
                )}

                {qrType === 'whatsapp' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-[110px_minmax(0,1fr)] gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                          DDI
                        </label>
                        <input
                          type="text"
                          value={payloadConfig.whatsappCountryCode || '55'}
                          onChange={(e) =>
                            patchPayload({ whatsappCountryCode: e.target.value.replace(/\D/g, '') })
                          }
                          maxLength={4}
                          placeholder="55"
                          className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                          Número do WhatsApp (com DDD)
                        </label>
                        <input
                          type="tel"
                          value={payloadConfig.whatsappPhone || ''}
                          onChange={(e) => patchPayload({ whatsappPhone: e.target.value })}
                          placeholder="(11) 99999-9999"
                          className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white tabular-nums"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        Tipo de atendimento
                      </label>
                      <select
                        value={payloadConfig.whatsappIntent || 'place_order'}
                        onChange={(e) =>
                          patchPayload({ whatsappIntent: e.target.value as QrWhatsAppIntent })
                        }
                        className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white"
                      >
                        <option value="place_order">Fazer pedido</option>
                        <option value="product_question">Tirar dúvida sobre produto</option>
                        <option value="support">Suporte ao cliente</option>
                        <option value="quote">Solicitar orçamento</option>
                        <option value="custom">Mensagem personalizada</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        Mensagem personalizada (opcional)
                      </label>
                      <textarea
                        rows={2}
                        value={payloadConfig.whatsappMessage || ''}
                        onChange={(e) => patchPayload({ whatsappMessage: e.target.value })}
                        placeholder="Deixe vazio para usar a mensagem automática do tipo de atendimento"
                        className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>
                )}

                {qrType === 'coupon' && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                        Selecionar cupom ativo da loja
                      </label>
                      {coupons.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-3 text-xs text-slate-500">
                          Nenhum cupom cadastrado nesta loja. Cadastre um cupom ativo na aba Cupons.
                        </div>
                      ) : (
                        <div className="space-y-1.5 max-h-48 overflow-y-auto">
                          {coupons.map((coupon) => {
                            const check = isCouponSelectableForQr(coupon);
                            const selected = payloadConfig.couponId === coupon.id;
                            return (
                              <button
                                key={coupon.id}
                                type="button"
                                disabled={!check.ok}
                                onClick={() =>
                                  patchPayload({ couponId: coupon.id, couponCode: coupon.code })
                                }
                                className={`w-full flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                                  !check.ok
                                    ? 'opacity-55 cursor-not-allowed border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40'
                                    : selected
                                    ? 'border-blue-700 bg-blue-50 dark:bg-blue-950/50'
                                    : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                                }`}
                              >
                                <div className="min-w-0">
                                  <div className="text-sm font-semibold text-slate-900 dark:text-white font-mono">
                                    {coupon.code}
                                  </div>
                                  <div className="text-xs text-slate-500 dark:text-slate-400">
                                    {coupon.discountType === 'percentage'
                                      ? `${coupon.discountValue}% OFF`
                                      : `R$ ${coupon.discountValue.toFixed(2)} OFF`}
                                    {!check.ok && check.reason ? ` · ${check.reason}` : ''}
                                  </div>
                                </div>
                                {selected && <Check className="w-4 h-4 text-blue-700 shrink-0" />}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                        Comportamento ao abrir a loja
                      </label>
                      <select
                        value={payloadConfig.couponDestination || 'store_with_coupon'}
                        onChange={(e) =>
                          patchPayload({
                            couponDestination: e.target.value as QrCouponDestination,
                          })
                        }
                        className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white"
                      >
                        <option value="store_with_coupon">Abrir loja com cupom em destaque</option>
                        <option value="apply_discount">Aplicar desconto automaticamente no carrinho</option>
                        <option value="copy_code">Exibir banner para copiar código do cupom</option>
                      </select>
                    </div>
                  </div>
                )}

                {qrType === 'tracking' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => patchPayload({ trackingMode: 'general', orderId: undefined })}
                        className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-medium ${
                          (payloadConfig.trackingMode || 'general') === 'general'
                            ? 'border-blue-700 bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-blue-200'
                            : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        Página geral de rastreamento
                      </button>
                      <button
                        type="button"
                        disabled={!capabilities.canGenerateSpecificOrderQr}
                        onClick={() => patchPayload({ trackingMode: 'specific_order' })}
                        className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-medium disabled:opacity-50 ${
                          payloadConfig.trackingMode === 'specific_order'
                            ? 'border-blue-700 bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-blue-200'
                            : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        Pedido específico (sem expor dados pessoais)
                      </button>
                    </div>

                    {payloadConfig.trackingMode === 'specific_order' && (
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                          Selecione o pedido
                        </label>
                        <select
                          value={payloadConfig.orderId || ''}
                          onChange={(e) => patchPayload({ orderId: e.target.value })}
                          className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white"
                        >
                          <option value="">Escolha um pedido...</option>
                          {orders.slice(0, 50).map((ord) => (
                            <option key={ord.id} value={ord.id}>
                              Pedido #{ord.id.slice(0, 8)} · R$ {(ord.finalValue ?? ord.totalValue ?? 0).toFixed(2)}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                )}

                {qrType === 'review' && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        O que o cliente vai avaliar
                      </label>
                      <select
                        value={payloadConfig.reviewTargetType || 'store'}
                        onChange={(e) =>
                          patchPayload({ reviewTargetType: e.target.value as QrReviewTargetType })
                        }
                        className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white"
                      >
                        <option value="store">Avaliar a loja</option>
                        <option value="product">Avaliar um produto específico</option>
                        <option value="order">Avaliar um pedido específico</option>
                      </select>
                    </div>

                    {payloadConfig.reviewTargetType === 'product' && (
                      <select
                        value={payloadConfig.reviewProductId || ''}
                        onChange={(e) => patchPayload({ reviewProductId: e.target.value })}
                        className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white"
                      >
                        <option value="">Selecione o produto...</option>
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    )}

                    {payloadConfig.reviewTargetType === 'order' && (
                      <select
                        value={payloadConfig.reviewOrderId || ''}
                        onChange={(e) => patchPayload({ reviewOrderId: e.target.value })}
                        className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white"
                      >
                        <option value="">Selecione o pedido...</option>
                        {orders.slice(0, 50).map((ord) => (
                          <option key={ord.id} value={ord.id}>
                            Pedido #{ord.id.slice(0, 8)}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                )}

                {qrType === 'contact' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        Nome da loja
                      </label>
                      <input
                        type="text"
                        value={payloadConfig.contactStoreName || ''}
                        onChange={(e) => patchPayload({ contactStoreName: e.target.value })}
                        placeholder={storeName}
                        className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        WhatsApp / Telefone
                      </label>
                      <input
                        type="tel"
                        value={payloadConfig.contactWhatsapp || ''}
                        onChange={(e) => patchPayload({ contactWhatsapp: e.target.value })}
                        placeholder="(11) 99999-9999"
                        className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        E-mail
                      </label>
                      <input
                        type="email"
                        value={payloadConfig.contactEmail || ''}
                        onChange={(e) => patchPayload({ contactEmail: e.target.value })}
                        placeholder="contato@sualoja.com.br"
                        className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        Site público
                      </label>
                      <input
                        type="url"
                        value={payloadConfig.contactWebsite || ''}
                        onChange={(e) => patchPayload({ contactWebsite: e.target.value })}
                        placeholder={storePublicInfo.baseUrl}
                        className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        Endereço
                      </label>
                      <input
                        type="text"
                        value={payloadConfig.contactAddress || ''}
                        onChange={(e) => patchPayload({ contactAddress: e.target.value })}
                        placeholder="Rua, número, bairro e cidade"
                        className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        Horário de funcionamento
                      </label>
                      <input
                        type="text"
                        value={payloadConfig.contactHours || ''}
                        onChange={(e) => patchPayload({ contactHours: e.target.value })}
                        placeholder="Seg a Sáb · 09h às 20h"
                        className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        Instagram
                      </label>
                      <input
                        type="text"
                        value={payloadConfig.contactInstagram || ''}
                        onChange={(e) => patchPayload({ contactInstagram: e.target.value })}
                        placeholder="@sualoja"
                        className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>
                )}

                {/* Tag de campanha opcional para URLs */}
                {typeMeta.supportsDynamic && (
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Tag de campanha (opcional — para rastrear origem do material impresso)
                    </label>
                    <input
                      type="text"
                      value={payloadConfig.campaignTag || ''}
                      onChange={(e) => patchPayload({ campaignTag: e.target.value })}
                      maxLength={60}
                      placeholder="Ex.: balcao-caixa, panfleto-junho, mesa-01"
                      className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white"
                    />
                  </div>
                )}
              </div>
            )}
          </section>

          {/* 2. CORES E GRADIENTE */}
          <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
            {renderAccordionHeader(
              'colors',
              '2. Cores e Gradiente',
              `${design.fgColor} sobre ${design.transparentBg ? 'Transparente' : design.bgColor}`,
              Palette
            )}
            {openSection === 'colors' && (
              <div className="px-4 pb-5 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Paletas rápidas
                  </span>
                  <button
                    type="button"
                    onClick={handleUseBrandColors}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 text-xs font-medium text-blue-800 dark:text-blue-200 hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors whitespace-nowrap"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Usar cores da minha marca
                  </button>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {CURATED_PALETTES.map((pal) => (
                    <button
                      key={pal.label}
                      type="button"
                      onClick={() =>
                        patchDesign({
                          fgColor: pal.fg,
                          bgColor: pal.bg,
                          eyeFrameColor: pal.eye,
                          eyeBallColor: pal.fg,
                          gradientType: 'none',
                          transparentBg: false,
                        })
                      }
                      className="flex flex-col items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 p-2 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                    >
                      <span className="flex items-center gap-1">
                        <span
                          className="w-4 h-4 rounded-full border border-slate-300"
                          style={{ backgroundColor: pal.fg }}
                        />
                        <span
                          className="w-4 h-4 rounded-full border border-slate-300"
                          style={{ backgroundColor: pal.bg }}
                        />
                      </span>
                      <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                        {pal.label}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Cor principal do QR Code
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={design.fgColor}
                        onChange={(e) => patchDesign({ fgColor: e.target.value })}
                        className="w-11 h-11 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer bg-transparent"
                      />
                      <input
                        type="text"
                        value={design.fgColor}
                        onChange={(e) => patchDesign({ fgColor: e.target.value })}
                        className="flex-1 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm font-mono text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Cor de fundo
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        disabled={design.transparentBg}
                        value={design.bgColor}
                        onChange={(e) =>
                          patchDesign({ bgColor: e.target.value, borderBgColor: e.target.value })
                        }
                        className="w-11 h-11 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer bg-transparent disabled:opacity-40"
                      />
                      <input
                        type="text"
                        disabled={design.transparentBg}
                        value={design.bgColor}
                        onChange={(e) =>
                          patchDesign({ bgColor: e.target.value, borderBgColor: e.target.value })
                        }
                        className="flex-1 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm font-mono text-slate-900 dark:text-white disabled:opacity-50"
                      />
                    </div>
                  </div>
                </div>

                {/* Gradiente */}
                <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Gradiente de cor
                    </span>
                    <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-50 dark:bg-slate-800">
                      {(
                        [
                          { id: 'none', label: 'Sólido' },
                          { id: 'linear', label: 'Linear' },
                          { id: 'radial', label: 'Radial' },
                        ] as Array<{ id: QrGradientType; label: string }>
                      ).map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => patchDesign({ gradientType: g.id })}
                          className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                            design.gradientType === g.id
                              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {g.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {design.gradientType !== 'none' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={design.gradientStartColor}
                          onChange={(e) => patchDesign({ gradientStartColor: e.target.value })}
                          className="w-10 h-10 rounded-lg border border-slate-200 dark:border-slate-700"
                        />
                        <input
                          type="text"
                          value={design.gradientStartColor}
                          onChange={(e) => patchDesign({ gradientStartColor: e.target.value })}
                          className="flex-1 min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs font-mono"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={design.gradientEndColor}
                          onChange={(e) => patchDesign({ gradientEndColor: e.target.value })}
                          className="w-10 h-10 rounded-lg border border-slate-200 dark:border-slate-700"
                        />
                        <input
                          type="text"
                          value={design.gradientEndColor}
                          onChange={(e) => patchDesign({ gradientEndColor: e.target.value })}
                          className="flex-1 min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs font-mono"
                        />
                      </div>
                      {design.gradientType === 'linear' && (
                        <div className="sm:col-span-2">
                          <label className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 mb-1">
                            <span>Ângulo do gradiente</span>
                            <span className="tabular-nums font-medium">{design.gradientAngle}°</span>
                          </label>
                          <input
                            type="range"
                            min={0}
                            max={360}
                            step={15}
                            value={design.gradientAngle}
                            onChange={(e) => patchDesign({ gradientAngle: Number(e.target.value) })}
                            className="w-full accent-blue-700"
                          />
                        </div>
                      )}
                      <label className="sm:col-span-2 flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={design.applyGradientToEyes}
                          onChange={(e) => patchDesign({ applyGradientToEyes: e.target.checked })}
                          className="rounded accent-blue-700"
                        />
                        Aplicar gradiente também aos cantos (olhos do QR)
                      </label>
                    </div>
                  )}
                </div>

                {/* Cores customizadas dos cantos + opções */}
                <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={design.useCustomEyeColors}
                      onChange={(e) => patchDesign({ useCustomEyeColors: e.target.checked })}
                      className="rounded accent-blue-700"
                    />
                    Personalizar cores dos cantos (moldura e miolo)
                  </label>

                  {design.useCustomEyeColors && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pl-5">
                      <div>
                        <label className="block text-[11px] text-slate-500 mb-1">Moldura dos cantos</label>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={design.eyeFrameColor}
                            onChange={(e) => patchDesign({ eyeFrameColor: e.target.value })}
                            className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700"
                          />
                          <input
                            type="text"
                            value={design.eyeFrameColor}
                            onChange={(e) => patchDesign({ eyeFrameColor: e.target.value })}
                            className="flex-1 min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs font-mono"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-500 mb-1">Miolo dos cantos</label>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={design.eyeBallColor}
                            onChange={(e) => patchDesign({ eyeBallColor: e.target.value })}
                            className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700"
                          />
                          <input
                            type="text"
                            value={design.eyeBallColor}
                            onChange={(e) => patchDesign({ eyeBallColor: e.target.value })}
                            className="flex-1 min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs font-mono"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={design.transparentBg}
                      onChange={(e) => patchDesign({ transparentBg: e.target.checked })}
                      className="rounded accent-blue-700"
                    />
                    Fundo transparente (para sobrepor em artes gráficas)
                  </label>

                  <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={design.allowInvertedColors}
                      onChange={(e) => patchDesign({ allowInvertedColors: e.target.checked })}
                      className="rounded accent-blue-700"
                    />
                    Modo avançado: permitir QR claro sobre fundo escuro (teste na câmera antes de imprimir)
                  </label>
                </div>
              </div>
            )}
          </section>

          {/* 3. FORMATO DO QR CODE */}
          <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
            {renderAccordionHeader(
              'shape',
              '3. Formato e Padrão Visual',
              `${BODY_STYLES.find((b) => b.value === design.bodyStyle)?.label || 'Quadrado'} · Margem ${design.quietZone}`,
              Shapes
            )}
            {openSection === 'shape' && (
              <div className="px-4 pb-5 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-5">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
                    Estilo do corpo (11 opções)
                  </label>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                    {BODY_STYLES.map((item) => {
                      const active = design.bodyStyle === item.value;
                      return (
                        <button
                          key={item.value}
                          type="button"
                          onClick={() => patchDesign({ bodyStyle: item.value })}
                          className={`flex flex-col items-center gap-1.5 rounded-xl border p-2.5 text-xs font-medium transition-colors ${
                            active
                              ? 'border-blue-700 bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-blue-200'
                              : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                          }`}
                        >
                          <BodyStyleIcon style={item.value} active={active} />
                          <span className="truncate max-w-full">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
                      Moldura externa dos cantos
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {EYE_FRAME_STYLES.map((item) => {
                        const active = design.eyeFrameStyle === item.value;
                        return (
                          <button
                            key={item.value}
                            type="button"
                            onClick={() => patchDesign({ eyeFrameStyle: item.value })}
                            className={`flex flex-col items-center gap-1 rounded-xl border p-2 text-[11px] font-medium transition-colors ${
                              active
                                ? 'border-blue-700 bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-blue-200'
                                : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                            }`}
                          >
                            <EyeFrameIcon style={item.value} active={active} />
                            <span className="truncate max-w-full">{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
                      Miolo interno dos cantos
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {EYE_BALL_STYLES.map((item) => {
                        const active = design.eyeBallStyle === item.value;
                        return (
                          <button
                            key={item.value}
                            type="button"
                            onClick={() => patchDesign({ eyeBallStyle: item.value })}
                            className={`flex flex-col items-center gap-1 rounded-xl border p-2 text-[11px] font-medium transition-colors ${
                              active
                                ? 'border-blue-700 bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-blue-200'
                                : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                            }`}
                          >
                            <EyeBallIcon style={item.value} active={active} />
                            <span className="truncate max-w-full">{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div>
                    <label className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 mb-1">
                      <span>Espessura dos módulos</span>
                      <span className="tabular-nums font-medium">
                        {Math.round(design.moduleThickness * 100)}%
                      </span>
                    </label>
                    <input
                      type="range"
                      min={0.65}
                      max={1}
                      step={0.05}
                      value={design.moduleThickness}
                      onChange={(e) => patchDesign({ moduleThickness: Number(e.target.value) })}
                      className="w-full accent-blue-700"
                    />
                  </div>
                  <div>
                    <label className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 mb-1">
                      <span>Margem interna segura (Quiet Zone)</span>
                      <span className="tabular-nums font-medium">{design.quietZone} módulos</span>
                    </label>
                    <input
                      type="range"
                      min={1}
                      max={8}
                      step={1}
                      value={design.quietZone}
                      onChange={(e) => patchDesign({ quietZone: Number(e.target.value) })}
                      className="w-full accent-blue-700"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    Nível de correção de erro (ECC){' '}
                    {design.logoUrl && design.logoSource !== 'none' && (
                      <span className="text-blue-700 dark:text-blue-400">
                        · Automático em Alta (H) por causa da logo
                      </span>
                    )}
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {(['L', 'M', 'Q', 'H'] as QrErrorCorrectionLevel[]).map((lvl) => {
                      const lockedByLogo = Boolean(design.logoUrl && design.logoSource !== 'none');
                      const active = (lockedByLogo ? 'H' : design.errorCorrectionLevel) === lvl;
                      return (
                        <button
                          key={lvl}
                          type="button"
                          disabled={lockedByLogo && lvl !== 'H'}
                          onClick={() => patchDesign({ errorCorrectionLevel: lvl })}
                          className={`min-h-[40px] rounded-xl border text-xs font-semibold transition-colors disabled:opacity-40 ${
                            active
                              ? 'border-blue-700 bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-blue-200'
                              : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {lvl} {lvl === 'L' ? '(7%)' : lvl === 'M' ? '(15%)' : lvl === 'Q' ? '(25%)' : '(30%)'}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* 4. LOGO NO CENTRO */}
          <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
            {renderAccordionHeader(
              'logo',
              '4. Logo no Centro',
              design.logoSource === 'none' || !design.logoUrl
                ? 'Sem logo central'
                : `Logo ativa · ${design.logoSizePercent}% · ECC H automático`,
              ImageIcon
            )}
            {openSection === 'logo' && (
              <div className="px-4 pb-5 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleUseBrandLogo}
                    className="min-h-[42px] inline-flex items-center gap-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-medium px-3.5 py-2 transition-colors whitespace-nowrap"
                  >
                    <Sparkles className="w-4 h-4" />
                    Usar logo da marca
                  </button>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="min-h-[42px] inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-medium px-3.5 py-2 transition-colors whitespace-nowrap"
                  >
                    <Upload className="w-4 h-4" />
                    Enviar imagem (máx. 2 MB)
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />

                  {design.logoUrl && design.logoSource !== 'none' && (
                    <button
                      type="button"
                      onClick={() =>
                        patchDesign({ logoUrl: '', logoSource: 'none', errorCorrectionLevel: 'M' })
                      }
                      className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/40 text-xs font-medium px-3 py-2 transition-colors whitespace-nowrap"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remover logo
                    </button>
                  )}
                </div>

                {logoError && (
                  <p className="text-xs text-red-600 dark:text-red-400">{logoError}</p>
                )}

                {design.logoUrl && design.logoSource !== 'none' && (
                  <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 mb-1">
                          <span>Tamanho da logo</span>
                          <span
                            className={`tabular-nums font-medium ${
                              design.logoSizePercent > 24
                                ? 'text-amber-700 dark:text-amber-400'
                                : ''
                            }`}
                          >
                            {design.logoSizePercent}%
                          </span>
                        </label>
                        <input
                          type="range"
                          min={10}
                          max={32}
                          step={1}
                          value={design.logoSizePercent}
                          onChange={(e) => patchDesign({ logoSizePercent: Number(e.target.value) })}
                          className="w-full accent-blue-700"
                        />
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Recomendado entre 14% e 22% para leitura rápida.
                        </p>
                      </div>
                      <div>
                        <label className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 mb-1">
                          <span>Margem branca ao redor</span>
                          <span className="tabular-nums font-medium">{design.logoMargin} px</span>
                        </label>
                        <input
                          type="range"
                          min={0}
                          max={16}
                          step={1}
                          value={design.logoMargin}
                          onChange={(e) => patchDesign({ logoMargin: Number(e.target.value) })}
                          className="w-full accent-blue-700"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 p-1 bg-slate-50 dark:bg-slate-800">
                        {(
                          [
                            { id: 'rounded', label: 'Arredondada' },
                            { id: 'circle', label: 'Circular' },
                            { id: 'square', label: 'Quadrada' },
                          ] as Array<{ id: QrLogoShape; label: string }>
                        ).map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => patchDesign({ logoShape: s.id })}
                            className={`px-3 py-1.5 text-xs font-medium rounded-lg ${
                              design.logoShape === s.id
                                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                                : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {s.label}
                          </button>
                        ))}
                      </div>

                      <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={design.logoWhiteBackdrop}
                          onChange={(e) => patchDesign({ logoWhiteBackdrop: e.target.checked })}
                          className="rounded accent-blue-700"
                        />
                        Fundo branco atrás da logo
                      </label>
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* 5. BORDA E MOLDURA */}
          <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
            {renderAccordionHeader(
              'border',
              '5. Borda e Moldura',
              BORDER_PRESETS.find((b) => b.value === design.borderPreset)?.label || 'Arredondada',
              Frame
            )}
            {openSection === 'border' && (
              <div className="px-4 pb-5 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {BORDER_PRESETS.map((preset) => {
                    const active = design.borderPreset === preset.value;
                    return (
                      <button
                        key={preset.value}
                        type="button"
                        onClick={() =>
                          setDesign((prev) =>
                            applyBorderPresetToDesign(prev, preset.value, brandPrimary)
                          )
                        }
                        className={`min-h-[42px] px-2.5 py-2 rounded-xl border text-xs font-medium transition-colors ${
                          active
                            ? 'border-blue-700 bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-blue-200'
                            : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>

                {design.borderPreset !== 'none' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div>
                      <label className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 mb-1">
                        <span>Espessura da borda</span>
                        <span className="tabular-nums font-medium">{design.borderThickness} px</span>
                      </label>
                      <input
                        type="range"
                        min={0}
                        max={16}
                        step={1}
                        value={design.borderThickness}
                        onChange={(e) => patchDesign({ borderThickness: Number(e.target.value) })}
                        className="w-full accent-blue-700"
                      />
                    </div>
                    <div>
                      <label className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 mb-1">
                        <span>Arredondamento</span>
                        <span className="tabular-nums font-medium">{design.borderRadius} px</span>
                      </label>
                      <input
                        type="range"
                        min={0}
                        max={64}
                        step={2}
                        value={design.borderRadius}
                        onChange={(e) => patchDesign({ borderRadius: Number(e.target.value) })}
                        className="w-full accent-blue-700"
                      />
                    </div>
                    <div>
                      <label className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 mb-1">
                        <span>Espaçamento interno</span>
                        <span className="tabular-nums font-medium">{design.borderPadding} px</span>
                      </label>
                      <input
                        type="range"
                        min={8}
                        max={48}
                        step={2}
                        value={design.borderPadding}
                        onChange={(e) => patchDesign({ borderPadding: Number(e.target.value) })}
                        className="w-full accent-blue-700"
                      />
                    </div>
                    <div>
                      <label className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 mb-1">
                        <span>Opacidade da borda</span>
                        <span className="tabular-nums font-medium">
                          {Math.round(design.borderOpacity * 100)}%
                        </span>
                      </label>
                      <input
                        type="range"
                        min={0.2}
                        max={1}
                        step={0.05}
                        value={design.borderOpacity}
                        onChange={(e) => patchDesign({ borderOpacity: Number(e.target.value) })}
                        className="w-full accent-blue-700"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
                        Cor da borda
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={design.borderColor}
                          onChange={(e) => patchDesign({ borderColor: e.target.value })}
                          className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700"
                        />
                        <input
                          type="text"
                          value={design.borderColor}
                          onChange={(e) => patchDesign({ borderColor: e.target.value })}
                          className="flex-1 min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs font-mono"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
                        Fundo da moldura
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={design.borderBgColor}
                          onChange={(e) => patchDesign({ borderBgColor: e.target.value })}
                          className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700"
                        />
                        <input
                          type="text"
                          value={design.borderBgColor}
                          onChange={(e) => patchDesign({ borderBgColor: e.target.value })}
                          className="flex-1 min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs font-mono"
                        />
                      </div>
                    </div>
                    <label className="sm:col-span-2 flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={design.borderShadow}
                        onChange={(e) => patchDesign({ borderShadow: e.target.checked })}
                        className="rounded accent-blue-700"
                      />
                      Aplicar sombra suave ao cartão do QR Code
                    </label>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* 6. TEXTO / CHAMADA PARA AÇÃO */}
          <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
            {renderAccordionHeader(
              'text',
              '6. Texto e Chamada (CTA)',
              design.labelEnabled && design.labelText
                ? `"${design.labelText}" (${design.labelPosition === 'top' ? 'topo' : 'base'})`
                : 'Texto desativado',
              Type
            )}
            {openSection === 'text' && (
              <div className="px-4 pb-5 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-4">
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={design.labelEnabled}
                    onChange={(e) => patchDesign({ labelEnabled: e.target.checked })}
                    className="rounded accent-blue-700"
                  />
                  Exibir legenda / chamada junto ao QR Code
                </label>

                {design.labelEnabled && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        Texto da legenda (até 48 caracteres)
                      </label>
                      <input
                        type="text"
                        maxLength={48}
                        value={design.labelText}
                        onChange={(e) => patchDesign({ labelText: e.target.value })}
                        placeholder="Ex.: Escaneie para ver o catálogo"
                        className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
                          Posição
                        </label>
                        <select
                          value={design.labelPosition}
                          onChange={(e) =>
                            patchDesign({ labelPosition: e.target.value as 'top' | 'bottom' })
                          }
                          className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs"
                        >
                          <option value="bottom">Abaixo do QR</option>
                          <option value="top">Acima do QR</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
                          Cor do texto
                        </label>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="color"
                            value={design.labelColor}
                            onChange={(e) => patchDesign({ labelColor: e.target.value })}
                            className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700"
                          />
                          <input
                            type="text"
                            value={design.labelColor}
                            onChange={(e) => patchDesign({ labelColor: e.target.value })}
                            className="w-full min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 text-xs font-mono"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 mb-1">
                          <span>Tamanho</span>
                          <span className="tabular-nums">{design.labelFontSize} px</span>
                        </label>
                        <input
                          type="range"
                          min={12}
                          max={28}
                          step={1}
                          value={design.labelFontSize}
                          onChange={(e) => patchDesign({ labelFontSize: Number(e.target.value) })}
                          className="w-full accent-blue-700 mt-2"
                        />
                      </div>
                    </div>

                    <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={design.labelBold}
                        onChange={(e) => patchDesign({ labelBold: e.target.checked })}
                        className="rounded accent-blue-700"
                      />
                      Texto em negrito
                    </label>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* 7. EXPORTAÇÃO E QUALIDADE */}
          <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
            {renderAccordionHeader(
              'export',
              '7. Exportação e Compartilhamento',
              `${design.exportFormat.toUpperCase()} · ${design.exportSize}×${design.exportSize} px`,
              Download
            )}
            {openSection === 'export' && (
              <div className="px-4 pb-5 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
                    Formato do arquivo
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {(['png', 'svg', 'pdf', 'webp'] as QrExportFormat[]).map((fmt) => (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => patchDesign({ exportFormat: fmt })}
                        className={`min-h-[42px] rounded-xl border text-xs font-semibold uppercase transition-colors ${
                          design.exportFormat === fmt
                            ? 'border-blue-700 bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-blue-200'
                            : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        {fmt}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Resolução (pixels)
                    </label>
                    <button
                      type="button"
                      onClick={() => setCustomExportSize((v) => !v)}
                      className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
                    >
                      {customExportSize ? 'Usar tamanhos prontos' : 'Tamanho personalizado'}
                    </button>
                  </div>

                  {!customExportSize ? (
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                      {EXPORT_SIZES.map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => patchDesign({ exportSize: sz })}
                          className={`min-h-[38px] rounded-xl border text-xs font-medium tabular-nums ${
                            design.exportSize === sz
                              ? 'border-blue-700 bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-blue-200'
                              : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {sz}px
                        </button>
                      ))}
                    </div>
                  ) : (
                    <input
                      type="number"
                      min={200}
                      max={4000}
                      step={50}
                      value={design.exportSize}
                      onChange={(e) =>
                        patchDesign({
                          exportSize: Math.max(200, Math.min(4000, Number(e.target.value) || 1000)),
                        })
                      }
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm tabular-nums"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Nome do arquivo ao baixar
                  </label>
                  <input
                    type="text"
                    value={design.exportFileName}
                    onChange={(e) => patchDesign({ exportFileName: e.target.value })}
                    placeholder={sanitizeFileSlug(`${name || qrType}-${storeSlug}`)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handleExport()}
                    disabled={isExporting || !validation.isValid}
                    className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-sm font-medium px-4 py-2.5 transition-colors whitespace-nowrap"
                  >
                    <Download className="w-4 h-4" />
                    {isExporting ? 'Gerando...' : `Baixar ${design.exportFormat.toUpperCase()}`}
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyImage}
                    disabled={!validation.isValid}
                    className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-sm font-medium px-4 py-2.5 transition-colors whitespace-nowrap"
                  >
                    <Copy className="w-4 h-4" />
                    Copiar imagem
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyContent}
                    disabled={!resolved.encodedContent}
                    className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-sm font-medium px-4 py-2.5 transition-colors whitespace-nowrap"
                  >
                    <Link2 className="w-4 h-4" />
                    {qrType === 'pix' ? 'Copiar código PIX' : 'Copiar URL'}
                  </button>
                  <button
                    type="button"
                    onClick={handleShare}
                    disabled={!validation.isValid}
                    className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-sm font-medium px-4 py-2.5 transition-colors whitespace-nowrap"
                  >
                    <Share2 className="w-4 h-4" />
                    Compartilhar
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>

      <QrTestModal
        isOpen={isTestModalOpen}
        onClose={() => setIsTestModalOpen(false)}
        name={name}
        qrType={qrType}
        mode={effectiveMode}
        encodedContent={resolved.encodedContent}
        targetUrl={resolved.targetUrl}
        resourceLabel={resolved.resourceLabel}
        storeName={storeName}
        design={design}
        validation={validation}
        onDownloadPng={() => handleExport('png')}
      />
    </div>
  );
};
