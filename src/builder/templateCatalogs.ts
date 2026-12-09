import type { Banner, Category, Product, Review } from '../../packages/shared-types/index.ts';

export const TEMPLATE_HERO_IMAGES = {
  sneakers: '/src/assets/images/hero_sneaker_store_1796656266040.jpg',
  supplements: '/src/assets/images/hero_supplements_store_1796656267260.jpg',
  fashion: '/src/assets/images/hero_fashion_store_1796656267809.jpg',
  autoparts: '/src/assets/images/hero_autoparts_store_1796656267205.jpg',
  petshop: '/src/assets/images/hero_petshop_store_1796656269281.jpg',
  pizzeria: '/src/assets/images/hero_pizzeria_store_1796656269673.jpg',
  sushi: '/src/assets/images/hero_sushi_platter_1796832168632.jpg',
  sushiBanner: '/src/assets/images/banner_sushi_roll_1796832169135.jpg',
  sushiNigiri: '/src/assets/images/sushi_salmon_nigiri_1796832168633.jpg',
  sushiHossomaki: '/src/assets/images/sushi_hossomaki_set_1796832170002.jpg',
  sushiHotRoll: '/src/assets/images/sushi_hot_roll_1796832171104.jpg',
  sushiTemaki: '/src/assets/images/sushi_temaki_cone_1796832171292.jpg',
} as const;

type ArtworkMotif =
  | 'sneaker'
  | 'supplement'
  | 'apparel'
  | 'autopart'
  | 'pet'
  | 'pizza'
  | 'tech'
  | 'beauty'
  | 'watch'
  | 'decor'
  | 'appliance'
  | 'coffee'
  | 'bag';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function getMotifSvgPath(motif: ArtworkMotif, accent: string, ink: string): string {
  switch (motif) {
    case 'sneaker':
      return `
        <path d="M135 288 C168 286 196 248 228 214 L256 240 C286 266 322 254 352 246 C386 238 426 260 448 286 C460 300 462 320 446 328 L142 328 C122 328 118 302 135 288 Z" fill="${ink}" opacity="0.92"/>
        <path d="M126 326 L454 326 C460 326 462 342 448 346 L134 346 C120 346 118 326 126 326 Z" fill="${accent}"/>
        <path d="M236 266 L326 296" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round"/>
        <path d="M254 248 L272 256 M270 236 L288 244 M286 226 L304 234" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity="0.85"/>
      `;
    case 'supplement':
      return `
        <rect x="215" y="138" width="170" height="32" rx="10" fill="${ink}"/>
        <rect x="196" y="168" width="208" height="214" rx="28" fill="${ink}" opacity="0.94"/>
        <rect x="196" y="218" width="208" height="106" fill="${accent}"/>
        <rect x="228" y="246" width="144" height="14" rx="7" fill="#FFFFFF" opacity="0.92"/>
        <rect x="248" y="274" width="104" height="10" rx="5" fill="#FFFFFF" opacity="0.65"/>
        <rect x="268" y="296" width="64" height="10" rx="5" fill="#FFFFFF" opacity="0.45"/>
      `;
    case 'apparel':
      return `
        <path d="M235 152 L162 192 L188 242 L222 222 L222 372 L378 372 L378 222 L412 242 L438 192 L365 152 C348 176 252 176 235 152 Z" fill="${ink}" opacity="0.92"/>
        <path d="M262 152 C276 176 324 176 338 152" fill="none" stroke="${accent}" stroke-width="8" stroke-linecap="round"/>
        <rect x="256" y="232" width="88" height="10" rx="5" fill="${accent}" opacity="0.85"/>
        <rect x="274" y="254" width="52" height="8" rx="4" fill="#FFFFFF" opacity="0.5"/>
      `;
    case 'autopart':
      return `
        <circle cx="300" cy="264" r="108" fill="${ink}" opacity="0.94"/>
        <circle cx="300" cy="264" r="82" fill="none" stroke="#FFFFFF" stroke-width="6" stroke-dasharray="14 10" opacity="0.6"/>
        <circle cx="300" cy="264" r="42" fill="#E2E8F0" opacity="0.22"/>
        <circle cx="300" cy="264" r="22" fill="${ink}"/>
        <path d="M368 182 C406 208 424 252 414 300 L374 288 C380 258 370 232 344 214 Z" fill="${accent}"/>
      `;
    case 'pet':
      return `
        <ellipse cx="300" cy="316" rx="124" ry="44" fill="${ink}" opacity="0.9"/>
        <ellipse cx="300" cy="306" rx="94" ry="26" fill="${accent}" opacity="0.92"/>
        <circle cx="242" cy="216" r="20" fill="${accent}"/>
        <circle cx="282" cy="190" r="20" fill="${accent}"/>
        <circle cx="322" cy="190" r="20" fill="${accent}"/>
        <circle cx="362" cy="216" r="20" fill="${accent}"/>
        <path d="M254 256 C254 226 346 226 346 256 C346 278 326 286 300 280 C274 286 254 278 254 256 Z" fill="${ink}" opacity="0.92"/>
      `;
    case 'pizza':
      return `
        <circle cx="300" cy="264" r="114" fill="#C27834"/>
        <circle cx="300" cy="264" r="96" fill="${accent}"/>
        <circle cx="300" cy="264" r="84" fill="#FDE68A" opacity="0.92"/>
        <circle cx="264" cy="236" r="16" fill="#B91C1C"/>
        <circle cx="332" cy="232" r="16" fill="#B91C1C"/>
        <circle cx="298" cy="274" r="16" fill="#B91C1C"/>
        <circle cx="256" cy="296" r="14" fill="#B91C1C"/>
        <circle cx="342" cy="292" r="15" fill="#B91C1C"/>
        <ellipse cx="296" cy="236" rx="12" ry="6" transform="rotate(-24 296 236)" fill="#15803D"/>
        <ellipse cx="330" cy="266" rx="12" ry="6" transform="rotate(28 330 266)" fill="#15803D"/>
      `;
    case 'tech':
      return `
        <rect x="176" y="176" width="248" height="162" rx="18" fill="${ink}" opacity="0.95"/>
        <rect x="194" y="194" width="212" height="122" rx="10" fill="${accent}" opacity="0.24"/>
        <path d="M222 276 L268 232 L308 264 L374 214" fill="none" stroke="${accent}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
        <rect x="260" y="346" width="80" height="14" rx="7" fill="${ink}" opacity="0.8"/>
        <rect x="220" y="362" width="160" height="12" rx="6" fill="${accent}"/>
      `;
    case 'beauty':
      return `
        <rect x="272" y="142" width="56" height="44" rx="8" fill="${ink}"/>
        <rect x="252" y="186" width="96" height="18" rx="6" fill="${accent}"/>
        <rect x="226" y="204" width="148" height="172" rx="34" fill="${ink}" opacity="0.9"/>
        <rect x="248" y="246" width="104" height="86" rx="12" fill="#FFFFFF" opacity="0.9"/>
        <rect x="268" y="274" width="64" height="8" rx="4" fill="${accent}"/>
        <rect x="278" y="294" width="44" height="6" rx="3" fill="${ink}" opacity="0.45"/>
      `;
    case 'watch':
      return `
        <rect x="264" y="128" width="72" height="272" rx="16" fill="${ink}" opacity="0.88"/>
        <circle cx="300" cy="264" r="78" fill="#18181B" stroke="${accent}" stroke-width="10"/>
        <circle cx="300" cy="264" r="58" fill="#09090B"/>
        <line x1="300" y1="264" x2="300" y2="224" stroke="${accent}" stroke-width="5" stroke-linecap="round"/>
        <line x1="300" y1="264" x2="332" y2="278" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/>
        <circle cx="300" cy="264" r="6" fill="${accent}"/>
      `;
    case 'decor':
      return `
        <path d="M232 238 L368 238 L342 152 L258 152 Z" fill="${accent}"/>
        <rect x="294" y="238" width="12" height="114" fill="${ink}"/>
        <ellipse cx="300" cy="356" rx="64" ry="14" fill="${ink}" opacity="0.9"/>
      `;
    case 'appliance':
      return `
        <rect x="206" y="156" width="188" height="214" rx="26" fill="${ink}" opacity="0.93"/>
        <rect x="228" y="182" width="144" height="74" rx="14" fill="${accent}"/>
        <circle cx="300" cy="306" r="34" fill="#FFFFFF" opacity="0.16" stroke="#FFFFFF" stroke-width="5"/>
        <circle cx="300" cy="306" r="12" fill="${accent}"/>
      `;
    case 'coffee':
      return `
        <path d="M214 162 L386 162 L370 374 L230 374 Z" fill="${ink}" opacity="0.92"/>
        <rect x="236" y="218" width="128" height="84" rx="10" fill="${accent}"/>
        <circle cx="300" cy="260" r="22" fill="#FFFFFF" opacity="0.9"/>
        <path d="M294 242 C304 252 304 268 294 278" fill="none" stroke="${ink}" stroke-width="4" stroke-linecap="round"/>
      `;
    case 'bag':
    default:
      return `
        <path d="M254 196 C254 152 346 152 346 196" fill="none" stroke="${ink}" stroke-width="12" stroke-linecap="round"/>
        <rect x="204" y="196" width="192" height="176" rx="22" fill="${ink}" opacity="0.92"/>
        <rect x="204" y="246" width="192" height="58" fill="${accent}"/>
        <rect x="266" y="268" width="68" height="12" rx="6" fill="#FFFFFF" opacity="0.9"/>
      `;
  }
}

/**
 * Gera arte vetorial de estúdio 100% offline/resiliente (sem dependência externa)
 * para miniaturas de produtos e categorias dos catálogos de demonstração.
 */
export function buildStudioProductArt(options: {
  motif: ArtworkMotif;
  title: string;
  subtitle?: string;
  bgStart: string;
  bgEnd: string;
  accent: string;
  ink?: string;
  dark?: boolean;
}): string {
  const ink = options.ink || (options.dark ? '#F8FAFC' : '#111827');
  const labelColor = options.dark ? '#E2E8F0' : '#334155';
  const subColor = options.dark ? '#94A3B8' : '#64748B';
  const safeTitle = escapeXml(options.title.slice(0, 28));
  const safeSubtitle = escapeXml((options.subtitle || '').slice(0, 32));
  const motifSvg = getMotifSvgPath(options.motif, options.accent, ink);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 520" width="600" height="520">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${options.bgStart}"/>
        <stop offset="100%" stop-color="${options.bgEnd}"/>
      </linearGradient>
      <radialGradient id="glow" cx="50%" cy="44%" r="48%">
        <stop offset="0%" stop-color="${options.accent}" stop-opacity="0.22"/>
        <stop offset="100%" stop-color="${options.accent}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="600" height="520" fill="url(#bg)"/>
    <rect width="600" height="520" fill="url(#glow)"/>
    <ellipse cx="300" cy="382" rx="164" ry="20" fill="${ink}" opacity="0.1"/>
    ${motifSvg}
    <text x="300" y="446" text-anchor="middle" font-family="Plus Jakarta Sans, DM Sans, sans-serif" font-size="22" font-weight="700" fill="${labelColor}">${safeTitle}</text>
    ${safeSubtitle ? `<text x="300" y="476" text-anchor="middle" font-family="Plus Jakarta Sans, DM Sans, sans-serif" font-size="14" font-weight="600" letter-spacing="1.2" fill="${subColor}">${safeSubtitle}</text>` : ''}
  </svg>`;

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

export interface TemplateDemoCatalog {
  templateId: string;
  nicheLabel: string;
  demoStoreName: string;
  demoSegment: string;
  demoTagline: string;
  heroImageUrl: string;
  banners: Banner[];
  categories: Category[];
  products: Product[];
  reviews: Review[];
}

function makeCategories(
  storeId: string,
  items: Array<{ name: string; motif: ArtworkMotif; bgStart: string; bgEnd: string; accent: string; dark?: boolean }>
): Category[] {
  return items.map((item, idx) => ({
    id: `${storeId}-cat-${idx + 1}`,
    store_id: storeId,
    name: item.name,
    order_index: idx + 1,
    active: true,
    icon: buildStudioProductArt({
      motif: item.motif,
      title: item.name,
      bgStart: item.bgStart,
      bgEnd: item.bgEnd,
      accent: item.accent,
      dark: item.dark,
    }),
  }));
}

export const TEMPLATE_DEMO_CATALOGS: Record<string, TemplateDemoCatalog> = {
  // 1. LOJA DE TÊNIS & SNEAKERS
  'sneaker-drop-pro': {
    templateId: 'sneaker-drop-pro',
    nicheLabel: 'Tênis & Sneakers',
    demoStoreName: 'DropKicks Sneakers',
    demoSegment: 'Moda e Calçados',
    demoTagline: 'Drops originais, streetwear autêntico e numerações do 36 ao 45 com envio expresso.',
    heroImageUrl: TEMPLATE_HERO_IMAGES.sneakers,
    banners: [{ id: 'bn-snk-1', imageUrl: TEMPLATE_HERO_IMAGES.sneakers, active: true }],
    categories: makeCategories('demo-snk', [
      { name: 'Sneakers', motif: 'sneaker', bgStart: '#F8FAFC', bgEnd: '#E2E8F0', accent: '#DC2626' },
      { name: 'Corrida', motif: 'sneaker', bgStart: '#F1F5F9', bgEnd: '#E2E8F0', accent: '#111827' },
      { name: 'Basquete', motif: 'sneaker', bgStart: '#FEF2F2', bgEnd: '#E2E8F0', accent: '#B91C1C' },
      { name: 'Casual', motif: 'sneaker', bgStart: '#F8FAFC', bgEnd: '#EDE9E4', accent: '#0F172A' },
      { name: 'Acessórios', motif: 'bag', bgStart: '#F4F4F5', bgEnd: '#E4E4E7', accent: '#DC2626' },
    ]),
    products: [
      {
        id: 'snk-1',
        store_id: 'demo-snk',
        category: 'Sneakers',
        name: 'Aero Pulse Runner Crimson',
        brand: 'DropKicks',
        manufacturer: 'DropKicks Lab',
        badgeText: 'Lançamento',
        ref: 'SNK-401',
        description:
          'Cabedal em mesh respirável com sobreposições em camurça premium e entressola de dupla densidade para uso urbano.',
        price: 599.9,
        promotionPrice: 489.9,
        onOffer: true,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'sneaker',
          title: 'Aero Pulse Crimson',
          subtitle: '37 AO 44 · DROP EXCLUSIVO',
          bgStart: '#F8FAFC',
          bgEnd: '#E2E8F0',
          accent: '#DC2626',
        }),
        galleryUrls: [TEMPLATE_HERO_IMAGES.sneakers],
        modifiers: [
          {
            id: 'snk-color-1',
            name: 'Cor',
            min: 1,
            max: 1,
            displayType: 'color_swatch',
            options: [
              { id: 'c1', name: 'Branco / Carmesim', price: 0, colorHex: '#DC2626', inStock: true },
              { id: 'c2', name: 'Obsidian Black', price: 0, colorHex: '#111827', inStock: true },
              { id: 'c3', name: 'Sand Stone', price: 0, colorHex: '#D6C5B3', inStock: true },
            ],
          },
          {
            id: 'snk-size-1',
            name: 'Numeração',
            min: 1,
            max: 1,
            displayType: 'buttons',
            options: ['38', '39', '40', '41', '42', '43'].map((n) => ({
              id: `sz-${n}`,
              name: n,
              price: 0,
              inStock: true,
            })),
          },
        ],
      },
      {
        id: 'snk-2',
        store_id: 'demo-snk',
        category: 'Corrida',
        name: 'Carbon Stride Pro 3.0',
        brand: 'Velocita',
        manufacturer: 'Velocita Sport',
        badgeText: 'Placa de Carbono',
        ref: 'SNK-402',
        description:
          'Tênis de alta performance para corrida de rua com placa propulsora e espuma supercrítica ultraleve.',
        price: 749.9,
        promotionPrice: 629.9,
        onOffer: true,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'sneaker',
          title: 'Carbon Stride Pro',
          subtitle: 'PERFORMANCE RUNNING',
          bgStart: '#F1F5F9',
          bgEnd: '#DBEAFE',
          accent: '#1D4ED8',
        }),
        modifiers: [
          {
            id: 'snk-color-2',
            name: 'Cor',
            min: 1,
            max: 1,
            displayType: 'color_swatch',
            options: [
              { id: 'c1', name: 'Azul Cobalto', price: 0, colorHex: '#1D4ED8', inStock: true },
              { id: 'c2', name: 'Preto Grafite', price: 0, colorHex: '#1F2937', inStock: true },
            ],
          },
          {
            id: 'snk-size-2',
            name: 'Numeração',
            min: 1,
            max: 1,
            displayType: 'buttons',
            options: ['38', '39', '40', '41', '42', '44'].map((n) => ({
              id: `sz2-${n}`,
              name: n,
              price: 0,
              inStock: true,
            })),
          },
        ],
      },
      {
        id: 'snk-3',
        store_id: 'demo-snk',
        category: 'Basquete',
        name: 'Court Apex High OG',
        brand: 'DropKicks',
        manufacturer: 'DropKicks Lab',
        badgeText: 'Mais Vendido',
        ref: 'SNK-403',
        description:
          'Cano alto estruturado com couro legítimo, amortecimento responsivo no calcanhar e tração multidirecional.',
        price: 689.9,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'sneaker',
          title: 'Court Apex High OG',
          subtitle: 'COURO PREMIUM · CANO ALTO',
          bgStart: '#18181B',
          bgEnd: '#09090B',
          accent: '#EF4444',
          dark: true,
        }),
        modifiers: [
          {
            id: 'snk-color-3',
            name: 'Cor',
            min: 1,
            max: 1,
            displayType: 'color_swatch',
            options: [
              { id: 'c1', name: 'Bred Preto/Vermelho', price: 0, colorHex: '#B91C1C', inStock: true },
              { id: 'c2', name: 'Off-White Vintage', price: 0, colorHex: '#F3EFEA', inStock: true },
            ],
          },
          {
            id: 'snk-size-3',
            name: 'Numeração',
            min: 1,
            max: 1,
            displayType: 'buttons',
            options: ['39', '40', '41', '42', '43', '44'].map((n) => ({
              id: `sz3-${n}`,
              name: n,
              price: 0,
              inStock: true,
            })),
          },
        ],
      },
      {
        id: 'snk-4',
        store_id: 'demo-snk',
        category: 'Casual',
        name: 'Low Heritage Suede',
        brand: 'Urban Step',
        manufacturer: 'Urban Step Co.',
        ref: 'SNK-404',
        description:
          'Silhueta retrô versátil em camurça macia com solado caixa vulcanizado para acompanhar qualquer visual.',
        price: 429.9,
        promotionPrice: 369.9,
        onOffer: true,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'sneaker',
          title: 'Low Heritage Suede',
          subtitle: 'SILHUETA RETRÔ',
          bgStart: '#FAF7F2',
          bgEnd: '#E7E0D6',
          accent: '#78350F',
        }),
        modifiers: [
          {
            id: 'snk-color-4',
            name: 'Cor',
            min: 1,
            max: 1,
            displayType: 'color_swatch',
            options: [
              { id: 'c1', name: 'Caramelo Camurça', price: 0, colorHex: '#92400E', inStock: true },
              { id: 'c2', name: 'Branco Gelo', price: 0, colorHex: '#F1F5F9', inStock: true },
              { id: 'c3', name: 'Verde Musgo', price: 0, colorHex: '#365314', inStock: true },
            ],
          },
          {
            id: 'snk-size-4',
            name: 'Numeração',
            min: 1,
            max: 1,
            displayType: 'buttons',
            options: ['36', '37', '38', '39', '40', '41'].map((n) => ({
              id: `sz4-${n}`,
              name: n,
              price: 0,
              inStock: true,
            })),
          },
        ],
      },
      {
        id: 'snk-5',
        store_id: 'demo-snk',
        category: 'Acessórios',
        name: 'Kit Limpeza Sneaker Care + Escova',
        brand: 'DropKicks',
        ref: 'SNK-405',
        description:
          'Espuma limpadora biodegradável, escova de cerdas macias e flanela de microfibra para manter seus tênis novos.',
        price: 89.9,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'bag',
          title: 'Kit Sneaker Care',
          subtitle: 'LIMPEZA PROFISSIONAL',
          bgStart: '#F8FAFC',
          bgEnd: '#E2E8F0',
          accent: '#111827',
        }),
        modifiers: [],
      },
      {
        id: 'snk-6',
        store_id: 'demo-snk',
        category: 'Sneakers',
        name: 'Chunky Street Volt Edition',
        brand: 'Urban Step',
        badgeText: 'Edição Limitada',
        ref: 'SNK-406',
        description:
          'Design arrojado com solado tratorado e detalhes refletivos noturnos para máxima presença streetwear.',
        price: 549.9,
        promotionPrice: 459.9,
        onOffer: true,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'sneaker',
          title: 'Chunky Street Volt',
          subtitle: 'EDIÇÃO LIMITADA',
          bgStart: '#F4F4F5',
          bgEnd: '#D4D4D8',
          accent: '#EA580C',
        }),
        modifiers: [
          {
            id: 'snk-size-6',
            name: 'Numeração',
            min: 1,
            max: 1,
            displayType: 'buttons',
            options: ['38', '39', '40', '41', '42'].map((n) => ({
              id: `sz6-${n}`,
              name: n,
              price: 0,
              inStock: true,
            })),
          },
        ],
      },
    ],
    reviews: [
      {
        id: 'rev-snk-1',
        productId: 'snk-1',
        productName: 'Aero Pulse Runner Crimson',
        customerName: 'Lucas Andrade',
        rating: 5,
        comment: 'Original na caixa, acabamento impecável e chegou em 2 dias. O 41 vestiu perfeito!',
        createdAt: '2026-12-01T14:00:00.000Z',
      },
      {
        id: 'rev-snk-2',
        productId: 'snk-3',
        productName: 'Court Apex High OG',
        customerName: 'Thiago Mendes',
        rating: 5,
        comment: 'Couro de altíssima qualidade e muito confortável para usar o dia inteiro.',
        createdAt: '2026-12-03T18:30:00.000Z',
      },
    ],
  },

  // 2. SUPLEMENTOS & NUTRIÇÃO (ESTILO SHOPIFY)
  'shopify-commerce-pro': {
    templateId: 'shopify-commerce-pro',
    nicheLabel: 'Suplementos',
    demoStoreName: 'NutriForce Suplementos',
    demoSegment: 'Saúde e Suplementação',
    demoTagline: 'Proteínas puras, creatina monohidratada e pré-treinos com laudo aprovado e envio imediato.',
    heroImageUrl: TEMPLATE_HERO_IMAGES.supplements,
    banners: [{ id: 'bn-sup-1', imageUrl: TEMPLATE_HERO_IMAGES.supplements, active: true }],
    categories: makeCategories('demo-sup', [
      { name: 'Whey Protein', motif: 'supplement', bgStart: '#F0FDF4', bgEnd: '#DCFCE7', accent: '#166534' },
      { name: 'Creatina', motif: 'supplement', bgStart: '#F8FAFC', bgEnd: '#E2E8F0', accent: '#14532D' },
      { name: 'Pré-Treino', motif: 'supplement', bgStart: '#FEF3C7', bgEnd: '#FDE68A', accent: '#B45309' },
      { name: 'Vitaminas', motif: 'supplement', bgStart: '#EFF6FF', bgEnd: '#DBEAFE', accent: '#1D4ED8' },
      { name: 'Combos', motif: 'bag', bgStart: '#F0FDF4', bgEnd: '#E2E8F0', accent: '#15803D' },
    ]),
    products: [
      {
        id: 'sup-1',
        store_id: 'demo-sup',
        category: 'Whey Protein',
        name: '100% Whey Concentrado 900g',
        brand: 'NutriForce',
        manufacturer: 'NutriForce Lab',
        badgeText: 'Mais Vendido',
        ref: 'SUP-101',
        description:
          '24g de proteína por dose, baixo carboidrato, dissolução instantânea e matéria-prima importada com laudo.',
        price: 159.9,
        promotionPrice: 129.9,
        onOffer: true,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'supplement',
          title: '100% Whey Protein',
          subtitle: '900G · 24G PROTEÍNA/DOSE',
          bgStart: '#F7F8F7',
          bgEnd: '#DCFCE7',
          accent: '#166534',
        }),
        galleryUrls: [TEMPLATE_HERO_IMAGES.supplements],
        modifiers: [
          {
            id: 'sup-flavor-1',
            name: 'Sabor',
            min: 1,
            max: 1,
            displayType: 'color_swatch',
            options: [
              { id: 'f1', name: 'Chocolate Belga', price: 0, colorHex: '#5C3A21', inStock: true },
              { id: 'f2', name: 'Baunilha Cremosa', price: 0, colorHex: '#F3E5AB', inStock: true },
              { id: 'f3', name: 'Morango Silvestre', price: 0, colorHex: '#E11D48', inStock: true },
              { id: 'f4', name: 'Cookies & Cream', price: 0, colorHex: '#475569', inStock: true },
            ],
          },
          {
            id: 'sup-weight-1',
            name: 'Tamanho',
            min: 1,
            max: 1,
            displayType: 'buttons',
            options: [
              { id: 'w1', name: 'Refil 900g', price: 0, inStock: true },
              { id: 'w2', name: 'Pote 1,8kg', price: 110, inStock: true },
            ],
          },
        ],
      },
      {
        id: 'sup-2',
        store_id: 'demo-sup',
        category: 'Creatina',
        name: 'Creatina 100% Pura Monohidratada 300g',
        brand: 'NutriForce',
        manufacturer: 'NutriForce Lab',
        badgeText: 'Selo Pureza',
        ref: 'SUP-102',
        description:
          'Creatina micronizada 200 mesh sem aditivos para ganho de força, explosão muscular e recuperação.',
        price: 99.9,
        promotionPrice: 74.9,
        onOffer: true,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'supplement',
          title: 'Creatina Pura 300g',
          subtitle: 'MICRONIZADA · 100 DOSES',
          bgStart: '#F8FAFC',
          bgEnd: '#E2E8F0',
          accent: '#14532D',
        }),
        modifiers: [
          {
            id: 'sup-weight-2',
            name: 'Embalagem',
            min: 1,
            max: 1,
            displayType: 'buttons',
            options: [
              { id: 'cw1', name: '150g', price: 0, inStock: true },
              { id: 'cw2', name: '300g', price: 30, inStock: true },
            ],
          },
        ],
      },
      {
        id: 'sup-3',
        store_id: 'demo-sup',
        category: 'Pré-Treino',
        name: 'Pré-Treino Nitro Focus 300g',
        brand: 'PeakLab',
        manufacturer: 'PeakLab Nutrition',
        badgeText: 'Alta Energia',
        ref: 'SUP-103',
        description:
          'Fórmula com 2000mg beta-alanina, arginina, taurina e cafeína microencapsulada para foco extremo sem crash.',
        price: 119.9,
        promotionPrice: 94.9,
        onOffer: true,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'supplement',
          title: 'Nitro Focus 300g',
          subtitle: 'BETA-ALANINA + CAFEÍNA',
          bgStart: '#111827',
          bgEnd: '#0F172A',
          accent: '#F59E0B',
          dark: true,
        }),
        modifiers: [
          {
            id: 'sup-flavor-3',
            name: 'Sabor',
            min: 1,
            max: 1,
            displayType: 'color_swatch',
            options: [
              { id: 'pf1', name: 'Frutas Vermelhas', price: 0, colorHex: '#DC2626', inStock: true },
              { id: 'pf2', name: 'Limão Yuzu', price: 0, colorHex: '#84CC16', inStock: true },
              { id: 'pf3', name: 'Uva Roxa', price: 0, colorHex: '#7C3AED', inStock: true },
            ],
          },
        ],
      },
      {
        id: 'sup-4',
        store_id: 'demo-sup',
        category: 'Combos',
        name: 'Kit Massa Magra (Whey 900g + Creatina 150g)',
        brand: 'NutriForce',
        badgeText: 'Combo 20% OFF',
        ref: 'SUP-104',
        description:
          'O combo mais pedido para hipertrofia: proteína concentrada + creatina monohidratada + coqueteleira grátis.',
        price: 199.9,
        promotionPrice: 149.9,
        onOffer: true,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'supplement',
          title: 'Kit Whey + Creatina',
          subtitle: 'COQUETELEIRA GRÁTIS',
          bgStart: '#ECFDF5',
          bgEnd: '#D1FAE5',
          accent: '#15803D',
        }),
        modifiers: [
          {
            id: 'sup-flavor-4',
            name: 'Sabor do Whey',
            min: 1,
            max: 1,
            displayType: 'color_swatch',
            options: [
              { id: 'kf1', name: 'Chocolate', price: 0, colorHex: '#5C3A21', inStock: true },
              { id: 'kf2', name: 'Baunilha', price: 0, colorHex: '#EAB308', inStock: true },
              { id: 'kf3', name: 'Morango', price: 0, colorHex: '#E11D48', inStock: true },
            ],
          },
        ],
      },
      {
        id: 'sup-5',
        store_id: 'demo-sup',
        category: 'Vitaminas',
        name: 'Ômega 3 Ultra EPA/DHA 120 Cápsulas',
        brand: 'NutriForce',
        ref: 'SUP-105',
        description:
          'Óleo de peixe purificado livre de metais pesados com alta concentração de EPA e DHA para saúde cardiovascular.',
        price: 79.9,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'supplement',
          title: 'Ômega 3 Ultra',
          subtitle: '120 CÁPSULAS · EPA/DHA',
          bgStart: '#EFF6FF',
          bgEnd: '#DBEAFE',
          accent: '#1D4ED8',
        }),
        modifiers: [],
      },
      {
        id: 'sup-6',
        store_id: 'demo-sup',
        category: 'Whey Protein',
        name: 'Whey Isolado Zero Lactose 900g',
        brand: 'PeakLab',
        badgeText: 'Zero Lactose',
        ref: 'SUP-106',
        description:
          '27g de proteína isolada por dose com absorção ultra rápida e menos de 1g de carboidrato.',
        price: 239.9,
        promotionPrice: 209.9,
        onOffer: true,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'supplement',
          title: 'Whey Isolado Zero',
          subtitle: '27G PROTEÍNA · ZERO LACTOSE',
          bgStart: '#F8FAFC',
          bgEnd: '#E2E8F0',
          accent: '#166534',
        }),
        modifiers: [
          {
            id: 'sup-flavor-6',
            name: 'Sabor',
            min: 1,
            max: 1,
            displayType: 'color_swatch',
            options: [
              { id: 'if1', name: 'Cacau Intenso', price: 0, colorHex: '#3F2718', inStock: true },
              { id: 'if2', name: 'Baunilha Madagascar', price: 0, colorHex: '#F3E5AB', inStock: true },
            ],
          },
        ],
      },
    ],
    reviews: [
      {
        id: 'rev-sup-1',
        productId: 'sup-1',
        productName: '100% Whey Concentrado 900g',
        customerName: 'Calebe Fidelis',
        rating: 5,
        comment: 'Sabor chocolate belga excelente, dissolve fácil só com água e entrega super rápida.',
        createdAt: '2026-12-02T11:20:00.000Z',
      },
      {
        id: 'rev-sup-2',
        productId: 'sup-4',
        productName: 'Kit Massa Magra',
        customerName: 'Marina Costa',
        rating: 5,
        comment: 'Melhor custo-benefício! Já é a terceira vez que compro o kit e sempre vem lacrado.',
        createdAt: '2026-12-04T16:10:00.000Z',
      },
    ],
  },

  // 3. MODA & ROUPAS D2C
  'fashion-lookbook-d2c': {
    templateId: 'fashion-lookbook-d2c',
    nicheLabel: 'Roupas & Moda',
    demoStoreName: 'Atelier Urbano Moda',
    demoSegment: 'Moda e Vestuário',
    demoTagline: 'Peças atemporais em algodão pesado, linho natural e alfaiataria urbana com caimento impecável.',
    heroImageUrl: TEMPLATE_HERO_IMAGES.fashion,
    banners: [{ id: 'bn-fsh-1', imageUrl: TEMPLATE_HERO_IMAGES.fashion, active: true }],
    categories: makeCategories('demo-fsh', [
      { name: 'Jaquetas', motif: 'apparel', bgStart: '#FAF8F5', bgEnd: '#EAE4DC', accent: '#18181B' },
      { name: 'Camisetas', motif: 'apparel', bgStart: '#F5F5F4', bgEnd: '#E7E5E4', accent: '#A16207' },
      { name: 'Calças', motif: 'apparel', bgStart: '#F8FAFC', bgEnd: '#E2E8F0', accent: '#334155' },
      { name: 'Alfaiataria', motif: 'apparel', bgStart: '#FAF7F2', bgEnd: '#E5DDD2', accent: '#44403C' },
      { name: 'Acessórios', motif: 'bag', bgStart: '#F5F5F4', bgEnd: '#E7E5E4', accent: '#18181B' },
    ]),
    products: [
      {
        id: 'fsh-1',
        store_id: 'demo-fsh',
        category: 'Jaquetas',
        name: 'Jaqueta Bomber Linho Estruturado',
        brand: 'Atelier Urbano',
        badgeText: 'Nova Coleção',
        ref: 'MOD-201',
        description:
          'Confeccionada em linho encorpado com forro em algodão acetinado, zíper metálico escovado e punhos em ribana.',
        price: 389.9,
        promotionPrice: 329.9,
        onOffer: true,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'apparel',
          title: 'Jaqueta Bomber Linho',
          subtitle: 'LINHO NATURAL · P AO GG',
          bgStart: '#FAF8F5',
          bgEnd: '#EAE4DC',
          accent: '#A16207',
        }),
        galleryUrls: [TEMPLATE_HERO_IMAGES.fashion],
        modifiers: [
          {
            id: 'fsh-color-1',
            name: 'Cor',
            min: 1,
            max: 1,
            displayType: 'color_swatch',
            options: [
              { id: 'fc1', name: 'Areia Natural', price: 0, colorHex: '#D6C7B2', inStock: true },
              { id: 'fc2', name: 'Preto Carvão', price: 0, colorHex: '#18181B', inStock: true },
              { id: 'fc3', name: 'Verde Oliva', price: 0, colorHex: '#4D5D46', inStock: true },
            ],
          },
          {
            id: 'fsh-size-1',
            name: 'Tamanho',
            min: 1,
            max: 1,
            displayType: 'buttons',
            options: ['P', 'M', 'G', 'GG'].map((sz) => ({
              id: `fsz-${sz}`,
              name: sz,
              price: 0,
              inStock: true,
            })),
          },
        ],
      },
      {
        id: 'fsh-2',
        store_id: 'demo-fsh',
        category: 'Camisetas',
        name: 'Camiseta Oversized Heavy Cotton 280g',
        brand: 'Atelier Urbano',
        badgeText: 'Mais Vendida',
        ref: 'MOD-202',
        description:
          'Malha 100% algodão penteado de gramatura alta (280g/m²), gola canelada firme e modelagem boxy moderna.',
        price: 149.9,
        promotionPrice: 119.9,
        onOffer: true,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'apparel',
          title: 'Oversized Heavy 280g',
          subtitle: '100% ALGODÃO PENTEADO',
          bgStart: '#F5F5F4',
          bgEnd: '#E7E5E4',
          accent: '#18181B',
        }),
        modifiers: [
          {
            id: 'fsh-color-2',
            name: 'Cor',
            min: 1,
            max: 1,
            displayType: 'color_swatch',
            options: [
              { id: 'fc21', name: 'Off-White', price: 0, colorHex: '#F5F3EF', inStock: true },
              { id: 'fc22', name: 'Preto Lavado', price: 0, colorHex: '#27272A', inStock: true },
              { id: 'fc23', name: 'Fendi', price: 0, colorHex: '#A89F91', inStock: true },
            ],
          },
          {
            id: 'fsh-size-2',
            name: 'Tamanho',
            min: 1,
            max: 1,
            displayType: 'buttons',
            options: ['P', 'M', 'G', 'GG'].map((sz) => ({
              id: `fsz2-${sz}`,
              name: sz,
              price: 0,
              inStock: true,
            })),
          },
        ],
      },
      {
        id: 'fsh-3',
        store_id: 'demo-fsh',
        category: 'Alfaiataria',
        name: 'Sobretudo Lã Batida Grafite',
        brand: 'Atelier Urbano',
        badgeText: 'Assinatura',
        ref: 'MOD-203',
        description:
          'Corte de alfaiataria estruturado com abotoamento duplo, bolsos embutidos e toque macio térmico.',
        price: 649.9,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'apparel',
          title: 'Sobretudo Lã Grafite',
          subtitle: 'ALFAIATARIA PREMIUM',
          bgStart: '#F4F4F5',
          bgEnd: '#D4D4D8',
          accent: '#3F3F46',
        }),
        modifiers: [
          {
            id: 'fsh-size-3',
            name: 'Tamanho',
            min: 1,
            max: 1,
            displayType: 'buttons',
            options: ['P', 'M', 'G', 'GG'].map((sz) => ({
              id: `fsz3-${sz}`,
              name: sz,
              price: 0,
              inStock: true,
            })),
          },
        ],
      },
      {
        id: 'fsh-4',
        store_id: 'demo-fsh',
        category: 'Calças',
        name: 'Calça Alfaiataria Reta Pregas',
        brand: 'Atelier Urbano',
        ref: 'MOD-204',
        description:
          'Modelagem reta contemporânea com pregas frontais, cós estruturado e tecido que não amassa com facilidade.',
        price: 259.9,
        promotionPrice: 219.9,
        onOffer: true,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'apparel',
          title: 'Calça Reta Alfaiataria',
          subtitle: 'CAIMENTO IMPECÁVEL',
          bgStart: '#FAF7F2',
          bgEnd: '#E5DDD2',
          accent: '#78716C',
        }),
        modifiers: [
          {
            id: 'fsh-color-4',
            name: 'Cor',
            min: 1,
            max: 1,
            displayType: 'color_swatch',
            options: [
              { id: 'fc41', name: 'Preto', price: 0, colorHex: '#18181B', inStock: true },
              { id: 'fc42', name: 'Bege Aveia', price: 0, colorHex: '#D6CFC2', inStock: true },
            ],
          },
          {
            id: 'fsh-size-4',
            name: 'Tamanho',
            min: 1,
            max: 1,
            displayType: 'buttons',
            options: ['38', '40', '42', '44'].map((sz) => ({
              id: `fsz4-${sz}`,
              name: sz,
              price: 0,
              inStock: true,
            })),
          },
        ],
      },
      {
        id: 'fsh-5',
        store_id: 'demo-fsh',
        category: 'Acessórios',
        name: 'Tote Bag Lona Pesada Minimal',
        brand: 'Atelier Urbano',
        ref: 'MOD-205',
        description:
          'Bolsa estruturada em lona 100% algodão com compartimento interno acolchoado para notebook de até 16".',
        price: 179.9,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'bag',
          title: 'Tote Bag Minimal',
          subtitle: 'LONA PESADA · NOTEBOOK 16"',
          bgStart: '#FAF8F5',
          bgEnd: '#E7E5E4',
          accent: '#A16207',
        }),
        modifiers: [],
      },
    ],
    reviews: [
      {
        id: 'rev-fsh-1',
        productId: 'fsh-2',
        productName: 'Camiseta Oversized Heavy Cotton 280g',
        customerName: 'Beatriz Alencar',
        rating: 5,
        comment: 'Tecido encorpado maravilhoso, não fica transparente e a gola mantém o formato perfeito.',
        createdAt: '2026-12-03T10:15:00.000Z',
      },
    ],
  },

  // 4. AUTOPEÇAS & ACESSÓRIOS AUTOMOTIVOS
  'autoparts-pro': {
    templateId: 'autoparts-pro',
    nicheLabel: 'Autopeças',
    demoStoreName: 'TurboPeças Auto',
    demoSegment: 'Automotivo e Autopeças',
    demoTagline: 'Peças originais, freios de performance, iluminação Full LED e revisões com garantia de fábrica.',
    heroImageUrl: TEMPLATE_HERO_IMAGES.autoparts,
    banners: [{ id: 'bn-auto-1', imageUrl: TEMPLATE_HERO_IMAGES.autoparts, active: true }],
    categories: makeCategories('demo-auto', [
      { name: 'Freios', motif: 'autopart', bgStart: '#F8FAFC', bgEnd: '#E2E8F0', accent: '#DC2626' },
      { name: 'Iluminação LED', motif: 'autopart', bgStart: '#EFF6FF', bgEnd: '#DBEAFE', accent: '#1D4ED8' },
      { name: 'Motor & Filtros', motif: 'autopart', bgStart: '#F1F5F9', bgEnd: '#CBD5E1', accent: '#0F172A' },
      { name: 'Rodas & Suspensão', motif: 'autopart', bgStart: '#18181B', bgEnd: '#0F172A', accent: '#EF4444', dark: true },
      { name: 'Acessórios', motif: 'bag', bgStart: '#F8FAFC', bgEnd: '#E2E8F0', accent: '#334155' },
    ]),
    products: [
      {
        id: 'aut-1',
        store_id: 'demo-auto',
        category: 'Freios',
        name: 'Par Discos de Freio Perfurados + Pastilhas Cerâmica',
        brand: 'BremboLine',
        manufacturer: 'BremboLine Performance',
        badgeText: 'Mais Vendido',
        ref: 'AUT-501',
        description:
          'Disco ventilado e perfurado para dissipação térmica superior acompanhado de jogo de pastilhas cerâmicas sem ruído.',
        price: 689.9,
        promotionPrice: 579.9,
        onOffer: true,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'autopart',
          title: 'Kit Freio Perfurado',
          subtitle: 'DISCO VENTILADO + CERÂMICA',
          bgStart: '#111827',
          bgEnd: '#0F172A',
          accent: '#DC2626',
          dark: true,
        }),
        galleryUrls: [TEMPLATE_HERO_IMAGES.autoparts],
        modifiers: [
          {
            id: 'aut-fit-1',
            name: 'Aplicação',
            min: 1,
            max: 1,
            displayType: 'buttons',
            options: [
              { id: 'af1', name: 'Dianteiro 280mm', price: 0, inStock: true },
              { id: 'af2', name: 'Dianteiro 312mm (SUV/Turbo)', price: 110, inStock: true },
            ],
          },
          {
            id: 'aut-pin-1',
            name: 'Acabamento',
            min: 1,
            max: 1,
            displayType: 'color_swatch',
            options: [
              { id: 'ac1', name: 'Aço Alto Carbono', price: 0, colorHex: '#94A3B8', inStock: true },
              { id: 'ac2', name: 'Anti-Corrosão Preto', price: 35, colorHex: '#18181B', inStock: true },
            ],
          },
        ],
      },
      {
        id: 'aut-2',
        store_id: 'demo-auto',
        category: 'Iluminação LED',
        name: 'Kit Farol Ultra LED 6000K Canbus 12000 Lumens',
        brand: 'LumenAuto',
        manufacturer: 'LumenAuto Tech',
        badgeText: 'Sem Erro Painel',
        ref: 'AUT-502',
        description:
          'Foco preciso com linha de corte projetor, cooler silencioso em alumínio aeronáutico e proteção IP68.',
        price: 259.9,
        promotionPrice: 199.9,
        onOffer: true,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'autopart',
          title: 'Kit Ultra LED 6000K',
          subtitle: 'CANBUS · 12000 LUMENS',
          bgStart: '#EFF6FF',
          bgEnd: '#DBEAFE',
          accent: '#1D4ED8',
        }),
        modifiers: [
          {
            id: 'aut-bulb-2',
            name: 'Conector',
            min: 1,
            max: 1,
            displayType: 'buttons',
            options: ['H4', 'H7', 'H11', 'HB4'].map((c) => ({
              id: `cb-${c}`,
              name: c,
              price: 0,
              inStock: true,
            })),
          },
        ],
      },
      {
        id: 'aut-3',
        store_id: 'demo-auto',
        category: 'Motor & Filtros',
        name: 'Kit Revisão Óleo 5W30 Sintético 4L + Filtros',
        brand: 'LubriPro',
        manufacturer: 'LubriPro Brasil',
        badgeText: 'Revisão Completa',
        ref: 'AUT-503',
        description:
          '4 litros de óleo 100% sintético API SP + filtro de óleo, filtro de ar do motor e filtro de cabine.',
        price: 319.9,
        promotionPrice: 269.9,
        onOffer: true,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'autopart',
          title: 'Kit Revisão 5W30',
          subtitle: '4L SINTÉTICO + 3 FILTROS',
          bgStart: '#F8FAFC',
          bgEnd: '#E2E8F0',
          accent: '#0F172A',
        }),
        modifiers: [
          {
            id: 'aut-oil-3',
            name: 'Viscosidade',
            min: 1,
            max: 1,
            displayType: 'buttons',
            options: ['0W20', '5W30', '5W40'].map((v) => ({
              id: `ov-${v}`,
              name: v,
              price: 0,
              inStock: true,
            })),
          },
        ],
      },
      {
        id: 'aut-4',
        store_id: 'demo-auto',
        category: 'Rodas & Suspensão',
        name: 'Jogo 4 Rodas Esportivas Aro 18 Liga Leve',
        brand: 'ForgeWheel',
        badgeText: 'Envio Transportadora',
        ref: 'AUT-504',
        description:
          'Rodas forjadas leves com acabamento em pintura eletrostática, certificação INMETRO e bicos inclusos.',
        price: 3890.0,
        promotionPrice: 3490.0,
        onOffer: true,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'autopart',
          title: 'Jogo Rodas Aro 18',
          subtitle: 'LIGA LEVE FORJADA · INMETRO',
          bgStart: '#18181B',
          bgEnd: '#09090B',
          accent: '#DC2626',
          dark: true,
        }),
        modifiers: [
          {
            id: 'aut-wheel-color',
            name: 'Cor da Roda',
            min: 1,
            max: 1,
            displayType: 'color_swatch',
            options: [
              { id: 'wc1', name: 'Preto Acetinado', price: 0, colorHex: '#18181B', inStock: true },
              { id: 'wc2', name: 'Grafite Diamantado', price: 0, colorHex: '#64748B', inStock: true },
              { id: 'wc3', name: 'Bronze Sport', price: 150, colorHex: '#92400E', inStock: true },
            ],
          },
          {
            id: 'aut-fura',
            name: 'Furação',
            min: 1,
            max: 1,
            displayType: 'buttons',
            options: ['4x100', '5x100', '5x112', '5x114'].map((f) => ({
              id: `fr-${f}`,
              name: f,
              price: 0,
              inStock: true,
            })),
          },
        ],
      },
      {
        id: 'aut-5',
        store_id: 'demo-auto',
        category: 'Acessórios',
        name: 'Jogo Tapetes Bandeja PVC 3D Sob Medida',
        brand: 'TurboPeças',
        ref: 'AUT-505',
        description:
          'Proteção total contra líquidos e lama com bordas elevadas e encaixe original antiderrapante.',
        price: 229.9,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'bag',
          title: 'Tapetes Bandeja 3D',
          subtitle: 'IMPERMEÁVEL SOB MEDIDA',
          bgStart: '#F1F5F9',
          bgEnd: '#E2E8F0',
          accent: '#DC2626',
        }),
        modifiers: [],
      },
    ],
    reviews: [
      {
        id: 'rev-aut-1',
        productId: 'aut-1',
        productName: 'Par Discos de Freio Perfurados + Pastilhas Cerâmica',
        customerName: 'Rafael Nogueira',
        rating: 5,
        comment: 'Frenagem mudou da água para o vinho, zero chiado e o atendimento tirou minha dúvida de compatibilidade no WhatsApp.',
        createdAt: '2026-12-01T09:40:00.000Z',
      },
    ],
  },

  // 5. PET SHOP & CARE
  'petshop-care': {
    templateId: 'petshop-care',
    nicheLabel: 'Pet Shop',
    demoStoreName: 'Patas & Cia Pet Shop',
    demoSegment: 'Pet Shop e Veterinária',
    demoTagline: 'Rações Super Premium, camas ortopédicas, higiene natural e entrega rápida no mesmo dia.',
    heroImageUrl: TEMPLATE_HERO_IMAGES.petshop,
    banners: [{ id: 'bn-pet-1', imageUrl: TEMPLATE_HERO_IMAGES.petshop, active: true }],
    categories: makeCategories('demo-pet', [
      { name: 'Rações', motif: 'pet', bgStart: '#FFFBEB', bgEnd: '#FEF3C7', accent: '#D97706' },
      { name: 'Camas & Conforto', motif: 'pet', bgStart: '#F0FDFA', bgEnd: '#CCFBF1', accent: '#0F766E' },
      { name: 'Brinquedos', motif: 'pet', bgStart: '#FEF2F2', bgEnd: '#FEE2E2', accent: '#EA580C' },
      { name: 'Higiene & Banho', motif: 'beauty', bgStart: '#EFF6FF', bgEnd: '#DBEAFE', accent: '#0284C7' },
      { name: 'Passeio', motif: 'bag', bgStart: '#FAF7F2', bgEnd: '#EDE9E4', accent: '#B45309' },
    ]),
    products: [
      {
        id: 'pet-1',
        store_id: 'demo-pet',
        category: 'Rações',
        name: 'Ração Super Premium Salmão & Arroz Integral',
        brand: 'BioPata',
        manufacturer: 'BioPata Nutrição',
        badgeText: 'Sem Corantes',
        ref: 'PET-301',
        description:
          'Alimento completo rico em Ômega 3 e 6 para pelagem brilhante, articulações fortes e digestão sensível.',
        price: 229.9,
        promotionPrice: 194.9,
        onOffer: true,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'pet',
          title: 'Ração Super Premium',
          subtitle: 'SALMÃO & ARROZ INTEGRAL',
          bgStart: '#FFFBEB',
          bgEnd: '#FEF3C7',
          accent: '#D97706',
        }),
        galleryUrls: [TEMPLATE_HERO_IMAGES.petshop],
        modifiers: [
          {
            id: 'pet-weight-1',
            name: 'Embalagem',
            min: 1,
            max: 1,
            displayType: 'buttons',
            options: [
              { id: 'pw1', name: '3kg (Porte P)', price: 0, inStock: true },
              { id: 'pw2', name: '10,1kg (Porte M)', price: 120, inStock: true },
              { id: 'pw3', name: '15kg (Porte G)', price: 185, inStock: true },
            ],
          },
        ],
      },
      {
        id: 'pet-2',
        store_id: 'demo-pet',
        category: 'Camas & Conforto',
        name: 'Cama Ortopédica Linho Capa Removível',
        brand: 'Patas & Cia',
        badgeText: 'Mais Vendida',
        ref: 'PET-302',
        description:
          'Espuma viscoelástica de alta densidade que protege a coluna do seu pet, com zíper para lavagem na máquina.',
        price: 289.9,
        promotionPrice: 239.9,
        onOffer: true,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'pet',
          title: 'Cama Ortopédica Linho',
          subtitle: 'ESPUMA VISCOELÁSTICA',
          bgStart: '#F0FDFA',
          bgEnd: '#CCFBF1',
          accent: '#0F766E',
        }),
        modifiers: [
          {
            id: 'pet-color-2',
            name: 'Cor',
            min: 1,
            max: 1,
            displayType: 'color_swatch',
            options: [
              { id: 'pc1', name: 'Bege Linho', price: 0, colorHex: '#D6C7B2', inStock: true },
              { id: 'pc2', name: 'Cinza Grafite', price: 0, colorHex: '#475569', inStock: true },
              { id: 'pc3', name: 'Verde Sálvia', price: 0, colorHex: '#0F766E', inStock: true },
            ],
          },
          {
            id: 'pet-size-2',
            name: 'Tamanho',
            min: 1,
            max: 1,
            displayType: 'buttons',
            options: [
              { id: 'ps1', name: 'P (até 8kg)', price: 0, inStock: true },
              { id: 'ps2', name: 'M (até 20kg)', price: 45, inStock: true },
              { id: 'ps3', name: 'G (até 40kg)', price: 90, inStock: true },
            ],
          },
        ],
      },
      {
        id: 'pet-3',
        store_id: 'demo-pet',
        category: 'Passeio',
        name: 'Peitoral Ergonomik + Guia Amortecida',
        brand: 'WalkPet',
        ref: 'PET-303',
        description:
          'Distribui a pressão sem forçar o pescoço, fivelas com trava de segurança e faixas refletivas.',
        price: 119.9,
        promotionPrice: 96.9,
        onOffer: true,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'bag',
          title: 'Peitoral + Guia',
          subtitle: 'TRAVA DE SEGURANÇA',
          bgStart: '#FAF7F2',
          bgEnd: '#FDE68A',
          accent: '#B45309',
        }),
        modifiers: [
          {
            id: 'pet-color-3',
            name: 'Cor',
            min: 1,
            max: 1,
            displayType: 'color_swatch',
            options: [
              { id: 'p3c1', name: 'Caramelo', price: 0, colorHex: '#B45309', inStock: true },
              { id: 'p3c2', name: 'Verde Petróleo', price: 0, colorHex: '#0F766E', inStock: true },
              { id: 'p3c3', name: 'Terracota', price: 0, colorHex: '#C2410C', inStock: true },
            ],
          },
        ],
      },
      {
        id: 'pet-4',
        store_id: 'demo-pet',
        category: 'Higiene & Banho',
        name: 'Shampoo Hipoalergênico Aveia & Camomila 500ml',
        brand: 'BioPata',
        ref: 'PET-304',
        description:
          'Limpeza suave com pH balanceado para cães e gatos de pele sensível, perfume suave e sem sulfatos.',
        price: 54.9,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'beauty',
          title: 'Shampoo Aveia 500ml',
          subtitle: 'HIPOALERGÊNICO · PH NEUTRO',
          bgStart: '#EFF6FF',
          bgEnd: '#DBEAFE',
          accent: '#0284C7',
        }),
        modifiers: [],
      },
      {
        id: 'pet-5',
        store_id: 'demo-pet',
        category: 'Brinquedos',
        name: 'Kit Comedouro Duplo Cerâmica + Mordedor Corda',
        brand: 'Patas & Cia',
        badgeText: 'Kit Especial',
        ref: 'PET-305',
        description:
          'Tigelas pesadas em cerâmica esmaltada que não viram, base em madeira natural e corda trançada resistente.',
        price: 139.9,
        promotionPrice: 114.9,
        onOffer: true,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'pet',
          title: 'Comedouro Cerâmica',
          subtitle: 'BASE MADEIRA + MORDEDOR',
          bgStart: '#FAF7F2',
          bgEnd: '#E7E0D6',
          accent: '#D97706',
        }),
        modifiers: [],
      },
    ],
    reviews: [
      {
        id: 'rev-pet-1',
        productId: 'pet-2',
        productName: 'Cama Ortopédica Linho',
        customerName: 'Juliana Ribeiro',
        rating: 5,
        comment: 'Meu Golden amou a cama G! Super fácil de tirar a capa para lavar e muito bonita na sala.',
        createdAt: '2026-12-03T15:00:00.000Z',
      },
    ],
  },

  // 6. PIZZARIA ARTESANAL
  'pizzaria-forno': {
    templateId: 'pizzaria-forno',
    nicheLabel: 'Pizzaria',
    demoStoreName: 'Forno Vivo Pizzaria',
    demoSegment: 'Pizzaria e Gastronomia',
    demoTagline: 'Massa de fermentação natural 48h, molho de tomate italiano e forno a lenha quentinho na sua mesa.',
    heroImageUrl: TEMPLATE_HERO_IMAGES.pizzeria,
    banners: [{ id: 'bn-piz-1', imageUrl: TEMPLATE_HERO_IMAGES.pizzeria, active: true }],
    categories: makeCategories('demo-piz', [
      { name: 'Pizzas Tradicionais', motif: 'pizza', bgStart: '#FEF2F2', bgEnd: '#FEE2E2', accent: '#B91C1C' },
      { name: 'Pizzas Especiais', motif: 'pizza', bgStart: '#FFFBEB', bgEnd: '#FDE68A', accent: '#C2410C' },
      { name: 'Pizzas Doces', motif: 'pizza', bgStart: '#FDF2F8', bgEnd: '#FCE7F3', accent: '#BE185D' },
      { name: 'Entradas', motif: 'pizza', bgStart: '#FAF7F2', bgEnd: '#E7E5E4', accent: '#78350F' },
      { name: 'Bebidas', motif: 'coffee', bgStart: '#F8FAFC', bgEnd: '#E2E8F0', accent: '#1E293B' },
    ]),
    products: [
      {
        id: 'piz-1',
        store_id: 'demo-piz',
        category: 'Pizzas Tradicionais',
        name: 'Pizza Margherita Verace D.O.P.',
        brand: 'Forno Vivo',
        badgeText: 'Forno a Lenha',
        ref: 'PIZ-01',
        description:
          'Molho de tomate pelati San Marzano, muçarela fior di latte fresca, folhas de manjericão e azeite extravirgem.',
        price: 68.9,
        promotionPrice: 59.9,
        onOffer: true,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'pizza',
          title: 'Margherita Verace',
          subtitle: 'FERMENTAÇÃO NATURAL 48H',
          bgStart: '#FEF2F2',
          bgEnd: '#FEE2E2',
          accent: '#B91C1C',
        }),
        galleryUrls: [TEMPLATE_HERO_IMAGES.pizzeria],
        modifiers: [
          {
            id: 'piz-size-1',
            name: 'Tamanho',
            min: 1,
            max: 1,
            displayType: 'buttons',
            options: [
              { id: 'pz1', name: 'Média (6 fatias)', price: 0, inStock: true },
              { id: 'pz2', name: 'Grande (8 fatias)', price: 14, inStock: true },
              { id: 'pz3', name: 'Família (12 fatias)', price: 28, inStock: true },
            ],
          },
          {
            id: 'piz-edge-1',
            name: 'Borda',
            min: 1,
            max: 1,
            displayType: 'buttons',
            options: [
              { id: 'be1', name: 'Tradicional Crocante', price: 0, inStock: true },
              { id: 'be2', name: 'Catupiry Original', price: 12, inStock: true },
              { id: 'be3', name: 'Cheddar Cremoso', price: 10, inStock: true },
            ],
          },
        ],
      },
      {
        id: 'piz-2',
        store_id: 'demo-piz',
        category: 'Pizzas Tradicionais',
        name: 'Calabresa Artesanal com Cebola Roxa',
        brand: 'Forno Vivo',
        badgeText: 'Mais Pedida',
        ref: 'PIZ-02',
        description:
          'Calabresa defumada fatiada fina, cebola roxa caramelizada, azeitonas pretas portuguesas e orégano fresco.',
        price: 64.9,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'pizza',
          title: 'Calabresa Artesanal',
          subtitle: 'DEFUMADA + CEBOLA ROXA',
          bgStart: '#FFF7ED',
          bgEnd: '#FFEDD5',
          accent: '#C2410C',
        }),
        modifiers: [
          {
            id: 'piz-size-2',
            name: 'Tamanho',
            min: 1,
            max: 1,
            displayType: 'buttons',
            options: [
              { id: 'pz21', name: 'Média (6 fatias)', price: 0, inStock: true },
              { id: 'pz22', name: 'Grande (8 fatias)', price: 14, inStock: true },
            ],
          },
          {
            id: 'piz-edge-2',
            name: 'Borda',
            min: 1,
            max: 1,
            displayType: 'buttons',
            options: [
              { id: 'be21', name: 'Tradicional', price: 0, inStock: true },
              { id: 'be22', name: 'Catupiry Original', price: 12, inStock: true },
            ],
          },
        ],
      },
      {
        id: 'piz-3',
        store_id: 'demo-piz',
        category: 'Pizzas Especiais',
        name: 'Quattro Formaggi & Mel Trufado',
        brand: 'Forno Vivo',
        badgeText: 'Chef',
        ref: 'PIZ-03',
        description:
          'Muçarela, gorgonzola dolce, parmesão 18 meses e catupiry finalizados com fio de mel silvestre trufado.',
        price: 78.9,
        promotionPrice: 69.9,
        onOffer: true,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'pizza',
          title: 'Quattro Formaggi',
          subtitle: '4 QUEIJOS + MEL TRUFADO',
          bgStart: '#FFFBEB',
          bgEnd: '#FEF3C7',
          accent: '#B45309',
        }),
        modifiers: [
          {
            id: 'piz-size-3',
            name: 'Tamanho',
            min: 1,
            max: 1,
            displayType: 'buttons',
            options: [
              { id: 'pz31', name: 'Média (6 fatias)', price: 0, inStock: true },
              { id: 'pz32', name: 'Grande (8 fatias)', price: 15, inStock: true },
            ],
          },
        ],
      },
      {
        id: 'piz-4',
        store_id: 'demo-piz',
        category: 'Pizzas Doces',
        name: 'Pizza Pistache & Chocolate Belga',
        brand: 'Forno Vivo',
        ref: 'PIZ-04',
        description:
          'Massa leve assada na hora com ganache de chocolate meio amargo belga e creme artesanal de pistache.',
        price: 62.9,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'pizza',
          title: 'Pistache & Belga',
          subtitle: 'SOBREMESA DA CASA',
          bgStart: '#FDF2F8',
          bgEnd: '#FCE7F3',
          accent: '#9D174D',
        }),
        modifiers: [],
      },
      {
        id: 'piz-5',
        store_id: 'demo-piz',
        category: 'Entradas',
        name: 'Corniccione de Alho & Alecrim',
        brand: 'Forno Vivo',
        ref: 'PIZ-05',
        description:
          'Tiras crocantes da nossa massa de longa fermentação assadas com manteiga de ervas, alho dourado e parmesão.',
        price: 28.9,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'pizza',
          title: 'Corniccione de Alho',
          subtitle: 'ENTRADA CROCANTE',
          bgStart: '#FAF7F2',
          bgEnd: '#E7E5E4',
          accent: '#92400E',
        }),
        modifiers: [],
      },
    ],
    reviews: [
      {
        id: 'rev-piz-1',
        productId: 'piz-1',
        productName: 'Pizza Margherita Verace D.O.P.',
        customerName: 'Gustavo Oliveira',
        rating: 5,
        comment: 'Borda aerada igual pizzaria de Nápoles, chegou pelando de quente em 30 minutos!',
        createdAt: '2026-12-04T21:15:00.000Z',
      },
    ],
  },

  // 7. ELETRÔNICOS & HARDWARE
  'tech-grid': {
    templateId: 'tech-grid',
    nicheLabel: 'Eletrônicos & Tech',
    demoStoreName: 'TechGrid Hardware',
    demoSegment: 'Eletrônicos e Tecnologia',
    demoTagline: 'Periféricos mecânicos, áudio Hi-Fi, monitores e gadgets selecionados com garantia oficial.',
    heroImageUrl: buildStudioProductArt({
      motif: 'tech',
      title: 'TechGrid Hardware & Áudio',
      subtitle: 'PRECISÃO · PERFORMANCE · GARANTIA 12 MESES',
      bgStart: '#0B1120',
      bgEnd: '#1E293B',
      accent: '#0284C7',
      dark: true,
    }),
    banners: [],
    categories: makeCategories('demo-tech', [
      { name: 'Áudio & Fones', motif: 'tech', bgStart: '#0F172A', bgEnd: '#1E293B', accent: '#38BDF8', dark: true },
      { name: 'Teclados', motif: 'tech', bgStart: '#F8FAFC', bgEnd: '#E2E8F0', accent: '#0284C7' },
      { name: 'Monitores', motif: 'tech', bgStart: '#EFF6FF', bgEnd: '#DBEAFE', accent: '#1D4ED8' },
      { name: 'Acessórios', motif: 'bag', bgStart: '#F1F5F9', bgEnd: '#E2E8F0', accent: '#0F172A' },
    ]),
    products: [
      {
        id: 'tch-1',
        store_id: 'demo-tech',
        category: 'Áudio & Fones',
        name: 'Headphone Studio ANC Pro Bluetooth 5.4',
        brand: 'SonicGrid',
        badgeText: 'Cancelamento Ativo',
        ref: 'TCH-01',
        description:
          'Cancelamento de ruído adaptativo de -45dB, 60h de bateria, áudio espacial LDAC e almofadas memory foam.',
        price: 699.9,
        promotionPrice: 549.9,
        onOffer: true,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'tech',
          title: 'Studio ANC Pro',
          subtitle: '60H BATERIA · BLUETOOTH 5.4',
          bgStart: '#0F172A',
          bgEnd: '#1E293B',
          accent: '#38BDF8',
          dark: true,
        }),
        modifiers: [
          {
            id: 'tch-color-1',
            name: 'Cor',
            min: 1,
            max: 1,
            displayType: 'color_swatch',
            options: [
              { id: 'tc1', name: 'Preto Fosco', price: 0, colorHex: '#0F172A', inStock: true },
              { id: 'tc2', name: 'Prata Titânio', price: 0, colorHex: '#CBD5E1', inStock: true },
              { id: 'tc3', name: 'Azul Cobalto', price: 0, colorHex: '#2563EB', inStock: true },
            ],
          },
        ],
      },
      {
        id: 'tch-2',
        store_id: 'demo-tech',
        category: 'Teclados',
        name: 'Teclado Mecânico 75% Hot-Swap Alumínio',
        brand: 'KeyForge',
        badgeText: 'Tri-Mode',
        ref: 'TCH-02',
        description:
          'Chassi CNC em alumínio, conexão USB-C / 2.4GHz / Bluetooth, keycaps PBT double-shot e gasket mount.',
        price: 499.9,
        promotionPrice: 419.9,
        onOffer: true,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'tech',
          title: 'Teclado 75% Alumínio',
          subtitle: 'HOT-SWAP · GASKET MOUNT',
          bgStart: '#F8FAFC',
          bgEnd: '#E2E8F0',
          accent: '#0284C7',
        }),
        modifiers: [
          {
            id: 'tch-sw-2',
            name: 'Switch',
            min: 1,
            max: 1,
            displayType: 'buttons',
            options: [
              { id: 'sw1', name: 'Linear Silencioso', price: 0, inStock: true },
              { id: 'sw2', name: 'Tátil Brown', price: 0, inStock: true },
            ],
          },
        ],
      },
      {
        id: 'tch-3',
        store_id: 'demo-tech',
        category: 'Monitores',
        name: 'Monitor 27" IPS 4K USB-C 90W',
        brand: 'TechGrid',
        ref: 'TCH-03',
        description:
          'Painel IPS 99% sRGB calibrado de fábrica com hub USB-C Power Delivery e ajuste ergonômico de altura.',
        price: 2299.0,
        promotionPrice: 1999.0,
        onOffer: true,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'tech',
          title: 'Monitor 27" 4K IPS',
          subtitle: 'USB-C 90W · 99% SRGB',
          bgStart: '#EFF6FF',
          bgEnd: '#DBEAFE',
          accent: '#1D4ED8',
        }),
        modifiers: [],
      },
      {
        id: 'tch-4',
        store_id: 'demo-tech',
        category: 'Acessórios',
        name: 'Hub USB-C 8-em-1 HDMI 4K + Ethernet',
        brand: 'TechGrid',
        ref: 'TCH-04',
        description: 'Carcaça em alumínio dissipador com 100W PD, leitor SD/MicroSD e HDMI 4K 60Hz.',
        price: 189.9,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'tech',
          title: 'Hub USB-C 8-em-1',
          subtitle: 'HDMI 4K + 100W PD',
          bgStart: '#F1F5F9',
          bgEnd: '#CBD5E1',
          accent: '#0284C7',
        }),
        modifiers: [],
      },
    ],
    reviews: [],
  },

  // 8. BELEZA, PERFUMARIA & COSMÉTICOS
  'editorial-luxe': {
    templateId: 'editorial-luxe',
    nicheLabel: 'Beleza & Cosméticos',
    demoStoreName: 'Maison Lumière',
    demoSegment: 'Beleza e Perfumaria',
    demoTagline: 'Skincare botânico de alta performance e fragrâncias autorais produzidas em pequenos lotes.',
    heroImageUrl: buildStudioProductArt({
      motif: 'beauty',
      title: 'Maison Lumière Skincare',
      subtitle: 'BOTÂNICA DE ALTA PERFORMANCE · VEGANO',
      bgStart: '#FBF9F6',
      bgEnd: '#EFE7DC',
      accent: '#7C2D12',
    }),
    banners: [],
    categories: makeCategories('demo-bty', [
      { name: 'Skincare', motif: 'beauty', bgStart: '#FBF9F6', bgEnd: '#EFE7DC', accent: '#7C2D12' },
      { name: 'Perfumes', motif: 'beauty', bgStart: '#FDF2F8', bgEnd: '#FCE7F3', accent: '#9D174D' },
      { name: 'Cabelos', motif: 'beauty', bgStart: '#FAF7F2', bgEnd: '#E7E0D6', accent: '#92400E' },
      { name: 'Kits Presente', motif: 'bag', bgStart: '#FBF9F6', bgEnd: '#F3ECE2', accent: '#7C2D12' },
    ]),
    products: [
      {
        id: 'bty-1',
        store_id: 'demo-bty',
        category: 'Skincare',
        name: 'Sérum Facial Vitamina C 15% + Ácido Ferúlico',
        brand: 'Maison Lumière',
        badgeText: 'Best-seller',
        ref: 'BTY-01',
        description:
          'Antioxidante iluminador em frasco âmbar protetor, reduz linhas finas e uniformiza o tom da pele.',
        price: 169.9,
        promotionPrice: 139.9,
        onOffer: true,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'beauty',
          title: 'Sérum Vitamina C 15%',
          subtitle: 'FRASCO ÂMBAR · 30ML',
          bgStart: '#FBF9F6',
          bgEnd: '#EFE7DC',
          accent: '#B45309',
        }),
        modifiers: [
          {
            id: 'bty-vol-1',
            name: 'Volume',
            min: 1,
            max: 1,
            displayType: 'buttons',
            options: [
              { id: 'bv1', name: '30ml', price: 0, inStock: true },
              { id: 'bv2', name: '50ml', price: 45, inStock: true },
            ],
          },
        ],
      },
      {
        id: 'bty-2',
        store_id: 'demo-bty',
        category: 'Perfumes',
        name: 'Eau de Parfum Âmbar & Cedro 100ml',
        brand: 'Maison Lumière',
        badgeText: 'Autoral',
        ref: 'BTY-02',
        description:
          'Fragrância amadeirada envolvente com notas de bergamota siciliana, âmbar quente e cedro atlas.',
        price: 329.9,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'beauty',
          title: 'EDP Âmbar & Cedro',
          subtitle: 'FIXAÇÃO PROLONGADA · 100ML',
          bgStart: '#FAF7F2',
          bgEnd: '#E7DDD0',
          accent: '#7C2D12',
        }),
        modifiers: [
          {
            id: 'bty-vol-2',
            name: 'Frasco',
            min: 1,
            max: 1,
            displayType: 'buttons',
            options: [
              { id: 'bv21', name: '50ml', price: 0, inStock: true },
              { id: 'bv22', name: '100ml', price: 90, inStock: true },
            ],
          },
        ],
      },
      {
        id: 'bty-3',
        store_id: 'demo-bty',
        category: 'Kits Presente',
        name: 'Ritual Glow Completo (3 Passos)',
        brand: 'Maison Lumière',
        ref: 'BTY-03',
        description: 'Gel de limpeza suave, sérum iluminador e hidratante barreira com ceramidas.',
        price: 349.9,
        promotionPrice: 289.9,
        onOffer: true,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'bag',
          title: 'Ritual Glow 3 Passos',
          subtitle: 'CAIXA PRESENTE EXCLUSIVA',
          bgStart: '#FBF9F6',
          bgEnd: '#EFE7DC',
          accent: '#9D174D',
        }),
        modifiers: [],
      },
      {
        id: 'bty-4',
        store_id: 'demo-bty',
        category: 'Cabelos',
        name: 'Óleo Reparador Botânico Argan & Camélia 60ml',
        brand: 'Maison Lumière',
        ref: 'BTY-04',
        description: 'Nutrição leve com proteção térmica até 230°C e brilho espelhado sem pesar nos fios.',
        price: 119.9,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'beauty',
          title: 'Óleo Argan & Camélia',
          subtitle: 'PROTEÇÃO TÉRMICA · 60ML',
          bgStart: '#FAF7F2',
          bgEnd: '#E7E0D6',
          accent: '#92400E',
        }),
        modifiers: [],
      },
    ],
    reviews: [],
  },

  // 9. RELÓGIOS, JOIAS & LUXO (NOIR)
  'noir-premium': {
    templateId: 'noir-premium',
    nicheLabel: 'Relógios & Luxo',
    demoStoreName: 'Noir Horology',
    demoSegment: 'Relojoaria e Joias',
    demoTagline: 'Cronógrafos automáticos, vidro safira e acessórios de alto padrão com certificado.',
    heroImageUrl: buildStudioProductArt({
      motif: 'watch',
      title: 'Noir Signature Horology',
      subtitle: 'CRONÓGRAFOS AUTOMÁTICOS · VIDRO SAFIRA',
      bgStart: '#09090B',
      bgEnd: '#18181B',
      accent: '#D4AF37',
      dark: true,
    }),
    banners: [],
    categories: makeCategories('demo-noir', [
      { name: 'Automáticos', motif: 'watch', bgStart: '#111114', bgEnd: '#18181B', accent: '#D4AF37', dark: true },
      { name: 'Cronógrafos', motif: 'watch', bgStart: '#09090B', bgEnd: '#1E1B18', accent: '#EAB308', dark: true },
      { name: 'Pulseiras', motif: 'watch', bgStart: '#18181B', bgEnd: '#27272A', accent: '#D4AF37', dark: true },
    ]),
    products: [
      {
        id: 'noi-1',
        store_id: 'demo-noir',
        category: 'Automáticos',
        name: 'Chrono Sovereign Automático 42mm',
        brand: 'Noir Horology',
        badgeText: 'Série Numerada',
        ref: 'NOI-01',
        description:
          'Movimento mecânico automático com reserva de 48h, cristal de safira antirreflexo e caixa em aço 316L.',
        price: 1890.0,
        promotionPrice: 1590.0,
        onOffer: true,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'watch',
          title: 'Chrono Sovereign 42mm',
          subtitle: 'AUTOMÁTICO · SAFIRA 316L',
          bgStart: '#09090B',
          bgEnd: '#18181B',
          accent: '#D4AF37',
          dark: true,
        }),
        modifiers: [
          {
            id: 'noi-col-1',
            name: 'Acabamento',
            min: 1,
            max: 1,
            displayType: 'color_swatch',
            options: [
              { id: 'nc1', name: 'Ouro Champanhe', price: 0, colorHex: '#D4AF37', inStock: true },
              { id: 'nc2', name: 'Preto PVD', price: 0, colorHex: '#18181B', inStock: true },
              { id: 'nc3', name: 'Aço Escovado', price: 0, colorHex: '#94A3B8', inStock: true },
            ],
          },
        ],
      },
      {
        id: 'noi-2',
        store_id: 'demo-noir',
        category: 'Cronógrafos',
        name: 'Heritage Minimalist Dress 40mm',
        brand: 'Noir Horology',
        ref: 'NOI-02',
        description: 'Perfil ultrafino de 7,5mm com pulseira em couro italiano legítimo costurado à mão.',
        price: 1290.0,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'watch',
          title: 'Heritage Dress 40mm',
          subtitle: 'COURO ITALIANO · ULTRAFINO',
          bgStart: '#111114',
          bgEnd: '#1F1F24',
          accent: '#EAB308',
          dark: true,
        }),
        modifiers: [],
      },
      {
        id: 'noi-3',
        store_id: 'demo-noir',
        category: 'Pulseiras',
        name: 'Pulseira Couro Italiano Fecho Borboleta',
        brand: 'Noir Horology',
        ref: 'NOI-03',
        description: 'Engate rápido sem ferramentas compatível com caixas de 20mm e 22mm.',
        price: 249.0,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'watch',
          title: 'Pulseira Couro 20/22mm',
          subtitle: 'ENGATE RÁPIDO',
          bgStart: '#18181B',
          bgEnd: '#27272A',
          accent: '#D4AF37',
          dark: true,
        }),
        modifiers: [],
      },
      {
        id: 'noi-4',
        store_id: 'demo-noir',
        category: 'Cronógrafos',
        name: 'Diver Titan 300M Cerâmica & Titânio',
        brand: 'Noir Horology',
        badgeText: 'Edição Limitada',
        ref: 'NOI-04',
        description: 'Resistência 300m com bezel unidirecional em cerâmica e marcadores Super-LumiNova.',
        price: 2190.0,
        promotionPrice: 1890.0,
        onOffer: true,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'watch',
          title: 'Diver Titan 300M',
          subtitle: 'BEZEL CERÂMICA · TITÂNIO',
          bgStart: '#09090B',
          bgEnd: '#18181B',
          accent: '#D4AF37',
          dark: true,
        }),
        modifiers: [],
      },
    ],
    reviews: [],
  },

  // 10. CASA & DECORAÇÃO MINIMALISTA
  'minimal-atelier': {
    templateId: 'minimal-atelier',
    nicheLabel: 'Casa & Decoração',
    demoStoreName: 'Atelier Forma Casa',
    demoSegment: 'Casa e Decoração',
    demoTagline: 'Iluminação escultural, cerâmica artesanal e peças de design minimalista para o seu espaço.',
    heroImageUrl: buildStudioProductArt({
      motif: 'decor',
      title: 'Atelier Forma Casa',
      subtitle: 'ILUMINAÇÃO & OBJETOS ESCULTURAIS',
      bgStart: '#FAFAF9',
      bgEnd: '#E7E5E4',
      accent: '#78716C',
    }),
    banners: [],
    categories: makeCategories('demo-dec', [
      { name: 'Luminárias', motif: 'decor', bgStart: '#FAFAF9', bgEnd: '#E7E5E4', accent: '#1C1917' },
      { name: 'Cerâmica', motif: 'decor', bgStart: '#F5F5F4', bgEnd: '#D6D3D1', accent: '#78716C' },
      { name: 'Têxtil', motif: 'bag', bgStart: '#FAF7F2', bgEnd: '#EAE4DC', accent: '#57534E' },
    ]),
    products: [
      {
        id: 'dec-1',
        store_id: 'demo-dec',
        category: 'Luminárias',
        name: 'Luminária de Mesa Cúpula Latão Escovado',
        brand: 'Atelier Forma',
        badgeText: 'Design Autoral',
        ref: 'DEC-01',
        description: 'Luz quente difusa de 2700K com dimmer touch integrado e base em pedra travertino natural.',
        price: 459.0,
        promotionPrice: 389.0,
        onOffer: true,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'decor',
          title: 'Luminária Latão Touch',
          subtitle: 'BASE TRAVERTINO · 2700K',
          bgStart: '#FAFAF9',
          bgEnd: '#E7E5E4',
          accent: '#A16207',
        }),
        modifiers: [
          {
            id: 'dec-col-1',
            name: 'Acabamento',
            min: 1,
            max: 1,
            displayType: 'color_swatch',
            options: [
              { id: 'dc1', name: 'Latão Escovado', price: 0, colorHex: '#B45309', inStock: true },
              { id: 'dc2', name: 'Preto Fosco', price: 0, colorHex: '#1C1917', inStock: true },
            ],
          },
        ],
      },
      {
        id: 'dec-2',
        store_id: 'demo-dec',
        category: 'Cerâmica',
        name: 'Vaso Orgânico Cerâmica Fosca',
        brand: 'Atelier Forma',
        ref: 'DEC-02',
        description: 'Modelado artesanalmente em grés de alta temperatura com textura mineral suave.',
        price: 189.0,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'decor',
          title: 'Vaso Orgânico Grés',
          subtitle: 'CERÂMICA ARTESANAL',
          bgStart: '#F5F5F4',
          bgEnd: '#E7E5E4',
          accent: '#78716C',
        }),
        modifiers: [],
      },
      {
        id: 'dec-3',
        store_id: 'demo-dec',
        category: 'Têxtil',
        name: 'Manta Tricot Algodão Cru 180x220cm',
        brand: 'Atelier Forma',
        ref: 'DEC-03',
        description: 'Trama volumosa 100% algodão natural para sofá ou cama com toque ultra macio.',
        price: 279.0,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'bag',
          title: 'Manta Tricot Natural',
          subtitle: '100% ALGODÃO · 180X220CM',
          bgStart: '#FAF7F2',
          bgEnd: '#E7E0D6',
          accent: '#57534E',
        }),
        modifiers: [],
      },
      {
        id: 'dec-4',
        store_id: 'demo-dec',
        category: 'Cerâmica',
        name: 'Jogo 4 Canecas Artesanais Pedra Natural',
        brand: 'Atelier Forma',
        ref: 'DEC-04',
        description: 'Acabamento acetinado queimado em alta temperatura, seguro para lava-louças e micro-ondas.',
        price: 219.0,
        promotionPrice: 189.0,
        onOffer: true,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'decor',
          title: 'Jogo 4 Canecas Grés',
          subtitle: 'ACABAMENTO MINERAL',
          bgStart: '#FAFAF9',
          bgEnd: '#E7E5E4',
          accent: '#1C1917',
        }),
        modifiers: [],
      },
    ],
    reviews: [],
  },

  // 11. OFERTAS, ELETRO & UTILIDADES
  'vital-promo': {
    templateId: 'vital-promo',
    nicheLabel: 'Ofertas & Eletro',
    demoStoreName: 'Express Ofertas',
    demoSegment: 'Eletroportáteis e Utilidades',
    demoTagline: 'Ofertas relâmpago em eletroportáteis e casa inteligente com desconto extra no Pix.',
    heroImageUrl: buildStudioProductArt({
      motif: 'appliance',
      title: 'Festival de Ofertas Express',
      subtitle: 'ATÉ 35% OFF NO PIX · ENVIO EM 24H',
      bgStart: '#FFF7ED',
      bgEnd: '#FFEDD5',
      accent: '#EA580C',
    }),
    banners: [],
    categories: makeCategories('demo-pro', [
      { name: 'Cozinha', motif: 'appliance', bgStart: '#FFF7ED', bgEnd: '#FFEDD5', accent: '#EA580C' },
      { name: 'Café', motif: 'coffee', bgStart: '#FEF3C7', bgEnd: '#FDE68A', accent: '#B45309' },
      { name: 'Casa Smart', motif: 'tech', bgStart: '#EFF6FF', bgEnd: '#DBEAFE', accent: '#2563EB' },
    ]),
    products: [
      {
        id: 'pro-1',
        store_id: 'demo-pro',
        category: 'Cozinha',
        name: 'Air Fryer Digital 6,5L Inox Visor Panorâmico',
        brand: 'ChefPro',
        badgeText: '30% OFF',
        ref: 'PRO-01',
        description: 'Painel touch com 8 receitas pré-programadas, cesto antiaderente removível e 1700W de potência.',
        price: 549.9,
        promotionPrice: 389.9,
        onOffer: true,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'appliance',
          title: 'Air Fryer Digital 6,5L',
          subtitle: '1700W · PAINEL TOUCH',
          bgStart: '#FFF7ED',
          bgEnd: '#FFEDD5',
          accent: '#EA580C',
        }),
        modifiers: [
          {
            id: 'pro-volt-1',
            name: 'Voltagem',
            min: 1,
            max: 1,
            displayType: 'buttons',
            options: [
              { id: 'v110', name: '110V', price: 0, inStock: true },
              { id: 'v220', name: '220V', price: 0, inStock: true },
            ],
          },
        ],
      },
      {
        id: 'pro-2',
        store_id: 'demo-pro',
        category: 'Café',
        name: 'Cafeteira Espresso 20 Bar Vaporizador',
        brand: 'BaristaHome',
        badgeText: 'Oferta Relâmpago',
        ref: 'PRO-02',
        description: 'Bomba italiana 20 bar para creme denso, bico vaporizador para cappuccinos e reservatório 1,5L.',
        price: 799.9,
        promotionPrice: 619.9,
        onOffer: true,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'appliance',
          title: 'Espresso 20 Bar Inox',
          subtitle: 'VAPORIZADOR DE LEITE',
          bgStart: '#FEF3C7',
          bgEnd: '#FDE68A',
          accent: '#B45309',
        }),
        modifiers: [
          {
            id: 'pro-volt-2',
            name: 'Voltagem',
            min: 1,
            max: 1,
            displayType: 'buttons',
            options: [
              { id: 'v2110', name: '110V', price: 0, inStock: true },
              { id: 'v2220', name: '220V', price: 0, inStock: true },
            ],
          },
        ],
      },
      {
        id: 'pro-3',
        store_id: 'demo-pro',
        category: 'Casa Smart',
        name: 'Robô Aspirador Smart Wi-Fi + Passa Pano',
        brand: 'CleanTech',
        ref: 'PRO-03',
        description: 'Mapeamento inteligente por app, retorno automático à base e bateria de 120 minutos.',
        price: 999.0,
        promotionPrice: 769.0,
        onOffer: true,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'appliance',
          title: 'Robô Aspirador Smart',
          subtitle: 'WI-FI · ASPIRA E PASSA PANO',
          bgStart: '#F1F5F9',
          bgEnd: '#E2E8F0',
          accent: '#EA580C',
        }),
        modifiers: [],
      },
      {
        id: 'pro-4',
        store_id: 'demo-pro',
        category: 'Cozinha',
        name: 'Liquidificador Turbo 1200W Copo de Vidro',
        brand: 'ChefPro',
        badgeText: 'Mais Vendido',
        ref: 'PRO-04',
        description: '6 lâminas em aço inox tritura gelo, 12 velocidades e jarra resistente a choque térmico.',
        price: 329.9,
        promotionPrice: 249.9,
        onOffer: true,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'appliance',
          title: 'Liquidificador 1200W',
          subtitle: 'COPO VIDRO · 6 LÂMINAS',
          bgStart: '#FFF7ED',
          bgEnd: '#FFEDD5',
          accent: '#EA580C',
        }),
        modifiers: [],
      },
    ],
    reviews: [],
  },

  // 12. CAFETERIA & EMPÓRIO (STUDIO MODERNO)
  'modern-studio': {
    templateId: 'modern-studio',
    nicheLabel: 'Cafeteria & Empório',
    demoStoreName: 'Grão Studio Café',
    demoSegment: 'Cafés Especiais e Empório',
    demoTagline: 'Micro-lotes torrados toda semana, acessórios de preparo e kits para amantes de café especial.',
    heroImageUrl: buildStudioProductArt({
      motif: 'coffee',
      title: 'Grão Studio Cafés Especiais',
      subtitle: 'TORRA FRESCA TODA SEMANA · 88+ PONTOS',
      bgStart: '#F8FAFC',
      bgEnd: '#E2E8F0',
      accent: '#2563EB',
    }),
    banners: [],
    categories: makeCategories('demo-cof', [
      { name: 'Grãos Especiais', motif: 'coffee', bgStart: '#FAF7F2', bgEnd: '#E7E0D6', accent: '#78350F' },
      { name: 'Métodos V60', motif: 'coffee', bgStart: '#EFF6FF', bgEnd: '#DBEAFE', accent: '#2563EB' },
      { name: 'Kits Presente', motif: 'bag', bgStart: '#F8FAFC', bgEnd: '#E2E8F0', accent: '#0F172A' },
    ]),
    products: [
      {
        id: 'cof-1',
        store_id: 'demo-cof',
        category: 'Grãos Especiais',
        name: 'Micro-Lote Mantiqueira Notas de Caramelo 250g',
        brand: 'Grão Studio',
        badgeText: '88,5 Pontos SCA',
        ref: 'COF-01',
        description: '100% Arábica Catuaí Amarelo colhido a 1.300m, torra média fresca com doçura natural marcante.',
        price: 54.9,
        promotionPrice: 46.9,
        onOffer: true,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'coffee',
          title: 'Mantiqueira Caramelo',
          subtitle: '100% ARÁBICA · 88,5 PONTOS',
          bgStart: '#FAF7F2',
          bgEnd: '#E7DDD0',
          accent: '#78350F',
        }),
        modifiers: [
          {
            id: 'cof-grind-1',
            name: 'Moagem',
            min: 1,
            max: 1,
            displayType: 'buttons',
            options: ['Em Grãos', 'Coado / V60', 'Espresso', 'Prensa Francesa'].map((m) => ({
              id: `mg-${m}`,
              name: m,
              price: 0,
              inStock: true,
            })),
          },
        ],
      },
      {
        id: 'cof-2',
        store_id: 'demo-cof',
        category: 'Métodos V60',
        name: 'Kit Coador V60 Vidro + Jarra + 100 Filtros',
        brand: 'Grão Studio',
        ref: 'COF-02',
        description: 'Tudo para extrair cafés limpos e aromáticos em casa com precisão de cafeteria.',
        price: 179.9,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'coffee',
          title: 'Kit V60 Barista',
          subtitle: 'COADOR + JARRA + FILTROS',
          bgStart: '#EFF6FF',
          bgEnd: '#DBEAFE',
          accent: '#2563EB',
        }),
        modifiers: [],
      },
      {
        id: 'cof-3',
        store_id: 'demo-cof',
        category: 'Kits Presente',
        name: 'Box Degustação 3 Origens Brasileiras',
        brand: 'Grão Studio',
        badgeText: 'Presente Ideal',
        ref: 'COF-03',
        description: 'Três pacotes de 250g: Sul de Minas, Caparaó e Mogiana com guia de notas sensoriais.',
        price: 149.9,
        promotionPrice: 129.9,
        onOffer: true,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'bag',
          title: 'Box 3 Origens',
          subtitle: '3X 250G · GUIA SENSORIAL',
          bgStart: '#F8FAFC',
          bgEnd: '#E2E8F0',
          accent: '#2563EB',
        }),
        modifiers: [],
      },
      {
        id: 'cof-4',
        store_id: 'demo-cof',
        category: 'Métodos V60',
        name: 'Moedor Manual Lâminas Cônicas em Aço',
        brand: 'Grão Studio',
        ref: 'COF-04',
        description: '36 níveis de regulagem de moagem para espresso, V60, Aeropress e prensa francesa.',
        price: 259.9,
        promotionPrice: 219.9,
        onOffer: true,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'coffee',
          title: 'Moedor Cônico Inox',
          subtitle: '36 CLICKS DE PRECISÃO',
          bgStart: '#EFF6FF',
          bgEnd: '#DBEAFE',
          accent: '#2563EB',
        }),
        modifiers: [],
      },
    ],
    reviews: [],
  },

  // 13. TEMPLATE PADRÃO — MULTI-NICHO VERSÁTIL
  'default-zapstore': {
    templateId: 'default-zapstore',
    nicheLabel: 'Multi-Nicho',
    demoStoreName: 'ZapStore Conceito',
    demoSegment: 'Varejo Multi-Nicho',
    demoTagline: 'Catálogo versátil para qualquer segmento com variações, cores e pedido direto no WhatsApp.',
    heroImageUrl: TEMPLATE_HERO_IMAGES.sneakers,
    banners: [{ id: 'bn-def-1', imageUrl: TEMPLATE_HERO_IMAGES.sneakers, active: true }],
    categories: makeCategories('demo-def', [
      { name: 'Calçados', motif: 'sneaker', bgStart: '#EFF6FF', bgEnd: '#DBEAFE', accent: '#1D4ED8' },
      { name: 'Vestuário', motif: 'apparel', bgStart: '#F8FAFC', bgEnd: '#E2E8F0', accent: '#2563EB' },
      { name: 'Acessórios', motif: 'bag', bgStart: '#F1F5F9', bgEnd: '#E2E8F0', accent: '#0F172A' },
      { name: 'Tech', motif: 'tech', bgStart: '#EFF6FF', bgEnd: '#DBEAFE', accent: '#1E40AF' },
    ]),
    products: [
      {
        id: 'def-1',
        store_id: 'demo-def',
        category: 'Calçados',
        name: 'Tênis Urbano Confort Knit',
        brand: 'ZapStore',
        badgeText: 'Oferta',
        ref: 'DEF-01',
        description: 'Leveza e amortecimento para o dia a dia com cabedal flexível respirável.',
        price: 299.9,
        promotionPrice: 249.9,
        onOffer: true,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'sneaker',
          title: 'Tênis Confort Knit',
          subtitle: 'LEVEZA & ESTILO',
          bgStart: '#EFF6FF',
          bgEnd: '#DBEAFE',
          accent: '#1D4ED8',
        }),
        modifiers: [
          {
            id: 'def-col-1',
            name: 'Cor',
            min: 1,
            max: 1,
            displayType: 'color_swatch',
            options: [
              { id: 'dc1', name: 'Azul Royal', price: 0, colorHex: '#1D4ED8', inStock: true },
              { id: 'dc2', name: 'Preto', price: 0, colorHex: '#111827', inStock: true },
            ],
          },
        ],
      },
      {
        id: 'def-2',
        store_id: 'demo-def',
        category: 'Vestuário',
        name: 'Jaqueta Corta-Vento Impermeável',
        brand: 'ZapStore',
        ref: 'DEF-02',
        description: 'Proteção contra vento e garoa com bolsos com zíper e capuz ajustável.',
        price: 239.9,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'apparel',
          title: 'Corta-Vento Urban',
          subtitle: 'IMPERMEÁVEL · P AO GG',
          bgStart: '#F8FAFC',
          bgEnd: '#E2E8F0',
          accent: '#2563EB',
        }),
        modifiers: [],
      },
      {
        id: 'def-3',
        store_id: 'demo-def',
        category: 'Acessórios',
        name: 'Mochila Executiva Anti-Furto USB',
        brand: 'ZapStore',
        ref: 'DEF-03',
        description: 'Compartimento acolchoado para notebook 15,6" e tecido resistente à água.',
        price: 199.9,
        promotionPrice: 169.9,
        onOffer: true,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'bag',
          title: 'Mochila Anti-Furto',
          subtitle: 'NOTEBOOK 15,6" · IMPERMEÁVEL',
          bgStart: '#F1F5F9',
          bgEnd: '#E2E8F0',
          accent: '#1D4ED8',
        }),
        modifiers: [],
      },
      {
        id: 'def-4',
        store_id: 'demo-def',
        category: 'Tech',
        name: 'Fone TWS Cancelamento de Ruído',
        brand: 'ZapStore',
        ref: 'DEF-04',
        description: 'Bateria de 30h com estojo de carregamento rápido USB-C.',
        price: 219.9,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'tech',
          title: 'Fone TWS ANC',
          subtitle: '30H BATERIA · USB-C',
          bgStart: '#EFF6FF',
          bgEnd: '#DBEAFE',
          accent: '#2563EB',
        }),
        modifiers: [],
      },
    ],
    reviews: [],
  },

  // 14. KIM SUSHI — IZAKAYA NOIR (Culinária Japonesa & Checkout Estilo Shopify)
  'kim-sushi-izakaya': {
    templateId: 'kim-sushi-izakaya',
    nicheLabel: 'Culinária Japonesa & Sushi',
    demoStoreName: 'Kim Sushi',
    demoSegment: 'Culinária Japonesa & Delivery',
    demoTagline:
      'Sushis, sashimis, temakis e combinados preparados na hora com peixes frescos selecionados.',
    heroImageUrl: TEMPLATE_HERO_IMAGES.sushi,
    banners: [{ id: 'bn-sushi-1', imageUrl: TEMPLATE_HERO_IMAGES.sushi, active: true }],
    categories: [
      { id: 'cat-sushis', store_id: 'demo-sushi', name: 'Sushis', order_index: 0, active: true },
      { id: 'cat-sashimis', store_id: 'demo-sushi', name: 'Sashimis', order_index: 1, active: true },
      { id: 'cat-combinados', store_id: 'demo-sushi', name: 'Combinados', order_index: 2, active: true },
      { id: 'cat-hotrolls', store_id: 'demo-sushi', name: 'Hot Rolls', order_index: 3, active: true },
      { id: 'cat-temakis', store_id: 'demo-sushi', name: 'Temakis', order_index: 4, active: true },
      { id: 'cat-especiais', store_id: 'demo-sushi', name: 'Pratos Especiais', order_index: 5, active: true },
      { id: 'cat-bebidas', store_id: 'demo-sushi', name: 'Bebidas', order_index: 6, active: true },
    ],
    products: [
      {
        id: 'sushi-1',
        store_id: 'demo-sushi',
        category: 'Sushis',
        name: 'Salmão Nigiri',
        brand: 'Kim Sushi',
        ref: 'SUS-001',
        description: 'Salmão fresco selecionado sobre arroz japonês temperado (dupla).',
        price: 18.9,
        active: true,
        inStock: true,
        imageUrl: TEMPLATE_HERO_IMAGES.sushiNigiri,
        modifiers: [
          {
            id: 'sushi-mod-1',
            name: 'Acompanhamentos',
            min: 0,
            max: 3,
            displayType: 'buttons',
            options: [
              { id: 'sm-shoyu', name: 'Shoyu Tradicional', price: 0, inStock: true },
              { id: 'sm-tare', name: 'Molho Tarê', price: 0, inStock: true },
              { id: 'sm-hashi', name: 'Enviar Hashi', price: 0, inStock: true },
            ],
          },
        ],
      },
      {
        id: 'sushi-2',
        store_id: 'demo-sushi',
        category: 'Sushis',
        name: 'Hossomaki Salmão',
        brand: 'Kim Sushi',
        ref: 'SUS-002',
        description: 'Arroz, salmão fresco e alga nori crocante (8 unidades).',
        price: 24.9,
        active: true,
        inStock: true,
        imageUrl: TEMPLATE_HERO_IMAGES.sushiHossomaki,
        modifiers: [
          {
            id: 'sushi-mod-2',
            name: 'Adicionais',
            min: 0,
            max: 2,
            displayType: 'buttons',
            options: [
              { id: 'sm2-cc', name: 'Cream Cheese Extra', price: 4.5, inStock: true },
              { id: 'sm2-cebolinha', name: 'Cebolinha & Gergelim', price: 0, inStock: true },
            ],
          },
        ],
      },
      {
        id: 'sushi-3',
        store_id: 'demo-sushi',
        category: 'Sushis',
        name: 'Uramaki Filadélfia',
        brand: 'Kim Sushi',
        badgeText: 'Mais pedido',
        ref: 'SUS-003',
        description: 'Salmão, cream cheese, molho tarê artesanal e gergelim tostado (8 un.).',
        price: 32.9,
        active: true,
        inStock: true,
        imageUrl: TEMPLATE_HERO_IMAGES.sushiBanner,
        modifiers: [
          {
            id: 'sushi-mod-3',
            name: 'Finalização',
            min: 1,
            max: 1,
            displayType: 'buttons',
            options: [
              { id: 'sm3-trad', name: 'Tradicional c/ Tarê', price: 0, inStock: true },
              { id: 'sm3-mac', name: 'Maçaricado', price: 4.0, inStock: true },
            ],
          },
        ],
      },
      {
        id: 'sushi-4',
        store_id: 'demo-sushi',
        category: 'Hot Rolls',
        name: 'Hot Roll Salmão',
        brand: 'Kim Sushi',
        badgeText: 'Crocante',
        ref: 'SUS-004',
        description: 'Salmão empanado na panko, cream cheese e tarê quente (8 unidades).',
        price: 36.9,
        active: true,
        inStock: true,
        imageUrl: TEMPLATE_HERO_IMAGES.sushiHotRoll,
        modifiers: [
          {
            id: 'sushi-mod-4',
            name: 'Cobertura',
            min: 0,
            max: 2,
            displayType: 'buttons',
            options: [
              { id: 'sm4-couve', name: 'Crispy de Couve', price: 3.5, inStock: true },
              { id: 'sm4-alhoporo', name: 'Alho-poró Crocante', price: 3.5, inStock: true },
            ],
          },
        ],
      },
      {
        id: 'sushi-5',
        store_id: 'demo-sushi',
        category: 'Temakis',
        name: 'Temaki Salmão',
        brand: 'Kim Sushi',
        ref: 'SUS-005',
        description: 'Cone de alga nori crocante com salmão fresco em cubos e cream cheese.',
        price: 34.9,
        active: true,
        inStock: true,
        imageUrl: TEMPLATE_HERO_IMAGES.sushiTemaki,
        modifiers: [
          {
            id: 'sushi-mod-5',
            name: 'Preparo do Salmão',
            min: 1,
            max: 1,
            displayType: 'buttons',
            options: [
              { id: 'sm5-cru', name: 'Salmão Fresco', price: 0, inStock: true },
              { id: 'sm5-grelhado', name: 'Salmão Grelhado', price: 0, inStock: true },
            ],
          },
        ],
      },
      {
        id: 'sushi-6',
        store_id: 'demo-sushi',
        category: 'Sashimis',
        name: 'Sashimi Salmão (10 fatias)',
        brand: 'Kim Sushi',
        ref: 'SUS-006',
        description: '10 cortes altos de salmão fresco selecionado servidos com gengibre e wasabi.',
        price: 49.9,
        active: true,
        inStock: true,
        imageUrl: TEMPLATE_HERO_IMAGES.sushi,
        modifiers: [],
      },
      {
        id: 'sushi-7',
        store_id: 'demo-sushi',
        category: 'Sashimis',
        name: 'Sashimi Maçaricado (8 fatias)',
        brand: 'Kim Sushi',
        ref: 'SUS-007',
        description: 'Salmão selado no maçarico com tarê, raspas de limão siciliano e gergelim.',
        price: 44.9,
        active: true,
        inStock: true,
        imageUrl: TEMPLATE_HERO_IMAGES.sushiNigiri,
        modifiers: [],
      },
      {
        id: 'sushi-8',
        store_id: 'demo-sushi',
        category: 'Combinados',
        name: 'Combinado Clássico 24 peças',
        brand: 'Kim Sushi',
        badgeText: 'Chef',
        ref: 'SUS-008',
        description: 'Sashimis, nigiris, hossomakis, uramakis Filadélfia e hot rolls frescos.',
        price: 109.9,
        promotionPrice: 94.9,
        onOffer: true,
        active: true,
        inStock: true,
        imageUrl: TEMPLATE_HERO_IMAGES.sushi,
        modifiers: [
          {
            id: 'sushi-mod-8',
            name: 'Pares de Hashi',
            min: 1,
            max: 1,
            displayType: 'buttons',
            options: [
              { id: 'sm8-1', name: '1 par', price: 0, inStock: true },
              { id: 'sm8-2', name: '2 pares', price: 0, inStock: true },
              { id: 'sm8-3', name: '3 pares', price: 0, inStock: true },
            ],
          },
        ],
      },
      {
        id: 'sushi-9',
        store_id: 'demo-sushi',
        category: 'Combinados',
        name: 'Combinado Kim 40 peças',
        brand: 'Kim Sushi',
        badgeText: 'Para 2',
        ref: 'SUS-009',
        description: 'Seleção completa do chef com 40 peças variadas de salmão e especiais.',
        price: 179.9,
        promotionPrice: 159.9,
        onOffer: true,
        active: true,
        inStock: true,
        imageUrl: TEMPLATE_HERO_IMAGES.sushiBanner,
        modifiers: [],
      },
      {
        id: 'sushi-10',
        store_id: 'demo-sushi',
        category: 'Hot Rolls',
        name: 'Hot Filadélfia Especial',
        brand: 'Kim Sushi',
        ref: 'SUS-010',
        description: 'Salmão empanado com tartar de salmão, cream cheese e cebolinha fresca.',
        price: 39.9,
        active: true,
        inStock: true,
        imageUrl: TEMPLATE_HERO_IMAGES.sushiHotRoll,
        modifiers: [],
      },
      {
        id: 'sushi-11',
        store_id: 'demo-sushi',
        category: 'Temakis',
        name: 'Temaki Hot Salmão',
        brand: 'Kim Sushi',
        ref: 'SUS-011',
        description: 'Salmão empanado crocante, cream cheese e molho tarê no cone nori.',
        price: 38.9,
        active: true,
        inStock: true,
        imageUrl: TEMPLATE_HERO_IMAGES.sushiTemaki,
        modifiers: [],
      },
      {
        id: 'sushi-12',
        store_id: 'demo-sushi',
        category: 'Pratos Especiais',
        name: 'Ceviche de Salmão',
        brand: 'Kim Sushi',
        ref: 'SUS-012',
        description: 'Cubos de salmão fresco marinados no limão, cebola roxa, coentro e milho.',
        price: 42.9,
        active: true,
        inStock: true,
        imageUrl: TEMPLATE_HERO_IMAGES.sushiNigiri,
        modifiers: [],
      },
      {
        id: 'sushi-13',
        store_id: 'demo-sushi',
        category: 'Pratos Especiais',
        name: 'Carpaccio de Salmão Trufado',
        brand: 'Kim Sushi',
        ref: 'SUS-013',
        description: 'Lâminas finas de salmão com azeite trufado, flor de sal e raspas de limão.',
        price: 46.9,
        active: true,
        inStock: true,
        imageUrl: TEMPLATE_HERO_IMAGES.sushiHossomaki,
        modifiers: [],
      },
      {
        id: 'sushi-14',
        store_id: 'demo-sushi',
        category: 'Bebidas',
        name: 'Chá Verde Gelado com Limão',
        brand: 'Kim Sushi',
        ref: 'SUS-014',
        description: 'Chá verde japonês artesanal gelado 350ml com toque cítrico.',
        price: 10.9,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'coffee',
          title: 'Chá Verde Gelado',
          subtitle: '350ML · TOQUE CÍTRICO',
          bgStart: '#18181B',
          bgEnd: '#0A0A0A',
          accent: '#B8461A',
        }),
        modifiers: [],
      },
      {
        id: 'sushi-15',
        store_id: 'demo-sushi',
        category: 'Bebidas',
        name: 'Refrigerante Lata 350ml',
        brand: 'Kim Sushi',
        ref: 'SUS-015',
        description: 'Bebida bem gelada para acompanhar seu combinado.',
        price: 7.9,
        active: true,
        inStock: true,
        imageUrl: buildStudioProductArt({
          motif: 'coffee',
          title: 'Refrigerante 350ml',
          subtitle: 'BEM GELADO',
          bgStart: '#18181B',
          bgEnd: '#0A0A0A',
          accent: '#B8461A',
        }),
        modifiers: [
          {
            id: 'sushi-mod-15',
            name: 'Sabor',
            min: 1,
            max: 1,
            displayType: 'buttons',
            options: [
              { id: 'sm15-coca', name: 'Coca-Cola Original', price: 0, inStock: true },
              { id: 'sm15-zero', name: 'Coca-Cola Sem Açúcar', price: 0, inStock: true },
              { id: 'sm15-guarana', name: 'Guaraná', price: 0, inStock: true },
            ],
          },
        ],
      },
    ],
    reviews: [
      {
        id: 'rev-sushi-1',
        productId: 'sushi-8',
        productName: 'Combinado Clássico 24 peças',
        customerName: 'Mariana Takahashi',
        rating: 5,
        comment:
          'Salmão super fresco, cortes impecáveis e chegou quentinho o hot roll. Melhor delivery japonês da região!',
        createdAt: '2026-12-06T20:15:00.000Z',
      },
      {
        id: 'rev-sushi-2',
        productId: 'sushi-3',
        productName: 'Uramaki Filadélfia',
        customerName: 'Rafael Nogueira',
        rating: 5,
        comment:
          'Apresentação linda na caixa preta e o checkout foi super rápido. Recomendo demais o Uramaki maçaricado.',
        createdAt: '2026-12-05T21:40:00.000Z',
      },
    ],
  },
};

export function getTemplateDemoCatalog(templateId: string): TemplateDemoCatalog {
  return TEMPLATE_DEMO_CATALOGS[templateId] || TEMPLATE_DEMO_CATALOGS['default-zapstore'];
}
