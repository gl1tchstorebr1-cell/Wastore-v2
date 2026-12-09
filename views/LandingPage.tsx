import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Eye,
  MessageCircle,
  Monitor,
  Smartphone,
  Tablet,
  X,
} from 'lucide-react';
import type { BuilderDeviceMode, BuilderTemplateDefinition, PlanCode } from '@shared';
import {
  buildWhatsAppSendUrl,
  formatBrPhoneInput,
  isValidBrPhone,
  onlyDigits,
} from '@rules';
import { BuilderRenderer } from '../components/builder/BuilderRenderer';
import { PublicSiteLayout } from '../components/public/PublicSiteLayout';
import { getTemplateDemoCatalog } from '../src/builder/templateCatalogs';
import { BUILDER_TEMPLATES } from '../src/builder/templates';
import { useAppContext } from '../store';
import type { StoreSettings } from '../types';

const COMMERCIAL_WHATSAPP = '5581920011857';

const HERO_NICHE_IDS = [
  { id: 'kim-sushi-izakaya', label: 'Sushi & Japonesa' },
  { id: 'sneaker-drop-pro', label: 'Tênis' },
  { id: 'shopify-commerce-pro', label: 'Suplementos' },
  { id: 'fashion-lookbook-d2c', label: 'Roupas' },
  { id: 'autoparts-pro', label: 'Autopeças' },
  { id: 'petshop-care', label: 'Pet Shop' },
  { id: 'pizzaria-forno', label: 'Pizzaria' },
] as const;

const GALLERY_FILTER_TABS = [
  'Todos',
  'Sushi & Japonesa',
  'Tênis & Sneakers',
  'Suplementos',
  'Roupas & Moda',
  'Autopeças',
  'Pet Shop',
  'Pizzaria',
] as const;

type GalleryFilterTab = (typeof GALLERY_FILTER_TABS)[number];

interface PricingPlanCard {
  code: PlanCode;
  name: string;
  tagline: string;
  monthlyPrice: number;
  annualMonthlyPrice: number;
  trialLabel: string;
  highlighted?: boolean;
  ctaLabel: string;
  features: string[];
}

const PRICING_PLANS: PricingPlanCard[] = [
  {
    code: 'free',
    name: 'Gratuito',
    tagline: 'Para validar seu catálogo online e receber pedidos no WhatsApp sem custo inicial.',
    monthlyPrice: 0,
    annualMonthlyPrice: 0,
    trialLabel: 'Sem cartão de crédito',
    ctaLabel: 'Começar gratuitamente',
    features: [
      'Vitrine pública no endereço /loja/sua-loja',
      'Checkout guiado em 3 etapas no WhatsApp',
      'Página de produto com zoom e variações',
      'Página de acompanhamento de status do pedido',
      '0% de comissão sobre as suas vendas',
    ],
  },
  {
    code: 'starter',
    name: 'Starter',
    tagline: 'Para lojas em crescimento com personalização visual e equipe operacional.',
    monthlyPrice: 49.9,
    annualMonthlyPrice: 39.9,
    trialLabel: '14 dias grátis para testar',
    ctaLabel: 'Testar Starter por 14 dias',
    features: [
      'Tudo do plano Gratuito',
      'Editor Visual completo com os 14 templates',
      'Importação de catálogo de exemplo por nicho',
      'Cupons de desconto, fidelidade e avaliações',
      'Gestão de pedidos em Kanban + Dashboard executivo',
    ],
  },
  {
    code: 'pro',
    name: 'Pro',
    tagline: 'Operação completa com domínio próprio, identidade exclusiva e filtros avançados.',
    monthlyPrice: 99.9,
    annualMonthlyPrice: 79.9,
    trialLabel: '14 dias grátis para testar',
    highlighted: true,
    ctaLabel: 'Testar Pro por 14 dias',
    features: [
      'Tudo do plano Starter',
      'Domínio próprio personalizado (ex.: sualoja.com.br)',
      'Catálogo com filtros laterais de cor, marca e preço',
      'Múltiplos membros na equipe com controle de papéis',
      'Histórico de versões e publicação segura com 1 clique',
    ],
  },
  {
    code: 'enterprise',
    name: 'Enterprise',
    tagline: 'Para redes, franquias e operações de alto volume com implantação assistida.',
    monthlyPrice: 249.9,
    annualMonthlyPrice: 199.9,
    trialLabel: 'Implantação assistida',
    ctaLabel: 'Contratar Enterprise',
    features: [
      'Tudo do plano Pro',
      'Limites expandidos de catálogo e equipe',
      'Acompanhamento dedicado na configuração inicial',
      'Suporte prioritário no WhatsApp comercial',
      'Arquitetura multi-tenant com isolamento dedicado',
    ],
  },
];

const LANDING_FAQS = [
  {
    q: 'A ZapStore cobra alguma porcentagem sobre as minhas vendas?',
    a: 'Não. Nunca cobramos comissão por pedido. Você paga apenas o valor fixo da assinatura do plano escolhido e recebe 100% do pagamento diretamente do seu cliente via Pix, cartão ou dinheiro.',
  },
  {
    q: 'Preciso saber programar ou contratar designer para montar a loja?',
    a: 'Não. Você escolhe um dos 14 templates prontos (Sushi & Japonesa, Tênis, Suplementos, Roupas, Autopeças, Pet Shop, Pizzaria, Eletrônicos e outros), troca cores, textos e seções no Editor Visual arrasta-e-solta e publica em segundos.',
  },
  {
    q: 'Como funciona o pedido no WhatsApp e a página de status?',
    a: 'O cliente escolhe variações (cor, tamanho, sabor), informa telefone e CEP com preenchimento automático de endereço e envia o pedido já formatado no seu WhatsApp junto com um link de status em tempo real.',
  },
  {
    q: 'Posso usar meu próprio domínio (minhaloja.com.br)?',
    a: 'Sim. No plano Pro e Enterprise você vincula seu domínio próprio diretamente pelo painel de Marca e Domínios, com verificação DNS guiada.',
  },
  {
    q: 'Existe fidelidade ou multa para cancelar?',
    a: 'Nos planos mensais não há fidelidade nem multa. Você testa por 14 dias e pode mudar de plano ou cancelar quando quiser.',
  },
];

function formatReais(value: number): string {
  if (value === 0) return 'R$ 0';
  return `R$ ${value.toFixed(2).replace('.', ',')}`;
}

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { settings } = useAppContext();

  const [heroNicheId, setHeroNicheId] = useState<string>(HERO_NICHE_IDS[0].id);
  const [galleryTab, setGalleryTab] = useState<GalleryFilterTab>('Todos');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  // Prévia interativa ao vivo de qualquer template na própria Landing Page
  const [previewTemplate, setPreviewTemplate] = useState<BuilderTemplateDefinition | null>(null);
  const [previewDevice, setPreviewDevice] = useState<BuilderDeviceMode>('desktop');

  // Formulário comercial de diagnóstico/contato
  const [leadName, setLeadName] = useState('');
  const [leadPhone, setLeadPhone] = useState('');
  const [leadSegment, setLeadSegment] = useState('Tênis & Calçados');
  const [leadError, setLeadError] = useState<string | null>(null);
  const [leadSentUrl, setLeadSentUrl] = useState<string | null>(null);

  const heroTemplate = useMemo(
    () => BUILDER_TEMPLATES.find((t) => t.id === heroNicheId) || BUILDER_TEMPLATES[0],
    [heroNicheId]
  );
  const heroCatalog = useMemo(() => getTemplateDemoCatalog(heroTemplate.id), [heroTemplate.id]);

  const galleryTemplates = useMemo(() => {
    const featuredFirst = [...BUILDER_TEMPLATES].sort(
      (a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured))
    );
    if (galleryTab === 'Todos') {
      return featuredFirst.slice(0, 6);
    }
    return featuredFirst.filter((t) => {
      const needle = galleryTab.toLowerCase();
      return (
        (t.niche || '').toLowerCase().includes(needle) ||
        t.tags.some((tag) => tag.toLowerCase().includes(needle))
      );
    });
  }, [galleryTab]);

  const previewCatalog = useMemo(
    () => (previewTemplate ? getTemplateDemoCatalog(previewTemplate.id) : null),
    [previewTemplate]
  );

  const previewDocument = useMemo(() => {
    if (!previewTemplate || !previewCatalog) return null;
    return previewTemplate.createDocument({
      storeName: previewCatalog.demoStoreName,
      logoUrl: null,
      tagline: previewCatalog.demoTagline,
    });
  }, [previewTemplate, previewCatalog]);

  const previewStoreSettings = useMemo<StoreSettings | null>(() => {
    if (!previewTemplate || !previewCatalog) return null;
    return {
      ...settings,
      name: previewCatalog.demoStoreName,
      description: previewCatalog.demoTagline,
      segment: previewCatalog.nicheLabel,
      primaryColor: previewTemplate.previewAccent,
      banners: previewCatalog.banners,
    };
  }, [previewTemplate, previewCatalog, settings]);

  const handleLeadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLeadError(null);
    if (leadName.trim().length < 2) {
      setLeadError('Informe seu nome para continuarmos.');
      return;
    }
    if (!isValidBrPhone(leadPhone)) {
      setLeadError('Informe um WhatsApp válido com DDD (10 ou 11 dígitos).');
      return;
    }
    const text = [
      `Olá! Quero conhecer melhor a plataforma *ZapStore* para minha loja.`,
      '',
      `*Nome:* ${leadName.trim()}`,
      `*WhatsApp:* ${leadPhone}`,
      `*Segmento:* ${leadSegment}`,
    ].join('\n');
    setLeadSentUrl(buildWhatsAppSendUrl(COMMERCIAL_WHATSAPP, text));
  };

  return (
    <PublicSiteLayout>
      {/* 1. HERO — Proposição clara + Vitrine interativa multi-nicho */}
      <section className="bg-slate-50/70 border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 sm:pt-16 pb-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            {/* Coluna esquerda: Proposta de valor e ação principal */}
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <p className="text-xs font-semibold text-blue-700">
                Plataforma multi-nicho · Checkout organizado no WhatsApp
              </p>

              <h1
                className="font-extrabold tracking-tight text-slate-950 leading-[1.08]"
                style={{
                  fontFamily: '"Plus Jakarta Sans", "DM Sans", sans-serif',
                  fontSize: 'clamp(2.25rem, 4vw, 3.45rem)',
                  textWrap: 'balance',
                }}
              >
                Sua loja online profissional vendendo pelo WhatsApp em minutos.
              </h1>

              <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                Escolha entre 14 modelos prontos para sushi, tênis, suplementos, roupas, autopeças,
                pet shop ou pizzaria. Personalize sem código, receba pedidos completos com CEP
                validado e envie status ao vivo para cada cliente.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <Link
                  to="/cadastrar-loja"
                  className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  Criar minha loja grátis
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href="#templates"
                  className="inline-flex items-center justify-center gap-1.5 h-12 px-4 text-sm font-semibold text-slate-700 hover:text-slate-950 transition-colors whitespace-nowrap"
                >
                  Ver modelos prontos
                </a>
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 pt-1">
                <span>14 dias grátis nos planos pagos</span>
                <span aria-hidden="true">·</span>
                <span>Sem cartão de crédito</span>
                <span aria-hidden="true">·</span>
                <span>0% de comissão por venda</span>
              </div>
            </div>

            {/* Coluna direita: Preview visual real dos templates multi-nicho */}
            <div className="lg:col-span-6 flex flex-col">
              <div className="flex-1 rounded-2xl border border-slate-200 bg-white overflow-hidden flex flex-col">
                {/* Barra de troca de nicho ao vivo */}
                <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1 overflow-x-auto scrollbar-hide">
                    {HERO_NICHE_IDS.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setHeroNicheId(item.id)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                          heroNicheId === item.id
                            ? 'bg-blue-700 text-white'
                            : 'text-slate-600 hover:text-slate-950 hover:bg-white'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Hero fotográfico real do nicho selecionado */}
                <div className="relative h-56 sm:h-64 bg-slate-900 overflow-hidden">
                  {heroTemplate.previewImageUrl && (
                    <img
                      src={heroTemplate.previewImageUrl}
                      alt={`Modelo de loja ${heroCatalog.nicheLabel}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-center"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-slate-950/15" />
                  <div className="absolute inset-x-0 bottom-0 p-5 flex items-end justify-between gap-4">
                    <div className="space-y-1 text-white min-w-0">
                      <p className="text-xs font-medium text-white/80">
                        {heroCatalog.nicheLabel} · {heroCatalog.demoStoreName}
                      </p>
                      <p className="text-base sm:text-lg font-bold leading-snug truncate">
                        {heroTemplate.name}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewTemplate(heroTemplate);
                        setPreviewDevice(
                          typeof window !== 'undefined' && window.innerWidth < 640
                            ? 'mobile'
                            : 'desktop'
                        );
                      }}
                      className="min-h-[38px] px-3 sm:px-3.5 rounded-lg bg-white hover:bg-slate-100 text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Testar ao vivo
                    </button>
                  </div>
                </div>

                {/* Amostra dos produtos reais daquele nicho */}
                <div className="p-2.5 sm:p-4 grid grid-cols-3 gap-2 sm:gap-3 bg-white flex-1 items-center">
                  {heroCatalog.products.slice(0, 3).map((prod) => (
                    <div
                      key={prod.id}
                      className="rounded-xl border border-slate-200/90 p-1.5 sm:p-2 space-y-1.5 sm:space-y-2 bg-slate-50/40 min-w-0"
                    >
                      <div className="aspect-4/3 rounded-lg overflow-hidden bg-slate-100">
                        <img
                          src={prod.imageUrl}
                          alt={prod.name}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="space-y-0.5 min-w-0">
                        <p className="text-[11px] font-semibold text-slate-900 truncate">
                          {prod.name}
                        </p>
                        <p className="text-[11px] sm:text-xs font-bold text-blue-700 tabular-nums truncate">
                          {formatReais(prod.promotionPrice || prod.price)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Faixa de métricas reais abaixo do split hero */}
          <div className="mt-10 pt-8 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="text-2xl sm:text-3xl font-extrabold text-slate-950 tabular-nums">
                14 modelos
              </p>
              <p className="text-xs text-slate-600 mt-1">
                Templates multi-nicho prontos com catálogo de exemplo
              </p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-extrabold text-slate-950 tabular-nums">
                0% taxa
              </p>
              <p className="text-xs text-slate-600 mt-1">
                Nenhuma comissão sobre os pedidos da sua loja
              </p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-extrabold text-slate-950 tabular-nums">
                3 etapas
              </p>
              <p className="text-xs text-slate-600 mt-1">
                Checkout guiado com CEP automático e envio no WhatsApp
              </p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-extrabold text-slate-950 tabular-nums">
                14 dias
              </p>
              <p className="text-xs text-slate-600 mt-1">
                Avaliação gratuita nos planos Starter, Pro e Enterprise
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. RECURSOS — Bento assimétrico com numeração editorial limpa */}
      <section id="recursos" className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20 space-y-10">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-semibold text-blue-700">Tudo integrado em uma plataforma</p>
          <h2
            className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-950"
            style={{ fontFamily: '"Plus Jakarta Sans", "DM Sans", sans-serif', textWrap: 'balance' }}
          >
            Feito para vender mais rápido sem depender de marketplaces caros
          </h2>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Do visual da vitrine à gestão de pedidos e financeiro, cada detalhe foi construído para
            diminuir o atrito da compra no celular e organizar o atendimento da sua equipe.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <article className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-7 space-y-4">
            <p className="text-xs font-semibold text-slate-500">01. Editor Visual sem código</p>
            <h3
              className="text-xl font-bold text-slate-950"
              style={{ fontFamily: '"Plus Jakarta Sans", "DM Sans", sans-serif' }}
            >
              Personalize cores, fontes, banners e seções em tempo real
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
              Arraste seções, edite textos diretamente na tela, teste no formato Desktop, Tablet ou
              Celular e publique somente quando estiver satisfeito — com rascunho automático e
              histórico de versões para restaurar qualquer alteração.
            </p>
            <div className="pt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium text-slate-500">
              <span>Rascunho isolado da vitrine pública</span>
              <span aria-hidden="true">·</span>
              <span>Scrollbar com a cor da loja</span>
              <span aria-hidden="true">·</span>
              <span>Importação de nicho em 1 clique</span>
            </div>
          </article>

          <article className="rounded-2xl border border-slate-200 bg-slate-50/70 p-7 space-y-4">
            <p className="text-xs font-semibold text-slate-500">02. Checkout WhatsApp + Status</p>
            <h3
              className="text-xl font-bold text-slate-950"
              style={{ fontFamily: '"Plus Jakarta Sans", "DM Sans", sans-serif' }}
            >
              Pedido completo sem perguntas repetidas
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Máscara automática de telefone e CEP (com busca de rua via ViaCEP), resumo estruturado
              no WhatsApp e link exclusivo para o cliente acompanhar cada etapa da entrega.
            </p>
          </article>

          <article className="rounded-2xl border border-slate-200 bg-slate-50/70 p-7 space-y-4">
            <p className="text-xs font-semibold text-slate-500">03. Vitrine estilo Shopify</p>
            <h3
              className="text-xl font-bold text-slate-950"
              style={{ fontFamily: '"Plus Jakarta Sans", "DM Sans", sans-serif' }}
            >
              Página do produto com lupa, zoom e variações
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Cadastre cores com bolinhas selecionáveis, grade de tamanhos (P ao GG ou 36 ao 44),
              sabores, peso e estoque individual, além de filtros laterais por marca e preço.
            </p>
          </article>

          <article className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-7 space-y-4">
            <p className="text-xs font-semibold text-slate-500">
              04. Gestão completa no painel administrativo
            </p>
            <h3
              className="text-xl font-bold text-slate-950"
              style={{ fontFamily: '"Plus Jakarta Sans", "DM Sans", sans-serif' }}
            >
              Dashboard executivo, Kanban de pedidos, financeiro, cupons e equipe
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
              Acompanhe faturamento por período, vendas por categoria e forma de pagamento, gerencie
              pedidos no quadro Kanban com alertas sonoros, controle programa de pontos de
              fidelidade e defina permissões individuais para cada colaborador.
            </p>
            <div className="pt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium text-slate-500">
              <span>Modo claro e escuro no painel</span>
              <span aria-hidden="true">·</span>
              <span>Cupons percentuais ou fixos</span>
              <span aria-hidden="true">·</span>
              <span>Controle de acesso por papel (RBAC)</span>
            </div>
          </article>
        </div>
      </section>

      {/* 3. DEMONSTRAÇÃO INTERATIVA DOS TEMPLATES */}
      <section id="templates" className="border-y border-slate-200 bg-slate-50/70">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-semibold text-blue-700">
                Demonstração interativa · {BUILDER_TEMPLATES.length} modelos disponíveis
              </p>
              <h2
                className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-950"
                style={{ fontFamily: '"Plus Jakarta Sans", "DM Sans", sans-serif', textWrap: 'balance' }}
              >
                Teste os templates prontos para o seu segmento
              </h2>
              <p className="text-sm sm:text-base text-slate-600">
                Clique em qualquer modelo abaixo para navegar na vitrine real, testar variações e
                conferir a experiência no desktop e no celular.
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-xl overflow-x-auto max-w-full">
              {GALLERY_FILTER_TABS.map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setGalleryTab(tab)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    galleryTab === tab
                      ? 'bg-blue-700 text-white'
                      : 'text-slate-600 hover:text-slate-950'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {galleryTemplates.map((tpl) => {
              const cat = getTemplateDemoCatalog(tpl.id);
              const thumb = tpl.previewImageUrl || cat.products[0]?.imageUrl || '';
              return (
                <article
                  key={tpl.id}
                  className="rounded-2xl border border-slate-200 bg-white overflow-hidden flex flex-col justify-between transition-colors hover:border-blue-300"
                >
                  <div>
                    <div className="aspect-[16/10] bg-slate-900 relative overflow-hidden">
                      {thumb && (
                        <img
                          src={thumb}
                          alt={tpl.name}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent" />
                      <div className="absolute bottom-3 left-4 right-4 text-white">
                        <p className="text-[11px] font-medium text-white/80">
                          {cat.nicheLabel} · {cat.products.length} produtos de exemplo
                        </p>
                      </div>
                    </div>

                    <div className="p-5 space-y-2">
                      <h3 className="text-base font-bold text-slate-950">{tpl.name}</h3>
                      <p className="text-xs text-slate-600 leading-relaxed">{tpl.shortDescription}</p>
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-2 flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewTemplate(tpl);
                        setPreviewDevice(
                          typeof window !== 'undefined' && window.innerWidth < 640
                            ? 'mobile'
                            : 'desktop'
                        );
                      }}
                      className="flex-1 min-h-[42px] rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-800 text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Testar ao vivo
                    </button>
                    <Link
                      to="/cadastrar-loja"
                      className="flex-1 h-10 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center justify-center whitespace-nowrap transition-colors"
                    >
                      Usar modelo
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. PLANOS E PREÇOS */}
      <section id="planos" className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20 space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold text-blue-700">Preços transparentes · Sem taxas ocultas</p>
            <h2
              className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-950"
              style={{ fontFamily: '"Plus Jakarta Sans", "DM Sans", sans-serif', textWrap: 'balance' }}
            >
              Comece grátis e escale conforme sua loja cresce
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Todos os planos pagos oferecem 14 dias de avaliação gratuita e 0% de comissão sobre
              suas vendas.
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200 self-start md:self-auto">
            <button
              type="button"
              onClick={() => setBillingCycle('monthly')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                billingCycle === 'monthly'
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Mensal
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle('annual')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                billingCycle === 'annual'
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Anual · 20% OFF
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
          {PRICING_PLANS.map((plan) => {
            const activePrice =
              billingCycle === 'annual' ? plan.annualMonthlyPrice : plan.monthlyPrice;
            return (
              <article
                key={plan.code}
                className={`rounded-2xl p-6 flex flex-col justify-between gap-6 border transition-colors ${
                  plan.highlighted
                    ? 'border-blue-700 bg-blue-50/25 ring-1 ring-blue-700'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="space-y-4">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-base font-bold text-slate-950">{plan.name}</h3>
                      {plan.highlighted && (
                        <span className="text-[11px] font-bold text-blue-700">Mais escolhido</span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed min-h-[48px]">
                      {plan.tagline}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-200/80">
                    <div className="flex items-baseline gap-1">
                      <span className="text-3xl font-extrabold tracking-tight text-slate-950 tabular-nums">
                        {formatReais(activePrice)}
                      </span>
                      {activePrice > 0 && (
                        <span className="text-xs font-medium text-slate-500">/mês</span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">{plan.trialLabel}</p>
                  </div>

                  <ul className="space-y-2.5 text-xs text-slate-700">
                    {plan.features.map((feat, idx) => (
                      <li key={idx} className="flex items-start gap-2 leading-relaxed">
                        <Check className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => navigate(`/cadastrar-loja?plano=${plan.code}`)}
                  className={`w-full h-11 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                    plan.highlighted
                      ? 'bg-blue-700 hover:bg-blue-800 text-white'
                      : 'border border-slate-300 bg-white hover:bg-slate-50 text-slate-900'
                  }`}
                >
                  {plan.ctaLabel}
                </button>
              </article>
            );
          })}
        </div>
      </section>

      {/* 5. FAQ + CONTATO COMERCIAL */}
      <section id="faq" className="border-t border-slate-200 bg-slate-50/70">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* FAQ */}
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-blue-700">Perguntas frequentes</p>
              <h2
                className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950"
                style={{ fontFamily: '"Plus Jakarta Sans", "DM Sans", sans-serif' }}
              >
                Tire suas dúvidas antes de começar
              </h2>
            </div>

            <div className="divide-y divide-slate-200 border border-slate-200 rounded-2xl bg-white overflow-hidden">
              {LANDING_FAQS.map((item, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div key={idx}>
                    <button
                      type="button"
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                    >
                      <span className="text-sm font-semibold text-slate-900">{item.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-blue-700' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 text-sm text-slate-600 leading-relaxed">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <p className="text-xs text-slate-500">
              Precisa de ajuda técnica ou quer ler mais guias? Acesse nossa{' '}
              <Link to="/suporte" className="font-semibold text-blue-700 hover:underline">
                Central de Ajuda e Suporte
              </Link>
              .
            </p>
          </div>

          {/* Captura comercial validada */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 sm:p-7 space-y-5">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-blue-700">Atendimento Comercial</p>
              <h3
                className="text-xl font-bold text-slate-950"
                style={{ fontFamily: '"Plus Jakarta Sans", "DM Sans", sans-serif' }}
              >
                Quer ajuda para escolher o modelo ideal?
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Deixe seus dados para falar direto com nosso time comercial no WhatsApp e tirar
                dúvidas sobre migração, domínio próprio ou plano Enterprise.
              </p>
            </div>

            {leadSentUrl ? (
              <div className="py-4 text-center space-y-4">
                <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-slate-950">Contato pronto para envio</h4>
                  <p className="text-xs text-slate-600">
                    Clique abaixo para iniciar a conversa com nossa equipe já com seus dados
                    preenchidos.
                  </p>
                </div>
                <div className="flex flex-col gap-2">
                  <a
                    href={leadSentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full h-11 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-2"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Abrir conversa no WhatsApp
                  </a>
                  <button
                    type="button"
                    onClick={() => setLeadSentUrl(null)}
                    className="w-full h-9 text-xs font-semibold text-slate-500 hover:text-slate-900"
                  >
                    Alterar dados
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleLeadSubmit} className="space-y-4" noValidate>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">Seu nome *</label>
                  <input
                    type="text"
                    required
                    value={leadName}
                    onChange={(e) => setLeadName(e.target.value)}
                    placeholder="Ex.: Rafael Mendes"
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-base sm:text-sm text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-slate-700">
                      WhatsApp com DDD *
                    </label>
                    <span className="text-[11px] text-slate-500 tabular-nums">
                      {onlyDigits(leadPhone).length}/11 dígitos
                    </span>
                  </div>
                  <input
                    type="tel"
                    required
                    value={leadPhone}
                    onChange={(e) => setLeadPhone(formatBrPhoneInput(e.target.value))}
                    placeholder="(11) 99999-9999"
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-base sm:text-sm text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Segmento da sua loja
                  </label>
                  <select
                    value={leadSegment}
                    onChange={(e) => setLeadSegment(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-base sm:text-sm text-slate-900 bg-white focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  >
                    <option value="Tênis & Calçados">Tênis & Calçados</option>
                    <option value="Suplementos & Nutrição">Suplementos & Nutrição</option>
                    <option value="Roupas & Moda">Roupas & Moda</option>
                    <option value="Autopeças & Acessórios">Autopeças & Acessórios</option>
                    <option value="Pet Shop">Pet Shop</option>
                    <option value="Pizzaria & Alimentação">Pizzaria & Alimentação</option>
                    <option value="Eletrônicos & Tech">Eletrônicos & Tech</option>
                    <option value="Outro segmento">Outro segmento</option>
                  </select>
                </div>

                {leadError && (
                  <p className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
                    {leadError}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full h-11 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  Falar com consultor no WhatsApp
                </button>

                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Ao enviar, você concorda com nossos{' '}
                  <Link to="/termos" className="underline hover:text-slate-800">
                    Termos de Uso
                  </Link>{' '}
                  e{' '}
                  <Link to="/privacidade" className="underline hover:text-slate-800">
                    Política de Privacidade (LGPD)
                  </Link>
                  .
                </p>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* 6. CTA FINAL */}
      <section className="bg-slate-950 text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-16 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <h2
              className="text-2xl sm:text-3xl font-extrabold tracking-tight"
              style={{ fontFamily: '"Plus Jakarta Sans", "DM Sans", sans-serif', textWrap: 'balance' }}
            >
              Coloque sua vitrine no ar hoje e comece a vender pelo WhatsApp
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Crie sua conta gratuita agora, escolha o template do seu segmento e compartilhe o link
              da sua loja com seus clientes.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to="/cadastrar-loja"
              className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors whitespace-nowrap"
            >
              Criar minha loja grátis
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/admin/login"
              className="inline-flex items-center justify-center h-12 px-5 rounded-xl border border-slate-700 hover:bg-slate-900 text-slate-200 text-sm font-semibold transition-colors whitespace-nowrap"
            >
              Já tenho conta
            </Link>
          </div>
        </div>
      </section>

      {/* Modal de Prévia Interativa do Template */}
      {previewTemplate && previewDocument && previewCatalog && previewStoreSettings && (
        <div className="fixed inset-0 z-[140] bg-slate-950/90 flex flex-col">
          <header className="min-h-14 py-2 bg-slate-900 border-b border-slate-800 px-4 flex flex-wrap items-center justify-between gap-3 text-white shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-400 shrink-0">
                Demonstração
              </span>
              <span className="text-sm font-bold truncate">{previewTemplate.name}</span>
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
                  onClick={() => setPreviewDevice(d.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 ${
                    previewDevice === d.id
                      ? 'bg-white text-slate-900'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <d.icon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{d.label}</span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Link
                to="/cadastrar-loja"
                className="min-h-[40px] px-3 sm:px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-xs font-semibold inline-flex items-center whitespace-nowrap"
              >
                <span className="hidden sm:inline">Criar loja com este modelo</span>
                <span className="sm:hidden">Usar modelo</span>
              </Link>
              <button
                type="button"
                onClick={() => setPreviewTemplate(null)}
                aria-label="Fechar prévia"
                className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </header>

          <div className="flex-1 overflow-auto p-2 sm:p-6 flex justify-center bg-slate-950">
            <div
              style={{
                width:
                  previewDevice === 'mobile'
                    ? '390px'
                    : previewDevice === 'tablet'
                      ? '768px'
                      : '100%',
                maxWidth: previewDevice === 'desktop' ? '1380px' : '100%',
              }}
              className="bg-white rounded-2xl shadow-2xl overflow-y-auto overflow-x-hidden transition-all duration-300"
            >
              <BuilderRenderer
                document={previewDocument}
                storeOverride={previewStoreSettings}
                productsOverride={previewCatalog.products}
                categoriesOverride={previewCatalog.categories}
                reviewsOverride={previewCatalog.reviews}
                mode="preview"
                device={previewDevice}
              />
            </div>
          </div>
        </div>
      )}
    </PublicSiteLayout>
  );
};
