import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Eye,
  Moon,
  Package,
  Search,
  ShoppingBag,
  Sparkles,
  Sun,
  TrendingUp,
} from 'lucide-react';
import {
  getTopCoPurchasedPairs,
  getUpsellRecommendations,
  resolveUpsellSettings,
} from '@rules';
import { useAppContext } from '../store';
import { CartItem, UpsellSettings } from '../types';
import { Button, Field, Input, PageHeader } from '../components/admin/AdminUI';
import { UpsellShelf, UpsellShelfTheme } from '../components/storefront/UpsellShelf';

const DISCOUNT_PRESETS = [0, 5, 10, 15, 20];

function formatMoney(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

interface ToggleRowProps {
  label: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
}

const ToggleRow: React.FC<ToggleRowProps> = ({
  label,
  description,
  checked,
  disabled = false,
  onChange,
}) => (
  <div className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
    <div className="min-w-0">
      <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">{label}</p>
      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{description}</p>
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 disabled:opacity-40 disabled:cursor-not-allowed ${
        checked ? 'bg-blue-700' : 'bg-gray-200 dark:bg-gray-700'
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  </div>
);

export const AdminUpsell: React.FC = () => {
  const { settings, products, orders, saveSettings, saveProduct } = useAppContext();

  const [draft, setDraft] = useState<UpsellSettings>(() =>
    resolveUpsellSettings(settings.upsell)
  );
  const [productSearch, setProductSearch] = useState('');
  const [previewDark, setPreviewDark] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [previewClicks, setPreviewClicks] = useState(0);

  useEffect(() => {
    setDraft(resolveUpsellSettings(settings.upsell));
  }, [settings.upsell]);

  const activeProducts = useMemo(
    () => products.filter((p) => p.active && p.inStock !== false),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const term = productSearch.trim().toLowerCase();
    if (!term) return activeProducts;
    return activeProducts.filter(
      (p) =>
        p.name.toLowerCase().includes(term) ||
        (p.category || '').toLowerCase().includes(term)
    );
  }, [activeProducts, productSearch]);

  const isFeaturedProduct = (productId: string, productFlag?: boolean): boolean =>
    draft.featuredProductIds.includes(productId) || Boolean(productFlag);

  const featuredCount = useMemo(
    () => activeProducts.filter((p) => isFeaturedProduct(p.id, p.isUpsellFeatured)).length,
    [activeProducts, draft.featuredProductIds]
  );

  const toggleFeaturedProduct = (productId: string) => {
    const product = products.find((p) => p.id === productId);
    const currentlyPrioritized = isFeaturedProduct(productId, product?.isUpsellFeatured);

    if (currentlyPrioritized) {
      setDraft((prev) => ({
        ...prev,
        featuredProductIds: prev.featuredProductIds.filter((id) => id !== productId),
      }));
      if (product?.isUpsellFeatured) {
        void saveProduct({ ...product, isUpsellFeatured: false });
      }
      return;
    }

    setDraft((prev) => ({
      ...prev,
      featuredProductIds: prev.featuredProductIds.includes(productId)
        ? prev.featuredProductIds
        : [...prev.featuredProductIds, productId],
    }));
  };

  // Sample cart anchored on first active product so preview shows real complementary recs
  const previewSampleCart = useMemo<CartItem[]>(() => {
    const anchor = activeProducts[0];
    if (!anchor) return [];
    const basePrice =
      anchor.promotionPrice && anchor.promotionPrice > 0 && anchor.promotionPrice < anchor.price
        ? anchor.promotionPrice
        : anchor.price;
    return [
      {
        ...anchor,
        quantity: 1,
        chosenModifiers: [],
        observations: '',
        finalPrice: basePrice,
      },
    ];
  }, [activeProducts]);

  const previewRecommendations = useMemo(
    () =>
      getUpsellRecommendations({
        products: activeProducts,
        cartItems: previewSampleCart,
        orders,
        settings: draft,
      }),
    [activeProducts, previewSampleCart, orders, draft]
  );

  const coPurchasePairs = useMemo(() => getTopCoPurchasedPairs(orders, 6), [orders]);

  const previewTheme = useMemo<UpsellShelfTheme>(() => {
    const primary = settings.primaryColor || '#1D4ED8';
    if (previewDark) {
      return {
        background: '#0F1115',
        surface: '#171A21',
        border: 'rgba(255,255,255,0.12)',
        primary,
        textPrimary: '#F8FAFC',
        textSecondary: '#94A3B8',
        buttonText: '#FFFFFF',
        headingFont: 'inherit',
        bodyFont: 'inherit',
        buttonFont: 'inherit',
        buttonRadius: '10px',
        cardRadius: 12,
        isDark: true,
      };
    }
    return {
      background: '#F8FAFC',
      surface: '#FFFFFF',
      border: '#E5E7EB',
      primary,
      textPrimary: '#111827',
      textSecondary: '#6B7280',
      buttonText: '#FFFFFF',
      headingFont: 'inherit',
      bodyFont: 'inherit',
      buttonFont: 'inherit',
      buttonRadius: '10px',
      cardRadius: 12,
      isDark: false,
    };
  }, [previewDark, settings.primaryColor]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveSettings({
        ...settings,
        upsell: resolveUpsellSettings(draft),
      });
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2200);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <PageHeader
        title="Upsell Inteligente"
        description="Aumente o ticket médio sugerindo acompanhamentos e ofertas de 1 clique na sacola, no checkout e na página do produto."
        icon={<TrendingUp className="w-5 h-5" />}
        actions={
          <Button type="button" onClick={() => void handleSave()} disabled={saving}>
            {savedNotice ? (
              <>
                <Check className="w-4 h-4" />
                <span>Alterações salvas</span>
              </>
            ) : saving ? (
              <span>Salvando...</span>
            ) : (
              <span>Salvar configurações</span>
            )}
          </Button>
        }
      />

      {/* Quick status strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5" aria-label="Resumo do Upsell">
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200/80 dark:border-gray-800 p-4">
          <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Status</p>
          <p
            className={`mt-1.5 text-lg font-bold ${
              draft.enabled
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-gray-500 dark:text-gray-400'
            }`}
          >
            {draft.enabled ? 'Ativo na vitrine' : 'Pausado'}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 tabular-nums">
            {[draft.showInCart, draft.showInCheckout, draft.showOnProductPage].filter(Boolean).length}{' '}
            de 3 posições ativas
          </p>
        </div>

        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200/80 dark:border-gray-800 p-4">
          <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Desconto exclusivo</p>
          <p className="mt-1.5 text-lg font-bold text-gray-900 dark:text-gray-100 tabular-nums">
            {draft.discountPercent > 0 ? `${draft.discountPercent}% OFF` : 'Preço normal'}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
            Aplicado ao clicar em + Levar
          </p>
        </div>

        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200/80 dark:border-gray-800 p-4">
          <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Curadoria manual</p>
          <p className="mt-1.5 text-lg font-bold text-gray-900 dark:text-gray-100 tabular-nums">
            {featuredCount} {featuredCount === 1 ? 'item' : 'itens'}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
            Priorizados nas recomendações
          </p>
        </div>

        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200/80 dark:border-gray-800 p-4">
          <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Pares reais</p>
          <p className="mt-1.5 text-lg font-bold text-gray-900 dark:text-gray-100 tabular-nums">
            {coPurchasePairs.length}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
            Aprendidos dos seus pedidos
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left column: Controls + Product Curation */}
        <div className="lg:col-span-7 space-y-6">
          {/* Master & Placements */}
          <section className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200/80 dark:border-gray-800 p-5 space-y-4">
            <div className="divide-y divide-gray-100 dark:divide-gray-800">
              <ToggleRow
                label="Ativar Upsell na vitrine"
                description="Exibe recomendações inteligentes baseadas no carrinho e no histórico real de compras juntas."
                checked={draft.enabled}
                onChange={(next) => setDraft((prev) => ({ ...prev, enabled: next }))}
              />
              <ToggleRow
                label="Exibir na Sacola lateral"
                description="Sugestão rápida com botão '+ Levar' enquanto o cliente revisa os itens."
                checked={draft.showInCart}
                disabled={!draft.enabled}
                onChange={(next) => setDraft((prev) => ({ ...prev, showInCart: next }))}
              />
              <ToggleRow
                label="Exibir no Checkout"
                description="Última oportunidade de adicionar bebidas, sobremesas ou complementos antes de fechar."
                checked={draft.showInCheckout}
                disabled={!draft.enabled}
                onChange={(next) => setDraft((prev) => ({ ...prev, showInCheckout: next }))}
              />
              <ToggleRow
                label="Exibir na Página do Produto"
                description="Prateleira 'Combine com este item' logo abaixo dos detalhes do produto."
                checked={draft.showOnProductPage}
                disabled={!draft.enabled}
                onChange={(next) => setDraft((prev) => ({ ...prev, showOnProductPage: next }))}
              />
            </div>
          </section>

          {/* Copy & Offer Rules */}
          <section className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200/80 dark:border-gray-800 p-5 space-y-4">
            <div>
              <h2 className="text-sm font-bold text-gray-900 dark:text-gray-100">
                Texto e incentivo de conversão
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Personalize a chamada da vitrine e ofereça um desconto opcional só para quem adiciona pelo upsell.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Título da vitrine">
                <Input
                  value={draft.title}
                  onChange={(e) => setDraft((prev) => ({ ...prev, title: e.target.value }))}
                  placeholder="Aproveite e leve junto"
                  className="dark:bg-gray-950 dark:border-gray-700 dark:text-gray-100"
                />
              </Field>
              <Field label="Subtítulo">
                <Input
                  value={draft.subtitle}
                  onChange={(e) => setDraft((prev) => ({ ...prev, subtitle: e.target.value }))}
                  placeholder="Adicione ao seu pedido com 1 clique"
                  className="dark:bg-gray-950 dark:border-gray-700 dark:text-gray-100"
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-gray-700 dark:text-gray-300">
                    Desconto exclusivo no Upsell
                  </span>
                  <span className="font-bold text-blue-700 dark:text-blue-400 tabular-nums">
                    {draft.discountPercent}%
                  </span>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {DISCOUNT_PRESETS.map((pct) => {
                    const active = draft.discountPercent === pct;
                    return (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setDraft((prev) => ({ ...prev, discountPercent: pct }))}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold tabular-nums transition-colors ${
                          active
                            ? 'bg-blue-700 text-white'
                            : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                        }`}
                      >
                        {pct === 0 ? 'Sem desc.' : `${pct}%`}
                      </button>
                    );
                  })}
                </div>
                <input
                  type="range"
                  min={0}
                  max={30}
                  step={1}
                  aria-label="Percentual de desconto do upsell"
                  value={draft.discountPercent}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, discountPercent: Number(e.target.value) }))
                  }
                  className="w-full accent-blue-700"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-gray-700 dark:text-gray-300">
                    Máximo de itens sugeridos
                  </span>
                  <span className="font-bold text-gray-900 dark:text-gray-100 tabular-nums">
                    {draft.maxItems} {draft.maxItems === 1 ? 'item' : 'itens'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {[2, 3, 4, 6].map((count) => {
                    const active = draft.maxItems === count;
                    return (
                      <button
                        key={count}
                        type="button"
                        onClick={() => setDraft((prev) => ({ ...prev, maxItems: count }))}
                        className={`flex-1 py-1.5 rounded-lg text-xs font-semibold tabular-nums transition-colors ${
                          active
                            ? 'bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900'
                            : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                        }`}
                      >
                        {count}
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-gray-400 dark:text-gray-500">
                  Na sacola e no checkout mostramos até 3 itens mais relevantes para manter a leitura leve.
                </p>
              </div>
            </div>
          </section>

          {/* Product Curation */}
          <section className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200/80 dark:border-gray-800 overflow-hidden">
            <div className="p-5 border-b border-gray-100 dark:border-gray-800 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-gray-900 dark:text-gray-100">
                    Curadoria de produtos prioritários
                  </h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    Escolha bebidas, sobremesas ou itens de alta margem para aparecerem primeiro no upsell.
                  </p>
                </div>
                <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 tabular-nums shrink-0">
                  {featuredCount} selecionados
                </span>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Filtrar produtos do catálogo..."
                  className="w-full min-h-[38px] pl-10 pr-3.5 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 placeholder:text-gray-400 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            </div>

            {filteredProducts.length === 0 ? (
              <div className="p-8 text-center text-sm text-gray-500 dark:text-gray-400">
                Nenhum produto ativo encontrado.
              </div>
            ) : (
              <div className="divide-y divide-gray-100 dark:divide-gray-800 max-h-[380px] overflow-y-auto">
                {filteredProducts.map((product) => {
                  const selectedInConfig = draft.featuredProductIds.includes(product.id);
                  const selectedInProduct = Boolean(product.isUpsellFeatured);
                  const isPrioritized = selectedInConfig || selectedInProduct;
                  const displayPrice =
                    product.promotionPrice &&
                    product.promotionPrice > 0 &&
                    product.promotionPrice < product.price
                      ? product.promotionPrice
                      : product.price;

                  return (
                    <div
                      key={product.id}
                      className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-gray-50/70 dark:hover:bg-gray-800/40 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-lg overflow-hidden bg-gray-100 dark:bg-gray-800 border border-gray-200/70 dark:border-gray-700 shrink-0 flex items-center justify-center">
                          {product.imageUrl ? (
                            <img
                              src={product.imageUrl}
                              alt={product.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Package className="w-4 h-4 text-gray-400" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">
                            {product.name}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-400 tabular-nums truncate">
                            {formatMoney(displayPrice)}
                            {product.category && (
                              <>
                                <span className="mx-1.5 opacity-50">·</span>
                                <span>{product.category}</span>
                              </>
                            )}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleFeaturedProduct(product.id)}
                        className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold shrink-0 inline-flex items-center gap-1.5 transition-colors ${
                          isPrioritized
                            ? 'bg-blue-700 text-white hover:bg-blue-800'
                            : 'border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                        }`}
                      >
                        {isPrioritized ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Prioritário</span>
                          </>
                        ) : (
                          <span>Destacar</span>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right column: Live Preview + Co-purchase Insights */}
        <div className="lg:col-span-5 space-y-6">
          {/* Live Storefront Preview */}
          <section className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200/80 dark:border-gray-800 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Eye className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
                <h2 className="text-sm font-bold text-gray-900 dark:text-gray-100 truncate">
                  Prévia ao vivo na sacola
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPreviewDark((prev) => !prev)}
                className="h-8 px-2.5 rounded-lg text-xs font-semibold text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 inline-flex items-center gap-1.5 shrink-0"
              >
                {previewDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                <span>{previewDark ? 'Claro' : 'Escuro'}</span>
              </button>
            </div>

            <div
              className="p-4 transition-colors"
              style={{
                backgroundColor: previewTheme.background,
                color: previewTheme.textPrimary,
              }}
            >
              {previewSampleCart[0] && (
                <div
                  className="p-3 rounded-xl border flex items-center justify-between gap-3 mb-2"
                  style={{
                    backgroundColor: previewTheme.surface,
                    borderColor: previewTheme.border,
                  }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ShoppingBag className="w-4 h-4 opacity-60 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">
                        1x {previewSampleCart[0].name}
                      </p>
                      <p className="text-[11px] opacity-65">Item simulado na sacola</p>
                    </div>
                  </div>
                  <span className="text-xs font-bold tabular-nums shrink-0">
                    {formatMoney(previewSampleCart[0].finalPrice)}
                  </span>
                </div>
              )}

              {!draft.enabled ? (
                <div className="py-8 text-center text-xs opacity-70">
                  Ative o Upsell para visualizar as sugestões na vitrine.
                </div>
              ) : previewRecommendations.length === 0 ? (
                <div className="py-8 text-center text-xs opacity-70">
                  Cadastre pelo menos 2 produtos ativos para gerar recomendações automáticas.
                </div>
              ) : (
                <UpsellShelf
                  title={draft.title || 'Aproveite e leve junto'}
                  subtitle={draft.subtitle}
                  recommendations={previewRecommendations.slice(0, 3)}
                  theme={previewTheme}
                  layout="list"
                  onQuickAdd={() => setPreviewClicks((c) => c + 1)}
                />
              )}

              {previewClicks > 0 && (
                <p className="mt-3 text-[11px] opacity-70 text-right tabular-nums">
                  Teste de 1 clique funcionando ({previewClicks}x)
                </p>
              )}
            </div>
          </section>

          {/* Real Co-purchase Pairs */}
          <section className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200/80 dark:border-gray-800 p-5 space-y-3.5">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-700 dark:text-blue-400" />
              <h2 className="text-sm font-bold text-gray-900 dark:text-gray-100">
                Combinações reais dos pedidos
              </h2>
            </div>

            {coPurchasePairs.length === 0 ? (
              <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                Assim que a loja receber pedidos com 2 ou mais itens diferentes, o motor identifica automaticamente quais produtos saem juntos com mais frequência e prioriza essas sugestões.
              </p>
            ) : (
              <div className="divide-y divide-gray-100 dark:divide-gray-800">
                {coPurchasePairs.map((pair) => (
                  <div
                    key={`${pair.productAName}-${pair.productBName}`}
                    className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-xs"
                  >
                    <p className="text-gray-800 dark:text-gray-200 font-medium truncate">
                      <span>{pair.productAName}</span>
                      <span className="mx-1.5 text-gray-400">+</span>
                      <span>{pair.productBName}</span>
                    </p>
                    <span className="font-bold text-blue-700 dark:text-blue-400 tabular-nums shrink-0">
                      {pair.coPurchaseCount}x
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
