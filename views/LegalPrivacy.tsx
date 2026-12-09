import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, MessageCircle, ShieldCheck, Store } from 'lucide-react';
import { useAppContext } from '../store';
import { useStoreContext } from '../src/contexts/StoreContext';

export const LegalPrivacy: React.FC = () => {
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
      id: 'compromisso',
      title: '1. Compromisso com a LGPD (Lei nº 13.709/2018)',
      paragraphs: [
        `${storeName} respeita a privacidade de seus clientes e visitantes. Esta Política explica quais dados pessoais coletamos durante o uso da nossa loja virtual, por que os tratamos, como os protegemos e como você pode exercer seus direitos previstos na Lei Geral de Proteção de Dados Pessoais (LGPD).`,
      ],
    },
    {
      id: 'dados-coletados',
      title: '2. Quais Dados São Coletados',
      paragraphs: [
        'Dados de Pedido e Entrega: nome, telefone/WhatsApp, CEP, endereço de entrega, ponto de referência, localização aproximada (quando compartilhada voluntariamente pelo cliente), forma de pagamento escolhida, itens comprados e avaliações enviadas.',
        'Dados Técnicos Funcionais: preferências de navegação local (como itens salvos na sacola e inscrição opcional em notificações push de acompanhamento de pedido).',
      ],
    },
    {
      id: 'finalidades',
      title: '3. Finalidades e Bases Legais',
      paragraphs: [
        'Utilizamos seus dados pessoais estritamente para: (a) receber, confirmar, preparar e entregar seus pedidos; (b) enviar atualizações de status e link de rastreamento; (c) cumprir obrigações legais e fiscais; e (d) prestar suporte pós-venda.',
        'Não vendemos, alugamos ou compartilhamos seus dados pessoais com terceiros para fins publicitários.',
      ],
    },
    {
      id: 'seguranca',
      title: '4. Segurança e Armazenamento',
      paragraphs: [
        'Adotamos medidas técnicas de segurança como tráfego criptografado (HTTPS/TLS), controle de acesso por função para a equipe interna e políticas de isolamento de dados em banco de dados (Row Level Security — RLS).',
        'Os dados são mantidos apenas pelo prazo necessário para atender aos pedidos, obrigações legais ou até solicitação válida de exclusão pelo titular.',
      ],
    },
    {
      id: 'armazenamento-local',
      title: '5. Armazenamento Local e Notificações',
      paragraphs: [
        'Utilizamos o armazenamento local do navegador apenas para manter os itens da sua sacola e preferências de uso. Notificações push de atualização de pedidos são opcionais e podem ser revogadas a qualquer momento nas configurações do navegador.',
      ],
    },
    {
      id: 'direitos',
      title: '6. Direitos do Titular (Art. 18 da LGPD)',
      paragraphs: [
        `Você pode solicitar a qualquer momento a confirmação de tratamento, acesso, correção ou eliminação dos seus dados pessoais entrando em contato diretamente com ${storeName} pelos nossos canais oficiais de atendimento.`,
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
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">
                Conformidade LGPD · {storeName}
              </p>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950">
                Política de Privacidade
              </h1>
            </div>
          </div>

          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
            Transparência sobre como {storeName} coleta, protege e utiliza os dados pessoais dos
            seus clientes.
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
            <h3 className="text-sm font-bold text-slate-900">Precisa exercer um direito LGPD?</h3>
            <p className="text-xs text-slate-600">
              Entre em contato com {storeName} para consultar, corrigir ou remover seus dados.
            </p>
          </div>
          <div className="flex flex-col xs:flex-row items-stretch xs:items-center gap-2.5 sm:gap-3 shrink-0">
            <Link
              to="/termos"
              className="px-4 min-h-[44px] inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 whitespace-nowrap"
            >
              Ver Termos de Uso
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
