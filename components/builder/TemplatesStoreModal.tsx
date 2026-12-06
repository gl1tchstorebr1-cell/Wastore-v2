import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Eye,
  Monitor,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Tablet,
  X,
} from 'lucide-react';
import type {
  BuilderDeviceMode,
  BuilderTemplateDefinition,
} from '@shared';
import { BUILDER_TEMPLATES } from '../../src/builder/templates';
import type { StoreSettings } from '../../types';
import { BuilderRenderer } from './BuilderRenderer';

interface TemplatesStoreModalProps {
  open: boolean;
  onClose: () => void;
  activeTemplateId: string;
  store: StoreSettings;
  onApplyTemplate: (templateId: string, publishImmediately: boolean) => Promise<void>;
}

const TEMPLATE_FILTER_TABS = [
  'Todos',
  'Estilo Shopify',
  'Comercial',
  'Moda & Vestuário',
  'Tecnológico',
  'Moderno',
  'Minimalista',
  'Elegante',
  'Premium',
  'Promocional',
] as const;

type TemplateFilterTab = (typeof TEMPLATE_FILTER_TABS)[number];

/**
 * Miniatura estrutural fiel ao layout real de cada template (incluindo estilo Shopify).
 */
const TemplateStructuralPreview: React.FC<{ template: BuilderTemplateDefinition }> = ({
  template,
}) => {
  const isShopify =
    template.id === 'shopify-commerce-pro' || template.id === 'fashion-lookbook-d2c';
  const isDark = template.previewBackground === '#09090B';
  const isSplit = ['modern-studio', 'editorial-luxe', 'vital-promo', 'tech-grid'].includes(
    template.id
  );
  const isCentered = ['minimal-atelier', 'noir-premium'].includes(template.id);
  const isBoldHeader = template.id === 'vital-promo';
  const cols = ['default-zapstore', 'vital-promo', 'tech-grid', 'shopify-commerce-pro', 'fashion-lookbook-d2c'].includes(
    template.id
  )
    ? 4
    : 3;

  if (isShopify) {
    return (
      <div
        style={{ backgroundColor: template.previewBackground }}
        className="w-full aspect-[16/10] rounded-xl overflow-hidden border border-slate-200 flex flex-col select-none"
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

        {/* Cabeçalho Shopify (logo + links + busca + sacola) */}
        <div className="h-6 px-3 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
          <div className="flex items-center gap-1.5">
            <span
              style={{ backgroundColor: template.previewAccent }}
              className="w-2.5 h-2.5 rounded-sm"
            />
            <span className="w-10 h-1.5 rounded-full bg-slate-900" />
          </div>
          <div className="flex items-center gap-2">
            <span className="w-6 h-1 rounded-full bg-slate-300" />
            <span className="w-7 h-1 rounded-full bg-slate-300" />
            <span className="w-6 h-1 rounded-full bg-slate-300" />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-10 h-3 rounded-full bg-slate-100 border border-slate-200" />
            <span
              style={{ backgroundColor: template.previewAccent }}
              className="w-3 h-3 rounded-full"
            />
          </div>
        </div>

        {/* Hero Full-Width de Alto Impacto */}
        <div
          style={{
            background: `linear-gradient(125deg, #0F172A 0%, ${template.previewSecondary} 100%)`,
          }}
          className="h-16 px-4 flex flex-col justify-center gap-1.5 shrink-0"
        >
          <span className="w-2/3 h-2.5 rounded bg-white/95" />
          <span className="w-2/5 h-1.5 rounded bg-white/60" />
          <span
            style={{ backgroundColor: template.previewAccent }}
            className="w-14 h-3.5 rounded-full mt-0.5 border border-white/25"
          />
        </div>

        {/* Bolinhas de categorias + Grade Shopify 4 colunas com swatches e botão COMPRAR */}
        <div className="p-2.5 flex-1 flex flex-col gap-2 bg-white">
          <div className="flex items-center justify-center gap-2">
            {[0, 1, 2, 3, 4].map((b) => (
              <div key={b} className="flex flex-col items-center gap-0.5">
                <span className="w-4 h-4 rounded-full bg-slate-200 border border-slate-300" />
                <span className="w-4 h-0.5 rounded bg-slate-300" />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-4 gap-1.5 flex-1">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="rounded-md border border-slate-200 bg-white p-1 flex flex-col gap-1"
              >
                <div className="flex-1 rounded-sm bg-slate-100 relative min-h-[20px]">
                  <span className="absolute top-0.5 left-0.5 px-1 py-0.5 rounded-[2px] bg-slate-900 text-[5px] text-white font-bold">
                    20%
                  </span>
                </div>
                <span className="h-1 w-3/4 rounded bg-slate-700" />
                <div className="flex items-center gap-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-900" />
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-200 border border-slate-300" />
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
                </div>
                <div
                  style={{ backgroundColor: template.previewAccent }}
                  className="h-2.5 w-full rounded-sm"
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
      className="w-full aspect-[16/10] rounded-xl overflow-hidden border border-slate-200/80 flex flex-col select-none"
    >
      {/* Barra superior / Cabeçalho */}
      <div
        style={{
          backgroundColor: isBoldHeader ? template.previewAccent : template.previewBackground,
          borderBottom: `1px solid ${isDark ? '#27272A' : '#E2E8F0'}`,
        }}
        className="h-7 px-3 flex items-center justify-between shrink-0"
      >
        <div className="flex items-center gap-1.5">
          <span
            style={{ backgroundColor: isBoldHeader ? '#FFFFFF' : template.previewAccent }}
            className="w-2.5 h-2.5 rounded-sm"
          />
          <span
            style={{
              backgroundColor: isBoldHeader
                ? 'rgba(255,255,255,0.85)'
                : isDark
                  ? '#FAFAFA'
                  : '#0F172A',
            }}
            className="w-12 h-1.5 rounded-full"
          />
        </div>
        <div className="flex items-center gap-1.5">
          <span
            style={{ backgroundColor: isDark ? '#52525B' : '#CBD5E1' }}
            className="w-6 h-1 rounded-full"
          />
          <span
            style={{ backgroundColor: isDark ? '#52525B' : '#CBD5E1' }}
            className="w-6 h-1 rounded-full"
          />
          <span
            style={{ backgroundColor: isBoldHeader ? '#FFFFFF' : template.previewAccent }}
            className="w-8 h-3 rounded-full"
          />
        </div>
      </div>

      {/* Hero estrutural */}
      <div className="p-3 flex-1 flex flex-col gap-2.5">
        <div
          style={{
            backgroundColor:
              template.id === 'tech-grid' ? '#0B1120' : template.previewSurface,
          }}
          className={`rounded-lg p-3 flex ${
            isSplit
              ? 'items-center justify-between gap-3'
              : isCentered
                ? 'flex-col items-center text-center py-4 gap-1.5'
                : 'flex-col justify-end h-20 gap-1.5'
          }`}
        >
          <div className={`space-y-1.5 ${isSplit ? 'w-1/2' : 'w-full'}`}>
            <div
              style={{ backgroundColor: template.previewAccent }}
              className={`h-1 w-10 rounded-full ${isCentered ? 'mx-auto' : ''}`}
            />
            <div
              style={{
                backgroundColor:
                  isDark || template.id === 'tech-grid' ? '#FAFAFA' : '#0F172A',
              }}
              className={`h-2.5 w-4/5 rounded ${isCentered ? 'mx-auto' : ''}`}
            />
            <div
              style={{
                backgroundColor:
                  isDark || template.id === 'tech-grid' ? '#71717A' : '#94A3B8',
              }}
              className={`h-1.5 w-3/5 rounded ${isCentered ? 'mx-auto' : ''}`}
            />
            <div
              style={{ backgroundColor: template.previewAccent }}
              className={`h-3.5 w-14 rounded-md mt-1 ${isCentered ? 'mx-auto' : ''}`}
            />
          </div>
          {isSplit && (
            <div
              style={{
                backgroundColor: `${template.previewAccent}22`,
                borderColor: `${template.previewAccent}44`,
              }}
              className="w-2/5 h-16 rounded-md border flex items-center justify-center"
            >
              <Sparkles style={{ color: template.previewAccent }} className="w-5 h-5 opacity-70" />
            </div>
          )}
        </div>

        {/* Grade de produtos */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
            gap: '6px',
          }}
          className="flex-1"
        >
          {Array.from({ length: cols }).map((_, idx) => (
            <div
              key={idx}
              style={{
                backgroundColor: template.previewSurface,
                borderColor: isDark ? '#27272A' : '#E2E8F0',
              }}
              className="rounded-md border p-1.5 flex flex-col gap-1"
            >
              <div
                style={{ backgroundColor: isDark ? '#27272A' : '#E2E8F0' }}
                className="flex-1 rounded-sm min-h-[26px]"
              />
              <div
                style={{ backgroundColor: isDark ? '#A1A1AA' : '#64748B' }}
                className="h-1 w-3/4 rounded"
              />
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
  const [confirmTemplate, setConfirmTemplate] = useState<BuilderTemplateDefinition | null>(null);
  const [isApplying, setIsApplying] = useState(false);

  const orderedTemplates = useMemo(() => {
    const list =
      selectedCategory === 'Todos'
        ? [...BUILDER_TEMPLATES]
        : BUILDER_TEMPLATES.filter(
            (t) =>
              t.category === selectedCategory ||
              t.tags.some((tag) => tag.toLowerCase() === selectedCategory.toLowerCase()) ||
              (t.niche || '').toLowerCase().includes(selectedCategory.toLowerCase())
          );

    // Exibe modelos em destaque (Estilo Shopify) primeiro para facilitar descoberta
    return list.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
  }, [selectedCategory]);

  const demoDocument = useMemo(() => {
    if (!demoTemplate) return null;
    return demoTemplate.createDocument({
      storeName: store.name,
      logoUrl: store.logoUrl,
      tagline: store.description,
    });
  }, [demoTemplate, store.name, store.logoUrl, store.description]);

  if (!open) return null;

  const handleConfirmApply = async (publishImmediately: boolean) => {
    if (!confirmTemplate) return;
    setIsApplying(true);
    try {
      await onApplyTemplate(confirmTemplate.id, publishImmediately);
      setConfirmTemplate(null);
      setDemoTemplate(null);
      onClose();
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[130] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-6xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Cabeçalho da Loja de Templates */}
        <header className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div>
            <p className="text-xs font-semibold text-emerald-700">
              Loja de Templates · {BUILDER_TEMPLATES.length} modelos multi-nicho completos
            </p>
            <h2 className="text-lg font-bold text-slate-900 mt-0.5">
              Escolha o modelo visual ideal para sua loja
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl border border-slate-200 hover:bg-slate-50 flex items-center justify-center text-slate-600"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Filtros de categoria / nicho */}
        <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 flex items-center gap-2 overflow-x-auto scrollbar-hide shrink-0">
          {TEMPLATE_FILTER_TABS.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                selectedCategory === cat
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Grade de templates */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {orderedTemplates.map((tpl) => {
              const isCurrent = tpl.id === activeTemplateId;
              return (
                <article
                  key={tpl.id}
                  className={`rounded-2xl border p-4 flex flex-col justify-between gap-4 transition-all ${
                    isCurrent
                      ? 'border-blue-600 ring-2 ring-blue-100 bg-blue-50/20'
                      : tpl.featured
                        ? 'border-emerald-300 bg-white shadow-sm hover:border-emerald-500 hover:shadow-md'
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
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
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
                        setDemoDevice('desktop');
                      }}
                      className="h-9 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Visualizar
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmTemplate(tpl)}
                      style={
                        tpl.featured
                          ? { backgroundColor: tpl.previewAccent }
                          : undefined
                      }
                      className={`h-9 rounded-xl text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 ${
                        tpl.featured ? 'hover:opacity-90' : 'bg-blue-700 hover:bg-blue-800'
                      }`}
                    >
                      Aplicar template
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>

      {/* Modal de Prévia Completa (Demonstração ao vivo com os produtos reais da loja) */}
      {demoTemplate && demoDocument && (
        <div className="fixed inset-0 z-[140] bg-slate-950/90 flex flex-col">
          <header className="h-14 bg-slate-900 border-b border-slate-800 px-4 flex items-center justify-between gap-3 text-white shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                Prévia
              </span>
              <span className="text-sm font-bold truncate">{demoTemplate.name}</span>
              <span className="hidden md:inline text-xs text-slate-400">
                Visualizando com os dados reais da sua loja
              </span>
            </div>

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

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmTemplate(demoTemplate)}
                className="h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-xs font-bold"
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

          <div className="flex-1 overflow-auto p-4 sm:p-6 flex justify-center bg-slate-950">
            <div
              style={{
                width:
                  demoDevice === 'mobile'
                    ? '390px'
                    : demoDevice === 'tablet'
                      ? '768px'
                      : '100%',
                maxWidth: '1380px',
              }}
              className="bg-white rounded-2xl shadow-2xl overflow-y-auto overflow-x-hidden transition-all duration-300"
            >
              <BuilderRenderer
                document={demoDocument}
                storeOverride={store}
                mode="preview"
                device={demoDevice}
              />
            </div>
          </div>
        </div>
      )}

      {/* Modal de Confirmação ao Aplicar Template */}
      {confirmTemplate && (
        <div className="fixed inset-0 z-[150] bg-slate-950/75 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Aplicar “{confirmTemplate.name}”?
                </h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  O layout visual atual da loja será substituído pela estrutura, paleta e tipografia
                  deste novo modelo.
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1.5 text-xs text-emerald-900">
              <p className="font-bold flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                Seus dados comerciais ficam 100% preservados
              </p>
              <p className="text-[11px] text-emerald-800 leading-relaxed">
                Produtos, variações, categorias, pedidos, clientes, cupons, avaliações e
                configurações da loja não serão alterados. Também salvamos automaticamente um backup
                do seu layout atual no Histórico de Versões.
              </p>
            </div>

            <div className="flex flex-col gap-2 pt-2">
              <button
                type="button"
                disabled={isApplying}
                onClick={() => void handleConfirmApply(false)}
                className="w-full h-10 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold disabled:opacity-50"
              >
                {isApplying ? 'Aplicando...' : 'Aplicar no rascunho (editar antes de publicar)'}
              </button>
              <button
                type="button"
                disabled={isApplying}
                onClick={() => void handleConfirmApply(true)}
                className="w-full h-10 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-bold disabled:opacity-50"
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
