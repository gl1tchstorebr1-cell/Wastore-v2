import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { PublicSiteLayout } from '../components/public/PublicSiteLayout';

const PRIVACY_SECTIONS = [
  {
    id: 'compromisso',
    title: '1. Compromisso com a LGPD (Lei nº 13.709/2018)',
    paragraphs: [
      'A ZapStore respeita a privacidade de lojistas, membros de equipe e consumidores finais que utilizam as vitrines criadas em nossa plataforma. Esta Política descreve quais dados pessoais coletamos, por que os tratamos, como os protegemos e como você pode exercer seus direitos previstos na Lei Geral de Proteção de Dados Pessoais (LGPD).',
    ],
  },
  {
    id: 'papeis',
    title: '2. Papéis no Tratamento de Dados (Controlador vs. Operador)',
    paragraphs: [
      'Para os dados cadastrais dos Lojistas, administradores e leads comerciais da plataforma ZapStore, atuamos como Controladora dos dados pessoais.',
      'Para os dados dos clientes finais inseridos em uma loja específica (nome, telefone/WhatsApp, endereço de entrega, itens do pedido e avaliações), o respectivo Lojista é o Controlador responsável pelo atendimento e entrega, enquanto a ZapStore atua como Operadora tecnológica, processando os dados estritamente conforme as funcionalidades contratadas.',
    ],
  },
  {
    id: 'dados-coletados',
    title: '3. Quais Dados São Coletados',
    paragraphs: [
      'Dados do Lojista e Equipe: nome completo, e-mail, telefone/WhatsApp, CPF ou CNPJ do estabelecimento, nome comercial, segmento, endereço da loja, registros de acesso e histórico de alterações administrativas (logs de auditoria).',
      'Dados de Clientes Finais nas Vitrines: nome, telefone/WhatsApp, CEP e endereço de entrega (quando selecionada a modalidade delivery), forma de pagamento escolhida, itens comprados e avaliações enviadas voluntariamente.',
      'Dados Técnicos de Segurança: registros mínimos de requisições HTTP, validação de sessão autenticada e preferências de interface (como tema claro/escuro e sacola em andamento).',
    ],
  },
  {
    id: 'finalidades',
    title: '4. Finalidades e Bases Legais',
    paragraphs: [
      'Tratamos dados pessoais exclusivamente para finalidades legítimas: (a) execução de contrato — criação e operação da conta, hospedagem da vitrine, registro de pedidos e acompanhamento de status; (b) cumprimento de obrigação legal ou regulatória; (c) prevenção à fraude e segurança da informação (legítimo interesse); e (d) atendimento comercial ou suporte solicitado pelo titular.',
      'Não vendemos, alugamos ou comercializamos bases de dados pessoais de lojistas ou de clientes finais para terceiros.',
    ],
  },
  {
    id: 'seguranca',
    title: '5. Segurança, Isolamento Multi-Tenant e Armazenamento',
    paragraphs: [
      'Adotamos medidas técnicas e administrativas rigorosas: criptografia em trânsito (HTTPS/TLS), autenticação segura por token, controle de acesso baseado em papéis (RBAC), políticas de isolamento por linha em banco de dados (Row Level Security — RLS) impedindo que um estabelecimento acesse dados de outro, além de sanitização rigorosa contra injeção de HTML/JavaScript no Editor Visual.',
      'Os dados são retidos somente pelo período necessário para cumprir as finalidades desta Política, obrigações legais/fiscais ou até solicitação válida de exclusão pelo titular.',
    ],
  },
  {
    id: 'cookies',
    title: '6. Cookies e Armazenamento Local (LocalStorage)',
    paragraphs: [
      'Utilizamos armazenamento local do navegador estritamente funcional para preservar sua sessão autenticada, preferência de tema do painel administrativo, itens da sacola e sincronização de notificações de novos pedidos entre abas. Não utilizamos rastreadores invasivos de publicidade de terceiros dentro do painel dos lojistas.',
    ],
  },
  {
    id: 'direitos',
    title: '7. Direitos dos Titulares de Dados (Art. 18 da LGPD)',
    paragraphs: [
      'Você pode solicitar a qualquer momento: confirmação da existência de tratamento, acesso aos seus dados, correção de dados incompletos ou desatualizados, anonimização, bloqueio ou eliminação de dados desnecessários, portabilidade (quando aplicável) e revogação de consentimento.',
      'Caso seja cliente final de uma loja hospedada na ZapStore, entre em contato diretamente com o Lojista responsável ou acione nosso canal de privacidade indicando o nome da loja para auxiliarmos no encaminhamento.',
    ],
  },
  {
    id: 'dpo',
    title: '8. Canal do Encarregado de Dados (DPO)',
    paragraphs: [
      'Para dúvidas sobre esta Política ou solicitações relacionadas à LGPD, acesse nossa Central de Suporte em /suporte selecionando o assunto "Privacidade e LGPD (DPO)" ou envie sua solicitação pelos canais oficiais informados na página de atendimento. Respondemos em até 15 (quinze) dias corridos, conforme a legislação vigente.',
    ],
  },
];

export const LegalPrivacy: React.FC = () => {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  return (
    <PublicSiteLayout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-10">
        <div className="space-y-4 border-b border-slate-200 pb-8">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Voltar à página inicial
          </Link>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">
                Conformidade LGPD · Última atualização: Dezembro de 2026
              </p>
              <h1
                className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950"
                style={{ fontFamily: '"Plus Jakarta Sans", "DM Sans", sans-serif' }}
              >
                Política de Privacidade (LGPD)
              </h1>
            </div>
          </div>

          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
            Transparência total sobre como coletamos, protegemos e tratamos os dados de lojistas e
            clientes na plataforma ZapStore.
          </p>
        </div>

        <article className="space-y-9">
          {PRIVACY_SECTIONS.map((section) => (
            <section key={section.id} id={section.id} className="space-y-3">
              <h2
                className="text-lg sm:text-xl font-bold text-slate-900"
                style={{ fontFamily: '"Plus Jakarta Sans", "DM Sans", sans-serif' }}
              >
                {section.title}
              </h2>
              <div className="space-y-3 text-sm sm:text-[15px] text-slate-600 leading-relaxed">
                {section.paragraphs.map((text, idx) => (
                  <p key={idx}>{text}</p>
                ))}
              </div>
            </section>
          ))}
        </article>

        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-slate-900">Precisa exercer um direito LGPD?</h3>
            <p className="text-xs text-slate-600">
              Envie sua solicitação pelo canal do Encarregado de Dados (DPO) na nossa Central de Suporte.
            </p>
          </div>
          <div className="flex flex-col xs:flex-row items-stretch xs:items-center gap-2.5 sm:gap-3 shrink-0">
            <Link
              to="/termos"
              className="px-4 min-h-[44px] inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 whitespace-nowrap"
            >
              Ver Termos de Uso
            </Link>
            <Link
              to="/suporte#lgpd"
              className="px-4 min-h-[44px] inline-flex items-center justify-center rounded-xl bg-blue-700 hover:bg-blue-800 text-xs font-semibold text-white whitespace-nowrap"
            >
              Falar com DPO / Suporte
            </Link>
          </div>
        </div>
      </div>
    </PublicSiteLayout>
  );
};
