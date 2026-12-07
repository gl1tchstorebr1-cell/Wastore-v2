import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronDown,
  Clock,
  HelpCircle,
  MessageCircle,
  Search,
  Send,
  ShieldCheck,
} from 'lucide-react';
import {
  buildWhatsAppSendUrl,
  formatBrPhoneInput,
  isValidBrPhone,
  onlyDigits,
} from '@rules';
import { PublicSiteLayout } from '../components/public/PublicSiteLayout';

const SUPPORT_WHATSAPP = '5581920011857';

interface HelpArticle {
  id: string;
  category: 'Primeiros Passos' | 'Editor & Templates' | 'Produtos & Pedidos' | 'Planos & LGPD';
  question: string;
  answer: string;
}

const HELP_ARTICLES: HelpArticle[] = [
  {
    id: 'start-1',
    category: 'Primeiros Passos',
    question: 'Como criar minha loja e colocar no ar hoje mesmo?',
    answer:
      'Clique em "Criar loja grátis", preencha seu e-mail, nome da loja e escolha o endereço (slug). Em menos de 3 minutos você entra no painel administrativo, escolhe um dos 13 templates prontos e já recebe o link oficial da sua vitrine.',
  },
  {
    id: 'start-2',
    category: 'Primeiros Passos',
    question: 'Como recebo os pedidos dos clientes no WhatsApp?',
    answer:
      'Cadastre o número do WhatsApp comercial em Configurações. Quando o cliente concluir o checkout na vitrine, o sistema valida telefone e CEP, gera o pedido no seu painel Kanban e envia a mensagem formatada com itens, variações, pagamento, total e link de acompanhamento de status direto para o seu WhatsApp.',
  },
  {
    id: 'tpl-1',
    category: 'Editor & Templates',
    question: 'Posso trocar o template da loja depois sem perder meus produtos?',
    answer:
      'Sim. Ao aplicar um novo template na Loja de Templates do Editor Visual, seus produtos, categorias, pedidos, clientes e cupons permanecem preservados por padrão, e um backup automático do layout anterior é salvo no Histórico de Versões. Se estiver começando do zero, também é possível marcar a opção para importar o catálogo de exemplo do nicho.',
  },
  {
    id: 'tpl-2',
    category: 'Editor & Templates',
    question: 'Consigo personalizar cores, fontes e até a cor da barra de rolagem?',
    answer:
      'Sim. No Editor Visual você altera paleta de cores, tipografia segura, formato de botões, espaçamento das seções e a cor da barra de rolagem da sua vitrine — com prévia em tempo real para Desktop, Tablet e Celular antes de clicar em Publicar.',
  },
  {
    id: 'prod-1',
    category: 'Produtos & Pedidos',
    question: 'Como cadastro tamanhos, cores ou sabores nos meus produtos?',
    answer:
      'Na aba Produtos, ao criar ou editar um item, utilize o bloco de Variações e Cores. Há modelos prontos de 1 clique para Cor (com bolinhas visuais), Tamanho (P, M, G, GG ou numeração de tênis), Sabor e Peso/Volume, com controle individual de acréscimo de preço, SKU e estoque.',
  },
  {
    id: 'prod-2',
    category: 'Produtos & Pedidos',
    question: 'Como funciona a página de status do pedido para o cliente?',
    answer:
      'Todo pedido finalizado gera um link exclusivo (/loja/sua-loja/pedido/codigo) que vai automaticamente na mensagem do WhatsApp. Sempre que você avança o card no Kanban (Novo → Em Preparação → Saiu para Entrega → Concluído), o cliente acompanha o status em tempo real e pode avaliar os produtos ao final.',
  },
  {
    id: 'plan-1',
    category: 'Planos & LGPD',
    question: 'A ZapStore cobra comissão sobre as minhas vendas?',
    answer:
      'Não. Você paga apenas a assinatura fixa do plano escolhido (ou usa o plano Gratuito para começar). 100% do valor das suas vendas via Pix, cartão ou dinheiro vai direto para você, sem taxas escondidas por pedido.',
  },
  {
    id: 'plan-2',
    category: 'Planos & LGPD',
    question: 'Como solicito exclusão ou portabilidade de dados (LGPD)?',
    answer:
      'Utilize o formulário de atendimento abaixo selecionando o assunto "Privacidade e LGPD (DPO)" informando o e-mail de cadastro e o nome da loja. Nossa equipe processa solicitações de titulares em até 15 dias corridos conforme a Lei nº 13.709/2018.',
  },
];

const CATEGORIES = [
  'Todos',
  'Primeiros Passos',
  'Editor & Templates',
  'Produtos & Pedidos',
  'Planos & LGPD',
] as const;

export const SupportCenter: React.FC = () => {
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<(typeof CATEGORIES)[number]>('Todos');
  const [openArticleId, setOpenArticleId] = useState<string | null>(HELP_ARTICLES[0].id);

  // Formulário de atendimento / DPO
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('Dúvida comercial / Planos');
  const [message, setMessage] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedTicket, setSubmittedTicket] = useState<{
    protocol: string;
    whatsappUrl: string;
  } | null>(null);

  useEffect(() => {
    if (window.location.hash === '#lgpd') {
      setSubject('Privacidade e LGPD (DPO)');
      const el = document.getElementById('contato');
      el?.scrollIntoView({ behavior: 'smooth' });
    } else if (window.location.hash === '#contato') {
      const el = document.getElementById('contato');
      el?.scrollIntoView({ behavior: 'smooth' });
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const filteredArticles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return HELP_ARTICLES.filter((item) => {
      const matchCat = activeCategory === 'Todos' || item.category === activeCategory;
      const matchSearch =
        !q ||
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [search, activeCategory]);

  const phoneDigits = onlyDigits(phone).length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (name.trim().length < 2) {
      setFormError('Informe seu nome completo.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError('Informe um endereço de e-mail válido.');
      return;
    }
    if (!isValidBrPhone(phone)) {
      setFormError('Informe um WhatsApp válido com DDD (10 ou 11 dígitos).');
      return;
    }
    if (message.trim().length < 10) {
      setFormError('Descreva sua dúvida ou solicitação com pelo menos 10 caracteres.');
      return;
    }

    const protocol = `SUP-${Date.now().toString().slice(-6)}`;
    const text = [
      `Olá, equipe ZapStore! Abri o chamado *${protocol}*:`,
      '',
      `*Assunto:* ${subject}`,
      `*Nome:* ${name.trim()}`,
      `*E-mail:* ${email.trim()}`,
      `*WhatsApp:* ${phone}`,
      '',
      `*Mensagem:*`,
      message.trim(),
    ].join('\n');

    setSubmittedTicket({
      protocol,
      whatsappUrl: buildWhatsAppSendUrl(SUPPORT_WHATSAPP, text),
    });
  };

  return (
    <PublicSiteLayout>
      {/* Hero da Central de Ajuda */}
      <section className="bg-slate-50 border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-14 sm:py-16 space-y-6">
          <div className="space-y-3 max-w-2xl">
            <p className="text-xs font-semibold text-blue-700">
              Central de Ajuda & Suporte · Atendimento humano para lojistas
            </p>
            <h1
              className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-950"
              style={{ fontFamily: '"Plus Jakarta Sans", "DM Sans", sans-serif', textWrap: 'balance' }}
            >
              Como podemos ajudar sua loja hoje?
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Encontre respostas rápidas sobre configuração de loja, templates, checkout no WhatsApp,
              planos ou fale diretamente com nossa equipe.
            </p>
          </div>

          <div className="relative max-w-xl">
            <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar dúvida (ex.: WhatsApp, variações, domínio, LGPD...)"
              className="w-full h-12 pl-11 pr-4 rounded-xl bg-white border border-slate-300 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />
          </div>
        </div>
      </section>

      {/* Perguntas Frequentes filtráveis */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2
            className="text-xl font-bold text-slate-950"
            style={{ fontFamily: '"Plus Jakarta Sans", "DM Sans", sans-serif' }}
          >
            Guias e dúvidas frequentes
          </h2>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto scrollbar-hide max-w-full">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`px-3 min-h-[38px] rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  activeCategory === cat
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {filteredArticles.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-8 text-center space-y-2">
            <HelpCircle className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-sm font-semibold text-slate-800">
              Nenhum guia encontrado para “{search}”.
            </p>
            <p className="text-xs text-slate-500">
              Envie sua dúvida no formulário abaixo e respondemos rapidamente.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200 border border-slate-200 rounded-2xl bg-white overflow-hidden">
            {filteredArticles.map((article) => {
              const isOpen = openArticleId === article.id;
              return (
                <div key={article.id}>
                  <button
                    type="button"
                    onClick={() => setOpenArticleId(isOpen ? null : article.id)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="space-y-0.5">
                      <span className="block text-[11px] font-medium text-slate-500">
                        {article.category}
                      </span>
                      <span className="block text-sm sm:text-[15px] font-semibold text-slate-900">
                        {article.question}
                      </span>
                    </div>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-blue-700' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 text-sm text-slate-600 leading-relaxed">
                      {article.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Contato direto + Canal DPO / LGPD */}
      <section id="contato" className="border-t border-slate-200 bg-slate-50/70">
        <div id="lgpd" className="max-w-5xl mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-blue-700">Atendimento Oficial</p>
              <h2
                className="text-2xl font-extrabold tracking-tight text-slate-950"
                style={{ fontFamily: '"Plus Jakarta Sans", "DM Sans", sans-serif' }}
              >
                Fale com nossa equipe de suporte ou comercial
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Precisa de ajuda para configurar sua loja, migrar seu catálogo, contratar o plano
                Enterprise ou enviar uma solicitação LGPD? Envie os detalhes ao lado.
              </p>
            </div>

            <div className="space-y-4 pt-2 border-t border-slate-200 text-sm">
              <div className="flex items-start gap-3">
                <Clock className="w-4 h-4 text-blue-700 shrink-0 mt-1" />
                <div>
                  <p className="font-semibold text-slate-900">Horário de atendimento</p>
                  <p className="text-xs text-slate-600">
                    Segunda a sexta, das 09h às 18h (horário de Brasília) · Sábados das 09h às 13h.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-4 h-4 text-blue-700 shrink-0 mt-1" />
                <div>
                  <p className="font-semibold text-slate-900">Canal do Encarregado (DPO / LGPD)</p>
                  <p className="text-xs text-slate-600">
                    Selecione “Privacidade e LGPD (DPO)” no formulário para solicitações de acesso,
                    correção ou exclusão de dados pessoais.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <a
                href={buildWhatsAppSendUrl(
                  SUPPORT_WHATSAPP,
                  'Olá! Preciso de atendimento sobre a plataforma ZapStore.'
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4" />
                Chamar no WhatsApp
              </a>
              <Link
                to="/privacidade"
                className="inline-flex items-center h-10 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors whitespace-nowrap"
              >
                Ler Política de Privacidade
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-4 sm:p-7">
            {submittedTicket ? (
              <div className="py-6 text-center space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-blue-700 tabular-nums">
                    Protocolo {submittedTicket.protocol}
                  </p>
                  <h3 className="text-lg font-bold text-slate-950">
                    Solicitação registrada com sucesso
                  </h3>
                  <p className="text-sm text-slate-600 max-w-md mx-auto">
                    Se preferir agilizar o atendimento agora mesmo, clique no botão abaixo para enviar
                    este chamado formatado direto no nosso WhatsApp oficial.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <a
                    href={submittedTicket.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Enviar chamado no WhatsApp
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmittedTicket(null);
                      setMessage('');
                    }}
                    className="min-h-[44px] px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700"
                  >
                    Abrir outro chamado
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-700">
                      Seu nome *
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ex.: Mariana Souza"
                      className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-base sm:text-sm text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-700">
                      E-mail *
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="voce@sualoja.com.br"
                      className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-base sm:text-sm text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-semibold text-slate-700">
                        WhatsApp com DDD *
                      </label>
                      <span className="text-[11px] text-slate-500 tabular-nums">
                        {phoneDigits}/11 dígitos
                      </span>
                    </div>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(formatBrPhoneInput(e.target.value))}
                      placeholder="(11) 99999-9999"
                      className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-base sm:text-sm text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-700">
                      Assunto *
                    </label>
                    <select
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-base sm:text-sm text-slate-900 bg-white focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                    >
                      <option value="Dúvida comercial / Planos">Dúvida comercial / Planos</option>
                      <option value="Suporte técnico da loja">Suporte técnico da loja</option>
                      <option value="Domínio próprio e publicação">Domínio próprio e publicação</option>
                      <option value="Implantação Enterprise">Implantação Enterprise</option>
                      <option value="Privacidade e LGPD (DPO)">Privacidade e LGPD (DPO)</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Como podemos ajudar? *
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Descreva sua dúvida, nome da loja ou solicitação..."
                    className="w-full p-3.5 rounded-xl border border-slate-300 text-base sm:text-sm text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 resize-y"
                  />
                </div>

                {formError && (
                  <p className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
                    {formError}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full h-11 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <Send className="w-4 h-4" />
                  Enviar solicitação de suporte
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </PublicSiteLayout>
  );
};
