import type {
  BuilderDesignTokens,
  BuilderPageNode,
  BuilderSectionNode,
  BuilderTemplateDefinition,
  StoreBuilderDocument,
} from '../../packages/shared-types/index.ts';
import { BUILDER_SCHEMA_VERSION } from '../../packages/validation/index.ts';
import { createElementNode, createSectionFromElement } from './elementCatalog.ts';

function buildStandardSystemPages(options: {
  storeName: string;
  homeSections: BuilderSectionNode[];
  headerStyle?: 'classic' | 'centered' | 'minimal' | 'editorial' | 'bold' | 'shopify';
  surfaceBg: string;
  borderBottomHeader?: boolean;
  productsCardStyle?: string;
  showFacetedFilters?: boolean;
}): BuilderPageNode[] {
  const headerSection = createSectionFromElement('store_header', {
    id: 'sec-header',
    name: 'Cabeçalho da Loja',
    locked: true,
    settings: {
      backgroundColor: 'transparent',
      backgroundImageUrl: null,
      backgroundOverlayOpacity: 0,
      paddingTop: 0,
      paddingBottom: 0,
      paddingX: 0,
      width: 'full',
      minHeight: 0,
      alignment: 'left',
      layout: 'stack',
      gap: 0,
      borderBottom: options.borderBottomHeader ?? true,
    },
  });

  const footerSection = createSectionFromElement('store_footer', {
    id: 'sec-footer',
    name: 'Rodapé da Loja',
    locked: true,
    settings: {
      backgroundColor: 'transparent',
      backgroundImageUrl: null,
      backgroundOverlayOpacity: 0,
      paddingTop: 0,
      paddingBottom: 0,
      paddingX: 0,
      width: 'full',
      minHeight: 0,
      alignment: 'left',
      layout: 'stack',
      gap: 0,
    },
  });

  return [
    {
      id: 'page-home',
      slug: 'inicio',
      title: 'Página inicial',
      isSystem: true,
      systemKey: 'home',
      seoDescription: `${options.storeName} — Loja oficial`,
      sections: options.homeSections,
    },
    {
      id: 'page-products',
      slug: 'produtos',
      title: 'Produtos',
      isSystem: true,
      systemKey: 'products',
      seoDescription: `Catálogo completo de produtos da ${options.storeName}`,
      sections: [
        { ...headerSection, id: 'sec-products-header' },
        createSectionFromElement('breadcrumbs', {
          id: 'sec-products-bread',
          name: 'Navegação',
          settings: {
            backgroundColor: 'transparent',
            paddingTop: 16,
            paddingBottom: 8,
            paddingX: 20,
            width: 'contained',
            alignment: 'left',
            layout: 'stack',
            gap: 8,
          },
        }),
        createSectionFromElement('product_grid', {
          id: 'sec-products-grid',
          name: 'Catálogo Completo',
          elements: [
            createElementNode('product_grid', {
              id: 'el-products-grid-main',
              props: {
                title: 'Todos os Produtos',
                subtitle: 'Filtre por categoria, marca, cor, preço ou busque pelo nome do item.',
                showCategoryFilter: true,
                showSearchFilter: true,
                showFacetedFilters: options.showFacetedFilters ?? false,
                maxItems: 40,
                cardStyle: options.productsCardStyle || 'standard',
              },
            }),
          ],
        }),
        { ...footerSection, id: 'sec-products-footer' },
      ],
    },
    {
      id: 'page-categories',
      slug: 'categorias',
      title: 'Categorias',
      isSystem: true,
      systemKey: 'categories',
      seoDescription: `Explore as categorias da ${options.storeName}`,
      sections: [
        { ...headerSection, id: 'sec-cat-header' },
        createSectionFromElement('category_showcase', {
          id: 'sec-cat-showcase',
          name: 'Todas as Categorias',
          elements: [
            createElementNode('category_showcase', {
              id: 'el-cat-showcase-main',
              props: {
                title: 'Nossas Categorias',
                subtitle: 'Selecione uma categoria para visualizar os produtos disponíveis.',
                displayStyle: 'cards',
              },
            }),
          ],
        }),
        createSectionFromElement('product_grid', {
          id: 'sec-cat-products',
          name: 'Produtos da Categoria',
          elements: [
            createElementNode('product_grid', {
              id: 'el-cat-products-grid',
              props: {
                title: 'Itens disponíveis',
                subtitle: 'Selecione qualquer produto para adicionar à sacola.',
                showCategoryFilter: true,
                showSearchFilter: false,
                maxItems: 24,
              },
            }),
          ],
        }),
        { ...footerSection, id: 'sec-cat-footer' },
      ],
    },
    {
      id: 'page-about',
      slug: 'sobre',
      title: 'Sobre',
      isSystem: true,
      systemKey: 'about',
      seoDescription: `Conheça a história e os diferenciais da ${options.storeName}`,
      sections: [
        { ...headerSection, id: 'sec-about-header' },
        createSectionFromElement('about_store', {
          id: 'sec-about-main',
          name: 'História da Loja',
          settings: {
            backgroundColor: options.surfaceBg,
            paddingTop: 48,
            paddingBottom: 48,
            paddingX: 20,
            width: 'contained',
            alignment: 'left',
            layout: 'stack',
            gap: 20,
            borderRadius: 20,
          },
        }),
        createSectionFromElement('store_benefits', {
          id: 'sec-about-benefits',
          name: 'Nossos Pilares',
        }),
        createSectionFromElement('reviews_showcase', {
          id: 'sec-about-reviews',
          name: 'Avaliações de Clientes',
        }),
        { ...footerSection, id: 'sec-about-footer' },
      ],
    },
    {
      id: 'page-contact',
      slug: 'contato',
      title: 'Contato',
      isSystem: true,
      systemKey: 'contact',
      seoDescription: `Canais oficiais de atendimento da ${options.storeName}`,
      sections: [
        { ...headerSection, id: 'sec-contact-header' },
        createSectionFromElement('contact_block', {
          id: 'sec-contact-main',
          name: 'Atendimento e Endereço',
        }),
        createSectionFromElement('faq', {
          id: 'sec-contact-faq',
          name: 'Dúvidas Frequentes',
        }),
        { ...footerSection, id: 'sec-contact-footer' },
      ],
    },
    {
      id: 'page-policies',
      slug: 'politicas',
      title: 'Políticas',
      isSystem: true,
      systemKey: 'policies',
      seoDescription: `Políticas de entrega, troca e privacidade da ${options.storeName}`,
      sections: [
        { ...headerSection, id: 'sec-policies-header' },
        {
          id: 'sec-policies-body',
          name: 'Políticas da Loja',
          kind: 'custom_section',
          hidden: false,
          locked: false,
          visibility: { desktop: true, tablet: true, mobile: true },
          settings: {
            backgroundColor: 'transparent',
            backgroundImageUrl: null,
            backgroundOverlayOpacity: 0,
            paddingTop: 40,
            paddingBottom: 48,
            paddingX: 20,
            width: 'narrow',
            minHeight: 0,
            alignment: 'left',
            layout: 'stack',
            gap: 18,
          },
          elements: [
            createElementNode('heading', {
              id: 'el-pol-title',
              props: { text: 'Políticas da Loja', level: 'h1' },
            }),
            createElementNode('text', {
              id: 'el-pol-delivery',
              props: {
                text: 'Entrega e Retirada: os prazos e taxas são informados com transparência no resumo da sua sacola antes da confirmação do pedido.',
              },
            }),
            createElementNode('text', {
              id: 'el-pol-returns',
              props: {
                text: 'Trocas e Cancelamentos: caso precise ajustar ou cancelar seu pedido, entre em contato imediatamente pelo WhatsApp oficial da loja.',
              },
            }),
            createElementNode('text', {
              id: 'el-pol-privacy',
              props: {
                text: 'Privacidade: utilizamos seus dados de contato e endereço exclusivamente para confirmar, preparar e entregar seus pedidos com segurança.',
              },
            }),
          ],
        },
        { ...footerSection, id: 'sec-policies-footer' },
      ],
    },
  ];
}

// ============================================================================
// 1. TEMPLATE PADRÃO — ATUAL (Preserva fielmente a identidade atual do ZapStore)
// ============================================================================
const defaultZapStoreTokens: BuilderDesignTokens = {
  colors: {
    primary: '#1D4ED8',
    secondary: '#0F172A',
    accent: '#10B981',
    background: '#FFFFFF',
    surface: '#F8FAFC',
    textPrimary: '#0F172A',
    textSecondary: '#475569',
    border: '#E2E8F0',
    success: '#16A34A',
    warning: '#D97706',
    error: '#DC2626',
  },
  typography: {
    headingFont: 'Plus Jakarta Sans',
    bodyFont: 'DM Sans',
    buttonFont: 'Plus Jakarta Sans',
    headingSize: 32,
    subtitleSize: 18,
    bodySize: 15,
    headingWeight: 700,
    bodyWeight: 400,
    lineHeight: 1.55,
    letterSpacing: -0.01,
  },
  buttons: {
    shape: 'rounded',
    radius: 14,
    height: 44,
    paddingX: 22,
    backgroundColor: '#1D4ED8',
    textColor: '#FFFFFF',
    borderColor: '#1D4ED8',
    borderWidth: 0,
    hoverEffect: 'lift',
    clickEffect: 'press',
  },
  layout: {
    maxWidth: 1280,
    sectionGap: 16,
    marginX: 20,
    sectionPaddingY: 28,
    productColumnsDesktop: 4,
    productColumnsTablet: 3,
    productColumnsMobile: 2,
    productGap: 20,
    cardWidth: 'standard',
    cardRadius: 16,
    imageStyle: 'clean',
    headerHeight: 72,
    headerVariant: 'classic',
    footerVariant: 'classic',
  },
};

// ============================================================================
// 2. MODERN STUDIO (Moderno) — Hero split assimétrico, cards limpos, benefícios
// ============================================================================
const modernStudioTokens: BuilderDesignTokens = {
  colors: {
    primary: '#0F172A',
    secondary: '#334155',
    accent: '#2563EB',
    background: '#FFFFFF',
    surface: '#F1F5F9',
    textPrimary: '#0F172A',
    textSecondary: '#475569',
    border: '#E2E8F0',
    success: '#16A34A',
    warning: '#D97706',
    error: '#DC2626',
  },
  typography: {
    headingFont: 'Outfit',
    bodyFont: 'Plus Jakarta Sans',
    buttonFont: 'Outfit',
    headingSize: 42,
    subtitleSize: 20,
    bodySize: 15,
    headingWeight: 700,
    bodyWeight: 400,
    lineHeight: 1.5,
    letterSpacing: -0.02,
  },
  buttons: {
    shape: 'pill',
    radius: 999,
    height: 46,
    paddingX: 28,
    backgroundColor: '#0F172A',
    textColor: '#FFFFFF',
    borderColor: '#0F172A',
    borderWidth: 0,
    hoverEffect: 'lift',
    clickEffect: 'press',
  },
  layout: {
    maxWidth: 1320,
    sectionGap: 28,
    marginX: 24,
    sectionPaddingY: 40,
    productColumnsDesktop: 3,
    productColumnsTablet: 2,
    productColumnsMobile: 2,
    productGap: 28,
    cardWidth: 'wide',
    cardRadius: 20,
    imageStyle: 'soft',
    headerHeight: 76,
    headerVariant: 'minimal',
    footerVariant: 'columns',
  },
};

// ============================================================================
// 3. MINIMAL ATELIER (Minimalista) — Papel quente, respiro extremo, bordas retas
// ============================================================================
const minimalAtelierTokens: BuilderDesignTokens = {
  colors: {
    primary: '#1C1917',
    secondary: '#57534E',
    accent: '#9A3412',
    background: '#FAF8F5',
    surface: '#F3EFEA',
    textPrimary: '#1C1917',
    textSecondary: '#57534E',
    border: '#E7E5E4',
    success: '#15803D',
    warning: '#B45309',
    error: '#B91C1C',
  },
  typography: {
    headingFont: 'Manrope',
    bodyFont: 'DM Sans',
    buttonFont: 'Manrope',
    headingSize: 38,
    subtitleSize: 18,
    bodySize: 14,
    headingWeight: 600,
    bodyWeight: 400,
    lineHeight: 1.65,
    letterSpacing: -0.01,
  },
  buttons: {
    shape: 'square',
    radius: 4,
    height: 44,
    paddingX: 26,
    backgroundColor: '#1C1917',
    textColor: '#FAF8F5',
    borderColor: '#1C1917',
    borderWidth: 1,
    hoverEffect: 'outline',
    clickEffect: 'subtle',
  },
  layout: {
    maxWidth: 1200,
    sectionGap: 36,
    marginX: 28,
    sectionPaddingY: 48,
    productColumnsDesktop: 3,
    productColumnsTablet: 2,
    productColumnsMobile: 1,
    productGap: 32,
    cardWidth: 'standard',
    cardRadius: 4,
    imageStyle: 'clean',
    headerHeight: 80,
    headerVariant: 'centered',
    footerVariant: 'minimal',
  },
};

// ============================================================================
// 4. EDITORIAL LUXE (Elegante) — Serifas de revista, destaque curatorial
// ============================================================================
const editorialLuxeTokens: BuilderDesignTokens = {
  colors: {
    primary: '#3F2E26',
    secondary: '#7C5C4B',
    accent: '#B08968',
    background: '#FDFBF7',
    surface: '#F6F0E6',
    textPrimary: '#241914',
    textSecondary: '#6B5548',
    border: '#E8DCCB',
    success: '#15803D',
    warning: '#B45309',
    error: '#991B1B',
  },
  typography: {
    headingFont: 'Playfair Display',
    bodyFont: 'Lora',
    buttonFont: 'DM Sans',
    headingSize: 46,
    subtitleSize: 21,
    bodySize: 15,
    headingWeight: 600,
    bodyWeight: 400,
    lineHeight: 1.65,
    letterSpacing: 0,
  },
  buttons: {
    shape: 'square',
    radius: 2,
    height: 46,
    paddingX: 30,
    backgroundColor: '#3F2E26',
    textColor: '#FDFBF7',
    borderColor: '#3F2E26',
    borderWidth: 1,
    hoverEffect: 'darken',
    clickEffect: 'subtle',
  },
  layout: {
    maxWidth: 1240,
    sectionGap: 32,
    marginX: 24,
    sectionPaddingY: 44,
    productColumnsDesktop: 3,
    productColumnsTablet: 2,
    productColumnsMobile: 2,
    productGap: 28,
    cardWidth: 'wide',
    cardRadius: 8,
    imageStyle: 'bordered',
    headerHeight: 84,
    headerVariant: 'editorial',
    footerVariant: 'columns',
  },
};

// ============================================================================
// 5. NOIR PREMIUM (Premium) — Dark luxury com acento dourado champanhe
// ============================================================================
const noirPremiumTokens: BuilderDesignTokens = {
  colors: {
    primary: '#D4A853',
    secondary: '#27272A',
    accent: '#F59E0B',
    background: '#09090B',
    surface: '#141418',
    textPrimary: '#FAFAFA',
    textSecondary: '#A1A1AA',
    border: '#27272A',
    success: '#22C55E',
    warning: '#F59E0B',
    error: '#EF4444',
  },
  typography: {
    headingFont: 'Cormorant Garamond',
    bodyFont: 'Manrope',
    buttonFont: 'Manrope',
    headingSize: 48,
    subtitleSize: 20,
    bodySize: 15,
    headingWeight: 600,
    bodyWeight: 400,
    lineHeight: 1.6,
    letterSpacing: 0.01,
  },
  buttons: {
    shape: 'rounded',
    radius: 8,
    height: 48,
    paddingX: 28,
    backgroundColor: '#D4A853',
    textColor: '#09090B',
    borderColor: '#D4A853',
    borderWidth: 1,
    hoverEffect: 'glow',
    clickEffect: 'press',
  },
  layout: {
    maxWidth: 1280,
    sectionGap: 28,
    marginX: 24,
    sectionPaddingY: 44,
    productColumnsDesktop: 3,
    productColumnsTablet: 2,
    productColumnsMobile: 2,
    productGap: 24,
    cardWidth: 'wide',
    cardRadius: 12,
    imageStyle: 'bordered',
    headerHeight: 80,
    headerVariant: 'editorial',
    footerVariant: 'dark',
  },
};

// ============================================================================
// 6. VITAL PROMO (Colorido / Promocional) — Alto impacto comercial & ofertas
// ============================================================================
const vitalPromoTokens: BuilderDesignTokens = {
  colors: {
    primary: '#EA580C',
    secondary: '#1E293B',
    accent: '#16A34A',
    background: '#FFFDFB',
    surface: '#FFF7ED',
    textPrimary: '#1E293B',
    textSecondary: '#475569',
    border: '#FED7AA',
    success: '#16A34A',
    warning: '#EA580C',
    error: '#DC2626',
  },
  typography: {
    headingFont: 'Poppins',
    bodyFont: 'DM Sans',
    buttonFont: 'Poppins',
    headingSize: 38,
    subtitleSize: 19,
    bodySize: 15,
    headingWeight: 700,
    bodyWeight: 400,
    lineHeight: 1.5,
    letterSpacing: -0.01,
  },
  buttons: {
    shape: 'pill',
    radius: 999,
    height: 46,
    paddingX: 26,
    backgroundColor: '#EA580C',
    textColor: '#FFFFFF',
    borderColor: '#EA580C',
    borderWidth: 0,
    hoverEffect: 'lift',
    clickEffect: 'press',
  },
  layout: {
    maxWidth: 1320,
    sectionGap: 20,
    marginX: 18,
    sectionPaddingY: 32,
    productColumnsDesktop: 4,
    productColumnsTablet: 3,
    productColumnsMobile: 2,
    productGap: 18,
    cardWidth: 'standard',
    cardRadius: 20,
    imageStyle: 'elevated',
    headerHeight: 74,
    headerVariant: 'bold',
    footerVariant: 'columns',
  },
};

// ============================================================================
// 7. TECH GRID COMMERCE (Tecnológico / Comercial) — Precisão geométrica & alta densidade
// ============================================================================
const techGridTokens: BuilderDesignTokens = {
  colors: {
    primary: '#2563EB',
    secondary: '#0B1120',
    accent: '#06B6D4',
    background: '#F8FAFC',
    surface: '#FFFFFF',
    textPrimary: '#0F172A',
    textSecondary: '#475569',
    border: '#CBD5E1',
    success: '#059669',
    warning: '#D97706',
    error: '#E11D48',
  },
  typography: {
    headingFont: 'Space Grotesk',
    bodyFont: 'DM Sans',
    buttonFont: 'Space Grotesk',
    headingSize: 36,
    subtitleSize: 18,
    bodySize: 14,
    headingWeight: 700,
    bodyWeight: 400,
    lineHeight: 1.5,
    letterSpacing: -0.02,
  },
  buttons: {
    shape: 'rounded',
    radius: 10,
    height: 42,
    paddingX: 20,
    backgroundColor: '#2563EB',
    textColor: '#FFFFFF',
    borderColor: '#2563EB',
    borderWidth: 0,
    hoverEffect: 'darken',
    clickEffect: 'press',
  },
  layout: {
    maxWidth: 1360,
    sectionGap: 20,
    marginX: 20,
    sectionPaddingY: 30,
    productColumnsDesktop: 4,
    productColumnsTablet: 3,
    productColumnsMobile: 2,
    productGap: 16,
    cardWidth: 'compact',
    cardRadius: 12,
    imageStyle: 'bordered',
    headerHeight: 68,
    headerVariant: 'classic',
    footerVariant: 'dark',
  },
};

const shopifyCommerceTokens: BuilderDesignTokens = {
  colors: {
    primary: '#166534',
    secondary: '#14532D',
    accent: '#111827',
    background: '#FFFFFF',
    surface: '#F7F8F7',
    textPrimary: '#111827',
    textSecondary: '#52525B',
    border: '#E5E7EB',
    success: '#166534',
    warning: '#D97706',
    error: '#DC2626',
  },
  typography: {
    headingFont: 'Plus Jakarta Sans',
    bodyFont: 'DM Sans',
    buttonFont: 'Plus Jakarta Sans',
    headingSize: 34,
    subtitleSize: 22,
    bodySize: 15,
    headingWeight: 700,
    bodyWeight: 400,
    lineHeight: 1.5,
    letterSpacing: -0.02,
  },
  buttons: {
    shape: 'rounded',
    radius: 10,
    height: 44,
    paddingX: 20,
    backgroundColor: '#166534',
    textColor: '#FFFFFF',
    borderColor: '#166534',
    borderWidth: 0,
    hoverEffect: 'darken',
    clickEffect: 'press',
  },
  layout: {
    maxWidth: 1320,
    sectionGap: 0,
    marginX: 24,
    sectionPaddingY: 36,
    productColumnsDesktop: 4,
    productColumnsTablet: 3,
    productColumnsMobile: 2,
    productGap: 20,
    cardWidth: 'standard',
    cardRadius: 12,
    imageStyle: 'clean',
    headerHeight: 68,
    headerVariant: 'shopify',
    footerVariant: 'shopify',
  },
};

const fashionLookbookTokens: BuilderDesignTokens = {
  colors: {
    primary: '#18181B',
    secondary: '#27272A',
    accent: '#9A3412',
    background: '#FFFFFF',
    surface: '#F8F7F4',
    textPrimary: '#18181B',
    textSecondary: '#52525B',
    border: '#E4E4E7',
    success: '#15803D',
    warning: '#B45309',
    error: '#DC2626',
  },
  typography: {
    headingFont: 'Outfit',
    bodyFont: 'Manrope',
    buttonFont: 'Outfit',
    headingSize: 38,
    subtitleSize: 22,
    bodySize: 15,
    headingWeight: 600,
    bodyWeight: 400,
    lineHeight: 1.55,
    letterSpacing: -0.02,
  },
  buttons: {
    shape: 'square',
    radius: 6,
    height: 44,
    paddingX: 24,
    backgroundColor: '#18181B',
    textColor: '#FFFFFF',
    borderColor: '#18181B',
    borderWidth: 0,
    hoverEffect: 'darken',
    clickEffect: 'subtle',
  },
  layout: {
    maxWidth: 1320,
    sectionGap: 0,
    marginX: 24,
    sectionPaddingY: 40,
    productColumnsDesktop: 4,
    productColumnsTablet: 3,
    productColumnsMobile: 2,
    productGap: 22,
    cardWidth: 'standard',
    cardRadius: 8,
    imageStyle: 'clean',
    headerHeight: 68,
    headerVariant: 'shopify',
    footerVariant: 'shopify',
  },
};

export const BUILDER_TEMPLATES: readonly BuilderTemplateDefinition[] = [
  {
    id: 'default-zapstore',
    name: 'Template Padrão — Atual',
    shortDescription: 'O modelo clássico do ZapStore com banner rotativo, categorias rápidas e grade direta.',
    description:
      'Preserva integralmente a estrutura comercial atual do ZapStore: cabeçalho com busca e sacola, banners da loja, navegação de categorias e grade responsiva de produtos.',
    category: 'Comercial',
    tags: ['Padrão atual', 'Catálogo rápido', 'Delivery & Varejo'],
    previewAccent: '#1D4ED8',
    previewSecondary: '#0F172A',
    previewBackground: '#FFFFFF',
    previewSurface: '#F8FAFC',
    mobileOptimized: true,
    isDefaultTemplate: true,
    createdAt: '2025-01-15',
    version: '1.0.0',
    highlights: [
      'Cabeçalho clássico com busca integrada e sacola',
      'Banner principal sincronizado com os banners da loja',
      'Filtro horizontal de categorias + grade 4 colunas',
      'Rodapé completo com horários e endereço',
    ],
    createDocument: (meta) => {
      const storeName = meta?.storeName || 'Minha Loja';
      return {
        schemaVersion: BUILDER_SCHEMA_VERSION,
        templateId: 'default-zapstore',
        templateName: 'Template Padrão — Atual',
        templateVersion: '1.0.0',
        tokens: JSON.parse(JSON.stringify(defaultZapStoreTokens)),
        pages: buildStandardSystemPages({
          storeName,
          surfaceBg: '#F8FAFC',
          homeSections: [
            createSectionFromElement('store_header', { id: 'sec-home-header', name: 'Cabeçalho da Loja', locked: true }),
            createSectionFromElement('hero_banner', {
              id: 'sec-home-hero',
              name: 'Banner Principal',
              settings: {
                backgroundColor: 'transparent',
                paddingTop: 20,
                paddingBottom: 12,
                paddingX: 20,
                width: 'contained',
                alignment: 'left',
                layout: 'stack',
                gap: 16,
              },
              elements: [
                createElementNode('hero_banner', {
                  id: 'el-default-hero',
                  props: {
                    eyebrow: 'Loja oficial',
                    title: storeName,
                    subtitle: meta?.tagline || 'Escolha seus produtos favoritos e finalize seu pedido em segundos.',
                    ctaText: 'Ver cardápio',
                    ctaLink: '#produtos',
                    layout: 'banner',
                    useStoreBanners: true,
                    imageUrl: '',
                  },
                  style: { height: 320 },
                }),
              ],
            }),
            createSectionFromElement('product_grid', {
              id: 'sec-home-products',
              name: 'Catálogo Principal',
              elements: [
                createElementNode('product_grid', {
                  id: 'el-default-grid',
                  props: {
                    title: 'Catálogo',
                    subtitle: 'Selecione os itens para adicionar à sua sacola.',
                    showCategoryFilter: true,
                    showSearchFilter: false,
                    maxItems: 20,
                    cardStyle: 'standard',
                  },
                }),
              ],
            }),
            createSectionFromElement('store_footer', { id: 'sec-home-footer', name: 'Rodapé da Loja', locked: true }),
          ],
        }),
        updatedAt: new Date().toISOString(),
      };
    },
  },
  {
    id: 'modern-studio',
    name: 'Studio Moderno',
    shortDescription: 'Visual contemporâneo com hero dividido, cards espaçosos e vitrine em 3 colunas.',
    description:
      'Layout contemporâneo focado em marcas digitais e varejo moderno. Combina tipografia Outfit, botões pílula, vitrine espaçada de 3 colunas, destaque de categorias e prova social.',
    category: 'Moderno',
    tags: ['Split Hero', 'Vitrine 3 colunas', 'Marca digital'],
    previewAccent: '#2563EB',
    previewSecondary: '#0F172A',
    previewBackground: '#FFFFFF',
    previewSurface: '#F1F5F9',
    mobileOptimized: true,
    createdAt: '2026-03-01',
    version: '1.0.0',
    highlights: [
      'Barra de anúncios discreta + cabeçalho minimalista',
      'Hero dividido com chamada principal e vitrine de destaque',
      'Grade espaçada de 3 colunas com cards amplos',
      'Bloco de benefícios da loja e rodapé em colunas',
    ],
    createDocument: (meta) => {
      const storeName = meta?.storeName || 'Minha Loja';
      return {
        schemaVersion: BUILDER_SCHEMA_VERSION,
        templateId: 'modern-studio',
        templateName: 'Studio Moderno',
        templateVersion: '1.0.0',
        tokens: JSON.parse(JSON.stringify(modernStudioTokens)),
        pages: buildStandardSystemPages({
          storeName,
          surfaceBg: '#F1F5F9',
          homeSections: [
            createSectionFromElement('announcement_bar', {
              id: 'sec-mod-bar',
              name: 'Barra de Anúncios',
              elements: [
                createElementNode('announcement_bar', {
                  id: 'el-mod-bar',
                  props: {
                    text: 'Pedidos online com confirmação imediata — entregas rápidas na sua região',
                    linkText: 'Explorar',
                    linkUrl: '#produtos',
                  },
                }),
              ],
            }),
            createSectionFromElement('store_header', { id: 'sec-mod-header', name: 'Cabeçalho', locked: true }),
            createSectionFromElement('hero_banner', {
              id: 'sec-mod-hero',
              name: 'Hero Split',
              settings: {
                backgroundColor: '#F1F5F9',
                paddingTop: 48,
                paddingBottom: 48,
                paddingX: 24,
                width: 'contained',
                alignment: 'left',
                layout: 'split',
                gap: 28,
                borderRadius: 24,
              },
              elements: [
                createElementNode('hero_banner', {
                  id: 'el-mod-hero',
                  props: {
                    eyebrow: 'Nova Coleção',
                    title: `${storeName} — Experiência direta e sem atrito`,
                    subtitle:
                      meta?.tagline ||
                      'Curadoria atualizada em tempo real com pedidos rápidos e acompanhamento transparente.',
                    ctaText: 'Explorar produtos',
                    ctaLink: '#produtos',
                    secondaryCtaText: 'Sobre a marca',
                    secondaryCtaLink: '#sobre',
                    layout: 'split',
                    useStoreBanners: true,
                    imageUrl: '',
                  },
                  style: { height: 420 },
                }),
              ],
            }),
            createSectionFromElement('category_showcase', {
              id: 'sec-mod-cats',
              name: 'Categorias em Destaque',
            }),
            createSectionFromElement('product_grid', {
              id: 'sec-mod-grid',
              name: 'Vitrine Principal',
              elements: [
                createElementNode('product_grid', {
                  id: 'el-mod-grid',
                  props: {
                    title: 'Coleção em Destaque',
                    subtitle: 'Itens reais disponíveis agora no catálogo.',
                    showCategoryFilter: true,
                    showSearchFilter: false,
                    maxItems: 12,
                    cardStyle: 'modern',
                  },
                }),
              ],
            }),
            createSectionFromElement('store_benefits', {
              id: 'sec-mod-benefits',
              name: 'Diferenciais',
            }),
            createSectionFromElement('reviews_showcase', {
              id: 'sec-mod-reviews',
              name: 'Avaliações',
            }),
            createSectionFromElement('store_footer', { id: 'sec-mod-footer', name: 'Rodapé', locked: true }),
          ],
        }),
        updatedAt: new Date().toISOString(),
      };
    },
  },
  {
    id: 'minimal-atelier',
    name: 'Atelier Minimalista',
    shortDescription: 'Estética limpa em papel quente, foco absoluto nas fotos e tipografia calma.',
    description:
      'Inspirado em boutiques escandinavas e estúdios autorais. Superfícies em off-white quente, cantos precisos, cabeçalho centralizado e narrativa visual sem excessos.',
    category: 'Minimalista',
    tags: ['Off-white quente', 'Cabeçalho central', 'Boutique'],
    previewAccent: '#1C1917',
    previewSecondary: '#9A3412',
    previewBackground: '#FAF8F5',
    previewSurface: '#F3EFEA',
    mobileOptimized: true,
    createdAt: '2026-03-02',
    version: '1.0.0',
    highlights: [
      'Paleta quente (#FAF8F5) com tipografia Manrope limpa',
      'Cabeçalho centralizado minimalista e botões quadrados',
      'Produto em destaque editorial + vitrine silenciosa',
      'Bloco de história da marca integrado à página inicial',
    ],
    createDocument: (meta) => {
      const storeName = meta?.storeName || 'Atelier';
      return {
        schemaVersion: BUILDER_SCHEMA_VERSION,
        templateId: 'minimal-atelier',
        templateName: 'Atelier Minimalista',
        templateVersion: '1.0.0',
        tokens: JSON.parse(JSON.stringify(minimalAtelierTokens)),
        pages: buildStandardSystemPages({
          storeName,
          surfaceBg: '#F3EFEA',
          homeSections: [
            createSectionFromElement('store_header', { id: 'sec-min-header', name: 'Cabeçalho Minimal', locked: true }),
            createSectionFromElement('hero_banner', {
              id: 'sec-min-hero',
              name: 'Capa Editorial',
              settings: {
                backgroundColor: '#F3EFEA',
                paddingTop: 56,
                paddingBottom: 56,
                paddingX: 24,
                width: 'contained',
                alignment: 'center',
                layout: 'stack',
                gap: 20,
              },
              elements: [
                createElementNode('hero_banner', {
                  id: 'el-min-hero',
                  props: {
                    eyebrow: 'Curadoria essencial',
                    title: storeName,
                    subtitle:
                      meta?.tagline ||
                      'Peças e produtos selecionados com atenção aos materiais, acabamento e entrega.',
                    ctaText: 'Ver catálogo',
                    ctaLink: '#produtos',
                    layout: 'centered',
                    useStoreBanners: true,
                    imageUrl: '',
                  },
                  style: { textAlign: 'center', height: 380 },
                }),
              ],
            }),
            createSectionFromElement('featured_product', {
              id: 'sec-min-featured',
              name: 'Destaque do Atelier',
            }),
            createSectionFromElement('product_grid', {
              id: 'sec-min-grid',
              name: 'Seleção Completa',
              elements: [
                createElementNode('product_grid', {
                  id: 'el-min-grid',
                  props: {
                    title: 'Catálogo',
                    subtitle: '',
                    showCategoryFilter: true,
                    showSearchFilter: false,
                    maxItems: 9,
                    cardStyle: 'minimal',
                  },
                }),
              ],
            }),
            createSectionFromElement('about_store', {
              id: 'sec-min-about',
              name: 'Manifesto da Marca',
              settings: {
                backgroundColor: '#F3EFEA',
                paddingTop: 48,
                paddingBottom: 48,
                paddingX: 28,
                width: 'contained',
                alignment: 'left',
                layout: 'stack',
                gap: 16,
              },
            }),
            createSectionFromElement('store_footer', { id: 'sec-min-footer', name: 'Rodapé', locked: true }),
          ],
        }),
        updatedAt: new Date().toISOString(),
      };
    },
  },
  {
    id: 'editorial-luxe',
    name: 'Boutique Editorial',
    shortDescription: 'Tipografia serifada de revista, tons terrosos refinados e storytelling elegante.',
    description:
      'Criado para moda autoral, gastronomia artesanal, perfumaria e presentes. Combina Playfair Display e Lora com vitrines de alto impacto e seções narrativas.',
    category: 'Elegante',
    tags: ['Serifa Editorial', 'Tons Terrosos', 'Storytelling'],
    previewAccent: '#3F2E26',
    previewSecondary: '#B08968',
    previewBackground: '#FDFBF7',
    previewSurface: '#F6F0E6',
    mobileOptimized: true,
    createdAt: '2026-03-03',
    version: '1.0.0',
    highlights: [
      'Tipografia editorial Playfair Display + Lora',
      'Cabeçalho boutique com espaçamento refinado',
      'Novidades + Produto em Destaque + Depoimentos',
      'Banner secundário narrativo para campanhas da estação',
    ],
    createDocument: (meta) => {
      const storeName = meta?.storeName || 'Maison';
      return {
        schemaVersion: BUILDER_SCHEMA_VERSION,
        templateId: 'editorial-luxe',
        templateName: 'Boutique Editorial',
        templateVersion: '1.0.0',
        tokens: JSON.parse(JSON.stringify(editorialLuxeTokens)),
        pages: buildStandardSystemPages({
          storeName,
          surfaceBg: '#F6F0E6',
          homeSections: [
            createSectionFromElement('announcement_bar', {
              id: 'sec-ed-bar',
              name: 'Aviso Boutique',
              elements: [
                createElementNode('announcement_bar', {
                  id: 'el-ed-bar',
                  props: {
                    text: 'Atendimento personalizado e encomendas sob medida via WhatsApp',
                    linkText: 'Falar conosco',
                    linkUrl: '#contato',
                  },
                }),
              ],
            }),
            createSectionFromElement('store_header', { id: 'sec-ed-header', name: 'Cabeçalho Editorial', locked: true }),
            createSectionFromElement('hero_banner', {
              id: 'sec-ed-hero',
              name: 'Capa Editorial',
              settings: {
                backgroundColor: '#F6F0E6',
                paddingTop: 52,
                paddingBottom: 52,
                paddingX: 24,
                width: 'contained',
                alignment: 'left',
                layout: 'split',
                gap: 28,
              },
              elements: [
                createElementNode('hero_banner', {
                  id: 'el-ed-hero',
                  props: {
                    eyebrow: 'Edição Especial',
                    title: `A essência de ${storeName}`,
                    subtitle:
                      meta?.tagline ||
                      'Produtos pensados para encantar no primeiro olhar e surpreender em cada entrega.',
                    ctaText: 'Descobrir coleção',
                    ctaLink: '#produtos',
                    layout: 'split',
                    useStoreBanners: true,
                    imageUrl: '',
                  },
                  style: { height: 440 },
                }),
              ],
            }),
            createSectionFromElement('new_arrivals', {
              id: 'sec-ed-new',
              name: 'Lançamentos',
            }),
            createSectionFromElement('promo_banner', {
              id: 'sec-ed-banner',
              name: 'Campanha da Temporada',
            }),
            createSectionFromElement('product_grid', {
              id: 'sec-ed-grid',
              name: 'Catálogo Curado',
              elements: [
                createElementNode('product_grid', {
                  id: 'el-ed-grid',
                  props: {
                    title: 'Nossa Seleção',
                    subtitle: 'Escolha com calma e adicione à sua sacola.',
                    showCategoryFilter: true,
                    showSearchFilter: false,
                    maxItems: 12,
                    cardStyle: 'editorial',
                  },
                }),
              ],
            }),
            createSectionFromElement('testimonials', {
              id: 'sec-ed-testimonials',
              name: 'Depoimentos',
            }),
            createSectionFromElement('store_footer', { id: 'sec-ed-footer', name: 'Rodapé', locked: true }),
          ],
        }),
        updatedAt: new Date().toISOString(),
      };
    },
  },
  {
    id: 'noir-premium',
    name: 'Noir Signature',
    shortDescription: 'Tema escuro de alto contraste com detalhes em dourado champanhe e presença de luxo.',
    description:
      'Projetado para marcas premium, joalherias, relógios, gastronomia fina e catálogos exclusivos. Fundo escuro profundo (#09090B), superfícies grafite e botões dourados.',
    category: 'Premium',
    tags: ['Dark Luxury', 'Dourado', 'Alto Contraste'],
    previewAccent: '#D4A853',
    previewSecondary: '#27272A',
    previewBackground: '#09090B',
    previewSurface: '#141418',
    mobileOptimized: true,
    createdAt: '2026-03-04',
    version: '1.0.0',
    highlights: [
      'Paleta dark exclusiva (#09090B) com acento champanhe (#D4A853)',
      'Tipografia Cormorant Garamond + Manrope',
      'Hero cinematográfico + Produto em Destaque + Mais Vendidos',
      'Rodapé dark integrado com visual de grife',
    ],
    createDocument: (meta) => {
      const storeName = meta?.storeName || 'Noir Store';
      return {
        schemaVersion: BUILDER_SCHEMA_VERSION,
        templateId: 'noir-premium',
        templateName: 'Noir Signature',
        templateVersion: '1.0.0',
        tokens: JSON.parse(JSON.stringify(noirPremiumTokens)),
        pages: buildStandardSystemPages({
          storeName,
          surfaceBg: '#141418',
          homeSections: [
            createSectionFromElement('store_header', { id: 'sec-noir-header', name: 'Cabeçalho Noir', locked: true }),
            createSectionFromElement('hero_banner', {
              id: 'sec-noir-hero',
              name: 'Hero Signature',
              settings: {
                backgroundColor: '#141418',
                paddingTop: 64,
                paddingBottom: 64,
                paddingX: 28,
                width: 'contained',
                alignment: 'center',
                layout: 'stack',
                gap: 24,
                borderRadius: 16,
              },
              elements: [
                createElementNode('hero_banner', {
                  id: 'el-noir-hero',
                  props: {
                    eyebrow: 'Signature Collection',
                    title: storeName,
                    subtitle:
                      meta?.tagline ||
                      'Acabamento superior, atendimento exclusivo e entrega acompanhada de ponta a ponta.',
                    ctaText: 'Explorar seleção',
                    ctaLink: '#produtos',
                    layout: 'centered',
                    useStoreBanners: true,
                    imageUrl: '',
                  },
                  style: { textAlign: 'center', height: 430 },
                }),
              ],
            }),
            createSectionFromElement('featured_product', {
              id: 'sec-noir-featured',
              name: 'Peça em Destaque',
            }),
            createSectionFromElement('bestsellers', {
              id: 'sec-noir-best',
              name: 'Mais Desejados',
            }),
            createSectionFromElement('product_grid', {
              id: 'sec-noir-grid',
              name: 'Catálogo Signature',
              elements: [
                createElementNode('product_grid', {
                  id: 'el-noir-grid',
                  props: {
                    title: 'Coleção Completa',
                    subtitle: 'Selecione qualquer item para visualizar detalhes completos.',
                    showCategoryFilter: true,
                    showSearchFilter: false,
                    maxItems: 12,
                    cardStyle: 'editorial',
                  },
                }),
              ],
            }),
            createSectionFromElement('cta_block', {
              id: 'sec-noir-cta',
              name: 'Atendimento VIP',
              elements: [
                createElementNode('cta_block', {
                  id: 'el-noir-cta',
                  props: {
                    title: 'Atendimento exclusivo pelo WhatsApp',
                    subtitle: 'Fale com nossa equipe para pedidos personalizados ou dúvidas.',
                    ctaText: 'Ver catálogo',
                    ctaLink: '#produtos',
                  },
                }),
              ],
            }),
            createSectionFromElement('store_footer', { id: 'sec-noir-footer', name: 'Rodapé Dark', locked: true }),
          ],
        }),
        updatedAt: new Date().toISOString(),
      };
    },
  },
  {
    id: 'vital-promo',
    name: 'Express Ofertas',
    shortDescription: 'Energia comercial vibrante com faixa de cupons, vitrine de ofertas e conversão rápida.',
    description:
      'Ideal para delivery, food service, mercados e varejo promocional. Destaca ofertas ativas, cupons reais da loja, categorias rápidas e cards com alto apelo de compra.',
    category: 'Promocional',
    tags: ['Ofertas', 'Cupons Reais', 'Alta Conversão', 'Colorido'],
    previewAccent: '#EA580C',
    previewSecondary: '#16A34A',
    previewBackground: '#FFFDFB',
    previewSurface: '#FFF7ED',
    mobileOptimized: true,
    createdAt: '2026-03-05',
    version: '1.0.0',
    highlights: [
      'Faixa promocional + cabeçalho vibrante de alta visibilidade',
      'Seção dedicada de Ofertas + Cupons reais ativos da loja',
      'Contador de campanha + vitrine 4 colunas com botões pílula',
      'FAQ de entrega e pagamento para acelerar a decisão',
    ],
    createDocument: (meta) => {
      const storeName = meta?.storeName || 'Express Store';
      return {
        schemaVersion: BUILDER_SCHEMA_VERSION,
        templateId: 'vital-promo',
        templateName: 'Express Ofertas',
        templateVersion: '1.0.0',
        tokens: JSON.parse(JSON.stringify(vitalPromoTokens)),
        pages: buildStandardSystemPages({
          storeName,
          surfaceBg: '#FFF7ED',
          homeSections: [
            createSectionFromElement('announcement_bar', {
              id: 'sec-pro-bar',
              name: 'Faixa de Ofertas',
              elements: [
                createElementNode('announcement_bar', {
                  id: 'el-pro-bar',
                  props: {
                    text: 'Peça agora e aproveite os cupons ativos e ofertas da semana!',
                    linkText: 'Ver ofertas',
                    linkUrl: '#ofertas',
                  },
                }),
              ],
            }),
            createSectionFromElement('store_header', { id: 'sec-pro-header', name: 'Cabeçalho Express', locked: true }),
            createSectionFromElement('hero_banner', {
              id: 'sec-pro-hero',
              name: 'Banner Promocional Principal',
              settings: {
                backgroundColor: '#FFF7ED',
                paddingTop: 36,
                paddingBottom: 36,
                paddingX: 20,
                width: 'contained',
                alignment: 'left',
                layout: 'split',
                gap: 24,
                borderRadius: 24,
              },
              elements: [
                createElementNode('hero_banner', {
                  id: 'el-pro-hero',
                  props: {
                    eyebrow: 'Ofertas Ativas',
                    title: `${storeName} direto na sua casa`,
                    subtitle:
                      meta?.tagline ||
                      'Aproveite nossas ofertas especiais, monte seu pedido e receba rapidinho.',
                    ctaText: 'Pedir agora',
                    ctaLink: '#produtos',
                    secondaryCtaText: 'Ver ofertas',
                    secondaryCtaLink: '#ofertas',
                    layout: 'split',
                    useStoreBanners: true,
                    imageUrl: '',
                  },
                  style: { height: 380 },
                }),
              ],
            }),
            createSectionFromElement('deals_showcase', {
              id: 'sec-pro-deals',
              name: 'Ofertas em Destaque',
            }),
            createSectionFromElement('coupon_card', {
              id: 'sec-pro-coupons',
              name: 'Cupons de Desconto',
            }),
            createSectionFromElement('product_grid', {
              id: 'sec-pro-grid',
              name: 'Cardápio e Catálogo',
              elements: [
                createElementNode('product_grid', {
                  id: 'el-pro-grid',
                  props: {
                    title: 'Todos os Produtos',
                    subtitle: 'Escolha por categoria e adicione à sacola com um toque.',
                    showCategoryFilter: true,
                    showSearchFilter: false,
                    maxItems: 20,
                    cardStyle: 'promo',
                  },
                }),
              ],
            }),
            createSectionFromElement('faq', {
              id: 'sec-pro-faq',
              name: 'Dúvidas Rápidas',
            }),
            createSectionFromElement('store_footer', { id: 'sec-pro-footer', name: 'Rodapé', locked: true }),
          ],
        }),
        updatedAt: new Date().toISOString(),
      };
    },
  },
  {
    id: 'tech-grid',
    name: 'Tech Grid Commerce',
    shortDescription: 'Design geométrico de alta precisão para eletrônicos, hardware e varejo técnico.',
    description:
      'Estrutura modular com tipografia Space Grotesk, cards técnicos com borda definida, grade compacta de alta performance, barra de busca em destaque e comparação rápida.',
    category: 'Tecnológico',
    tags: ['Space Grotesk', 'Alta Densidade', 'Eletrônicos'],
    previewAccent: '#2563EB',
    previewSecondary: '#06B6D4',
    previewBackground: '#F8FAFC',
    previewSurface: '#FFFFFF',
    mobileOptimized: true,
    createdAt: '2026-03-06',
    version: '1.0.0',
    highlights: [
      'Tipografia Space Grotesk + paleta azul cobalto e ciano',
      'Hero técnico compacto com busca e navegação direta',
      'Vitrine em 4 colunas com cards técnicos estruturados',
      'Seção de Mais Vendidos + Benefícios + Rodapé escuro',
    ],
    createDocument: (meta) => {
      const storeName = meta?.storeName || 'Tech Store';
      return {
        schemaVersion: BUILDER_SCHEMA_VERSION,
        templateId: 'tech-grid',
        templateName: 'Tech Grid Commerce',
        templateVersion: '1.0.0',
        tokens: JSON.parse(JSON.stringify(techGridTokens)),
        pages: buildStandardSystemPages({
          storeName,
          surfaceBg: '#FFFFFF',
          homeSections: [
            createSectionFromElement('store_header', { id: 'sec-tech-header', name: 'Cabeçalho Tech', locked: true }),
            createSectionFromElement('hero_banner', {
              id: 'sec-tech-hero',
              name: 'Hero Tecnológico',
              settings: {
                backgroundColor: '#0B1120',
                paddingTop: 44,
                paddingBottom: 44,
                paddingX: 24,
                width: 'contained',
                alignment: 'left',
                layout: 'split',
                gap: 24,
                borderRadius: 16,
              },
              elements: [
                createElementNode('hero_banner', {
                  id: 'el-tech-hero',
                  props: {
                    eyebrow: 'Catálogo Oficial',
                    title: `${storeName} — Performance e precisão`,
                    subtitle:
                      meta?.tagline ||
                      'Encontre produtos com disponibilidade imediata, especificações claras e pedido rápido.',
                    ctaText: 'Ver catálogo completo',
                    ctaLink: '#produtos',
                    layout: 'split',
                    darkHero: true,
                    useStoreBanners: true,
                    imageUrl: '',
                  },
                  style: { height: 370 },
                }),
              ],
            }),
            createSectionFromElement('store_benefits', {
              id: 'sec-tech-benefits',
              name: 'Garantias e Diferenciais',
            }),
            createSectionFromElement('bestsellers', {
              id: 'sec-tech-best',
              name: 'Mais Procurados',
            }),
            createSectionFromElement('product_grid', {
              id: 'sec-tech-grid',
              name: 'Grade Técnica de Produtos',
              elements: [
                createElementNode('product_grid', {
                  id: 'el-tech-grid',
                  props: {
                    title: 'Catálogo Completo',
                    subtitle: 'Filtre rapidamente por categoria ou procure um item específico.',
                    showCategoryFilter: true,
                    showSearchFilter: true,
                    maxItems: 24,
                    cardStyle: 'tech',
                  },
                }),
              ],
            }),
            createSectionFromElement('contact_block', {
              id: 'sec-tech-contact',
              name: 'Suporte Especializado',
            }),
            createSectionFromElement('store_footer', { id: 'sec-tech-footer', name: 'Rodapé Dark', locked: true }),
          ],
        }),
        updatedAt: new Date().toISOString(),
      };
    },
  },
  {
    id: 'shopify-commerce-pro',
    name: 'Commerce Pro (Estilo Shopify)',
    shortDescription:
      'Vitrine e-commerce de alta conversão com faixa verde, categorias circulares, cards com cores/variações, filtros laterais e checkout em 3 passos.',
    description:
      'Modelo completo inspirado nas melhores lojas Shopify D2C: barra superior promocional, menu de categorias com busca e sacola, selos de confiança, stories de categorias, vitrines de Mais Vendidos/Ofertas/Novidades com seleção rápida de cores e variações, avaliações verificadas, FAQ dividido com imagem, newsletter e rodapé em 4 colunas.',
    category: 'Comercial',
    niche: 'Suplementos, Varejo & D2C',
    featured: true,
    tags: ['Estilo Shopify', 'Varejo & Suplementos', 'Filtros Laterais', 'Variações & Cores'],
    previewAccent: '#166534',
    previewSecondary: '#14532D',
    previewBackground: '#FFFFFF',
    previewSurface: '#F7F8F7',
    mobileOptimized: true,
    createdAt: '2026-12-06',
    version: '1.0.0',
    highlights: [
      'Cards estilo Shopify com % OFF, marca, bolinhas de cor/sabor e botão COMPRAR + carrinho',
      'Página de categorias com filtros laterais de Preço, Marca, Estoque, Cor e Fabricante',
      'Página de produto completa com seletor de variações, produtos similares e checkout em 3 etapas',
      'Avaliações verificadas 5,0 ★, FAQ com imagem, newsletter e rodapé completo em 4 colunas',
    ],
    createDocument: (meta) => {
      const storeName = meta?.storeName || 'Sua Loja Oficial';
      return {
        schemaVersion: BUILDER_SCHEMA_VERSION,
        templateId: 'shopify-commerce-pro',
        templateName: 'Commerce Pro (Estilo Shopify)',
        templateVersion: '1.0.0',
        tokens: JSON.parse(JSON.stringify(shopifyCommerceTokens)),
        pages: buildStandardSystemPages({
          storeName,
          surfaceBg: '#F7F8F7',
          headerStyle: 'shopify',
          productsCardStyle: 'shopify',
          showFacetedFilters: true,
          homeSections: [
            createSectionFromElement('announcement_bar', {
              id: 'sec-shop-ann',
              name: 'Barra Promocional Superior',
              settings: {
                backgroundColor: '#14532D',
                paddingTop: 0,
                paddingBottom: 0,
                paddingX: 0,
                width: 'full',
                alignment: 'center',
                layout: 'stack',
                gap: 0,
              },
              elements: [
                createElementNode('announcement_bar', {
                  id: 'el-shop-ann',
                  props: {
                    text: 'Frete grátis acima de R$199  +  Desconto no PIX à vista  +  Produtos com procedência e garantia',
                    linkText: 'Ver ofertas',
                    variant: 'marquee',
                  },
                  style: { backgroundColor: '#14532D', textColor: '#FFFFFF' },
                }),
              ],
            }),
            createSectionFromElement('store_header', {
              id: 'sec-shop-header',
              name: 'Cabeçalho Shopify',
              locked: true,
              settings: {
                backgroundColor: '#FFFFFF',
                paddingTop: 0,
                paddingBottom: 0,
                paddingX: 0,
                width: 'full',
                alignment: 'left',
                layout: 'stack',
                gap: 0,
                borderBottom: true,
              },
              elements: [
                createElementNode('store_header', {
                  id: 'el-shop-header',
                  props: {
                    showSearch: true,
                    showCart: true,
                    showNavigation: true,
                    showUtilityBar: true,
                    showCategoryNav: true,
                  },
                }),
              ],
            }),
            createSectionFromElement('hero_banner', {
              id: 'sec-shop-hero',
              name: 'Banner Principal de Alto Impacto',
              settings: {
                backgroundColor: '#0F172A',
                paddingTop: 0,
                paddingBottom: 0,
                paddingX: 0,
                width: 'full',
                alignment: 'left',
                layout: 'stack',
                gap: 0,
              },
              elements: [
                createElementNode('hero_banner', {
                  id: 'el-shop-hero',
                  props: {
                    eyebrow: 'Coleção Oficial',
                    title: `${storeName.toUpperCase()} — QUALIDADE PARA ELEVAR SEUS RESULTADOS`,
                    subtitle:
                      meta?.tagline ||
                      'Produtos selecionados com envio rápido, variações completas e atendimento direto no WhatsApp.',
                    ctaText: 'COMPRAR AGORA',
                    ctaLink: '#produtos',
                    layout: 'shopify_full',
                    darkHero: true,
                    useStoreBanners: true,
                    imageUrl: '',
                  },
                  style: { height: 430 },
                }),
              ],
            }),
            createSectionFromElement('store_benefits', {
              id: 'sec-shop-benefits',
              name: 'Faixa de Benefícios e Confiança',
              settings: {
                backgroundColor: '#FFFFFF',
                paddingTop: 22,
                paddingBottom: 22,
                paddingX: 24,
                width: 'contained',
                alignment: 'center',
                layout: 'stack',
                gap: 0,
                borderBottom: true,
              },
              elements: [
                createElementNode('store_benefits', {
                  id: 'el-shop-benefits',
                  props: {
                    variant: 'shopify_strip',
                    items: [
                      { title: 'Frete para todo o Brasil', description: 'Correios e transportadora' },
                      { title: 'Desconto no PIX', description: 'À vista, direto no WhatsApp' },
                      { title: 'Procedência garantida', description: 'Produtos originais e conferidos' },
                      { title: 'Troca facilitada', description: 'Em até 7 dias sem burocracia' },
                    ],
                  },
                }),
              ],
            }),
            createSectionFromElement('category_showcase', {
              id: 'sec-shop-cat-bubbles',
              name: 'Categorias em Destaque (Círculos)',
              settings: {
                backgroundColor: '#FFFFFF',
                paddingTop: 28,
                paddingBottom: 16,
                paddingX: 24,
                width: 'contained',
                alignment: 'center',
                layout: 'stack',
                gap: 16,
              },
              elements: [
                createElementNode('category_showcase', {
                  id: 'el-shop-cat-bubbles',
                  props: {
                    title: '',
                    variant: 'bubbles',
                  },
                }),
              ],
            }),
            createSectionFromElement('category_showcase', {
              id: 'sec-shop-cat-cards',
              name: 'Banners de Categorias (3 Colunas)',
              settings: {
                backgroundColor: '#FFFFFF',
                paddingTop: 12,
                paddingBottom: 32,
                paddingX: 24,
                width: 'contained',
                alignment: 'left',
                layout: 'stack',
                gap: 16,
              },
              elements: [
                createElementNode('category_showcase', {
                  id: 'el-shop-cat-cards',
                  props: {
                    title: '',
                    variant: 'editorial_cards',
                    maxCategories: 3,
                  },
                }),
              ],
            }),
            createSectionFromElement('bestsellers', {
              id: 'sec-shop-best',
              name: 'Mais Vendidos',
              settings: {
                backgroundColor: '#FFFFFF',
                paddingTop: 24,
                paddingBottom: 32,
                paddingX: 24,
                width: 'contained',
                alignment: 'center',
                layout: 'stack',
                gap: 20,
              },
              elements: [
                createElementNode('bestsellers', {
                  id: 'el-shop-best',
                  props: {
                    title: 'Mais vendidos',
                    maxItems: 4,
                    cardStyle: 'shopify',
                    centeredTitle: true,
                    showViewAll: true,
                  },
                }),
              ],
            }),
            createSectionFromElement('deals_showcase', {
              id: 'sec-shop-deals',
              name: 'Ofertas da Semana',
              settings: {
                backgroundColor: '#FFFFFF',
                paddingTop: 24,
                paddingBottom: 32,
                paddingX: 24,
                width: 'contained',
                alignment: 'center',
                layout: 'stack',
                gap: 20,
              },
              elements: [
                createElementNode('deals_showcase', {
                  id: 'el-shop-deals',
                  props: {
                    title: 'Ofertas da semana',
                    maxItems: 4,
                    cardStyle: 'shopify',
                    centeredTitle: true,
                    showViewAll: true,
                  },
                }),
              ],
            }),
            createSectionFromElement('new_arrivals', {
              id: 'sec-shop-new',
              name: 'Novidades',
              settings: {
                backgroundColor: '#FFFFFF',
                paddingTop: 24,
                paddingBottom: 36,
                paddingX: 24,
                width: 'contained',
                alignment: 'center',
                layout: 'stack',
                gap: 20,
              },
              elements: [
                createElementNode('new_arrivals', {
                  id: 'el-shop-new',
                  props: {
                    title: 'Novidades',
                    maxItems: 4,
                    cardStyle: 'shopify',
                    centeredTitle: true,
                    showViewAll: true,
                  },
                }),
              ],
            }),
            createSectionFromElement('reviews_showcase', {
              id: 'sec-shop-reviews',
              name: 'Avaliações de Clientes',
              settings: {
                backgroundColor: '#FFFFFF',
                paddingTop: 32,
                paddingBottom: 36,
                paddingX: 24,
                width: 'contained',
                alignment: 'left',
                layout: 'stack',
                gap: 16,
              },
              elements: [
                createElementNode('reviews_showcase', {
                  id: 'el-shop-reviews',
                  props: {
                    title: 'Avaliações de clientes',
                    variant: 'shopify_verified',
                  },
                }),
              ],
            }),
            createSectionFromElement('faq', {
              id: 'sec-shop-faq',
              name: 'Perguntas Frequentes',
              settings: {
                backgroundColor: '#FFFFFF',
                paddingTop: 32,
                paddingBottom: 44,
                paddingX: 24,
                width: 'contained',
                alignment: 'center',
                layout: 'stack',
                gap: 20,
              },
              elements: [
                createElementNode('faq', {
                  id: 'el-shop-faq',
                  props: {
                    title: 'Perguntas frequentes',
                    variant: 'split_image',
                    items: [
                      {
                        question: 'Quais são as formas de pagamento?',
                        answer:
                          'Trabalhamos com PIX (com desconto à vista), cartão de crédito, débito e dinheiro. Você finaliza e combina tudo de forma rápida pelo WhatsApp.',
                      },
                      {
                        question: 'Os produtos são originais e com garantia?',
                        answer:
                          'Sim! Todos os itens passam por conferência rigorosa, vão lacrados e contam com garantia e troca facilitada.',
                      },
                      {
                        question: 'Como escolho cor, tamanho ou sabor?',
                        answer:
                          'Você pode selecionar as bolinhas de cor/sabor diretamente no card ou escolher todas as variações na página do produto antes de adicionar ao carrinho.',
                      },
                      {
                        question: 'Quanto tempo leva para o pedido chegar?',
                        answer:
                          'Despachamos rapidamente após a confirmação e enviamos o link de acompanhamento diretamente no seu WhatsApp.',
                      },
                    ],
                  },
                }),
              ],
            }),
            createSectionFromElement('cta_block', {
              id: 'sec-shop-newsletter',
              name: 'Newsletter e Novidades',
              settings: {
                backgroundColor: '#F7F8F7',
                paddingTop: 32,
                paddingBottom: 32,
                paddingX: 24,
                width: 'full',
                alignment: 'left',
                layout: 'stack',
                gap: 12,
              },
              elements: [
                createElementNode('cta_block', {
                  id: 'el-shop-newsletter',
                  props: {
                    variant: 'shopify_newsletter',
                    title: 'Receba as últimas novidades',
                    subtitle: 'Seja o primeiro a saber de lançamentos e promoções exclusivas.',
                    ctaText: 'Quero receber',
                  },
                }),
              ],
            }),
            createSectionFromElement('store_footer', {
              id: 'sec-shop-footer',
              name: 'Rodapé Completo (4 Colunas)',
              locked: true,
            }),
          ],
        }),
        updatedAt: new Date().toISOString(),
      };
    },
  },
  {
    id: 'fashion-lookbook-d2c',
    name: 'Moda & Lifestyle D2C',
    shortDescription:
      'Layout estilo Shopify para moda, calçados, acessórios e cosméticos com vitrine limpa, cores selecionáveis e filtros laterais.',
    description:
      'Projetado para lojas de vestuário, streetwear, calçados e lifestyle: estética limpa monocromática, destaque para variações de cor e tamanho, banners editoriais de coleção, filtros laterais e experiência fluida no mobile.',
    category: 'Elegante',
    niche: 'Moda, Calçados & Acessórios',
    featured: true,
    tags: ['Estilo Shopify', 'Moda & Vestuário', 'Lookbook', 'Cores & Tamanhos'],
    previewAccent: '#18181B',
    previewSecondary: '#9A3412',
    previewBackground: '#FFFFFF',
    previewSurface: '#F8F7F4',
    mobileOptimized: true,
    createdAt: '2026-12-06',
    version: '1.0.0',
    highlights: [
      'Estética D2C limpa ideal para roupas, tênis, bolsas e acessórios',
      'Cards com seletor visual de cores e página de produto com grade de tamanhos',
      'Catálogo com filtros laterais de Preço, Cor, Marca e Disponibilidade',
      'Checkout guiado em 3 etapas com cupom de desconto e resumo instantâneo',
    ],
    createDocument: (meta) => {
      const storeName = meta?.storeName || 'Atelier Store';
      return {
        schemaVersion: BUILDER_SCHEMA_VERSION,
        templateId: 'fashion-lookbook-d2c',
        templateName: 'Moda & Lifestyle D2C',
        templateVersion: '1.0.0',
        tokens: JSON.parse(JSON.stringify(fashionLookbookTokens)),
        pages: buildStandardSystemPages({
          storeName,
          surfaceBg: '#F8F7F4',
          headerStyle: 'shopify',
          productsCardStyle: 'shopify',
          showFacetedFilters: true,
          homeSections: [
            createSectionFromElement('announcement_bar', {
              id: 'sec-fash-ann',
              name: 'Aviso Superior',
              settings: {
                backgroundColor: '#18181B',
                paddingTop: 0,
                paddingBottom: 0,
                paddingX: 0,
                width: 'full',
                alignment: 'center',
                layout: 'stack',
                gap: 0,
              },
              elements: [
                createElementNode('announcement_bar', {
                  id: 'el-fash-ann',
                  props: {
                    text: 'Nova coleção disponível  ·  Troca grátis em até 30 dias  ·  Frete grátis acima de R$249',
                    linkText: 'Explorar coleção',
                    variant: 'marquee',
                  },
                  style: { backgroundColor: '#18181B', textColor: '#FFFFFF' },
                }),
              ],
            }),
            createSectionFromElement('store_header', {
              id: 'sec-fash-header',
              name: 'Cabeçalho D2C',
              locked: true,
              settings: {
                backgroundColor: '#FFFFFF',
                paddingTop: 0,
                paddingBottom: 0,
                paddingX: 0,
                width: 'full',
                alignment: 'left',
                layout: 'stack',
                gap: 0,
                borderBottom: true,
              },
              elements: [
                createElementNode('store_header', {
                  id: 'el-fash-header',
                  props: {
                    showSearch: true,
                    showCart: true,
                    showNavigation: true,
                    showUtilityBar: true,
                    showCategoryNav: true,
                  },
                }),
              ],
            }),
            createSectionFromElement('hero_banner', {
              id: 'sec-fash-hero',
              name: 'Banner Editorial de Coleção',
              settings: {
                backgroundColor: '#18181B',
                paddingTop: 0,
                paddingBottom: 0,
                paddingX: 0,
                width: 'full',
                alignment: 'left',
                layout: 'stack',
                gap: 0,
              },
              elements: [
                createElementNode('hero_banner', {
                  id: 'el-fash-hero',
                  props: {
                    eyebrow: 'Drop 2026',
                    title: `${storeName} — Essenciais de design contemporâneo`,
                    subtitle:
                      meta?.tagline ||
                      'Peças versáteis em cores exclusivas, acabamento premium e entrega rápida para todo o Brasil.',
                    ctaText: 'EXPLORAR COLEÇÃO',
                    ctaLink: '#produtos',
                    layout: 'shopify_full',
                    darkHero: true,
                    useStoreBanners: true,
                    imageUrl: '',
                  },
                  style: { height: 420 },
                }),
              ],
            }),
            createSectionFromElement('category_showcase', {
              id: 'sec-fash-bubbles',
              name: 'Coleções Rápidas',
              settings: {
                backgroundColor: '#FFFFFF',
                paddingTop: 28,
                paddingBottom: 12,
                paddingX: 24,
                width: 'contained',
                alignment: 'center',
                layout: 'stack',
                gap: 16,
              },
              elements: [
                createElementNode('category_showcase', {
                  id: 'el-fash-bubbles',
                  props: { title: '', variant: 'bubbles' },
                }),
              ],
            }),
            createSectionFromElement('product_grid', {
              id: 'sec-fash-grid',
              name: 'Catálogo em Destaque',
              settings: {
                backgroundColor: '#FFFFFF',
                paddingTop: 24,
                paddingBottom: 36,
                paddingX: 24,
                width: 'contained',
                alignment: 'left',
                layout: 'stack',
                gap: 20,
              },
              elements: [
                createElementNode('product_grid', {
                  id: 'el-fash-grid',
                  props: {
                    title: 'Destaques da Coleção',
                    subtitle: 'Selecione cores e tamanhos diretamente nos produtos.',
                    showCategoryFilter: true,
                    showSearchFilter: false,
                    showFacetedFilters: false,
                    maxItems: 8,
                    cardStyle: 'shopify',
                  },
                }),
              ],
            }),
            createSectionFromElement('featured_product', {
              id: 'sec-fash-feat',
              name: 'Peça Assinatura',
              settings: {
                backgroundColor: '#F8F7F4',
                paddingTop: 36,
                paddingBottom: 36,
                paddingX: 24,
                width: 'contained',
                alignment: 'left',
                layout: 'stack',
                gap: 16,
              },
            }),
            createSectionFromElement('reviews_showcase', {
              id: 'sec-fash-rev',
              name: 'Avaliações Verificadas',
              elements: [
                createElementNode('reviews_showcase', {
                  id: 'el-fash-rev',
                  props: {
                    title: 'Quem comprou recomenda',
                    variant: 'shopify_verified',
                  },
                }),
              ],
            }),
            createSectionFromElement('cta_block', {
              id: 'sec-fash-news',
              name: 'Clube de Lançamentos',
              settings: {
                backgroundColor: '#F8F7F4',
                paddingTop: 32,
                paddingBottom: 32,
                paddingX: 24,
                width: 'full',
                alignment: 'left',
                layout: 'stack',
                gap: 12,
              },
              elements: [
                createElementNode('cta_block', {
                  id: 'el-fash-news',
                  props: {
                    variant: 'shopify_newsletter',
                    title: 'Acesso antecipado aos novos drops',
                    subtitle: 'Cadastre seu contato para receber cupons e novidades antes de todo mundo.',
                    ctaText: 'Participar',
                  },
                }),
              ],
            }),
            createSectionFromElement('store_footer', {
              id: 'sec-fash-footer',
              name: 'Rodapé Completo',
              locked: true,
            }),
          ],
        }),
        updatedAt: new Date().toISOString(),
      };
    },
  },
];

export function getBuilderTemplateById(templateId: string): BuilderTemplateDefinition | undefined {
  return BUILDER_TEMPLATES.find((tpl) => tpl.id === templateId);
}

export function createDefaultBuilderDocument(storeMeta?: {
  storeName?: string;
  logoUrl?: string | null;
  tagline?: string;
}): StoreBuilderDocument {
  const defaultTpl = BUILDER_TEMPLATES[0];
  return defaultTpl.createDocument(storeMeta);
}
