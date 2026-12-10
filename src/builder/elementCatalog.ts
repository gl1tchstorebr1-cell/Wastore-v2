import type {
  BuilderColorTokens,
  BuilderEffectPresetId,
  BuilderEffectsTokens,
  BuilderElementCategory,
  BuilderElementNode,
  BuilderElementType,
  BuilderPageNode,
  BuilderSectionNode,
  BuilderTypographyTokens,
} from '../../packages/shared-types/index.ts';

export interface BuilderEffectPresetOption {
  id: BuilderEffectPresetId;
  name: string;
  description: string;
  badge: string;
  config: BuilderEffectsTokens;
}

export const BUILDER_EFFECT_PRESETS: readonly BuilderEffectPresetOption[] = [
  {
    id: 'editorial-blur',
    name: 'Editorial Blur',
    description: 'Palavras surgem uma a uma com desfoque suave e subida fluida.',
    badge: 'Recomendado',
    config: {
      enabled: true,
      preset: 'editorial-blur',
      textRevealEnabled: true,
      elementRevealEnabled: true,
      elementEffect: 'fade-blur-up',
      blur: 10,
      yOffset: 24,
      duration: 0.78,
      stagger: 0.045,
      delay: 0,
      once: true,
      previewInEditor: true,
    },
  },
  {
    id: 'subtle-clean',
    name: 'Sutil & Elegante',
    description: 'Entrada leve e rápida, ideal para vitrines com muitos produtos.',
    badge: 'Leve',
    config: {
      enabled: true,
      preset: 'subtle-clean',
      textRevealEnabled: true,
      elementRevealEnabled: true,
      elementEffect: 'fade-up',
      blur: 4,
      yOffset: 14,
      duration: 0.55,
      stagger: 0.025,
      delay: 0,
      once: true,
      previewInEditor: true,
    },
  },
  {
    id: 'cinematic',
    name: 'Cinematográfico',
    description: 'Desfoque marcante e ritmo envolvente para marcas premium.',
    badge: 'Impacto',
    config: {
      enabled: true,
      preset: 'cinematic',
      textRevealEnabled: true,
      elementRevealEnabled: true,
      elementEffect: 'zoom-soft',
      blur: 14,
      yOffset: 34,
      duration: 0.95,
      stagger: 0.06,
      delay: 0.08,
      once: true,
      previewInEditor: true,
    },
  },
  {
    id: 'minimal-fade',
    name: 'Fade Minimalista',
    description: 'Transição limpa focada apenas em opacidade, sem desfoque.',
    badge: 'Clean',
    config: {
      enabled: true,
      preset: 'minimal-fade',
      textRevealEnabled: true,
      elementRevealEnabled: true,
      elementEffect: 'fade-in',
      blur: 0,
      yOffset: 8,
      duration: 0.5,
      stagger: 0.02,
      delay: 0,
      once: true,
      previewInEditor: true,
    },
  },
  {
    id: 'off',
    name: 'Sem animações',
    description: 'Exibição imediata e estática para todos os blocos.',
    badge: 'Estático',
    config: {
      enabled: false,
      preset: 'off',
      textRevealEnabled: false,
      elementRevealEnabled: false,
      elementEffect: 'none',
      blur: 0,
      yOffset: 0,
      duration: 0.5,
      stagger: 0.03,
      delay: 0,
      once: true,
      previewInEditor: false,
    },
  },
] as const;

export interface ElementCatalogItem {
  type: BuilderElementType;
  category: BuilderElementCategory;
  name: string;
  description: string;
  iconName: string;
  isSectionNative?: boolean;
  defaultSectionName: string;
}

export const BUILDER_ELEMENT_CATEGORY_LABELS: Record<BuilderElementCategory, string> = {
  structure: 'Estrutura da loja',
  commerce: 'Produtos e vendas',
  content: 'Conteúdo e apresentação',
  marketing: 'Marketing',
  organization: 'Organização',
};

export const BUILDER_ELEMENT_CATALOG: readonly ElementCatalogItem[] = [
  // Estrutura da loja
  {
    type: 'announcement_bar',
    category: 'structure',
    name: 'Barra de anúncios',
    description: 'Faixa fina no topo para avisos de entrega ou ofertas.',
    iconName: 'Megaphone',
    isSectionNative: true,
    defaultSectionName: 'Barra de Anúncios',
  },
  {
    type: 'store_header',
    category: 'structure',
    name: 'Cabeçalho',
    description: 'Logo, navegação, busca e botão de sacola.',
    iconName: 'PanelTop',
    isSectionNative: true,
    defaultSectionName: 'Cabeçalho da Loja',
  },
  {
    type: 'navigation_menu',
    category: 'structure',
    name: 'Menu de navegação',
    description: 'Links diretos para as páginas da sua loja.',
    iconName: 'Menu',
    defaultSectionName: 'Navegação',
  },
  {
    type: 'hero_banner',
    category: 'structure',
    name: 'Banner principal',
    description: 'Destaque principal com título, chamada e imagem.',
    iconName: 'Sparkles',
    isSectionNative: true,
    defaultSectionName: 'Banner Principal',
  },
  {
    type: 'breadcrumbs',
    category: 'structure',
    name: 'Breadcrumbs',
    description: 'Trilha de navegação indicando a página atual.',
    iconName: 'ChevronsRight',
    defaultSectionName: 'Trilha de Navegação',
  },
  {
    type: 'store_footer',
    category: 'structure',
    name: 'Rodapé',
    description: 'Informações institucionais, horários e contato.',
    iconName: 'PanelBottom',
    isSectionNative: true,
    defaultSectionName: 'Rodapé da Loja',
  },

  // Produtos e vendas
  {
    type: 'product_grid',
    category: 'commerce',
    name: 'Grade de produtos',
    description: 'Vitrine em grade conectada ao catálogo real da loja.',
    iconName: 'LayoutGrid',
    isSectionNative: true,
    defaultSectionName: 'Grade de Produtos',
  },
  {
    type: 'featured_product',
    category: 'commerce',
    name: 'Produto em destaque',
    description: 'Destaque editorial de um item real com compra rápida.',
    iconName: 'Star',
    isSectionNative: true,
    defaultSectionName: 'Produto em Destaque',
  },
  {
    type: 'product_list',
    category: 'commerce',
    name: 'Lista de produtos',
    description: 'Exibição horizontal detalhada ideal para cardápios.',
    iconName: 'List',
    isSectionNative: true,
    defaultSectionName: 'Lista de Produtos',
  },
  {
    type: 'category_showcase',
    category: 'commerce',
    name: 'Categorias',
    description: 'Navegação rápida pelas categorias reais ativas.',
    iconName: 'FolderOpen',
    isSectionNative: true,
    defaultSectionName: 'Categorias da Loja',
  },
  {
    type: 'bestsellers',
    category: 'commerce',
    name: 'Mais vendidos',
    description: 'Seleção automática dos produtos mais pedidos.',
    iconName: 'Flame',
    isSectionNative: true,
    defaultSectionName: 'Mais Vendidos',
  },
  {
    type: 'deals_showcase',
    category: 'commerce',
    name: 'Ofertas',
    description: 'Vitrine dedicada aos itens marcados em oferta.',
    iconName: 'Tag',
    isSectionNative: true,
    defaultSectionName: 'Ofertas Especiais',
  },
  {
    type: 'promo_products',
    category: 'commerce',
    name: 'Produtos em promoção',
    description: 'Produtos com preço promocional ativo no catálogo.',
    iconName: 'Percent',
    isSectionNative: true,
    defaultSectionName: 'Em Promoção',
  },
  {
    type: 'new_arrivals',
    category: 'commerce',
    name: 'Seção de novidades',
    description: 'Lançamentos e itens mais recentes da loja.',
    iconName: 'Sparkle',
    isSectionNative: true,
    defaultSectionName: 'Novidades',
  },
  {
    type: 'buy_button',
    category: 'commerce',
    name: 'Botão de compra',
    description: 'Botão de ação configurável para compra ou link.',
    iconName: 'ShoppingBag',
    defaultSectionName: 'Chamada de Compra',
  },

  // Conteúdo e apresentação
  {
    type: 'heading',
    category: 'content',
    name: 'Título',
    description: 'Título editável diretamente no canvas.',
    iconName: 'Heading',
    defaultSectionName: 'Título',
  },
  {
    type: 'text',
    category: 'content',
    name: 'Texto',
    description: 'Parágrafo descritivo ou institucional.',
    iconName: 'AlignLeft',
    defaultSectionName: 'Bloco de Texto',
  },
  {
    type: 'image',
    category: 'content',
    name: 'Imagem',
    description: 'Imagem com upload seguro, proporção e ajuste.',
    iconName: 'Image',
    defaultSectionName: 'Imagem',
  },
  {
    type: 'gallery',
    category: 'content',
    name: 'Galeria',
    description: 'Grade visual com múltiplas fotos da loja.',
    iconName: 'Images',
    isSectionNative: true,
    defaultSectionName: 'Galeria de Fotos',
  },
  {
    type: 'video',
    category: 'content',
    name: 'Vídeo',
    description: 'Destaque de vídeo institucional ou produto.',
    iconName: 'PlayCircle',
    defaultSectionName: 'Vídeo',
  },
  {
    type: 'promo_banner',
    category: 'content',
    name: 'Banner secundário',
    description: 'Banner visual para campanhas sazonais.',
    iconName: 'RectangleHorizontal',
    isSectionNative: true,
    defaultSectionName: 'Banner Promocional',
  },
  {
    type: 'reveal_text',
    category: 'content',
    name: 'Texto Animado (Fade In)',
    description: 'Frase de destaque com entrada palavra por palavra e efeito blur suave ao rolar.',
    iconName: 'Sparkles',
    isSectionNative: true,
    defaultSectionName: 'Texto Animado (Fade In)',
  },
  {
    type: 'testimonials',
    category: 'content',
    name: 'Depoimentos',
    description: 'Bloco de prova social editável.',
    iconName: 'Quote',
    isSectionNative: true,
    defaultSectionName: 'Depoimentos',
  },
  {
    type: 'reviews_showcase',
    category: 'content',
    name: 'Avaliações reais',
    description: 'Exibe avaliações aprovadas dos clientes da loja.',
    iconName: 'MessageSquareHeart',
    isSectionNative: true,
    defaultSectionName: 'Avaliações dos Clientes',
  },
  {
    type: 'faq',
    category: 'content',
    name: 'Perguntas frequentes',
    description: 'Acordeão de dúvidas sobre entrega e pagamento.',
    iconName: 'HelpCircle',
    isSectionNative: true,
    defaultSectionName: 'Perguntas Frequentes',
  },
  {
    type: 'about_store',
    category: 'content',
    name: 'Sobre a loja',
    description: 'História da marca, diferenciais e credibilidade.',
    iconName: 'Store',
    isSectionNative: true,
    defaultSectionName: 'Sobre Nós',
  },
  {
    type: 'contact_block',
    category: 'content',
    name: 'Contato',
    description: 'Endereço, WhatsApp e horários reais da loja.',
    iconName: 'Phone',
    isSectionNative: true,
    defaultSectionName: 'Contato e Localização',
  },

  // Marketing
  {
    type: 'promo_strip',
    category: 'marketing',
    name: 'Faixa promocional',
    description: 'Faixa de destaque com mensagem comercial.',
    iconName: 'Ticket',
    isSectionNative: true,
    defaultSectionName: 'Faixa Promocional',
  },
  {
    type: 'coupon_card',
    category: 'marketing',
    name: 'Cupom de desconto',
    description: 'Exibe cupons reais ativos da loja para copiar.',
    iconName: 'BadgePercent',
    isSectionNative: true,
    defaultSectionName: 'Cupons Ativos',
  },
  {
    type: 'offer_countdown',
    category: 'marketing',
    name: 'Contador de ofertas',
    description: 'Contagem regressiva configurável para campanhas.',
    iconName: 'Timer',
    isSectionNative: true,
    defaultSectionName: 'Oferta por Tempo Limitado',
  },
  {
    type: 'cta_block',
    category: 'marketing',
    name: 'Chamada para ação',
    description: 'Bloco de conversão com título, texto e botão.',
    iconName: 'MousePointerClick',
    isSectionNative: true,
    defaultSectionName: 'Chamada para Ação',
  },
  {
    type: 'store_benefits',
    category: 'marketing',
    name: 'Benefícios da loja',
    description: 'Destaques de entrega, pagamento e qualidade.',
    iconName: 'ShieldCheck',
    isSectionNative: true,
    defaultSectionName: 'Por que comprar conosco',
  },
  {
    type: 'social_links',
    category: 'marketing',
    name: 'Redes sociais',
    description: 'Atalhos para Instagram, WhatsApp e canais da loja.',
    iconName: 'Share2',
    defaultSectionName: 'Redes Sociais',
  },

  // Organização
  {
    type: 'columns',
    category: 'organization',
    name: 'Colunas',
    description: 'Seção organizada em 2 colunas lado a lado.',
    iconName: 'Columns2',
    isSectionNative: true,
    defaultSectionName: 'Colunas',
  },
  {
    type: 'container',
    category: 'organization',
    name: 'Container',
    description: 'Bloco estrutural com fundo e espaçamento próprios.',
    iconName: 'Square',
    isSectionNative: true,
    defaultSectionName: 'Container',
  },
  {
    type: 'spacer',
    category: 'organization',
    name: 'Espaçador',
    description: 'Respiro vertical ajustável entre blocos.',
    iconName: 'MoveVertical',
    defaultSectionName: 'Espaçador',
  },
  {
    type: 'divider',
    category: 'organization',
    name: 'Divisor',
    description: 'Linha horizontal sutil para separar conteúdos.',
    iconName: 'Minus',
    defaultSectionName: 'Divisor',
  },
  {
    type: 'grid_block',
    category: 'organization',
    name: 'Grade 3 colunas',
    description: 'Seção em grade para destacar diferenciais.',
    iconName: 'Grid3X3',
    isSectionNative: true,
    defaultSectionName: 'Grade de Conteúdo',
  },
  {
    type: 'custom_section',
    category: 'organization',
    name: 'Seção personalizada',
    description: 'Seção limpa pronta para receber elementos.',
    iconName: 'Layers',
    isSectionNative: true,
    defaultSectionName: 'Seção Personalizada',
  },
];

export function generateBuilderId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export function createElementNode(
  type: BuilderElementType,
  overrides: Partial<BuilderElementNode> = {}
): BuilderElementNode {
  const meta = BUILDER_ELEMENT_CATALOG.find((item) => item.type === type);
  const baseVisibility = { desktop: true, tablet: true, mobile: true };

  const defaultsByType: Partial<Record<BuilderElementType, { props: Record<string, unknown>; style?: BuilderElementNode['style'] }>> = {
    announcement_bar: {
      props: {
        text: 'Entrega rápida e pedido direto pelo WhatsApp — consulte condições para sua região',
        linkText: 'Ver ofertas',
        linkUrl: '#ofertas',
      },
      style: { textAlign: 'center', fontSize: 13, fontWeight: 600 },
    },
    store_header: {
      props: {
        showSearch: true,
        showCart: true,
        showNavigation: true,
        sticky: true,
      },
    },
    navigation_menu: {
      props: {
        showSystemPages: true,
      },
    },
    hero_banner: {
      props: {
        eyebrow: 'Coleção em destaque',
        title: 'Qualidade e praticidade no seu pedido online',
        subtitle: 'Explore nosso catálogo completo, escolha seus itens favoritos e finalize em segundos.',
        ctaText: 'Explorar catálogo',
        ctaLink: '#produtos',
        secondaryCtaText: 'Ver categorias',
        secondaryCtaLink: '#categorias',
        layout: 'split',
        imageUrl: '',
        useStoreBanners: true,
      },
      style: { textAlign: 'left', height: 420 },
    },
    breadcrumbs: {
      props: {
        homeLabel: 'Início',
      },
    },
    store_footer: {
      props: {
        showHours: true,
        showSocial: true,
        showAddress: true,
        copyrightNote: 'Todos os direitos reservados.',
      },
    },
    product_grid: {
      props: {
        title: 'Nossos Produtos',
        subtitle: 'Selecione um item para ver detalhes e adicionar à sacola.',
        showCategoryFilter: true,
        showSearchFilter: false,
        maxItems: 12,
        cardStyle: 'standard',
      },
    },
    featured_product: {
      props: {
        eyebrow: 'Escolha da casa',
        title: 'Destaque Especial',
        ctaText: 'Comprar agora',
        productId: '',
      },
    },
    product_list: {
      props: {
        title: 'Catálogo Completo',
        subtitle: 'Visualização em lista com descrição detalhada.',
        maxItems: 10,
      },
    },
    category_showcase: {
      props: {
        title: 'Navegue por Categorias',
        subtitle: 'Encontre rapidamente o que você procura.',
        displayStyle: 'cards',
      },
    },
    bestsellers: {
      props: {
        title: 'Mais Vendidos',
        subtitle: 'Os favoritos dos nossos clientes.',
        maxItems: 4,
      },
    },
    deals_showcase: {
      props: {
        title: 'Ofertas da Semana',
        subtitle: 'Itens com condições especiais por tempo limitado.',
        maxItems: 4,
      },
    },
    promo_products: {
      props: {
        title: 'Produtos em Promoção',
        subtitle: 'Aproveite descontos ativos no catálogo.',
        maxItems: 4,
      },
    },
    new_arrivals: {
      props: {
        title: 'Novidades',
        subtitle: 'Recém-chegados ao nosso catálogo.',
        maxItems: 4,
      },
    },
    buy_button: {
      props: {
        text: 'Fazer pedido agora',
        linkUrl: '#produtos',
        action: 'scroll',
      },
      style: {
        buttonShape: 'rounded',
        buttonSize: 'md',
        hoverEffect: 'lift',
      },
    },
    heading: {
      props: {
        text: 'Título da Seção',
        level: 'h2',
      },
      style: {
        fontSize: 30,
        fontWeight: 700,
        textAlign: 'left',
        lineHeight: 1.2,
      },
    },
    text: {
      props: {
        text: 'Adicione aqui uma descrição clara sobre os diferenciais da sua loja, prazos de entrega ou detalhes da coleção.',
      },
      style: {
        fontSize: 15,
        fontWeight: 400,
        textAlign: 'left',
        lineHeight: 1.6,
      },
    },
    reveal_text: {
      props: {
        eyebrow: 'DESTAQUE DA LOJA',
        text: 'Qualidade que se sente em cada detalhe do seu pedido.',
        subtitle: 'Feito com cuidado, entregue rápido e pensado para encantar você desde o primeiro clique.',
        size: 'display',
        align: 'center',
        blur: 10,
        yOffset: 24,
        duration: 0.8,
        stagger: 0.045,
        delay: 0.1,
        eyebrowColor: '',
      },
      style: {
        textAlign: 'center',
        paddingY: 36,
        paddingX: 16,
        borderRadius: 20,
      },
    },
    image: {
      props: {
        imageUrl: '',
        alt: 'Imagem institucional da loja',
        caption: '',
      },
      style: {
        aspectRatio: '16/9',
        objectFit: 'cover',
        objectPosition: 'center',
        borderRadius: 16,
      },
    },
    gallery: {
      props: {
        title: 'Galeria',
        columns: 3,
        images: [],
      },
    },
    video: {
      props: {
        title: 'Conheça nossa loja',
        videoUrl: '',
        posterUrl: '',
      },
      style: { aspectRatio: '16/9', borderRadius: 16 },
    },
    promo_banner: {
      props: {
        eyebrow: 'Campanha especial',
        title: 'Condições exclusivas para pedidos online',
        description: 'Monte sua sacola com praticidade e acompanhe seu pedido em tempo real.',
        ctaText: 'Aproveitar',
        ctaLink: '#produtos',
        imageUrl: '',
      },
      style: { borderRadius: 20 },
    },
    testimonials: {
      props: {
        title: 'O que dizem sobre nós',
        items: [
          {
            author: 'Cliente verificado',
            role: 'Pedido online',
            quote: 'Atendimento ágil, produtos bem embalados e entrega dentro do prazo combinado.',
          },
          {
            author: 'Cliente recorrente',
            role: 'Compra pelo WhatsApp',
            quote: 'Muito fácil escolher os itens pelo catálogo e acompanhar tudo sem complicação.',
          },
        ],
      },
    },
    reviews_showcase: {
      props: {
        title: 'Avaliações dos Clientes',
        subtitle: 'Opiniões reais de quem já comprou na loja.',
        maxItems: 3,
      },
    },
    faq: {
      props: {
        title: 'Perguntas Frequentes',
        items: [
          {
            question: 'Como funciona a entrega e a retirada?',
            answer: 'Você escolhe entre entrega no endereço informado ou retirada no balcão diretamente na finalização do pedido.',
          },
          {
            question: 'Quais formas de pagamento são aceitas?',
            answer: 'Aceitamos Pix, cartão e dinheiro conforme configurado pela loja no momento do pedido.',
          },
          {
            question: 'Como acompanho o status do meu pedido?',
            answer: 'Após finalizar, você recebe a confirmação e pode acompanhar cada atualização pelo link de rastreio.',
          },
        ],
      },
    },
    about_store: {
      props: {
        eyebrow: 'Nossa história',
        title: 'Feito com cuidado em cada detalhe',
        body: 'Nosso compromisso é entregar uma experiência de compra simples, transparente e confiável em cada pedido.',
        highlights: ['Atendimento dedicado', 'Produtos selecionados', 'Entrega acompanhada'],
      },
    },
    contact_block: {
      props: {
        title: 'Fale com a gente',
        subtitle: 'Tire dúvidas ou acompanhe seu pedido pelos nossos canais oficiais.',
        showWhatsappButton: true,
        showAddress: true,
        showHours: true,
      },
    },
    promo_strip: {
      props: {
        text: 'Peça diretamente pela loja oficial com atendimento prioritário',
        badge: 'Vantagem',
      },
    },
    coupon_card: {
      props: {
        title: 'Cupons Disponíveis',
        subtitle: 'Copie o código e utilize na finalização da sua compra.',
      },
    },
    offer_countdown: {
      props: {
        title: 'Oferta especial válida hoje',
        subtitle: 'Garanta os itens selecionados antes do encerramento da campanha.',
        hoursRemaining: 6,
        ctaText: 'Ver ofertas',
        ctaLink: '#produtos',
      },
    },
    cta_block: {
      props: {
        title: 'Pronto para fazer seu pedido?',
        subtitle: 'Navegue pelo catálogo atualizado e finalize em poucos cliques.',
        ctaText: 'Ver produtos',
        ctaLink: '#produtos',
      },
    },
    store_benefits: {
      props: {
        items: [
          { title: 'Pedido descomplicado', description: 'Escolha, personalize e finalize em menos de 1 minuto.' },
          { title: 'Atendimento direto', description: 'Suporte rápido e humano via WhatsApp oficial da loja.' },
          { title: 'Qualidade garantida', description: 'Seleção cuidadosa do preparo até chegar até você.' },
        ],
      },
    },
    social_links: {
      props: {
        title: 'Acompanhe nossas redes',
        instagramLabel: 'Instagram',
        whatsappLabel: 'WhatsApp',
      },
    },
    columns: {
      props: {
        leftTitle: 'Destaque 1',
        leftText: 'Personalize este conteúdo no painel de propriedades à direita.',
        rightTitle: 'Destaque 2',
        rightText: 'Combine textos, chamadas e imagens conforme o estilo da sua marca.',
      },
    },
    container: {
      props: {
        title: 'Container de Conteúdo',
        text: 'Bloco estrutural personalizável para destacar informações importantes.',
      },
    },
    spacer: {
      props: {},
      style: { height: 40 },
    },
    divider: {
      props: { thickness: 1 },
    },
    grid_block: {
      props: {
        items: [
          { title: 'Diferencial 1', description: 'Descreva um benefício ou destaque da sua marca.' },
          { title: 'Diferencial 2', description: 'Mostre informações sobre qualidade ou curadoria.' },
          { title: 'Diferencial 3', description: 'Explique prazos, atendimento ou garantias.' },
        ],
      },
    },
    custom_section: {
      props: {
        title: 'Nova Seção',
        text: 'Arraste elementos da biblioteca para personalizar esta área.',
      },
    },
  };

  const def = defaultsByType[type] ?? { props: {} };

  return {
    id: overrides.id ?? generateBuilderId('el'),
    type,
    label: overrides.label ?? meta?.name ?? type,
    hidden: overrides.hidden ?? false,
    locked: overrides.locked ?? false,
    visibility: overrides.visibility ?? baseVisibility,
    props: { ...def.props, ...(overrides.props ?? {}) },
    style: { ...(def.style ?? {}), ...(overrides.style ?? {}) },
  };
}

export function createSectionFromElement(
  type: BuilderElementType,
  overrides: Partial<BuilderSectionNode> = {}
): BuilderSectionNode {
  const meta = BUILDER_ELEMENT_CATALOG.find((item) => item.type === type);
  const isEdgeToEdge =
    type === 'announcement_bar' ||
    type === 'store_header' ||
    type === 'store_footer' ||
    type === 'promo_strip';

  return {
    id: overrides.id ?? generateBuilderId('sec'),
    name: overrides.name ?? meta?.defaultSectionName ?? 'Nova Seção',
    kind: type,
    hidden: overrides.hidden ?? false,
    locked: overrides.locked ?? (type === 'store_header' || type === 'store_footer'),
    visibility: overrides.visibility ?? { desktop: true, tablet: true, mobile: true },
    settings: {
      backgroundColor: 'transparent',
      backgroundImageUrl: null,
      backgroundOverlayOpacity: 0,
      paddingTop: isEdgeToEdge ? 0 : 28,
      paddingBottom: isEdgeToEdge ? 0 : 28,
      paddingX: isEdgeToEdge ? 0 : 20,
      width: isEdgeToEdge ? 'full' : 'contained',
      minHeight: 0,
      alignment: 'left',
      layout: 'stack',
      gap: 16,
      borderRadius: 0,
      borderBottom: false,
      ...(overrides.settings ?? {}),
    },
    elements: overrides.elements ?? [createElementNode(type)],
  };
}

export function duplicateSectionNode(section: BuilderSectionNode): BuilderSectionNode {
  return {
    ...section,
    id: generateBuilderId('sec'),
    name: `${section.name} (cópia)`,
    locked: false,
    settings: { ...section.settings },
    visibility: { ...section.visibility },
    elements: section.elements.map((el) => ({
      ...el,
      id: generateBuilderId('el'),
      props: JSON.parse(JSON.stringify(el.props)),
      style: { ...el.style },
      visibility: { ...el.visibility },
    })),
  };
}

export function createCustomBuilderPage(title: string, slug: string): BuilderPageNode {
  return {
    id: generateBuilderId('page'),
    slug,
    title,
    isSystem: false,
    seoDescription: `Página ${title}`,
    sections: [
      createSectionFromElement('store_header', { name: 'Cabeçalho' }),
      createSectionFromElement('breadcrumbs', { name: 'Trilha de Navegação', settings: { backgroundColor: 'transparent', paddingTop: 16, paddingBottom: 8, paddingX: 20, width: 'contained', alignment: 'left', layout: 'stack', gap: 8 } }),
      {
        id: generateBuilderId('sec'),
        name: 'Conteúdo Principal',
        kind: 'custom_section',
        hidden: false,
        locked: false,
        visibility: { desktop: true, tablet: true, mobile: true },
        settings: {
          backgroundColor: 'transparent',
          backgroundImageUrl: null,
          backgroundOverlayOpacity: 0,
          paddingTop: 32,
          paddingBottom: 40,
          paddingX: 20,
          width: 'contained',
          minHeight: 0,
          alignment: 'left',
          layout: 'stack',
          gap: 16,
        },
        elements: [
          createElementNode('heading', { props: { text: title, level: 'h1' } }),
          createElementNode('text', {
            props: {
              text: 'Personalize esta página adicionando seções de produtos, banners, depoimentos ou blocos de conteúdo da biblioteca à esquerda.',
            },
          }),
        ],
      },
      createSectionFromElement('store_footer', { name: 'Rodapé' }),
    ],
  };
}

export interface ColorPalettePreset {
  id: string;
  name: string;
  description: string;
  colors: BuilderColorTokens;
}

export const BUILDER_COLOR_PALETTES: readonly ColorPalettePreset[] = [
  {
    id: 'zap-classic',
    name: 'ZapStore Azul',
    description: 'Identidade padrão comercial limpa e confiável',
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
  },
  {
    id: 'atelier-warm',
    name: 'Atelier Areia',
    description: 'Editorial sofisticado em papel quente e grafite',
    colors: {
      primary: '#292524',
      secondary: '#78716C',
      accent: '#B45309',
      background: '#FAF8F5',
      surface: '#F3EFEA',
      textPrimary: '#1C1917',
      textSecondary: '#57534E',
      border: '#E7E5E4',
      success: '#15803D',
      warning: '#B45309',
      error: '#B91C1C',
    },
  },
  {
    id: 'noir-gold',
    name: 'Noir Premium',
    description: 'Alto contraste escuro com destaque champanhe',
    colors: {
      primary: '#D4A853',
      secondary: '#18181B',
      accent: '#EAB308',
      background: '#09090B',
      surface: '#141417',
      textPrimary: '#FAFAFA',
      textSecondary: '#A1A1AA',
      border: '#27272A',
      success: '#22C55E',
      warning: '#F59E0B',
      error: '#EF4444',
    },
  },
  {
    id: 'emerald-fresh',
    name: 'Verde Botânico',
    description: 'Natural, orgânico e acolhedor para gastronomia ou bem-estar',
    colors: {
      primary: '#047857',
      secondary: '#064E3B',
      accent: '#F59E0B',
      background: '#FFFFFF',
      surface: '#F0FDF4',
      textPrimary: '#052E16',
      textSecondary: '#3F6212',
      border: '#DCFCE7',
      success: '#16A34A',
      warning: '#D97706',
      error: '#DC2626',
    },
  },
  {
    id: 'terracotta-promo',
    name: 'Terracota Vibrante',
    description: 'Energia comercial quente com foco em conversão',
    colors: {
      primary: '#EA580C',
      secondary: '#1E293B',
      accent: '#FACC15',
      background: '#FFFDFB',
      surface: '#FFF7ED',
      textPrimary: '#1E293B',
      textSecondary: '#64748B',
      border: '#FED7AA',
      success: '#16A34A',
      warning: '#EA580C',
      error: '#DC2626',
    },
  },
  {
    id: 'tech-cobalt',
    name: 'Cobalt Tech',
    description: 'Precisão industrial para eletrônicos e varejo moderno',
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
  },
  {
    id: 'izakaya-noir',
    name: 'Izakaya Noir',
    description: 'Obsidiana profunda com brilho terracota quente para culinária japonesa',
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
  },
];

export interface TypographyPairingPreset {
  id: string;
  name: string;
  headingFont: BuilderTypographyTokens['headingFont'];
  bodyFont: BuilderTypographyTokens['bodyFont'];
  buttonFont: BuilderTypographyTokens['buttonFont'];
}

export const BUILDER_TYPOGRAPHY_PAIRINGS: readonly TypographyPairingPreset[] = [
  {
    id: 'modern-sans',
    name: 'Plus Jakarta + DM Sans',
    headingFont: 'Plus Jakarta Sans',
    bodyFont: 'DM Sans',
    buttonFont: 'Plus Jakarta Sans',
  },
  {
    id: 'editorial-serif',
    name: 'Playfair Display + Lora',
    headingFont: 'Playfair Display',
    bodyFont: 'Lora',
    buttonFont: 'DM Sans',
  },
  {
    id: 'luxury-cormorant',
    name: 'Cormorant + Manrope',
    headingFont: 'Cormorant Garamond',
    bodyFont: 'Manrope',
    buttonFont: 'Manrope',
  },
  {
    id: 'geometric-bold',
    name: 'Outfit + Plus Jakarta',
    headingFont: 'Outfit',
    bodyFont: 'Plus Jakarta Sans',
    buttonFont: 'Outfit',
  },
  {
    id: 'tech-grotesk',
    name: 'Space Grotesk + DM Sans',
    headingFont: 'Space Grotesk',
    bodyFont: 'DM Sans',
    buttonFont: 'Space Grotesk',
  },
  {
    id: 'izakaya-jost',
    name: 'Jost Editorial Light',
    headingFont: 'Jost',
    bodyFont: 'Jost',
    buttonFont: 'Jost',
  },
];
