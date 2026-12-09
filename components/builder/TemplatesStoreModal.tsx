import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Eye,
  Layers,
  Monitor,
  ShieldCheck,
  Smartphone,
  Store,
  Tablet,
  X,
} from 'lucide-react';
import type {
  BuilderDeviceMode,
  BuilderTemplateDefinition,
} from '@shared';
import { getTemplateDemoCatalog } from '../../src/builder/templateCatalogs';
import { BUILDER_TEMPLATES } from '../../src/builder/templates';
import { sanitizeStoreLogoUrl } from '../../store';
import type { StoreSettings } from '../../types';
import { BuilderRenderer } from './BuilderRenderer';

interface TemplatesStoreModalProps {
  open: boolean;
  onClose: () => void;
  activeTemplateId: string;
  store: StoreSettings;
  onApplyTemplate: (
    templateId: string,
    publishImmediately: boolean,
    importDemoCatalog?: boolean
  ) => Promise<void>;
}

const TEMPLATE_FILTER_TABS = [
  'Todos',
  'Sushi & Japonesa',
  'Tênis & Sneakers',
  'Suplementos',
  'Roupas & Moda',
  'Autopeças',
  'Pet Shop',
  'Pizzaria',
  'Eletrônicos & Tech',
  'Beleza & Cosméticos',
  'Estilo Shopify',
] as const;

type TemplateFilterTab = (typeof TEMPLATE_FILTER_TABS)[number];

const SHOPIFY_STYLE_TEMPLATE_IDS = new Set([
  'shopify-commerce-pro',
  'fashion-lookbook-d2c',
  'sneaker-drop-pro',
  'autoparts-pro',
  'petshop-care',
  'pizzaria-forno',
]);

/**
 * Miniatura estrutural fiel ao layout e ao nicho de cada template,
 * exibindo hero fotográfico do segmento + produtos de demonstração reais do nicho.
 */
const TemplateStructuralPreview: React.FC<{ template: BuilderTemplateDefinition }> = ({
  template,
}) => {
  const demoCatalog = useMemo(() => getTemplateDemoCatalog(template.id), [template.id]);
  const isShopify = SHOPIFY_STYLE_TEMPLATE_IDS.has(template.id);
  const isDark = template.previewBackground === '#09090B';
  const isSplit = ['modern-studio', 'editorial-luxe', 'vital-promo', 'tech-grid'].includes(
    template.id
  );
  const isCentered = ['minimal-atelier', 'noir-premium'].includes(template.id);
  const isBoldHeader = template.id === 'vital-promo';
  const cols =
    isShopify || ['default-zapstore', 'vital-promo', 'tech-grid'].includes(template.id) ? 4 : 3;

  const previewProducts = demoCatalog.products.slice(0, cols);
  const heroArt = template.previewImageUrl || demoCatalog.products[0]?.imageUrl || '';

  if (template.id === 'kim-sushi-izakaya') {
    const sushiProducts = demoCatalog.products.slice(0, 5);
    return (
      <div
        style={{ backgroundColor: '#0A0A0A', fontFamily: "'Jost', sans-serif" }}
        className="w-full aspect-[16/10] rounded-xl overflow-hidden border border-white/15 flex flex-col select-none shadow-xs"
      >
        {/* Header Izakaya */}
        <div className="h-6 px-3 border-b border-white/10 flex items-center justify-between shrink-0 bg-[#0A0A0A]">
          <span className="text-[7.5px] font-light uppercase tracking-[0.22em] text-[#F2F2F2] truncate">
            {demoCatalog.demoStoreName}
          </span>
          <div className="flex items-center gap-2">
            <span className="w-4 h-0.5 rounded-full bg-white/60" />
            <span className="w-4 h-0.5 rounded-full bg-white/30" />
            <span className="w-9 h-3 rounded-full border border-white/60 bg-black/30" />
          </div>
        </div>

        {/* Hero escuro com platter de sushi à direita */}
        <div className="h-[78px] relative overflow-hidden px-3.5 flex flex-col justify-center shrink-0 bg-[#0A0A0A]">
          {heroArt && (
            <img
              src={heroArt}
              alt={demoCatalog.nicheLabel}
              className="absolute inset-0 w-full h-full object-cover object-right opacity-90"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-[#0A0A0A] via-[#0A0A0A]/80 to-transparent" />
          <div className="relative z-10 max-w-[58%] space-y-1">
            <span className="block text-[9px] font-light uppercase tracking-[0.22em] text-[#F2F2F2]">
              {demoCatalog.demoStoreName}
            </span>
            <span className="block text-[6px] uppercase tracking-[0.18em] text-[#9B9B9B]">
              SABOR AUTÊNTICO JAPONÊS
            </span>
            <span className="inline-block w-12 h-3 rounded-full border border-white/65 bg-black/40 mt-0.5" />
          </div>
        </div>

        {/* Grade 5 colunas #121212 */}
        <div className="p-2 flex-1 flex flex-col gap-1.5 bg-[#0A0A0A]">
          <div className="flex items-center justify-center gap-1">
            <span className="h-2.5 px-2 rounded-full bg-[#F2F2F2] text-[#0A0A0A] text-[5.5px] font-medium flex items-center">
              Sushis
            </span>
            <span className="h-2.5 px-1.5 rounded-full border border-white/25 text-white/60 text-[5.5px] flex items-center">
              Sashimis
            </span>
            <span className="h-2.5 px-1.5 rounded-full border border-white/25 text-white/60 text-[5.5px] flex items-center">
              Combinados
            </span>
          </div>
          <div className="grid grid-cols-5 gap-1 flex-1">
            {sushiProducts.map((prod) => (
              <div
                key={prod.id}
                className="rounded-md border border-white/15 bg-[#121212] p-0.5 flex flex-col gap-0.5 overflow-hidden"
              >
                <div className="flex-1 rounded-[3px] bg-[#0e0e0e] overflow-hidden min-h-[24px]">
                  <img
                    src={prod.imageUrl}
                    alt={prod.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <span className="text-[5px] font-medium text-[#F2F2F2] truncate px-0.5">
                  {prod.name}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (isShopify) {
    return (
      <div
        style={{ backgroundColor: template.previewBackground }}
        className="w-full aspect-[16/10] rounded-xl overflow-hidden border border-slate-200 flex flex-col select-none shadow-xs"
      >
        {/* Faixa superior promocional */}
        <div
          style={{ backgroundColor: template.previewSecondary }}
          className="h-3.5 px-2.5 flex items-center justify-center gap-3 shrink-0"
        >
          <span className="w-12 h-1 rounded-full bg-white/80" />
          <span className="w-10 h-1 rounded-full bg-white/55" />
          <span className="w-12 h-1 rounded-full bg-white/80" />
        </div>

        {/* Cabeçalho Shopify */}
        <div className="h-6 px-3 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
          <div className="flex items-center gap-1.5 min-w-0">
            <span
              style={{ backgroundColor: template.previewAccent }}
              className="w-2.5 h-2.5 rounded-sm shrink-0"
            />
            <span className="text-[8px] font-extrabold tracking-tight text-slate-900 truncate">
              {demoCatalog.demoStoreName}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-5 h-1 rounded-full bg-slate-300" />
            <span className="w-5 h-1 rounded-full bg-slate-300" />
            <span
              style={{ backgroundColor: template.previewAccent }}
              className="w-3 h-3 rounded-full"
            />
          </div>
        </div>

        {/* Hero fotográfico do nicho */}
        <div
          style={{
            background: `linear-gradient(125deg, #0F172A 0%, ${template.previewSecondary} 100%)`,
          }}
          className="h-[74px] relative overflow-hidden px-3.5 flex flex-col justify-center gap-1 shrink-0"
        >
          {heroArt && (
            <img
              src={heroArt}
              alt={demoCatalog.nicheLabel}
              className="absolute inset-0 w-full h-full object-cover object-center opacity-85"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-slate-950/55 to-slate-950/20" />
          <span className="relative z-10 text-[7px] font-bold uppercase tracking-wider text-white/80">
            {demoCatalog.nicheLabel}
          </span>
          <span className="relative z-10 w-3/4 h-2 rounded bg-white/95" />
          <span
            style={{ backgroundColor: template.previewAccent }}
            className="relative z-10 w-14 h-3 rounded mt-0.5 border border-white/25"
          />
        </div>

        {/* Grade Shopify 4 colunas com thumbnails reais do nicho */}
        <div className="p-2 flex-1 flex flex-col gap-1.5 bg-white">
          <div className="grid grid-cols-4 gap-1.5 flex-1">
            {previewProducts.map((prod) => (
              <div
                key={prod.id}
                className="rounded-md border border-slate-200 bg-white p-1 flex flex-col gap-1 overflow-hidden"
              >
                <div className="flex-1 rounded-sm bg-slate-100 relative overflow-hidden min-h-[26px]">
                  <img
                    src={prod.imageUrl}
                    alt={prod.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <span className="text-[6px] font-semibold text-slate-800 truncate leading-tight">
                  {prod.name}
                </span>
                <div
                  style={{ backgroundColor: template.previewAccent }}
                  className="h-2 w-full rounded-[3px]"
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{ backgroundColor: template.previewBackground }}
      className="w-full aspect-[16/10] rounded-xl overflow-hidden border border-slate-200/80 flex flex-col select-none shadow-xs"
    >
      {/* Cabeçalho */}
      <div
        style={{
          backgroundColor: isBoldHeader ? template.previewAccent : template.previewBackground,
          borderBottom: `1px solid ${isDark ? '#27272A' : '#E2E8F0'}`,
        }}
        className="h-6 px-3 flex items-center justify-between shrink-0"
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            style={{ backgroundColor: isBoldHeader ? '#FFFFFF' : template.previewAccent }}
            className="w-2.5 h-2.5 rounded-sm shrink-0"
          />
          <span
            style={{
              color: isBoldHeader ? '#FFFFFF' : isDark ? '#FAFAFA' : '#0F172A',
            }}
            className="text-[8px] font-bold truncate"
          >
            {demoCatalog.demoStoreName}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span
            style={{ backgroundColor: isDark ? '#52525B' : '#CBD5E1' }}
            className="w-5 h-1 rounded-full"
          />
          <span
            style={{ backgroundColor: isBoldHeader ? '#FFFFFF' : template.previewAccent }}
            className="w-6 h-2.5 rounded-full"
          />
        </div>
      </div>

      {/* Hero + Grade de produtos do nicho */}
      <div className="p-2.5 flex-1 flex flex-col gap-2">
        <div
          style={{
            backgroundColor:
              template.id === 'tech-grid' ? '#0B1120' : template.previewSurface,
          }}
          className={`rounded-lg overflow-hidden relative flex ${
            isSplit
              ? 'items-center justify-between gap-2.5 p-2.5'
              : isCentered
                ? 'flex-col items-center text-center py-3 px-3 gap-1'
                : 'flex-col justify-end h-[68px] p-2.5 gap-1'
          }`}
        >
          {!isSplit && heroArt && template.previewImageUrl && (
            <>
              <img
                src={heroArt}
                alt={demoCatalog.nicheLabel}
                className="absolute inset-0 w-full h-full object-cover opacity-80"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-slate-950/80 via-slate-950/45 to-transparent" />
            </>
          )}
          <div className={`relative z-10 space-y-1 ${isSplit ? 'w-3/5' : 'w-full'}`}>
            <span
              style={{
                color:
                  !isSplit && template.previewImageUrl
                    ? '#E2E8F0'
                    : isDark || template.id === 'tech-grid'
                      ? '#CBD5E1'
                      : template.previewAccent,
              }}
              className="block text-[7px] font-bold uppercase tracking-wider"
            >
              {demoCatalog.nicheLabel}
            </span>
            <div
              style={{
                backgroundColor:
                  (!isSplit && template.previewImageUrl) ||
                  isDark ||
                  template.id === 'tech-grid'
                    ? '#FAFAFA'
                    : '#0F172A',
              }}
              className={`h-2 w-4/5 rounded ${isCentered ? 'mx-auto' : ''}`}
            />
            <div
              style={{ backgroundColor: template.previewAccent }}
              className={`h-3 w-12 rounded-md mt-1 ${isCentered ? 'mx-auto' : ''}`}
            />
          </div>
          {isSplit && heroArt && (
            <div className="relative z-10 w-2/5 h-14 rounded-md overflow-hidden border border-slate-200/40 shrink-0 bg-white">
              <img
                src={heroArt}
                alt={demoCatalog.nicheLabel}
                className="w-full h-full object-cover"
              />
            </div>
          )}
        </div>

        {/* Grade de produtos do nicho */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
            gap: '6px',
          }}
          className="flex-1"
        >
          {previewProducts.map((prod) => (
            <div
              key={prod.id}
              style={{
                backgroundColor: template.previewSurface,
                borderColor: isDark ? '#27272A' : '#E2E8F0',
              }}
              className="rounded-md border p-1 flex flex-col gap-1 overflow-hidden"
            >
              <div
                style={{ backgroundColor: isDark ? '#27272A' : '#E2E8F0' }}
                className="flex-1 rounded-sm min-h-[26px] overflow-hidden"
              >
                <img
                  src={prod.imageUrl}
                  alt={prod.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <span
                style={{ color: isDark ? '#E4E4E7' : '#334155' }}
                className="text-[6px] font-semibold truncate leading-tight"
              >
                {prod.name}
              </span>
              <div
                style={{ backgroundColor: template.previewAccent }}
                className="h-1.5 w-1/2 rounded"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const TemplatesStoreModal: React.FC<TemplatesStoreModalProps> = ({
  open,
  onClose,
  activeTemplateId,
  store,
  onApplyTemplate,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<TemplateFilterTab>('Todos');
  const [demoTemplate, setDemoTemplate] = useState<BuilderTemplateDefinition | null>(null);
  const [demoDevice, setDemoDevice] = useState<BuilderDeviceMode>('desktop');
  const [previewDataMode, setPreviewDataMode] = useState<'demo' | 'store'>('demo');
  const [confirmTemplate, setConfirmTemplate] = useState<BuilderTemplateDefinition | null>(null);
  const [importDemoCatalog, setImportDemoCatalog] = useState(false);
  const [isApplying, setIsApplying] = useState(false);

  const orderedTemplates = useMemo(() => {
    const list =
      selectedCategory === 'Todos'
        ? [...BUILDER_TEMPLATES]
        : BUILDER_TEMPLATES.filter((t) => {
            const needle = selectedCategory.toLowerCase();
            return (
              t.category.toLowerCase() === needle ||
              (t.niche || '').toLowerCase().includes(needle) ||
              t.tags.some((tag) => tag.toLowerCase().includes(needle))
            );
          });

    return list.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
  }, [selectedCategory]);

  const demoCatalog = useMemo(
    () => (demoTemplate ? getTemplateDemoCatalog(demoTemplate.id) : null),
    [demoTemplate]
  );

  const confirmCatalog = useMemo(
    () => (confirmTemplate ? getTemplateDemoCatalog(confirmTemplate.id) : null),
    [confirmTemplate]
  );

  const demoStoreOverride = useMemo<StoreSettings>(() => {
    const cleanStoreLogo = sanitizeStoreLogoUrl(store.logoUrl);
    if (!demoTemplate || !demoCatalog || previewDataMode === 'store') {
      return {
        ...store,
        logoUrl: cleanStoreLogo,
      };
    }
    const cleanSlug = demoTemplate.id.replace(/[^a-z0-9]/gi, '').toLowerCase();
    return {
      ...store,
      name: demoCatalog.demoStoreName,
      description: demoCatalog.demoTagline,
      segment: demoCatalog.nicheLabel,
      subdomain: demoTemplate.id,
      logoUrl: '',
      coverImageUrl: '',
      contactEmail: `contato@${cleanSlug}.com.br`,
      primaryColor: demoTemplate.previewAccent,
      banners: demoCatalog.banners.length > 0 ? demoCatalog.banners : [],
    };
  }, [demoTemplate, demoCatalog, previewDataMode, store]);

  const demoDocument = useMemo(() => {
    if (!demoTemplate) return null;
    const isDemo = previewDataMode === 'demo' && Boolean(demoCatalog);
    const cleanStoreLogo = sanitizeStoreLogoUrl(store.logoUrl);
    return demoTemplate.createDocument({
      storeName: isDemo && demoCatalog ? demoCatalog.demoStoreName : store.name,
      logoUrl: isDemo ? null : cleanStoreLogo || null,
      tagline: isDemo && demoCatalog ? demoCatalog.demoTagline : store.description,
    });
  }, [demoTemplate, demoCatalog, previewDataMode, store.name, store.logoUrl, store.description]);

  if (!open) return null;

  const openConfirmModal = (tpl: BuilderTemplateDefinition) => {
    setImportDemoCatalog(false);
    setConfirmTemplate(tpl);
  };

  const handleConfirmApply = async (publishImmediately: boolean) => {
    if (!confirmTemplate) return;
    setIsApplying(true);
    try {
      await onApplyTemplate(confirmTemplate.id, publishImmediately, importDemoCatalog);
      setConfirmTemplate(null);
      setDemoTemplate(null);
      onClose();
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[130] bg-slate-950/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 lg:p-6">
      <div className="bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-2xl w-full max-w-6xl h-[94dvh] sm:h-auto sm:max-h-[92vh] flex flex-col overflow-hidden">
        {/* Cabeçalho da Loja de Templates */}
        <header className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs font-semibold text-blue-700 truncate">
              Loja de Templates · {BUILDER_TEMPLATES.length} modelos multi-nicho
            </p>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 mt-0.5 leading-snug">
              Escolha o modelo ideal para o seu segmento
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar Loja de Templates"
            className="w-10 h-10 sm:w-9 sm:h-9 rounded-xl border border-slate-200 hover:bg-slate-50 flex items-center justify-center text-slate-600 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Filtros por nicho */}
        <div className="px-4 sm:px-6 py-2.5 sm:py-3 bg-slate-50 border-b border-slate-200 flex items-center gap-2 overflow-x-auto scrollbar-hide shrink-0">
          {TEMPLATE_FILTER_TABS.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`min-h-[38px] sm:min-h-[32px] px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                selectedCategory === cat
                  ? 'bg-blue-700 text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:border-slate-300'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Grade de templates */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {orderedTemplates.map((tpl) => {
              const isCurrent = tpl.id === activeTemplateId;
              return (
                <article
                  key={tpl.id}
                  className={`rounded-2xl border p-4 flex flex-col justify-between gap-4 transition-all ${
                    isCurrent
                      ? 'border-blue-600 ring-2 ring-blue-100 bg-blue-50/20'
                      : tpl.featured
                        ? 'border-blue-200 bg-white shadow-sm hover:border-blue-400 hover:shadow-md'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-md'
                  }`}
                >
                  <div className="space-y-3">
                    <TemplateStructuralPreview template={tpl} />

                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-slate-900">{tpl.name}</h3>
                        {isCurrent && (
                          <span className="text-[11px] font-bold text-blue-700 inline-flex items-center gap-0.5 shrink-0">
                            <Check className="w-3.5 h-3.5" /> Em uso
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] font-medium text-slate-500 mt-0.5">
                        {[
                          tpl.niche || tpl.category,
                          tpl.featured ? 'Destaque' : tpl.isDefaultTemplate ? 'Original' : null,
                          `v${tpl.version}`,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed">{tpl.shortDescription}</p>

                    <ul className="space-y-1">
                      {tpl.highlights.slice(0, 3).map((hl, idx) => (
                        <li
                          key={idx}
                          className="text-[11px] text-slate-500 flex items-start gap-1.5"
                        >
                          <Check className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                          <span>{hl}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => {
                        setDemoTemplate(tpl);
                        setDemoDevice(
                          typeof window !== 'undefined' && window.innerWidth < 640
                            ? 'mobile'
                            : 'desktop'
                        );
                        setPreviewDataMode('demo');
                      }}
                      className="min-h-[42px] sm:h-9 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Visualizar
                    </button>
                    <button
                      type="button"
                      onClick={() => openConfirmModal(tpl)}
                      className="min-h-[42px] sm:h-9 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
                    >
                      Aplicar
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>

      {/* Modal de Prévia Completa (Demonstração com Catálogo do Nicho ou Meus Produtos) */}
      {demoTemplate && demoDocument && (
        <div className="fixed inset-0 z-[140] bg-slate-950/90 flex flex-col">
          <header className="min-h-14 py-2 bg-slate-900 border-b border-slate-800 px-4 flex flex-wrap items-center justify-between gap-3 text-white shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-400 shrink-0">
                Prévia
              </span>
              <span className="text-sm font-bold truncate">{demoTemplate.name}</span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {/* Alternador: Catálogo do Nicho vs Meus Produtos */}
              <div className="flex items-center gap-1 bg-slate-800 p-1 rounded-lg">
                <button
                  type="button"
                  onClick={() => setPreviewDataMode('demo')}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                    previewDataMode === 'demo'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  Catálogo do Nicho
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDataMode('store')}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                    previewDataMode === 'store'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Store className="w-3.5 h-3.5" />
                  Meus Produtos
                </button>
              </div>

              {/* Alternador de dispositivo */}
              <div className="flex items-center gap-1 bg-slate-800 p-1 rounded-lg">
                {(
                  [
                    { id: 'desktop', icon: Monitor, label: 'Desktop' },
                    { id: 'tablet', icon: Tablet, label: 'Tablet' },
                    { id: 'mobile', icon: Smartphone, label: 'Celular' },
                  ] as const
                ).map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setDemoDevice(d.id)}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 ${
                      demoDevice === d.id
                        ? 'bg-white text-slate-900'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <d.icon className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{d.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => openConfirmModal(demoTemplate)}
                className="h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-bold"
              >
                Aplicar este template
              </button>
              <button
                type="button"
                onClick={() => setDemoTemplate(null)}
                className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </header>

          <div className="flex-1 overflow-auto p-2 sm:p-6 flex justify-center bg-slate-950">
            <div
              style={{
                width:
                  demoDevice === 'mobile'
                    ? '390px'
                    : demoDevice === 'tablet'
                      ? '768px'
                      : '100%',
                maxWidth: demoDevice === 'desktop' ? '1380px' : '100%',
              }}
              className="bg-white rounded-xl sm:rounded-2xl shadow-2xl overflow-y-auto overflow-x-hidden transition-all duration-300"
            >
              <BuilderRenderer
                document={demoDocument}
                storeOverride={demoStoreOverride}
                productsOverride={
                  previewDataMode === 'demo' && demoCatalog ? demoCatalog.products : undefined
                }
                categoriesOverride={
                  previewDataMode === 'demo' && demoCatalog ? demoCatalog.categories : undefined
                }
                reviewsOverride={
                  previewDataMode === 'demo' && demoCatalog ? demoCatalog.reviews : undefined
                }
                mode="preview"
                device={demoDevice}
              />
            </div>
          </div>
        </div>
      )}

      {/* Modal de Confirmação ao Aplicar Template */}
      {confirmTemplate && (
        <div className="fixed inset-0 z-[150] bg-slate-950/75 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md max-h-[92dvh] overflow-y-auto p-5 sm:p-6 pb-safe space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Aplicar “{confirmTemplate.name}”?
                </h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  O layout visual da loja será atualizado com a estrutura, paleta e tipografia
                  deste modelo.
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 space-y-1.5 text-xs text-blue-950">
              <p className="font-bold flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-blue-700" />
                Seus dados comerciais ficam preservados por padrão
              </p>
              <p className="text-[11px] text-blue-900 leading-relaxed">
                Pedidos, clientes, cupons e configurações da loja permanecem intactos, e salvamos
                automaticamente um backup do seu layout atual no Histórico de Versões.
              </p>
            </div>

            {/* Opção para importar o catálogo de exemplo do nicho */}
            {confirmCatalog && (
              <label className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-200 hover:border-blue-300 bg-slate-50/70 cursor-pointer transition-colors">
                <input
                  type="checkbox"
                  checked={importDemoCatalog}
                  onChange={(e) => setImportDemoCatalog(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                />
                <span className="space-y-0.5">
                  <span className="block text-xs font-bold text-slate-900">
                    Importar também o catálogo de exemplo ({confirmCatalog.nicheLabel})
                  </span>
                  <span className="block text-[11px] text-slate-600 leading-relaxed">
                    Substitui suas categorias, produtos e banners atuais pelos{' '}
                    {confirmCatalog.products.length} produtos com variações e{' '}
                    {confirmCatalog.categories.length} categorias prontas deste nicho.
                  </span>
                </span>
              </label>
            )}

            <div className="flex flex-col gap-2 pt-2">
              <button
                type="button"
                disabled={isApplying}
                onClick={() => void handleConfirmApply(false)}
                className="w-full h-10 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold disabled:opacity-50"
              >
                {isApplying ? 'Aplicando...' : 'Aplicar no rascunho (editar antes de publicar)'}
              </button>
              <button
                type="button"
                disabled={isApplying}
                onClick={() => void handleConfirmApply(true)}
                className="w-full h-10 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-900 text-xs font-bold disabled:opacity-50"
              >
                Aplicar e publicar imediatamente
              </button>
              <button
                type="button"
                disabled={isApplying}
                onClick={() => setConfirmTemplate(null)}
                className="w-full h-9 rounded-xl text-slate-500 hover:text-slate-900 text-xs font-semibold"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
