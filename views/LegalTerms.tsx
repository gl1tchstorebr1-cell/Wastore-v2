import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, FileText } from 'lucide-react';
import { PublicSiteLayout } from '../components/public/PublicSiteLayout';

const TERMS_SECTIONS = [
  {
    id: 'objeto',
    title: '1. Objeto e Aceitação',
    paragraphs: [
      'Estes Termos de Uso regulam o acesso e a utilização da plataforma ZapStore ("Plataforma"), software como serviço (SaaS) destinado à criação de catálogos digitais, vitrines online personalizadas, gestão de pedidos, controle de equipe e finalização de compras integradas ao WhatsApp.',
      'Ao criar uma conta, cadastrar um estabelecimento ou utilizar qualquer funcionalidade da Plataforma, o usuário ("Lojista" ou "Contratante") declara ter lido, compreendido e concordado integralmente com estes Termos e com a nossa Política de Privacidade.',
    ],
  },
  {
    id: 'cadastro',
    title: '2. Elegibilidade, Conta e Segurança',
    paragraphs: [
      'O cadastro de estabelecimentos é permitido a pessoas físicas maiores de 18 anos com CPF válido ou pessoas jurídicas regularmente constituídas com CNPJ válido. O Lojista é responsável pela veracidade das informações prestadas e pela guarda confidencial de suas credenciais de acesso.',
      'A Plataforma utiliza arquitetura multi-tenant com isolamento lógico de dados por estabelecimento e controle de permissões por função (Proprietário, Administrador, Gerente, Atendente e Caixa). O Proprietário da loja é responsável pelos membros que convida e pelas permissões concedidas à sua equipe.',
    ],
  },
  {
    id: 'planos',
    title: '3. Planos, Período de Avaliação e Cancelamento',
    paragraphs: [
      'A ZapStore oferece plano Gratuito e planos pagos (Starter, Pro e Enterprise), cujos valores, limites e funcionalidades vigentes são divulgados na página de Planos. Os planos pagos podem oferecer período de avaliação gratuita de 14 (quatorze) dias, sem exigência de cartão de crédito na etapa inicial de cadastro.',
      'A liberação definitiva de recursos exclusivos de planos pagos (como domínio próprio personalizado e limites ampliados) ocorre mediante confirmação da assinatura ativa. Não cobramos comissão percentual sobre as vendas realizadas pelos Lojistas.',
      'O Lojista pode solicitar alteração de plano ou cancelamento a qualquer momento pelos canais oficiais de suporte ou painel administrativo, sem multa de fidelidade em planos mensais. Em caso de inadimplência prolongada, o acesso operacional poderá ser temporariamente suspenso até a regularização.',
    ],
  },
  {
    id: 'responsabilidades',
    title: '4. Responsabilidade sobre Produtos, Preços e Entregas',
    paragraphs: [
      'A ZapStore atua exclusivamente como fornecedora de tecnologia (software). Não intermediamos a entrega física, o preparo, a qualidade, a garantia legal ou o recebimento financeiro dos produtos comercializados pelos Lojistas aos seus clientes finais.',
      'É de exclusiva responsabilidade do Lojista: (a) manter preços, descrições, estoque e variações atualizados; (b) emitir notas fiscais e cumprir a legislação consumerista e tributária aplicável ao seu segmento; (c) garantir a licitude dos itens ofertados e o direito autoral das imagens enviadas à Plataforma.',
      'É expressamente proibido utilizar a Plataforma para comercializar produtos ilícitos, falsificados, sujeitos a restrição legal sem autorização, conteúdo malicioso, scripts não autorizados ou práticas fraudulentas. O descumprimento autoriza a suspensão imediata da conta.',
    ],
  },
  {
    id: 'propriedade',
    title: '5. Propriedade Intelectual',
    paragraphs: [
      'Todo o código-fonte, marcas, layout do painel administrativo, estrutura de templates, componentes do Editor Visual e documentação pertencem exclusivamente à ZapStore. O Lojista mantém integral titularidade sobre sua marca, logotipos, fotografias, textos e base de produtos cadastrados.',
      'Ao publicar conteúdo em sua vitrine, o Lojista concede à Plataforma licença não exclusiva e limitada exclusivamente para hospedar, processar e exibir tal conteúdo aos visitantes de sua loja enquanto a conta permanecer ativa.',
    ],
  },
  {
    id: 'disponibilidade',
    title: '6. Disponibilidade, Suporte e Atualizações',
    paragraphs: [
      'Empregamos boas práticas de segurança, backups e monitoramento contínuo para manter a Plataforma disponível, podendo realizar janelas de manutenção programada ou atualizações de segurança visando melhorar o desempenho e a proteção dos usuários.',
      'O suporte técnico é prestado por meio da Central de Ajuda e canais oficiais divulgados em /suporte, dentro dos horários de atendimento definidos para cada plano.',
    ],
  },
  {
    id: 'privacidade',
    title: '7. Privacidade e Proteção de Dados (LGPD)',
    paragraphs: [
      'O tratamento de dados pessoais realizado na Plataforma observa rigorosamente a Lei Geral de Proteção de Dados Pessoais (Lei nº 13.709/2018 — LGPD), conforme detalhado em nossa Política de Privacidade.',
      'Para os dados de clientes finais cadastrados durante o checkout nas vitrines, o Lojista atua como Controlador e a ZapStore atua como Operadora, processando os dados estritamente para viabilizar o pedido e o acompanhamento de status.',
    ],
  },
  {
    id: 'disposicoes',
    title: '8. Alterações e Foro',
    paragraphs: [
      'Estes Termos podem ser atualizados periodicamente para refletir evoluções técnicas, comerciais ou regulatórias. Alterações relevantes serão comunicadas no painel administrativo ou por e-mail cadastrado.',
      'Estes Termos são regidos pelas leis da República Federativa do Brasil. Fica eleito o foro da comarca da sede da operadora da Plataforma para dirimir quaisquer controvérsias, ressalvada a competência legal aplicável às relações de consumo quando couber.',
    ],
  },
];

export const LegalTerms: React.FC = () => {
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
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">
                Documentação Legal · Última atualização: Dezembro de 2026
              </p>
              <h1
                className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950"
                style={{ fontFamily: '"Plus Jakarta Sans", "DM Sans", sans-serif' }}
              >
                Termos de Uso da Plataforma ZapStore
              </h1>
            </div>
          </div>

          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
            Leia com atenção as condições que regem a contratação e o uso do software ZapStore por
            lojistas, equipes e estabelecimentos parceiros.
          </p>
        </div>

        <article className="space-y-9">
          {TERMS_SECTIONS.map((section) => (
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
            <h3 className="text-sm font-bold text-slate-900">Ficou com alguma dúvida jurídica ou comercial?</h3>
            <p className="text-xs text-slate-600">
              Consulte também nossa Política de Privacidade (LGPD) ou fale com nossa equipe de suporte.
            </p>
          </div>
          <div className="flex flex-col xs:flex-row items-stretch xs:items-center gap-2.5 sm:gap-3 shrink-0">
            <Link
              to="/privacidade"
              className="px-4 min-h-[44px] inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 whitespace-nowrap"
            >
              Ver Política de Privacidade
            </Link>
            <Link
              to="/suporte"
              className="px-4 min-h-[44px] inline-flex items-center justify-center rounded-xl bg-blue-700 hover:bg-blue-800 text-xs font-semibold text-white whitespace-nowrap"
            >
              Central de Suporte
            </Link>
          </div>
        </div>
      </div>
    </PublicSiteLayout>
  );
};
