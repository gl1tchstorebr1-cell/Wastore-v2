import type {
  BuilderDesignTokens,
  BuilderPageNode,
  BuilderSectionNode,
  BuilderTemplateDefinition,
  StoreBuilderDocument,
} from '../../packages/shared-types/index.ts';
import { BUILDER_SCHEMA_VERSION } from '../../packages/validation/index.ts';
import { createElementNode, createSectionFromElement } from './elementCatalog.ts';
import { TEMPLATE_HERO_IMAGES } from './templateCatalogs.ts';

function cloneSectionForPage(base: BuilderSectionNode, pageSuffix: string): BuilderSectionNode {
  const cloned: BuilderSectionNode = JSON.parse(JSON.stringify(base));
  cloned.id = `${base.id}-${pageSuffix}`;
  cloned.elements = cloned.elements.map((el) => ({
    ...el,
    id: `${el.id}-${pageSuffix}`,
  }));
  return cloned;
}

function buildStandardSystemPages(options: {
  storeName: string;
  homeSections: BuilderSectionNode[];
  headerStyle?: 'classic' | 'centered' | 'minimal' | 'editorial' | 'bold' | 'shopify' | 'izakaya';
  surfaceBg: string;
  borderBottomHeader?: boolean;
  productsCardStyle?: string;
  showFacetedFilters?: boolean;
}): BuilderPageNode[] {
  const isIzakaya = options.headerStyle === 'izakaya';

  const defaultHeaderSection = createSectionFromElement('store_header', {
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

  const defaultFooterSection = createSectionFromElement('store_footer', {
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

  const homeHeader =
    options.homeSections.find((s) => s.elements.some((el) => el.type === 'store_header')) ||
    defaultHeaderSection;
  const homeFooter =
    options.homeSections.find((s) => s.elements.some((el) => el.type === 'store_footer')) ||
    defaultFooterSection;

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
      title: isIzakaya ? 'Cardápio' : 'Produtos',
      isSystem: true,
      systemKey: 'products',
      seoDescription: `Catálogo completo de produtos da ${options.storeName}`,
      sections: [
        cloneSectionForPage(homeHeader, 'products'),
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
          name: isIzakaya ? 'Cardápio Completo' : 'Catálogo Completo',
          elements: [
            createElementNode('product_grid', {
              id: 'el-products-grid-main',
              props: {
                eyebrow: isIzakaya ? 'NOSSO' : undefined,
                title: isIzakaya ? 'CARDÁPIO' : 'Todos os Produtos',
                subtitle: isIzakaya
                  ? ''
                  : 'Filtre por categoria, marca, cor, preço ou busque pelo nome do item.',
                showCategoryFilter: true,
                showSearchFilter: true,
                showFacetedFilters: options.showFacetedFilters ?? false,
                maxItems: 40,
                cardStyle: options.productsCardStyle || 'standard',
              },
            }),
          ],
        }),
        cloneSectionForPage(homeFooter, 'products'),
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
        cloneSectionForPage(homeHeader, 'categories'),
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
                eyebrow: isIzakaya ? 'SELEÇÃO' : undefined,
                title: isIzakaya ? 'ITENS DISPONÍVEIS' : 'Itens disponíveis',
                subtitle: isIzakaya ? '' : 'Selecione qualquer produto para adicionar à sacola.',
                showCategoryFilter: true,
                showSearchFilter: false,
                maxItems: 24,
                cardStyle: options.productsCardStyle || 'standard',
              },
            }),
          ],
        }),
        cloneSectionForPage(homeFooter, 'categories'),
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
        cloneSectionForPage(homeHeader, 'about'),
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
          settings: isIzakaya
            ? {
                backgroundColor: 'transparent',
                backgroundImageUrl: null,
                backgroundOverlayOpacity: 0,
                paddingTop: 12,
                paddingBottom: 20,
                paddingX: 0,
                width: 'full',
                minHeight: 0,
                alignment: 'center',
                layout: 'stack',
                gap: 0,
              }
            : undefined,
          elements: isIzakaya
            ? [
                createElementNode('store_benefits', {
                  id: 'el-about-benefits',
                  props: {
                    variant: 'izakaya',
                    items: [
                      {
                        title: 'Pedido direto pelo WhatsApp',
                        description: 'Checkout ágil em 3 passos',
                      },
                      {
                        title: 'Entrega em toda a região',
                        description: 'Embalagem térmica preservada',
                      },
                      {
                        title: 'Diversas formas de pagamento',
                        description: 'PIX, cartão ou dinheiro',
                      },
                    ],
                  },
                }),
              ]
            : undefined,
        }),
        createSectionFromElement('reviews_showcase', {
          id: 'sec-about-reviews',
          name: 'Avaliações de Clientes',
        }),
        cloneSectionForPage(homeFooter, 'about'),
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
        cloneSectionForPage(homeHeader, 'contact'),
        createSectionFromElement('contact_block', {
          id: 'sec-contact-main',
          name: 'Atendimento e Endereço',
        }),
        createSectionFromElement('faq', {
          id: 'sec-contact-faq',
          name: 'Dúvidas Frequentes',
        }),
        cloneSectionForPage(homeFooter, 'contact'),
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
        cloneSectionForPage(homeHeader, 'policies'),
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
        cloneSectionForPage(homeFooter, 'policies'),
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

// ============================================================================
// 10. DROPKICKS — TÊNIS & SNEAKERS (Estilo Shopify Streetwear)
// ============================================================================
const sneakerDropTokens: BuilderDesignTokens = {
  colors: {
    primary: '#DC2626',
    secondary: '#111827',
    accent: '#F97316',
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
    headingFont: 'Space Grotesk',
    bodyFont: 'DM Sans',
    buttonFont: 'Space Grotesk',
    headingSize: 38,
    subtitleSize: 21,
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
    paddingX: 22,
    backgroundColor: '#DC2626',
    textColor: '#FFFFFF',
    borderColor: '#DC2626',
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

// ============================================================================
// 11. TURBOPEÇAS — AUTOPEÇAS & ACESSÓRIOS AUTOMOTIVOS (Estilo Shopify)
// ============================================================================
const autoPartsTokens: BuilderDesignTokens = {
  colors: {
    primary: '#E11D48',
    secondary: '#0F172A',
    accent: '#2563EB',
    background: '#FFFFFF',
    surface: '#F1F5F9',
    textPrimary: '#0F172A',
    textSecondary: '#475569',
    border: '#CBD5E1',
    success: '#15803D',
    warning: '#D97706',
    error: '#DC2626',
  },
  typography: {
    headingFont: 'Plus Jakarta Sans',
    bodyFont: 'DM Sans',
    buttonFont: 'Plus Jakarta Sans',
    headingSize: 36,
    subtitleSize: 20,
    bodySize: 15,
    headingWeight: 700,
    bodyWeight: 400,
    lineHeight: 1.5,
    letterSpacing: -0.02,
  },
  buttons: {
    shape: 'rounded',
    radius: 8,
    height: 44,
    paddingX: 22,
    backgroundColor: '#E11D48',
    textColor: '#FFFFFF',
    borderColor: '#E11D48',
    borderWidth: 0,
    hoverEffect: 'darken',
    clickEffect: 'press',
  },
  layout: {
    maxWidth: 1340,
    sectionGap: 0,
    marginX: 24,
    sectionPaddingY: 34,
    productColumnsDesktop: 4,
    productColumnsTablet: 3,
    productColumnsMobile: 2,
    productGap: 18,
    cardWidth: 'standard',
    cardRadius: 10,
    imageStyle: 'bordered',
    headerHeight: 68,
    headerVariant: 'shopify',
    footerVariant: 'shopify',
  },
};

// ============================================================================
// 12. PATAS & CIA — PET SHOP & CARE (Estilo Shopify)
// ============================================================================
const petShopTokens: BuilderDesignTokens = {
  colors: {
    primary: '#D97706',
    secondary: '#0F766E',
    accent: '#0D9488',
    background: '#FFFFFF',
    surface: '#FFFBEB',
    textPrimary: '#1C1917',
    textSecondary: '#57534E',
    border: '#FDE68A',
    success: '#15803D',
    warning: '#D97706',
    error: '#DC2626',
  },
  typography: {
    headingFont: 'Outfit',
    bodyFont: 'DM Sans',
    buttonFont: 'Outfit',
    headingSize: 36,
    subtitleSize: 20,
    bodySize: 15,
    headingWeight: 700,
    bodyWeight: 400,
    lineHeight: 1.55,
    letterSpacing: -0.01,
  },
  buttons: {
    shape: 'pill',
    radius: 999,
    height: 44,
    paddingX: 24,
    backgroundColor: '#D97706',
    textColor: '#FFFFFF',
    borderColor: '#D97706',
    borderWidth: 0,
    hoverEffect: 'lift',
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
    cardRadius: 16,
    imageStyle: 'soft',
    headerHeight: 68,
    headerVariant: 'shopify',
    footerVariant: 'shopify',
  },
};

// ============================================================================
// 13. FORNO VIVO — PIZZARIA ARTESANAL & FORNERIA (Estilo Shopify)
// ============================================================================
const pizzeriaFornoTokens: BuilderDesignTokens = {
  colors: {
    primary: '#B91C1C',
    secondary: '#1C1917',
    accent: '#D97706',
    background: '#FFFDF9',
    surface: '#FEF3C7',
    textPrimary: '#1C1917',
    textSecondary: '#57534E',
    border: '#E7E5E4',
    success: '#15803D',
    warning: '#D97706',
    error: '#B91C1C',
  },
  typography: {
    headingFont: 'Playfair Display',
    bodyFont: 'DM Sans',
    buttonFont: 'Plus Jakarta Sans',
    headingSize: 40,
    subtitleSize: 20,
    bodySize: 15,
    headingWeight: 700,
    bodyWeight: 400,
    lineHeight: 1.55,
    letterSpacing: -0.01,
  },
  buttons: {
    shape: 'rounded',
    radius: 10,
    height: 44,
    paddingX: 22,
    backgroundColor: '#B91C1C',
    textColor: '#FFFFFF',
    borderColor: '#B91C1C',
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

// ============================================================================
// 14. KIM SUSHI — IZAKAYA NOIR (Culinária Japonesa & Checkout Estilo Shopify)
// ============================================================================
const kimSushiIzakayaTokens: BuilderDesignTokens = {
  colors: {
    primary: '#B8461A',
    secondary: '#121212',
    accent: '#B8461A',
    background: '#0A0A0A',
    surface: '#121212',
    textPrimary: '#F2F2F2',
    textSecondary: '#9B9B9B',
    border: '#262626',
    success: '#22C55E',
    warning: '#D97706',
    error: '#EF4444',
  },
  typography: {
    headingFont: 'Jost',
    bodyFont: 'Jost',
    buttonFont: 'Jost',
    headingSize: 44,
    subtitleSize: 22,
    bodySize: 15,
    headingWeight: 300,
    bodyWeight: 300,
    lineHeight: 1.5,
    letterSpacing: 0.04,
  },
  buttons: {
    shape: 'pill',
    radius: 999,
    height: 44,
    paddingX: 24,
    backgroundColor: '#B8461A',
    textColor: '#FFFFFF',
    borderColor: '#F2F2F2',
    borderWidth: 1,
    hoverEffect: 'outline',
    clickEffect: 'subtle',
  },
  layout: {
    maxWidth: 1220,
    sectionGap: 0,
    marginX: 24,
    sectionPaddingY: 40,
    productColumnsDesktop: 5,
    productColumnsTablet: 3,
    productColumnsMobile: 2,
    productGap: 16,
    cardWidth: 'standard',
    cardRadius: 14,
    imageStyle: 'clean',
    headerHeight: 74,
    headerVariant: 'izakaya',
    footerVariant: 'izakaya',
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
    niche: 'Multi-Nicho',
    tags: ['Padrão atual', 'Catálogo rápido', 'Multi-Nicho'],
    previewImageUrl: TEMPLATE_HERO_IMAGES.sneakers,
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
                    ctaText: 'Ver catálogo',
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
    name: 'Grão Studio — Cafeteria & Empório',
    shortDescription: 'Visual contemporâneo para cafés especiais, torrefações e empórios com hero dividido e vitrine 3 colunas.',
    description:
      'Layout contemporâneo focado em cafeterias especiais, empórios gourmet e marcas autorais. Combina tipografia Outfit, botões pílula, vitrine espaçada de 3 colunas, categorias em destaque e avaliações.',
    category: 'Moderno',
    niche: 'Cafeteria & Empório',
    tags: ['Cafeteria & Empório', 'Split Hero', 'Vitrine 3 colunas', 'Marca digital'],
    previewAccent: '#2563EB',
    previewSecondary: '#0F172A',
    previewBackground: '#FFFFFF',
    previewSurface: '#F1F5F9',
    mobileOptimized: true,
    createdAt: '2026-03-01',
    version: '1.0.0',
    highlights: [
      'Ideal para cafés especiais, moagens sob medida e empórios artesanais',
      'Hero dividido com chamada principal e vitrine de destaque',
      'Grade espaçada de 3 colunas com cards amplos e limpos',
      'Bloco de diferenciais da torrefação e rodapé em colunas',
    ],
    createDocument: (meta) => {
      const storeName = meta?.storeName || 'Grão Studio';
      return {
        schemaVersion: BUILDER_SCHEMA_VERSION,
        templateId: 'modern-studio',
        templateName: 'Grão Studio — Cafeteria & Empório',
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
                    text: 'Torra fresca toda semana · Grãos especiais e acessórios com envio expresso',
                    linkText: 'Explorar grãos',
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
                    eyebrow: 'Torra Especial',
                    title: `${storeName} — Cafés de origem e métodos`,
                    subtitle:
                      meta?.tagline ||
                      'Microlotes selecionados com moagem sob encomenda, kits barista e entrega rápida.',
                    ctaText: 'Explorar catálogo',
                    ctaLink: '#produtos',
                    secondaryCtaText: 'Sobre a torrefação',
                    secondaryCtaLink: '#sobre',
                    layout: 'split',
                    useStoreBanners: false,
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
    name: 'Atelier Casa — Decoração & Interiores',
    shortDescription: 'Estética escandinava em papel quente para móveis, cerâmicas, luminárias e casa & decoração.',
    description:
      'Inspirado em boutiques escandinavas de casa, arquitetura e design de interiores. Superfícies em off-white quente, cantos precisos, cabeçalho centralizado e narrativa visual sem excessos.',
    category: 'Minimalista',
    niche: 'Casa & Decoração',
    tags: ['Casa & Decoração', 'Off-white quente', 'Cabeçalho central', 'Boutique'],
    previewAccent: '#1C1917',
    previewSecondary: '#9A3412',
    previewBackground: '#FAF8F5',
    previewSurface: '#F3EFEA',
    mobileOptimized: true,
    createdAt: '2026-03-02',
    version: '1.0.0',
    highlights: [
      'Paleta quente (#FAF8F5) ideal para decoração, cerâmicas e iluminação',
      'Cabeçalho centralizado minimalista e botões quadrados',
      'Peça em destaque editorial + vitrine silenciosa de interiores',
      'Bloco de história do atelier integrado à página inicial',
    ],
    createDocument: (meta) => {
      const storeName = meta?.storeName || 'Atelier Casa';
      return {
        schemaVersion: BUILDER_SCHEMA_VERSION,
        templateId: 'minimal-atelier',
        templateName: 'Atelier Casa — Decoração & Interiores',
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
                    eyebrow: 'Design de Interiores',
                    title: storeName,
                    subtitle:
                      meta?.tagline ||
                      'Objetos de decoração, luminárias e cerâmicas autorais com materiais naturais.',
                    ctaText: 'Ver coleção casa',
                    ctaLink: '#produtos',
                    layout: 'centered',
                    useStoreBanners: false,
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
    name: 'Maison Lumière — Beleza & Perfumaria',
    shortDescription: 'Tipografia serifada de revista e tons terrosos para skincare, perfumes e cosméticos.',
    description:
      'Criado para perfumaria fina, skincare, cosméticos e presentes sofisticados. Combina Playfair Display e Lora com vitrines de alto impacto, lançamentos da estação e seções narrativas.',
    category: 'Elegante',
    niche: 'Beleza & Cosméticos',
    tags: ['Beleza & Cosméticos', 'Serifa Editorial', 'Tons Terrosos', 'Perfumaria'],
    previewAccent: '#3F2E26',
    previewSecondary: '#B08968',
    previewBackground: '#FDFBF7',
    previewSurface: '#F6F0E6',
    mobileOptimized: true,
    createdAt: '2026-03-03',
    version: '1.0.0',
    highlights: [
      'Tipografia editorial Playfair Display + Lora para cosméticos e perfumaria',
      'Cabeçalho boutique com espaçamento refinado',
      'Lançamentos de Skincare + Campanha da Temporada + Depoimentos',
      'Variações de volume (30ml, 50ml, 100ml) e fragrâncias',
    ],
    createDocument: (meta) => {
      const storeName = meta?.storeName || 'Maison Lumière';
      return {
        schemaVersion: BUILDER_SCHEMA_VERSION,
        templateId: 'editorial-luxe',
        templateName: 'Maison Lumière — Beleza & Perfumaria',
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
                    text: 'Amostra grátis em pedidos acima de R$199 · Embalagem presenteável disponível',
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
                    eyebrow: 'Skincare & Perfumaria',
                    title: `A essência de ${storeName}`,
                    subtitle:
                      meta?.tagline ||
                      'Séruns botânicos, fragrâncias autorais e cuidados diários com envio cuidadoso.',
                    ctaText: 'Descobrir coleção',
                    ctaLink: '#produtos',
                    layout: 'split',
                    useStoreBanners: false,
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
    name: 'Noir Signature — Relógios & Joias',
    shortDescription: 'Tema escuro de alto contraste com detalhes dourados para alta relojoaria, óculos e joias.',
    description:
      'Projetado para relojoarias, joalherias, óticas premium e acessórios exclusivos. Fundo escuro profundo (#09090B), superfícies grafite e botões dourados champanhe.',
    category: 'Premium',
    niche: 'Relógios & Luxo',
    tags: ['Relógios & Luxo', 'Dark Luxury', 'Dourado', 'Joalheria'],
    previewAccent: '#D4A853',
    previewSecondary: '#27272A',
    previewBackground: '#09090B',
    previewSurface: '#141418',
    mobileOptimized: true,
    createdAt: '2026-03-04',
    version: '1.0.0',
    highlights: [
      'Paleta dark exclusiva (#09090B) com acento champanhe (#D4A853)',
      'Tipografia Cormorant Garamond + Manrope de alta relojoaria',
      'Hero cinematográfico + Peça em Destaque + Mais Desejados',
      'Rodapé dark integrado com atendimento VIP no WhatsApp',
    ],
    createDocument: (meta) => {
      const storeName = meta?.storeName || 'Noir Signature';
      return {
        schemaVersion: BUILDER_SCHEMA_VERSION,
        templateId: 'noir-premium',
        templateName: 'Noir Signature — Relógios & Joias',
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
                    eyebrow: 'Alta Relojoaria & Joias',
                    title: storeName,
                    subtitle:
                      meta?.tagline ||
                      'Cronógrafos automáticos, alianças e acessórios com certificado de autenticidade.',
                    ctaText: 'Explorar coleção',
                    ctaLink: '#produtos',
                    layout: 'centered',
                    useStoreBanners: false,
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
    name: 'Express Ofertas — Eletro & Utilidades',
    shortDescription: 'Energia comercial vibrante com faixa de cupons e vitrine de ofertas para eletroportáteis e casa.',
    description:
      'Ideal para eletroportáteis, utilidades domésticas, magazines e varejo promocional. Destaca ofertas relâmpago, cupons reais da loja, categorias rápidas e cards de alta conversão.',
    category: 'Promocional',
    niche: 'Ofertas & Eletro',
    tags: ['Ofertas & Eletro', 'Cupons Reais', 'Alta Conversão', 'Promocional'],
    previewAccent: '#EA580C',
    previewSecondary: '#16A34A',
    previewBackground: '#FFFDFB',
    previewSurface: '#FFF7ED',
    mobileOptimized: true,
    createdAt: '2026-03-05',
    version: '1.0.0',
    highlights: [
      'Faixa promocional + cabeçalho vibrante de alta visibilidade',
      'Seção dedicada de Ofertas da Semana + Cupons reais da loja',
      'Vitrine 4 colunas ideal para eletroportáteis e utilidades',
      'FAQ de voltagem, garantia e entrega para acelerar a compra',
    ],
    createDocument: (meta) => {
      const storeName = meta?.storeName || 'Express Eletro';
      return {
        schemaVersion: BUILDER_SCHEMA_VERSION,
        templateId: 'vital-promo',
        templateName: 'Express Ofertas — Eletro & Utilidades',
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
                    text: 'Semana de Ofertas em Eletroportáteis · Até 30% OFF + desconto no PIX!',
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
                    title: `${storeName} — Eletro e casa com entrega rápida`,
                    subtitle:
                      meta?.tagline ||
                      'Air fryers, cafeteiras, aspiradores e utilidades com nota fiscal e envio imediato.',
                    ctaText: 'Aproveitar ofertas',
                    ctaLink: '#produtos',
                    secondaryCtaText: 'Ver descontos',
                    secondaryCtaLink: '#ofertas',
                    layout: 'split',
                    useStoreBanners: false,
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
    name: 'TechGrid — Eletrônicos & Hardware',
    shortDescription: 'Design geométrico de alta precisão para periféricos gamer, smartphones, áudio e hardware.',
    description:
      'Estrutura modular com tipografia Space Grotesk, cards técnicos com borda definida, grade compacta de alta performance, barra de busca em destaque e comparação rápida para eletrônicos.',
    category: 'Tecnológico',
    niche: 'Eletrônicos & Tech',
    tags: ['Eletrônicos & Tech', 'Space Grotesk', 'Hardware & Gamer', 'Alta Densidade'],
    previewAccent: '#2563EB',
    previewSecondary: '#06B6D4',
    previewBackground: '#F8FAFC',
    previewSurface: '#FFFFFF',
    mobileOptimized: true,
    createdAt: '2026-03-06',
    version: '1.0.0',
    highlights: [
      'Tipografia Space Grotesk + paleta azul cobalto e ciano',
      'Hero técnico escuro ideal para setup gamer, áudio e smartphones',
      'Vitrine em 4 colunas com especificações claras e busca rápida',
      'Garantia técnica + Mais Procurados + Rodapé escuro',
    ],
    createDocument: (meta) => {
      const storeName = meta?.storeName || 'TechGrid Store';
      return {
        schemaVersion: BUILDER_SCHEMA_VERSION,
        templateId: 'tech-grid',
        templateName: 'TechGrid — Eletrônicos & Hardware',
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
                    eyebrow: 'Hardware & Periféricos',
                    title: `${storeName} — Performance e precisão`,
                    subtitle:
                      meta?.tagline ||
                      'Teclados mecânicos, headsets ANC, smartwatches e acessórios com garantia oficial.',
                    ctaText: 'Ver catálogo tech',
                    ctaLink: '#produtos',
                    layout: 'split',
                    darkHero: true,
                    useStoreBanners: false,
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
    name: 'NutriForce — Suplementos (Estilo Shopify)',
    shortDescription:
      'Vitrine estilo Shopify para suplementos e nutrição esportiva com sabores selecionáveis, kits, filtros laterais e checkout em 3 passos.',
    description:
      'Modelo completo estilo Shopify focado em lojas de suplementos, whey, creatina e pré-treinos: barra promocional, categorias circulares, cards com bolinhas de sabor, página de produto com zoom, avaliações verificadas, FAQ e rodapé em 4 colunas.',
    category: 'Comercial',
    niche: 'Suplementos',
    featured: true,
    tags: ['Suplementos', 'Estilo Shopify', 'Filtros Laterais', 'Sabores & Kits'],
    previewImageUrl: TEMPLATE_HERO_IMAGES.supplements,
    previewAccent: '#166534',
    previewSecondary: '#14532D',
    previewBackground: '#FFFFFF',
    previewSurface: '#F7F8F7',
    mobileOptimized: true,
    createdAt: '2026-12-06',
    version: '1.1.0',
    highlights: [
      'Feito sob medida para whey protein, creatina, pré-treinos e kits fitness',
      'Cards estilo Shopify com % OFF, marca, seletor de sabor e botão COMPRAR',
      'Filtros laterais por Categoria, Marca, Preço, Sabor e Disponibilidade',
      'Avaliações verificadas 5,0 ★, FAQ de suplementação e checkout em 3 etapas',
    ],
    createDocument: (meta) => {
      const storeName = meta?.storeName || 'NutriForce Suplementos';
      return {
        schemaVersion: BUILDER_SCHEMA_VERSION,
        templateId: 'shopify-commerce-pro',
        templateName: 'NutriForce — Suplementos (Estilo Shopify)',
        templateVersion: '1.1.0',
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
                    text: 'Frete grátis acima de R$199  +  10% OFF no PIX em kits de Whey e Creatina  +  Lote lacrado de fábrica',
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
                    eyebrow: 'Nutrição Esportiva Oficial',
                    title: `${storeName.toUpperCase()} — PERFORMANCE REAL EM CADA TREINO`,
                    subtitle:
                      meta?.tagline ||
                      'Whey protein, creatina monohidratada, pré-treinos e kits com envio rápido e laudo de pureza.',
                    ctaText: 'COMPRAR AGORA',
                    ctaLink: '#produtos',
                    layout: 'shopify_full',
                    darkHero: true,
                    useStoreBanners: false,
                    imageUrl: TEMPLATE_HERO_IMAGES.supplements,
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
    name: 'Atelier Urbano — Roupas & Moda D2C',
    shortDescription:
      'Layout estilo Shopify para lojas de roupas, streetwear, alfaiataria e acessórios com cores selecionáveis e grade de tamanhos.',
    description:
      'Projetado para lojas de vestuário, moda feminina/masculina e streetwear: estética limpa monocromática, destaque para variações de cor e tamanho (P, M, G, GG), banners editoriais de coleção, filtros laterais e experiência fluida no mobile.',
    category: 'Elegante',
    niche: 'Roupas & Moda',
    featured: true,
    tags: ['Roupas & Moda', 'Estilo Shopify', 'Lookbook', 'Cores & Tamanhos'],
    previewImageUrl: TEMPLATE_HERO_IMAGES.fashion,
    previewAccent: '#18181B',
    previewSecondary: '#9A3412',
    previewBackground: '#FFFFFF',
    previewSurface: '#F8F7F4',
    mobileOptimized: true,
    createdAt: '2026-12-06',
    version: '1.1.0',
    highlights: [
      'Estética D2C editorial ideal para roupas, jaquetas, camisetas e acessórios',
      'Cards com seletor visual de cores e página de produto com grade P ao GG',
      'Catálogo com filtros laterais de Preço, Cor, Marca e Disponibilidade',
      'Checkout guiado em 3 etapas com cupom de desconto e troca facilitada',
    ],
    createDocument: (meta) => {
      const storeName = meta?.storeName || 'Atelier Urbano';
      return {
        schemaVersion: BUILDER_SCHEMA_VERSION,
        templateId: 'fashion-lookbook-d2c',
        templateName: 'Atelier Urbano — Roupas & Moda D2C',
        templateVersion: '1.1.0',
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
                    text: 'Coleção Outono/Inverno disponível  ·  Primeira troca grátis em até 30 dias  ·  Frete grátis acima de R$249',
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
                    eyebrow: 'Drop 2026 · Vestuário',
                    title: `${storeName} — Essenciais de design contemporâneo`,
                    subtitle:
                      meta?.tagline ||
                      'Peças em algodão pesado, alfaiataria urbana e cores exclusivas com envio para todo o Brasil.',
                    ctaText: 'EXPLORAR COLEÇÃO',
                    ctaLink: '#produtos',
                    layout: 'shopify_full',
                    darkHero: true,
                    useStoreBanners: false,
                    imageUrl: TEMPLATE_HERO_IMAGES.fashion,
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
  {
    id: 'sneaker-drop-pro',
    name: 'DropKicks — Tênis & Sneakers (Estilo Shopify)',
    shortDescription:
      'Vitrine streetwear para loja de tênis, corrida e sneakers limitados com numeração 34 ao 44, cores e filtros laterais.',
    description:
      'Desenvolvido especialmente para sneakerheads, lojas de calçados esportivos e streetwear: hero de alto impacto, categorias circulares (Corrida, Basquete, Casual, Drops), cards com colorways clicáveis, página do produto com lupa/zoom e grade completa de numeração.',
    category: 'Comercial',
    niche: 'Tênis & Sneakers',
    featured: true,
    tags: ['Tênis & Sneakers', 'Estilo Shopify', 'Numeração & Cores', 'Streetwear'],
    previewImageUrl: TEMPLATE_HERO_IMAGES.sneakers,
    previewAccent: '#DC2626',
    previewSecondary: '#111827',
    previewBackground: '#FFFFFF',
    previewSurface: '#F8FAFC',
    mobileOptimized: true,
    createdAt: '2026-12-07',
    version: '1.0.0',
    highlights: [
      'Hero de lançamento de sneakers + categorias Corrida, Basquete e Casual',
      'Cards estilo Shopify com colorways selecionáveis e selo de desconto',
      'Página do produto com zoom de alta definição e numeração do 36 ao 44',
      'Filtros laterais por Marca, Cor, Preço e Disponibilidade em estoque',
    ],
    createDocument: (meta) => {
      const storeName = meta?.storeName || 'DropKicks Sneakers';
      return {
        schemaVersion: BUILDER_SCHEMA_VERSION,
        templateId: 'sneaker-drop-pro',
        templateName: 'DropKicks — Tênis & Sneakers (Estilo Shopify)',
        templateVersion: '1.0.0',
        tokens: JSON.parse(JSON.stringify(sneakerDropTokens)),
        pages: buildStandardSystemPages({
          storeName,
          surfaceBg: '#F8FAFC',
          headerStyle: 'shopify',
          productsCardStyle: 'shopify',
          showFacetedFilters: true,
          homeSections: [
            createSectionFromElement('announcement_bar', {
              id: 'sec-snk-ann',
              name: 'Barra Promocional de Drops',
              settings: {
                backgroundColor: '#111827',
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
                  id: 'el-snk-ann',
                  props: {
                    text: 'Drops exclusivos semanais  ·  Frete grátis acima de R$299  ·  Primeira troca de numeração grátis',
                    linkText: 'Ver lançamentos',
                    variant: 'marquee',
                  },
                  style: { backgroundColor: '#111827', textColor: '#FFFFFF' },
                }),
              ],
            }),
            createSectionFromElement('store_header', {
              id: 'sec-snk-header',
              name: 'Cabeçalho Sneaker Store',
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
                  id: 'el-snk-header',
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
              id: 'sec-snk-hero',
              name: 'Hero Drop Principal',
              settings: {
                backgroundColor: '#111827',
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
                  id: 'el-snk-hero',
                  props: {
                    eyebrow: 'Limited Sneaker Drop',
                    title: `${storeName.toUpperCase()} — CORRIDA, BASQUETE & STREETWEAR`,
                    subtitle:
                      meta?.tagline ||
                      'Edições limitadas, amortecimento de elite e grade completa de numeração com envio expresso.',
                    ctaText: 'VER SNEAKERS',
                    ctaLink: '#produtos',
                    layout: 'shopify_full',
                    darkHero: true,
                    useStoreBanners: false,
                    imageUrl: TEMPLATE_HERO_IMAGES.sneakers,
                  },
                  style: { height: 440 },
                }),
              ],
            }),
            createSectionFromElement('store_benefits', {
              id: 'sec-snk-benefits',
              name: 'Garantias Sneakerhead',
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
                  id: 'el-snk-benefits',
                  props: {
                    variant: 'shopify_strip',
                    items: [
                      { title: 'Autenticidade verificada', description: 'Caixa original e selo de inspeção' },
                      { title: 'Troca de numeração grátis', description: 'Em até 15 dias sem complicação' },
                      { title: 'Envio no mesmo dia', description: 'Pedidos confirmados até 14h' },
                      { title: 'Desconto no PIX', description: 'Condições especiais direto no WhatsApp' },
                    ],
                  },
                }),
              ],
            }),
            createSectionFromElement('category_showcase', {
              id: 'sec-snk-bubbles',
              name: 'Estilos de Tênis',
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
                  id: 'el-snk-bubbles',
                  props: { title: '', variant: 'bubbles' },
                }),
              ],
            }),
            createSectionFromElement('bestsellers', {
              id: 'sec-snk-best',
              name: 'Mais Desejados',
              settings: {
                backgroundColor: '#FFFFFF',
                paddingTop: 20,
                paddingBottom: 32,
                paddingX: 24,
                width: 'contained',
                alignment: 'center',
                layout: 'stack',
                gap: 20,
              },
              elements: [
                createElementNode('bestsellers', {
                  id: 'el-snk-best',
                  props: {
                    title: 'Drops mais desejados',
                    maxItems: 4,
                    cardStyle: 'shopify',
                    centeredTitle: true,
                    showViewAll: true,
                  },
                }),
              ],
            }),
            createSectionFromElement('deals_showcase', {
              id: 'sec-snk-deals',
              name: 'Ofertas Sneaker Week',
              settings: {
                backgroundColor: '#F8FAFC',
                paddingTop: 28,
                paddingBottom: 32,
                paddingX: 24,
                width: 'contained',
                alignment: 'center',
                layout: 'stack',
                gap: 20,
              },
              elements: [
                createElementNode('deals_showcase', {
                  id: 'el-snk-deals',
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
            createSectionFromElement('reviews_showcase', {
              id: 'sec-snk-reviews',
              name: 'Avaliações de Clientes',
              elements: [
                createElementNode('reviews_showcase', {
                  id: 'el-snk-reviews',
                  props: {
                    title: 'Quem calçou recomenda',
                    variant: 'shopify_verified',
                  },
                }),
              ],
            }),
            createSectionFromElement('faq', {
              id: 'sec-snk-faq',
              name: 'Dúvidas sobre Numeração e Troca',
              elements: [
                createElementNode('faq', {
                  id: 'el-snk-faq',
                  props: {
                    title: 'Perguntas frequentes',
                    variant: 'split_image',
                    items: [
                      {
                        question: 'Como saber o tamanho ideal do meu tênis?',
                        answer:
                          'Todos os modelos seguem o padrão brasileiro (36 ao 44). Em caso de dúvida entre dois números, nossa equipe mede a palmilha em centímetros pelo WhatsApp.',
                      },
                      {
                        question: 'Se não servir, posso trocar a numeração?',
                        answer:
                          'Sim! A primeira troca de numeração é totalmente gratuita em até 15 dias após o recebimento, desde que o par esteja sem marcas de uso.',
                      },
                      {
                        question: 'Os tênis acompanham caixa original?',
                        answer:
                          'Todos os pares são conferidos individualmente e enviados na caixa original com proteção dupla para transporte.',
                      },
                    ],
                  },
                }),
              ],
            }),
            createSectionFromElement('store_footer', {
              id: 'sec-snk-footer',
              name: 'Rodapé Completo',
              locked: true,
            }),
          ],
        }),
        updatedAt: new Date().toISOString(),
      };
    },
  },
  {
    id: 'autoparts-pro',
    name: 'TurboPeças — Autopeças & Acessórios (Estilo Shopify)',
    shortDescription:
      'Catálogo automotivo de alta precisão para freios, suspensão, iluminação LED, filtros e acessórios com busca rápida.',
    description:
      'Projetado para lojas de autopeças, estética automotiva, som e performance: navegação direta por sistemas do veículo, especificações técnicas claras, seleção de modelo/voltagem/diâmetro, filtros laterais por marca e entrega rápida para oficinas e motoristas.',
    category: 'Tecnológico',
    niche: 'Autopeças',
    featured: true,
    tags: ['Autopeças', 'Estilo Shopify', 'Performance', 'Filtros Laterais'],
    previewImageUrl: TEMPLATE_HERO_IMAGES.autoparts,
    previewAccent: '#E11D48',
    previewSecondary: '#0F172A',
    previewBackground: '#FFFFFF',
    previewSurface: '#F1F5F9',
    mobileOptimized: true,
    createdAt: '2026-12-07',
    version: '1.0.0',
    highlights: [
      'Organizado por sistemas: Freios, Iluminação LED, Suspensão, Filtros e Som',
      'Seleção rápida de encaixe (H4, H7, H11), viscosidade ou diâmetro',
      'Filtros laterais por Marca/Fabricante, Preço e Estoque imediato',
      'Atendimento consultivo no WhatsApp para conferência de compatibilidade',
    ],
    createDocument: (meta) => {
      const storeName = meta?.storeName || 'TurboPeças Auto';
      return {
        schemaVersion: BUILDER_SCHEMA_VERSION,
        templateId: 'autoparts-pro',
        templateName: 'TurboPeças — Autopeças & Acessórios (Estilo Shopify)',
        templateVersion: '1.0.0',
        tokens: JSON.parse(JSON.stringify(autoPartsTokens)),
        pages: buildStandardSystemPages({
          storeName,
          surfaceBg: '#F1F5F9',
          headerStyle: 'shopify',
          productsCardStyle: 'shopify',
          showFacetedFilters: true,
          homeSections: [
            createSectionFromElement('announcement_bar', {
              id: 'sec-auto-ann',
              name: 'Barra Automotiva',
              settings: {
                backgroundColor: '#0F172A',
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
                  id: 'el-auto-ann',
                  props: {
                    text: 'Peças originais com nota fiscal e garantia  ·  Envio expresso para oficinas e varejo  ·  Consulte compatibilidade no WhatsApp',
                    linkText: 'Ver catálogo',
                    variant: 'marquee',
                  },
                  style: { backgroundColor: '#0F172A', textColor: '#FFFFFF' },
                }),
              ],
            }),
            createSectionFromElement('store_header', {
              id: 'sec-auto-header',
              name: 'Cabeçalho Autopeças',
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
                  id: 'el-auto-header',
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
              id: 'sec-auto-hero',
              name: 'Banner Performance Automotiva',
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
                  id: 'el-auto-hero',
                  props: {
                    eyebrow: 'Peças & Performance',
                    title: `${storeName.toUpperCase()} — PEÇAS COM GARANTIA E PRONTA ENTREGA`,
                    subtitle:
                      meta?.tagline ||
                      'Discos de freio, kits de revisão, faróis LED, amortecedores e acessórios automotivos com despacho rápido.',
                    ctaText: 'EXPLORAR PEÇAS',
                    ctaLink: '#produtos',
                    layout: 'shopify_full',
                    darkHero: true,
                    useStoreBanners: false,
                    imageUrl: TEMPLATE_HERO_IMAGES.autoparts,
                  },
                  style: { height: 430 },
                }),
              ],
            }),
            createSectionFromElement('store_benefits', {
              id: 'sec-auto-benefits',
              name: 'Selos de Confiança Automotiva',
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
                  id: 'el-auto-benefits',
                  props: {
                    variant: 'shopify_strip',
                    items: [
                      { title: 'Garantia de fábrica', description: 'Peças certificadas com nota fiscal' },
                      { title: 'Compatibilidade conferida', description: 'Suporte técnico via WhatsApp' },
                      { title: 'Despacho imediato', description: 'Motoboy local e transportadora' },
                      { title: 'Atacado e varejo', description: 'Condições especiais para oficinas' },
                    ],
                  },
                }),
              ],
            }),
            createSectionFromElement('category_showcase', {
              id: 'sec-auto-bubbles',
              name: 'Sistemas do Veículo',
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
                  id: 'el-auto-bubbles',
                  props: { title: '', variant: 'bubbles' },
                }),
              ],
            }),
            createSectionFromElement('bestsellers', {
              id: 'sec-auto-best',
              name: 'Peças Mais Procuradas',
              elements: [
                createElementNode('bestsellers', {
                  id: 'el-auto-best',
                  props: {
                    title: 'Peças mais vendidas',
                    maxItems: 4,
                    cardStyle: 'shopify',
                    centeredTitle: true,
                    showViewAll: true,
                  },
                }),
              ],
            }),
            createSectionFromElement('deals_showcase', {
              id: 'sec-auto-deals',
              name: 'Kits de Revisão em Oferta',
              elements: [
                createElementNode('deals_showcase', {
                  id: 'el-auto-deals',
                  props: {
                    title: 'Ofertas de revisão e performance',
                    maxItems: 4,
                    cardStyle: 'shopify',
                    centeredTitle: true,
                    showViewAll: true,
                  },
                }),
              ],
            }),
            createSectionFromElement('reviews_showcase', {
              id: 'sec-auto-reviews',
              name: 'Avaliações de Motoristas e Oficinas',
              elements: [
                createElementNode('reviews_showcase', {
                  id: 'el-auto-reviews',
                  props: {
                    title: 'Avaliações verificadas',
                    variant: 'shopify_verified',
                  },
                }),
              ],
            }),
            createSectionFromElement('faq', {
              id: 'sec-auto-faq',
              name: 'Dúvidas Técnicas',
              elements: [
                createElementNode('faq', {
                  id: 'el-auto-faq',
                  props: {
                    title: 'Perguntas frequentes',
                    variant: 'split_image',
                    items: [
                      {
                        question: 'Como confirmo se a peça serve no meu carro?',
                        answer:
                          'Informe o modelo, ano e motorização do veículo ao finalizar pelo WhatsApp — nossa equipe técnica confirma o código OEM antes do envio.',
                      },
                      {
                        question: 'As peças possuem garantia?',
                        answer:
                          'Sim! Todas as peças têm garantia de 90 dias a 1 ano conforme fabricante e acompanham nota fiscal.',
                      },
                      {
                        question: 'Vocês entregam direto na oficina?',
                        answer:
                          'Sim! Fazemos entrega expressa por motoboy na região e despachamos via transportadora para todo o Brasil.',
                      },
                    ],
                  },
                }),
              ],
            }),
            createSectionFromElement('store_footer', {
              id: 'sec-auto-footer',
              name: 'Rodapé Completo',
              locked: true,
            }),
          ],
        }),
        updatedAt: new Date().toISOString(),
      };
    },
  },
  {
    id: 'petshop-care',
    name: 'Patas & Cia — Pet Shop & Care (Estilo Shopify)',
    shortDescription:
      'Loja acolhedora para rações, petiscos, camas, higiene e brinquedos para cães e gatos com seleção por porte e peso.',
    description:
      'Criado sob medida para pet shops, clínicas veterinárias e lojas de acessórios pet: paleta calorosa âmbar e verde-petróleo, categorias fáceis para cães e gatos, cards com seleção de peso/porte (2kg, 10kg, 15kg / P, M, G), avaliações de tutores e entrega rápida.',
    category: 'Comercial',
    niche: 'Pet Shop',
    featured: true,
    tags: ['Pet Shop', 'Estilo Shopify', 'Cães & Gatos', 'Porte & Peso'],
    previewImageUrl: TEMPLATE_HERO_IMAGES.petshop,
    previewAccent: '#D97706',
    previewSecondary: '#0F766E',
    previewBackground: '#FFFFFF',
    previewSurface: '#FFFBEB',
    mobileOptimized: true,
    createdAt: '2026-12-07',
    version: '1.0.0',
    highlights: [
      'Categorias dedicadas: Rações, Petiscos, Camas & Guias, Higiene e Brinquedos',
      'Seletor rápido de peso do pacote (3kg, 10kg, 15kg) ou tamanho P/M/G',
      'Visual acolhedor com alta legibilidade e filtros por marca e porte',
      'Entrega expressa de ração direto na sua casa via WhatsApp',
    ],
    createDocument: (meta) => {
      const storeName = meta?.storeName || 'Patas & Cia Pet Shop';
      return {
        schemaVersion: BUILDER_SCHEMA_VERSION,
        templateId: 'petshop-care',
        templateName: 'Patas & Cia — Pet Shop & Care (Estilo Shopify)',
        templateVersion: '1.0.0',
        tokens: JSON.parse(JSON.stringify(petShopTokens)),
        pages: buildStandardSystemPages({
          storeName,
          surfaceBg: '#FFFBEB',
          headerStyle: 'shopify',
          productsCardStyle: 'shopify',
          showFacetedFilters: true,
          homeSections: [
            createSectionFromElement('announcement_bar', {
              id: 'sec-pet-ann',
              name: 'Barra Pet Shop',
              settings: {
                backgroundColor: '#0F766E',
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
                  id: 'el-pet-ann',
                  props: {
                    text: 'Entrega expressa de rações no mesmo dia  ·  Brinde petisco em pedidos acima de R$149  ·  Tudo para cães e gatos',
                    linkText: 'Ver ofertas pet',
                    variant: 'marquee',
                  },
                  style: { backgroundColor: '#0F766E', textColor: '#FFFFFF' },
                }),
              ],
            }),
            createSectionFromElement('store_header', {
              id: 'sec-pet-header',
              name: 'Cabeçalho Pet Shop',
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
                  id: 'el-pet-header',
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
              id: 'sec-pet-hero',
              name: 'Banner Principal Pet',
              settings: {
                backgroundColor: '#0F766E',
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
                  id: 'el-pet-hero',
                  props: {
                    eyebrow: 'Cuidado & Bem-Estar Animal',
                    title: `${storeName} — TUDO PARA SEU MELHOR AMIGO`,
                    subtitle:
                      meta?.tagline ||
                      'Rações super premium, petiscos naturais, camas ortopédicas e produtos de higiene com entrega rápida.',
                    ctaText: 'COMPRAR PARA MEU PET',
                    ctaLink: '#produtos',
                    layout: 'shopify_full',
                    darkHero: true,
                    useStoreBanners: false,
                    imageUrl: TEMPLATE_HERO_IMAGES.petshop,
                  },
                  style: { height: 430 },
                }),
              ],
            }),
            createSectionFromElement('store_benefits', {
              id: 'sec-pet-benefits',
              name: 'Diferenciais Pet Shop',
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
                  id: 'el-pet-benefits',
                  props: {
                    variant: 'shopify_strip',
                    items: [
                      { title: 'Ração sempre fresca', description: 'Lotes novos e armazenamento climatizado' },
                      { title: 'Entrega rápida local', description: 'Receba sem carregar pacotes pesados' },
                      { title: 'Curadoria veterinária', description: 'Marcas seguras para cães e gatos' },
                      { title: 'Atendimento carinhoso', description: 'Indicação por porte e idade no WhatsApp' },
                    ],
                  },
                }),
              ],
            }),
            createSectionFromElement('category_showcase', {
              id: 'sec-pet-bubbles',
              name: 'Categorias Pet',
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
                  id: 'el-pet-bubbles',
                  props: { title: '', variant: 'bubbles' },
                }),
              ],
            }),
            createSectionFromElement('bestsellers', {
              id: 'sec-pet-best',
              name: 'Favoritos dos Tutores',
              elements: [
                createElementNode('bestsellers', {
                  id: 'el-pet-best',
                  props: {
                    title: 'Favoritos dos pets',
                    maxItems: 4,
                    cardStyle: 'shopify',
                    centeredTitle: true,
                    showViewAll: true,
                  },
                }),
              ],
            }),
            createSectionFromElement('deals_showcase', {
              id: 'sec-pet-deals',
              name: 'Ofertas de Rações e Kits',
              elements: [
                createElementNode('deals_showcase', {
                  id: 'el-pet-deals',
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
            createSectionFromElement('reviews_showcase', {
              id: 'sec-pet-reviews',
              name: 'Avaliações de Tutores',
              elements: [
                createElementNode('reviews_showcase', {
                  id: 'el-pet-reviews',
                  props: {
                    title: 'O que dizem os tutores',
                    variant: 'shopify_verified',
                  },
                }),
              ],
            }),
            createSectionFromElement('faq', {
              id: 'sec-pet-faq',
              name: 'Dúvidas Frequentes Pet',
              elements: [
                createElementNode('faq', {
                  id: 'el-pet-faq',
                  props: {
                    title: 'Perguntas frequentes',
                    variant: 'split_image',
                    items: [
                      {
                        question: 'Vocês entregam sacos de ração de 15kg em apartamento?',
                        answer:
                          'Sim! Nossa entrega própria leva até a portaria ou endereço combinado no mesmo dia para pedidos feitos dentro do horário comercial.',
                      },
                      {
                        question: 'Como escolher o tamanho certo da cama ou peitoral?',
                        answer:
                          'Cada item informa medidas em centímetros e porte sugerido (P, M, G). Você também pode mandar o peso do seu pet no WhatsApp.',
                      },
                    ],
                  },
                }),
              ],
            }),
            createSectionFromElement('store_footer', {
              id: 'sec-pet-footer',
              name: 'Rodapé Completo',
              locked: true,
            }),
          ],
        }),
        updatedAt: new Date().toISOString(),
      };
    },
  },
  {
    id: 'pizzaria-forno',
    name: 'Forno Vivo — Pizzaria Artesanal',
    shortDescription:
      'Vitrine gastronômica para pizzarias artesanais e fornerias com tamanhos, bordas recheadas, combos e pedido rápido no WhatsApp.',
    description:
      'Feito sob medida para pizzarias napolitanas, tradicionais e delivery de massas: paleta quente italiano (vermelho tomate, carvão e creme), categorias claras (Clássicas, Especiais, Doces, Bebidas e Combos), seleção de tamanho e borda recheada no produto e checkout ultrarrápido.',
    category: 'Promocional',
    niche: 'Pizzaria',
    featured: true,
    tags: ['Pizzaria', 'Estilo Shopify', 'Delivery Rápido', 'Bordas & Combos'],
    previewImageUrl: TEMPLATE_HERO_IMAGES.pizzeria,
    previewAccent: '#B91C1C',
    previewSecondary: '#1C1917',
    previewBackground: '#FFFDF9',
    previewSurface: '#FEF3C7',
    mobileOptimized: true,
    createdAt: '2026-12-07',
    version: '1.0.0',
    highlights: [
      'Hero forno a lenha com tipografia Playfair Display de forneria italiana',
      'Pizzas com seleção de tamanho (Média 6 fatias / Grande 8 fatias) e borda recheada',
      'Combos Família em destaque, pizzas doces e bebidas geladas',
      'Pedido finalizado direto no WhatsApp com link de acompanhamento em tempo real',
    ],
    createDocument: (meta) => {
      const storeName = meta?.storeName || 'Forno Vivo Pizzaria';
      return {
        schemaVersion: BUILDER_SCHEMA_VERSION,
        templateId: 'pizzaria-forno',
        templateName: 'Forno Vivo — Pizzaria Artesanal',
        templateVersion: '1.0.0',
        tokens: JSON.parse(JSON.stringify(pizzeriaFornoTokens)),
        pages: buildStandardSystemPages({
          storeName,
          surfaceBg: '#FEF3C7',
          headerStyle: 'shopify',
          productsCardStyle: 'shopify',
          showFacetedFilters: false,
          homeSections: [
            createSectionFromElement('announcement_bar', {
              id: 'sec-piz-ann',
              name: 'Faixa Forneria',
              settings: {
                backgroundColor: '#1C1917',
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
                  id: 'el-piz-ann',
                  props: {
                    text: 'Fermentação natural 48h  ·  Forno a lenha 450°C  ·  Combo 2 Pizzas Grandes + Refrigerante com desconto',
                    linkText: 'Ver cardápio',
                    variant: 'marquee',
                  },
                  style: { backgroundColor: '#1C1917', textColor: '#FEF3C7' },
                }),
              ],
            }),
            createSectionFromElement('store_header', {
              id: 'sec-piz-header',
              name: 'Cabeçalho Pizzaria',
              locked: true,
              settings: {
                backgroundColor: '#FFFDF9',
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
                  id: 'el-piz-header',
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
              id: 'sec-piz-hero',
              name: 'Banner Forno a Lenha',
              settings: {
                backgroundColor: '#1C1917',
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
                  id: 'el-piz-hero',
                  props: {
                    eyebrow: 'Forneria Artesanal · Delivery',
                    title: `${storeName} — Massa leve e borda crocante`,
                    subtitle:
                      meta?.tagline ||
                      'Ingredientes italianos, fermentação longa de 48 horas e entrega quentinha direto do forno para sua mesa.',
                    ctaText: 'MONTAR MEU PEDIDO',
                    ctaLink: '#produtos',
                    layout: 'shopify_full',
                    darkHero: true,
                    useStoreBanners: false,
                    imageUrl: TEMPLATE_HERO_IMAGES.pizzeria,
                  },
                  style: { height: 430 },
                }),
              ],
            }),
            createSectionFromElement('store_benefits', {
              id: 'sec-piz-benefits',
              name: 'Pilares da Forneria',
              settings: {
                backgroundColor: '#FFFDF9',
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
                  id: 'el-piz-benefits',
                  props: {
                    variant: 'shopify_strip',
                    items: [
                      { title: 'Massa 48h', description: 'Fermentação natural leve e aerada' },
                      { title: 'Entrega quentinha', description: 'Caixa térmica reforçada em até 40min' },
                      { title: 'Borda recheada', description: 'Catupiry original, cheddar ou tradicional' },
                      { title: 'Status ao vivo', description: 'Acompanhe preparo e saída no link' },
                    ],
                  },
                }),
              ],
            }),
            createSectionFromElement('category_showcase', {
              id: 'sec-piz-bubbles',
              name: 'Cardápio por Categoria',
              settings: {
                backgroundColor: '#FFFDF9',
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
                  id: 'el-piz-bubbles',
                  props: { title: '', variant: 'bubbles' },
                }),
              ],
            }),
            createSectionFromElement('bestsellers', {
              id: 'sec-piz-best',
              name: 'Pizzas Mais Pedidas',
              elements: [
                createElementNode('bestsellers', {
                  id: 'el-piz-best',
                  props: {
                    title: 'Pizzas mais pedidas',
                    maxItems: 4,
                    cardStyle: 'shopify',
                    centeredTitle: true,
                    showViewAll: true,
                  },
                }),
              ],
            }),
            createSectionFromElement('deals_showcase', {
              id: 'sec-piz-deals',
              name: 'Combos da Noite',
              elements: [
                createElementNode('deals_showcase', {
                  id: 'el-piz-deals',
                  props: {
                    title: 'Combos e ofertas da noite',
                    maxItems: 4,
                    cardStyle: 'shopify',
                    centeredTitle: true,
                    showViewAll: true,
                  },
                }),
              ],
            }),
            createSectionFromElement('reviews_showcase', {
              id: 'sec-piz-reviews',
              name: 'Avaliações de Clientes',
              elements: [
                createElementNode('reviews_showcase', {
                  id: 'el-piz-reviews',
                  props: {
                    title: 'Avaliações dos clientes',
                    variant: 'shopify_verified',
                  },
                }),
              ],
            }),
            createSectionFromElement('store_footer', {
              id: 'sec-piz-footer',
              name: 'Rodapé Completo',
              locked: true,
            }),
          ],
        }),
        updatedAt: new Date().toISOString(),
      };
    },
  },
  {
    id: 'kim-sushi-izakaya',
    name: 'Kim Sushi — Izakaya Noir',
    shortDescription:
      'Vitrine dark de alta gastronomia japonesa com tipografia Jost, ondas Seigaiha, cardápio 5 colunas e checkout estilo Shopify.',
    description:
      'Inspirado nos restaurantes japoneses contemporâneos: fundo obsidiana #0A0A0A, cards #121212 com brilho quente terracota #B8461A, tipografia Jost leve, abas em pílula por categoria, faixa de diferenciais e checkout completo em 3 etapas estilo Shopify.',
    category: 'Premium',
    niche: 'Culinária Japonesa & Sushi',
    tags: ['Sushi & Japonesa', 'Dark Luxury', 'Estilo Shopify', 'Delivery', 'Restaurante'],
    featured: true,
    previewImageUrl: TEMPLATE_HERO_IMAGES.sushi,
    previewAccent: '#B8461A',
    previewSecondary: '#121212',
    previewBackground: '#0A0A0A',
    previewSurface: '#121212',
    mobileOptimized: true,
    createdAt: '2026-12-09',
    version: '1.0.0',
    highlights: [
      'Tipografia Jost leve + paleta obsidiana #0A0A0A e terracota #B8461A',
      'Hero cinematográfico com brasão Seigaiha, foto de estúdio e 3 diferenciais',
      'Cardápio 5 colunas com filtros em pílula por categoria e adição rápida',
      'Página de produto completa + Checkout em 3 etapas estilo Shopify + WhatsApp',
    ],
    createDocument: (meta) => {
      const storeName = meta?.storeName || 'Kim Sushi';
      return {
        schemaVersion: BUILDER_SCHEMA_VERSION,
        templateId: 'kim-sushi-izakaya',
        templateName: 'Kim Sushi — Izakaya Noir',
        templateVersion: '1.0.0',
        activePageId: 'page-home',
        tokens: JSON.parse(JSON.stringify(kimSushiIzakayaTokens)),
        pages: buildStandardSystemPages({
          storeName,
          surfaceBg: '#121212',
          headerStyle: 'izakaya',
          productsCardStyle: 'izakaya',
          showFacetedFilters: false,
          borderBottomHeader: false,
          homeSections: [
            createSectionFromElement('store_header', {
              id: 'sec-sushi-header',
              name: 'Cabeçalho Izakaya',
              locked: true,
              settings: {
                backgroundColor: '#0A0A0A',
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
              elements: [
                createElementNode('store_header', {
                  id: 'el-sushi-header',
                  props: {
                    showSearch: false,
                    showCart: true,
                    showNavigation: true,
                    brandSubtitle: '寿司 · 日本料理',
                    ctaText: 'Faça seu pedido',
                  },
                }),
              ],
            }),
            createSectionFromElement('hero_banner', {
              id: 'sec-sushi-hero',
              name: 'Hero Culinária Japonesa',
              settings: {
                backgroundColor: '#0A0A0A',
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
              elements: [
                createElementNode('hero_banner', {
                  id: 'el-sushi-hero',
                  props: {
                    layout: 'izakaya',
                    title: storeName,
                    brandSubtitle: '寿司 · 日本料理',
                    subtitle: 'SABOR AUTÊNTICO DA CULINÁRIA JAPONESA',
                    ctaText: 'Faça seu pedido',
                    imageUrl: TEMPLATE_HERO_IMAGES.sushi,
                    useStoreBanners: false,
                    perks: ['Delivery Rápido', 'Qualidade Garantida', 'Sabor Incomparável'],
                  },
                  style: { height: 580 },
                }),
              ],
            }),
            createSectionFromElement('product_grid', {
              id: 'sec-sushi-menu',
              name: 'Nosso Cardápio',
              settings: {
                backgroundColor: '#0A0A0A',
                backgroundImageUrl: null,
                backgroundOverlayOpacity: 0,
                paddingTop: 52,
                paddingBottom: 40,
                paddingX: 20,
                width: 'contained',
                minHeight: 0,
                alignment: 'left',
                layout: 'stack',
                gap: 0,
              },
              elements: [
                createElementNode('product_grid', {
                  id: 'el-sushi-menu',
                  props: {
                    eyebrow: 'NOSSO',
                    title: 'CARDÁPIO',
                    cardStyle: 'izakaya',
                    showCategoryFilter: true,
                    showSearchFilter: false,
                    maxItems: 20,
                  },
                }),
              ],
            }),
            createSectionFromElement('store_benefits', {
              id: 'sec-sushi-benefits',
              name: 'Diferenciais da Casa',
              settings: {
                backgroundColor: '#0A0A0A',
                backgroundImageUrl: null,
                backgroundOverlayOpacity: 0,
                paddingTop: 12,
                paddingBottom: 20,
                paddingX: 0,
                width: 'full',
                minHeight: 0,
                alignment: 'center',
                layout: 'stack',
                gap: 0,
              },
              elements: [
                createElementNode('store_benefits', {
                  id: 'el-sushi-benefits',
                  props: {
                    variant: 'izakaya',
                    items: [
                      {
                        title: 'Pedido direto pelo WhatsApp',
                        description: 'Checkout ágil em 3 passos',
                      },
                      {
                        title: 'Entrega em toda a região',
                        description: 'Embalagem térmica preservada',
                      },
                      {
                        title: 'Diversas formas de pagamento',
                        description: 'PIX, cartão ou dinheiro',
                      },
                    ],
                  },
                }),
              ],
            }),
            createSectionFromElement('promo_banner', {
              id: 'sec-sushi-banner',
              name: 'Banner Editorial Sushi',
              settings: {
                backgroundColor: '#0A0A0A',
                backgroundImageUrl: null,
                backgroundOverlayOpacity: 0,
                paddingTop: 20,
                paddingBottom: 60,
                paddingX: 20,
                width: 'contained',
                minHeight: 0,
                alignment: 'left',
                layout: 'stack',
                gap: 0,
              },
              elements: [
                createElementNode('promo_banner', {
                  id: 'el-sushi-banner',
                  props: {
                    variant: 'izakaya',
                    title: 'Experimente o melhor da',
                    highlightText: 'culinária japonesa!',
                    description: 'Qualidade, sabor e praticidade no seu dia a dia.',
                    ctaText: 'Faça seu pedido',
                    imageUrl: TEMPLATE_HERO_IMAGES.sushiBanner,
                  },
                }),
              ],
            }),
            createSectionFromElement('store_footer', {
              id: 'sec-sushi-footer',
              name: 'Rodapé Izakaya',
              locked: true,
              settings: {
                backgroundColor: '#0A0A0A',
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
              elements: [
                createElementNode('store_footer', {
                  id: 'el-sushi-footer',
                  props: {
                    brandSubtitle: '寿司 · 日本料理',
                    copyrightNote: 'SUSHI DE QUALIDADE, SEMPRE COM VOCÊ',
                  },
                }),
              ],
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
