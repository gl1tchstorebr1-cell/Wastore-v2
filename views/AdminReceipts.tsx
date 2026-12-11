import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChefHat,
  Clock,
  Copy,
  Download,
  FileText,
  Layers,
  PlugZap,
  Printer,
  Receipt,
  Save,
  Scissors,
  Search,
  Sliders,
  Sparkles,
  Truck,
  Unplug,
  Usb,
  Zap,
} from 'lucide-react';
import { useAppContext } from '../store';
import type {
  AutoPrintTicketMode,
  Order,
  ReceiptPrintRecord,
  ReceiptTemplateMode,
  ThermalFontSize,
  ThermalPaperWidth,
  ThermalPrinterSettings,
} from '../types';
import { Badge, Button, Card, Input, PageHeader, Select, Textarea } from '../components/admin/AdminUI';
import { ThermalReceiptPreview } from '../components/receipts/ThermalReceiptPreview';
import {
  buildReceiptPlainText,
  createSampleReceiptOrder,
  downloadEscPosFile,
  formatCurrencyBRL,
  getReceiptPrintHistory,
  normalizeThermalPrinterSettings,
  printThermalReceipt,
  thermalSerialPrinter,
} from '../src/lib/thermalReceipt';

type StudioTab = 'orders' | 'layout' | 'automation';

const MODE_TABS: Array<{
  value: ReceiptTemplateMode;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { value: 'customer', label: 'Via do Cliente', shortLabel: 'Cliente', icon: Receipt },
  { value: 'kitchen', label: 'Comanda Cozinha', shortLabel: 'Cozinha', icon: ChefHat },
  { value: 'delivery', label: 'Via Entregador', shortLabel: 'Entregador', icon: Truck },
];

export const AdminReceipts: React.FC = () => {
  const { orders, settings, saveSettings } = useAppContext();

  const [activeTab, setActiveTab] = useState<StudioTab>('orders');
  const [printerForm, setPrinterForm] = useState<ThermalPrinterSettings>(() =>
    normalizeThermalPrinterSettings(settings.receiptPrinter)
  );
  const [previewMode, setPreviewMode] = useState<ReceiptTemplateMode>(
    () => normalizeThermalPrinterSettings(settings.receiptPrinter).defaultMode
  );
  const [selectedOrderId, setSelectedOrderId] = useState<string>('__sample__');
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [printingId, setPrintingId] = useState<string | null>(null);
  const [copiedText, setCopiedText] = useState(false);

  const [serialSupported] = useState(() => thermalSerialPrinter.isSupported());
  const [serialConnected, setSerialConnected] = useState(() => thermalSerialPrinter.isConnected());
  const [serialLabel, setSerialLabel] = useState<string | null>(() =>
    thermalSerialPrinter.getLabel()
  );
  const [connectingSerial, setConnectingSerial] = useState(false);

  const [printHistory, setPrintHistory] = useState<ReceiptPrintRecord[]>(() =>
    getReceiptPrintHistory()
  );

  // Sincroniza configurações quando carregadas remotamente
  useEffect(() => {
    if (settings.receiptPrinter) {
      setPrinterForm(normalizeThermalPrinterSettings(settings.receiptPrinter));
    }
  }, [settings.receiptPrinter]);

  // Seleciona automaticamente o pedido mais recente se houver pedidos
  useEffect(() => {
    if (selectedOrderId === '__sample__' && orders.length > 0) {
      setSelectedOrderId(orders[0].id);
    }
  }, [orders, selectedOrderId]);

  useEffect(() => {
    const unsubSerial = thermalSerialPrinter.subscribe(() => {
      setSerialConnected(thermalSerialPrinter.isConnected());
      setSerialLabel(thermalSerialPrinter.getLabel());
    });
    const onPrinted = () => setPrintHistory(getReceiptPrintHistory());
    window.addEventListener('zapstore:receipt-printed', onPrinted);
    return () => {
      unsubSerial();
      window.removeEventListener('zapstore:receipt-printed', onPrinted);
    };
  }, []);

  const sampleOrder = useMemo(() => createSampleReceiptOrder(settings), [settings]);

  const activeOrder: Order = useMemo(() => {
    if (selectedOrderId === '__sample__') return sampleOrder;
    return orders.find((o) => o.id === selectedOrderId) || orders[0] || sampleOrder;
  }, [orders, selectedOrderId, sampleOrder]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter(
      (o) =>
        o.customerName.toLowerCase().includes(q) ||
        o.id.toLowerCase().includes(q) ||
        (o.customerPhone || '').toLowerCase().includes(q)
    );
  }, [orders, search]);

  const lastPrintByOrderId = useMemo(() => {
    const map = new Map<string, ReceiptPrintRecord>();
    for (const rec of printHistory) {
      if (!map.has(rec.orderId)) {
        map.set(rec.orderId, rec);
      }
    }
    return map;
  }, [printHistory]);

  const showNotice = (msg: string) => {
    setErrorMsg(null);
    setSavedToast(msg);
    setTimeout(() => setSavedToast((curr) => (curr === msg ? null : curr)), 3500);
  };

  const handleSavePrinterSettings = async () => {
    setSaving(true);
    setErrorMsg(null);
    try {
      await saveSettings({
        ...settings,
        receiptPrinter: printerForm,
      });
      showNotice('Configurações da impressora térmica salvas!');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao salvar configurações.');
    } finally {
      setSaving(false);
    }
  };

  const handleConnectSerial = async () => {
    setConnectingSerial(true);
    setErrorMsg(null);
    try {
      const label = await thermalSerialPrinter.connect(printerForm.serialBaudRate);
      showNotice(`Conectado à ${label}! Impressões sairão direto na bobina.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Não foi possível conectar à impressora.';
      // Ignora cancelamento silencioso do usuário no seletor de porta
      if (!msg.toLowerCase().includes('no port selected')) {
        setErrorMsg(msg);
      }
    } finally {
      setConnectingSerial(false);
    }
  };

  const handleDisconnectSerial = async () => {
    await thermalSerialPrinter.disconnect();
    showNotice('Impressora USB/Serial desconectada.');
  };

  const handlePrintOrder = async (order: Order, mode: ReceiptTemplateMode | 'both') => {
    setPrintingId(`${order.id}:${mode}`);
    setErrorMsg(null);
    try {
      const result = await printThermalReceipt({
        order,
        settings,
        printerSettings: printerForm,
        mode,
      });
      setPrintHistory(getReceiptPrintHistory());
      showNotice(
        result.channel === 'serial'
          ? `Pedido #${order.id.slice(0, 8)} enviado direto via ESC/POS!`
          : `Notinha do pedido #${order.id.slice(0, 8)} enviada para impressão.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Falha ao imprimir notinha.');
    } finally {
      setPrintingId(null);
    }
  };

  const handleCopyPlainText = async () => {
    const plain = buildReceiptPlainText(activeOrder, settings, printerForm, previewMode, false);
    try {
      await navigator.clipboard.writeText(plain);
      setCopiedText(true);
      showNotice('Texto formatado copiado (pronto para WhatsApp ou app RawBT).');
      setTimeout(() => setCopiedText(false), 2000);
    } catch {
      setErrorMsg('Não foi possível copiar o texto.');
    }
  };

  const updateField = <K extends keyof ThermalPrinterSettings>(
    key: K,
    value: ThermalPrinterSettings[K]
  ) => {
    setPrinterForm((prev) => ({ ...prev, [key]: value }));
  };

  const isDirty =
    JSON.stringify(printerForm) !==
    JSON.stringify(normalizeThermalPrinterSettings(settings.receiptPrinter));

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-[1520px] mx-auto animate-in fade-in duration-300 space-y-5">
      <PageHeader
        title="Recibos & Impressora Térmica"
        description="Imprima notinhas 58mm ou 80mm, comandas de cozinha e vias de entrega diretamente na sua impressora térmica."
        icon={<Printer className="w-5 h-5" />}
        actions={
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <Button
              variant="secondary"
              size="sm"
              disabled={Boolean(printingId)}
              onClick={() => handlePrintOrder(sampleOrder, previewMode)}
              className="flex-1 sm:flex-none"
            >
              <Sparkles className="w-4 h-4" />
              Teste de impressão
            </Button>
            <Button
              size="sm"
              disabled={saving}
              onClick={handleSavePrinterSettings}
              className="flex-1 sm:flex-none"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Salvando...' : isDirty ? 'Salvar alterações' : 'Configuração salva'}
            </Button>
          </div>
        }
      />

      {/* Feedbacks */}
      {savedToast && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-sm font-semibold text-emerald-800 dark:text-emerald-200">
          <Check className="w-4 h-4 shrink-0" />
          <span>{savedToast}</span>
        </div>
      )}
      {errorMsg && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-sm font-semibold text-red-700 dark:text-red-300">
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Barra de status e conexão da impressora */}
      <Card className="p-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5 min-w-0">
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                serialConnected
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400'
                  : 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400'
              }`}
            >
              {serialConnected ? <Usb className="w-5 h-5" /> : <Printer className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-bold text-gray-900 dark:text-gray-100">
                  {serialConnected
                    ? serialLabel || 'Impressora Térmica USB/Serial Conectada'
                    : 'Impressão Térmica via Driver do Sistema (Universal)'}
                </p>
                <Badge tone={serialConnected ? 'success' : 'info'}>
                  {serialConnected ? 'ESC/POS Direto' : `Bobina ${printerForm.paperWidth}`}
                </Badge>
                {printerForm.autoPrintNewOrders && (
                  <Badge tone="warning">Auto-impressão ativa</Badge>
                )}
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                {serialConnected
                  ? 'Modo direto ativo: cada clique imprime na hora na bobina sem abrir janela do navegador.'
                  : 'Compatível com Elgin i8/i9, Bematech MP-4200, Epson TM-T20X, Daruma e mini impressoras Bluetooth 58mm/80mm.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {serialConnected ? (
              <Button variant="danger" size="sm" onClick={handleDisconnectSerial}>
                <Unplug className="w-4 h-4" />
                Desconectar USB
              </Button>
            ) : (
              <Button
                variant="secondary"
                size="sm"
                disabled={!serialSupported || connectingSerial}
                onClick={handleConnectSerial}
                title={
                  serialSupported
                    ? 'Conectar impressora térmica USB/Serial (COM) diretamente pelo Chrome/Edge'
                    : 'Disponível no Google Chrome ou Edge em computadores'
                }
              >
                <PlugZap className="w-4 h-4" />
                {connectingSerial
                  ? 'Conectando...'
                  : serialSupported
                    ? 'Conectar USB/Serial direto'
                    : 'USB direto (Chrome/Edge PC)'}
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Workspace em 2 colunas: Controles à esquerda + Bobina ao vivo à direita */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* COLUNA ESQUERDA */}
        <div className="lg:col-span-7 space-y-4">
          {/* Abas */}
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
            {[
              { id: 'orders' as const, label: 'Pedidos & Reimpressão', icon: Receipt, count: orders.length },
              { id: 'layout' as const, label: 'Personalizar Notinha', icon: Sliders },
              { id: 'automation' as const, label: 'Automação & ESC/POS', icon: Zap },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold border transition-colors ${
                    active
                      ? 'bg-blue-700 text-white border-blue-700 shadow-sm'
                      : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200 border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                  {typeof tab.count === 'number' && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${
                        active ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* ABA 1: FILA DE PEDIDOS E REIMPRESSÃO */}
          {activeTab === 'orders' && (
            <Card className="p-4 sm:p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Buscar pedido por cliente, telefone ou código…"
                    className="pl-9"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedOrderId('__sample__')}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
                    selectedOrderId === '__sample__'
                      ? 'bg-blue-50 text-blue-700 border-blue-200'
                      : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  Ver pedido exemplo
                </button>
              </div>

              {filteredOrders.length === 0 ? (
                <div className="py-10 px-4 text-center rounded-xl border border-dashed border-gray-200 dark:border-gray-700 space-y-2">
                  <Receipt className="w-8 h-8 text-gray-300 mx-auto" />
                  <p className="text-sm font-semibold text-gray-700 dark:text-gray-200">
                    {orders.length === 0
                      ? 'Nenhum pedido recebido ainda'
                      : 'Nenhum pedido encontrado na busca'}
                  </p>
                  <p className="text-xs text-gray-500 max-w-sm mx-auto">
                    Use o pedido de exemplo na pré-visualização ao lado para testar sua impressora
                    térmica 58mm ou 80mm agora mesmo.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-gray-100 dark:divide-gray-800 border border-gray-100 dark:border-gray-800 rounded-xl overflow-hidden max-h-[540px] overflow-y-auto">
                  {filteredOrders.map((order) => {
                    const isSelected = activeOrder.id === order.id;
                    const lastPrint = lastPrintByOrderId.get(order.id);
                    const total = order.finalValue || order.totalValue || 0;
                    const totalQty = (order.items || []).reduce(
                      (sum, i) => sum + (Number(i.quantity) || 1),
                      0
                    );

                    return (
                      <div
                        key={order.id}
                        onClick={() => setSelectedOrderId(order.id)}
                        className={`p-3.5 transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-blue-50/60 dark:bg-blue-950/30'
                            : 'bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800/60'
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-bold text-gray-900 dark:text-gray-100 bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded-md">
                                #{order.id.slice(0, 10)}
                              </span>
                              <span className="text-sm font-bold text-gray-900 dark:text-gray-100 truncate">
                                {order.customerName}
                              </span>
                              <Badge tone="info">{order.status}</Badge>
                              {lastPrint && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                                  <Check className="w-3 h-3" />
                                  Impresso{' '}
                                  {new Date(lastPrint.printedAt).toLocaleTimeString('pt-BR', {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                </span>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-gray-500">
                              <span className="font-semibold text-gray-800 dark:text-gray-200 tabular-nums">
                                {formatCurrencyBRL(total)}
                              </span>
                              <span>·</span>
                              <span>
                                {totalQty} {totalQty === 1 ? 'item' : 'itens'}
                              </span>
                              <span>·</span>
                              <span>{order.method === 'pickup' ? 'Retirada' : 'Entrega'}</span>
                              <span>·</span>
                              <span className="inline-flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {new Date(order.createdAt).toLocaleTimeString('pt-BR', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                            </div>
                          </div>

                          <div
                            className="flex flex-wrap items-center gap-1.5 shrink-0"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              disabled={Boolean(printingId)}
                              onClick={() => {
                                setSelectedOrderId(order.id);
                                setPreviewMode('customer');
                                void handlePrintOrder(order, 'customer');
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-blue-700 text-white hover:bg-blue-800 text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                              title="Imprimir Via do Cliente"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              Cliente
                            </button>
                            <button
                              type="button"
                              disabled={Boolean(printingId)}
                              onClick={() => {
                                setSelectedOrderId(order.id);
                                setPreviewMode('kitchen');
                                void handlePrintOrder(order, 'kitchen');
                              }}
                              className="px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                              title="Imprimir Comanda da Cozinha"
                            >
                              <ChefHat className="w-3.5 h-3.5" />
                              Cozinha
                            </button>
                            <button
                              type="button"
                              disabled={Boolean(printingId)}
                              onClick={() => {
                                setSelectedOrderId(order.id);
                                void handlePrintOrder(order, 'both');
                              }}
                              className="px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                              title="Imprimir Cliente + Cozinha juntos"
                            >
                              <Layers className="w-3.5 h-3.5" />
                              2 vias
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          )}

          {/* ABA 2: PERSONALIZAÇÃO DA NOTINHA */}
          {activeTab === 'layout' && (
            <Card className="p-4 sm:p-6 space-y-5">
              <div>
                <h2 className="text-sm font-bold text-gray-900 dark:text-gray-100">
                  Formato da bobina e tipografia
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Ajuste exatamente para o tamanho da sua bobina térmica — a pré-visualização ao lado
                  atualiza em tempo real.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                    Largura do papel térmico
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['58mm', '80mm'] as ThermalPaperWidth[]).map((width) => (
                      <button
                        key={width}
                        type="button"
                        onClick={() => updateField('paperWidth', width)}
                        className={`p-3 rounded-xl border text-left transition-all ${
                          printerForm.paperWidth === width
                            ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 ring-2 ring-blue-500/20'
                            : 'border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'
                        }`}
                      >
                        <p className="text-sm font-bold text-gray-900 dark:text-gray-100">{width}</p>
                        <p className="text-[11px] text-gray-500">
                          {width === '58mm' ? 'Mini / Bluetooth (32 col)' : 'Padrão Balcão (48 col)'}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                    Tamanho da fonte
                  </label>
                  <Select
                    value={printerForm.fontSize}
                    onChange={(e) => updateField('fontSize', e.target.value as ThermalFontSize)}
                  >
                    <option value="compact">Compacta (economiza papel)</option>
                    <option value="normal">Normal (equilibrada)</option>
                    <option value="large">Grande (fácil leitura na cozinha)</option>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                    Via padrão ao abrir impressão
                  </label>
                  <Select
                    value={printerForm.defaultMode}
                    onChange={(e) => {
                      const nextMode = e.target.value as ReceiptTemplateMode;
                      updateField('defaultMode', nextMode);
                      setPreviewMode(nextMode);
                    }}
                  >
                    <option value="customer">Via do Cliente (completa com valores)</option>
                    <option value="kitchen">Comanda da Cozinha (destaque em itens e OBS)</option>
                    <option value="delivery">Via do Entregador (endereço + valor a cobrar)</option>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                    Cópias por impressão
                  </label>
                  <Select
                    value={printerForm.copies}
                    onChange={(e) => updateField('copies', Number(e.target.value) || 1)}
                  >
                    <option value={1}>1 cópia</option>
                    <option value={2}>2 cópias</option>
                    <option value={3}>3 cópias</option>
                  </Select>
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 dark:border-gray-800 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">
                  Elementos exibidos na notinha
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[
                    {
                      key: 'showLogo' as const,
                      label: 'Logo da loja no topo',
                      hint: 'Convertida automaticamente para P&B térmico',
                    },
                    {
                      key: 'showStoreDocument' as const,
                      label: 'Exibir CNPJ / CPF da loja',
                      hint: 'Usa o documento salvo em Configurações',
                    },
                    {
                      key: 'showStoreAddress' as const,
                      label: 'Exibir endereço da loja',
                      hint: 'Impresso no cabeçalho da via do cliente',
                    },
                    {
                      key: 'showStoreWhatsapp' as const,
                      label: 'Exibir WhatsApp da loja',
                      hint: 'Facilita contato do cliente em caso de dúvida',
                    },
                    {
                      key: 'showTrackingQrCode' as const,
                      label: 'QR Code de rastreio / rota',
                      hint: 'Rastreio na via Cliente · Google Maps na via Entregador',
                    },
                    {
                      key: 'showItemPricesOnKitchen' as const,
                      label: 'Mostrar preços na Cozinha',
                      hint: 'Por padrão oculto para foco total no preparo',
                    },
                  ].map((item) => (
                    <label
                      key={item.key}
                      className="flex items-start gap-3 p-3 rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 cursor-pointer hover:border-blue-200 transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(printerForm[item.key])}
                        onChange={(e) => updateField(item.key, e.target.checked)}
                        className="mt-0.5 w-4 h-4 rounded text-blue-700 focus:ring-blue-500"
                      />
                      <span className="min-w-0">
                        <span className="block text-xs font-semibold text-gray-900 dark:text-gray-100">
                          {item.label}
                        </span>
                        <span className="block text-[11px] text-gray-500">{item.hint}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 dark:border-gray-800 space-y-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                    Aviso do cabeçalho (opcional)
                  </label>
                  <Input
                    value={printerForm.headerNote}
                    onChange={(e) => updateField('headerNote', e.target.value)}
                    placeholder="Ex: CONFERÊNCIA DE PEDIDO — NÃO É DOCUMENTO FISCAL"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                    Mensagem de rodapé (Via do Cliente)
                  </label>
                  <Textarea
                    rows={3}
                    value={printerForm.footerMessage}
                    onChange={(e) => updateField('footerMessage', e.target.value)}
                    placeholder="Ex: Obrigado pela preferência! Avalie seu pedido no WhatsApp."
                  />
                </div>
              </div>
            </Card>
          )}

          {/* ABA 3: AUTOMAÇÃO & ESC/POS */}
          {activeTab === 'automation' && (
            <div className="space-y-4">
              <Card className="p-4 sm:p-6 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-sm font-bold text-gray-900 dark:text-gray-100">
                      Impressão automática de novos pedidos
                    </h2>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Assim que um pedido cair em tempo real no painel, o sistema dispara a notinha
                      automaticamente para a cozinha ou balcão.
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={printerForm.autoPrintNewOrders}
                      onChange={(e) => updateField('autoPrintNewOrders', e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-checked:bg-blue-700 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full" />
                  </label>
                </div>

                {printerForm.autoPrintNewOrders && (
                  <div className="space-y-1.5 pt-2">
                    <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                      O que imprimir automaticamente ao receber pedido
                    </label>
                    <Select
                      value={printerForm.autoPrintMode}
                      onChange={(e) =>
                        updateField('autoPrintMode', e.target.value as AutoPrintTicketMode)
                      }
                    >
                      <option value="both">Via do Cliente + Comanda da Cozinha (2 vias)</option>
                      <option value="kitchen">Apenas Comanda da Cozinha</option>
                      <option value="customer">Apenas Via do Cliente</option>
                    </Select>
                  </div>
                )}
              </Card>

              <Card className="p-4 sm:p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <Scissors className="w-4 h-4 text-blue-700" />
                  <h2 className="text-sm font-bold text-gray-900 dark:text-gray-100">
                    Comandos ESC/POS (Conexão USB / Serial direta)
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                      Velocidade da porta Serial (Baud Rate)
                    </label>
                    <Select
                      value={printerForm.serialBaudRate}
                      onChange={(e) => updateField('serialBaudRate', Number(e.target.value) || 9600)}
                    >
                      <option value={9600}>9600 bps (Padrão maioria das impressoras)</option>
                      <option value={19200}>19200 bps</option>
                      <option value={38400}>38400 bps</option>
                      <option value={57600}>57600 bps</option>
                      <option value={115200}>115200 bps (Elgin/Epson alta velocidade)</option>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                      Linhas extras ao final (avanço antes do corte)
                    </label>
                    <Select
                      value={printerForm.feedLines}
                      onChange={(e) => updateField('feedLines', Number(e.target.value) || 4)}
                    >
                      {[2, 3, 4, 5, 6].map((n) => (
                        <option key={n} value={n}>
                          {n} linhas de avanço
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="flex items-start gap-3 p-3 rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={printerForm.cutPaper}
                      onChange={(e) => updateField('cutPaper', e.target.checked)}
                      className="mt-0.5 w-4 h-4 rounded text-blue-700"
                    />
                    <span>
                      <span className="block text-xs font-semibold text-gray-900 dark:text-gray-100">
                        Guilhotina automática (ESC/POS)
                      </span>
                      <span className="block text-[11px] text-gray-500">
                        Envia comando de corte parcial ao final de cada via
                      </span>
                    </span>
                  </label>

                  <label className="flex items-start gap-3 p-3 rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={printerForm.openCashDrawer}
                      onChange={(e) => updateField('openCashDrawer', e.target.checked)}
                      className="mt-0.5 w-4 h-4 rounded text-blue-700"
                    />
                    <span>
                      <span className="block text-xs font-semibold text-gray-900 dark:text-gray-100">
                        Abrir gaveta de dinheiro
                      </span>
                      <span className="block text-[11px] text-gray-500">
                        Dispara pulso RJ11 na impressora ao imprimir
                      </span>
                    </span>
                  </label>
                </div>
              </Card>

              <Card className="p-4 sm:p-5 bg-slate-50/80 dark:bg-slate-900/60 border-slate-200/80 dark:border-slate-800 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  <FileText className="w-4 h-4 text-blue-700" />
                  Dica para impressão 100% silenciosa no balcão
                </div>
                <ul className="text-xs text-slate-600 dark:text-slate-300 space-y-1.5 list-disc pl-4">
                  <li>
                    <strong>USB / Serial direto (sem janela):</strong> clique em{' '}
                    <em>Conectar USB/Serial direto</em> no topo desta página no Google Chrome ou Edge
                    e selecione a porta COM da sua impressora térmica.
                  </li>
                  <li>
                    <strong>Driver do Windows (sem confirmar):</strong> defina a impressora térmica
                    como padrão no Windows e abra o atalho do Chrome com{' '}
                    <code className="px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-800 font-mono text-[11px]">
                      --kiosk-printing
                    </code>
                    .
                  </li>
                  <li>
                    <strong>Celular Android (Bluetooth 58mm):</strong> instale o app gratuito{' '}
                    <em>RawBT</em> ou o driver da sua impressora e use o botão <em>Imprimir</em> ou{' '}
                    <em>Copiar texto</em>.
                  </li>
                </ul>
              </Card>
            </div>
          )}

          {/* Histórico recente de impressões */}
          {printHistory.length > 0 && (
            <Card className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">
                  Últimas impressões ({printHistory.length})
                </h3>
              </div>
              <div className="divide-y divide-gray-100 dark:divide-gray-800 max-h-48 overflow-y-auto">
                {printHistory.slice(0, 8).map((rec) => (
                  <div
                    key={rec.id}
                    className="py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0 flex items-center gap-2">
                      <span className="font-mono font-bold text-gray-800 dark:text-gray-200">
                        #{rec.orderId.slice(0, 8)}
                      </span>
                      <span className="text-gray-600 dark:text-gray-300 truncate">
                        {rec.customerName}
                      </span>
                      <Badge tone="neutral">
                        {rec.mode === 'both'
                          ? 'Cliente + Cozinha'
                          : rec.mode === 'kitchen'
                            ? 'Cozinha'
                            : rec.mode === 'delivery'
                              ? 'Entregador'
                              : 'Cliente'}
                      </Badge>
                    </div>
                    <span className="text-[11px] text-gray-400 shrink-0 tabular-nums">
                      {rec.paperWidth} ·{' '}
                      {new Date(rec.printedAt).toLocaleTimeString('pt-BR', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>

        {/* COLUNA DIREITA: PRÉ-VISUALIZAÇÃO TÉRMICA EM TEMPO REAL */}
        <div className="lg:col-span-5 lg:sticky lg:top-6 space-y-4">
          <Card className="p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-gray-900 dark:text-gray-100">
                  Pré-visualização da bobina
                </h2>
                <p className="text-[11px] text-gray-500">
                  {activeOrder.id === sampleOrder.id && selectedOrderId === '__sample__'
                    ? 'Exibindo pedido de exemplo'
                    : `Pedido #${activeOrder.id.slice(0, 10)} · ${activeOrder.customerName}`}
                </p>
              </div>
              <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 p-0.5 bg-gray-50 dark:bg-gray-800">
                {(['58mm', '80mm'] as ThermalPaperWidth[]).map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => updateField('paperWidth', w)}
                    className={`px-2 py-1 rounded-md text-[11px] font-bold transition-colors ${
                      printerForm.paperWidth === w
                        ? 'bg-slate-900 text-white dark:bg-blue-600'
                        : 'text-gray-500 hover:text-gray-800'
                    }`}
                  >
                    {w}
                  </button>
                ))}
              </div>
            </div>

            {/* Seletor de via */}
            <div className="grid grid-cols-3 gap-1.5">
              {MODE_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = previewMode === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    onClick={() => setPreviewMode(tab.value)}
                    className={`py-2 px-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 border transition-colors ${
                      active
                        ? 'bg-blue-700 text-white border-blue-700 shadow-xs'
                        : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200 border-gray-200 dark:border-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{tab.shortLabel}</span>
                  </button>
                );
              })}
            </div>

            {/* Bandeja do papel térmico */}
            <div className="rounded-2xl bg-slate-100 dark:bg-slate-950/80 border border-slate-200/80 dark:border-slate-800 py-6 px-3 flex justify-center overflow-x-auto max-h-[620px] overflow-y-auto">
              <ThermalReceiptPreview
                order={activeOrder}
                settings={settings}
                printerSettings={printerForm}
                mode={previewMode}
              />
            </div>

            {/* Ações de impressão */}
            <div className="space-y-2 pt-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <Button
                  disabled={Boolean(printingId)}
                  onClick={() => handlePrintOrder(activeOrder, previewMode)}
                  className="w-full"
                >
                  <Printer className="w-4 h-4" />
                  {printingId
                    ? 'Imprimindo...'
                    : `Imprimir ${MODE_TABS.find((t) => t.value === previewMode)?.shortLabel}`}
                </Button>
                <Button
                  variant="secondary"
                  disabled={Boolean(printingId)}
                  onClick={() => handlePrintOrder(activeOrder, 'both')}
                  className="w-full"
                >
                  <Layers className="w-4 h-4" />
                  Cliente + Cozinha
                </Button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="ghost" size="sm" onClick={handleCopyPlainText} className="w-full">
                  {copiedText ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {copiedText ? 'Copiado!' : 'Copiar texto'}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    downloadEscPosFile(activeOrder, settings, printerForm, previewMode)
                  }
                  className="w-full"
                >
                  <Download className="w-3.5 h-3.5" />
                  Baixar ESC/POS
                </Button>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
