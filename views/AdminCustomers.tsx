import React, { useMemo, useState } from 'react';
import {
  Check,
  Contact,
  Copy,
  Download,
  ExternalLink,
  MapPin,
  MessageCircle,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Tag,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import {
  AggregatedCustomer,
  CUSTOMER_SEGMENT_META,
  CrmMessageTemplateId,
  CustomerSegment,
  aggregateCustomersFromOrders,
  buildCustomerWhatsAppMessage,
  buildCustomerWhatsAppUrl,
  calculateCrmMetrics,
  exportCustomersToCsv,
  formatBrPhoneInput,
  normalizeCustomerPhoneKey,
} from '@rules';
import { useAppContext } from '../store';
import { useStoreContext } from '../src/contexts/StoreContext';
import { OrderStatus } from '../types';
import { Button, Field, Input, PageHeader, Select, Textarea } from '../components/admin/AdminUI';
import { ResponsiveModal } from '../components/ui/ResponsiveModal';

type SegmentFilter = 'all' | CustomerSegment;
type SortKey = 'recent' | 'spent' | 'orders' | 'inactive';

const PRESET_TAGS = [
  'VIP',
  'Recorrente',
  'Aniversariante',
  'Atacado',
  'Indicação',
  'Restrição alimentar',
];

const MESSAGE_TEMPLATES: { id: CrmMessageTemplateId; label: string }[] = [
  { id: 'recompra', label: 'Sentimos sua falta' },
  { id: 'cupom', label: 'Enviar cupom' },
  { id: 'vip', label: 'Agradecimento VIP' },
  { id: 'novidade', label: 'Novidade' },
];

const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  [OrderStatus.NOVO]: 'Novo',
  [OrderStatus.EM_PREPARACAO]: 'Em preparação',
  [OrderStatus.SAIU_ENTREGA]: 'Saiu p/ entrega',
  [OrderStatus.CONCLUIDO]: 'Concluído',
  [OrderStatus.CANCELADO]: 'Cancelado',
};

function formatMoney(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatShortDate(iso: string | null): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' });
}

function formatRecency(days: number | null): string {
  if (days === null) return 'Sem pedidos';
  if (days === 0) return 'Hoje';
  if (days === 1) return 'Há 1 dia';
  return `Há ${days} dias`;
}

export const AdminCustomers: React.FC = () => {
  const {
    orders,
    customerPoints,
    crmProfiles,
    coupons,
    settings,
    saveCustomerCrmProfile,
    markCustomerContacted,
    deleteCustomerCrmProfile,
  } = useAppContext();
  const { activeStore } = useStoreContext();

  const [search, setSearch] = useState('');
  const [segmentFilter, setSegmentFilter] = useState<SegmentFilter>('all');
  const [sortBy, setSortBy] = useState<SortKey>('recent');

  // Detail modal state
  const [selectedPhoneKey, setSelectedPhoneKey] = useState<string | null>(null);
  const [templateId, setTemplateId] = useState<CrmMessageTemplateId>('recompra');
  const [selectedCouponId, setSelectedCouponId] = useState<string>('');
  const [customMessage, setCustomMessage] = useState<string>('');
  const [copiedMessage, setCopiedMessage] = useState(false);

  // Notes & tags draft inside modal
  const [draftName, setDraftName] = useState('');
  const [draftNotes, setDraftNotes] = useState('');
  const [draftTags, setDraftTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [savedFeedback, setSavedFeedback] = useState(false);

  // New contact modal state
  const [newModalOpen, setNewModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [newTags, setNewTags] = useState<string[]>([]);
  const [newContactError, setNewContactError] = useState('');

  const storeName = activeStore?.commercial_name || activeStore?.name || settings.name;
  const activeCoupons = useMemo(() => coupons.filter((c) => c.active), [coupons]);

  const customers = useMemo(
    () => aggregateCustomersFromOrders(orders, customerPoints, crmProfiles),
    [orders, customerPoints, crmProfiles]
  );

  const metrics = useMemo(() => calculateCrmMetrics(customers), [customers]);

  const segmentCounts = useMemo(() => {
    const counts: Record<SegmentFilter, number> = {
      all: customers.length,
      vip: 0,
      recorrente: 0,
      novo: 0,
      em_risco: 0,
      inativo: 0,
    };
    for (const c of customers) {
      counts[c.segment] += 1;
    }
    return counts;
  }, [customers]);

  const filteredCustomers = useMemo(() => {
    const term = search.trim().toLowerCase();
    const list = customers.filter((c) => {
      if (segmentFilter !== 'all' && c.segment !== segmentFilter) return false;
      if (!term) return true;
      const inName = c.name.toLowerCase().includes(term);
      const inPhone = c.displayPhone.toLowerCase().includes(term) || c.phoneKey.includes(term);
      const inAddress = (c.lastAddress || '').toLowerCase().includes(term);
      const inTags = c.tags.some((t) => t.toLowerCase().includes(term));
      const inNotes = c.notes.toLowerCase().includes(term);
      return inName || inPhone || inAddress || inTags || inNotes;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'spent') return b.totalSpent - a.totalSpent || b.ordersCount - a.ordersCount;
      if (sortBy === 'orders') return b.ordersCount - a.ordersCount || b.totalSpent - a.totalSpent;
      if (sortBy === 'inactive') {
        const dA = a.daysSinceLastOrder ?? -1;
        const dB = b.daysSinceLastOrder ?? -1;
        return dB - dA;
      }
      const tA = a.lastOrderAt ? new Date(a.lastOrderAt).getTime() : 0;
      const tB = b.lastOrderAt ? new Date(b.lastOrderAt).getTime() : 0;
      return tB - tA || b.totalSpent - a.totalSpent;
    });
  }, [customers, search, segmentFilter, sortBy]);

  const selectedCustomer = useMemo(
    () => (selectedPhoneKey ? customers.find((c) => c.phoneKey === selectedPhoneKey) || null : null),
    [customers, selectedPhoneKey]
  );

  const rebuildMessage = (
    customer: AggregatedCustomer,
    nextTemplate: CrmMessageTemplateId,
    nextCouponId: string
  ) => {
    const coupon = activeCoupons.find((c) => c.id === nextCouponId) || null;
    const storeUrl = typeof window !== 'undefined' ? window.location.origin : '';
    return buildCustomerWhatsAppMessage({
      storeName,
      customerName: customer.name,
      template: nextTemplate,
      coupon,
      favoriteItem: customer.favoriteItems[0]?.name,
      storeUrl,
    });
  };

  const openCustomerModal = (customer: AggregatedCustomer) => {
    const defaultTpl: CrmMessageTemplateId =
      customer.segment === 'vip'
        ? 'vip'
        : customer.segment === 'em_risco' || customer.segment === 'inativo'
          ? 'recompra'
          : 'novidade';
    const defaultCouponId = activeCoupons[0]?.id || '';

    setSelectedPhoneKey(customer.phoneKey);
    setTemplateId(defaultTpl);
    setSelectedCouponId(defaultCouponId);
    setCustomMessage(rebuildMessage(customer, defaultTpl, defaultCouponId));
    setDraftName(customer.name);
    setDraftNotes(customer.notes);
    setDraftTags(customer.tags);
    setTagInput('');
    setSavedFeedback(false);
    setCopiedMessage(false);
  };

  const handleTemplateChange = (nextTpl: CrmMessageTemplateId) => {
    setTemplateId(nextTpl);
    if (selectedCustomer) {
      setCustomMessage(rebuildMessage(selectedCustomer, nextTpl, selectedCouponId));
    }
  };

  const handleCouponChange = (nextCouponId: string) => {
    setSelectedCouponId(nextCouponId);
    if (selectedCustomer) {
      setCustomMessage(rebuildMessage(selectedCustomer, templateId, nextCouponId));
    }
  };

  const handleCopyMessage = async () => {
    if (!customMessage.trim()) return;
    try {
      await navigator.clipboard.writeText(customMessage);
      setCopiedMessage(true);
      window.setTimeout(() => setCopiedMessage(false), 1800);
    } catch {
      // Clipboard indisponível em contexto restrito
    }
  };

  const handleToggleDraftTag = (tag: string) => {
    setDraftTags((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]
    );
  };

  const handleAddCustomTag = () => {
    const clean = tagInput.trim();
    if (!clean) return;
    if (!draftTags.includes(clean)) {
      setDraftTags((prev) => [...prev, clean]);
    }
    setTagInput('');
  };

  const handleSaveCustomerProfile = () => {
    if (!selectedCustomer) return;
    saveCustomerCrmProfile({
      phoneKey: selectedCustomer.phoneKey,
      name: draftName.trim() || selectedCustomer.name,
      displayPhone: selectedCustomer.displayPhone,
      notes: draftNotes.trim(),
      tags: draftTags,
      lastContactedAt: selectedCustomer.lastContactedAt || undefined,
    });
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 2000);
  };

  const handleRemoveManualProfile = () => {
    if (!selectedCustomer) return;
    deleteCustomerCrmProfile(selectedCustomer.phoneKey);
    setSelectedPhoneKey(null);
  };

  const handleExportCsv = () => {
    if (filteredCustomers.length === 0) return;
    const csv = exportCustomersToCsv(filteredCustomers);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.download = `clientes-crm-${dateStamp}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCreateContact = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newName.trim();
    const phoneKey = normalizeCustomerPhoneKey(newPhone);

    if (!cleanName) {
      setNewContactError('Informe o nome do cliente.');
      return;
    }
    if (phoneKey.length < 10) {
      setNewContactError('Informe um WhatsApp válido com DDD (ex.: 11 99999-9999).');
      return;
    }

    saveCustomerCrmProfile({
      phoneKey,
      name: cleanName,
      displayPhone: formatBrPhoneInput(phoneKey),
      notes: newNotes.trim(),
      tags: newTags,
    });

    setNewName('');
    setNewPhone('');
    setNewNotes('');
    setNewTags([]);
    setNewContactError('');
    setNewModalOpen(false);
  };

  const selectedWaUrl =
    selectedCustomer && selectedCustomer.hasValidPhone
      ? buildCustomerWhatsAppUrl(selectedCustomer.phoneKey, customMessage)
      : null;

  const isManualOnlyCustomer =
    selectedCustomer !== null && selectedCustomer.ordersCount === 0 && selectedCustomer.points === 0;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <PageHeader
        title="Clientes (CRM)"
        description="Base unificada por WhatsApp com histórico de pedidos, recorrência e recompra direta."
        icon={<Contact className="w-5 h-5" />}
        actions={
          <>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleExportCsv}
              disabled={filteredCustomers.length === 0}
              className="dark:bg-gray-900 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
            >
              <Download className="w-4 h-4" />
              Exportar CSV
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                setNewContactError('');
                setNewModalOpen(true);
              }}
            >
              <UserPlus className="w-4 h-4" />
              Novo contato
            </Button>
          </>
        }
      />

      {/* KPI Strip — 4 balanced metrics */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5" aria-label="Resumo de clientes">
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200/80 dark:border-gray-800 p-4 sm:p-5">
          <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Base de clientes</p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-100 tabular-nums">
            {metrics.totalCustomers}
          </p>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400 tabular-nums">
            {metrics.vipCustomers} VIP{metrics.vipCustomers === 1 ? '' : 's'} identificados
          </p>
        </div>

        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200/80 dark:border-gray-800 p-4 sm:p-5">
          <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Taxa de recompra</p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-100 tabular-nums">
            {metrics.repurchaseRate}%
          </p>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400 tabular-nums">
            {metrics.recurringCustomers} com 2+ pedidos
          </p>
        </div>

        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200/80 dark:border-gray-800 p-4 sm:p-5">
          <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Receita acumulada</p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-100 tabular-nums">
            {formatMoney(metrics.totalLtv)}
          </p>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400 tabular-nums">
            LTV médio {formatMoney(metrics.averageLtv)}
          </p>
        </div>

        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200/80 dark:border-gray-800 p-4 sm:p-5">
          <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Para reativar</p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-amber-600 dark:text-amber-400 tabular-nums">
            {metrics.atRiskOrInactive}
          </p>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Sem pedir há 15+ dias
          </p>
        </div>
      </section>

      {/* Main CRM Surface */}
      <section className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200/80 dark:border-gray-800 overflow-hidden">
        {/* Filter & Search Toolbar */}
        <div className="p-4 sm:p-5 border-b border-gray-100 dark:border-gray-800 space-y-3.5">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por nome, WhatsApp, bairro ou tag..."
                className="w-full min-h-[42px] sm:min-h-[38px] pl-10 pr-3.5 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 placeholder:text-gray-400 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
              />
            </div>

            <div className="sm:w-52 shrink-0">
              <select
                aria-label="Ordenar clientes"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortKey)}
                className="w-full min-h-[42px] sm:min-h-[38px] px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 cursor-pointer"
              >
                <option value="recent">Última compra</option>
                <option value="spent">Maior total gasto</option>
                <option value="orders">Mais pedidos</option>
                <option value="inactive">Mais tempo sem pedir</option>
              </select>
            </div>
          </div>

          {/* Segment tabs */}
          <div
            role="tablist"
            aria-label="Filtrar por segmento"
            className="flex items-center gap-1.5 overflow-x-auto pb-0.5 -mx-1 px-1"
          >
            {(
              [
                { key: 'all', label: 'Todos' },
                { key: 'vip', label: 'VIP' },
                { key: 'recorrente', label: 'Recorrentes' },
                { key: 'novo', label: 'Novos' },
                { key: 'em_risco', label: 'Em risco' },
                { key: 'inativo', label: 'Inativos' },
              ] as { key: SegmentFilter; label: string }[]
            ).map((tab) => {
              const active = segmentFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setSegmentFilter(tab.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors inline-flex items-center gap-1.5 ${
                    active
                      ? 'bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900'
                      : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`tabular-nums text-[11px] ${
                      active ? 'opacity-80' : 'text-gray-400 dark:text-gray-500'
                    }`}
                  >
                    {segmentCounts[tab.key]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Empty State */}
        {filteredCustomers.length === 0 ? (
          <div className="px-6 py-16 text-center max-w-md mx-auto space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 flex items-center justify-center mx-auto">
              <Contact className="w-6 h-6" />
            </div>
            <h2 className="text-base font-bold text-gray-900 dark:text-gray-100">
              {customers.length === 0
                ? 'Sua base de clientes começa automaticamente'
                : 'Nenhum cliente encontrado neste filtro'}
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
              {customers.length === 0
                ? 'Cada pedido recebido pela vitrine agrupa automaticamente o cliente pelo WhatsApp. Você também pode cadastrar contatos VIP manualmente.'
                : 'Tente ajustar o termo de busca ou selecionar outro segmento acima.'}
            </p>
            <div className="pt-2 flex items-center justify-center gap-2">
              {customers.length > 0 ? (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSearch('');
                    setSegmentFilter('all');
                  }}
                >
                  Limpar filtros
                </Button>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setNewContactError('');
                    setNewModalOpen(true);
                  }}
                >
                  <UserPlus className="w-4 h-4" />
                  Cadastrar primeiro contato
                </Button>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-100 dark:border-gray-800 text-[11px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                    <th className="py-3 pl-5 pr-3">Cliente</th>
                    <th className="py-3 px-3">Segmento</th>
                    <th className="py-3 px-3 text-right">Pedidos</th>
                    <th className="py-3 px-3 text-right">Total gasto</th>
                    <th className="py-3 px-3 text-right">Ticket médio</th>
                    <th className="py-3 px-3">Última compra</th>
                    <th className="py-3 pl-3 pr-5 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80 text-sm">
                  {filteredCustomers.map((customer) => {
                    const segMeta = CUSTOMER_SEGMENT_META[customer.segment];
                    const quickMsg = buildCustomerWhatsAppMessage({
                      storeName,
                      customerName: customer.name,
                      template:
                        customer.segment === 'em_risco' || customer.segment === 'inativo'
                          ? 'recompra'
                          : 'novidade',
                      favoriteItem: customer.favoriteItems[0]?.name,
                      storeUrl: typeof window !== 'undefined' ? window.location.origin : '',
                    });
                    const quickWaUrl = customer.hasValidPhone
                      ? buildCustomerWhatsAppUrl(customer.phoneKey, quickMsg)
                      : null;

                    return (
                      <tr
                        key={customer.phoneKey}
                        className="hover:bg-gray-50/70 dark:hover:bg-gray-800/40 transition-colors"
                      >
                        <td className="py-3.5 pl-5 pr-3 max-w-[260px]">
                          <button
                            type="button"
                            onClick={() => openCustomerModal(customer)}
                            className="text-left group block w-full"
                          >
                            <p className="font-semibold text-gray-900 dark:text-gray-100 truncate group-hover:text-blue-700 dark:group-hover:text-blue-400 transition-colors">
                              {customer.name}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-400 truncate tabular-nums mt-0.5">
                              {customer.displayPhone}
                              {customer.tags.length > 0 && (
                                <>
                                  <span className="mx-1.5 opacity-50">·</span>
                                  <span>{customer.tags.slice(0, 2).join(', ')}</span>
                                </>
                              )}
                            </p>
                          </button>
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <span className={`text-xs font-semibold ${segMeta.textColorClass}`}>
                            {segMeta.label}
                          </span>
                          {customer.points > 0 && (
                            <p className="text-[11px] text-gray-400 dark:text-gray-500 tabular-nums mt-0.5">
                              {customer.points} pts
                            </p>
                          )}
                        </td>

                        <td className="py-3.5 px-3 text-right font-semibold text-gray-900 dark:text-gray-100 tabular-nums">
                          {customer.ordersCount}
                        </td>

                        <td className="py-3.5 px-3 text-right font-semibold text-gray-900 dark:text-gray-100 tabular-nums">
                          {formatMoney(customer.totalSpent)}
                        </td>

                        <td className="py-3.5 px-3 text-right text-gray-600 dark:text-gray-300 tabular-nums">
                          {customer.ordersCount > 0 ? formatMoney(customer.averageTicket) : '—'}
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <p className="text-xs font-medium text-gray-800 dark:text-gray-200 tabular-nums">
                            {formatShortDate(customer.lastOrderAt)}
                          </p>
                          <p className="text-[11px] text-gray-400 dark:text-gray-500 tabular-nums mt-0.5">
                            {formatRecency(customer.daysSinceLastOrder)}
                          </p>
                        </td>

                        <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {quickWaUrl && (
                              <a
                                href={quickWaUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() =>
                                  markCustomerContacted(
                                    customer.phoneKey,
                                    customer.name,
                                    customer.displayPhone
                                  )
                                }
                                title="Enviar mensagem rápida no WhatsApp"
                                className="h-8 px-2.5 rounded-lg text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 inline-flex items-center gap-1 transition-colors"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                <span>WhatsApp</span>
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => openCustomerModal(customer)}
                              className="h-8 px-2.5 rounded-lg text-xs font-semibold text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                            >
                              Detalhes
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile / Tablet List */}
            <div className="lg:hidden divide-y divide-gray-100 dark:divide-gray-800">
              {filteredCustomers.map((customer) => {
                const segMeta = CUSTOMER_SEGMENT_META[customer.segment];
                return (
                  <div key={customer.phoneKey} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold text-gray-900 dark:text-gray-100 truncate">
                          {customer.name}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400 tabular-nums mt-0.5">
                          {customer.displayPhone}
                          <span className="mx-1.5 opacity-50">·</span>
                          <span className={`font-semibold ${segMeta.textColorClass}`}>
                            {segMeta.label}
                          </span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openCustomerModal(customer)}
                        className="min-h-[36px] px-3 rounded-lg text-xs font-semibold text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 shrink-0"
                      >
                        Abrir
                      </button>
                    </div>

                    <div className="flex items-center flex-wrap gap-x-3 gap-y-1 text-xs text-gray-600 dark:text-gray-300 tabular-nums">
                      <span>
                        <strong className="text-gray-900 dark:text-gray-100">
                          {formatMoney(customer.totalSpent)}
                        </strong>
                      </span>
                      <span className="text-gray-300 dark:text-gray-700">·</span>
                      <span>
                        {customer.ordersCount}{' '}
                        {customer.ordersCount === 1 ? 'pedido' : 'pedidos'}
                      </span>
                      <span className="text-gray-300 dark:text-gray-700">·</span>
                      <span className="text-gray-500 dark:text-gray-400">
                        {formatRecency(customer.daysSinceLastOrder)}
                      </span>
                    </div>

                    {customer.tags.length > 0 && (
                      <p className="text-[11px] text-gray-400 dark:text-gray-500 truncate">
                        Tags: {customer.tags.join(', ')}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>

      {/* Customer Detail & WhatsApp Repurchase Modal */}
      <ResponsiveModal
        open={selectedCustomer !== null}
        onClose={() => setSelectedPhoneKey(null)}
        title={selectedCustomer?.name || 'Detalhes do cliente'}
        subtitle={
          selectedCustomer
            ? `${selectedCustomer.displayPhone} · ${CUSTOMER_SEGMENT_META[selectedCustomer.segment].label}`
            : undefined
        }
        size="lg"
      >
        {selectedCustomer && (
          <div className="space-y-6">
            {/* Compact KPI Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pb-4 border-b border-gray-100 dark:border-gray-800">
              <div>
                <p className="text-[11px] font-medium text-gray-500 dark:text-gray-400">Pedidos</p>
                <p className="text-lg font-bold text-gray-900 dark:text-gray-100 tabular-nums mt-0.5">
                  {selectedCustomer.ordersCount}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-gray-500 dark:text-gray-400">Total gasto</p>
                <p className="text-lg font-bold text-gray-900 dark:text-gray-100 tabular-nums mt-0.5">
                  {formatMoney(selectedCustomer.totalSpent)}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-gray-500 dark:text-gray-400">Ticket médio</p>
                <p className="text-lg font-bold text-gray-900 dark:text-gray-100 tabular-nums mt-0.5">
                  {selectedCustomer.ordersCount > 0
                    ? formatMoney(selectedCustomer.averageTicket)
                    : '—'}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-gray-500 dark:text-gray-400">Fidelidade</p>
                <p className="text-lg font-bold text-gray-900 dark:text-gray-100 tabular-nums mt-0.5">
                  {selectedCustomer.points} pts
                </p>
              </div>
            </div>

            {/* Preferences & Favorites */}
            {(selectedCustomer.favoriteItems.length > 0 ||
              selectedCustomer.lastAddress ||
              selectedCustomer.preferredPayment) && (
              <div className="space-y-2 text-xs text-gray-600 dark:text-gray-300">
                {selectedCustomer.favoriteItems.length > 0 && (
                  <p>
                    <span className="font-semibold text-gray-900 dark:text-gray-100">
                      Itens favoritos:{' '}
                    </span>
                    {selectedCustomer.favoriteItems
                      .map((item) => `${item.name} (${item.quantity}x)`)
                      .join(' · ')}
                  </p>
                )}
                {(selectedCustomer.preferredMethod || selectedCustomer.preferredPayment) && (
                  <p>
                    <span className="font-semibold text-gray-900 dark:text-gray-100">
                      Preferência:{' '}
                    </span>
                    {selectedCustomer.preferredMethod === 'delivery'
                      ? 'Entrega'
                      : selectedCustomer.preferredMethod === 'pickup'
                        ? 'Retirada'
                        : '—'}
                    {selectedCustomer.preferredPayment && ` · ${selectedCustomer.preferredPayment}`}
                  </p>
                )}
                {selectedCustomer.lastAddress && (
                  <p className="flex items-start gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0 mt-0.5" />
                    <span>{selectedCustomer.lastAddress}</span>
                  </p>
                )}
              </div>
            )}

            {/* WhatsApp Repurchase Composer */}
            <div className="pt-4 border-t border-gray-100 dark:border-gray-800 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100">
                    Recompra via WhatsApp
                  </h3>
                </div>
                {selectedCustomer.lastContactedAt && (
                  <span className="text-[11px] text-gray-400 dark:text-gray-500 tabular-nums">
                    Último contato: {formatShortDate(selectedCustomer.lastContactedAt)}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {MESSAGE_TEMPLATES.map((tpl) => {
                  const active = templateId === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => handleTemplateChange(tpl.id)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-emerald-600 text-white'
                          : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                      }`}
                    >
                      {tpl.label}
                    </button>
                  );
                })}
              </div>

              {activeCoupons.length > 0 && (
                <Field label="Anexar cupom ativo (opcional)">
                  <Select
                    value={selectedCouponId}
                    onChange={(e) => handleCouponChange(e.target.value)}
                    className="dark:bg-gray-950 dark:border-gray-700 dark:text-gray-100"
                  >
                    <option value="">Sem cupom na mensagem</option>
                    {activeCoupons.map((coupon) => (
                      <option key={coupon.id} value={coupon.id}>
                        {coupon.code} —{' '}
                        {coupon.discountType === 'percentage'
                          ? `${coupon.discountValue}% OFF`
                          : `${formatMoney(coupon.discountValue)} OFF`}
                      </option>
                    ))}
                  </Select>
                </Field>
              )}

              <Textarea
                rows={4}
                value={customMessage}
                onChange={(e) => setCustomMessage(e.target.value)}
                className="dark:bg-gray-950 dark:border-gray-700 dark:text-gray-100"
              />

              <div className="flex flex-wrap items-center gap-2">
                {selectedWaUrl ? (
                  <a
                    href={selectedWaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      markCustomerContacted(
                        selectedCustomer.phoneKey,
                        selectedCustomer.name,
                        selectedCustomer.displayPhone
                      )
                    }
                    className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 rounded-xl text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Abrir no WhatsApp</span>
                    <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                  </a>
                ) : (
                  <span className="text-xs text-amber-600 dark:text-amber-400 font-medium">
                    Telefone inválido para envio direto pelo WhatsApp.
                  </span>
                )}

                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => void handleCopyMessage()}
                  className="dark:bg-gray-900 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                >
                  {copiedMessage ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Mensagem copiada</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copiar texto</span>
                    </>
                  )}
                </Button>
              </div>
            </div>

            {/* Notes & Tags */}
            <div className="pt-4 border-t border-gray-100 dark:border-gray-800 space-y-3">
              <div className="flex items-center gap-2">
                <Tag className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100">
                  Tags e anotações internas
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field label="Nome do cliente">
                  <Input
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    className="dark:bg-gray-950 dark:border-gray-700 dark:text-gray-100"
                  />
                </Field>
                <Field label="Adicionar tag personalizada">
                  <div className="flex gap-1.5">
                    <Input
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddCustomTag();
                        }
                      }}
                      placeholder="Ex.: Cliente antigo"
                      className="dark:bg-gray-950 dark:border-gray-700 dark:text-gray-100"
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={handleAddCustomTag}
                      className="shrink-0 dark:bg-gray-900 dark:border-gray-700 dark:text-gray-200"
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </Field>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {Array.from(new Set([...PRESET_TAGS, ...draftTags])).map((tag) => {
                  const selected = draftTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => handleToggleDraftTag(tag)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors inline-flex items-center gap-1 ${
                        selected
                          ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300'
                          : 'bg-white dark:bg-gray-950 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                      }`}
                    >
                      <span>{tag}</span>
                      {selected && <X className="w-3 h-3" />}
                    </button>
                  );
                })}
              </div>

              <Field label="Observações do atendimento">
                <Textarea
                  rows={2}
                  value={draftNotes}
                  onChange={(e) => setDraftNotes(e.target.value)}
                  placeholder="Preferências, ponto da carne, alergias, aniversário..."
                  className="dark:bg-gray-950 dark:border-gray-700 dark:text-gray-100"
                />
              </Field>

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Button type="button" size="sm" onClick={handleSaveCustomerProfile}>
                    {savedFeedback ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Salvo</span>
                      </>
                    ) : (
                      <span>Salvar anotações</span>
                    )}
                  </Button>
                </div>

                {isManualOnlyCustomer && (
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    onClick={handleRemoveManualProfile}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Excluir contato</span>
                  </Button>
                )}
              </div>
            </div>

            {/* Order History */}
            <div className="pt-4 border-t border-gray-100 dark:border-gray-800 space-y-2.5">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100">
                  Histórico de pedidos ({selectedCustomer.orders.length})
                </h3>
              </div>

              {selectedCustomer.orders.length === 0 ? (
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Este contato ainda não possui pedidos registrados na loja.
                </p>
              ) : (
                <div className="divide-y divide-gray-100 dark:divide-gray-800 border border-gray-100 dark:border-gray-800 rounded-xl overflow-hidden">
                  {selectedCustomer.orders.slice(0, 12).map((order) => (
                    <div
                      key={order.id}
                      className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-gray-900 dark:text-gray-100 tabular-nums">
                          #{order.id}
                          <span className="mx-1.5 text-gray-300 dark:text-gray-700">·</span>
                          <span className="font-normal text-gray-500 dark:text-gray-400">
                            {formatShortDate(order.createdAt)}
                          </span>
                          <span className="mx-1.5 text-gray-300 dark:text-gray-700">·</span>
                          <span className="font-medium text-gray-600 dark:text-gray-300">
                            {ORDER_STATUS_LABEL[order.status] || order.status}
                          </span>
                        </p>
                        <p className="text-gray-500 dark:text-gray-400 truncate mt-0.5">
                          {(order.items || [])
                            .map((item) => `${item.quantity}x ${item.name}`)
                            .join(', ') || 'Sem itens detalhados'}
                        </p>
                      </div>
                      <span className="font-bold text-gray-900 dark:text-gray-100 tabular-nums shrink-0">
                        {formatMoney(Number(order.finalValue || 0))}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </ResponsiveModal>

      {/* New Manual Contact Modal */}
      <ResponsiveModal
        open={newModalOpen}
        onClose={() => setNewModalOpen(false)}
        title="Novo contato no CRM"
        subtitle="Cadastre clientes VIP ou leads do WhatsApp antes mesmo do primeiro pedido."
        size="sm"
      >
        <form onSubmit={handleCreateContact} className="space-y-4">
          <Field label="Nome completo">
            <Input
              value={newName}
              onChange={(e) => {
                setNewName(e.target.value);
                setNewContactError('');
              }}
              placeholder="Ex.: Mariana Oliveira"
              required
              className="dark:bg-gray-950 dark:border-gray-700 dark:text-gray-100"
            />
          </Field>

          <Field label="WhatsApp (com DDD)">
            <Input
              value={newPhone}
              onChange={(e) => {
                setNewPhone(formatBrPhoneInput(e.target.value));
                setNewContactError('');
              }}
              placeholder="(11) 99999-9999"
              required
              className="dark:bg-gray-950 dark:border-gray-700 dark:text-gray-100"
            />
          </Field>

          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-gray-700 dark:text-gray-300">Tags iniciais</p>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_TAGS.slice(0, 4).map((tag) => {
                const active = newTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() =>
                      setNewTags((prev) =>
                        prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
                      )
                    }
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                      active
                        ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300'
                        : 'bg-white dark:bg-gray-950 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          <Field label="Observações (opcional)">
            <Textarea
              rows={2}
              value={newNotes}
              onChange={(e) => setNewNotes(e.target.value)}
              placeholder="Como conheceu a loja, preferências..."
              className="dark:bg-gray-950 dark:border-gray-700 dark:text-gray-100"
            />
          </Field>

          {newContactError && (
            <p className="text-xs font-semibold text-red-600 dark:text-red-400">
              {newContactError}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setNewModalOpen(false)}
              className="dark:bg-gray-900 dark:border-gray-700 dark:text-gray-200"
            >
              Cancelar
            </Button>
            <Button type="submit" size="sm">
              Salvar contato
            </Button>
          </div>
        </form>
      </ResponsiveModal>
    </div>
  );
};
