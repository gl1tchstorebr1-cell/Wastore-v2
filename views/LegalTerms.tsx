import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, FileText, MessageCircle, Store } from 'lucide-react';
import { useAppContext } from '../store';
import { useStoreContext } from '../src/contexts/StoreContext';

export const LegalTerms: React.FC = () => {
  const { settings } = useAppContext();
  const { activeStore, storeSettings } = useStoreContext();

  const storeName =
    activeStore?.commercial_name || activeStore?.name || settings.name || 'Nossa Loja';
  const primaryColor = storeSettings?.primary_color || settings.primaryColor || '#1D4ED8';
  const whatsappRaw =
    (typeof storeSettings?.general_config?.whatsapp === 'string' &&
      storeSettings.general_config.whatsapp) ||
    settings.whatsapp ||
    '';
  const whatsappDigits = whatsappRaw.replace(/\D/g, '');
  const whatsappUrl = whatsappDigits ? `https://wa.me/${whatsappDigits}` : null;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const sections = [
    {
      id: 'objeto',
      title: '1. Objeto e Aceitação',
      paragraphs: [
        `Estes Termos de Uso regulam o acesso e a realização de pedidos através do catálogo digital de ${storeName}.`,
        'Ao navegar na loja virtual, montar sua sacola ou finalizar um pedido, o cliente declara ter lido, compreendido e concordado com estas condições e com a nossa Política de Privacidade.',
      ],
    },
    {
      id: 'pedidos',
      title: '2. Pedidos, Preços e Disponibilidade',
      paragraphs: [
        'Todos os preços, promoções, taxas de entrega e prazos informados na vitrine estão sujeitos à disponibilidade de estoque e ao horário de funcionamento do estabelecimento.',
        'Após a finalização na sacola, o pedido é encaminhado para confirmação pelo nosso atendimento (incluindo via WhatsApp quando aplicável) e pode ser acompanhado pelo link de rastreio informado.',
      ],
    },
    {
      id: 'entrega',
      title: '3. Entrega, Retirada e Pagamento',
      paragraphs: [
        'É de responsabilidade do cliente informar corretamente os dados de contato, endereço completo, ponto de referência e forma de pagamento escolhida.',
        'Os prazos de preparo e entrega são estimados e podem variar conforme demanda, condições climáticas ou distância do endereço informado.',
      ],
    },
    {
      id: 'cancelamento',
      title: '4. Alterações, Trocas e Cancelamentos',
      paragraphs: [
        'Solicitações de alteração ou cancelamento devem ser feitas o quanto antes diretamente pelo nosso canal oficial de atendimento, antes do início do preparo ou despacho do pedido.',
        'Garantimos o cumprimento integral das normas aplicáveis do Código de Defesa do Consumidor (Lei nº 8.078/1990).',
      ],
    },
    {
      id: 'privacidade',
      title: '5. Privacidade e Proteção de Dados (LGPD)',
      paragraphs: [
        `O tratamento dos dados pessoais informados para atendimento, entrega e acompanhamento de pedidos segue a Lei Geral de Proteção de Dados Pessoais (Lei nº 13.709/2018 — LGPD), conforme detalhado na Política de Privacidade de ${storeName}.`,
      ],
    },
    {
      id: 'disposicoes',
      title: '6. Atualizações e Foro',
      paragraphs: [
        'Estes Termos podem ser atualizados periodicamente para refletir melhorias operacionais ou exigências legais.',
        'Estes Termos são regidos pelas leis da República Federativa do Brasil.',
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-2.5 min-w-0">
            <span
              className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0"
              style={{ backgroundColor: primaryColor }}
            >
              <Store className="w-4 h-4" />
            </span>
            <span className="font-bold text-slate-900 truncate">{storeName}</span>
          </Link>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Voltar à loja
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-10">
        <div className="space-y-4 border-b border-slate-200 pb-8">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-white"
              style={{ backgroundColor: primaryColor }}
            >
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">
                Documentação Legal · {storeName}
              </p>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950">
                Termos de Uso
              </h1>
            </div>
          </div>

          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
            Condições gerais aplicáveis aos pedidos, entregas e atendimento no catálogo digital de{' '}
            {storeName}.
          </p>
        </div>

        <article className="space-y-8">
          {sections.map((section) => (
            <section key={section.id} id={section.id} className="space-y-2.5">
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">{section.title}</h2>
              <div className="space-y-3 text-sm sm:text-[15px] text-slate-600 leading-relaxed">
                {section.paragraphs.map((text, idx) => (
                  <p key={idx}>{text}</p>
                ))}
              </div>
            </section>
          ))}
        </article>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-slate-900">Dúvidas sobre seus pedidos?</h3>
            <p className="text-xs text-slate-600">
              Consulte nossa Política de Privacidade (LGPD) ou entre em contato diretamente com{' '}
              {storeName}.
            </p>
          </div>
          <div className="flex flex-col xs:flex-row items-stretch xs:items-center gap-2.5 sm:gap-3 shrink-0">
            <Link
              to="/privacidade"
              className="px-4 min-h-[44px] inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 whitespace-nowrap"
            >
              Ver Política de Privacidade
            </Link>
            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl text-xs font-semibold text-white whitespace-nowrap"
                style={{ backgroundColor: primaryColor }}
              >
                <MessageCircle className="w-4 h-4" />
                Falar no WhatsApp
              </a>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
